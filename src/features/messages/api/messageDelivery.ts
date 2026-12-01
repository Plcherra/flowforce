import { supabase as db } from "@/integrations/supabase/client";
import type { ChannelMemberRecord } from "@/features/messages/channelScope";
import { selectMessagePushRecipientUserIds } from "@/features/messages/push/messagePushFanout";
import { logger } from "@/utils/logger";

const PREVIEW_LIMIT = 100;

export async function notifyMessageRecipients(input: {
  channelId: string;
  senderId: string;
  senderName: string;
  content: string;
  mentionUserIds?: string[];
  channelName?: string;
  members?: ChannelMemberRecord[];
}) {
  const { data: channelRow, error: channelError } = await db
    .from("message_channels")
    .select("company_id, name")
    .eq("id", input.channelId)
    .maybeSingle();
  if (channelError) throw channelError;

  const companyId = channelRow?.company_id ?? null;
  if (!companyId) {
    throw new Error("Channel company is required for message notifications");
  }

  let members = input.members;
  if (!members) {
    const { data, error } = await db
      .from("channel_members")
      .select("user_id, notifications_muted")
      .eq("channel_id", input.channelId);

    if (error) throw error;
    members = (data ?? []).map((row) => ({
      user_id: row.user_id ?? "",
      notifications_muted: Boolean(
        (row as { notifications_muted?: boolean }).notifications_muted,
      ),
    }));
  }

  const mentionUserIds = input.mentionUserIds ?? [];
  const recipients = selectMessagePushRecipientUserIds({
    senderId: input.senderId,
    members: members.map((member) => ({
      userId: member.user_id,
      notificationsMuted: Boolean(
        (member as ChannelMemberRecord & { notifications_muted?: boolean })
          .notifications_muted,
      ),
    })),
    mentionUserIds,
    preferences: members
      .filter((member) => member.user_id && member.user_id !== input.senderId)
      .map((member) => ({
        userId: member.user_id,
        messagesEnabled: true,
      })),
  });

  if (recipients.length === 0) return;

  const preview = input.content.trim().slice(0, PREVIEW_LIMIT);
  const channelName =
    input.channelName?.trim() || channelRow?.name?.trim() || "Chat";
  const mentionSet = new Set(
    mentionUserIds.map((id) => id.trim().toLowerCase()),
  );

  const { error: insertError } = await db.from("task_notifications").insert(
    recipients.map((userId) => {
      const mentioned = mentionSet.has(userId.toLowerCase());
      return {
        company_id: companyId,
        user_id: userId,
        task_id: null,
        type: mentioned ? "message_mention" : "direct_message",
        title: mentioned
          ? `${input.senderName} · ${channelName}`
          : input.senderName,
        message: mentioned
          ? `Mentioned you${preview ? `: ${preview}` : ""}`
          : preview,
        metadata: {
          channel_id: input.channelId,
          kind: mentioned ? "message_mention" : "direct_message",
          mention: mentioned,
        },
      };
    }),
  );

  if (insertError) {
    logger.error("Message notification insert failed", {
      error: insertError,
      tags: ["error", "messages"],
    });
    throw insertError;
  }
}