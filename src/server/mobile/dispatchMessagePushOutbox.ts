import type { SupabaseClient } from "@supabase/supabase-js";
import { isFcmV1Configured } from "@/server/mobile/fcmAccessToken";
import { sendFcmV1Push } from "@/server/mobile/sendFcmV1";

const BATCH_SIZE = 25;
const MAX_ATTEMPTS = 8;

type OutboxRow = {
  id: string;
  attempt_count: number;
  device_id: string;
  payload: Record<string, unknown> | null;
  dispatch_status: string;
};

type DeviceRow = {
  id: string;
  device_token: string;
  platform: string;
};

export type MessagePushDispatchReport = {
  processed: number;
  delivered: number;
  skipped: number;
  failed: number;
  credentialConfigured: boolean;
};

export type MessagePushDispatchOptions = {
  messageId?: string;
  limit?: number;
};

async function claimOutboxRow(
  admin: SupabaseClient,
  rowId: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("message_push_outbox")
    .update({ dispatch_status: "processing" })
    .eq("id", rowId)
    .eq("dispatch_status", "pending")
    .is("delivered_at", null)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data?.id);
}

async function disableDeviceToken(
  admin: SupabaseClient,
  deviceId: string,
  reason: string,
) {
  await admin
    .from("mobile_push_devices")
    .update({
      enabled: false,
      revoked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      metadata: { revoke_reason: reason },
    })
    .eq("id", deviceId);
}

export async function dispatchMessagePushOutbox(
  admin: SupabaseClient,
  options: MessagePushDispatchOptions = {},
): Promise<MessagePushDispatchReport> {
  const credentialConfigured = isFcmV1Configured();
  const limit = options.limit ?? BATCH_SIZE;

  let query = admin
    .from("message_push_outbox")
    .select("id, attempt_count, device_id, payload, dispatch_status")
    .eq("dispatch_status", "pending")
    .is("delivered_at", null)
    .lt("attempt_count", MAX_ATTEMPTS)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (options.messageId) {
    query = query.eq("message_id", options.messageId);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as OutboxRow[];
  if (rows.length === 0) {
    return {
      processed: 0,
      delivered: 0,
      skipped: 0,
      failed: 0,
      credentialConfigured,
    };
  }

  const deviceIds = [...new Set(rows.map((row) => row.device_id))];
  const { data: devices, error: devicesError } = await admin
    .from("mobile_push_devices")
    .select("id, device_token, platform")
    .in("id", deviceIds);

  if (devicesError) {
    throw devicesError;
  }

  const deviceById = new Map(
    ((devices ?? []) as DeviceRow[]).map((device) => [device.id, device]),
  );

  let delivered = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
  const claimed = await claimOutboxRow(admin, row.id);
  if (!claimed) continue;

    const device = deviceById.get(row.device_id);
    const token = device?.device_token?.trim();
    const payload = row.payload ?? {};
    const title = typeof payload.title === "string" ? payload.title : "Message";
    const body = typeof payload.body === "string" ? payload.body : "";

    if (!credentialConfigured) {
      await admin
        .from("message_push_outbox")
        .update({
          attempt_count: row.attempt_count + 1,
          dispatch_status: "pending",
          last_error: "FCM_SERVICE_ACCOUNT_JSON is not configured",
        })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    if (!token) {
      await admin
        .from("message_push_outbox")
        .update({
          attempt_count: row.attempt_count + 1,
          dispatch_status: "failed",
          last_error: "Missing device token",
        })
        .eq("id", row.id);
      failed += 1;
      continue;
    }

    const dataPayload: Record<string, string> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (typeof value === "string") {
        dataPayload[key] = value;
      } else if (typeof value === "boolean") {
        dataPayload[key] = value ? "true" : "false";
      } else if (value != null) {
        dataPayload[key] = JSON.stringify(value);
      }
    }

    try {
      const result = await sendFcmV1Push({
        token,
        title,
        body,
        data: dataPayload,
      });

      if (result.ok) {
        await admin
          .from("message_push_outbox")
          .update({
            delivered_at: new Date().toISOString(),
            attempt_count: row.attempt_count + 1,
            dispatch_status: "sent",
            last_error: null,
          })
          .eq("id", row.id);
        delivered += 1;
        continue;
      }

      if (result.unregisterToken) {
        await disableDeviceToken(
          admin,
          row.device_id,
          result.errorCode ?? "fcm_unregister",
        );
        await admin
          .from("message_push_outbox")
          .update({
            attempt_count: row.attempt_count + 1,
            dispatch_status: "failed",
            delivered_at: new Date().toISOString(),
            last_error: `FCM ${result.status}: ${result.errorCode ?? "unregister"}`,
          })
          .eq("id", row.id);
        failed += 1;
        continue;
      }

      const attempts = row.attempt_count + 1;
      const terminal = attempts >= MAX_ATTEMPTS;
      await admin
        .from("message_push_outbox")
        .update({
          attempt_count: attempts,
          dispatch_status: terminal ? "failed" : "pending",
          last_error: `FCM ${result.status}: ${result.body.slice(0, 500)}`,
        })
        .eq("id", row.id);
      failed += 1;
    } catch (dispatchError) {
      const attempts = row.attempt_count + 1;
      await admin
        .from("message_push_outbox")
        .update({
          attempt_count: attempts,
          dispatch_status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
          last_error:
            dispatchError instanceof Error
              ? dispatchError.message
              : "Push dispatch failed",
        })
        .eq("id", row.id);
      failed += 1;
    }
  }

  return {
    processed: rows.length,
    delivered,
    skipped,
    failed,
    credentialConfigured,
  };
}