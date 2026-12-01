import type { ChannelMemberRecord } from "@/features/messages/channelScope";

export const MENTION_TOKEN_PATTERN =
  /@\[user:([0-9a-f-]{36})\|([^\]]+)\]/gi;

export type MentionMemberOption = {
  userId: string;
  label: string;
  searchText: string;
};

export type MentionParseSegment =
  | { kind: "text"; value: string }
  | { kind: "mention"; userId: string; label: string };

export function escapeMentionLabel(label: string): string {
  return label.replace(/[\[\]|]/g, " ").replace(/\s+/g, " ").trim();
}

export function buildMentionToken(userId: string, label: string): string {
  const safeLabel = escapeMentionLabel(label);
  return `@[user:${userId}|${safeLabel}]`;
}

export function parseMentionUserIds(content: string): string[] {
  const ids = new Set<string>();
  for (const match of content.matchAll(MENTION_TOKEN_PATTERN)) {
    const userId = match[1];
    if (userId) ids.add(userId);
  }
  return [...ids];
}

export function mentionsPayloadFromContent(content: string): { user_id: string }[] {
  return parseMentionUserIds(content).map((userId) => ({ user_id: userId }));
}

export function parseMentionSegments(content: string): MentionParseSegment[] {
  const segments: MentionParseSegment[] = [];
  let lastIndex = 0;
  const pattern = new RegExp(MENTION_TOKEN_PATTERN.source, "gi");
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        kind: "text",
        value: content.slice(lastIndex, match.index),
      });
    }
    segments.push({
      kind: "mention",
      userId: match[1],
      label: match[2],
    });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < content.length) {
    segments.push({ kind: "text", value: content.slice(lastIndex) });
  }

  if (segments.length === 0) {
    segments.push({ kind: "text", value: content });
  }

  return segments;
}

export function detectActiveMentionQuery(
  content: string,
  caretIndex: number,
): { start: number; query: string } | null {
  const safeCaret = Math.min(Math.max(caretIndex, 0), content.length);
  const prefix = content.slice(0, safeCaret);
  const atIndex = prefix.lastIndexOf("@");
  if (atIndex < 0) return null;

  const between = prefix.slice(atIndex + 1);
  if (between.includes("\n") || between.includes(" ")) return null;
  if (between.startsWith("[")) return null;

  return { start: atIndex, query: between };
}

export function applyMentionSelection(
  content: string,
  start: number,
  caretIndex: number,
  member: MentionMemberOption,
): { nextContent: string; nextCaret: number } {
  const before = content.slice(0, start);
  const after = content.slice(caretIndex);
  const token = buildMentionToken(member.userId, member.label);
  const spacer = after.startsWith(" ") || after.length === 0 ? "" : " ";
  const nextContent = `${before}${token}${spacer}${after}`;
  const nextCaret = before.length + token.length + spacer.length;
  return { nextContent, nextCaret };
}

export function memberMentionOptions(
  members: ChannelMemberRecord[],
  currentUserId: string | null | undefined,
  fallbackName: string,
): MentionMemberOption[] {
  return members
    .filter((member) => member.user_id && member.user_id !== currentUserId)
    .map((member) => {
      const label = [member.first_name, member.last_name]
        .filter((part): part is string => Boolean(part && part.trim()))
        .join(" ")
        .trim();
      const resolved = label || fallbackName;
      return {
        userId: member.user_id,
        label: resolved,
        searchText: resolved.toLowerCase(),
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));
}

export function filterMentionOptions(
  options: MentionMemberOption[],
  query: string,
): MentionMemberOption[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return options.slice(0, 8);
  return options
    .filter((option) => option.searchText.includes(normalized))
    .slice(0, 8);
}