import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { FormContentTranslation } from "@/features/forms/formContentFields";
import type { FormWithMeta } from "@/features/forms/hooks/useForms";
import { formsSectionEmptyMessage } from "@/features/forms/utils/formsSectionMessages";
import { asArray, safeArrayFilter } from "@/utils/reactQueryTypes";
import {
  canFillForm,
  formListedForViewer,
} from "@/features/forms/utils/formDistribution";
import type { FormAccessViewer } from "@/features/forms/utils/formDistribution";

type StatusFilter = "all" | "published" | "draft" | "archived";

export type FormSectionConfig = {
  key: "my" | "team" | "archived";
  title: string;
  forms: FormWithMeta[];
  emptyMessage: string;
};

const matchesQuery = (
  form: FormWithMeta,
  query: string,
  translation?: FormContentTranslation | null,
) => {
  if (!query) return true;
  const searchable = [
    form.title,
    form.description,
    translation?.title,
    translation?.description,
    form.department?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return searchable.includes(query.toLowerCase());
};

export function useFormPageSections(input: {
  forms: FormWithMeta[];
  statusFilter: StatusFilter;
  query: string;
  translations: Map<string, FormContentTranslation | null>;
  userId?: string | null;
  canCreateForms: boolean;
  canSubmitForms: boolean;
  hideOtherSubmissions: boolean;
  viewer: FormAccessViewer;
}) {
  const { t } = useTranslation();
  const {
    forms,
    statusFilter,
    query,
    translations,
    userId,
    canCreateForms,
    canSubmitForms,
    hideOtherSubmissions,
    viewer,
  } = input;

  return useMemo(() => {
    const now = new Date();
    const trimmedQuery = query.trim();
    const hasSearchQuery = trimmedQuery.length > 0;

    const emptyFor = (sectionKey: FormSectionConfig["key"]) =>
      formsSectionEmptyMessage({
        t,
        sectionKey,
        statusFilter,
        hasSearchQuery,
        canCreateForms,
        hideOtherSubmissions,
      });

    if (statusFilter === "archived") {
      const archivedForms = safeArrayFilter(
        forms,
        (form) =>
          form.status === "archived" &&
          matchesQuery(form, trimmedQuery, translations.get(form.id)) &&
          formListedForViewer(form, viewer, now, {
            hideOthers: hideOtherSubmissions,
          }),
      );
      return [
        {
          key: "archived" as const,
          title: t("forms.archivedForms"),
          forms: archivedForms,
          emptyMessage: emptyFor("archived"),
        },
      ];
    }

    const activeForms = safeArrayFilter(forms, (form) => {
      if (form.status === "archived") return false;
      if (statusFilter !== "all" && form.status !== statusFilter) return false;
      return matchesQuery(form, trimmedQuery, translations.get(form.id));
    });

    const myForms = safeArrayFilter(
      activeForms,
      (form) => form.created_by === userId,
    );
    const otherForms = safeArrayFilter(activeForms, (form) => {
      if (form.created_by === userId) return false;
      if (!hideOtherSubmissions && viewer.canManage) return true;
      if (hideOtherSubmissions) return canFillForm(form, viewer, now);
      return formListedForViewer(form, viewer, now);
    });

    const activeSections: FormSectionConfig[] = [
      {
        key: "my",
        title: t("forms.myForms"),
        forms: myForms,
        emptyMessage: emptyFor("my"),
      },
    ];
    if (!hideOtherSubmissions || canSubmitForms) {
      activeSections.push({
        key: "team",
        title: hideOtherSubmissions ? t("forms.toFill") : t("forms.teamForms"),
        forms: otherForms,
        emptyMessage: emptyFor("team"),
      });
    }

    if (statusFilter === "all") {
      const archivedForms = asArray(forms).filter(
        (form) =>
          form.status === "archived" &&
          matchesQuery(form, trimmedQuery, translations.get(form.id)) &&
          formListedForViewer(form, viewer, now, {
            hideOthers: hideOtherSubmissions,
          }),
      );
      activeSections.push({
        key: "archived",
        title: t("forms.archivedForms"),
        forms: archivedForms,
        emptyMessage: emptyFor("archived"),
      });
    }

    return activeSections;
  }, [
    canCreateForms,
    canSubmitForms,
    forms,
    hideOtherSubmissions,
    query,
    statusFilter,
    t,
    translations,
    userId,
    viewer,
  ]);
}