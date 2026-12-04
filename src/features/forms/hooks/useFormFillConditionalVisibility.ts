import { useCallback, useEffect, useState } from "react";
import type { FormSubmissionData } from "@/types/api";
import type { ValidationRules } from "../types/formFill";
import type { FormFieldDataLocal } from "../types/formFill";
import { yes } from "@/lib/flag";

export function useFormFillConditionalVisibility(
  orderedFields: FormFieldDataLocal[],
  formValues: FormSubmissionData,
) {
  const [visibleFields, setVisibleFields] = useState<Set<string>>(new Set());

  const updateVisibleFields = useCallback(() => {
    const visible = new Set<string>();

    orderedFields.forEach((field) => {
      const fieldConfig = (field.validation_rules as ValidationRules) ?? null;
      const conditionalLogic = fieldConfig?.conditional_logic;

      if (!conditionalLogic?.enabled) {
        visible.add(field.id);
        return;
      }

      const { fieldid, condition_type, condition_values } = conditionalLogic;
      if (!fieldid || !condition_type) {
        visible.add(field.id);
        return;
      }

      const referencedField = orderedFields.find(
        (candidate) => candidate.id === fieldid,
      );
      if (!referencedField) {
        visible.add(field.id);
        return;
      }

      const referencedValue = formValues[referencedField.id];
      const normalizedValues = Array.isArray(condition_values)
        ? condition_values.map((value) => String(value))
        : [];
      const referencedValueAsString =
        referencedValue == null ? "" : String(referencedValue);
      let shouldShow = yes;

      switch (condition_type) {
        case "equals":
          shouldShow = normalizedValues.includes(referencedValueAsString);
          break;
        case "not_equals":
          shouldShow = !normalizedValues.includes(referencedValueAsString);
          break;
        case "contains":
          shouldShow = normalizedValues.some((value) =>
            referencedValueAsString.includes(value),
          );
          break;
        case "not_contains":
          shouldShow = !normalizedValues.some((value) =>
            referencedValueAsString.includes(value),
          );
          break;
        case "any_of":
          if (Array.isArray(referencedValue)) {
            shouldShow = referencedValue.some((value) =>
              normalizedValues.includes(String(value)),
            );
          } else {
            shouldShow = normalizedValues.includes(referencedValueAsString);
          }
          break;
        case "none_of":
          if (Array.isArray(referencedValue)) {
            shouldShow = !referencedValue.some((value) =>
              normalizedValues.includes(String(value)),
            );
          } else {
            shouldShow = !normalizedValues.includes(referencedValueAsString);
          }
          break;
        default:
          shouldShow = yes;
      }

      if (shouldShow) {
        visible.add(field.id);
      }
    });

    setVisibleFields((current) => {
      if (
        current.size === visible.size &&
        [...visible].every((id) => current.has(id))
      ) {
        return current;
      }
      return visible;
    });
  }, [orderedFields, formValues]);

  useEffect(() => {
    updateVisibleFields();
  }, [updateVisibleFields]);

  return visibleFields;
}