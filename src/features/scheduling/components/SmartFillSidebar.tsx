import { useTranslation } from "react-i18next";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useScheduling } from "@/contexts/SchedulingContext";
import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/hooks/useProfile";
import { useCopilotScheduler } from "@/features/scheduling/hooks/useCopilotScheduler";
import { listCoverageTemplates } from "@/features/scheduling/repositories/copilotRepository";
import type { ScheduleSummary } from "@/features/scheduling/hooks/copilotSchedulerTypes";
import { buildScheduleReadinessSummary } from "@/features/scheduling/utils/scheduleReadiness";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";

interface SmartFillSidebarProps {
  locationFilter?: string;
  expandTrigger?: number;
  open: boolean;
  useDrawer: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SmartFillSidebar({
  locationFilter,
  expandTrigger = 0,
  open,
  useDrawer,
  onOpenChange,
}: SmartFillSidebarProps) {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const companyId = profile?.companyId ?? null;
  const { shifts, timeOff, unavailability, staffAvailability, weekRange, refetchAll } =
    useScheduling();
  const coverageTemplateCountQuery = useQuery({
    queryKey: ["coverage-template-count", companyId, locationFilter ?? ""],
    enabled: Boolean(companyId),
    queryFn: async () => {
      const rows = await listCoverageTemplates(companyId!, locationFilter);
      return rows.length;
    },
    staleTime: 60_000,
  });
  const coverageTemplateCount = coverageTemplateCountQuery.data ?? 0;
  const [expanded, setExpanded] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const readiness = useMemo(
    () =>
      buildScheduleReadinessSummary({
        shifts: shifts ?? [],
        timeOff: timeOff ?? [],
        unavailability: unavailability ?? [],
        staffAvailability: staffAvailability ?? [],
      }),
    [shifts, timeOff, unavailability, staffAvailability],
  );

  const existingShifts = useMemo(
    () =>
      (shifts ?? []).flatMap((shift) =>
        (shift.assignments ?? [])
          .filter((assignment) => Boolean(assignment.user_id))
          .map((assignment) => ({
            employee_id: assignment.user_id,
            start_time: shift.start_time,
            end_time: shift.end_time,
            location: shift.location,
          })),
      ),
    [shifts],
  );

  const scheduler = useCopilotScheduler({
    weekStart: weekRange.start,
    weekEnd: weekRange.end,
    location: locationFilter,
    existingShifts,
    staffAvailability: staffAvailability ?? [],
    timeOff: timeOff ?? [],
    unavailability: unavailability ?? [],
    autoGenerate: false,
    onPublished: refetchAll,
  });

  const coverageCount = scheduler.coverageGaps.length;
  const draftCount = scheduler.draftShifts.length;
  const needsAttention =
    readiness.unassignedCount +
    readiness.understaffedCount +
    coverageCount;
  const showProminent = needsAttention > 0 || hasGenerated;
  const isExpanded = expanded || (hasGenerated && coverageCount > 0);

  const handleSuggestFills = useCallback(async () => {
    setExpanded(true);
    setHasGenerated(true);
    onOpenChange(true);
    if (!useDrawer) {
      sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    await scheduler.regenerate();
  }, [onOpenChange, scheduler, useDrawer]);

  useEffect(() => {
    if (expandTrigger > 0) {
      void handleSuggestFills();
    }
  }, [expandTrigger, handleSuggestFills]);

  const sidebarBody = (
    <>
      <CardHeader className="flex flex-col gap-2 border-b border-border/60 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              {t("schedule.smartFill")}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {t("schedule.draftShiftsFromCoverageTemplatesStaffAvailabilityAnd")}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {hasGenerated && scheduler.lastGeneratedAt ? (
              <Badge
                variant="outline"
                className="text-[10px] uppercase tracking-wide"
              >
                {format(new Date(scheduler.lastGeneratedAt), "MMM d, HH:mm")}
              </Badge>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              aria-label={t("schedule.hideSmartFill")}
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isExpanded ? (
          <CompactStatus
            needsAttention={needsAttention}
            shiftCount={readiness.shiftCount}
            coverageTemplateCount={coverageTemplateCount}
            unassignedCount={readiness.unassignedCount}
            understaffedCount={readiness.understaffedCount}
            loading={scheduler.loading}
            onSuggestFills={handleSuggestFills}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2 text-center">
            <MetricPill label={t("schedule.suggestedShifts")} value={draftCount} />
            <MetricPill
              label={t("schedule.coverageGaps")}
              value={coverageCount}
              tone={coverageCount > 0 ? "warning" : "success"}
            />
          </div>
        )}
      </CardHeader>

      {isExpanded ? (
        <>
          <CardContent className="space-y-4 p-0">
            {scheduler.error ? (
              <Alert variant="destructive" className="m-4">
                <AlertTitle>{t("schedule.couldNotBuildSuggestions")}</AlertTitle>
                <AlertDescription>{scheduler.error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="px-4 pt-4">
              {scheduler.loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-2/3" />
                </div>
              ) : (
                <SummaryList summary={scheduler.summary} />
              )}
            </div>

            <Separator />

            <ScrollArea className="max-h-72 px-4 pb-4">
              <SectionHeader
                icon={<Sparkles className="h-4 w-4 text-primary" />}
                title={t("schedule.suggestedDraftShifts")}
              />
              {scheduler.draftShifts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {hasGenerated
                    ? t("literals.noAdditionalShiftsNeededForThisWeek")
                    : t("literals.runSmartFillToDraftShiftsFromTemplates")}
                </p>
              ) : (
                <ul className="space-y-2">
                  {scheduler.draftShifts.slice(0, 12).map((shift) => (
                    <li
                      key={shift.dedupeKey}
                      className="rounded-lg border border-border/60 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{shift.role}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {shift.hours.toFixed(1)}h
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {shift.scheduleDate} · {shift.location}
                      </p>
                      <p className="mt-1 text-xs">
                        {shift.employeeName ?? t("literals.openShift")} {t("literals.fromTemplate")}
                      </p>
                    </li>
                  ))}
                  {scheduler.draftShifts.length > 12 ? (
                    <p className="text-xs text-muted-foreground">
                      +{scheduler.draftShifts.length - 12} {t("literals.moreSuggestedShifts")}
                    </p>
                  ) : null}
                </ul>
              )}

              {coverageCount > 0 ? (
                <>
                  <Separator className="my-4" />
                  <SectionHeader
                    icon={<AlertTriangle className="h-4 w-4 text-warning" />}
                    title={t("schedule.remainingGaps")}
                  />
                  <ul className="space-y-2">
                    {scheduler.coverageGaps.map((gap) => (
                      <li
                        key={`${gap.templateId}:${gap.scheduleDate}`}
                        className="rounded-lg border border-warning/70 bg-warning/40 p-3"
                      >
                        <p className="text-sm font-medium">{gap.role}</p>
                        <p className="text-xs text-muted-foreground">
                          {gap.location} · {gap.scheduleDate} {t("literals.missing")}{" "}
                          {gap.missingCount}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </ScrollArea>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t border-border/60 p-4">
            <div className="flex w-full flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={handleSuggestFills}
                disabled={scheduler.loading}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                {t("schedule.refreshSuggestions")}
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={scheduler.publishDraftSchedule}
                disabled={scheduler.loading || scheduler.draftShifts.length === 0}
              >
                <UploadCloud className="mr-2 h-4 w-4" />
                {t("schedule.addDraftsToBoard")}
              </Button>
            </div>
            <p className="w-full text-center text-[11px] leading-snug text-muted-foreground">
              {t("schedule.addsDraftShiftsToTheWeekBoardPublish")}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => setExpanded(false)}
            >
              <ChevronUp className="mr-2 h-4 w-4" />
              {t("schedule.collapse")}
            </Button>
          </CardFooter>
        </>
      ) : (
        <CardFooter className="border-t border-border/60 p-4">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground"
            onClick={() => setExpanded(true)}
          >
            <ChevronDown className="mr-2 h-4 w-4" />
            {t("schedule.showSuggestions")}
          </Button>
        </CardFooter>
      )}
    </>
  );

  if (useDrawer) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[min(100%,20rem)] overflow-y-auto p-0">
          <SheetHeader className="border-b px-4 py-3 text-left">
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              {t("schedule.smartFill")}
            </SheetTitle>
          </SheetHeader>
          <Card className="border-0 shadow-none">{sidebarBody}</Card>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Card
      ref={sidebarRef}
      className={cn(
        "flex h-full max-h-full flex-col overflow-hidden",
        !open && "hidden",
        showProminent && needsAttention > 0
          ? "border-warning/40 shadow-sm"
          : undefined,
      )}
    >
      {sidebarBody}
    </Card>
  );
}

function CompactStatus({
  needsAttention,
  shiftCount,
  coverageTemplateCount,
  unassignedCount,
  understaffedCount,
  loading,
  onSuggestFills,
}: {
  needsAttention: number;
  shiftCount: number;
  coverageTemplateCount: number;
  unassignedCount: number;
  understaffedCount: number;
  loading: boolean;
  onSuggestFills: () => void;
}) {
  const { t } = useTranslation();
  const statusMessage =
    shiftCount === 0 && coverageTemplateCount === 0
      ? t("schedule.smartFillNoCoverageTargets")
      : shiftCount === 0
        ? t("schedule.smartFillNoShiftsThisWeek")
        : needsAttention > 0
          ? t("schedule.shiftsNeedCoverage", { count: needsAttention })
          : t("schedule.weekLooksCovered");

  return (
    <div className="space-y-2 rounded-lg border border-dashed border-border/70 p-2.5">
      <p
        className={cn(
          "text-sm",
          needsAttention > 0 && shiftCount > 0
            ? "font-medium text-warning-foreground"
            : "text-muted-foreground",
        )}
      >
        {statusMessage}
      </p>
      {shiftCount > 0 && (unassignedCount > 0 || understaffedCount > 0) && (
        <p className="text-xs text-muted-foreground">
          {unassignedCount > 0 ? t("literals.unassigned2", { unassignedCount: unassignedCount }) : null}
          {unassignedCount > 0 && understaffedCount > 0 ? " · " : null}
          {understaffedCount > 0 ? t("literals.understaffed", { understaffedCount: understaffedCount }) : null}
        </p>
      )}
      <Button
        size="sm"
        className="w-full"
        onClick={onSuggestFills}
        disabled={loading}
      >
        <Sparkles className="mr-2 h-4 w-4" />
        {loading ? t("literals.buildingSuggestions") : t("literals.suggestFills")}
      </Button>
    </div>
  );
}

function MetricPill({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "warning" | "success";
}) {
  const toneClass =
    tone === "warning"
      ? "text-warning"
      : tone === "success"
        ? "text-success"
        : "text-foreground";

  return (
    <div className="rounded-lg border border-border/70 px-2 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={`text-lg font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="mb-2 flex items-center gap-2">
      {icon}
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
    </div>
  );
}

function SummaryList({ summary }: { summary: ScheduleSummary }) {
  const { t } = useTranslation();
  const employeeEntries = Object.entries(summary.hoursByEmployee)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{t("schedule.suggestedHours")}</span>
        <span className="font-medium">{summary.totalHours.toFixed(1)} {t("literals.hrs")}</span>
      </div>
      {employeeEntries.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {t("schedule.staffLoadInclCurrentWeek")}
          </p>
          <ul className="space-y-1">
            {employeeEntries.map(([employeeId, hours]) => (
              <li
                key={employeeId}
                className="flex items-center justify-between text-xs text-muted-foreground"
              >
                <span>{t("literals.employee")} {employeeId.slice(0, 6)}</span>
                <span className="text-foreground">{hours.toFixed(1)} {t("literals.hrs")}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default SmartFillSidebar;
