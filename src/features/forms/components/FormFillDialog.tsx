import { useTranslation } from "react-i18next";
import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Form } from "@/components/ui/form";
import { useForms, type FormWithMeta } from "@/features/forms/hooks/useForms";
import { useFormDefinition } from "@/features/forms/hooks/useFormDefinition";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCan } from "@/hooks/useCan";
import { useTasks } from "@/hooks/useTasks";
import { logger } from "@/utils/logger";
import { FormSubmissionData } from "@/types/api";
import { orderFormFields } from "@/features/forms/components/utils/orderFormFields";
import { exportFormResponseToPdf } from "@/utils/formExport";
import { readFormSourceLocale } from "@/features/forms/formContentFields";
import { useFormFieldTranslations } from "@/features/forms/hooks/useFormFieldTranslations";
import { canSubmitForm } from "@/features/forms/utils/formLifecycle";
import { getDefaultValueForField } from "../utils/formValueFormatters";
import { WizardTopBar } from "./wizard";
import { FormFillList } from "./FormFillList";
import { useFormContentDisplay } from "./FormContentText";
import type { FormContentTranslation } from "@/features/forms/formContentFields";
import { showShiftFillExtras } from "../utils/showShiftFillExtras";
import { scrollToFirstFormError } from "../utils/formFillScrollToError";
import { runFormFillPostSubmit } from "../utils/formFillPostSubmit";
import { taskCreateLevel } from "@/features/tasks/utils/taskCreateLevel";
import { taskCreateKeysAreSet } from "@/features/tasks/utils/taskCreateAccess";
import { useFormFillConditionalVisibility } from "@/features/forms/hooks/useFormFillConditionalVisibility";
import { useFormFillReviewExport } from "@/features/forms/hooks/useFormFillReviewExport";
import { yes, no } from "@/lib/flag";

interface FormFillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formId: string | null;
  form?: FormWithMeta | null;
  translation?: FormContentTranslation | null;
  onSubmitted?: () => void;
}

