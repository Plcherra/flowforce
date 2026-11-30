import { useTranslation } from "react-i18next";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { TaskPriorityFilter } from "@/features/tasks/types/filters";
import type { TaskKindFilter } from "@/features/tasks/utils/taskKind";
import type { TaskSortKey } from "@/features/tasks/utils/taskListSort";
import {
  translatedKindLabel,
  translatedPriorityLabel,
} from "@/features/tasks/utils/taskCopy";
import { TaskSortControl } from "./TaskSortControl";

interface TaskMobileFiltersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  priorityFilter: TaskPriorityFilter;
  onPriorityChange: (value: TaskPriorityFilter) => void;
  priorityOptions: Array<{ value: TaskPriorityFilter; label: string }>;
  kindFilter: TaskKindFilter;
  onKindChange: (value: TaskKindFilter) => void;
  sort: TaskSortKey;
  onSortChange: (value: TaskSortKey) => void;
  filtersActive: boolean;
  onResetFilters: () => void;
}

export function TaskMobileFiltersSheet({
  open,
  onOpenChange,
  activeFilterCount,
  onOpenFilters,
  priorityFilter,
  onPriorityChange,
  priorityOptions,
  kindFilter,
  onKindChange,
  sort,
  onSortChange,
  filtersActive,
  onResetFilters,
}: TaskMobileFiltersSheetProps) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 shrink-0 gap-1.5"
        data-testid="tasks-mobile-filters-trigger"
        onClick={onOpenFilters}
      >
        <SlidersHorizontal className="h-4 w-4" />
        {t("tasks.filters")}
        {activeFilterCount > 0 ? (
          <span
            className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground"
            data-testid="tasks-mobile-filters-count"
          >
            {activeFilterCount}
          </span>
        ) : null}
      </Button>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-xl"
          data-testid="tasks-mobile-filters-sheet"
        >
          <SheetHeader>
            <SheetTitle className="text-left">
              {t("tasks.filters")}
            </SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            <Select
              value={priorityFilter}
              onValueChange={(value) =>
                onPriorityChange(value as TaskPriorityFilter)
              }
            >
              <SelectTrigger
                className="w-full"
                data-testid="tasks-priority-filter"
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
              <SelectTrigger className="w-full" data-testid="tasks-kind-filter">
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
            <TaskSortControl
              sort={sort}
              onSortChange={onSortChange}
              className="w-full"
            />
            {filtersActive ? (
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={onResetFilters}
              >
                {t("tasks.clearFilters")}
              </Button>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}