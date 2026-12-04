const EPOCH_CUTOFF_MS = Date.UTC(1971, 0, 1);

export function resolveSubmissionTimestamp(
  value?: string | null,
): Date | null {
  if (!value) return null;
  const date = new Date(value);
  const time = date.getTime();
  if (Number.isNaN(time) || time < EPOCH_CUTOFF_MS) return null;
  return date;
}

export function formatSubmissionTimestamp(
  value: string | null | undefined,
  locale: string,
  unavailableLabel: string,
): string {
  const date = resolveSubmissionTimestamp(value);
  if (!date) return unavailableLabel;
  return date.toLocaleString(locale);
}

export function submissionTimestampForInsert(
  explicit?: string | null,
): string {
  if (explicit && resolveSubmissionTimestamp(explicit)) return explicit;
  return new Date().toISOString();
}