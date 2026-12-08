import type { TFunction } from "i18next";
import { shiftTimeRangeInvalid } from "@/features/scheduling/utils/shiftTimeValidation";
import type { ShiftWizardFormData } from "./types";

export type ShiftWizardSaveBlocker =
  | { kind: "missing_title"; titleKey: string; descriptionKey: string }
  | { kind: "invalid_time"; titleKey: string; descriptionKey: string };

export function shiftWizardSaveBlocker(
  formData: ShiftWizardFormData,
): ShiftWizardSaveBlocker | null {
  const title = formData.title.trim();
  if (!title) {
    return {
      kind: "missing_title",
      titleKey: "schedule.shiftCreationFailed",
      descriptionKey: "schedule.shiftTitleRequired",
    };
  }

  if (
    !formData.is_all_day &&
    shiftTimeRangeInvalid(formData.start_time, formData.end_time)
  ) {
    return {
      kind: "invalid_time",
      titleKey: "schedule.shiftCreationFailed",
      descriptionKey: "schedule.shiftEndBeforeStart",
    };
  }

  return null;
}

export function shiftWizardSavedToastKeys(
  publish: boolean,
  taskCount: number,
): { titleKey: string; savedKey: string } {
  const savedKey = publish
    ? taskCount > 0
      ? "schedule.shiftCreatedTasksPublished"
      : "schedule.shiftCreatedPublished"
    : taskCount > 0
      ? "schedule.shiftCreatedTasksDraft"
      : "schedule.shiftCreatedDraft";
  return { titleKey: "schedule.shiftCreated", savedKey };
}

export function translateSaveBlocker(
  blocker: ShiftWizardSaveBlocker,
  t: TFunction,
): { title: string; description: string } {
  return {
    title: t(blocker.titleKey),
    description: t(blocker.descriptionKey),
  };
}