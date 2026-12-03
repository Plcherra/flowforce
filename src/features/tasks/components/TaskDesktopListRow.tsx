import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { readFormId } from "@/features/tasks/utils/shiftTaskWrite";
import { useFormContentDisplay } from "@/features/forms/components/FormContentText";
import { taskRowClosureState } from "@/features/tasks/utils/taskListRowClosure";
import { TaskListRowLeading } from "@/features/tasks/components/TaskListRowLeading";
import { cn } from "@/lib/utils";
import type { TaskContentTranslation } from "../taskContentFields";
import type { DueBadge } from "../types/filters";
import type { SelectionHandlers } from "../hooks/useTaskSelection";

function assigneeInitials(task: TaskWithRelations): string {
  const profile = task.assignedprofile;
  if (!profile) return "—";
  const first = profile.first_name?.trim().charAt(0) ?? "";
  const last = profile.last_name?.trim().charAt(0) ?? "";
  return (first + last).toUpperCase() || "—";
}

interface TaskDesktopListRowProps {
  task: TaskWithRelations;
  dueBadge: DueBadge | null;
  highlighted: boolean;
  selectionHandlers: SelectionHandlers;
  rowSelected: boolean;
  onToggleRowSelected: () => void;
  translation?: TaskContentTranslation | null;
  timeZone?: string;
  onFillForm?: (formId: string) => void;
}

export function TaskDesktopListRow({
  task,
  dueBadge,
  highlighted,
  selectionHandlers,
  rowSelected,
  onToggleRowSelected,
  translation = null,
  timeZone = DEFAULT_SHOP_TIMEZONE,
  onFillForm,
}: TaskDesktopListRowProps) {
  const { t, i18n } = useTranslation();
  const language = appLanguageFromTag(i18n.language);
  const closureState = taskRowClosureState(task.status);
  const closedRow = closureState !== "open";
  const display = useFormContentDisplay({
    recordId: task.id,
    title: task.title,
    description: task.description,
    translation,
  });
  const overdue = !closedRow && isTaskOverdue(task, timeZone);
  const dueLabel = formatTaskDueLabel(task, t, language, timeZone);
  const formId = readFormId(task.links);

  return (
    <div
      id={`task-card-${task.id}`}
      data-testid={`task-card-${task.id}`}
      data-highlighted={highlighted}
      data-overdue={overdue ? "true" : "false"}
      data-closure={closureState}
      role="row"
      className={cn(
        "group grid min-h-11 grid-cols-[2.5rem_minmax(0,1fr)_6.5rem_6.5rem_4.5rem] items-center gap-2 border-b border-border px-2 py-1 text-sm transition-colors hover:bg-muted/40 focus-within:bg-muted/30",
        highlighted && "bg-primary/5",
        rowSelected && "bg-primary/[0.08]",
        closedRow && "opacity-90",
      )}
    >
      <div role="cell" className="flex justify-center">
        <TaskListRowLeading
          taskId={task.id}
          closureState={closureState}
          rowSelected={rowSelected}
          onToggleRowSelected={onToggleRowSelected}
        />
      </div>
      <button
        type="button"
        role="cell"
        className={cn(
          "min-w-0 truncate text-left font-medium",
          closedRow && "text-muted-foreground line-through decoration-muted-foreground/80",
        )}
        onClick={selectionHandlers.onClick}
        onKeyDown={selectionHandlers.onKeyDown}
        aria-label={t("tasks.openTask", { title: display.title })}
      >
        {display.title}
      </button>
      <span role="cell" className="hidden sm:block">
        <Badge
          variant="outline"
          className={`h-6 px-2 text-xs font-normal ${getTaskStatusBadgeClass(task.status)}`}
        >
          {translatedStatusLabel(t, task.status ?? "", task.status ?? "")}
        </Badge>
      </span>
      <span
        role="cell"
        className={cn(
          "hidden tabular-nums md:block text-xs",
          closedRow
            ? "text-muted-foreground"
            : overdue
              ? "font-medium text-destructive"
              : "text-muted-foreground",
        )}
        data-testid="task-due-label"
      >
        {dueLabel ? (
          <>
            {dueLabel}
            {dueBadge && overdue ? (
              <span className="sr-only">{dueBadge.label}</span>
            ) : null}
          </>
        ) : (
          t("tasks.notSet")
        )}
      </span>
      <span role="cell" className="flex items-center justify-end gap-1">
        <Avatar
          className={cn("h-7 w-7", closedRow && "opacity-70")}
          data-testid="task-desktop-assignee"
        >
          <AvatarFallback className="text-[10px]">
            {assigneeInitials(task)}
          </AvatarFallback>
        </Avatar>
        {formId && onFillForm ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hidden h-7 px-2 text-xs lg:inline-flex"
            data-testid={`task-fill-${task.id}`}
            onClick={(event) => {
              event.stopPropagation();
              onFillForm(formId);
            }}
          >
            {t("tasks.fillAndSend")}
          </Button>
        ) : null}
      </span>
    </div>
  );
}