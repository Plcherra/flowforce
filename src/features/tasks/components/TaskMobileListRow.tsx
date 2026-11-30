import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

function assigneeInitials(task: TaskWithRelations): string {
  const profile = task.assignedprofile;
  if (!profile) return "—";
  const first = profile.first_name?.trim().charAt(0) ?? "";
  const last = profile.last_name?.trim().charAt(0) ?? "";
  return (first + last).toUpperCase() || "—";
}

export function TaskMobileListRow({
  task,
  dueBadge: _dueBadge,
  highlighted,
  selectionHandlers,
  timeZone = DEFAULT_SHOP_TIMEZONE,
  onComplete,
}: TaskMobileListRowProps) {
  const { t, i18n } = useTranslation();
  const language = appLanguageFromTag(i18n.language);
  const overdue = isTaskOverdue(task, timeZone);
  const dueLabel = formatTaskDueLabel(task, t, language, timeZone);
  const canComplete = Boolean(onComplete && isOpenTaskStatus(task.status));
  const statusShort = translatedStatusLabel(t, task.status ?? "", task.status ?? "");

  return (
    <article
      id={`task-mobile-row-${task.id}`}
      data-testid={`task-mobile-row-${task.id}`}
      data-highlighted={highlighted}
      className={`flex min-h-[3.25rem] gap-2 border-b border-border px-1 py-2 ${
        overdue ? "bg-destructive/[0.04]" : highlighted ? "bg-primary/5" : ""
      }`}
    >
      {canComplete ? (
        <Checkbox
          aria-label={t("tasks.markDone")}
          data-testid={`task-complete-${task.id}`}
          className="mt-0.5 shrink-0"
          onCheckedChange={(value) => {
            if (value === true) onComplete?.(task.id);
          }}
        />
      ) : (
        <span className="mt-0.5 w-4 shrink-0" aria-hidden />
      )}
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={selectionHandlers.onClick}
        onKeyDown={selectionHandlers.onKeyDown}
        aria-label={t("tasks.openTask", { title: task.title ?? "" })}
      >
        <p className="line-clamp-1 text-sm font-medium">{task.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {dueLabel ? (
            <span
              className={overdue ? "font-medium text-destructive" : "tabular-nums"}
              data-testid="task-due-label"
            >
              {dueLabel}
            </span>
          ) : (
            <span>{t("tasks.notSet")}</span>
          )}
          <span aria-hidden>·</span>
          <Badge
            variant="outline"
            className={`h-5 max-w-[5.5rem] shrink-0 truncate border-0 px-1.5 text-[10px] font-normal ${getTaskStatusBadgeClass(task.status)}`}
          >
            {statusShort}
          </Badge>
          <Avatar className="h-5 w-5 shrink-0" data-testid="task-mobile-assignee">
            <AvatarFallback className="text-[9px]">
              {assigneeInitials(task)}
            </AvatarFallback>
          </Avatar>
        </div>
      </button>
    </article>
  );
}