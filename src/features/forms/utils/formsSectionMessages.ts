import type { TFunction } from "i18next";

export function formsSectionEmptyMessage(input: {
  t: TFunction;
  sectionKey: "my" | "team" | "archived";
  statusFilter: "all" | "published" | "draft" | "archived";
  hasSearchQuery: boolean;
  canCreateForms: boolean;
  hideOtherSubmissions: boolean;
}): string {
  const { t, sectionKey, statusFilter, hasSearchQuery, canCreateForms, hideOtherSubmissions } =
    input;

  if (hasSearchQuery) {
    return t("forms.noSearchResults");
  }
  if (statusFilter === "draft" && sectionKey === "my") {
    return t("forms.noDraftsYet");
  }
  if (statusFilter === "published" && sectionKey === "my") {
    return t("forms.noPublishedFormsYet");
  }
  if (sectionKey === "archived") {
    return t("forms.noArchivedForms");
  }
  if (sectionKey === "team") {
    return hideOtherSubmissions
      ? t("forms.noFormsToFill")
      : t("forms.noSharedFormsYet");
  }
  return canCreateForms
    ? t("forms.youHaveNoFormsYet")
    : t("forms.noFormsAvailable");
}