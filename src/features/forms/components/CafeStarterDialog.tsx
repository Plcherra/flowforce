import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { appLanguageFromTag } from "@/i18n/resolveLanguage";
import { useAuth } from "@/hooks/useAuth";
import { useCan } from "@/hooks/useCan";
import { useCompanyRoles } from "@/hooks/useCompanyRoles";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client"; // pragma: allowlist secret
import type { Json } from "@/integrations/supabase/types"; // pragma: allowlist secret
import { CafeStarterTemplateSection } from "@/features/forms/components/CafeStarterTemplateSection";
import { deleteFormRow, insertFormRow, replaceFormFields } from "@/features/forms/repositories/formsRepository";
import { useForms } from "@/features/forms/hooks/useForms";
import {
  applyCafeStarter,
  cafeDefaultWindow,
  cafeStarterGate,
  cafeWindowProblem,
  CAFE_STARTER_SPECS,
  cafeCopyKey,
  cafeItemCopyKey,
  findBaristaRole,
  pendingCafeLists,
  type CafeListKey,
} from "@/features/forms/utils/cafeStarter";
import { logger } from "@/utils/logger";

type Windows = Record<CafeListKey, { showAt: string; dueTime: string; completeBy: string }>;

function freshWindows(): Windows {
  return Object.fromEntries(
    CAFE_STARTER_SPECS.map((spec) => [spec.key, cafeDefaultWindow(spec.key)]),
  ) as Windows;
}

