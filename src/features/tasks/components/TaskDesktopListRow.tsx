import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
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
import { isOpenTaskStatus } from "@/features/tasks/utils/simpleTaskWorkflow";
import { translatedStatusLabel } from "@/features/tasks/utils/taskCopy";
import { readFormId } from "@/features/tasks/utils/shiftTaskWrite";
import { useFormContentDisplay } from "@/features/forms/components/FormContentText";
import type { TaskContentTranslation } from "../taskContentFields";
import type { DueBadge } from "../types/filters";
import type { SelectionHandlers } from "../hooks/useTaskSelection";
import type { TFunction } from "i18next";

function dueBadgeText(t: TFunction, label: string): string {
  if (label === "Completed") return t("tasks.statusDone");
  if (label === "Overdue") return t("tasks.overdue");
  if (label === "Due Soon") return t("tasks.dueSoon");
  if (label.startsWith("Due ")) {
    return t("tasks.dueOn", { date: label.slice(4) });
  }
  return label;
}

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
  translation?: TaskContentTranslation | null;
  timeZone?: string;
  onComplete?: (taskId: string) => void;
  onFillForm?: (formId: string) => void;
}

export function TaskDesktopListRow({
  task,
  dueBadge,
  highlighted,
  selectionHandlers,
  translation = null,
  timeZone = DEFAULT_SHOP_TIMEZONE,
  onComplete,
  onFillForm,
}: TaskDesktopListRowProps) {
  const { t, i18n } = useTranslation();
  const language = appLanguageFromTag(i18n.language);
  const overdue = isTaskOverdue(task, timeZone);
  const display = useFormContentDisplay({
    recordId: task.id,
    title: task.title,
    description: task.description,
    translation,
  });
  const dueLabel = formatTaskDueLabel(task, t, language, timeZone);
  const canComplete = Boolean(onComplete && isOpenTaskStatus(task.status));
  const formId = readFormId(task.links);

  return (
    <div
      id={`task-card-${task.id}`}
      data-testid={`task-card-${task.id}`}
      data-highlighted={highlighted}
      data-overdue={overdue ? "true" : "false"}
      role="row"
      className={`group grid min-h-11 grid-cols-[auto_minmax(0,1fr)_6.5rem_6.5rem_4.5rem] items-center gap-2 border-b border-border px-2 py-1 text-sm transition-colors hover:bg-muted/40 focus-within:bg-muted/30 ${
        highlighted ? "bg-primary/5" : ""
      }`}
    >
      <div role="cell" className="flex w-9 items-center justify-center">
        {canComplete ? (
          <Checkbox
            checked={false}
            aria-label={t("tasks.markDone")}
            data-testid={`task-complete-${task.id}`}
            onCheckedChange={(value) => {
              if (value === true) onComplete?.(task.id);
            }}
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
          <span className="inline-block h-4 w-4" aria-hidden />
        )}
      </div>
      <button
        type="button"
        role="cell"
        className="min-w-0 truncate text-left font-medium"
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
        className={`hidden tabular-nums md:block ${overdue ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}`}
        data-testid="task-due-label"
      >
        {dueLabel ? (
          <>
            {dueLabel}
            {dueBadge && overdue ? (
              <span className="sr-only">{dueBadgeText(t, dueBadge.label)}</span>
            ) : null}
          </>
        ) : (
          t("tasks.notSet")
        )}
      </span>
      <span role="cell" className="flex items-center justify-end gap-1">
        <Avatar className="h-7 w-7" data-testid="task-desktop-assignee">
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