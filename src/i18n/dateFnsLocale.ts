import { de, enUS, es, fr, it, pt } from "date-fns/locale";
import type { Locale } from "date-fns";

import { appLanguageFromTag, type AppLanguage } from "@/i18n/resolveLanguage";

const DATE_FNS_LOCALES: Record<AppLanguage, Locale> = {
  en: enUS,
  es,
  pt,
  fr,
  it,
  de,
};

/** Maps a resolved app language tag to the matching date-fns locale. */
export function dateFnsLocaleForLanguage(language: string | undefined | null): Locale {
  const code = appLanguageFromTag(language ?? undefined);
  return DATE_FNS_LOCALES[code] ?? enUS;
}