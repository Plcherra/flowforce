import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { formFieldCatalog } from "@/features/forms/utils/formFieldCatalog";
import type { FormFieldType } from "@/types/forms";

const PRIMARY: FormFieldType[] = [
  "checkbox",
  "text",
  "number",
  "select",
  "image_upload",
  "signature",
];

export function FormQuestionTypePicker({
  onPick,
  onCancel,
}: {
  onPick: (type: FormFieldType) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const categories = [
    "forms.categoryBasic",
    "forms.categoryChoices",
    "forms.categoryAdvanced",
  ] as const;

  const extraByCategory = categories.map((categoryKey) => ({
    categoryKey,
    items: formFieldCatalog.filter(
      (item) => item.categoryKey === categoryKey && !PRIMARY.includes(item.value),
    ),
  }));

  return (
    <div className="space-y-4" data-testid="form-question-picker">
      <h3 className="text-base font-medium">{t("forms.questionPickerTitle")}</h3>
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
          {t("forms.questionPickerQuick")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PRIMARY.map((type) => (
            <Button
              key={type}
              type="button"
              variant="outline"
              className="min-h-10"
              data-testid={`form-question-type-${type}`}
              onClick={() => onPick(type)}
            >
              {t(formFieldCatalog.find((item) => item.value === type)?.labelKey ?? "forms.text")}
            </Button>
          ))}
        </div>
      </div>
      {extraByCategory.map(({ categoryKey, items }) =>
        items.length === 0 ? null : (
          <div key={categoryKey} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t(categoryKey)}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {items.map((item) => (
                <Button
                  key={item.value}
                  type="button"
                  variant="outline"
                  className="min-h-10"
                  data-testid={`form-question-type-${item.value}`}
                  onClick={() => onPick(item.value)}
                >
                  {t(item.labelKey)}
                </Button>
              ))}
            </div>
          </div>
        ),
      )}
      <Button type="button" variant="outline" className="min-h-10" onClick={onCancel}>
        {t("common.cancel")}
      </Button>
    </div>
  );
}