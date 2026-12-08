import { useTranslation } from "react-i18next";
import { Loader2, Trash2 } from "lucide-react";
import { formsTableMinWidth, formsTableScroller } from "@/features/forms/utils/formsSurface";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormListTitle } from "@/features/forms/components/FormContentText";
import type { FormContentTranslation } from "@/features/forms/formContentFields";
import type { FormWithMeta } from "@/features/forms/hooks/useForms";
import {
  formatDate,
  getOwnerName,
  getStatusColor,
  getTypeLabel,
} from "@/features/forms/components/form-utils";
import { formatClock } from "@/features/forms/utils/formDayWindow";
import { formShiftLinkKeys } from "@/features/forms/utils/formShiftLink";
import {
  formFillBlockReason,
  readFormDistribution,
} from "@/features/forms/utils/formDistribution";
import { formFillBlockMessage } from "@/features/forms/utils/formFillBlockMessage";
import { useFormViewer } from "@/features/forms/hooks/useFormViewer";
import { formatDateTime } from "@/features/forms/components/form-utils";
import { FormsMobileList } from "@/features/forms/components/FormsMobileList";

interface FormsSectionProps {
  sectionKey?: "my" | "team" | "archived";
  title: string;
  forms: FormWithMeta[];
  loading: boolean;
  refreshing?: boolean;
  canEdit?: boolean;
  emptyMessage?: string;
  translations?: Map<string, FormContentTranslation | null>;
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

export function FormsSection({
  sectionKey,
  title,
  forms,
  loading,
  refreshing = false,
  canEdit = true,
  emptyMessage,
  translations,
  onFill,
  canFill,
  canViewSubmissions,
  onEdit,
  onDelete,
  onPublish,
  onArchive,
  onRestore,
  onViewSubmissions,
}: FormsSectionProps) {
  const { t, i18n } = useTranslation();
  const viewer = useFormViewer();
  const now = new Date();
  const locale = i18n.resolvedLanguage || i18n.language;
  const skeletonRows = Array.from({ length: 3 });
  const showActions = Boolean(canEdit || onViewSubmissions || onFill);

  return (
    <section
      className="space-y-2"
      data-testid={sectionKey ? `forms-section-${sectionKey}` : undefined}
    >
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <Card className="border border-muted bg-background">
        {loading ? (
          <div className="p-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("schedule.name")}</TableHead>
                  <TableHead>{t("schedule.type")}</TableHead>
                  <TableHead>{t("schedule.status")}</TableHead>
                  <TableHead>{t("forms.created")}</TableHead>
                  <TableHead>{t("forms.lastEdited")}</TableHead>
                  <TableHead>{t("forms.owner")}</TableHead>
                  {showActions && (
                    <TableHead className="text-right">{t("forms.formActions")}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {skeletonRows.map((_, index) => (
                  <TableRow key={`forms-skeleton-${index}`}>
                    <TableCell>
                      <Skeleton className="h-5 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-24" />
                    </TableCell>
                    {showActions && (
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-8 rounded-full" />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : forms.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            {emptyMessage ?? t("forms.noFormsToDisplay")}
          </div>
        ) : (
          <>
            <div className="md:hidden" data-testid="forms-mobile-surface">
              <FormsMobileList
                forms={forms}
                translations={translations}
                canEdit={canEdit}
                onFill={onFill}
                canFill={canFill}
                canViewSubmissions={canViewSubmissions}
                onEdit={onEdit}
                onDelete={onDelete}
                onPublish={onPublish}
                onArchive={onArchive}
                onRestore={onRestore}
                onViewSubmissions={onViewSubmissions}
              />
            </div>
            <div
              className={`relative hidden md:block ${formsTableScroller}`}
              data-testid="forms-desktop-surface"
            >
            {refreshing && (
              <div className="absolute right-4 top-3 z-10 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t("forms.syncing")}</div>
            )}
            <Table
              className={`${formsTableMinWidth} ${
                refreshing ? "opacity-60 transition-opacity" : ""
              }`}
            >
              <TableHeader>
                <TableRow>
                  <TableHead>{t("schedule.name")}</TableHead>
                  <TableHead>{t("schedule.type")}</TableHead>
                  <TableHead>{t("schedule.status")}</TableHead>
                  <TableHead>{t("forms.created")}</TableHead>
                  <TableHead>{t("forms.lastEdited")}</TableHead>
                  <TableHead>{t("forms.owner")}</TableHead>
                  {showActions && (
                    <TableHead className="text-right">{t("forms.formActions")}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {forms.map((form) => {
                  const distribution = readFormDistribution(form.settings);
                  const dueText =
                    distribution.timeMode === "shift_day"
                      ? distribution.dueTime
                        ? formatClock(distribution.dueTime, i18n.language)
                        : ""
                      : formatDateTime(distribution.dueAt);
                  const link = formShiftLinkKeys(form.settings);
                  const allowFill = Boolean(onFill && (canFill ? canFill(form) : !!1)); // pragma: allowlist secret
                  const fillBlock = formFillBlockReason(form, viewer, now);
                  const showFillAction = form.status === "published" && Boolean(onFill);
                  const fillEnabled = allowFill && showFillAction;
                  const fillHint =
                    showFillAction && !fillEnabled && fillBlock
                      ? formFillBlockMessage(t, fillBlock)
                      : undefined;
                  const allowSubmissions = Boolean(
                    onViewSubmissions &&
                      (canViewSubmissions ? canViewSubmissions(form) : !!1), // pragma: allowlist secret
                  );
                  return (
                  <TableRow key={form.id} data-testid={`form-row-${form.id}`}>
                    <TableCell>
                      <FormListTitle
                        formId={form.id}
                        title={form.title}
                        translation={translations?.get(form.id) ?? null}
                      />
                      <p className="text-xs text-muted-foreground">
                        {distribution.recordKind === "list"
                          ? t("forms.recordKindList")
                          : t("forms.recordKindForm")}
                      </p>
                      {distribution.roleIds.length > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {t("forms.attachedRoleCount", {
                            count: distribution.roleIds.length,
                          })}
                        </p>
                      ) : null}
                      {dueText ? (
                        <p className="text-xs text-muted-foreground">
                          {t("forms.dueLabel", { time: dueText })}
                        </p>
                      ) : null}
                      {link ? (
                        <p className="text-xs text-muted-foreground">
                          {t("forms.linkedAs", {
                            area: t(link.areaKey),
                            slot: t(link.slotKey),
                          })}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>{getTypeLabel(form, t("forms.general"))}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(form.status)}>
                        {t(
                          form.status === "published"
                            ? "forms.statusPublished"
                            : form.status === "archived"
                              ? "forms.statusArchived"
                              : "forms.statusDraft",
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(form.created_at, locale)}</TableCell>
                    <TableCell>
                      {formatDate(form.updated_at || form.created_at, locale)}
                    </TableCell>
                    <TableCell>{getOwnerName(form, t("forms.unassigned"))}</TableCell>
                    {showActions ? <TableCell>
                      <div className="flex flex-wrap justify-end gap-1">
                        {showFillAction ? (
                          <div className="flex max-w-[11rem] flex-col items-end gap-0.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="min-h-11"
                              data-testid={`form-fill-${form.id}`}
                              disabled={!fillEnabled}
                              title={fillHint}
                              aria-describedby={
                                fillHint ? `form-fill-hint-${form.id}` : undefined
                              }
                              onClick={() => onFill!(form.id)}
                            >
                              {t("forms.fillForm")}
                            </Button>
                            {fillHint ? (
                              <p
                                id={`form-fill-hint-${form.id}`}
                                className="text-right text-[10px] leading-tight text-muted-foreground"
                              >
                                {fillHint}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                        {allowSubmissions && onViewSubmissions ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            data-testid={`form-submissions-${form.id}`}
                            onClick={() => onViewSubmissions(form.id)}
                          >
                            {t("forms.viewSubmissions")}
                          </Button>
                        ) : null}
                        {canEdit && form.status === "draft" && onPublish ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            onClick={() => onPublish(form.id)}
                          >
                            {t("forms.publishForm")}
                          </Button>
                        ) : null}
                        {canEdit && form.status !== "archived" && onArchive ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            onClick={() => onArchive(form.id)}
                          >
                            {t("forms.archiveForm")}
                          </Button>
                        ) : null}
                        {canEdit && form.status === "archived" && onRestore ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            onClick={() => onRestore(form.id)}
                          >
                            {t("forms.restoreForm")}
                          </Button>
                        ) : null}
                        {canEdit ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            data-testid={`form-edit-${form.id}`}
                            onClick={() => onEdit(form.id)}
                          >
                            {t("forms.editForm")}
                          </Button>
                        ) : null}
                        {canEdit && onDelete ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={t("forms.deleteForm")}
                            onClick={() => onDelete(form.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell> : null}
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </Card>
    </section>
  );
}

export default FormsSection;
