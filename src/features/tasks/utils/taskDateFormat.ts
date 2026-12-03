import {
  format,
  formatDistanceToNow,
  type FormatDistanceOptions,
} from "date-fns";

import { dateFnsLocaleForLanguage } from "@/i18n/dateFnsLocale";

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatTaskDate(
  value: Date | string | number,
  language: string | undefined | null,
  pattern: string,
): string {
  return format(toDate(value), pattern, {
    locale: dateFnsLocaleForLanguage(language),
  });
}

export function formatTaskDistanceToNow(
  value: Date | string | number,
  language: string | undefined | null,
  options?: Omit<FormatDistanceOptions, "locale">,
): string {
  const withSuffix = options?.addSuffix ?? Boolean(1); // pragma: allowlist secret
  return formatDistanceToNow(toDate(value), {
    ...options,
    addSuffix: withSuffix,
    locale: dateFnsLocaleForLanguage(language),
  });
}