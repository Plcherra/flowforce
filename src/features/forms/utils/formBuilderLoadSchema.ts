import type { FormFieldRow } from "@/features/forms/hooks/useForms";
import {
  readFormEditorLayout,
  splitFieldsByLayout,
} from "@/features/forms/utils/formEditorLayout";
import type { FormSchema } from "@/stores/useFormSchemaStore";
import type { FormField } from "@/types/forms";
import { formBuilderRandomId } from "./formBuilderIds";

export function mapFormFieldRowsToSchema(input: {
  formId: string;
  rows: FormFieldRow[];
  initialSettings?: unknown;
  initialTitle: string;
  untitledFormLabel: string;
  untitledFieldLabel: string;
  mainSectionLabel: string;
}): FormSchema {
  const layout = readFormEditorLayout(input.initialSettings);
  const rows = [...input.rows].sort(
    (a, b) => (a.field_order ?? 0) - (b.field_order ?? 0),
  );

  const mappedFields = rows.map((row) => ({
    id: row.id ?? formBuilderRandomId(),
    type: (row.field_type ?? "text") as FormField["type"],
    label: row.label ?? input.untitledFieldLabel,
    description: row.description ?? undefined,
    placeholder: row.placeholder ?? undefined,
    required: Boolean(row.is_required),
    options: Array.isArray(row.options)
      ? row.options.map((option) => String(option))
      : [],
    validation: (row.validation_rules as FormField["validation"]) ?? undefined,
    min_value: row.min_value ?? undefined,
    max_value: row.max_value ?? undefined,
    step_value: row.step_value ?? undefined,
    formula_expression: row.formula_expression ?? undefined,
    dependent_fields: Array.isArray(row.dependent_fields)
      ? (row.dependent_fields as string[])
      : undefined,
    rating_config: (row.rating_config as FormField["rating_config"]) ?? undefined,
    scan_config: (row.scan_config as FormField["scan_config"]) ?? undefined,
    media_config: (row.media_config as FormField["media_config"]) ?? undefined,
    content: undefined,
  }));

  const groups = splitFieldsByLayout(mappedFields, layout.sections);

  return {
    id: input.formId,
    title: input.initialTitle,
    sections: groups.map((group) => ({
      id: formBuilderRandomId(),
      title: group.title || (groups.length > 1 ? input.mainSectionLabel : ""),
      fields: group.fields,
    })),
    formulas: mappedFields
      .filter((field) => field.formula_expression)
      .map((field) => ({
        id: field.id,
        name: field.label,
        expression: field.formula_expression ?? "",
        targetFieldId: field.id,
      })),
    validations: undefined,
    metadata: { ownerOnly: layout.ownerOnly },
  };
}