import type { FormFillBlockReason } from "@/features/forms/utils/formDistribution";

export function formFillBlockMessage(
  t: (key: string) => string,
  reason: FormFillBlockReason,
): string {
  switch (reason) {
    case "permission":
      return t("forms.fillBlockedPermission");
    case "window":
      return t("forms.fillBlockedWindow");
    case "audience":
      return t("forms.fillBlockedAudience");
    default:
      return t("forms.fillBlockedAudience");
  }
}