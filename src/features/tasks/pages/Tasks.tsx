import { useTranslation } from "react-i18next";
import React, { Suspense, lazy, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTasks, type TaskWithRelations } from "@/hooks/useTasks";
import { useAuth } from "@/hooks/useAuth";
import { asArray } from "@/utils/reactQueryTypes";
import { useIsMobile } from "@/hooks/use-mobile";
import { TaskNotifications } from "@/features/tasks/components/TaskNotifications";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TaskPageSkeleton } from "@/components/loading/TaskSkeletons";
import { useTaskFilters, useTaskSelection } from "@/features/tasks";
import type {
  TaskStatusFilter,
  TaskPriorityFilter,
} from "@/features/tasks/types/filters";
import { filterTasks } from "@/features/tasks/utils/taskFiltering";
import { generateStatusTabs } from "@/features/tasks/utils/statusTabs";
import { generatePriorityOptions } from "@/features/tasks/utils";
import { calculateDueBadge } from "@/features/tasks/utils/dueDateHelpers";
import {
  applyReadinessFilter,
  readinessCounts,
} from "@/features/tasks/utils/readinessFilters";
import { useCan } from "@/hooks/useCan";
import { taskCreateLevel } from "@/features/tasks/utils/taskCreateLevel";
import { taskCreateKeysAreSet } from "@/features/tasks/utils/taskCreateAccess";
import { canSeeTask } from "@/features/tasks/utils/taskAudience";
import { isTaskListedForViewer } from "@/features/tasks/utils/taskSchedule";
import type { TaskKindFilter } from "@/features/tasks/utils/taskKind";
import { useTaskContentTranslations } from "@/features/tasks/hooks/useTaskContentTranslations";
import { TasksAllTasksPanel } from "@/features/tasks/components/TasksAllTasksPanel";
import { useTaskSort } from "@/features/tasks/hooks/useTaskSort";
import { useTaskGroupBy } from "@/features/tasks/hooks/useTaskGroupBy";
import { useReminders } from "@/features/tasks/hooks/useReminders";
import {
  activeReminderTaskIds,
  applyMissingReminderFilter,
  countMissingReminderTasks,
} from "@/features/tasks/utils/taskReminderReadiness";
import type { TaskReadinessFilter } from "@/features/tasks/components/TasksAllTasksPanel";
import { sortTaskList } from "@/features/tasks/utils/taskListSort";
import { TaskCreateMenu } from "@/features/tasks/components/TaskCreateMenu";
import { ListIssueSync } from "@/features/tasks/components/ListIssueSync";
import { ListIssueGather } from "@/features/tasks/components/ListIssueGather";
import { MyShiftTasks } from "@/features/tasks/components/MyShiftTasks";
import { TodayShiftMonitor } from "@/features/tasks/components/TodayShiftMonitor";
import { TasksBoardSwitch } from "@/features/tasks/components/TasksBoardSwitch";
import { useMyShiftBoard } from "@/features/tasks/hooks/useMyShiftBoard";
import { useTaskAssigneeScope } from "@/features/tasks/hooks/useTaskAssigneeScope";
import { useShopTimeZone } from "@/features/tasks/hooks/useShopTimeZone";

const CreateTaskDialog = lazy(() =>
  import("@/features/tasks/components/CreateTaskDialog").then((module) => ({
    default: module.CreateTaskDialog,
  })),
);

const TaskDetailsDialog = lazy(() =>
  import("@/features/tasks/components/TaskDetailsDialog").then((module) => ({
    default: module.TaskDetailsDialog,
  })),
);

const FormFillDialog = lazy(() => import("@/features/forms/components/FormFillDialog"));

type TaskListItem = TaskWithRelations & { id: string };

