import type { TFunction } from "i18next";
import type { Json } from "@/integrations/supabase/types"; // pragma: allowlist secret
import { insertTask } from "@/features/tasks/repositories/tasksRepository";
import { shiftTaskRow } from "@/features/tasks/utils/shiftTaskWrite";
import { logger } from "@/utils/logger";
import type { ShiftWizardFormData } from "./types";

export async function persistShiftWizardTasks({
  shiftId,
  shiftEnd,
  formData,
  companyId,
  userId,
  t,
}: {
  shiftId: string;
  shiftEnd: Date;
  formData: ShiftWizardFormData;
  companyId: string | null | undefined;
  userId: string | null | undefined;
  t: TFunction;
}): Promise<string[]> {
  if (!companyId || !userId || formData.tasks.length === 0) return [];

  const errors: string[] = [];
  for (const task of formData.tasks) {
    const title = task.title.trim();
    if (!title) continue;
    try {
      const row = shiftTaskRow({
        title,
        description: task.description,
        priority: task.priority,
        estimatedMinutes: task.estimated_minutes,
        formId: task.formId ?? null,
        assigneeIds: task.assigneeIds?.length
          ? task.assigneeIds
          : formData.assignedusers,
        startsAt: task.startsAt ?? null,
        endsAt: task.endsAt ?? null,
        companyId,
        createdBy: userId,
        scheduleId: shiftId,
        shiftTitle: formData.title || t("schedule.untitledShift"),
        fallbackDue: shiftEnd.toISOString(),
      });
      await insertTask({ ...row, links: row.links as Json });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("literals.failedToSaveShiftTask");
      logger.error("Failed to save shift task", {
        error: err,
        tags: ["error"],
      });
      errors.push(message);
    }
  }
  return errors;
}