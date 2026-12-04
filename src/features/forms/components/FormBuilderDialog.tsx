import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useForms, type FormFieldRow } from "@/features/forms/hooks/useForms";
import { deleteFormRow } from "@/features/forms/repositories/formsRepository";
import { shouldDiscardEmptyDraft } from "@/features/forms/utils/formLifecycle";
import { distributionForEditor, distributionProblem, type FormDistribution } from "@/features/forms/utils/formDistribution";
import { mapFormFieldRowsToSchema } from "@/features/forms/utils/formBuilderLoadSchema";
import { persistFormBuilder } from "@/features/forms/utils/formBuilderPersist";
import { useProfile } from "@/hooks/useProfile";
import { useToast } from "@/hooks/use-toast";
import { useFormSchemaStore, useFormSchema, type FormSchema } from "@/stores/useFormSchemaStore";
import { FormBasicsStep } from "@/features/forms/components/builder/FormBasicsStep";
import { FormQuestionsStep } from "@/features/forms/components/builder/FormQuestionsStep";
import { FormWhoWhenStep } from "@/features/forms/components/builder/FormWhoWhenStep";
import { FormPreviewStep } from "@/features/forms/components/builder/FormPreviewStep";
import { Loader2 } from "lucide-react";
import ErrorBoundary from "@/components/ui/error-boundary";
import { FormsErrorFallback } from "@/components/ui/feature-error-fallbacks";
import { useTaskFormOptions } from "@/hooks/useTaskFormOptions";
import { cn } from "@/lib/utils";
import { FormBuilderFooter } from "@/features/forms/components/FormBuilderFooter";
import { yes, no } from "@/lib/flag";

interface FormBuilderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formId: string;
  initialTitle?: string;
  initialDescription?: string;
  initialSettings?: unknown;
  discardIfEmpty?: boolean;
  onFormSaved?: () => void;
}

