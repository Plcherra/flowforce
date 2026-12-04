import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useState } from "react";
import { paneScroller } from "@/features/forms/utils/formsSurface";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useFormSchemaStore } from "@/stores/useFormSchemaStore";
import { evaluateArithmeticFormula, formulaAnswerMap } from "@/features/forms/utils/formulaValue";

export function FormLivePreview({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const schema = useFormSchemaStore((state) => state.schema);
  const [formState, setFormState] = useState<Record<string, unknown>>({});

  const sections = useMemo(() => schema?.sections ?? [], [schema]);

  useEffect(() => {
    setFormState({});
  }, [schema?.id, sections.length]);

  const handleValueChange = (fieldId: string, value: unknown) => {
    setFormState((prev) => ({ ...prev, [fieldId]: value }));
  };

  if (!schema) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {t("forms.previewWillAppearHereOnceASchemaIsLoaded")}</div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-muted/40">
      {compact ? null : (
      <div className="sticky top-0 z-10 border-b bg-background/90 p-4 backdrop-blur">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t("forms.livePreview2")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("forms.formIsInteractiveButChangesAreNotSavedUseThisPreviewToValidateConfiguration")}</p>
        </div>
      </div>
      )}
      <div className={paneScroller}>
        <div className="space-y-6 p-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-foreground">
              {schema.title}
            </h2>
            {schema.metadata?.ownerOnly && (
              <p className="text-xs text-muted-foreground">{t("forms.ownerOnlyForm")}</p>
            )}
          </div>
          {sections.map((section) => (
            <div
              key={section.id}
              className="space-y-4 rounded-xl border bg-background p-4 shadow-sm"
            >
              {section.title ? (
              <h3 className="text-base font-semibold text-foreground">
                {section.title}
              </h3>
              ) : null}
              <div className="space-y-4">
                {section.fields.map((field) => {
                  const value = formState[field.id];
                  switch (field.type) {
                    case "textarea":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                            {field.required && (
                              <span className="ml-1 text-destructive">*</span>
                            )}
                          </Label>
                          <Textarea
                            placeholder={field.placeholder}
                            value={String(value ?? "")}
                            onChange={(event) =>
                              handleValueChange(field.id, event.target.value)
                            }
                          />
                        </div>
                      );
                    case "select":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                            {field.required && (
                              <span className="ml-1 text-destructive">*</span>
                            )}
                          </Label>
                          <Select
                            value={String(value ?? "")}
                            onValueChange={(selected) =>
                              handleValueChange(field.id, selected)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue
                                placeholder={
                                  field.placeholder ?? t("forms.selectAnOption")
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {(field.options ?? []).map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    case "radio":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                            {field.required && (
                              <span className="ml-1 text-destructive">*</span>
                            )}
                          </Label>
                          <RadioGroup
                            value={String(value ?? "")}
                            onValueChange={(selected) =>
                              handleValueChange(field.id, selected)
                            }
                          >
                            {(field.options ?? []).map((option) => (
                              <div
                                key={option}
                                className="flex items-center gap-2"
                              >
                                <RadioGroupItem
                                  id={`${field.id}-${option}`}
                                  value={option}
                                />
                                <Label htmlFor={`${field.id}-${option}`}>
                                  {option}
                                </Label>
                              </div>
                            ))}
                          </RadioGroup>
                        </div>
                      );
                    case "checkbox":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <div className="space-y-2">
                            {(field.options ?? []).map((option) => {
                              const current = Array.isArray(value) ? value : [];
                              const checked = current.includes(option);
                              return (
                                <label
                                  key={option}
                                  className="flex cursor-pointer items-center gap-2"
                                >
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(state) => {
                                      const next = state
                                        ? [...current, option]
                                        : current.filter(
                                            (item: string) => item !== option,
                                          );
                                      handleValueChange(field.id, next);
                                    }}
                                  />
                                  <span>{option}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    case "yes_no":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <div className="flex gap-2">
                            {[true, false].map((choice) => (
                              <Button
                                key={String(choice)}
                                type="button"
                                size="sm"
                                variant={value === choice ? "default" : "outline"}
                                onClick={() => handleValueChange(field.id, choice)}
                              >
                                {t(choice ? "forms.yes" : "forms.no")}
                              </Button>
                            ))}
                          </div>
                        </div>
                      );
                    case "formula": {
                      const answers = formulaAnswerMap(
                        section.fields.map((item) => ({
                          id: item.id,
                          label: item.label,
                        })),
                        formState,
                      );
                      const result = evaluateArithmeticFormula(
                        field.formula_expression ?? "",
                        answers,
                      );
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <Input
                            readOnly
                            value={result == null ? "" : String(result)}
                            placeholder={t("forms.calculatedAutomatically")}
                          />
                        </div>
                      );
                    }
                    case "rating":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Button
                                key={star}
                                type="button"
                                size="sm"
                                variant={(value as number) >= star ? "default" : "outline"}
                                onClick={() => handleValueChange(field.id, star)}
                              >
                                {star}
                              </Button>
                            ))}
                          </div>
                        </div>
                      );
                    case "signature":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <div className="h-24 rounded-md border border-dashed border-muted-foreground/40 bg-muted/20" />
                        </div>
                      );
                    case "scanner":
                    case "file_upload":
                    case "image_upload":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <Input type="file" disabled className="min-h-11" />
                          <p className="text-xs text-muted-foreground">
                            {t("forms.previewUploadHint")}
                          </p>
                        </div>
                      );
                    case "location":
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                          </Label>
                          <Button type="button" variant="outline" size="sm" disabled>
                            {t("forms.previewLocationButton")}
                          </Button>
                        </div>
                      );
                    default: {
                      const inputType =
                        field.type === "number"
                          ? "number"
                          : field.type === "date"
                            ? "date"
                            : field.type === "datetime"
                              ? "datetime-local"
                              : field.type === "email"
                                ? "email"
                                : field.type === "phone"
                                  ? "tel"
                                  : "text";
                      return (
                        <div key={field.id} className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {field.label}
                            {field.required && (
                              <span className="ml-1 text-destructive">*</span>
                            )}
                          </Label>
                          <Input
                            type={inputType}
                            placeholder={field.placeholder}
                            value={String(value ?? "")}
                            onChange={(event) =>
                              handleValueChange(field.id, event.target.value)
                            }
                          />
                        </div>
                      );
                    }
                  }
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default FormLivePreview;
