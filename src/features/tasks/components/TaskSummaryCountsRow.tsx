import { useTranslation } from "react-i18next";
import type { StatusTabItem } from "@/features/tasks/utils/statusTabLayout";
import type { ReadinessFilter } from "@/features/tasks/utils/readinessFilters";
import { translatedReadinessHint, translatedStatusLabel } from "@/features/tasks/utils/taskCopy";

interface TaskSummaryCountsRowProps {
  isMobile?: boolean;
  statusTabs: StatusTabItem[];
  statusFilter: string;
  onStatusChange: (value: string) => void;
  readinessCounts: Record<ReadinessFilter | "missing_reminder", number>;
  readinessFilter: ReadinessFilter | "missing_reminder" | null;
  onReadinessFilterChange: (
    value: ReadinessFilter | "missing_reminder" | null,
  ) => void;
}

const readinessItems: Array<{
  key: ReadinessFilter | "missing_reminder";
  labelKey: string;
  hintKey?: string;
  destructive?: boolean;
}> = [
  { key: "overdue", labelKey: "tasks.overdue", destructive: true },
  { key: "unassigned", labelKey: "tasks.unassigned" },
  { key: "due", labelKey: "tasks.readinessDue" },
  {
    key: "missing_reminder",
    labelKey: "tasks.readinessMissingReminder",
    hintKey: "tasks.readinessHintMissingReminder",
  },
];

export function TaskSummaryCountsRow({
  isMobile = false,
  statusTabs,
  statusFilter,
  onStatusChange,
  readinessCounts,
  readinessFilter,
  onReadinessFilterChange,
}: TaskSummaryCountsRowProps) {
  const { t } = useTranslation();
  const pillScroll =
    "flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div
      className={isMobile ? "space-y-1.5" : "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"}
      data-testid="tasks-summary-counts"
    >
      <div className={pillScroll} data-testid="tasks-status-summary">
        {statusTabs.map((tab) => {
          const pressed = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={pressed}
              data-testid={`tasks-status-${tab.value}`}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                pressed
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-muted/60 text-foreground hover:bg-muted"
              }`}
              onClick={() => onStatusChange(tab.value)}
            >
              <span>{translatedStatusLabel(t, tab.value, tab.label)}</span>
              <span>{tab.count}</span>
            </button>
          );
        })}
      </div>
      <div
        className={pillScroll}
        data-testid="tasks-warnings"
        aria-label={t("tasks.warnings")}
      >
        {readinessItems.map((item) => {
          const count = readinessCounts[item.key];
          if (count === 0) return null;
          const pressed = readinessFilter === item.key;
          const hint =
            item.hintKey != null
              ? t(item.hintKey)
              : translatedReadinessHint(t, item.key as ReadinessFilter);
          return (
            <button
              key={item.key}
              type="button"
              title={hint}
              aria-pressed={pressed}
              data-testid={`tasks-readiness-${item.key}`}
              className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2 text-xs font-medium tabular-nums ${
                item.destructive
                  ? pressed
                    ? "border-destructive bg-destructive text-destructive-foreground"
                    : "border-destructive/50 bg-destructive/10 text-destructive"
                  : pressed
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-muted/50 text-muted-foreground"
              }`}
              onClick={() =>
                onReadinessFilterChange(pressed ? null : item.key)
              }
            >
              <span>{t(item.labelKey)}</span>
              <span>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}