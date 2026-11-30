import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useState } from "react";
import {
  useTasks,
  TASK_STATUS_TRANSITIONS,
  normalizeTaskStatus,
  type TaskStatus as WorkflowStatus,
  type TaskWithRelations,
} from "@/hooks/useTasks";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCan } from "@/hooks/useCan";
import { isOpenTaskStatus } from "@/features/tasks/utils/simpleTaskWorkflow";
import { readFormId } from "@/features/tasks/utils/shiftTaskWrite";
import {
  translatedKindLabel,
  translatedStatusLabel,
  workflowActionLabel,
} from "@/features/tasks/utils/taskCopy";
import { useTaskFormOptions } from "@/hooks/useTaskFormOptions";
import { parseTaskAudience, type TaskAudience } from "@/features/tasks/utils/taskAudience";
import type { TaskExecutionFormState } from "@/features/tasks/components/TaskDetailsExecutionCard";
import type { TaskDueByValue } from "@/features/tasks/components/TaskDueByFields";
import { useShopTimeZone } from "@/features/tasks/hooks/useShopTimeZone";
import { readDueByFormState } from "@/features/tasks/utils/formatTaskDue";
import { appLanguageFromTag } from "@/i18n/resolveLanguage";
import { useTaskComments } from "@/features/tasks/hooks";
import {
  readTaskSchedule,
  toDatetimeLocalValue,
} from "@/features/tasks/utils/taskSchedule";
import { logger } from "@/utils/logger";
import { readScheduleTaskLink } from "@/features/tasks/utils/scheduleTaskLink";
import { readTaskKind } from "@/features/tasks/utils/taskKind";
import { useFormContentDisplay } from "@/features/forms/components/FormContentText";
import { useTaskCommentTranslations } from "@/features/tasks/hooks/useTaskCommentTranslations";
import type { TaskContentTranslation } from "@/features/tasks/taskContentFields";
import {
  saveTaskAudienceDetails,
  saveTaskExecutionDetails,
} from "@/features/tasks/hooks/taskDetailsMutationHandlers";
import {
  taskDetailsActionVariant,
} from "@/features/tasks/components/taskDetailsDialogHelpers";
import type { TaskDetailsDialogProps } from "@/features/tasks/components/taskDetailsDialogTypes";

