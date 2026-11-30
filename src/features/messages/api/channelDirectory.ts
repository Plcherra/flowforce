import { z } from "zod";

import { supabase as db } from "@/integrations/supabase/client"; // pragma: allowlist secret
import type { MessageChannel } from "@/types/messages";
import {
  channelIsVisible,
  withParticipantNames,
  type DirectoryChannel,
  type ParticipantProfile,
} from "@/features/messages/channelScope";

const MemberSchema = z
  .object({
    user_id: z.string(),
    role: z.string().nullable().optional(),
    last_read_at: z.string().nullable().optional(),
  })
  .passthrough();

const ChannelSchema = z
  .object({
    id: z.string(),
    company_id: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    type: z.string().nullable().optional(),
    created_by: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    is_private: z.boolean().nullable().optional(),
    channel_members: z.array(MemberSchema).nullable().optional(),
  })
  .passthrough();

const ProfileSchema = z.object({
  id: z.string(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
});

const CHANNEL_ID_CHUNK = 12;
const PREVIEW_MAX = 72;

type ChannelRowSnapshot = {
  id: string;
  last_message_at?: string | null;
};

type ChannelLatestMeta = {
  at: string;
  preview: string | null;
};

function truncatePreview(content: string | null | undefined): string | null {
  const trimmed = (content ?? "").trim();
  if (!trimmed) return null;
  if (trimmed.length <= PREVIEW_MAX) return trimmed;
  return `${trimmed.slice(0, PREVIEW_MAX - 1)}…`;
}

async function perChannelLatestMeta(
  channelIds: string[],
  into: Map<string, ChannelLatestMeta>,
) {
  for (let index = 0; index < channelIds.length; index += CHANNEL_ID_CHUNK) {
    const chunk = channelIds.slice(index, index + CHANNEL_ID_CHUNK);
    await Promise.all(
      chunk.map(async (channelId) => {
        const { data, error } = await db
          .from("messages")
          .select("created_at, content")
          .eq("channel_id", channelId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!error && data?.created_at) {
          into.set(channelId, {
            at: data.created_at,
            preview: truncatePreview(data.content),
          });
        }
      }),
    );
  }
}

async function rpcLatestTimes(channelIds: string[]): Promise<Map<string, string> | null> {
  const { data, error } = await db.rpc("message_channel_latest_times", {
    p_channel_ids: channelIds,
  });
  if (error) return null;
  const latest = new Map<string, string>();
  for (const row of data ?? []) {
    const channelId = (row as { channel_id?: string }).channel_id;
    const stamp = (row as { last_message_at?: string }).last_message_at;
    if (channelId && stamp) {
      latest.set(channelId, stamp);
    }
  }
  return latest;
}

async function fillMissingPreviews(latest: Map<string, ChannelLatestMeta>) {
  const ids = [...latest.entries()]
    .filter(([, value]) => value.preview === null)
    .map(([id]) => id);
  if (ids.length === 0) return;
  const fetched = new Map<string, ChannelLatestMeta>();
  await perChannelLatestMeta(ids, fetched);
  for (const [id, meta] of fetched) {
    const current = latest.get(id);
    if (!current) continue;
    latest.set(id, {
      at: current.at || meta.at,
      preview: meta.preview,
    });
  }
}

async function resolveChannelLatestMeta(
  channelRows: ChannelRowSnapshot[],
): Promise<Map<string, ChannelLatestMeta>> {
  const latest = new Map<string, ChannelLatestMeta>();
  const needsLookup: string[] = [];

  for (const row of channelRows) {
    if (row.last_message_at) {
      latest.set(row.id, { at: row.last_message_at, preview: null });
    } else {
      needsLookup.push(row.id);
    }
  }

  if (needsLookup.length === 0) {
    await fillMissingPreviews(latest);
    return latest;
  }

  const fromRpc = await rpcLatestTimes(needsLookup);
  if (fromRpc) {
    for (const id of needsLookup) {
      const stamp = fromRpc.get(id);
      if (stamp) {
        latest.set(id, { at: stamp, preview: null });
      }
    }
    const stillMissing = needsLookup.filter((id) => !latest.has(id));
    const previewLookup = stillMissing.length > 0 ? stillMissing : needsLookup;
    const withPreview = new Map<string, ChannelLatestMeta>();
    await perChannelLatestMeta(previewLookup, withPreview);
    for (const [id, meta] of withPreview) {
      const existing = latest.get(id);
      latest.set(id, {
        at: existing?.at ?? meta.at,
        preview: meta.preview,
      });
    }
    await fillMissingPreviews(latest);
    return latest;
  }

  await perChannelLatestMeta(needsLookup, latest);
  await fillMissingPreviews(latest);
  return latest;
}

async function participantProfiles(userIds: string[]) {
  if (userIds.length === 0) return [] as ParticipantProfile[];
  const { data, error } = await db
    .from("profiles")
    .select("id, first_name, last_name, avatar_url")
    .in("id", userIds);
  if (error) throw error;
  return ProfileSchema.array().parse(data ?? []);
}

export async function listVisibleChannels(
  userId: string,
  companyId?: string | null,
): Promise<MessageChannel[]> {
  let query = db
    .from("message_channels")
    .select(
      `
      id,
      company_id,
      name,
      description,
      type,
      created_by,
      created_at,
      updated_at,
      is_private,
      department_id,
      channel_members(user_id, role, last_read_at)
    `,
    )
    .order("updated_at", { ascending: false });

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw error;

  const parsed = ChannelSchema.array().parse(data ?? []) as DirectoryChannel[];
  const visible = parsed.filter((channel) =>
    channelIsVisible(channel, userId, companyId),
  );
  const memberIds = [
    ...new Set(
      visible.flatMap((channel) =>
        (channel.channel_members ?? []).map((member) => member.user_id),
      ),
    ),
  ];
  const profiles = await participantProfiles(memberIds);
  const named = withParticipantNames(visible, profiles);
  const latest = await resolveChannelLatestMeta(
    named.map((channel) => ({ id: channel.id, last_message_at: null })),
  );

  return named.map((channel) => ({
    ...channel,
    name: channel.name ?? "",
    type: channel.type ?? "team",
    latest_message_at: latest.get(channel.id)?.at ?? null,
    latest_message_preview: latest.get(channel.id)?.preview ?? null,
    channel_members: (channel.channel_members ?? []).map((member) => ({
      user_id: member.user_id,
      role: member.role || "member",
      last_read_at: member.last_read_at ?? null,
      first_name: member.first_name ?? null,
      last_name: member.last_name ?? null,
      avatar_url: member.avatar_url ?? null,
    })),
  })) as MessageChannel[];
}
