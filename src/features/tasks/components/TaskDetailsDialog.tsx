import { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";
import { formatTaskDueLabel } from "@/features/tasks/utils/formatTaskDue";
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

  const dueLabel = formatTaskDueLabel(
    controller.currentTask,
    controller.t,
    controller.language,
    controller.shopTimeZone,
  );
  const profile = controller.currentTask.assignedprofile;
  const assigneeLabel = profile
    ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() ||
      controller.t("tasks.unassigned")
    : controller.t("tasks.unassigned");

  return (
    <TaskDetailsDialogShell
      open={open}
      onClose={onClose}
      currentTask={controller.currentTask}
      display={controller.display}
      kindLabel={controller.kindLabel}
      scheduleLink={controller.scheduleLink}
      t={controller.t}
      dueLabel={dueLabel}
      assigneeLabel={assigneeLabel}
      statusActions={controller.statusActions}
      pendingTarget={controller.pendingTarget}
      onStatusChange={(target) => void controller.handleStatusChange(target)}
      onDelete={() => void controller.handleDeleteTask()}
      deletingTask={controller.deletingTask}
      onFillForm={
        controller.linkedFormId && onFillForm
          ? () => onFillForm(controller.linkedFormId!)
          : undefined
      }
      canEdit={controller.canEdit}
      linkedFormId={controller.linkedFormId}
    >
      <TaskDetailsDialogBody controller={controller} />
    </TaskDetailsDialogShell>
  );
}