import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import jiti from "jiti";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const importTs = jiti(import.meta.url, {
  alias: { "@": path.join(rootDir, "..", "src") },
});
const { attachmentExceedsLimit, MESSAGE_ATTACHMENT_MAX_BYTES } = importTs(
  "../src/features/messages/messageAttachmentLimits.ts",
);

assert.equal(attachmentExceedsLimit(MESSAGE_ATTACHMENT_MAX_BYTES), false);
assert.equal(attachmentExceedsLimit(MESSAGE_ATTACHMENT_MAX_BYTES + 1), true);
console.log("test-message-attachment-limits: ok");