export default function FormFillDialog({
  open,
  onOpenChange,
  formId,
  form: initialForm,
  translation = null,
  onSubmitted,
}: FormFillDialogProps) {
  const { t } = useTranslation();
  const resolvedFormId = formId ?? initialForm?.id ?? null;
  const { submitForm } = useForms();
  const { createTask } = useTasks();
  const { toast } = useToast();
  const { user } = useAuth();
  const { can, getSource, isLoading: permissionsLoading } = useCan();
  const checklistLevel = taskCreateLevel({
    createOthers: can("tasks.checklist.create_others"),
    createSelf: can("tasks.checklist.create_self"),
    legacyEdit: can("editTasks"),
    keysSet: taskCreateKeysAreSet("checklist", getSource),
  });
  const canMakeHandoverTask = permissionsLoading || checklistLevel !== "none";

  const {
    form: hydratedForm,
    fields,
    isLoading,
    isError,
    refetch,
  } = useFormDefinition({
    formId: resolvedFormId ?? undefined,
    initialForm,
  });
  const content = useFormContentDisplay({
    recordId: resolvedFormId ?? undefined,
    title: hydratedForm?.title ?? t("forms.fillFormTitle"),
    description: hydratedForm?.description,
    translation,
  });

  const shiftFillExtras = showShiftFillExtras(hydratedForm?.settings);

  const form = useForm<FormSubmissionData>({
    defaultValues: {},
    mode: "onSubmit",
  });
  const [isSubmitting, setIsSubmitting] = useState(no);
  const [hasInitialized, setHasInitialized] = useState(no);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [handoverNote, setHandoverNote] = useState("");
  const [makeHandoverTask, setMakeHandoverTask] = useState(no);
  const [flaggedFieldIds, setFlaggedFieldIds] = useState<string[]>([]);

  const orderedFields = useMemo(() => orderFormFields(fields), [fields]);
  const fieldTranslations = useFormFieldTranslations(
    orderedFields,
    readFormSourceLocale(hydratedForm?.settings),
  );
  const formValues = form.watch();
  const visibleFields = useFormFillConditionalVisibility(orderedFields, formValues);

  const statusLabel = useMemo(() => {
    if (isLoading) return t("forms.loadingFormFields");
    if (isError) return t("forms.unableToLoadFormFields");
    if (orderedFields.length === 0) return t("forms.noFieldsConfigured");
    return t("forms.fieldsReady", { count: orderedFields.length });
  }, [isError, isLoading, orderedFields.length, t]);

  useEffect(() => {
    if (!open) {
      form.reset({});
      setHasInitialized(no);
      setSubmissionId(null);
      setHandoverNote("");
      setMakeHandoverTask(no);
      setFlaggedFieldIds([]);
    }
  }, [open, form]);

  useEffect(() => {
    if (!hasInitialized && orderedFields.length > 0) {
      const defaultValues: FormSubmissionData = {};
      orderedFields.forEach((field) => {
        defaultValues[field.id] = getDefaultValueForField(field);
      });
      form.reset(defaultValues);
      setHasInitialized(yes);
    }
  }, [orderedFields, hasInitialized, form]);

  const { formulaData, reviewSections, metaCardProps } = useFormFillReviewExport({
    orderedFields,
    fieldTranslations,
    formValues,
    visibleFields,
    user,
    contentTitle: content.title,
    submissionId,
    t,
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!canSubmitForm(orderedFields.length)) {
      toast({
        title: t("forms.thisFormDoesntHaveAnyFieldsConfiguredYet"),
        variant: "destructive",
      });
      return;
    }
    if (!resolvedFormId) {
      toast({
        title: t("forms.missingForm"),
        description: t("forms.missingFormHelp"),
        variant: "destructive",
      });
      return;
    }
    setIsSubmitting(yes);
    try {
      const flaggedAnswers: FormSubmissionData = { ...values };
      if (shiftFillExtras) {
        for (const fieldId of flaggedFieldIds) {
          flaggedAnswers[fieldId] = { value: values[fieldId], flagged: yes };
        }
      }
      const { data, error: submitError, offline } = await submitForm(
        resolvedFormId,
        {
          ...flaggedAnswers,
          ...(shiftFillExtras
            ? { additional_information: handoverNote.trim() }
            : {}),
        },
        orderedFields.map((field) => ({
          id: field.id,
          field_type: field.field_type,
        })),
        { quiet: yes },
      );
      if (submitError) {
        toast({
          title: t("forms.unableToSubmit"),
          description: t("forms.pleaseTryAgain"),
          variant: "destructive",
        });
        logger.error("Form submission error", { error: submitError, tags: ["error"] });
        return;
      }
      setSubmissionId(data?.id ?? null);

      const taskFailed = await runFormFillPostSubmit({
        shiftFillExtras,
        user,
        resolvedFormId,
        hydratedFormTitle: hydratedForm?.title,
        orderedFields,
        flaggedAnswers,
        makeHandoverTask,
        canMakeHandoverTask,
        handoverNote,
        createTask,
      });

      toast(
        offline
          ? {
              title: t("forms.savedOffline"),
              description: t("forms.savedOfflineHelp"),
            }
          : taskFailed
            ? {
                title: t("forms.formSaved"),
                description: t("forms.handoverTaskFailed"),
                variant: "destructive",
              }
            : {
                title: t("forms.responseSubmitted"),
                description: t("forms.responseSubmittedHelp"),
              },
      );
      onSubmitted?.();
      if (!offline) {
        onOpenChange(no);
      }
    } catch (err) {
      toast({
        title: t("forms.submissionFailed"),
        description: t("forms.pleaseTryAgain"),
        variant: "destructive",
      });
      logger.error("Form submission error", { error: err, tags: ["error"] });
    } finally {
      setIsSubmitting(no);
    }
  }, (errors) => {
    toast({
      title: t("forms.fillValidationTitle"),
      description: t("forms.fillValidationHelp"),
      variant: "destructive",
    });
    scrollToFirstFormError(errors);
  });

  const handleExport = () => {
    void exportFormResponseToPdf({
      headerTitle: content.title,
      headerSubtitle: content.description ?? t("forms.formResponsePreview"),
      meta: metaCardProps,
      sections: reviewSections,
    });
  };

  const handleDialogChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const visibleOrderedFields = orderedFields.filter((field) => visibleFields.has(field.id));
  const canSend = !isLoading && canSubmitForm(orderedFields.length);

  const fillBody = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      );
    }

    if (isError && orderedFields.length === 0) {
      return (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
          <p className="font-semibold">{t("forms.unableToLoadFormFields")}</p>
          <p className="mt-1 text-muted-foreground">{t("forms.pleaseTryAgain")}</p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            {t("forms.tryAgain")}
          </Button>
        </div>
      );
    }

    if (orderedFields.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {t("forms.thisFormDoesntHaveAnyFieldsConfiguredYet")}
        </div>
      );
    }

    return (
      <FormFillList
        description={content.description}
        fields={visibleOrderedFields}
        form={form}
        formulaData={formulaData}
        translations={fieldTranslations}
        flaggedIds={flaggedFieldIds}
        onToggleFlag={(fieldId, flagged) =>
          setFlaggedFieldIds((current) =>
            flagged
              ? Array.from(new Set([...current, fieldId]))
              : current.filter((id) => id !== fieldId),
          )
        }
        handoverNote={handoverNote}
        onHandoverNote={setHandoverNote}
        makeHandoverTask={makeHandoverTask}
        onMakeHandoverTask={setMakeHandoverTask}
        canMakeHandoverTask={canMakeHandoverTask}
        onExport={handleExport}
        showShiftExtras={shiftFillExtras}
      />
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent
        hideClose
        className="inset-0 left-0 top-0 z-[80] flex h-[100dvh] max-h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-none bg-background p-0 shadow-none sm:rounded-none"
      >
        <div className="flex h-full flex-col">
          <WizardTopBar
            title={content.title || t("forms.fillFormTitle")}
            description={content.description || t("forms.fillFormHelp")}
            control={content.control}
            onToggleOriginal={content.toggle}
            statusLabel={statusLabel}
            onClose={() => handleDialogChange(no)}
          />

          <div className="flex min-h-0 flex-1 overflow-hidden">
            <Form {...form}>
              <form
                className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-4 sm:px-6"
                onSubmit={handleSubmit}
              >
                {fillBody()}
              </form>
            </Form>
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-muted/20 px-4 py-2.5 sm:px-6">
            <Button type="button" size="sm" onClick={handleSubmit} disabled={isSubmitting || !canSend}>
              {isSubmitting ? t("forms.submitting") : t("forms.submitForm")}
            </Button>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}