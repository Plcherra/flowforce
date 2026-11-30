import { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";
import { TaskDetailsDialogShell } from "./TaskDetailsDialogShell";
import { TaskDetailsDialogBody } from "./TaskDetailsDialogBody";
import type { TaskDetailsDialogProps } from "./taskDetailsDialogTypes";

export type { TaskDetailsDialogProps } from "./taskDetailsDialogTypes";

export function TaskDetailsDialog({
  task,
  open,
  onClose,
  onTaskUpdate,
  translation = null,
  onFillForm,
}: TaskDetailsDialogProps) {
  const controller = useTaskDetailsController({
    task,
    open,
    onClose,
    onTaskUpdate,
    translation,
  });

  if (!controller.currentTask) return null;

  return (
    <TaskDetailsDialogShell
      open={open}
      onClose={onClose}
      currentTask={controller.currentTask}
      display={controller.display}
      kindLabel={controller.kindLabel}
      scheduleLink={controller.scheduleLink}
      t={controller.t}
    >
      <TaskDetailsDialogBody controller={controller} onFillForm={onFillForm} />
    </TaskDetailsDialogShell>
  );
}