export default function FormBuilderDialog({
  open,
  onOpenChange,
  formId,
  initialTitle,
  initialDescription = "",
  initialSettings,
  discardIfEmpty = no,
  onFormSaved,
}: FormBuilderDialogProps) {
  const { t, i18n } = useTranslation();
  const { getFormFields, saveFormFields } = useForms();
  const queryClient = useQueryClient();
  const { profile } = useProfile();
  const { toast } = useToast();

  const schema = useFormSchema() as FormSchema | null;
  const loadSchema = useFormSchemaStore((state) => state.loadSchema);
  const resetSchema = useFormSchemaStore((state) => state.reset);
  const setSchemaTitle = useFormSchemaStore((state) => state.setTitle);

  const [step, setStep] = useState(0);
  const [formTitle, setFormTitle] = useState(initialTitle ?? "");
  const [formDescription, setFormDescription] = useState(initialDescription);
  const [distribution, setDistribution] = useState<FormDistribution>(() =>
    distributionForEditor(initialSettings),
  );
  const [loading, setLoading] = useState(no);
  const [isSaving, setIsSaving] = useState(no);
  const savedFieldCountRef = useRef(0);
  const distributionDirtyRef = useRef(no);
  const audienceOptions = useTaskFormOptions(open);

  useEffect(() => {
    if (!open) resetSchema();
  }, [open, resetSchema]);

  useEffect(() => {
    setFormTitle(initialTitle ?? "");
    setFormDescription(initialDescription);
  }, [initialTitle, initialDescription]);

  useEffect(() => {
    if (!open) {
      distributionDirtyRef.current = no;
      setStep(0);
      return;
    }
    if (distributionDirtyRef.current) return;
    setDistribution(distributionForEditor(initialSettings));
  }, [open, formId, initialSettings]);

  useEffect(() => {
    if (!schema) return;
    setSchemaTitle(formTitle);
  }, [formTitle, schema, setSchemaTitle]);

  useEffect(() => {
    if (!open) return;
    let cancelled = no;

    const run = async () => {
      setLoading(yes);
      const { data, error } = await getFormFields(formId);
      if (cancelled) return;
      if (error) {
        toast({
          title: t("forms.errorTitle"),
          description: t("forms.unableToLoadFields"),
          variant: "destructive",
        });
        setLoading(no);
        return;
      }

      const rows = (data ?? []) as FormFieldRow[];
      savedFieldCountRef.current = rows.length;
      const loaded = mapFormFieldRowsToSchema({
        formId,
        rows,
        initialSettings,
        initialTitle: initialTitle ?? t("forms.untitledForm"),
        untitledFormLabel: t("forms.untitledForm"),
        untitledFieldLabel: t("forms.untitledField"),
        mainSectionLabel: t("forms.mainSection"),
      });
      loadSchema(loaded);
      setFormTitle(initialTitle ?? t("forms.untitledForm"));
      setFormDescription(initialDescription ?? "");
      setLoading(no);
    };

    void run();
    return () => {
      cancelled = yes;
    };
  }, [
    open,
    formId,
    getFormFields,
    initialTitle,
    initialDescription,
    initialSettings,
    loadSchema,
    t,
    toast,
  ]);

  const requestClose = (nextOpen: boolean) => {
    if (nextOpen) return;
    void (async () => {
      const companyId = profile?.companyId ?? profile?.company_id ?? null;
      const currentFieldCount =
        useFormSchemaStore.getState().schema?.sections.flatMap((section) => section.fields)
          .length ?? 0;
      if (
        companyId &&
        shouldDiscardEmptyDraft({
          discardIfEmpty,
          savedFieldCount: savedFieldCountRef.current,
          currentFieldCount,
        })
      ) {
        await deleteFormRow(companyId, formId).catch(() => undefined);
      }
      onOpenChange(no);
    })();
  };

  const handleSave = async (mode: "draft" | "published" = "draft") => {
    const current = useFormSchemaStore.getState().schema;
    if (!current) return;
    setIsSaving(yes);
    try {
      await persistFormBuilder({
        mode,
        formId,
        companyId: profile?.companyId ?? profile?.company_id ?? null,
        formTitle,
        formDescription,
        distribution,
        schema: current,
        locale: i18n.resolvedLanguage || i18n.language,
        t,
        toast,
        saveFormFields,
        queryClient,
        onFormSaved,
        onClose: () => onOpenChange(no),
        setSavedFieldCount: (count) => {
          savedFieldCountRef.current = count;
        },
      });
    } finally {
      setIsSaving(no);
    }
  };

  const steps = [
    { id: "basics", label: "forms.builderBasics" },
    { id: "questions", label: "forms.builderQuestions" },
    { id: "who", label: "forms.builderWho" },
    { id: "preview", label: "forms.builderPreview" },
  ] as const;

  const showDistributionIssue = () => {
    const issue = distributionProblem(distribution);
    if (!issue) return no;
    toast({
      title: t("forms.saveFailed"),
      description: t(
        issue === "due"
          ? "forms.dueBeforeShow"
          : issue === "complete"
            ? "forms.completeByOrder"
            : "forms.distributionIncomplete",
      ),
      variant: "destructive",
    });
    return yes;
  };

  const goNext = () => {
    if (step === 0 && !formTitle.trim()) {
      toast({
        title: t("forms.formTitleRequired"),
        description: t("forms.formTitleRequiredHelp"),
        variant: "destructive",
      });
      return;
    }
    if (step === 2 && showDistributionIssue()) return;
    setStep((current) => Math.min(steps.length - 1, current + 1));
  };

  const roleChoices = audienceOptions.roles.map((role) => ({
    id: role.id,
    label: role.name,
  }));
  const peopleChoices = audienceOptions.assignees.map((person) => ({
    id: person.id,
    label:
      `${person.first_name ?? ""} ${person.last_name ?? ""}`.trim() ||
      t("forms.unassigned"),
  }));
  const positionChoices = audienceOptions.positions.map((item) => ({
    id: item.id,
    label: item.name,
  }));
  const departmentChoices = audienceOptions.departments.map((item) => ({
    id: item.id,
    label: item.name,
  }));

  return (
    <Dialog open={open} onOpenChange={requestClose}>
      <DialogContent
        hideClose
        data-testid="form-builder"
        className="inset-0 left-0 top-0 z-[80] flex h-[100dvh] max-h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-none p-0 shadow-none sm:rounded-none"
      >
        <DialogHeader className="shrink-0 space-y-3 border-b px-4 py-3 pr-12">
          <DialogTitle className="text-lg font-semibold">
            {formTitle.trim() || t("forms.formEditor")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t(steps[step]?.label ?? "forms.formEditor")}
          </DialogDescription>
          <div className="grid grid-cols-4 gap-1" data-testid="form-builder-steps">
            {steps.map((item, index) => (
              <button
                key={item.id}
                type="button"
                data-testid={`form-builder-nav-${item.id}`}
                className={cn(
                  "min-h-11 rounded-md px-1 text-xs font-medium sm:text-sm",
                  index === step
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
                onClick={() => setStep(index)}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        </DialogHeader>

        <ErrorBoundary fallbackRender={FormsErrorFallback}>
          <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-5" data-testid="form-builder-body">
            {step === 0 ? (
              <FormBasicsStep
                title={formTitle}
                description={formDescription}
                onTitle={setFormTitle}
                onDescription={setFormDescription}
              />
            ) : null}
            {step === 1 ? <FormQuestionsStep /> : null}
            {step === 2 ? (
              <FormWhoWhenStep
                distribution={distribution}
                roles={roleChoices}
                people={peopleChoices}
                positions={positionChoices}
                departments={departmentChoices}
                onChange={(next) => {
                  distributionDirtyRef.current = yes;
                  setDistribution(next);
                }}
              />
            ) : null}
            {step === 3 ? <FormPreviewStep /> : null}
            {loading ? (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background/70">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden={yes} />
                  {t("forms.loadingFormFields")}
                </div>
              </div>
            ) : null}
          </div>
        </ErrorBoundary>

        <FormBuilderFooter
          step={step}
          stepCount={steps.length}
          loading={loading}
          isSaving={isSaving}
          onCancel={() => requestClose(no)}
          onBack={() => setStep((current) => Math.max(0, current - 1))}
          onSave={() => void handleSave("draft")}
          onNext={goNext}
          onPublish={() => void handleSave("published")}
        />
      </DialogContent>
    </Dialog>
  );
}