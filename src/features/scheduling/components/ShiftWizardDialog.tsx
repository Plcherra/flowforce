import { useTranslation } from "react-i18next";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useScheduling } from "@/contexts/SchedulingContext";
import { usePositions } from "@/hooks/usePositions";
import { useEmployees } from "@/hooks/useEmployees";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { differenceInMinutes } from "date-fns";
import { templateShiftWindow } from "@/features/scheduling/utils/templateShiftWindow";
import { shiftTimeRangeInvalid } from "@/features/scheduling/utils/shiftTimeValidation";
import { useShiftTemplates } from "@/features/scheduling/hooks/useShiftTemplates";
import { DetailsTab } from "./shift-wizard/DetailsTab";
import { UsersTab } from "./shift-wizard/UsersTab";
import { ShiftLinkedForms } from "./shift-wizard/ShiftLinkedForms";
import { ShiftTasksPanel } from "./shift-wizard/ShiftTasksPanel";
import { NotesTab } from "./shift-wizard/NotesTab";
import type { ShiftTask, ShiftWizardFormData } from "./shift-wizard/types";
import {
  buildShiftConflictWarnings,
  getShiftLaborHours,
} from "@/features/scheduling/utils/scheduleReadiness";
import { queryKeys } from "@/lib/queryKeys";
import { insertTask } from "@/features/tasks/repositories/tasksRepository";
import { shiftTaskRow } from "@/features/tasks/utils/shiftTaskWrite";
import type { Json } from "@/integrations/supabase/public-types";
import { logger } from "@/utils/logger";
import { shiftDraftRole } from "@/features/scheduling/utils/shiftDraftRole";
import { mergeShiftAssignment } from "@/features/scheduling/utils/shiftRoleDepartment";
import { useCompanyRoles } from "@/hooks/useCompanyRoles";

export interface ShiftWizardTemplateSeed {
  title: string;
  startTime: string;
  endTime: string;
  role: string;
  positionId?: string;
  color?: string;
}

interface ShiftWizardDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  selectedDate: Date;
  templateSeed?: ShiftWizardTemplateSeed | null;
  children?: ReactNode;
}

const DEFAULT_BREAK = {
  id: "1",
  start_minutes: 240,
  duration_minutes: 30,
  is_paid: false,
  title: "",
} as const;

const timezoneFallback = "America/New_York";
const parseHourlyRate = (value: string) => {
  if (value.trim().length === 0) return null;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 ? rate : null;
};
const createDefaultFormState = (date: Date): ShiftWizardFormData => ({
  title: "",
  date,
  is_all_day: false,
  start_time: "09:30",
  end_time: "17:00",
  timezone: timezoneFallback,
  location: "",
  job_position_id: "",
  job_position_input: "",
  role_id: "",
  department_id: "",
  required_headcount: 1,
  hourly_rate: "",
  assignedusers: [],
  breaks: [
    {
      ...DEFAULT_BREAK,
      id: Date.now().toString(),
    },
  ],
  notes: "",
  attachments: [],
  tasks: [],
});

