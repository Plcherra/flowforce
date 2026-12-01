import assert from "node:assert/strict";

import {
  formatChatBubbleTime,
  formatChatDayDividerLabel,
  formatChatRosterTime,
} from "./chatTime";

const locale = "en-US";

{
  const now = new Date("2026-11-30T18:00:00.000Z");
  const label = formatChatRosterTime("2026-11-30T15:30:00.000Z", locale, now);
  assert.match(label, /3:30/);
  assert.doesNotMatch(label, /Nov/);
}

{
  const now = new Date("2026-11-30T12:00:00.000Z");
  const label = formatChatRosterTime("2026-11-28T10:00:00.000Z", locale, now);
  assert.match(label, /Sat/i);
}

{
  const bubble = formatChatBubbleTime("2026-11-28T10:00:00.000Z", locale);
  assert.match(bubble, /:/);
  assert.doesNotMatch(bubble, /Sat|Mon/i);
}

{
  const now = new Date("2026-11-30T12:00:00.000Z");
  const divider = formatChatDayDividerLabel(
    "2026-11-28T10:00:00.000Z",
    locale,
    { today: "Today", yesterday: "Yesterday" },
    now,
  );
  assert.match(divider, /Friday|Saturday/i);
}