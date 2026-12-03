import { useState, type ReactNode } from "react";
import { formatTaskDate } from "@/features/tasks/utils/taskDateFormat";
import { CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTaskDueLabel } from "@/features/tasks/utils/formatTaskDue";
import {
  formatTaskWindow,
  readTaskSchedule,
} from "@/features/tasks/utils/taskSchedule";
import { translatedPriorityLabel } from "@/features/tasks/utils/taskCopy";
import { TaskDetailsInlineEditForm } from "@/features/tasks/components/TaskDetailsInlineEditForm";
import type { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";

type Controller = ReturnType<typeof useTaskDetailsController>;

function DetailRow({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 border-b border-border py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4",
        className,
      )}
    >
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 text-sm text-foreground sm:max-w-[62%] sm:text-right">
        {children}
      </dd>
    </div>
  );
}

interface TaskDetailsDetailsPanelProps {
  controller: Controller;
}

export function TaskDetailsDetailsPanel({ controller }: TaskDetailsDetailsPanelProps) {
  const {
    t,
    canEdit,
    currentTask,
    display,
    kindLabel,
    language,
    shopTimeZone,
    executionForm,
    setExecutionForm,
    dueBy,
    setDueBy,
    savingExecution,
    assignmentValue,
    optionsLoading,
    updatingAssignment,
    assignees,
    handleSaveExecution,
    handleAssigneeChange,
  } = controller;

  const [editing, setEditing] = useState(false);

  if (!currentTask) return null;

  const dueLabel =
    formatTaskDueLabel(currentTask, t, language, shopTimeZone) ??
    t("tasks.notSet");
  const schedule = readTaskSchedule(currentTask.links);
  const startLabel =
    formatTaskWindow(schedule.startsAt, schedule.endsAt, language) ??
    t("tasks.notSet");
  const rawPriority = currentTask.priority ?? "medium";
  const priorityLabel = translatedPriorityLabel(t, rawPriority, rawPriority);
  const profile = currentTask.assignedprofile;
  const assigneeRead =
    profile &&
    `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()
      ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()
      : t("tasks.unassigned");

  const descriptionText =
    display.description?.trim() || t("tasks.notSet");

  const openEdit = () => {
    if (!canEdit) return;
    setEditing(true);
  };

  const handleSave = async () => {
    await handleSaveExecution();
    setEditing(false);
  };

  return (
    <div className="space-y-0" data-testid="task-details-fields">
      {!editing ? (
      <dl className="text-sm">
        <DetailRow label={t("tasks.description")}>
          {canEdit ? (
            <button
              type="button"
              className="text-left text-sm hover:text-primary hover:underline"
              onClick={openEdit}
              data-testid="task-details-description-edit"
            >
              {descriptionText}
            </button>
          ) : (
            <span className="whitespace-pre-wrap text-left sm:text-right">
              {descriptionText}
            </span>
          )}
          {display.control ? (
            <button
              type="button"
              className="mt-1 block text-xs text-muted-foreground underline"
              onClick={display.toggle}
            >
              {display.control}
            </button>
          ) : null}
        </DetailRow>

        <DetailRow label={t("tasks.priority")}>{priorityLabel}</DetailRow>
        <DetailRow label={t("tasks.starts")}>{startLabel}</DetailRow>
        <DetailRow label={t("tasks.due")}>{dueLabel}</DetailRow>
        <DetailRow label={t("tasks.typeLabel")}>{kindLabel}</DetailRow>
        <DetailRow label={t("tasks.assignee")}>
          {canEdit ? (
            <button
              type="button"
              className="text-left text-sm hover:text-primary hover:underline"
              onClick={openEdit}
              data-testid="task-details-assignee-edit"
            >
              {assigneeRead}
            </button>
          ) : (
            assigneeRead
          )}
        </DetailRow>
        <DetailRow label={t("tasks.created")}>
          {formatTaskDate(currentTask.created_at, language, "PP")}
        </DetailRow>
        {currentTask.completed_at ? (
          <DetailRow label={t("tasks.completed")}>
            <span className="inline-flex items-center justify-end gap-1">
              <CheckCircle className="h-3.5 w-3.5" />
              {formatTaskDate(currentTask.completed_at, language, "PP")}
            </span>
          </DetailRow>
        ) : null}
      </dl>
      ) : null}

      {canEdit && editing ? (
        <TaskDetailsInlineEditForm
          replaceDetails={editing}
          executionForm={executionForm}
          onExecutionFormChange={setExecutionForm}
          dueBy={dueBy}
          onDueByChange={setDueBy}
          shopTimeZone={shopTimeZone}
          assignmentValue={assignmentValue}
          onAssigneeChange={handleAssigneeChange}
          assignees={assignees}
          optionsLoading={optionsLoading}
          updatingAssignment={updatingAssignment}
          onSave={() => void handleSave()}
          onCancel={() => setEditing(false)}
          savingExecution={savingExecution}
        />
      ) : null}
    </div>
  );
}