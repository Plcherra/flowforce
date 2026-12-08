import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { DailyGridStats } from "@/features/scheduling/utils/hoursCalculation";
import { dayIso } from "@/features/scheduling/utils/gridIndexes";

interface WeekGridFooterProps {
  weekDays: Date[];
  dailyGridStats: Map<string, DailyGridStats>;
}

function coverageTone(ratio: number): string {
  if (ratio >= 1) return "bg-success/15 text-success";
  if (ratio >= 0.5) return "bg-warning/15 text-warning-foreground";
  return "bg-destructive/15 text-destructive";
}

export function WeekGridFooter({
  weekDays,
  dailyGridStats,
}: WeekGridFooterProps) {
  const { t } = useTranslation();
  return (
    <div
      className="grid grid-cols-8 border-t bg-muted/30 relative z-10"
      data-testid="schedule-grid-footer"
    >
      <div className="p-2 text-xs font-medium text-muted-foreground border-r flex items-center">
        {t("schedule.laborCoverage")}
      </div>
      {weekDays.map((day) => {
        const key = dayIso(day);
        const stats = dailyGridStats.get(key);
        const laborHours = stats?.laborHours ?? 0;
        const shiftCount = stats?.shiftCount ?? 0;
        const coveragePct =
          shiftCount > 0 ? Math.round((stats?.coverageRatio ?? 0) * 100) : null;

        return (
          <div
            key={`footer-${key}`}
            data-testid={`schedule-grid-footer-${key}`}
            className="border-l p-2 text-center"
          >
            <div className="text-xs font-medium">{laborHours}h</div>
            <span
              className={cn(
                "inline-block mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium",
                coveragePct === null
                  ? "bg-muted text-muted-foreground"
                  : coverageTone(stats?.coverageRatio ?? 0),
              )}
            >
              {coveragePct === null ? "—" : `${coveragePct}%`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
