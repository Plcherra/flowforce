import { Suspense, lazy, useMemo } from "react";
import type { TaskWithRelations } from "@/hooks/useTasks";
import type {
  TaskPriorityFilter,
  TaskStatusFilter,
} from "@/features/tasks/types/filters";
import type { StatusTabItem } from "@/features/tasks/utils/statusTabLayout";
import type { ReadinessFilter } from "@/features/tasks/utils/readinessFilters";
import type { TaskKindFilter } from "@/features/tasks/utils/taskKind";
import type { TaskSortKey } from "@/features/tasks/utils/taskListSort";
import type { TaskGroupByKey } from "@/features/tasks/utils/taskListGroup";
import type { DueBadge } from "../types/filters";
import type { TaskContentTranslation } from "../taskContentFields";
import type { SelectionHandlers } from "../hooks/useTaskSelection";
import { TaskCompactToolbar } from "./TaskCompactToolbar";
import { TaskSummaryCountsRow } from "./TaskSummaryCountsRow";
import { TaskGroupedList } from "./TaskGroupedList";
import { TaskEmptyState } from "./TaskEmptyState";
import { groupTasksForList } from "@/features/tasks/utils/taskListGroup";
import { useTranslation } from "react-i18next";
import {
  ActivityFeedSkeleton,
  ReminderListSkeleton,
} from "@/components/loading/TaskSkeletons";

const RemindersPanel = lazy(() =>
  import("@/features/tasks/components/reminders/RemindersPanel").then(
    (module) => ({
      default: module.RemindersPanel,
    }),
  ),
);

const TaskActivityFeed = lazy(() =>
  import("@/features/tasks/components/TaskActivityFeed").then((module) => ({
    default: module.TaskActivityFeed,
  })),
);

type TaskListItem = TaskWithRelations & { id: string };

export type TaskReadinessFilter = ReadinessFilter | "missing_reminder" | null;

interface TasksAllTasksPanelProps {
  isMobile: boolean;
  shopTimeZone: string;
  visibleCount: number;
  listedTasks: TaskListItem[];
  statusScopedTasks: TaskListItem[];
  statusFilter: TaskStatusFilter;
  onStatusChange: (value: TaskStatusFilter) => void;
  statusTabs: StatusTabItem[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  priorityFilter: TaskPriorityFilter;
  onPriorityChange: (value: TaskPriorityFilter) => void;
  priorityOptions: Array<{ value: TaskPriorityFilter; label: string }>;
  kindFilter: TaskKindFilter;
  onKindChange: (value: TaskKindFilter) => void;
  filtersActive: boolean;
  onResetFilters: () => void;
  readinessFilter: TaskReadinessFilter;
  onReadinessFilterChange: (value: TaskReadinessFilter) => void;
  readinessCounts: Record<ReadinessFilter | "missing_reminder", number>;
  sort: TaskSortKey;
  onSortChange: (value: TaskSortKey) => void;
  groupBy: TaskGroupByKey;
  onGroupByChange: (value: TaskGroupByKey) => void;
  highlightedTaskId: string | null;
  translations: Map<string, TaskContentTranslation | null>;
  getSelectionHandlers: (taskId: string) => SelectionHandlers;
  getDueBadge: (task: TaskListItem) => DueBadge | null;
  onFillForm: (formId: string) => void;
  onComplete: (taskId: string) => void;
  showCreate?: boolean;
  onCreateCustom?: () => void;
}

export function TasksAllTasksPanel({
  isMobile,
  shopTimeZone,
  visibleCount,
  listedTasks,
  statusTabs,
  statusFilter,
  onStatusChange,
  searchTerm,
  onSearchChange,
  priorityFilter,
  onPriorityChange,
  priorityOptions,
  kindFilter,
  onKindChange,
  filtersActive,
  onResetFilters,
  readinessFilter,
  onReadinessFilterChange,
  readinessCounts,
  sort,
  onSortChange,
  groupBy,
  onGroupByChange,
  highlightedTaskId,
  translations,
  getSelectionHandlers,
  getDueBadge,
  onFillForm,
  onComplete,
  showCreate,
  onCreateCustom,
}: TasksAllTasksPanelProps) {
  const { t } = useTranslation();
  const groups = useMemo(
    () => groupTasksForList(listedTasks, isMobile ? "none" : groupBy, t),
    [groupBy, isMobile, listedTasks, t],
  );

  return (
    <div className="space-y-3">
      <div
        className={
          isMobile
            ? "sticky top-0 z-20 -mx-4 space-y-2 border-b border-border bg-background/95 px-4 pb-3 pt-1 backdrop-blur supports-[backdrop-filter]:bg-background/80"
            : "space-y-2"
        }
        data-testid="tasks-all-sticky"
      >
        <TaskCompactToolbar
          isMobile={isMobile}
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          priorityFilter={priorityFilter}
          onPriorityChange={onPriorityChange}
          priorityOptions={priorityOptions}
          kindFilter={kindFilter}
          onKindChange={onKindChange}
          filtersActive={filtersActive}
          onResetFilters={onResetFilters}
          sort={sort}
          onSortChange={onSortChange}
          groupBy={groupBy}
          onGroupByChange={onGroupByChange}
          showCreate={showCreate}
          onCreateCustom={onCreateCustom}
        />
        <TaskSummaryCountsRow
          statusTabs={statusTabs}
          statusFilter={statusFilter}
          onStatusChange={(value) =>
            onStatusChange(value as TaskStatusFilter)
          }
          readinessCounts={readinessCounts}
          readinessFilter={readinessFilter}
          onReadinessFilterChange={onReadinessFilterChange}
        />
      </div>

      {visibleCount === 0 || listedTasks.length === 0 ? (
        <TaskEmptyState
          hasTasks={visibleCount > 0}
          onResetFilters={onResetFilters}
        />
      ) : (
        <div
          data-testid="tasks-list"
          data-mobile-layout={isMobile ? "compact" : "table"}
        >
          <TaskGroupedList
            isMobile={isMobile}
            groups={groups}
            shopTimeZone={shopTimeZone}
            highlightedTaskId={highlightedTaskId}
            translations={translations}
            getSelectionHandlers={getSelectionHandlers}
            getDueBadge={getDueBadge}
            onComplete={onComplete}
            onFillForm={onFillForm}
          />
        </div>
      )}

      <div
        className={
          isMobile ? "space-y-4" : "grid grid-cols-1 gap-4 lg:grid-cols-2"
        }
        data-testid="tasks-below-list"
      >
        <Suspense fallback={<ReminderListSkeleton />}>
          <RemindersPanel />
        </Suspense>
        <Suspense fallback={<ActivityFeedSkeleton />}>
          <TaskActivityFeed />
        </Suspense>
      </div>
    </div>
  );
}