export function ShiftWizardDialog({
  open,
  onOpenChange,
  selectedDate,
  templateSeed = null,
  children,
}: ShiftWizardDialogProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("details");
  const [formData, setFormData] = useState<ShiftWizardFormData>(() =>
    createDefaultFormState(selectedDate),
  );
  const [pendingAction, setPendingAction] = useState<"draft" | "publish" | null>(
    null,
  );
  const wasOpenRef = useRef(false);
  const { toast } = useToast();

  const { user } = useAuth();
  const { profile } = useProfile();
  const userMetadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const metadataCompanyId =
    typeof userMetadata["company_id"] === "string"
      ? (userMetadata["company_id"] as string)
      : null;
  const companyId = profile?.companyId ?? metadataCompanyId ?? null;

  const { positions } = usePositions();
  const { roles } = useCompanyRoles();
  const { templates: shiftTemplates } = useShiftTemplates();
  const {
    employees,
    loading: employeesLoading,
    getEmployeesByPosition,
    getEmployeeFullName,
  } = useEmployees();
  const {
    shifts,
    weekRange,
    timeOff,
    unavailability,
    staffAvailability,
    isFallbackData,
    refetchAll,
    mutations: { createSchedule, assign },
  } = useScheduling();
  const queryClient = useQueryClient();

  useEffect(() => {
    const justOpened = Boolean(open) && !wasOpenRef.current;
    wasOpenRef.current = Boolean(open);
    if (!open) return;
    if (justOpened) {
      const next = createDefaultFormState(selectedDate);
      if (templateSeed) {
        next.title = templateSeed.title;
        next.start_time = templateSeed.startTime;
        next.end_time = templateSeed.endTime;
        next.job_position_input = templateSeed.role;
        next.job_position_id = templateSeed.positionId ?? "";
      }
      setFormData(next);
      setActiveTab("details");
      return;
    }
    setFormData((prev) =>
      prev.date.getTime() === selectedDate.getTime()
        ? prev
        : { ...prev, date: selectedDate },
    );
  }, [open, selectedDate, templateSeed]);

  const hours = useMemo(() => {
    if (formData.is_all_day) {
      return { total: 24, net: 24 };
    }

    const window = templateShiftWindow(formData.date, formData.start_time, formData.end_time);
    const totalMinutes = differenceInMinutes(window.endTime, window.startTime);
    const unpaidBreakMinutes = formData.breaks
      .filter((item) => !item.is_paid)
      .reduce((sum, item) => sum + item.duration_minutes, 0);
    const totalHours = totalMinutes / 60;
    const netHours = (totalMinutes - unpaidBreakMinutes) / 60;

    return { total: totalHours, net: netHours };
  }, [
    formData.breaks,
    formData.date,
    formData.end_time,
    formData.is_all_day,
    formData.start_time,
  ]);

  const getShiftWindow = useCallback(() => {
    const date = formData.date;
    const start = formData.is_all_day
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0)
      : templateShiftWindow(date, formData.start_time, formData.end_time).startTime;
    const end = formData.is_all_day
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59)
      : templateShiftWindow(date, formData.start_time, formData.end_time).endTime;
    return { start, end };
  }, [
    formData.date,
    formData.end_time,
    formData.is_all_day,
    formData.start_time,
  ]);

  const draftShiftForWarnings = useMemo(
    () => ({
      id: "draft-shift",
      company_id: companyId,
      title: formData.title || t("schedule.draftShift"),
      role: shiftDraftRole(
        formData.job_position_input,
        t("schedule.unassignedPosition"),
      ),
      start_time: getShiftWindow().start.toISOString(),
      end_time: getShiftWindow().end.toISOString(),
      location: formData.location || null,
      required_headcount: formData.required_headcount,
      break_minutes: formData.breaks.reduce(
        (sum, item) => sum + item.duration_minutes,
        0,
      ),
      hourly_rate: parseHourlyRate(formData.hourly_rate),
      color: "#3b82f6",
      timezone: formData.timezone,
      notes: formData.notes,
      created_at: new Date().toISOString(),
      created_by: user?.id ?? null,
      updated_at: null,
      is_all_day: formData.is_all_day,
      is_published: false,
      is_template: false,
      position_id: formData.job_position_id || null,
      template_id: null,
      status: "scheduled",
      requirements: [],
      user_id: null,
      assignments: formData.assignedusers.map((userId) => ({
        id: `draft-assignment-${userId}`,
        schedule_id: "draft-shift",
        user_id: userId,
        status: "assigned",
        assigned_at: null,
        assigned_by: user?.id ?? null,
        confirmed_at: null,
      })),
    }),
    [companyId, formData, getShiftWindow, t, user?.id],
  );

  const draftWarnings = useMemo(
    () =>
      buildShiftConflictWarnings({
        shift: draftShiftForWarnings,
        shifts,
        timeOff,
        unavailability,
        staffAvailability,
        assignedUserIds: formData.assignedusers,
      }),
    [
      draftShiftForWarnings,
      formData.assignedusers,
      shifts,
      timeOff,
      unavailability,
      staffAvailability,
    ],
  );

  const draftLaborCost = useMemo(() => {
    const rate = Number(formData.hourly_rate || 0);
    if (!Number.isFinite(rate) || rate <= 0) return 0;
    return getShiftLaborHours(draftShiftForWarnings) * rate;
  }, [draftShiftForWarnings, formData.hourly_rate]);

  const unavailabilityEntries = useMemo(
    () =>
      (unavailability ?? []).map((entry) => ({
        user_id: entry.user_id ?? null,
        start_time: entry.start_time,
        end_time: entry.end_time,
      })),
    [unavailability],
  );

  const isUserAvailableForWindow = (userId: string) => {
    const { start, end } = getShiftWindow();
    const items = unavailabilityEntries.filter(
      (entry) => entry.user_id === userId,
    );
    return !items.some((entry) => {
      const uaStart = new Date(entry.start_time);
      const uaEnd = new Date(entry.end_time);
      return uaStart < end && uaEnd > start;
    });
  };

  const resetForm = () => {
    setFormData(createDefaultFormState(selectedDate));
    setActiveTab("details");
  };

  const persistShiftTasks = async (shiftId: string, shiftEnd: Date) => {
    if (!companyId || !user?.id || formData.tasks.length === 0) return [];

    const errors: string[] = [];
    for (const task of formData.tasks) {
      const title = task.title.trim();
      if (!title) continue;
      try {
        const row = shiftTaskRow({
          title,
          description: task.description,
          priority: task.priority,
          estimatedMinutes: task.estimated_minutes,
          formId: task.formId ?? null,
          assigneeIds: task.assigneeIds?.length
            ? task.assigneeIds
            : formData.assignedusers,
          startsAt: task.startsAt ?? null,
          endsAt: task.endsAt ?? null,
          companyId,
          createdBy: user.id,
          scheduleId: shiftId,
          shiftTitle: formData.title || t("schedule.untitledShift"),
          fallbackDue: shiftEnd.toISOString(),
        });
        await insertTask({ ...row, links: row.links as Json });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : t("literals.failedToSaveShiftTask");
        logger.error("Failed to save shift task", {
          error: err,
          tags: ["error"],
        });
        errors.push(message);
      }
    }
    return errors;
  };

  const handleAssignUsers = async (
    shiftId: string,
  ): Promise<{ failed: boolean; assignedCount: number }> => {
    if (!assign) return { failed: false, assignedCount: 0 };
    const assignments = formData.assignedusers ?? [];
    if (assignments.length === 0) return { failed: false, assignedCount: 0 };

    let assignedCount = 0;
    let failed = false;
    for (const userId of assignments) {
      try {
        const success = await assign(shiftId, userId, "assigned", {
          silent: true,
          refresh: false,
        });
        if (!success) {
          failed = true;
        } else {
          assignedCount += 1;
        }
      } catch (err) {
        failed = true;
        const errorMessage =
          err instanceof Error ? err.message : t("literals.failedToAssignUserToShift");
        logger.error("Failed to assign user to shift", {
          error: err,
          tags: ["error"],
        });
        toast({
          title: t("schedule.assignmentError"),
          description: errorMessage,
          variant: "destructive",
        });
      }
    }

    if (failed) {
      logger.warn("Some user assignments failed", {
        context: { shiftId, assignedCount, requested: assignments.length },
        tags: ["warning"],
      });
    }
    return { failed, assignedCount };
  };

  const handleSave = async (publish: boolean) => {
    if (!createSchedule) return;

    const title = formData.title.trim();
    if (!title) {
      toast({
        title: t("schedule.shiftCreationFailed"),
        description: t("schedule.shiftTitleRequired"),
        variant: "destructive",
      });
      return;
    }

    if (!formData.is_all_day && shiftTimeRangeInvalid(formData.start_time, formData.end_time)) {
      toast({
        title: t("schedule.shiftCreationFailed"),
        description: t("schedule.shiftEndBeforeStart"),
        variant: "destructive",
      });
      return;
    }

    setPendingAction(publish ? "publish" : "draft");
    try {
      const { start, end } = getShiftWindow();

      const payload = {
        title: formData.title,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        location: formData.location,
        store_id: formData.storeId || null,
        is_all_day: formData.is_all_day,
        timezone: formData.timezone,
        required_headcount: formData.required_headcount,
        notes: formData.notes,
        break_minutes: formData.breaks.reduce(
          (sum, item) => sum + item.duration_minutes,
          0,
        ),
        hourly_rate: parseHourlyRate(formData.hourly_rate),
        color: templateSeed?.color || "#3b82f6",
        is_published: publish,
        is_template: false,
        template_id: null,
        position_id: formData.job_position_id || null,
        role: roles.find((role) => role.id === formData.role_id)?.name ?? null,
        status: "scheduled",
        user_id: null,
        requirements: mergeShiftAssignment(null, {
          roleId: formData.role_id || null,
          roleName: roles.find((role) => role.id === formData.role_id)?.name ?? null,
          departmentId: formData.department_id || null,
        }),
      } satisfies Parameters<typeof createSchedule>[0];

      const created = await createSchedule(payload, { silent: true });
      if (!created) return;

      const assignmentResult = await handleAssignUsers(created.id);
      const taskErrors = await persistShiftTasks(created.id, end);

      if (companyId && weekRange?.start && weekRange?.end) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: queryKeys.shifts(
              companyId,
              weekRange.start,
              weekRange.end,
            ),
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.assignments(
              companyId,
              weekRange.start,
              weekRange.end,
            ),
          }),
        ]);
      }

      await refetchAll();

      if (assignmentResult.failed) {
        toast({
          title: t("schedule.shiftSavedAssignmentsIncomplete"),
          description: t("schedule.shiftSavedAssignmentsIncompleteHelp"),
          variant: "destructive",
        });
        setActiveTab("users");
        return;
      }

      onOpenChange?.(false);
      resetForm();

      const shiftTitle = title || t("schedule.shiftSingular");
      const savedKey = publish
        ? formData.tasks.length > 0
          ? "schedule.shiftCreatedTasksPublished"
          : "schedule.shiftCreatedPublished"
        : formData.tasks.length > 0
          ? "schedule.shiftCreatedTasksDraft"
          : "schedule.shiftCreatedDraft";
      toast({
        title:
          taskErrors.length > 0
            ? t("schedule.shiftCreatedTasksFailed")
            : t("schedule.shiftCreated"),
        description:
          taskErrors.length > 0 ? taskErrors[0] : t(savedKey, { title: shiftTitle }),
        variant: taskErrors.length > 0 ? "destructive" : "default",
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : t("schedule.failedToCreateShift");
      logger.error("Failed to create shift", { error: err, tags: ["error"] });
      toast({
        title: t("schedule.shiftCreationFailed"),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setPendingAction(null);
    }
  };

  const onAddTask = (task: ShiftTask) => {
    setFormData((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
  };

  const onRemoveTask = (taskId: string) => {
    setFormData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== taskId),
    }));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          onOpenChange?.(value);
          resetForm();
        } else {
          onOpenChange?.(value);
        }
      }}
    >
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] max-w-3xl overflow-hidden p-0 sm:rounded-lg">
        <form
          className="flex h-full max-h-[90dvh] flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave(true);
          }}
        >
          <DialogHeader className="px-6 pt-6 pb-4">
            <DialogTitle className="flex items-center gap-2">
              {t("schedule.createNewShift")}
              {isFallbackData && (
                <Badge
                  variant="secondary"
                  className="text-[10px] uppercase tracking-wide"
                >
                  {t("schedule.readOnlyShort")}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              {t("schedule.setUpANewShiftWithDetailedScheduling")}
            </DialogDescription>
            {isFallbackData && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t("schedule.readOnlyChangesOff")}
              </p>
            )}
            {draftWarnings.length > 0 && (
              <Alert variant="destructive" className="mt-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{t("schedule.conflictWarning")}</AlertTitle>
                <AlertDescription>
                  {draftWarnings[0]?.message}
                  {draftWarnings.length > 1
                    ? " " + t("literals.text26", { value0: t(
                        draftWarnings.length === 2
                          ? "schedule.moreConflict"
                          : "schedule.moreConflicts",
                        { count: draftWarnings.length - 1 },
                      ) })
                    : ""}
                </AlertDescription>
              </Alert>
            )}
          </DialogHeader>

          <Separator />

          <div className="flex-1 min-h-0 px-6 py-4">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex h-full flex-col"
            >
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="details">{t("schedule.details")}</TabsTrigger>
                <TabsTrigger value="users">{t("schedule.users")}</TabsTrigger>
                <TabsTrigger value="tasks">{t("schedule.tasks")}</TabsTrigger>
                <TabsTrigger value="notes">{t("schedule.notes")}</TabsTrigger>
              </TabsList>

              <div className="mt-4 flex-1 min-h-0">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-4 pb-6">
                    <TabsContent value="details" className="mt-0 space-y-4">
                      <DetailsTab
                        formData={formData}
                        setFormData={setFormData}
                        positions={positions}
                        hours={hours}
                        laborCost={draftLaborCost}
                        shiftTemplates={shiftTemplates}
                      />
                    </TabsContent>

                    <TabsContent value="users" className="mt-0 space-y-4">
                      <UsersTab
                        employees={employees}
                        employeesLoading={employeesLoading}
                        getEmployeesByPosition={getEmployeesByPosition}
                        getEmployeeFullName={getEmployeeFullName}
                        formData={formData}
                        setFormData={setFormData}
                        isUserAvailableForWindow={isUserAvailableForWindow}
                      />

                      {formData.job_position_id && (
                        <Card>
                          <CardContent className="pt-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <Users className="h-4 w-4" />
                                <span className="text-sm text-muted-foreground">
                                  {t("schedule.qualifiedFor", {
                                    count: getEmployeesByPosition(
                                      formData.job_position_id,
                                    ).length,
                                    position:
                                      positions.find(
                                        (position) =>
                                          position.id === formData.job_position_id,
                                      )?.name ?? "",
                                  })}
                                </span>
                              </div>
                              <Badge variant="secondary">
                                {
                                  positions.find(
                                    (position) =>
                                      position.id === formData.job_position_id,
                                  )?.name
                                }
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </TabsContent>

                    <TabsContent value="tasks" className="mt-0 space-y-4">
                      <ShiftLinkedForms
                        role={
                          positions.find(
                            (position) => position.id === formData.job_position_id,
                          )?.name ?? formData.job_position_input
                        }
                        title={formData.title}
                      />
                      <ShiftTasksPanel
                        shiftTitle={formData.title}
                        drafts={formData.tasks}
                        onDraftsChange={(tasks) =>
                          setFormData((current) => ({ ...current, tasks }))
                        }
                      />
                    </TabsContent>

                    <TabsContent value="notes" className="mt-0 space-y-4">
                      <NotesTab
                        notes={formData.notes}
                        onNotesChange={(notes) =>
                          setFormData((prev) => ({ ...prev, notes }))
                        }
                      />
                    </TabsContent>
                  </div>
                </ScrollArea>
              </div>
            </Tabs>
          </div>

          <div className="border-t bg-background px-6 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  onOpenChange?.(false);
                  resetForm();
                }}
              >
                {t("schedule.cancel")}
              </Button>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                {isFallbackData && (
                  <span className="text-xs text-muted-foreground sm:mr-2">
                    {t("schedule.previewModeActionsDisabled")}
                  </span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(pendingAction) || isFallbackData || !formData.title.trim()}
                  onClick={() => handleSave(false)}
                >
                  {pendingAction === "draft"
                    ? t("schedule.saving")
                    : t("schedule.saveDraft")}
                </Button>
                <Button
                  type="submit"
                  disabled={Boolean(pendingAction) || isFallbackData || !formData.title.trim()}
                >
                  {pendingAction === "publish"
                    ? t("schedule.publishing")
                    : t("schedule.publishShift")}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
