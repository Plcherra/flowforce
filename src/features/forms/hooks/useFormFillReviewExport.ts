import { useMemo, useRef } from "react";
import type { TFunction } from "i18next";
import type { FormSubmissionData } from "@/types/api";
import type { FormFieldContentTranslation } from "@/features/forms/formFieldContent";
import {
  displayAnswer,
  presentFormField,
  readBuilderOptionLabels,
} from "@/features/forms/formFieldContent";
import { groupFieldsByCategory } from "../utils/formFieldHelpers";
import { formulaAnswerMap } from "../utils/formulaValue";
import { buildReviewSections } from "../utils/reviewSections";
import type { FormFieldDataLocal } from "../types/formFill";

export function useFormFillReviewExport(input: {
  orderedFields: FormFieldDataLocal[];
  fieldTranslations: Map<string, FormFieldContentTranslation>;
  formValues: FormSubmissionData;
  visibleFields: Set<string>;
  user: {
    email?: string | null;
    id?: string;
    user_metadata?: { full_name?: string };
  } | null;
  contentTitle: string;
  submissionId: string | null;
  t: TFunction;
}) {
  const { orderedFields, fieldTranslations, formValues, visibleFields, user, contentTitle, submissionId, t } =
    input;

  const reviewFields = useMemo(
    () =>
      orderedFields.map((field) =>
        presentFormField(field, fieldTranslations.get(field.id) ?? null),
      ),
    [fieldTranslations, orderedFields],
  );
  const reviewBuckets = useMemo(
    () => groupFieldsByCategory(reviewFields),
    [reviewFields],
  );
  const reviewValues = useMemo(() => {
    const next = { ...formValues };
    for (const field of orderedFields) {
      if (!field.id) continue;
      const translation = fieldTranslations.get(field.id);
      if (!translation) continue;
      next[field.id] = displayAnswer(
        next[field.id],
        readBuilderOptionLabels(field.options),
        translation.optionLabels,
      );
    }
    return next;
  }, [fieldTranslations, formValues, orderedFields]);

  const formulaSignature = JSON.stringify(
    formulaAnswerMap(orderedFields, formValues),
  );
  const formulaCache = useRef({
    signature: "",
    data: {} as Record<string, unknown>,
  });
  if (formulaCache.current.signature !== formulaSignature) {
    formulaCache.current = {
      signature: formulaSignature,
      data: formulaAnswerMap(orderedFields, formValues),
    };
  }
  const formulaData = formulaCache.current.data;

  const reviewSections = useMemo(
    () =>
      buildReviewSections(reviewBuckets, reviewValues, visibleFields).map(
        (section) => ({ ...section, title: t(section.title) }),
      ),
    [reviewBuckets, reviewValues, t, visibleFields],
  );

  const metaCardProps = useMemo(() => {
    const initials = user?.email
      ? user.email.split("@")[0].slice(0, 2).toUpperCase()
      : (user?.id?.slice(0, 2) ?? "—");
    const userName = user?.user_metadata?.full_name ?? user?.email ?? "—";
    const localTime = new Date().toLocaleString();
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return {
      title: contentTitle || t("forms.formResponse"),
      userInitials: initials,
      userName,
      timestamp: localTime,
      timezone: timeZone,
      entryId: submissionId ? `#${submissionId.slice(0, 6)}` : t("forms.draftEntry"),
      statusLabel: submissionId ? t("forms.statusCompleted") : t("forms.statusDraft"),
    };
  }, [contentTitle, submissionId, t, user]);

  return { formulaData, reviewSections, metaCardProps };
}