import assert from "node:assert/strict";
import type { Message } from "@/types/messages";
import { buildMessageLayoutMeta, MESSAGE_GROUP_WINDOW_MS } from "./messageThreadLayout";

function stubMessage(overrides: Partial<Message> & { id: string; created_at: string }): Message {
  return {
    id: overrides.id,
    channel_id: "ch",
    content: overrides.content ?? "hi",
    created_at: overrides.created_at,
    updated_at: overrides.updated_at ?? overrides.created_at,
    senderid: overrides.senderid ?? overrides.sender_id ?? "u1",
    sender_id: overrides.sender_id ?? overrides.senderid ?? "u1",
    attachments: [],
    reply_toid: null,
    senderprofile: {
      first_name: "A",
      last_name: "B",
      avatar_url: null,
    },
    ...overrides,
  } as Message;
}

export function runMessageThreadLayoutTests() {
  const ownRow = [
    stubMessage({ id: "1", created_at: "2026-11-30T10:00:00Z", senderid: "me" }),
  ];
  const ownMeta = buildMessageLayoutMeta(ownRow, 0, ["me"]);
  assert.equal(ownMeta.mine, true);
  assert.equal(ownMeta.showSenderHeader, false);

  const groupedRows = [
    stubMessage({ id: "1", created_at: "2026-11-30T10:00:00Z", senderid: "other" }),
    stubMessage({ id: "2", created_at: "2026-11-30T10:02:00Z", senderid: "other" }),
  ];
  const groupedMeta = buildMessageLayoutMeta(groupedRows, 1, ["me"]);
  assert.equal(groupedMeta.isGroupedWithPrevious, true);
  assert.equal(groupedMeta.showSenderHeader, false);

  const later = new Date(
    Date.parse("2026-11-30T10:00:00Z") + MESSAGE_GROUP_WINDOW_MS + 1000,
  ).toISOString();
  const splitRows = [
    stubMessage({ id: "1", created_at: "2026-11-30T10:00:00Z", senderid: "other" }),
    stubMessage({ id: "2", created_at: later, senderid: "other" }),
  ];
  const splitMeta = buildMessageLayoutMeta(splitRows, 1, ["me"]);
  assert.equal(splitMeta.showSenderHeader, true);

  const caseMix = stubMessage({
    id: "mix",
    created_at: "2026-11-30T10:00:00Z",
    sender_id: "AbCdEf12-3456-7890-AbCd-Ef1234567890",
  });
  const caseMeta = buildMessageLayoutMeta(
    [caseMix],
    0,
    ["abcdef12-3456-7890-abcd-ef1234567890"],
  );
  assert.equal(caseMeta.mine, true);
}