export default function Tasks() {
  const { t, i18n } = useTranslation();
  const taskLanguage = i18n.resolvedLanguage || i18n.language;
  const isMobile = useIsMobile();
  const { can, getSource, isLoading: permissionsLoading } = useCan();
  const customCreateLevel = taskCreateLevel({
    createOthers: can("tasks.custom.create_others"),
    createSelf: can("tasks.custom.create_self"),
    legacyEdit: can("editTasks"),
    keysSet: taskCreateKeysAreSet("custom", getSource),
  });
  const showCreateMenu = !permissionsLoading && customCreateLevel !== "none";
  const canSeeTeam =
    !permissionsLoading && (can("viewTeamTasks") || can("editTasks"));
  const { user } = useAuth();
  const shopTimeZone = useShopTimeZone();
  const { sort, setSort } = useTaskSort();
  const { groupBy, setGroupBy } = useTaskGroupBy();
  const { reminders } = useReminders();
  const reminderTaskIds = useMemo(
    () => activeReminderTaskIds(reminders),
    [reminders],
  );
  const { tasks: tasksData, loading, error, refetchTasks, updateStatus } = useTasks();
  const tasks = useMemo(
    () => asArray(tasksData) as TaskListItem[],
    [tasksData],
  );
  const translations = useTaskContentTranslations(tasks);
  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) =>
        canSeeTask(task, user?.id ?? null, canSeeTeam),
      ),
    [canSeeTeam, tasks, user?.id],
  );
  const shiftTasks = useMemo(
    () =>
      tasks.filter((task) => isTaskListedForViewer(task, user?.id ?? null)),
    [tasks, user?.id],
  );
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [boardMode, setBoardMode] = useState<"shift" | "all">("shift");
  const [openFormId, setOpenFormId] = useState<string | null>(null);
  const shift = useMyShiftBoard(shiftTasks);
  const assigneeScope = useTaskAssigneeScope();
  const [readinessFilter, setReadinessFilter] =
    useState<TaskReadinessFilter>(null);
  const [kindFilter, setKindFilter] = useState<TaskKindFilter>("all");
  const {
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    searchTerm,
    setSearchTerm,
    filtersActive,
    resetFilters,
  } = useTaskFilters<TaskStatusFilter, TaskPriorityFilter>();
  const {
    selectedTask,
    highlightedTaskId,
    openTask,
    closeTask,
    handleNotificationNavigate,
    getSelectionHandlers,
    isRowChecked,
    toggleRowChecked,
  } = useTaskSelection<TaskListItem>(visibleTasks);

  const totalTasks = visibleTasks.length;

  const statusTabs = useMemo(
    () => generateStatusTabs(visibleTasks, totalTasks),
    [visibleTasks, totalTasks],
  );

  const priorityOptions = useMemo(
    () => generatePriorityOptions(visibleTasks),
    [visibleTasks],
  );

  const statusScopedTasks = useMemo(
    () => filterTasks(visibleTasks, statusFilter, "all", "") as TaskListItem[],
    [visibleTasks, statusFilter],
  );

  const filteredTasks = useMemo(
    () =>
      filterTasks(
        visibleTasks,
        statusFilter,
        priorityFilter,
        searchTerm,
        kindFilter,
      ) as TaskListItem[],
    [visibleTasks, statusFilter, priorityFilter, searchTerm, kindFilter],
  );

  const listedTasks = useMemo(() => {
    let filtered = applyReadinessFilter(
      filteredTasks,
      readinessFilter === "missing_reminder" ? null : readinessFilter,
      shopTimeZone,
    );
    if (readinessFilter === "missing_reminder") {
      filtered = applyMissingReminderFilter(filtered, reminderTaskIds);
    }
    return sortTaskList(filtered, sort, shopTimeZone);
  }, [filteredTasks, readinessFilter, reminderTaskIds, shopTimeZone, sort]);

  const handleTaskCreated = (task: { id: string; title?: string | null }) => {
    setBoardMode("all");
    if (task.title?.trim()) {
      setSearchTerm(task.title.trim());
    }
    void refetchTasks().then(() => {
      shift.refresh();
    });
  };

  const viewReadinessCounts = useMemo(() => {
    const base = readinessCounts(statusScopedTasks, shopTimeZone);
    return {
      ...base,
      missing_reminder: countMissingReminderTasks(
        statusScopedTasks,
        reminderTaskIds,
      ),
    };
  }, [reminderTaskIds, statusScopedTasks, shopTimeZone]);

  const handleResetFilters = () => {
    resetFilters();
    setReadinessFilter(null);
    setKindFilter("all");
  };
  const filtersAreActive =
    filtersActive || readinessFilter !== null || kindFilter !== "all";

  if (loading) {
    return <TaskPageSkeleton isMobile={isMobile} />;
  }

  return (
    <div
      data-testid="tasks-page"
      className={
        isMobile
          ? "max-w-full space-y-4 overflow-x-hidden px-4 pb-6"
          : "w-full space-y-6 px-6 pb-10"
      }
    >
      <div
        className={
          isMobile
            ? "flex flex-col space-y-3"
            : "flex items-center justify-between gap-6"
        }
      >
        <div className="space-y-1">
          <h1
            className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold tracking-tight`}
          >
            {t("tasks.tasks")}
          </h1>
          <p className="text-muted-foreground">{t("tasks.pageSubtitle")}</p>
        </div>
        <div
          className={
            isMobile
              ? "flex items-center justify-between"
              : "flex items-center gap-3"
          }
        >
          <TaskNotifications onTaskNavigate={handleNotificationNavigate} />
        </div>
      </div>

      <TasksBoardSwitch mode={boardMode} onChange={setBoardMode} />
      <ListIssueSync />
      {boardMode === "shift" && can("editTasks") ? <TodayShiftMonitor /> : null}
      {boardMode === "shift" ? (
        <MyShiftTasks
          board={shift.board}
          onOpenList={setOpenFormId}
          onToggleItem={shift.toggleItem}
          onSaveClosingNote={shift.saveClosingNote}
          onFillForm={setOpenFormId}
          onCompleteTask={(taskId) => {
            void updateStatus(taskId, "completed").then(async (result) => {
              if (!result.data || result.error) return;
              await refetchTasks();
              shift.refresh();
            });
          }}
        />
      ) : null}
      {boardMode === "all" ? (
        <ListIssueGather
          tasks={visibleTasks}
          onMarkDone={(taskId) => {
            void updateStatus(taskId, "completed").then(async (result) => {
              if (!result.data || result.error) return;
              await refetchTasks();
            });
          }}
        />
      ) : null}

      {!loading && error && (
        <Alert
          variant="destructive"
          data-testid="tasks-error"
          className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between"
        >
          <AlertTitle>{t("tasks.unableToLoadTasks")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetchTasks()}
            data-testid="tasks-retry-button"
          >
            {t("tasks.retry")}
          </Button>
        </Alert>
      )}

      {showCreateMenu && (isMobile || boardMode === "shift") ? (
        <TaskCreateMenu onCreateCustom={() => setShowCreateDialog(true)} />
      ) : null}

      {boardMode === "all" ? (
        <TasksAllTasksPanel
          isMobile={isMobile}
          shopTimeZone={shopTimeZone}
          visibleCount={visibleTasks.length}
          listedTasks={listedTasks}
          statusScopedTasks={statusScopedTasks}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          statusTabs={statusTabs}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          priorityFilter={priorityFilter}
          onPriorityChange={setPriorityFilter}
          priorityOptions={priorityOptions}
          kindFilter={kindFilter}
          onKindChange={setKindFilter}
          filtersActive={filtersAreActive}
          onResetFilters={handleResetFilters}
          readinessFilter={readinessFilter}
          onReadinessFilterChange={setReadinessFilter}
          readinessCounts={viewReadinessCounts}
          sort={sort}
          onSortChange={setSort}
          groupBy={groupBy}
          onGroupByChange={setGroupBy}
          highlightedTaskId={highlightedTaskId}
          showCreate={showCreateMenu}
          onCreateCustom={() => setShowCreateDialog(true)}
          translations={translations}
          getSelectionHandlers={getSelectionHandlers}
          isRowChecked={isRowChecked}
          onToggleRowChecked={toggleRowChecked}
          getDueBadge={(task) =>
            calculateDueBadge(task, shopTimeZone, t, taskLanguage)
          }
          onFillForm={setOpenFormId}
        />
      ) : null}

      <Suspense fallback={null}>
        {openFormId ? (
          <FormFillDialog
            open
            formId={openFormId}
            onOpenChange={(next) => {
              if (!next) {
                setOpenFormId(null);
                shift.refresh();
              }
            }}
          />
        ) : null}
      </Suspense>

      <Suspense fallback={null}>
        {showCreateDialog && showCreateMenu && (
          <CreateTaskDialog
            open={showCreateDialog}
            createLevel={customCreateLevel === "self" ? "self" : "others"}
            scope={assigneeScope}
            onClose={() => setShowCreateDialog(false)}
            onCreated={handleTaskCreated}
          />
        )}
      </Suspense>

      {selectedTask && (
        <Suspense fallback={null}>
          <TaskDetailsDialog
            task={selectedTask}
            open={!!selectedTask}
            onClose={closeTask}
            onTaskUpdate={(updatedTask) => openTask(updatedTask.id)}
            translation={translations.get(selectedTask.id) ?? null}
            onFillForm={(formId) => {
              closeTask();
              setOpenFormId(formId);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
