import { useTranslation } from "react-i18next";
import type { StatusTabItem } from "@/features/tasks/utils/statusTabLayout";
import type { ReadinessFilter } from "@/features/tasks/utils/readinessFilters";
import { translatedReadinessHint, translatedStatusLabel } from "@/features/tasks/utils/taskCopy";

interface TaskSummaryCountsRowProps {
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
  statusTabs,
  statusFilter,
  onStatusChange,
  readinessCounts,
  readinessFilter,
  onReadinessFilterChange,
}: TaskSummaryCountsRowProps) {
  const { t } = useTranslation();
  return (
    <div
      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      data-testid="tasks-summary-counts"
    >
      <div
        className="flex flex-wrap items-center gap-1.5"
        data-testid="tasks-status-summary"
      >
        {statusTabs.map((tab) => {
          const pressed = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={pressed}
              data-testid={`tasks-status-${tab.value}`}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium tabular-nums transition-colors ${
                pressed
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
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
        className="flex flex-wrap items-center gap-1.5"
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
              : translatedReadinessHint(
                  t,
                  item.key as ReadinessFilter,
                );
          return (
            <button
              key={item.key}
              type="button"
              title={hint}
              aria-pressed={pressed}
              data-testid={`tasks-readiness-${item.key}`}
              className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 text-xs tabular-nums ${
                item.destructive
                  ? pressed
                    ? "border-destructive bg-destructive/15 text-destructive"
                    : "border-destructive/40 bg-destructive/5 text-destructive"
                  : pressed
                    ? "border-primary bg-primary/10"
                    : "border-border bg-muted/40 text-muted-foreground"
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