export function useTaskDetailsController({
  task,
  open,
  onClose,
  onTaskUpdate,
  translation = null,
}: Omit<TaskDetailsDialogProps, "onFillForm">) {
  const { t, i18n } = useTranslation();
  const shopTimeZone = useShopTimeZone();
  const language = appLanguageFromTag(i18n.language);
  const { user } = useAuth();
  const { can } = useCan();
  const canEdit = can("editTasks");
  const { updateStatus, updateTask, deleteTask } = useTasks();
  const { toast } = useToast();
  const {
    assignees,
    loading: optionsLoading,
    positions,
    roles,
    departments,
  } = useTaskFormOptions(open);

  const [currentTask, setCurrentTask] = useState<TaskWithRelations | null>(
    task,
  );
  const [newComment, setNewComment] = useState("");
  const [pendingTarget, setPendingTarget] = useState<WorkflowStatus | null>(
    null,
  );
  const [assignmentValue, setAssignmentValue] = useState("none");
  const [viewAudience, setViewAudience] = useState<TaskAudience>(parseTaskAudience(null));
  const [editAudience, setEditAudience] = useState<TaskAudience>(parseTaskAudience(null));
  const [savingAudience, setSavingAudience] = useState(false);
  const [updatingAssignment, setUpdatingAssignment] = useState(false);
  const [executionForm, setExecutionForm] = useState<TaskExecutionFormState>({
    title: "",
    description: "",
    priority: "medium",
    starts_at: "",
    ends_at: "",
    publish_state: "published",
  });
  const [savingExecution, setSavingExecution] = useState(false);
  const [dueBy, setDueBy] = useState<TaskDueByValue>({
    enabled: false,
    dateYmd: "",
    timeHm: "",
  });
  const [deletingTask, setDeletingTask] = useState(false);
  const {
    comments,
    loadingComments,
    commentsError,
    addingComment,
    submitComment,
    refreshComments,
  } = useTaskComments(currentTask, open);
  const commentTranslations = useTaskCommentTranslations(comments);
  const display = useFormContentDisplay({
    recordId: currentTask?.id,
    title: currentTask?.title ?? "",
    description: currentTask?.description,
    translation,
  });

  useEffect(() => {
    setCurrentTask(task);
  }, [task]);

  useEffect(() => {
    const task = currentTask;
    if (!task) {
      setAssignmentValue("none");
      return;
    }

    setAssignmentValue(task.assigned_to ?? "none");
    const record = task as TaskWithRelations & {
      view_audience?: unknown;
      edit_audience?: unknown;
    };
    setViewAudience(parseTaskAudience(record.view_audience));
    setEditAudience(parseTaskAudience(record.edit_audience));
    const schedule = readTaskSchedule(task.links);
    setExecutionForm({
      title: task.title ?? "",
      description: task.description ?? "",
      priority: task.priority ?? "medium",
      starts_at: toDatetimeLocalValue(schedule.startsAt),
      ends_at: toDatetimeLocalValue(schedule.endsAt),
      publish_state: schedule.publishState,
    });
    setDueBy(readDueByFormState(task, shopTimeZone));
  }, [currentTask, shopTimeZone]);

  const handleSaveExecution = async () => {
    if (!currentTask) return;
    await saveTaskExecutionDetails({
      t,
      toast,
      currentTask,
      executionForm,
      dueBy,
      shopTimeZone,
      updateTask,
      setCurrentTask,
      onTaskUpdate,
      setSavingExecution,
    });
  };

  const handleSaveAudience = async () => {
    if (!currentTask) return;
    await saveTaskAudienceDetails({
      t,
      toast,
      currentTask,
      viewAudience,
      editAudience,
      updateTask,
      setCurrentTask,
      onTaskUpdate,
      setSavingAudience,
    });
  };

  const handleDeleteTask = async () => {
    if (!currentTask) return;

    const confirmed = window.confirm(
      t("tasks.deleteConfirm", {
        title: currentTask.title ?? t("tasks.untitledTask"),
      }),
    );
    if (!confirmed) return;

    setDeletingTask(true);
    try {
      const { error } = await deleteTask(currentTask.id);
      if (error) {
        throw error;
      }
      toast({
        title: t("tasks.taskDeleted"),
        description: t("tasks.taskDeletedHelp"),
      });
      onClose();
    } catch (error) {
      logger.error("Error deleting task:", { error, tags: ["error"] });
      toast({
        title: t("tasks.deleteFailed"),
        description: t("tasks.deleteFailedHelp"),
        variant: "destructive",
      });
    } finally {
      setDeletingTask(false);
    }
  };

  const handleAssigneeChange = async (value: string) => {
    if (!currentTask) return;

    const nextAssignedTo = value === "none" ? null : value;
    const previousAssignedTo = currentTask.assigned_to ?? null;

    if (nextAssignedTo === previousAssignedTo) {
      setAssignmentValue(value);
      return;
    }

    setAssignmentValue(value);
    setUpdatingAssignment(true);

    try {
      const { data, error } = await updateTask(currentTask.id, {
        assigned_to: nextAssignedTo,
      });

      if (error || !data) {
        throw error ?? new Error(t("tasks.assignmentFailedHelp"));
      }

      const selectedAssignee = assignees.find(
        (option) => option.id === nextAssignedTo,
      );

      const updatedTask: TaskWithRelations = {
        ...currentTask,
        ...data,
        assignedprofile: selectedAssignee
          ? {
              first_name: selectedAssignee.first_name,
              last_name: selectedAssignee.last_name,
            }
          : null,
      };

      setCurrentTask(updatedTask);
      onTaskUpdate?.(updatedTask);

      toast({
        title: t("tasks.assignmentUpdated"),
        description: selectedAssignee
          ? t("tasks.assignedToName", {
              name: `${selectedAssignee.first_name} ${selectedAssignee.last_name}`.trim(),
            })
          : t("tasks.nowUnassigned"),
      });
    } catch (error) {
      logger.error("Error updating task assignment:", {
        error,
        tags: ["error"],
      });
      setAssignmentValue(previousAssignedTo ?? "none");
      toast({
        title: t("tasks.assignmentFailed"),
        description: t("tasks.assignmentFailedHelp"),
        variant: "destructive",
      });
    } finally {
      setUpdatingAssignment(false);
    }
  };

  const handleAddComment = async () => {
    if (!currentTask || !newComment.trim()) return;

    const result = await submitComment(newComment);
    if (result.success) {
      setNewComment("");
      toast({
        title: t("tasks.commentAdded"),
        description: t("tasks.commentAddedHelp"),
      });
    } else {
      toast({
        title: t("tasks.errorTitle"),
        description: result.error?.message ?? t("tasks.commentFailed"),
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (targetStatus: WorkflowStatus) => {
    if (!currentTask) return;
    setPendingTarget(targetStatus);

    try {
      const { data, error } = await updateStatus(currentTask.id, targetStatus);
      if (error || !data) {
        const errorMessage =
          (error as Error)?.message ?? t("tasks.unexpectedError");
        toast({
          title: t("tasks.statusUpdateFailed"),
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      const updatedTask: TaskWithRelations = {
        ...currentTask,
        ...data,
      };

      setCurrentTask(updatedTask);
      onTaskUpdate?.(updatedTask);

      let successMessage = t("tasks.statusUpdatedTo", {
        status: translatedStatusLabel(t, targetStatus),
      });

      if (targetStatus === "done" || targetStatus === "completed") {
        successMessage = t("tasks.markedCompleted");
      } else if (targetStatus === "todo") {
        successMessage = t("tasks.reopened");
      } else if (targetStatus === "cancelled") {
        successMessage = t("tasks.cancelledTask");
      }

      toast({
        title: t("tasks.statusUpdated"),
        description: successMessage,
      });
    } catch (error) {
      logger.error("Error updating task status:", { error, tags: ["error"] });
      toast({
        title: t("tasks.statusUpdateFailed"),
        description: t("tasks.unexpectedError"),
        variant: "destructive",
      });
    } finally {
      setPendingTarget(null);
    }
  };

  const statusActions = useMemo(() => {
    if (!currentTask) return [];
    const current = normalizeTaskStatus(currentTask.status);
    if (!current) return [];
    const transitions = TASK_STATUS_TRANSITIONS[current] ?? [];
    return transitions.map((target) => ({
      target,
      label: workflowActionLabel(t, current, target),
      variant: taskDetailsActionVariant(current, target),
    }));
  }, [currentTask, t]);

  return {
    t,
    language,
    shopTimeZone,
    user,
    can,
    canEdit,
    currentTask,
    display,
    assignmentValue,
    viewAudience,
    editAudience,
    savingAudience,
    updatingAssignment,
    executionForm,
    setExecutionForm,
    dueBy,
    setDueBy,
    savingExecution,
    deletingTask,
    comments,
    loadingComments,
    commentsError,
    addingComment,
    newComment,
    setNewComment,
    commentTranslations,
    pendingTarget,
    optionsLoading,
    assignees,
    positions,
    roles,
    departments,
    statusActions,
    taskIsOpen: isOpenTaskStatus(currentTask?.status),
    scheduleLink: currentTask ? readScheduleTaskLink(currentTask) : null,
    kindLabel: currentTask
      ? translatedKindLabel(t, readTaskKind(currentTask))
      : "",
    linkedFormId: currentTask ? readFormId(currentTask.links) : undefined,
    handleSaveExecution,
    handleSaveAudience,
    handleDeleteTask,
    handleAssigneeChange,
    handleAddComment,
    handleStatusChange,
    refreshComments,
    setViewAudience,
    setEditAudience,
    open,
  };

}
