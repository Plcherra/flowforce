import type { Message } from "@/types/messages";
import { messageSenderId } from "@/features/messages/threadReplies";

export const MESSAGE_GROUP_WINDOW_MS = 5 * 60 * 1000;

export type MessageLayoutMeta = {
  mine: boolean;
  isGroupedWithPrevious: boolean;
  showSenderHeader: boolean;
  showAvatarColumn: boolean;
};

export function messageTimestampMs(value: string | null | undefined): number {
  if (!value) return Number.NaN;
  const stamp = new Date(value).getTime();
  return Number.isNaN(stamp) ? Number.NaN : stamp;
}

function normalizeActorId(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function buildMessageLayoutMeta(
  messages: Message[],
  index: number,
  viewerIds: string[],
): MessageLayoutMeta {
  const message = messages[index];
  const senderId = messageSenderId(message);
  const senderKey = normalizeActorId(senderId);
  const mine =
    senderKey.length > 0 &&
    viewerIds.some(
      (viewerId) => normalizeActorId(viewerId).length > 0 && normalizeActorId(viewerId) === senderKey,
    );
  const previous = index > 0 ? messages[index - 1] : null;
  if (!previous) {
    return {
      mine,
      isGroupedWithPrevious: false,
      showSenderHeader: !mine,
      showAvatarColumn: !mine,
    };
  }

  const sameSender = messageSenderId(previous) === senderId;
  const delta =
    messageTimestampMs(message.created_at) -
    messageTimestampMs(previous.created_at);
  const isGroupedWithPrevious =
    sameSender &&
    Number.isFinite(delta) &&
    delta >= 0 &&
    delta <= MESSAGE_GROUP_WINDOW_MS;

  return {
    mine,
    isGroupedWithPrevious,
    showSenderHeader: !mine && !isGroupedWithPrevious,
    showAvatarColumn: !mine,
  };
}