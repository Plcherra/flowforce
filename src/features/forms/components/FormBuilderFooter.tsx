import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FormBuilderFooter({
  step,
  stepCount,
  loading,
  isSaving,
  onCancel,
  onBack,
  onSave,
  onNext,
  onPublish,
}: {
  step: number;
  stepCount: number;
  loading: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onBack: () => void;
  onSave: () => void;
  onNext: () => void;
  onPublish: () => void;
}) {
  const { t } = useTranslation();
  const onLastStep = step >= stepCount - 1;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-background px-3 py-2 sm:px-4 sm:py-3">
      <Button variant="ghost" className="min-h-10 px-3" onClick={onCancel}>
        {t("common.cancel")}
      </Button>
      {step > 0 ? (
        <Button
          variant="outline"
          className="min-h-10 px-3"
          data-testid="form-builder-back"
          onClick={onBack}
        >
          {t("forms.builderBack")}
        </Button>
      ) : null}
      <Button
        variant="outline"
        className="min-h-10 px-3"
        onClick={onSave}
        disabled={loading || isSaving}
      >
        {t("forms.saveChanges")}
      </Button>
      {!onLastStep ? (
        <Button className="min-h-10 px-3" data-testid="form-builder-next" onClick={onNext}>
          {t("forms.builderNext")}
        </Button>
      ) : (
        <Button
          className="min-h-10 px-3"
          data-testid="form-builder-publish"
          onClick={onPublish}
          disabled={loading || isSaving}
        >
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : null}
          {t("forms.publishForm")}
        </Button>
      )}
    </div>
  );
}