import { Suspense, lazy, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ActivityFeedSkeleton,
  ReminderListSkeleton,
} from "@/components/loading/TaskSkeletons";

const RemindersPanel = lazy(() =>
  import("@/features/tasks/components/reminders/RemindersPanel").then(
    (module) => ({ default: module.RemindersPanel }),
  ),
);

const TaskActivityFeed = lazy(() =>
  import("@/features/tasks/components/TaskActivityFeed").then((module) => ({
    default: module.TaskActivityFeed,
  })),
);

interface TasksBelowListSectionProps {
  isMobile: boolean;
}

export function TasksBelowListSection({ isMobile }: TasksBelowListSectionProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  if (isMobile) {
    return (
      <div className="space-y-3" data-testid="tasks-below-list">
        <Suspense fallback={<ReminderListSkeleton />}>
          <RemindersPanel />
        </Suspense>
        <Suspense fallback={<ActivityFeedSkeleton />}>
          <TaskActivityFeed />
        </Suspense>
      </div>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} data-testid="tasks-below-list">
      <CollapsibleTrigger
        type="button"
        className="flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50"
        data-testid="tasks-below-list-toggle"
      >
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "" : "-rotate-90"}`}
        />
        {t("tasks.remindersAndActivity")}
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-3">
        <Suspense fallback={<ReminderListSkeleton />}>
          <RemindersPanel />
        </Suspense>
        <Suspense fallback={<ActivityFeedSkeleton />}>
          <TaskActivityFeed />
        </Suspense>
      </CollapsibleContent>
    </Collapsible>
  );
}