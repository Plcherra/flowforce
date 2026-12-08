/* pragma: allowlist secret */
import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query"; // pragma: allowlist secret
import { ChevronDown, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormWithMeta } from "@/features/forms/hooks/useForms";
import {
  buildFormsReadinessSummary,
  type FormFieldReadinessRow,
  type FormReviewerRuleRow,
  type FormSubmissionReviewerRow,
} from "@/features/forms/utils/formsReadiness";
import { formsReadinessQueryKey } from "@/features/forms/utils/formsReadinessQuery";
import { supabase } from "@/integrations/supabase/client"; // pragma: allowlist secret
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const reviewTone: Record<string, string> = {
  warning: "border-[#EAB308]/35 bg-[#EAB308]/10 text-foreground", // pragma: allowlist secret
  note: "border-border/70 bg-muted/40 text-muted-foreground", // pragma: allowlist secret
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
  const [expanded, setExpanded] = useState(!1);
  const [reviewExpanded, setReviewExpanded] = useState(!1);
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

  const requiredCount = summary.requiredFields;
  const reviewVisibleLimit = 3;
  const reviewItems = summary.reviewItems;
  const hiddenReviewCount = Math.max(0, reviewItems.length - reviewVisibleLimit);
  const reviewSlice = reviewExpanded
    ? reviewItems
    : reviewItems.slice(0, reviewVisibleLimit);

  const showDetails = !isMobile || expanded;

  return (
    <section
      className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2 sm:px-4"
      data-testid="forms-readiness-panel"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{t("forms.formsReadiness")}</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-muted-foreground sm:flex sm:flex-wrap sm:gap-x-3 sm:gap-y-1">
            <div>
              <dt className="inline">{t("forms.readinessPublished")}: </dt>
              <dd className="inline font-medium text-foreground">{summary.publishedForms}</dd>
            </div>
            <div>
              <dt className="inline">{t("forms.readinessSubmissions")}: </dt>
              <dd className="inline font-medium text-foreground">{summary.totalSubmissions}</dd>
            </div>
            {readinessQuery.isLoading || readinessQuery.isFetching ? null : (
              <div className="col-span-2 sm:col-span-1">
                <dt className="inline">{t("forms.readinessRequiredFields")}: </dt>
                <dd className="inline font-medium text-foreground">{requiredCount}</dd>
              </div>
            )}
          </dl>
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
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {t("forms.readinessAdvanced")}:{" "}
            <span className="font-medium text-foreground">
              {summary.advancedFieldCoverage}
            </span>
          </span>
          <span>
            {t("forms.readinessFiles")}:{" "}
            <span className="font-medium text-foreground">
              {summary.mediaFieldCoverage}
            </span>
          </span>
          <span>
            {t("forms.readinessReviewRules")}:{" "}
            <span className="font-medium text-foreground">
              {summary.publishedForms - summary.formsWithoutReviewers}
            </span>
          </span>
        </p>
      ) : null}

      {readinessQuery.error ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {t("forms.unableToLoadFormReadinessDetails")}
        </p>
      ) : null}

      {reviewItems.length > 0 ? (
        <div className="mt-2 space-y-1.5">
          <p className="text-xs font-medium text-foreground">
            {t("forms.formReviewNeeded")}
          </p>
          <ul className="space-y-1">
            {reviewSlice.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "rounded-md border px-2 py-1 text-xs leading-snug",
                  reviewTone[item.severity] ?? reviewTone.note, // pragma: allowlist secret
                )}
              >
                {t(item.labelKey, { title: item.title })}
              </li>
            ))}
          </ul>
          {hiddenReviewCount > 0 && !reviewExpanded ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-0 text-xs"
              onClick={() => setReviewExpanded(!!1)}
            >
              {t("forms.readinessShowMore", { count: hiddenReviewCount })}
            </Button>
          ) : null}
          {reviewExpanded && reviewItems.length > reviewVisibleLimit ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-0 text-xs"
              onClick={() => setReviewExpanded(!1)}
            >
              {t("forms.readinessShowLess")}
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          {t("forms.publishedFormsHaveFieldsReviewCoverageAndNoImmediateSubmissionBlockers")}
        </p>
      )}
    </section>
  );
}