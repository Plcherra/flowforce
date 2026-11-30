import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getTaskStatusBadgeClass } from "@/constants/taskStatus";
import { translatedStatusLabel } from "@/features/tasks/utils/taskCopy";
import { taskDetailsPriorityColor } from "@/features/tasks/components/taskDetailsDialogHelpers";
import type { TaskWithRelations } from "@/hooks/useTasks";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";

interface TaskDetailsDisplay {
  title: string;
  description?: string | null;
  control?: string | null;
  toggle: () => void;
}

interface TaskDetailsDialogShellProps {
  open: boolean;
  onClose: () => void;
  currentTask: TaskWithRelations;
  display: TaskDetailsDisplay;
  kindLabel: string;
  scheduleLink: { shiftTitle: string; href: string } | null;
  t: TFunction;
  children: ReactNode;
}

export function TaskDetailsDialogShell({
  open,
  onClose,
  currentTask,
  display,
  kindLabel,
  scheduleLink,
  t,
  children,
}: TaskDetailsDialogShellProps) {
  const isMobile = useIsMobile();
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={
          isMobile
            ? "h-[100dvh] max-h-[100dvh] w-full overflow-y-auto p-4"
            : "flex h-full w-full max-w-lg flex-col overflow-hidden p-0 sm:max-w-md"
        }
        data-testid="task-details-dialog"
      >
        <SheetHeader className="space-y-2 border-b border-border px-4 py-3 text-left">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div className="min-w-0 space-y-1">
              <SheetTitle className="text-lg font-semibold leading-snug">
                {display.title}
              </SheetTitle>
              {display.description ? (
                <SheetDescription className="text-sm leading-relaxed">
                  {display.description}
                </SheetDescription>
              ) : null}
              {display.control ? (
                <button
                  type="button"
                  className="text-left text-xs text-muted-foreground underline"
                  onClick={display.toggle}
                >
                  {display.control}
                </button>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div
                className={`h-2.5 w-2.5 rounded-full ${taskDetailsPriorityColor(currentTask.priority)}`}
              />
              <Badge className={getTaskStatusBadgeClass(currentTask.status)}>
                {translatedStatusLabel(t, currentTask.status ?? "")}
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="font-normal">
              {kindLabel}
            </Badge>
            {scheduleLink ? (
              <>
                <span>{scheduleLink.shiftTitle}</span>
                <Link
                  href={scheduleLink.href}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t("tasks.openShift")}
                </Link>
              </>
            ) : null}
          </div>
        </SheetHeader>
        <div
          className={
            isMobile
              ? "flex-1 overflow-y-auto px-4 pb-4"
              : "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4"
          }
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}