import assert from "node:assert/strict";
import {
  formatSubmissionTimestamp,
  resolveSubmissionTimestamp,
  submissionTimestampForInsert,
} from "./submissionTimestamp";

assert.equal(resolveSubmissionTimestamp(null), null);
assert.equal(resolveSubmissionTimestamp("1970-01-01T00:00:00.000Z"), null);
assert.ok(resolveSubmissionTimestamp("2026-06-01T12:00:00.000Z"));

const formatted = formatSubmissionTimestamp(
  "2026-06-01T12:00:00.000Z",
  "en-GB",
  "—",
);
assert.match(formatted, /2026/);
assert.equal(
  formatSubmissionTimestamp("1970-01-01T00:00:00.000Z", "en", "Date unknown"),
  "Date unknown",
);
assert.equal(
  formatSubmissionTimestamp(null, "en", "Date unknown"),
  "Date unknown",
);

const inserted = submissionTimestampForInsert();
assert.ok(resolveSubmissionTimestamp(inserted));

console.log("submissionTimestamp tests passed");