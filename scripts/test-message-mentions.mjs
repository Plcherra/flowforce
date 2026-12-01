import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import jiti from "jiti";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const importTs = jiti(import.meta.url, {
  alias: { "@": path.join(rootDir, "..", "src") },
});

const {
  buildMentionToken,
  parseMentionUserIds,
  parseMentionSegments,
  detectActiveMentionQuery,
} = importTs("../src/features/messages/mentions/messageMentions.ts");

const token = buildMentionToken(
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "Alex Rivera",
);
assert.equal(token, "@[user:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa|Alex Rivera]");
assert.deepEqual(parseMentionUserIds(`Hi ${token}`), [
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
]);

const segments = parseMentionSegments(
  'Hello @[user:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb|<img onerror=1>]',
);
assert.equal(segments.length, 2);
assert.equal(segments[1].kind, "mention");

assert.deepEqual(detectActiveMentionQuery("hey @al", 7), { start: 4, query: "al" });

console.log("test-message-mentions: ok");