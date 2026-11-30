import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { getTaskStatusBadgeClass } from "@/constants/taskStatus";
import type { TaskWithRelations } from "@/hooks/useTasks";
import { appLanguageFromTag } from "@/i18n/resolveLanguage";
import { formatTaskDueLabel } from "@/features/tasks/utils/formatTaskDue";
import {
  DEFAULT_SHOP_TIMEZONE,
  isTaskOverdue,
} from "@/features/tasks/utils/taskDueTiming";
import { isOpenTaskStatus } from "@/features/tasks/utils/simpleTaskWorkflow";
import { translatedStatusLabel } from "@/features/tasks/utils/taskCopy";
import type { DueBadge } from "../types/filters";
import type { SelectionHandlers } from "../hooks/useTaskSelection";

interface TaskMobileListRowProps {
  task: TaskWithRelations;
  dueBadge: DueBadge | null;
  highlighted: boolean;
  selectionHandlers: SelectionHandlers;
  timeZone?: string;
  onComplete?: (taskId: string) => void;
}

export function TaskMobileListRow({
  task,
  dueBadge,
  highlighted,
  selectionHandlers,
  timeZone = DEFAULT_SHOP_TIMEZONE,
  onComplete,
}: TaskMobileListRowProps) {
  const { t, i18n } = useTranslation();
  const language = appLanguageFromTag(i18n.language);
  const overdue = isTaskOverdue(task, timeZone);
  const assignee = task.assignedprofile
    ? `${task.assignedprofile.first_name ?? ""} ${task.assignedprofile.last_name ?? ""}`.trim()
    : t("tasks.unassigned");
  const dueLabel = formatTaskDueLabel(task, t, language, timeZone);
  const canComplete = Boolean(onComplete && isOpenTaskStatus(task.status));

  return (
    <article
      id={`task-mobile-row-${task.id}`}
      data-testid={`task-mobile-row-${task.id}`}
      data-highlighted={highlighted}
      className={`flex min-h-11 items-center gap-2 border-b border-border px-1 py-1.5 ${
        overdue ? "bg-destructive/[0.04]" : highlighted ? "bg-primary/5" : ""
      }`}
    >
      {canComplete ? (
        <Checkbox
          aria-label={t("tasks.markDone")}
          data-testid={`task-complete-${task.id}`}
          className="shrink-0"
          onCheckedChange={(value) => {
            if (value === true) onComplete?.(task.id);
          }}
        />
      ) : (
        <span className="w-4 shrink-0" aria-hidden />
      )}
      <button
        type="button"
        className="min-w-0 flex-1 truncate text-left text-sm font-medium"
        onClick={selectionHandlers.onClick}
        onKeyDown={selectionHandlers.onKeyDown}
        aria-label={t("tasks.openTask", { title: task.title ?? "" })}
      >
        {task.title}
      </button>
      <div className="flex max-w-[45%] shrink-0 items-center gap-1.5">
        {dueLabel ? (
          <span
            className={`truncate text-xs tabular-nums ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}
            data-testid="task-due-label"
          >
            {dueLabel}
          </span>
        ) : null}
        {dueBadge && overdue ? (
          <Badge variant="destructive" className="h-5 px-1 text-[10px]">
            {t("tasks.overdue")}
          </Badge>
        ) : null}
        <Badge
          className={`h-5 px-1.5 text-[10px] ${getTaskStatusBadgeClass(task.status)}`}
        >
          {translatedStatusLabel(t, task.status ?? "", task.status ?? "")}
        </Badge>
        <span
          className="max-w-[4.5rem] truncate text-xs text-muted-foreground sm:inline"
          data-testid="task-mobile-assignee"
        >
          {assignee}
        </span>
      </div>
    </article>
  );
}