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
  applyMentionSelection,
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

const tokenNoTrailingSpace = buildMentionToken(
  "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  "Lila Ember",
);
const glued = `${tokenNoTrailingSpace}please confirm`;
const gluedSegments = parseMentionSegments(glued);
assert.equal(gluedSegments[0].kind, "mention");
assert.equal(gluedSegments[1].kind, "text");
assert.equal(gluedSegments[1].value, "please confirm");

const spaced = `Hi ${tokenNoTrailingSpace} please confirm`;
const spacedSegments = parseMentionSegments(spaced);
const spacedTail = spacedSegments.find(
  (segment) => segment.kind === "text" && segment.value.startsWith(" please"),
);
assert.ok(spacedTail, "trailing text should retain leading whitespace");
assert.equal(spacedTail.value, " please confirm");

const member = {
  userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  label: "Lightning H",
  searchText: "lightning h",
};
const picked = applyMentionSelection("Hey @lplease confirm", 4, 6, member);
assert.match(
  picked.nextContent,
  /\] please confirm$/,
  "mention pick should insert a trailing space before glued following text",
);

const pickedAtEnd = applyMentionSelection("ping @l", 5, 7, member);
assert.ok(pickedAtEnd.nextContent.endsWith("] "));

console.log("test-message-mentions: ok");