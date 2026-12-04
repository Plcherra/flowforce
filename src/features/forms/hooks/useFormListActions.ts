import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { useForms, type FormWithMeta } from "@/features/forms/hooks/useForms";
import { canPublishForm } from "@/features/forms/utils/formLifecycle";

export function useFormListActions(forms: FormWithMeta[]) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { deleteForm, updateForm, getFormFields } = useForms();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [publishId, setPublishId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const deleteTarget = useMemo(
    () => forms.find((form) => form.id === deleteId) ?? null,
    [deleteId, forms],
  );
  const publishTarget = useMemo(
    () => forms.find((form) => form.id === publishId) ?? null,
    [forms, publishId],
  );

  const publishForm = async (formId: string) => {
    const { data, error } = await getFormFields(formId);
    if (error || !canPublishForm(data?.length ?? 0)) {
      toast({
        title: t("forms.addAFieldBeforePublish"),
        variant: "destructive",
      });
      return;
    }
    const result = await updateForm(formId, { status: "published" }, { quiet: true });
    if (!result.error) {
      toast({ title: t("forms.formPublished"), description: t("forms.formPublishedHelp") });
    }
    setPublishId(null);
  };

  const requestPublish = (formId: string) => {
    setPublishId(formId);
  };

  const setStatus = async (formId: string, status: "archived" | "draft" | "published") => {
    const result = await updateForm(formId, { status }, { quiet: true });
    if (result.error) return;
    toast({
      title:
        status === "archived"
          ? t("forms.formArchived")
          : status === "published"
            ? t("forms.formPublished")
            : t("forms.formRestored"),
    });
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setPending(true);
    try {
      await deleteForm(deleteId);
      setDeleteId(null);
    } finally {
      setPending(false);
    }
  };

  return {
    deleteId,
    deleteTarget,
    setDeleteId,
    publishId,
    publishTarget,
    setPublishId,
    pending,
    publishForm,
    requestPublish,
    archiveForm: (formId: string) => setStatus(formId, "archived"),
    restoreForm: (formId: string) => setStatus(formId, "draft"),
    confirmDelete,
  };
}