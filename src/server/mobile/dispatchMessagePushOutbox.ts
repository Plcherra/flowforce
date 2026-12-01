import type { SupabaseClient } from "@supabase/supabase-js";
import { sendFcmLegacyPush } from "@/server/mobile/sendFcmPush";

const BATCH_SIZE = 25;

type OutboxRow = {
  id: string;
  attempt_count: number;
  device_id: string;
  payload: Record<string, unknown> | null;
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

export async function dispatchMessagePushOutbox(
  admin: SupabaseClient,
): Promise<MessagePushDispatchReport> {
  const serverKey = process.env.FCM_SERVER_KEY?.trim() ?? "";
  const credentialConfigured = serverKey.length > 0;

  const { data, error } = await admin
    .from("message_push_outbox")
    .select("id, attempt_count, device_id, payload")
    .is("delivered_at", null)
    .order("created_at", { ascending: true })
    .limit(BATCH_SIZE);

  if (error) {
    throw error;
  }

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
          last_error: "FCM_SERVER_KEY is not configured",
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
      const result = await sendFcmLegacyPush({
        serverKey,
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
            last_error: null,
          })
          .eq("id", row.id);
        delivered += 1;
      } else {
        await admin
          .from("message_push_outbox")
          .update({
            attempt_count: row.attempt_count + 1,
            last_error: `FCM ${result.status}: ${result.body.slice(0, 500)}`,
          })
          .eq("id", row.id);
        failed += 1;
      }
    } catch (dispatchError) {
      await admin
        .from("message_push_outbox")
        .update({
          attempt_count: row.attempt_count + 1,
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