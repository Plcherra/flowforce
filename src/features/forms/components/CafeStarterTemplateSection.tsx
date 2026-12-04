import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatClock } from "@/features/forms/utils/formDayWindow";
import {
  cafeCopyKey,
  cafeItemCopyKey,
  type CafeListKey,
} from "@/features/forms/utils/cafeStarter";
import type { CafeStarterSpec } from "@/features/forms/utils/cafeStarterSpecs";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

type WindowSlice = { showAt: string; dueTime: string; completeBy: string };

export function CafeStarterTemplateSection({
  spec,
  window: times,
  collapsibleDefaultOpen,
  onWindowChange,
}: {
  spec: CafeStarterSpec;
  window: WindowSlice;
  collapsibleDefaultOpen: boolean;
  onWindowChange: (
    field: "showAt" | "dueTime" | "completeBy",
    value: string,
  ) => void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();
  const key = spec.key as CafeListKey;
  const summaryTimes = [
    formatClock(times.showAt, i18n.language),
    formatClock(times.dueTime, i18n.language),
    formatClock(times.completeBy, i18n.language),
  ].join(" · ");

  const fieldsBlock = (
    <>
      <p className="text-sm text-muted-foreground">
        {t(cafeCopyKey(key, "Description"))}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {spec.fields.map((field, index) => (
          <li
            key={cafeItemCopyKey(key, index)}
            data-testid={`cafe-item-${key}-${index + 1}`}
          >
            {t(cafeItemCopyKey(key, index))}
            {field.fieldType !== "yes_no" ? (
              <span className="ml-1 text-muted-foreground">
                ({t(`forms.cafe.fieldType_${field.fieldType}`)})
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{t("forms.cafe.shiftTimingOverview")}</p>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label htmlFor={`cafe-show-at-${key}`} className="text-xs">
            {t("forms.showTime")}
          </Label>
          <Input
            id={`cafe-show-at-${key}`}
            type="time"
            className="h-9 px-2 text-sm"
            data-testid={`cafe-show-from-${key}`}
            value={times.showAt}
            onChange={(event) => onWindowChange("showAt", event.target.value)}
          />
          <p className="text-[11px] leading-tight text-muted-foreground">
            {t("forms.cafe.showTimeHint")}
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`cafe-due-time-${key}`} className="text-xs">
            {t("forms.dueTime")}
          </Label>
          <Input
            id={`cafe-due-time-${key}`}
            type="time"
            className="h-9 px-2 text-sm"
            data-testid={`cafe-due-at-${key}`}
            value={times.dueTime}
            onChange={(event) => onWindowChange("dueTime", event.target.value)}
          />
          <p className="text-[11px] leading-tight text-muted-foreground">
            {t("forms.cafe.dueTimeHint")}
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`cafe-complete-${key}`} className="text-xs">
            {t("forms.completeByTime")}
          </Label>
          <Input
            id={`cafe-complete-${key}`}
            type="time"
            className="h-9 px-2 text-sm"
            data-testid={`cafe-complete-by-${key}`}
            value={times.completeBy}
            onChange={(event) => onWindowChange("completeBy", event.target.value)}
          />
          <p className="text-[11px] leading-tight text-muted-foreground">
            {t("forms.cafe.completeByTimeHint")}
          </p>
        </div>
      </div>
    </>
  );

  if (!isMobile) {
    return (
      <section
        className="space-y-2 rounded-md border p-3"
        data-testid={`cafe-list-${key}`}
      >
        <h3 className="text-sm font-semibold">{t(cafeCopyKey(key, "Title"))}</h3>
        {fieldsBlock}
      </section>
    );
  }

  return (
    <Collapsible
      defaultOpen={collapsibleDefaultOpen}
      className="rounded-md border"
      data-testid={`cafe-list-${key}`}
    >
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 px-3 py-2 text-left">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{t(cafeCopyKey(key, "Title"))}</span>
          <span className="block truncate text-xs text-muted-foreground">{summaryTimes}</span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 border-t px-3 pb-3 pt-2">
        {fieldsBlock}
      </CollapsibleContent>
    </Collapsible>
  );
}