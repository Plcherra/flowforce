const MS_PER_DAY = 86_400_000;

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function calendarDaysBetween(earlier: Date, later: Date): number {
  const a = startOfLocalDay(earlier).getTime();
  const b = startOfLocalDay(later).getTime();
  return Math.round((b - a) / MS_PER_DAY);
}

/** Local calendar day key for grouping (viewer timezone). */
export function localDayKeyFromIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Compact roster times: clock today, weekday in the last week, else short date. */
export function formatChatRosterTime(
  value: string | null | undefined,
  locale: string,
  now = new Date(),
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const dayDiff = calendarDaysBetween(date, now);
  if (dayDiff === 0) {
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  if (dayDiff > 0 && dayDiff < 7) {
    return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
  }

  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  }).format(date);
}

/** Bubble footer: always clock time in the viewer's local timezone. */
export function formatChatBubbleTime(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export type ChatDayDividerLabels = {
  today: string;
  yesterday: string;
};

/** Centered day divider between message groups. */
export function formatChatDayDividerLabel(
  value: string | null | undefined,
  locale: string,
  labels: ChatDayDividerLabels,
  now = new Date(),
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const dayDiff = calendarDaysBetween(date, now);
  if (dayDiff === 0) return labels.today;
  if (dayDiff === 1) return labels.yesterday;
  if (dayDiff > 1 && dayDiff < 7) {
    return new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date);
  }
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  }).format(date);
}

/** @deprecated Use formatChatRosterTime for the chat list. */
export const formatChatTime = formatChatRosterTime;