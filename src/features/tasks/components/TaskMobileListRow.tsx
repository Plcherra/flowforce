import { useTranslation } from "react-i18next";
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
import { translatedStatusLabel } from "@/features/tasks/utils/taskCopy";
import { taskRowClosureState } from "@/features/tasks/utils/taskListRowClosure";
import { TaskListRowLeading } from "@/features/tasks/components/TaskListRowLeading";
import { cn } from "@/lib/utils";
import type { DueBadge } from "../types/filters";
import type { SelectionHandlers } from "../hooks/useTaskSelection";

interface TaskMobileListRowProps {
  task: TaskWithRelations;
  dueBadge: DueBadge | null;
  highlighted: boolean;
  selectionHandlers: SelectionHandlers;
  rowSelected: boolean;
  onToggleRowSelected: () => void;
  timeZone?: string;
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
  rowSelected,
  onToggleRowSelected,
  timeZone = DEFAULT_SHOP_TIMEZONE,
}: TaskMobileListRowProps) {
  const { t, i18n } = useTranslation();
  const language = appLanguageFromTag(i18n.language);
  const closureState = taskRowClosureState(task.status);
  const closedRow = closureState !== "open";
  const overdue = !closedRow && isTaskOverdue(task, timeZone);
  const dueLabel = formatTaskDueLabel(task, t, language, timeZone);
  const statusShort = translatedStatusLabel(t, task.status ?? "", task.status ?? "");

  return (
    <article
      id={`task-mobile-row-${task.id}`}
      data-testid={`task-mobile-row-${task.id}`}
      data-highlighted={highlighted}
      data-closure={closureState}
      className={cn(
        "flex min-h-[3.25rem] gap-1 border-b border-border px-1 py-2",
        overdue && "bg-destructive/[0.04]",
        highlighted && "bg-primary/5",
        rowSelected && "bg-primary/[0.08]",
        closedRow && "opacity-90",
      )}
    >
      <TaskListRowLeading
        taskId={task.id}
        closureState={closureState}
        rowSelected={rowSelected}
        onToggleRowSelected={onToggleRowSelected}
      />
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={selectionHandlers.onClick}
        onKeyDown={selectionHandlers.onKeyDown}
        aria-label={t("tasks.openTask", { title: task.title ?? "" })}
      >
        <p
          className={cn(
            "line-clamp-1 text-sm font-medium",
            closedRow && "text-muted-foreground line-through decoration-muted-foreground/80",
          )}
        >
          {task.title}
        </p>
        <div
          className={cn(
            "mt-0.5 flex flex-wrap items-center gap-1.5 text-xs",
            closedRow ? "text-muted-foreground" : "text-muted-foreground",
          )}
        >
          {dueLabel ? (
            <span
              className={
                overdue
                  ? "font-medium text-destructive tabular-nums"
                  : cn("tabular-nums", closedRow && "text-muted-foreground")
              }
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
          <Avatar
            className={cn("h-5 w-5 shrink-0", closedRow && "opacity-70")}
            data-testid="task-mobile-assignee"
          >
            <AvatarFallback className="text-[9px]">
              {assigneeInitials(task)}
            </AvatarFallback>
          </Avatar>
        </div>
      </button>
    </article>
  );
}