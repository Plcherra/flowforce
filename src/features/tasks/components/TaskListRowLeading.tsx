import React, { type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { CheckCircle2, CircleSlash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { TaskRowClosureState } from "@/features/tasks/utils/taskListRowClosure";

function stopRowActivation(event: MouseEvent | PointerEvent | KeyboardEvent) {
  event.stopPropagation();
}

type TaskListRowLeadingProps = {
  taskId: string;
  closureState: TaskRowClosureState;
  rowSelected: boolean;
  onToggleRowSelected: () => void;
};

export function TaskListRowLeading({
  taskId,
  closureState,
  rowSelected,
  onToggleRowSelected,
}: TaskListRowLeadingProps) {
  const { t } = useTranslation();

  if (closureState === "done") {
    return (
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center"
        data-testid={`task-row-done-${taskId}`}
      >
        <CheckCircle2
          className="h-[1.125rem] w-[1.125rem] fill-success text-success"
          aria-label={t("tasks.statusDone")}
        />
      </div>
    );
  }

  if (closureState === "cancelled") {
    return (
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center"
        data-testid={`task-row-cancelled-${taskId}`}
      >
        <CircleSlash2
          className="h-[1.125rem] w-[1.125rem] text-muted-foreground"
          aria-label={t("tasks.statusCancelled")}
        />
      </div>
    );
  }

  return (
    <div
      className="flex h-10 w-10 shrink-0 items-center justify-center"
      data-testid={`task-row-select-hit-${taskId}`}
      onClick={stopRowActivation}
      onPointerDown={stopRowActivation}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          stopRowActivation(event);
        }
      }}
    >
      <Checkbox
        checked={rowSelected}
        aria-label={t("tasks.selectRow")}
        data-testid={`task-row-select-${taskId}`}
        className={cn("h-4 w-4")}
        onCheckedChange={() => onToggleRowSelected()}
        onClick={stopRowActivation}
        onKeyDown={stopRowActivation}
      />
    </div>
  );
}