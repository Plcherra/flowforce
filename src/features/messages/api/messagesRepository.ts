import i18n from "@/i18n/config";
import { z } from "zod";
import type { AppLanguage } from "@/i18n/resolveLanguage";
import { scheduleMessageTranslation } from "@/features/messages/scheduleMessage";
import { supabase } from "@/integrations/supabase/client";
import type {
  CreateChannelData,
  Message,
  MessageAttachment,
  MessageChannel,
  SearchResult,
} from "@/types/messages";
import { listVisibleChannels } from "@/features/messages/api/channelDirectory";
import {
  MESSAGE_PAGE_SIZE,
  sortMessagesChronologically,
  type ListMessagesQueryOptions,
} from "@/features/messages/api/listMessagesWindow";
import { logger } from "@/utils/logger";

import {
  ChannelMemberDetailSchema,
  InsertMessageOptionsSchema,
  MessageChannelSchema,
  MessageContentSchema,
  RawMessageSchema,
  SearchResultSchema,
  type ChannelMemberDetail,
} from "@/features/messages/api/messagesRepositorySchemas";

export type { ChannelMemberDetail } from "@/features/messages/api/messagesRepositorySchemas";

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

async function listChannels(
  userId: string,
  companyId?: string | null,
): Promise<MessageChannel[]> {
  return listVisibleChannels(userId, companyId);
}

async function createChannel(
  channelData: CreateChannelData,
  creatorId: string,
  companyId?: string | null,
): Promise<MessageChannel> {
  const { data, error } = await supabase
    .from("message_channels")
    .insert({
      company_id: channelData.company_id ?? companyId ?? null,
      name: channelData.name,
      description: channelData.description ?? null,
      type: channelData.type ?? "team",
      created_by: creatorId,
      department_id: channelData.departmentid ?? null,
      is_private: channelData.is_private ?? false,
    })
    .select(
      `
      *,
      channel_members(user_id, role, last_read_at)
    `,
    )
    .single();

  if (error) throw error;
  return MessageChannelSchema.parse(data) as MessageChannel;
}

async function addChannelMembers(
  channelId: string,
  members: { user_id: string; role?: string | null }[],
) {
  if (members.length === 0) return;

  // Insert members one by one to get better error messages if RLS fails
  // This also helps identify which specific member insertion fails
  const results = [];
  for (const member of members) {
    const insert = {
      channel_id: channelId,
      user_id: member.user_id,
      role: member.role ?? "member",
    };

    const { error, data } = await supabase
      .from("channel_members")
      .insert(insert)
      .select()
      .single();

    if (error) {
      // Create a proper Error object with Supabase error details
      const errorMessage =
        error.message || i18n.t("literals.failedToAddMemberToChannel", { user_id: member.user_id });
      const channelError = new Error(errorMessage);
      (
        channelError as Error & {
          code?: string;
          details?: string;
          hint?: string;
        }
      ).code = error.code;
      (
        channelError as Error & {
          code?: string;
          details?: string;
          hint?: string;
        }
      ).details = error.details;
      (
        channelError as Error & {
          code?: string;
          details?: string;
          hint?: string;
        }
      ).hint = error.hint;

      logger.error("Failed to add channel member", {
        error: channelError,
        context: {
          channelId,
          userId: member.user_id,
          role: member.role,
          errorCode: error.code,
          errorMessage: error.message,
          errorDetails: error.details,
          errorHint: error.hint,
          allMembers: members.map((m) => ({
            user_id: m.user_id,
            role: m.role,
          })),
        },
        tags: ["error", "channels"],
      });
      throw channelError;
    }

    if (data) results.push(data);
  }

  return results;
}

