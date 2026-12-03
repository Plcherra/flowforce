export type MessagePushMember = {
  userId: string;
  notificationsMuted?: boolean;
};

export type MessagePushPreferenceRow = {
  userId: string;
  messagesEnabled: boolean;
  quietHoursActive?: boolean;
};

export type MessagePushFanoutInput = {
  senderId: string;
  members: MessagePushMember[];
  mentionUserIds: string[];
  preferences: MessagePushPreferenceRow[];
};

export function normalizeMentionUserIds(ids: string[]): Set<string> {
  return new Set(
    ids
      .map((id) => id.trim().toLowerCase())
      .filter((id) => id.length > 0),
  );
}

/**
 * Mirrors enqueue_message_push_fanout recipient filtering (per user, before devices).
 */
export function selectMessagePushRecipientUserIds(
  input: MessagePushFanoutInput,
): string[] {
  const sender = input.senderId.trim().toLowerCase();
  const mentions = normalizeMentionUserIds(input.mentionUserIds);
  const prefByUser = new Map(
    input.preferences.map((row) => [row.userId.trim().toLowerCase(), row]),
  );

  const recipients: string[] = [];

  for (const member of input.members) {
    const userId = member.userId?.trim();
    if (!userId || userId.toLowerCase() === sender) continue;

    const mentioned = mentions.has(userId.toLowerCase());
    if (member.notificationsMuted && !mentioned) continue;

    const prefs = prefByUser.get(userId.toLowerCase());
    const messagesEnabled = prefs?.messagesEnabled ?? true;
    const quietHoursActive = prefs?.quietHoursActive ?? false;

    if (!messagesEnabled && !mentioned) continue;
    if (quietHoursActive && !mentioned) continue;

    recipients.push(userId);
  }

  return [...new Set(recipients)];
}