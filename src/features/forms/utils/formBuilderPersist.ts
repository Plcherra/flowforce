import type { QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { FormFieldRow } from "@/features/forms/hooks/useForms";
import {
  readFormSettings,
  updateFormRow,
} from "@/features/forms/repositories/formsRepository";
import { canKeepForm } from "@/features/forms/utils/formLifecycle";
import {
  withFormDistribution,
  type FormDistribution,
  distributionProblem,
} from "@/features/forms/utils/formDistribution";
import { mergeFormEditorLayout } from "@/features/forms/utils/formEditorLayout";
import { formsReadinessQueryKey } from "@/features/forms/utils/formsReadinessQuery";
import { appLanguageFromTag } from "@/i18n/resolveLanguage";
import { yes, no } from "@/lib/flag";
import type { FormSchema } from "@/stores/useFormSchemaStore";

type ToastFn = (input: {
  title: string;
  description?: string;
  variant?: "destructive";
}) => void;

export async function persistFormBuilder(input: {
  mode: "draft" | "published";
  formId: string;
  companyId: string | null;
  formTitle: string;
  formDescription: string;
  distribution: FormDistribution;
  schema: FormSchema;
  locale: string;
  t: TFunction;
  toast: ToastFn;
  saveFormFields: (
    formId: string,
    fields: Omit<FormFieldRow, "id" | "form_id" | "created_at" | "updated_at">[],
    options?: { quiet?: boolean },
  ) => Promise<{ error: unknown }>;
  queryClient: QueryClient;
  onFormSaved?: () => void;
  onClose: () => void;
  setSavedFieldCount: (count: number) => void;
}): Promise<void> {
  const { mode, formId, companyId, formTitle, formDescription, distribution, schema, t, toast } =
    input;

  if (!formTitle.trim()) {
    toast({
      title: t("forms.formTitleRequired"),
      description: t("forms.formTitleRequiredHelp"),
      variant: "destructive",
    });
    return;
  }

  const fields = schema.sections.flatMap((section) => section.fields);
  if (!canKeepForm(fields.length)) {
    toast({
      title: t(mode === "published" ? "forms.addAFieldBeforePublish" : "forms.addAFieldBeforeSave"),
      variant: "destructive",
    });
    return;
  }
  if (fields.some((field) => !field.label.trim())) {
    toast({
      title: t("forms.fieldLabelRequired"),
      description: t("forms.fieldLabelRequiredHelp"),
      variant: "destructive",
    });
    return;
  }

  const distributionIssue = distributionProblem(distribution);
  if (distributionIssue) {
    toast({
      title: t("forms.saveFailed"),
      description: t(
        distributionIssue === "due"
          ? "forms.dueBeforeShow"
          : distributionIssue === "complete"
            ? "forms.completeByOrder"
            : "forms.distributionIncomplete",
      ),
      variant: "destructive",
    });
    return;
  }

  if (!companyId) {
    toast({
      title: t("forms.saveFailed"),
      description: t("forms.unableToUpdateForm"),
      variant: "destructive",
    });
    return;
  }

  let existingSettings: unknown = null; // pragma: allowlist secret
  try {
    existingSettings = await readFormSettings(companyId, formId);
  } catch {
    toast({
      title: t("forms.saveFailed"),
      description: t("forms.unableToUpdateForm"),
      variant: "destructive",
    });
    return;
  }

  const settings = withFormDistribution(
    mergeFormEditorLayout(existingSettings, {
      ownerOnly: Boolean(schema.metadata?.ownerOnly),
      sections: schema.sections
        .filter((section) => section.fields.length > 0)
        .map((section) => ({
          title: section.title,
          fieldCount: section.fields.length,
        })),
    }),
    distribution,
  );

  const updated = await updateFormRow(
    companyId,
    formId,
    {
      title: formTitle,
      description: formDescription || null,
      settings: settings as Record<string, unknown>,
    },
    appLanguageFromTag(input.locale),
  );

  if (!updated) {
    toast({
      title: t("forms.saveFailed"),
      description: t("forms.unableToUpdateForm"),
      variant: "destructive",
    });
    return;
  }

  type SaveField = Omit<FormFieldRow, "id" | "form_id" | "created_at" | "updated_at">;
  const formulaByTarget = new Map(
    schema.formulas.map((formula) => [formula.targetFieldId, formula.expression]),
  );
  const payload: SaveField[] = fields.map((field, index) => ({
    field_order: index + 1,
    field_type: field.type,
    label: field.label,
    placeholder: field.placeholder ?? null,
    description: field.description ?? null,
    is_required: field.required ?? no,
    options: field.options && field.options.length > 0 ? field.options : null,
    validation_rules: field.validation ?? null,
    min_value: field.min_value ?? null,
    max_value: field.max_value ?? null,
    step_value: field.step_value ?? null,
    formula_expression:
      formulaByTarget.get(field.id) || field.formula_expression || null,
    dependent_fields: field.dependent_fields ?? null,
    rating_config: field.rating_config ?? null,
    scan_config: field.scan_config ?? null,
    media_config: field.media_config
      ? (field.media_config as unknown as Record<string, unknown>)
      : null,
  }));

  const { error } = await input.saveFormFields(formId, payload, { quiet: yes });
  if (error) {
    toast({
      title: t("forms.saveFailed"),
      description: t("forms.unableToSaveChanges"),
      variant: "destructive",
    });
    return;
  }

  if (mode === "published") {
    const published = await updateFormRow(companyId, formId, { status: "published" });
    if (!published) {
      toast({
        title: t("forms.addAFieldBeforePublish"),
        variant: "destructive",
      });
      return;
    }
  }

  input.setSavedFieldCount(fields.length);
  await input.queryClient.invalidateQueries({ queryKey: ["form-fields"] });
  await input.queryClient.invalidateQueries({
    queryKey: formsReadinessQueryKey(companyId, [formId]),
  });
  input.onFormSaved?.();
  toast({
    title: mode === "published" ? t("forms.formPublished") : t("forms.formSaved"),
    description: mode === "published" ? t("forms.formPublishedHelp") : t("forms.formSavedHelp"),
  });
  input.onClose();
}