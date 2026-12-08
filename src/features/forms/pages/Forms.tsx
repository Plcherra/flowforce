import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import FormsSection from "@/features/forms/components/FormsSection";
import { FormsReadinessPanel } from "@/features/forms/components/FormsReadinessPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSearchParams } from "@/lib/router-adapter";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useCan } from "@/hooks/useCan";
import { submittedFormsHidden } from "@/features/roles/constants/permissionAccessTypes";
import { useFormViewer } from "@/features/forms/hooks/useFormViewer";
import { canFillForm, canSeeFormSubmissions } from "@/features/forms/utils/formDistribution";
import { useForms } from "@/features/forms/hooks/useForms";
import { useFormListActions } from "@/features/forms/hooks/useFormListActions";
import { useFormPageSections } from "@/features/forms/hooks/useFormPageSections";
import { FormDeleteDialog } from "@/features/forms/components/FormDeleteDialog";
import { FormPublishConfirmDialog } from "@/features/forms/components/FormPublishConfirmDialog";
import { formsReadinessQueryKey } from "@/features/forms/utils/formsReadinessQuery";
import { useFormContentTranslations } from "@/features/forms/hooks/useFormContentTranslations";
import { asArray } from "@/utils/reactQueryTypes";
import ErrorBoundary from "@/components/ui/error-boundary";
import { PageAsyncWrapper } from "@/components/ui/async-wrapper";

const CreateFormDialog = lazy(
  () => import("@/features/forms/components/CreateFormDialog"),
);
const CafeStarterDialog = lazy(
  () => import("@/features/forms/components/CafeStarterDialog"),
);
const FormBuilderDialog = lazy(
  () => import("@/features/forms/components/FormBuilderDialog"),
);
const FormFillDialog = lazy(() => import("@/features/forms/components/FormFillDialog"));
const FormSubmissionsDialog = lazy(
  () => import("@/features/forms/components/FormSubmissionsDialog"),
);

type StatusFilter = "all" | "published" | "draft" | "archived";

type BuilderFallback = {
  title?: string | null;
  description?: string | null;
} | null;

