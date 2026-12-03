import { z } from "zod";
import type { AppLanguage } from "@/i18n/resolveLanguage";
import { scheduleMessageTranslation } from "@/features/messages/scheduleMessage";
import { supabase } from "@/integrations/supabase/client";
import type { Message, MessageAttachment } from "@/types/messages";
import { logger } from "@/utils/logger";
import {
  InsertMessageOptionsSchema,
  MessageContentSchema,
  RawMessageSchema,
} from "@/features/messages/api/messagesRepositorySchemas";

async function ensureChannelMembership(channelId: string, userId: string) {
  const { data, error } = await supabase
    .from("channel_members")
    .select("channel_id")
    .eq("channel_id", channelId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new Error("Forbidden: user is not a member of this channel");
  }
}

export async function insertMessage(
  channelId: string,
  senderId: string,
  content: string,
  options: {
    replyToId?: string;
    attachments?: MessageAttachment[];
    companyId?: string;
    sourceLocale?: AppLanguage;
    mentions?: { user_id: string }[];
  } = {},
): Promise<Message> {
  const contentValidation = MessageContentSchema.safeParse(content);
  if (!contentValidation.success) {
    const error =
      contentValidation.error.issues[0]?.message ?? "Invalid message content";
    logger.error("[messagesRepository] Invalid message content", {
      errors: contentValidation.error.issues,
      tags: ["validation", "error"],
    });
    throw new Error(error);
  }

  const optionsValidation = InsertMessageOptionsSchema.safeParse(options);
  if (!optionsValidation.success) {
    const errors = optionsValidation.error.issues
      .map((e) => `${e.path.join(".")}: ${e.message}`)
      .join(", ");
    logger.error("[messagesRepository] Invalid message options", {
      errors: optionsValidation.error.issues,
      tags: ["validation", "error"],
    });
    throw new Error(`Invalid message options: ${errors}`);
  }

  if (!z.string().uuid().safeParse(channelId).success) {
    throw new Error("Invalid channelId format");
  }
  if (!z.string().uuid().safeParse(senderId).success) {
    throw new Error("Invalid senderId format");
  }

  await ensureChannelMembership(channelId, senderId);

  const attachmentsPayload = (options.attachments ?? []).map((attachment) => ({
    id:
      attachment.id ??
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : undefined),
    name: attachment.name,
    path: attachment.path ?? null,
    url: attachment.url ?? null,
    type: attachment.type,
    size: attachment.size ?? null,
  }));

  const messageType =
    attachmentsPayload.length === 0
      ? "text"
      : attachmentsPayload.every((attachment) =>
            attachment.type?.startsWith("image/"),
          )
        ? "image"
        : "file";

  const { data, error } = await supabase
    .from("messages")
    .insert({
      channel_id: channelId,
      sender_id: senderId,
      content,
      reply_to_id: options.replyToId ?? null,
      attachments: attachmentsPayload,
      message_type: messageType,
      mentions: options.mentions ?? [],
    })
    .select(
      `
      *,
      senderprofile:profiles!messages_sender_id_fkey(first_name, last_name, avatar_url)
    `,
    )
    .single();

  if (error) throw error;
  const parsed = RawMessageSchema.parse(data);
  const normalized = {
    ...parsed,
    attachments: parsed.attachments ?? [],
    reply_to_message: Array.isArray(parsed.reply_to_message)
      ? (parsed.reply_to_message[0] ?? null)
      : (parsed.reply_to_message ?? null),
  };

  if (options.companyId && options.sourceLocale && content.trim()) {
    scheduleMessageTranslation({
      companyId: options.companyId,
      sourceId: normalized.id,
      sourceLocale: options.sourceLocale,
      content,
    });
  }

  return normalized as Message;
}