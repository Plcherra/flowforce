import type { TFunction } from "i18next";
import type { TaskWithRelations } from "@/hooks/useTasks";
import type { Json } from "@/integrations/[REDACTED]/types"; // pragma: allowlist secret
import type { TaskExecutionFormState } from "@/features/tasks/components/TaskDetailsExecutionCard";
import type { TaskDueByValue } from "@/features/tasks/components/TaskDueByFields";
import type { TaskAudience } from "@/features/tasks/utils/taskAudience";
import { taskAudienceJson, taskAudienceReady } from "@/features/tasks/utils/taskAudience";
import { buildDuePayload } from "@/features/tasks/utils/taskDueTiming";
import {
  dueDateFromWindowEnd,
  fromDatetimeLocalValue,
  mergeTaskSchedule,
} from "@/features/tasks/utils/taskSchedule";
import { executionContentPatch } from "@/features/tasks/utils/executionUpdate";
import { logger } from "@/utils/logger";

interface ToastFn {
  (opts: {
    title: string;
    description?: string;
    variant?: "default" | "destructive";
  }): void;
}

export async function saveTaskExecutionDetails(options: {
  t: TFunction;
  toast: ToastFn;
  currentTask: TaskWithRelations;
  executionForm: TaskExecutionFormState;
  dueBy: TaskDueByValue;
  shopTimeZone: string;
  updateTask: ReturnType<typeof import("@/hooks/useTasks").useTasks>["updateTask"];
  setCurrentTask: (task: TaskWithRelations) => void;
  onTaskUpdate?: (task: TaskWithRelations) => void;
  setSavingExecution: (value: boolean) => void;
}) {
  const {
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
  } = options;

  const startsAt = fromDatetimeLocalValue(executionForm.starts_at);
  const endsAt = fromDatetimeLocalValue(executionForm.ends_at);
  if (!executionForm.title.trim()) {
    toast({ title: t("tasks.aTitleIsRequired"), variant: "destructive" });
    return;
  }
  if (
    (executionForm.starts_at || executionForm.ends_at) &&
    (!startsAt || !endsAt)
  ) {
    toast({
      title: t("tasks.windowIncomplete"),
      description: t("tasks.windowNeedsStartAndEnd"),
      variant: "destructive",
    });
    return;
  }
  if (
    startsAt &&
    endsAt &&
    new Date(endsAt).getTime() < new Date(startsAt).getTime()
  ) {
    toast({
      title: t("tasks.windowIncomplete"),
      description: t("tasks.endMustBeAfterStart"),
      variant: "destructive",
    });
    return;
  }
  if (dueBy.enabled && (!dueBy.dateYmd.trim() || !dueBy.timeHm.trim())) {
    toast({ title: t("tasks.dueByIncomplete"), variant: "destructive" });
    return;
  }

  setSavingExecution(true);
  try {
    const dueFields = buildDuePayload({
      dueByEnabled: dueBy.enabled,
      dueByDate: dueBy.dateYmd,
      dueByTime: dueBy.timeHm,
      timeZone: shopTimeZone,
      windowDueDate: dueDateFromWindowEnd(endsAt),
    });
    const { data, error } = await updateTask(currentTask.id, {
      ...executionContentPatch(currentTask, {
        title: executionForm.title,
        description: executionForm.description,
      }),
      priority: executionForm.priority,
      due_date: dueFields.due_date,
      due_at: dueFields.due_at,
      links: mergeTaskSchedule(currentTask.links, {
        startsAt,
        endsAt,
        publishState: executionForm.publish_state,
      }),
    });
    if (error || !data) {
      throw error ?? new Error(t("tasks.executionFailedHelp"));
    }
    const updatedTask: TaskWithRelations = { ...currentTask, ...data };
    setCurrentTask(updatedTask);
    onTaskUpdate?.(updatedTask);
    toast({
      title: t("tasks.executionSaved"),
      description: t("tasks.executionSavedHelp"),
    });
  } catch (error) {
    logger.error("Error saving task execution details:", { error, tags: ["error"] });
    toast({
      title: t("tasks.executionFailed"),
      description: t("tasks.executionFailedHelp"),
      variant: "destructive",
    });
  } finally {
    setSavingExecution(false);
  }
}

export async function saveTaskAudienceDetails(options: {
  t: TFunction;
  toast: ToastFn;
  currentTask: TaskWithRelations;
  viewAudience: TaskAudience;
  editAudience: TaskAudience;
  updateTask: ReturnType<typeof import("@/hooks/useTasks").useTasks>["updateTask"];
  setCurrentTask: (task: TaskWithRelations) => void;
  onTaskUpdate?: (task: TaskWithRelations) => void;
  setSavingAudience: (value: boolean) => void;
}) {
  const {
    t,
    toast,
    currentTask,
    viewAudience,
    editAudience,
    updateTask,
    setCurrentTask,
    onTaskUpdate,
    setSavingAudience,
  } = options;

  if (!taskAudienceReady(viewAudience) || !taskAudienceReady(editAudience)) {
    toast({
      title: t("tasks.visibilitySaveFailed"),
      description: t("tasks.audienceNeedsAChoice"),
      variant: "destructive",
    });
    return;
  }
  setSavingAudience(true);
  try {
    const { data, error } = await updateTask(currentTask.id, {
      view_audience: taskAudienceJson(viewAudience) as Json,
      edit_audience: taskAudienceJson(editAudience) as Json,
    });
    if (error || !data) throw error ?? new Error("Unable to save visibility");
    const updatedTask = { ...currentTask, ...data };
    setCurrentTask(updatedTask);
    onTaskUpdate?.(updatedTask);
    toast({ title: t("tasks.visibilitySaved") });
  } catch (error) {
    logger.error("Error saving task visibility", { error, tags: ["error"] });
    toast({ title: t("tasks.visibilitySaveFailed"), variant: "destructive" });
  } finally {
    setSavingAudience(false);
  }
}