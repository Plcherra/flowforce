import { z } from "zod";

const ProfileSchema = z.object({
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
});

const ChannelMemberSchema = z.object({
  user_id: z.string(),
  role: z.string().default("member"),
  last_read_at: z.string().nullable().optional(),
  notifications_muted: z.boolean().optional(),
});

const DepartmentSchema = z.object({
  name: z.string().nullable().optional(),
});

const MessageChannelSchema = z
  .object({
    id: z.string(),
    company_id: z.string().nullable().optional(),
    name: z.string(),
    description: z.string().nullable().optional(),
    type: z.string(),
    created_by: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    departmentid: z.string().nullable().optional(),
    is_private: z.boolean().nullable().optional(),
    channel_members: z.array(ChannelMemberSchema).default([]),
    createdprofile: ProfileSchema.omit({ avatar_url: true }).optional(),
    department: DepartmentSchema.nullable().optional(),
  })
  .passthrough();

const AttachmentSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  path: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  size: z.number().nullable().optional(),
});

const ReplySenderSchema = ProfileSchema.omit({ avatar_url: true });

const RawMessageSchema = z
  .object({
    id: z.string(),
    channel_id: z.string(),
    sender_id: z.string().optional(),
    senderid: z.string().optional(),
    senderId: z.string().optional(),
    content: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    reply_to_id: z.string().nullable().optional(),
    reply_toid: z.string().nullable().optional(),
    message_type: z.string().nullable().optional(),
    attachments: z.array(AttachmentSchema).nullable().optional(),
    senderprofile: ProfileSchema.nullable().optional(),
    reply_to_message: z
      .union([
        z
          .array(
            z.object({
              content: z.string().nullable().optional(),
              senderprofile: ReplySenderSchema.optional(),
            }),
          )
          .nullable(),
        z.object({
          content: z.string().nullable().optional(),
          senderprofile: ReplySenderSchema.optional(),
        }),
        z.null(),
        z.undefined(),
      ])
      .optional(),
  })
  .passthrough()
  .transform((message) => ({
    ...message,
    senderid: message.senderid ?? message.sender_id ?? message.senderId ?? "",
    sender_id: message.sender_id ?? message.senderid ?? message.senderId ?? "",
    reply_toid: message.reply_toid ?? message.reply_to_id ?? null,
    senderprofile: message.senderprofile ?? {
      first_name: "",
      last_name: "",
      avatar_url: null,
    },
  }));

const SearchResultSchema = z
  .object({
    id: z.string(),
    content: z.string(),
    created_at: z.string(),
    senderprofile: ProfileSchema,
    channel: z.object({
      id: z.string(),
      name: z.string(),
      type: z.string().nullable().optional(),
      is_private: z.boolean().nullable().optional(),
    }),
  })
  .passthrough();

const ChannelMemberDetailSchema = z
  .object({
    id: z.string().optional(),
    channel_id: z.string(),
    user_id: z.string(),
    role: z.string().nullable().optional(),
    joined_at: z.string().optional(),
    last_read_at: z.string().nullable().optional(),
    userprofile: z
      .object({
        first_name: z.string().nullable().optional(),
        last_name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        avatar_url: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();

export type ChannelMemberDetail = z.infer<typeof ChannelMemberDetailSchema>;


const MessageContentSchema = z
  .string()
  .min(1, "Message content cannot be empty")
  .max(10000, "Message content must be less than 10000 characters");

const MessageAttachmentInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  path: z.string().min(1).max(1024).nullable().optional(),
  url: z.string().url().nullable().optional(),
  type: z.string().max(100).nullable().optional(),
  size: z.number().int().positive().nullable().optional(),
});

const MentionUserSchema = z.object({
  user_id: z.string().uuid(),
});

const InsertMessageOptionsSchema = z.object({
  replyToId: z.string().uuid().optional(),
  attachments: z
    .array(MessageAttachmentInputSchema)
    .max(10, "Maximum 10 attachments allowed")
    .optional(),
  mentions: z.array(MentionUserSchema).max(50).optional(),
});


export {
  MessageChannelSchema,
  RawMessageSchema,
  SearchResultSchema,
  ChannelMemberDetailSchema,
  MessageContentSchema,
  MessageAttachmentInputSchema,
  InsertMessageOptionsSchema,
};
