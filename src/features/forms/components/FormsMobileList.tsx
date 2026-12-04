"use client";

import { useTranslation } from "react-i18next";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormListTitle } from "@/features/forms/components/FormContentText";
import type { FormContentTranslation } from "@/features/forms/formContentFields";
import type { FormWithMeta } from "@/features/forms/hooks/useForms";
import {
  formatLocaleDate,
  getStatusColor,
} from "@/features/forms/components/form-utils";
import { formatSubmissionTimestamp } from "@/features/forms/utils/submissionTimestamp";
import { yes, no } from "@/lib/flag";

interface FormsMobileListProps {
  forms: FormWithMeta[];
  translations?: Map<string, FormContentTranslation | null>;
  canEdit?: boolean;
  onFill?: (formId: string) => void;
  canFill?: (form: FormWithMeta) => boolean;
  canViewSubmissions?: (form: FormWithMeta) => boolean;
  onEdit: (formId: string) => void;
  onDelete?: (formId: string) => void;
  onPublish?: (formId: string) => void;
  onArchive?: (formId: string) => void;
  onRestore?: (formId: string) => void;
  onViewSubmissions?: (formId: string) => void;
}

export function FormsMobileList({
  forms,
  translations,
  canEdit = false,
  onFill,
  canFill,
  canViewSubmissions,
  onEdit,
  onDelete,
  onPublish,
  onArchive,
  onRestore,
  onViewSubmissions,
}: FormsMobileListProps) {
  const { t, i18n } = useTranslation();

  return (
    <ul className="divide-y divide-border" data-testid="forms-mobile-list">
      {forms.map((form) => {
        const allowFill = Boolean(onFill && (canFill ? canFill(form) : yes));
        const allowSubmissions = Boolean(
          onViewSubmissions && (canViewSubmissions ? canViewSubmissions(form) : yes),
        );
        const showFillPrimary = form.status === "published" && Boolean(onFill);
        const showEditPrimary = form.status === "draft" && canEdit;
        const fillEnabled = allowFill && showFillPrimary;
        const lastSubmission = formatSubmissionTimestamp(
          form.latest_submission_at,
          i18n.resolvedLanguage || i18n.language,
          t("forms.noSubmissionsYet"),
        );
        const edited = formatLocaleDate(
          form.updated_at || form.created_at,
          i18n.resolvedLanguage || i18n.language,
        );

        return (
          <li
            key={form.id}
            className="flex items-start gap-2 px-1 py-3"
            data-testid={`form-row-${form.id}`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <FormListTitle
                formId={form.id}
                title={form.title}
                translation={translations?.get(form.id) ?? null}
              />
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge className={`${getStatusColor(form.status)} text-[10px]`}>
                  {t(
                    form.status === "published"
                      ? "forms.statusPublished"
                      : form.status === "archived"
                        ? "forms.statusArchived"
                        : "forms.statusDraft",
                  )}
                </Badge>
                <span>{t("forms.lastSubmissionShort", { date: lastSubmission })}</span>
                <span>{t("forms.lastEditedShort", { date: edited })}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {showFillPrimary ? (
                <Button
                  size="sm"
                  className="min-h-9"
                  data-testid={`form-fill-${form.id}`}
                  disabled={!fillEnabled}
                  onClick={() => onFill!(form.id)}
                >
                  {t("forms.fillForm")}
                </Button>
              ) : null}
              {showEditPrimary ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-9"
                  data-testid={`form-edit-${form.id}`}
                  onClick={() => onEdit(form.id)}
                >
                  {t("forms.editForm")}
                </Button>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="min-h-9 min-w-9"
                    aria-label={t("forms.moreFormActions")}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {allowSubmissions && onViewSubmissions ? (
                    <DropdownMenuItem
                      data-testid={`form-submissions-${form.id}`}
                      onClick={() => onViewSubmissions(form.id)}
                    >
                      {t("forms.viewSubmissions")}
                    </DropdownMenuItem>
                  ) : null}
                  {canEdit && !showEditPrimary ? (
                    <DropdownMenuItem
                      data-testid={`form-edit-${form.id}`}
                      onClick={() => onEdit(form.id)}
                    >
                      {t("forms.editForm")}
                    </DropdownMenuItem>
                  ) : null}
                  {canEdit && form.status === "draft" && onPublish ? (
                    <DropdownMenuItem onClick={() => onPublish(form.id)}>
                      {t("forms.publishForm")}
                    </DropdownMenuItem>
                  ) : null}
                  {canEdit && form.status !== "archived" && onArchive ? (
                    <DropdownMenuItem onClick={() => onArchive(form.id)}>
                      {t("forms.archiveForm")}
                    </DropdownMenuItem>
                  ) : null}
                  {canEdit && form.status === "archived" && onRestore ? (
                    <DropdownMenuItem onClick={() => onRestore(form.id)}>
                      {t("forms.restoreForm")}
                    </DropdownMenuItem>
                  ) : null}
                  {canEdit && onDelete ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => onDelete(form.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t("forms.deleteForm")}
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        );
      })}
    </ul>
  );
}