import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronDown, Layers, Paperclip, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { FormWithMeta } from "@/features/forms/hooks/useForms";
import {
  buildFormsReadinessSummary,
  type FormFieldReadinessRow,
  type FormReviewerRuleRow,
  type FormSubmissionReviewerRow,
} from "@/features/forms/utils/formsReadiness";
import { formsReadinessQueryKey } from "@/features/forms/utils/formsReadinessQuery";
import { supabase } from "@/integrations/supabase/client";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const reviewTone: Record<string, string> = {
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
  warning: "border-warning/40 bg-warning-muted text-warning-foreground",
  info: "border-primary/40 bg-primary/10 text-primary",
};

function normalizeFieldRows(value: unknown): FormFieldReadinessRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row))
    .map((row) => ({
      id: typeof row.id === "string" ? row.id : "",
      form_id: typeof row.form_id === "string" ? row.form_id : null,
      field_type: typeof row.field_type === "string" ? row.field_type : null,
      is_required:
        typeof row.is_required === "boolean" ? row.is_required : null,
    }))
    .filter((row) => row.id);
}

function normalizeReviewerRows(value: unknown): FormReviewerRuleRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row))
    .map((row) => ({
      id: typeof row.id === "string" ? row.id : "",
      form_id: typeof row.form_id === "string" ? row.form_id : null,
    }))
    .filter((row) => row.id);
}

function normalizeSubmissionReviewerRows(
  value: unknown,
): FormSubmissionReviewerRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row))
    .map((row) => ({
      id: typeof row.id === "string" ? row.id : "",
      submission_id:
        typeof row.submission_id === "string"
          ? row.submission_id
          : typeof row.submissionid === "string"
            ? row.submissionid
            : null,
      status: typeof row.status === "string" ? row.status : null,
    }))
    .filter((row) => row.id);
}

export function FormsReadinessPanel({
  forms,
  companyId,
}: {
  forms: FormWithMeta[];
  companyId: string | null;
}) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const [expanded, setExpanded] = useState(false);
  const formIds = useMemo(() => forms.map((form) => form.id), [forms]);

  const readinessQuery = useQuery({
    queryKey: formsReadinessQueryKey(companyId, formIds),
    enabled: Boolean(companyId),
    queryFn: async () => {
      const fieldsQuery =
        formIds.length > 0
          ? supabase
              .from("form_fields")
              .select("id, form_id, field_type, is_required")
              .in("form_id", formIds)
          : Promise.resolve({ data: [], error: null });

      const [fieldsResult, reviewerRulesResult, submissionReviewersResult] =
        await Promise.all([
          fieldsQuery,
          formIds.length > 0
            ? supabase
                .from("form_reviewer_rules")
                .select("id, form_id")
                .in("form_id", formIds)
            : Promise.resolve({ data: [], error: null }),
          formIds.length > 0
            ? supabase
                .from("form_submission_reviewers")
                .select("id, submission_id, status")
            : Promise.resolve({ data: [], error: null }),
        ]);

      if (fieldsResult.error) throw fieldsResult.error;
      if (reviewerRulesResult.error) throw reviewerRulesResult.error;
      if (submissionReviewersResult.error) throw submissionReviewersResult.error;

      return {
        fields: normalizeFieldRows(fieldsResult.data),
        reviewerRules: normalizeReviewerRows(reviewerRulesResult.data),
        submissionReviewers: normalizeSubmissionReviewerRows(
          submissionReviewersResult.data,
        ),
      };
    },
  });

  const summary = useMemo(
    () =>
      buildFormsReadinessSummary({
        forms,
        fields: readinessQuery.data?.fields ?? [],
        reviewerRules: readinessQuery.data?.reviewerRules ?? [],
        submissionReviewers: readinessQuery.data?.submissionReviewers ?? [],
      }),
    [forms, readinessQuery.data],
  );

  const headline = [
    `${t("forms.readinessPublished")} ${summary.publishedForms}`,
    `${t("forms.readinessSubmissions")} ${summary.totalSubmissions}`,
    `${t("forms.readinessRequiredFields")} ${
      readinessQuery.isLoading ? "…" : summary.requiredFields
    }`,
  ];

  const showDetails = !isMobile || expanded;

  return (
    <section
      className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2 sm:px-4"
      data-testid="forms-readiness-panel"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{t("forms.formsReadiness")}</p>
          <p className="truncate text-xs text-muted-foreground">{headline.join(" · ")}</p>
        </div>
        {isMobile ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 gap-1 px-2"
            onClick={() => setExpanded((value) => !value)}
          >
            {t("forms.readinessDetails")}
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
            />
          </Button>
        ) : null}
      </div>

      {showDetails ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <div className="rounded-md border border-border/60 bg-background px-2 py-1.5 text-xs">
            <Layers className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
            <p className="font-medium">{t("forms.readinessAdvanced")}</p>
            <p className="text-base font-semibold">{summary.advancedFieldCoverage}</p>
          </div>
          <div className="rounded-md border border-border/60 bg-background px-2 py-1.5 text-xs">
            <Paperclip className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
            <p className="font-medium">{t("forms.readinessFiles")}</p>
            <p className="text-base font-semibold">{summary.mediaFieldCoverage}</p>
          </div>
          <div className="rounded-md border border-border/60 bg-background px-2 py-1.5 text-xs">
            <ShieldCheck className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
            <p className="font-medium">{t("forms.readinessReviewRules")}</p>
            <p className="text-base font-semibold">
              {summary.publishedForms - summary.formsWithoutReviewers}
            </p>
          </div>
        </div>
      ) : null}

      {readinessQuery.error ? (
        <Alert variant="destructive" className="mt-2 py-2">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t("forms.unableToLoadFormReadinessDetails")}</AlertTitle>
          <AlertDescription>
            {t("forms.formListLoadedButFieldReviewMetadataCouldNotBeChecked")}
          </AlertDescription>
        </Alert>
      ) : null}

      {summary.reviewItems.length > 0 ? (
        <Alert className="mt-2 py-2">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t("forms.formReviewNeeded")}</AlertTitle>
          <AlertDescription>
            <ul className="mt-2 space-y-1 text-sm">
              {summary.reviewItems.slice(0, isMobile ? 2 : 4).map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    "rounded-md border px-2 py-1",
                    reviewTone[item.severity] ?? reviewTone.info,
                  )}
                >
                  <span className="font-medium">{t(item.labelKey)}</span>
                  <span className="ml-1">{item.detail}</span>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : (
        <p className="mt-2 text-xs text-success">
          {t("forms.publishedFormsHaveFieldsReviewCoverageAndNoImmediateSubmissionBlockers")}
        </p>
      )}
    </section>
  );
}