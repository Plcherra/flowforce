import { useMemo } from "react";
import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
import "dayjs/locale/de";
import "dayjs/locale/es";
import "dayjs/locale/fr";
import "dayjs/locale/it";
import "dayjs/locale/pt";
import { useTranslation } from "react-i18next";

dayjs.extend(localizedFormat);

export const AVAILABILITY_DAY_LABEL_KEYS = [
  "schedule.dayMonShort",
  "schedule.dayTueShort",
  "schedule.dayWedShort",
  "schedule.dayThuShort",
  "schedule.dayFriShort",
  "schedule.daySatShort",
  "schedule.daySunShort",
] as const;

function resolvedDayjsLocale(language: string | undefined) {
  return (language || "en").split("-")[0]?.toLowerCase() || "en";
}

export function useAvailabilityWeekFormatting(weekStart: string) {
  const { t, i18n } = useTranslation();
  const localeCode = resolvedDayjsLocale(i18n.resolvedLanguage || i18n.language);

  const weekStartLabel = useMemo(
    () => dayjs(weekStart).locale(localeCode).format("LL"),
    [localeCode, weekStart],
  );

  const formatLocalizedDate = (isoDate: string) =>
    dayjs(isoDate).locale(localeCode).format("LL");

  const weekdayLabels = useMemo(
    () => AVAILABILITY_DAY_LABEL_KEYS.map((key) => t(key)),
    [t],
  );

  return { weekStartLabel, formatLocalizedDate, weekdayLabels };
}