export default function Forms() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { can: canUse, getSource, isLoading: permissionsLoading } = useCan();
  const canReadOtherForms =
    canUse("forms.submissions.read") ||
    canUse("approveFormSubmissions") ||
    canUse("manageForms");
  const hideOtherSubmissions =
    !canReadOtherForms ||
    submittedFormsHidden(getSource("forms.submissions.read"));
  const {
    forms,
    isInitialLoading,
    isFetching,
    error: formsError,
    refetchForms,
  } = useForms();
  const translations = useFormContentTranslations(forms);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [cafeStarterOpen, setCafeStarterOpen] = useState(false);
  const [cafeStarterKey, setCafeStarterKey] = useState(0);
  const [builderFormId, setBuilderFormId] = useState<string | null>(null);
  const [builderFallback, setBuilderFallback] = useState<BuilderFallback>(null);
  const [fillFormId, setFillFormId] = useState<string | null>(null);
  const [submissionsFormId, setSubmissionsFormId] = useState<string | null>(null);
  const [discardEmptyId, setDiscardEmptyId] = useState<string | null>(null);
  const listActions = useFormListActions(forms);
  const [searchParams] = useSearchParams();
  const requestedFormId = searchParams.get("form");
  const openedFormRef = useRef<string | null>(null);

  const canCreateForms = !permissionsLoading && canUse("createForms");
  const canManageForms =
    !permissionsLoading && (canUse("manageForms") || canUse("createForms"));
  const canSubmitForms = !permissionsLoading && canUse("forms.submit");
  const viewer = useFormViewer();
  const statusTabs: StatusFilter[] = ["all", "published", "draft", "archived"];
  const isRefreshing = isFetching && !isInitialLoading;

  const sections = useFormPageSections({
    forms,
    statusFilter,
    query,
    translations,
    userId: user?.id,
    canCreateForms,
    canSubmitForms,
    hideOtherSubmissions,
    viewer,
  });

  const companyId = profile?.companyId ?? profile?.company_id ?? null;
  const invalidateReadiness = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: formsReadinessQueryKey(companyId, forms.map((form) => form.id)),
    });
  }, [companyId, forms, queryClient]);

  const handleFormSaved = useCallback(() => {
    void refetchForms();
    invalidateReadiness();
  }, [invalidateReadiness, refetchForms]);

  const builderForm = builderFormId
    ? asArray(forms).find((form) => form.id === builderFormId)
    : null;
  const builderInitialTitle =
    builderForm?.title ?? builderFallback?.title ?? t("forms.newForm");
  const builderInitialDescription =
    builderForm?.description ?? builderFallback?.description ?? "";

  const handleRetry = useCallback(() => {
    void refetchForms();
  }, [refetchForms]);

  const handleOpenBuilder = useCallback(
    (formId: string) => {
      if (!canManageForms) return;
      setDiscardEmptyId(null);
      setBuilderFallback(null);
      setBuilderFormId(formId);
    },
    [canManageForms],
  );

  const handleOpenFill = useCallback((formId: string) => {
    setFillFormId(formId);
  }, []);

  useEffect(() => {
    if (!requestedFormId || openedFormRef.current === requestedFormId) return;
    const form = forms.find((item) => item.id === requestedFormId);
    if (!form || !canFillForm(form, viewer, new Date())) return;
    openedFormRef.current = requestedFormId;
    setFillFormId(requestedFormId);
  }, [forms, requestedFormId, viewer]);

  const handleFillDialogChange = useCallback((open: boolean) => {
    if (!open) {
      setFillFormId(null);
    }
  }, []);

  const handleFillSubmitted = useCallback(() => {
    void refetchForms();
  }, [refetchForms]);

  const activeFillForm = fillFormId
    ? (forms.find((form) => form.id === fillFormId) ?? null)
    : null;

  return (
    <PageAsyncWrapper
      isLoading={isInitialLoading || permissionsLoading}
      error={formsError}
      onRetry={handleRetry}
      loadingTitle={t("forms.loadingForms")}
      loadingDescription={t("forms.preparingForms")}
    >
      <div className="w-full min-w-0 space-y-3 px-3 py-3 sm:px-4" data-testid="forms-page">
        <div className="sticky top-0 z-20 flex flex-col gap-2 border-b border-border/60 bg-background py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-foreground">{t("common.forms")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("forms.createAndManageDataCollectionForms")}
            </p>
            <p className="mt-1 hidden max-w-3xl text-sm text-muted-foreground sm:block">
              {t("forms.fillVersusManage")}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end sm:justify-end">
            <div className="w-full min-w-0 space-y-1 sm:max-w-xs">
              <Label htmlFor="forms-search" className="sr-only">
                {t("forms.searchForms")}</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="forms-search"
                  placeholder={t("forms.searchForms2")}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="pl-9"
                  aria-label={t("forms.searchForms")}
                />
              </div>
            </div>
            {canCreateForms ? (
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-9 min-w-0 flex-1 whitespace-nowrap sm:flex-initial"
                  onClick={() => {
                    setCafeStarterKey((value) => value + 1);
                    setCafeStarterOpen(!!1); // pragma: allowlist secret
                  }}
                  data-testid="cafe-starter-button"
                >
                  {t("forms.cafe.starter")}
                </Button>
                <Button
                  onClick={() => setCreateDialogOpen(!!1)} // pragma: allowlist secret
                  className="min-h-9 min-w-0 flex-1 gap-2 sm:flex-initial"
                  data-testid="forms-new-button"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  {t("forms.newForm2")}
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        {canManageForms ? (
          <FormsReadinessPanel forms={forms} companyId={companyId} />
        ) : null}

        <Tabs
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as StatusFilter)}
        >
          <TabsList className="flex w-full gap-2 overflow-x-auto px-1 sm:max-w-2xl sm:justify-start">
            <TabsTrigger value="all">{t("forms.allForms")}</TabsTrigger>
            <TabsTrigger value="published">{t("schedule.published")}</TabsTrigger>
            <TabsTrigger value="draft">{t("forms.drafts")}</TabsTrigger>
            <TabsTrigger value="archived">{t("forms.archived")}</TabsTrigger>
          </TabsList>

          {statusTabs.map((value) => (
            <TabsContent key={value} value={value} className="space-y-3 pt-2">
              {statusFilter === value &&
                sections.map((section) => (
                  <ErrorBoundary
                    key={section.key}
                    fallback={
                      <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                        {t("forms.unableToRenderSection", {
                          section: section.title.toLowerCase(),
                        })}
                      </div>
                    }
                  >
                    <FormsSection
                      sectionKey={section.key}
                      title={section.title}
                      forms={section.forms}
                      loading={isInitialLoading}
                      refreshing={isRefreshing}
                      canEdit={canManageForms}
                      emptyMessage={section.emptyMessage}
                      translations={translations}
                      onFill={
                        canSubmitForms || canManageForms ? handleOpenFill : undefined
                      }
                      canFill={(form) => canFillForm(form, viewer, new Date())}
                      canViewSubmissions={(form) =>
                        canSeeFormSubmissions(form, viewer, {
                          hideOthers: hideOtherSubmissions,
                        })
                      }
                      onEdit={handleOpenBuilder}
                      onDelete={
                        canUse("manageForms") ? listActions.setDeleteId : undefined
                      }
                      onPublish={listActions.requestPublish}
                      onArchive={(formId) => void listActions.archiveForm(formId)}
                      onRestore={(formId) => void listActions.restoreForm(formId)}
                      onViewSubmissions={setSubmissionsFormId}
                    />
                  </ErrorBoundary>
                ))}
            </TabsContent>
          ))}
        </Tabs>

        <Suspense fallback={null}>
          <ErrorBoundary
            fallback={
              <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                {t("forms.unableToOpenTheFormCreationDialog")}</div>
            }
          >
            <CreateFormDialog
              open={createDialogOpen}
              onOpenChange={setCreateDialogOpen}
              onFormCreated={(formId, meta) => {
                setCreateDialogOpen(false);
                setDiscardEmptyId(meta?.discardIfEmpty ? formId : null);
                setBuilderFallback({
                  title: meta?.title ?? t("forms.newForm"),
                  description: meta?.description ?? "",
                });
                setBuilderFormId(formId);
                void refetchForms();
              }}
            />
          </ErrorBoundary>
        </Suspense>

        {canCreateForms ? (
          <Suspense fallback={null}>
            <ErrorBoundary
              fallback={
                <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                  {t("forms.cafe.failed")}
                </div>
              }
            >
              <CafeStarterDialog
                key={cafeStarterKey}
                open={cafeStarterOpen}
                onOpenChange={setCafeStarterOpen}
                onApplied={() => void refetchForms()}
              />
            </ErrorBoundary>
          </Suspense>
        ) : null}

        {builderFormId && canCreateForms && (
          <Suspense fallback={null}>
            <ErrorBoundary
              fallback={
                <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                  {t("forms.unableToOpenTheFormBuilderPleaseRefreshAndTryAgain")}</div>
              }
            >
              <FormBuilderDialog
                open
                onOpenChange={(open) => {
                  if (!open) {
                    setBuilderFormId(null);
                    setBuilderFallback(null);
                    setDiscardEmptyId(null);
                    void refetchForms();
                  }
                }}
                formId={builderFormId}
                initialTitle={builderInitialTitle}
                initialDescription={builderInitialDescription}
                initialSettings={builderForm?.settings}
                discardIfEmpty={discardEmptyId === builderFormId}
                onFormSaved={handleFormSaved}
              />
            </ErrorBoundary>
          </Suspense>
        )}
        {submissionsFormId ? (
          <Suspense fallback={null}>
            <FormSubmissionsDialog
              open
              onOpenChange={(open) => {
                if (!open) setSubmissionsFormId(null);
              }}
              formId={submissionsFormId}
            />
          </Suspense>
        ) : null}
        <FormDeleteDialog
          open={Boolean(listActions.deleteId)}
          pending={listActions.pending}
          submissionCount={listActions.deleteTarget?.submissions_count ?? 0}
          onOpenChange={(open) => {
            if (!open) listActions.setDeleteId(null);
          }}
          onConfirm={() => void listActions.confirmDelete()}
        />
        <FormPublishConfirmDialog
          open={Boolean(listActions.publishId)}
          pending={listActions.pending}
          formTitle={
            listActions.publishTarget?.title?.trim() || t("forms.newForm")
          }
          onOpenChange={(open) => {
            if (!open) listActions.setPublishId(null);
          }}
          onConfirm={() => {
            if (listActions.publishId) {
              void listActions.publishForm(listActions.publishId);
            }
          }}
        />
        {fillFormId && (
          <Suspense fallback={null}>
            <ErrorBoundary
              fallback={
                <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                  {t("forms.unableToLoadTheFormFillExperience")}</div>
              }
            >
              <FormFillDialog
                open
                onOpenChange={handleFillDialogChange}
                formId={fillFormId}
                form={activeFillForm ?? undefined}
                translation={
                  fillFormId ? translations.get(fillFormId) ?? null : null
                }
                onSubmitted={handleFillSubmitted}
              />
            </ErrorBoundary>
          </Suspense>
        )}
      </div>
    </PageAsyncWrapper>
  );
}
