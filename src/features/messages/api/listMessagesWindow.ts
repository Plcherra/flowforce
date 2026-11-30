import type { Message } from "@/types/messages";

export const MESSAGE_PAGE_SIZE = 50;

export type ListMessagesQueryOptions = {
  limit?: number;
  /** Load messages strictly newer than this ISO timestamp (realtime catch-up). */
  after?: string;
  /** Load messages strictly older than this ISO timestamp (scroll-up pagination). */
  before?: string;
};

/** Sort ascending for chat display (oldest at top, newest at bottom). */
export function sortMessagesChronologically(messages: Message[]): Message[] {
  return [...messages].sort(
    (left, right) =>
      new Date(left.created_at ?? 0).getTime() -
      new Date(right.created_at ?? 0).getTime(),
  );
}

export function mergeMessagePages(
  existing: Message[],
  incoming: Message[],
): Message[] {
  const byId = new Map<string, Message>();
  for (const message of existing) {
    byId.set(message.id, message);
  }
  for (const message of incoming) {
    byId.set(message.id, message);
  }
  return sortMessagesChronologically([...byId.values()]);
}