export default function CafeStarterDialog({
  open,
  onOpenChange,
  onApplied,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplied: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { can } = useCan();
  const { roles, loading: rolesLoading } = useCompanyRoles();
  const { forms } = useForms();
  const [windows, setWindows] = useState<Windows>(freshWindows);
  const [pending, setPending] = useState(!1);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const companyId = profile?.companyId ?? profile?.company_id ?? null;

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      titleRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);
  const barista = findBaristaRole(roles);
  const gate = cafeStarterGate({
    canCreateForms: can("createForms"),
    canManageRoles: can("systemSettings"),
    baristaExists: Boolean(barista),
  });
  const pendingLists = pendingCafeLists(forms);
  const timeProblem = pendingLists
    .map((key) =>
      cafeWindowProblem(windows[key].showAt, windows[key].dueTime, windows[key].completeBy),
    )
    .find((problem) => problem != null) ?? null;

  const setWindow = (
    key: CafeListKey,
    field: "showAt" | "dueTime" | "completeBy",
    value: string,
  ) => {
    setWindows((current) => ({
      ...current,
      [key]: { ...current[key], [field]: value },
    }));
  };

  const apply = async () => {
    if (!user || !companyId || gate !== "apply" || timeProblem != null) return;
    setPending(!!1);
    try {
      const result = await applyCafeStarter({
        roles,
        forms,
        canManageRoles: can("systemSettings"),
        roleDescription: t("forms.cafe.roleDescription"),
        lists: CAFE_STARTER_SPECS.map((spec) => ({
          key: spec.key,
          title: t(cafeCopyKey(spec.key, "Title")),
          description: t(cafeCopyKey(spec.key, "Description")),
          recordKind: spec.recordKind,
          showAt: windows[spec.key].showAt || null,
          dueTime: windows[spec.key].dueTime || null,
          completeBy: windows[spec.key].completeBy || null,
          itemLabels: spec.fields.map((_, index) => t(cafeItemCopyKey(spec.key, index))),
          fieldTypes: spec.fields.map((field) => field.fieldType),
        })),
        createRole: async (role) => {
          const { data, error } = await supabase // pragma: allowlist secret
            .from("company_roles")
            .insert({
              ...role,
              company_id: companyId,
              created_by: user.id,
              permissions: role.permissions as Json,
            })
            .select("id")
            .single();
          if (error || !data?.id) throw error ?? new Error("role");
          return { id: data.id };
        },
        createList: async (list) => {
          const sourceLocale = appLanguageFromTag(
            i18n.resolvedLanguage || i18n.language,
          );
          const created = await insertFormRow(
            companyId,
            {
              title: list.title,
              description: list.description,
              status: "published",
              created_by: user.id,
              settings: list.settings as Json,
            },
            sourceLocale,
          );
          try {
            await replaceFormFields(companyId, created.id, list.fields, sourceLocale);
          } catch (error) {
            await deleteFormRow(companyId, created.id).catch(() => undefined);
            throw error;
          }
          return { id: created.id };
        },
      });
      if (result.already) {
        toast({
          title: t("forms.cafe.starter"),
          description: t("forms.cafe.alreadyApplied"),
        });
      } else {
        toast({
          title: t("forms.cafe.added"),
          description: t("forms.cafe.addedHelp", { shift: t("tasks.myShift") }),
        });
      }
      onApplied();
      onOpenChange(!1);
    } catch (error) {
      logger.error("Cafe starter failed", { error, tags: ["forms", "cafe"] });
      const due = error instanceof Error && error.message === "due";
      toast({
        title: t("forms.errorTitle"),
        description: due ? t("forms.cafe.dueOrder") : t("forms.cafe.failed"),
        variant: "destructive",
      });
    } finally {
      setPending(!1);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
        data-testid="cafe-starter-dialog"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="shrink-0 space-y-2 px-6 pt-6 text-left">
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
            {t("forms.cafe.starter")}
          </DialogTitle>
          <DialogDescription>
            {t("forms.cafe.help", { shift: t("tasks.myShift") })}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-4">
          <section className="space-y-1" data-testid="cafe-starter-role">
            <h3 className="text-sm font-semibold">{t("forms.cafe.roleName")}</h3>
            <p className="text-sm text-muted-foreground">
              {t("forms.cafe.roleDescription")}
            </p>
            {!rolesLoading && barista ? (
              <p className="text-sm text-muted-foreground">{t("forms.cafe.roleExists")}</p>
            ) : null}
            {!rolesLoading && !barista ? (
              <p className="text-sm text-muted-foreground">
                {t("forms.cafe.roleWillCreate")}
              </p>
            ) : null}
          </section>
          {CAFE_STARTER_SPECS.map((spec) => (
            <CafeStarterTemplateSection
              key={spec.key}
              spec={spec}
              window={windows[spec.key]}
              collapsibleDefaultOpen={!1}
              onWindowChange={(field, value) => setWindow(spec.key, field, value)}
            />
          ))}
          {timeProblem ? (
            <p className="text-sm text-destructive" data-testid="cafe-starter-due">
              {t(timeProblem === "complete" ? "forms.completeByOrder" : "forms.cafe.dueOrder")}
            </p>
          ) : null}
          {gate === "blocked" ? (
            <p className="text-sm text-muted-foreground" data-testid="cafe-starter-blocked">
              {t("forms.cafe.blocked")}
            </p>
          ) : null}
          {pendingLists.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="cafe-starter-already">
              {t("forms.cafe.alreadyApplied")}
            </p>
          ) : null}
        </div>
        <DialogFooter className="shrink-0 flex-col gap-2 border-t bg-background px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-9 w-full sm:w-auto"
            onClick={() => onOpenChange(!1)}
            disabled={pending}
          >
            {t("common.cancel")}
          </Button>
          {gate === "apply" && pendingLists.length > 0 ? (
            <Button
              type="button"
              className="min-h-9 w-full sm:w-auto"
              data-testid="cafe-starter-apply"
              disabled={pending || rolesLoading || timeProblem != null || !companyId}
              onClick={() => void apply()}
            >
              {pending
                ? t("forms.cafe.applying")
                : t("forms.cafe.applyWithCount", { count: pendingLists.length })}
            </Button>
          ) : null}
          {gate === "apply" && pendingLists.length === 0 ? (
            <Button
              type="button"
              className="min-h-9 w-full sm:w-auto"
              data-testid="cafe-starter-done"
              onClick={() => onOpenChange(!1)}
            >
              {t("common.close")}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}