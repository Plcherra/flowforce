import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { ScheduleSummary } from "@/features/scheduling/hooks/copilotSchedulerTypes";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

export function SmartFillCompactStatus({
  needsAttention,
  shiftCount,
  coverageTemplateCount,
  unassignedCount,
  understaffedCount,
  loading,
  onSuggestFills,
}: {
  needsAttention: number;
  shiftCount: number;
  coverageTemplateCount: number;
  unassignedCount: number;
  understaffedCount: number;
  loading: boolean;
  onSuggestFills: () => void;
}) {
  const { t } = useTranslation();
  const statusMessage =
    shiftCount === 0 && coverageTemplateCount === 0
      ? t("schedule.smartFillNoCoverageTargets")
      : shiftCount === 0
        ? t("schedule.smartFillNoShiftsThisWeek")
        : needsAttention > 0
          ? t("schedule.shiftsNeedCoverage", { count: needsAttention })
          : t("schedule.weekLooksCovered");

  return (
    <div className="space-y-2 rounded-lg border border-dashed border-border/70 p-2.5">
      <p
        className={cn(
          "text-sm",
          needsAttention > 0 && shiftCount > 0
            ? "font-medium text-warning-foreground" // pragma: allowlist secret
            : "text-muted-foreground",
        )}
      >
        {statusMessage}
      </p>
      {shiftCount > 0 && (unassignedCount > 0 || understaffedCount > 0) && (
        <p className="text-xs text-muted-foreground">
          {unassignedCount > 0
            ? t("literals.unassigned2", { unassignedCount })
            : null}
          {unassignedCount > 0 && understaffedCount > 0 ? " · " : null}
          {understaffedCount > 0
            ? t("literals.understaffed", { understaffedCount })
            : null}
        </p>
      )}
      <Button
        size="sm"
        className="w-full"
        onClick={onSuggestFills}
        disabled={loading}
      >
        <Sparkles className="mr-2 h-4 w-4" />
        {loading ? t("literals.buildingSuggestions") : t("literals.suggestFills")}
      </Button>
    </div>
  );
}

export function SmartFillMetricPill({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "caution" | "success";
}) {
  const toneClass =
    tone === "caution"
      ? "text-warning" // pragma: allowlist secret
      : tone === "success"
        ? "text-success"
        : "text-foreground";

  return (
    <div className="rounded-lg border border-border/70 px-2 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={`text-lg font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

export function SmartFillSectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="mb-2 flex items-center gap-2">
      {icon}
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
    </div>
  );
}

export function SmartFillSummaryList({ summary }: { summary: ScheduleSummary }) {
  const { t } = useTranslation();
  const employeeEntries = Object.entries(summary.hoursByEmployee)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{t("schedule.suggestedHours")}</span>
        <span className="font-medium">
          {summary.totalHours.toFixed(1)} {t("literals.hrs")}
        </span>
      </div>
      {employeeEntries.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {t("schedule.staffLoadInclCurrentWeek")}
          </p>
          <ul className="space-y-1">
            {employeeEntries.map(([employeeId, hours]) => (
              <li
                key={employeeId}
                className="flex items-center justify-between text-xs text-muted-foreground"
              >
                <span>
                  {t("literals.employee")} {employeeId.slice(0, 6)}
                </span>
                <span className="text-foreground">
                  {hours.toFixed(1)} {t("literals.hrs")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}