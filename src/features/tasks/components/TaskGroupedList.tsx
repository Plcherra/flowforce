import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { TaskWithRelations } from "@/hooks/useTasks";
import type { TaskListGroup } from "@/features/tasks/utils/taskListGroup";
import type { TaskContentTranslation } from "../taskContentFields";
import type { DueBadge } from "../types/filters";
import type { SelectionHandlers } from "../hooks/useTaskSelection";
import { TaskDesktopListRow } from "./TaskDesktopListRow";
import { TaskMobileListRow } from "./TaskMobileListRow";

type TaskListItem = TaskWithRelations & { id: string };

interface TaskGroupedListProps {
  isMobile: boolean;
  groups: TaskListGroup<TaskListItem>[];
  shopTimeZone: string;
  highlightedTaskId: string | null;
  translations: Map<string, TaskContentTranslation | null>;
  getSelectionHandlers: (taskId: string) => SelectionHandlers;
  isRowChecked: (taskId: string) => boolean;
  onToggleRowChecked: (taskId: string) => void;
  getDueBadge: (task: TaskListItem) => DueBadge | null;
  onFillForm?: (formId: string) => void;
}

export function TaskGroupedList({
  isMobile,
  groups,
  shopTimeZone,
  highlightedTaskId,
  translations,
  getSelectionHandlers,
  isRowChecked,
  onToggleRowChecked,
  getDueBadge,
  onFillForm,
}: TaskGroupedListProps) {
  const { t } = useTranslation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const isOpen = (id: string) => openGroups[id] !== false;

  if (isMobile) {
    return (
      <div className="space-y-3" data-mobile-layout="compact">
        {groups.map((group) => (
          <section key={group.id} className="space-y-1">
            {group.label ? (
              <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {group.label} ({group.tasks.length})
              </h3>
            ) : null}
            {group.tasks.map((task) => (
              <TaskMobileListRow
                key={task.id}
                task={task}
                dueBadge={getDueBadge(task)}
                highlighted={highlightedTaskId === task.id}
                selectionHandlers={getSelectionHandlers(task.id)}
                rowSelected={isRowChecked(task.id)}
                onToggleRowSelected={() => onToggleRowChecked(task.id)}
                timeZone={shopTimeZone}
              />
            ))}
          </section>
        ))}
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-card"
      role="table"
      aria-label={t("tasks.tasks")}
    >
      <div
        role="row"
        className="grid grid-cols-[2.5rem_minmax(0,1fr)_6.5rem_6.5rem_4.5rem] gap-2 border-b border-border bg-muted/30 px-2 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"
      >
        <span role="columnheader" className="w-10" aria-hidden />
        <span role="columnheader">{t("tasks.columnTitle")}</span>
        <span role="columnheader" className="hidden sm:block">
          {t("tasks.columnStatus")}
        </span>
        <span role="columnheader" className="hidden md:block">
          {t("tasks.columnDue")}
        </span>
        <span role="columnheader" className="text-right">
          {t("tasks.columnAssignee")}
        </span>
      </div>
      {groups.map((group) => {
        if (!group.label) {
          return group.tasks.map((task) => (
            <TaskDesktopListRow
              key={task.id}
              task={task}
              dueBadge={getDueBadge(task)}
              highlighted={highlightedTaskId === task.id}
              selectionHandlers={getSelectionHandlers(task.id)}
              rowSelected={isRowChecked(task.id)}
              onToggleRowSelected={() => onToggleRowChecked(task.id)}
              translation={translations.get(task.id) ?? null}
              timeZone={shopTimeZone}
              onFillForm={onFillForm}
            />
          ));
        }
        return (
          <Collapsible
            key={group.id}
            open={isOpen(group.id)}
            onOpenChange={(open) =>
              setOpenGroups((previous) => ({ ...previous, [group.id]: open }))
            }
          >
            <CollapsibleTrigger
              type="button"
              className="flex w-full min-h-9 items-center gap-2 border-b border-border bg-muted/20 px-3 py-1.5 text-left text-sm font-medium hover:bg-muted/40"
              data-testid={`task-group-${group.id}`}
            >
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${isOpen(group.id) ? "" : "-rotate-90"}`}
              />
              <span className="min-w-0 truncate">{group.label}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {group.tasks.length}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {group.tasks.map((task) => (
                <TaskDesktopListRow
                  key={task.id}
                  task={task}
                  dueBadge={getDueBadge(task)}
                  highlighted={highlightedTaskId === task.id}
                  selectionHandlers={getSelectionHandlers(task.id)}
                  rowSelected={isRowChecked(task.id)}
                  onToggleRowSelected={() => onToggleRowChecked(task.id)}
                  translation={translations.get(task.id) ?? null}
                  timeZone={shopTimeZone}
                  onFillForm={onFillForm}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>
        );
      })}
    </div>
  );
}