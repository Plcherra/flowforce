import assert from "node:assert/strict";

import {
  mergeMessagePages,
  sortMessagesChronologically,
} from "@/features/messages/api/listMessagesWindow";
import type { Message } from "@/types/messages";

function mk(id: string, at: string): Message {
  return {
    id,
    channel_id: "ch",
    senderid: "u",
    content: id,
    created_at: at,
    updated_at: at,
    attachments: [],
    reply_toid: null,
  } as Message;
}

export function runListMessagesWindowTests() {
  const window = sortMessagesChronologically([
    mk("b", "2026-11-30T12:00:00.000Z"),
    mk("a", "2026-11-30T11:00:00.000Z"),
  ]);
  assert.equal(window[0]?.id, "a");
  assert.equal(window[1]?.id, "b");

  const merged = mergeMessagePages(
    [mk("older", "2026-11-30T09:00:00.000Z")],
    [mk("new", "2026-11-30T12:30:00.000Z")],
  );
  assert.equal(merged[0]?.id, "older");
  assert.equal(merged[merged.length - 1]?.id, "new");
}