async function updateLastRead(channelId: string, userId: string) {
  const { error } = await supabase
    .from("channel_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("channel_id", channelId)
    .eq("user_id", userId);

  if (error) throw error;
}

async function listMessages(
  channelId: string,
  userId: string,
  options?: ListMessagesQueryOptions,
): Promise<Message[]> {
  await ensureChannelMembership(channelId, userId);

  const limit = options?.limit ?? MESSAGE_PAGE_SIZE;

  let query = supabase
    .from("messages")
    .select(
      `
      *,
      senderprofile:profiles!messages_sender_id_fkey(first_name, last_name, avatar_url)
    `,
    )
    .eq("channel_id", channelId);

  if (options?.after) {
    query = query
      .gt("created_at", options.after)
      .order("created_at", { ascending: true })
      .limit(limit);
  } else if (options?.before) {
    query = query
      .lt("created_at", options.before)
      .order("created_at", { ascending: false })
      .limit(limit);
  } else {
    query = query.order("created_at", { ascending: false }).limit(limit);
  }

  const { data, error } = await query;

  if (error) throw error;
  const parsed = RawMessageSchema.array().parse(data ?? []);
  const normalized = parsed.map((message) => ({
    ...message,
    attachments: message.attachments ?? [],
    reply_to_message: Array.isArray(message.reply_to_message)
      ? (message.reply_to_message[0] ?? null)
      : (message.reply_to_message ?? null),
  }));

  if (options?.after != null) {
    return normalized as Message[];
  }
  return sortMessagesChronologically(normalized as Message[]);
}

async function insertMessage(
  channelId: string,
  senderId: string,
  content: string,
  options: {
    replyToId?: string;
    attachments?: MessageAttachment[];
    companyId?: string;
    sourceLocale?: AppLanguage;
  } = {},
): Promise<Message> {
  // Phase 5: Validate inputs with Zod schemas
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

  // Validate channelId and senderId format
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

async function updateMessage(
  messageId: string,
  senderId: string,
  content: string,
  source?: { companyId: string; sourceLocale: AppLanguage },
): Promise<Message> {
  const { data, error } = await supabase
    .from("messages")
    .update({
      content,
      edited_at: new Date().toISOString(),
    })
    .eq("id", messageId)
    .eq("sender_id", senderId)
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

  if (source && content.trim()) {
    scheduleMessageTranslation({
      companyId: source.companyId,
      sourceId: messageId,
      sourceLocale: source.sourceLocale,
      content,
    });
  }

  return normalized as Message;
}

async function deleteMessage(messageId: string) {
  // RLS allows the sender or messages.manage. Filtering on the current
  // user's id made moderation delete nothing and still report success.
  const { error } = await supabase.from("messages").delete().eq("id", messageId);

  if (error) throw error;
}

async function searchMessages(
  query: string,
  userId: string,
  channelId?: string,
): Promise<SearchResult[]> {
  if (query.trim().length < 2) return [];

  let builder = supabase
    .from("messages")
    .select(
      `
      id,
      content,
      created_at,
      senderprofile:profiles!messages_sender_id_fkey(
        first_name,
        last_name,
        avatar_url
      ),
      channel:message_channels!inner(
        id,
        name,
        type,
        is_private,
        channel_members!inner(user_id)
      )
    `,
    )
    .textSearch("content", query)
    .eq("channel.channel_members.user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (channelId) {
    builder = builder.eq("channel_id", channelId);
  }

  const { data, error } = await builder;
  if (error) throw error;
  return SearchResultSchema.array().parse(data ?? []) as SearchResult[];
}

async function listChannelMembers(
  channelId: string,
  requestorId: string,
): Promise<ChannelMemberDetail[]> {
  await ensureChannelMembership(channelId, requestorId);
  const { data, error } = await supabase
    .from("channel_members")
    .select(
      `
      id,
      channel_id,
      user_id,
      role,
      joined_at,
      last_read_at,
      userprofile:profiles!channel_membersuser_id_fkey(
        first_name,
        last_name,
        email,
        avatar_url
      )
    `,
    )
    .eq("channel_id", channelId)
    .order("joined_at", { ascending: true });

  if (error) throw error;
  return ChannelMemberDetailSchema.array().parse(data ?? []);
}

async function updateMemberRole(memberId: string, newRole: string) {
  const { error } = await supabase
    .from("channel_members")
    .update({ role: newRole })
    .eq("id", memberId);
  if (error) throw error;
}

async function removeMember(memberId: string) {
  const { error } = await supabase
    .from("channel_members")
    .delete()
    .eq("id", memberId);
  if (error) throw error;
}

async function deleteChannel(
  channelId: string,
  userId: string,
  companyId?: string | null,
) {
  await ensureChannelMembership(channelId, userId);

  // Verify company_id for tenant isolation if provided
  if (companyId) {
    const { data: channelData, error: channelError } = await supabase
      .from("message_channels")
      .select("created_by, createdprofile:profiles!created_by(company_id)")
      .eq("id", channelId)
      .maybeSingle();

    if (channelError) throw channelError;
    if (!channelData) {
      throw new Error("Channel not found");
    }

    const createdProfile = channelData.createdprofile as
      | { company_id?: string }
      | undefined;
    const creatorCompanyId = createdProfile?.company_id;

    if (creatorCompanyId !== companyId) {
      throw new Error("Forbidden: Cannot delete channel from another company");
    }
  }

  const { error: messagesError } = await supabase
    .from("messages")
    .delete()
    .eq("channel_id", channelId);
  if (messagesError) throw messagesError;

  const { error: membersError } = await supabase
    .from("channel_members")
    .delete()
    .eq("channel_id", channelId);
  if (membersError) throw membersError;

  const { error } = await supabase
    .from("message_channels")
    .delete()
    .eq("id", channelId);
  if (error) throw error;
}

export const messagesRepository = {
  listChannels,
  createChannel,
  addChannelMembers,
  updateLastRead,
  listMessages,
  insertMessage,
  updateMessage,
  searchMessages,
  listChannelMembers,
  updateMemberRole,
  removeMember,
  deleteMessage,
  deleteChannel,
};
