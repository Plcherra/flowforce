import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import jiti from "jiti";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const importTs = jiti(import.meta.url, {
  alias: { "@": path.join(rootDir, "..", "src") },
});

const { selectMessagePushRecipientUserIds } = importTs(
  "../src/features/messages/push/messagePushFanout.ts",
);

const members = [
  { userId: "sender-1" },
  { userId: "user-a" },
  { userId: "user-b", notificationsMuted: true },
  { userId: "user-c" },
];

const basePreferences = [
  { userId: "user-a", messagesEnabled: true },
  { userId: "user-b", messagesEnabled: true },
  { userId: "user-c", messagesEnabled: true },
];

const withoutMention = selectMessagePushRecipientUserIds({
  senderId: "sender-1",
  members,
  mentionUserIds: [],
  preferences: basePreferences,
});
assert.deepEqual(withoutMention.sort(), ["user-a", "user-c"]);

const withMention = selectMessagePushRecipientUserIds({
  senderId: "sender-1",
  members,
  mentionUserIds: ["user-b"],
  preferences: basePreferences,
});
assert.ok(withMention.includes("user-b"));

console.log("test-message-push-fanout: ok");