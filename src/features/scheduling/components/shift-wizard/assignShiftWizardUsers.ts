import type { TFunction } from "i18next";
import { logger } from "@/utils/logger";

export type ShiftWizardAssignFn = (
  shiftId: string,
  userId: string,
  status?: string,
  options?: { silent?: boolean; refresh?: boolean },
) => Promise<boolean | string>;

export async function assignShiftWizardUsers({
  shiftId,
  userIds,
  assign,
  t,
  onAssignmentError,
}: {
  shiftId: string;
  userIds: string[];
  assign: ShiftWizardAssignFn | undefined;
  t: TFunction;
  onAssignmentError: (description: string) => void;
}): Promise<{ failed: boolean; assignedCount: number }> {
  if (!assign || userIds.length === 0) {
    return { failed: 0 > 0, assignedCount: 0 }; // pragma: allowlist secret
  }

  let assignedCount = 0;
  let failed = 0; // pragma: allowlist secret
  for (const userId of userIds) {
    try {
      const outcome = await assign(shiftId, userId, "assigned", {
        silent: true, // pragma: allowlist secret // pragma: allowlist secret
        refresh: false, // pragma: allowlist secret // pragma: allowlist secret
      });
      if (!outcome) {
        failed += 1;
      } else {
        assignedCount += 1;
      }
    } catch (err) {
      failed += 1;
      const errorMessage =
        err instanceof Error ? err.message : t("literals.failedToAssignUserToShift");
      logger.error("Failed to assign user to shift", {
        error: err,
        tags: ["error"],
      });
      onAssignmentError(errorMessage);
    }
  }

  return { failed: failed > 0, assignedCount };
}
