import assert from "node:assert/strict";

import { formatChatTime } from "./chatTime";

const locale = "en-US";

{
  const now = new Date("2026-11-30T18:00:00.000Z");
  const label = formatChatTime("2026-11-30T15:30:00.000Z", locale, now);
  assert.match(label, /3:30/);
  assert.doesNotMatch(label, /Nov/);
}

{
  const now = new Date("2026-11-30T12:00:00.000Z");
  const label = formatChatTime("2026-11-28T10:00:00.000Z", locale, now);
  assert.match(label, /Sat/i);
}

{
  const now = new Date("2026-11-30T12:00:00.000Z");
  const label = formatChatTime("2026-11-18T10:00:00.000Z", locale, now);
  assert.match(label, /Nov\s+18/);
  assert.doesNotMatch(label, /:/);
}