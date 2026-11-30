import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TaskPriorityFilter } from "@/features/tasks/types/filters";
import type { TaskKindFilter } from "@/features/tasks/utils/taskKind";
import type { TaskSortKey } from "@/features/tasks/utils/taskListSort";
import type { TaskGroupByKey } from "@/features/tasks/utils/taskListGroup";
import {
  translatedKindLabel,
  translatedPriorityLabel,
} from "@/features/tasks/utils/taskCopy";
import { TaskSortControl } from "./TaskSortControl";
import { TaskCreateMenuInline } from "./TaskCreateMenuInline";
import { TaskMobileFiltersSheet } from "./TaskMobileFiltersSheet";

interface TaskCompactToolbarProps {
  isMobile: boolean;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  priorityFilter: TaskPriorityFilter;
  onPriorityChange: (value: TaskPriorityFilter) => void;
  priorityOptions: Array<{ value: TaskPriorityFilter; label: string }>;
  kindFilter: TaskKindFilter;
  onKindChange: (value: TaskKindFilter) => void;
  filtersActive: boolean;
  onResetFilters: () => void;
  sort: TaskSortKey;
  onSortChange: (value: TaskSortKey) => void;
  groupBy: TaskGroupByKey;
  onGroupByChange: (value: TaskGroupByKey) => void;
  showCreate?: boolean;
  onCreateCustom?: () => void;
}

const GROUP_OPTIONS: TaskGroupByKey[] = ["status", "type", "assignee", "none"];

function countMobileFilters(
  priorityFilter: TaskPriorityFilter,
  kindFilter: TaskKindFilter,
  sort: TaskSortKey,
): number {
  let count = 0;
  if (priorityFilter !== "all") count += 1;
  if (kindFilter !== "all") count += 1;
  if (sort !== "due") count += 1;
  return count;
}

export function TaskCompactToolbar({
  isMobile,
  searchTerm,
  onSearchChange,
  priorityFilter,
  onPriorityChange,
  priorityOptions,
  kindFilter,
  onKindChange,
  filtersActive,
  onResetFilters,
  sort,
  onSortChange,
  groupBy,
  onGroupByChange,
  showCreate,
  onCreateCustom,
}: TaskCompactToolbarProps) {
  const { t } = useTranslation();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = countMobileFilters(priorityFilter, kindFilter, sort);

  if (isMobile) {
    return (
      <section
        aria-label={t("tasks.view")}
        data-testid="tasks-view-section"
        className="w-full"
      >
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Label htmlFor="tasks-search" className="sr-only">
              {t("tasks.searchTasks")}
            </Label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="tasks-search"
              data-testid="tasks-search-input"
              placeholder={t("tasks.searchTasks")}
              value={searchTerm}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-9 pl-9"
            />
          </div>
          <TaskMobileFiltersSheet
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            activeFilterCount={activeFilterCount}
            onOpenFilters={() => setFiltersOpen(true)}
            priorityFilter={priorityFilter}
            onPriorityChange={onPriorityChange}
            priorityOptions={priorityOptions}
            kindFilter={kindFilter}
            onKindChange={onKindChange}
            sort={sort}
            onSortChange={onSortChange}
            filtersActive={filtersActive}
            onResetFilters={onResetFilters}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={t("tasks.view")}
      data-testid="tasks-view-section"
      className="flex flex-col gap-2"
    >
      <div className="flex min-h-10 flex-wrap items-center gap-2">
        <Select
          value={groupBy}
          onValueChange={(value) => onGroupByChange(value as TaskGroupByKey)}
        >
          <SelectTrigger
            className="h-9 w-[9.5rem]"
            data-testid="tasks-group-by"
            aria-label={t("tasks.groupBy")}
          >
            <SelectValue placeholder={t("tasks.groupBy")} />
          </SelectTrigger>
          <SelectContent>
            {GROUP_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`tasks.groupBy_${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="min-w-[12rem] flex-1">
          <div className="relative">
            <Label htmlFor="tasks-search" className="sr-only">
              {t("tasks.searchTasks")}
            </Label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="tasks-search"
              data-testid="tasks-search-input"
              placeholder={t("tasks.searchTasks")}
              value={searchTerm}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-9 pl-9"
            />
          </div>
        </div>

        <Select
          value={priorityFilter}
          onValueChange={(value) =>
            onPriorityChange(value as TaskPriorityFilter)
          }
        >
          <SelectTrigger
            className="h-9 w-36"
            data-testid="tasks-priority-filter"
            aria-label={t("tasks.filterTasksByPriority")}
          >
            <SelectValue placeholder={t("tasks.filterByPriority")} />
          </SelectTrigger>
          <SelectContent>
            {priorityOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {translatedPriorityLabel(t, option.value, option.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={kindFilter}
          onValueChange={(value) => onKindChange(value as TaskKindFilter)}
        >
          <SelectTrigger
            className="h-9 w-32"
            data-testid="tasks-kind-filter"
            aria-label={t("tasks.filterTasksByType")}
          >
            <SelectValue placeholder={t("tasks.filterByType")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("tasks.allTypes")}</SelectItem>
            <SelectItem value="shift">
              {translatedKindLabel(t, "shift")}
            </SelectItem>
            <SelectItem value="checklist">
              {translatedKindLabel(t, "checklist")}
            </SelectItem>
            <SelectItem value="custom">
              {translatedKindLabel(t, "custom")}
            </SelectItem>
          </SelectContent>
        </Select>

        <TaskSortControl sort={sort} onSortChange={onSortChange} className="h-9 w-36" />

        {filtersActive ? (
          <Button variant="ghost" size="sm" className="h-9" onClick={onResetFilters}>
            {t("tasks.clearFilters")}
          </Button>
        ) : null}

        {showCreate && onCreateCustom ? (
          <TaskCreateMenuInline onCreateCustom={onCreateCustom} />
        ) : null}
      </div>
    </section>
  );
}