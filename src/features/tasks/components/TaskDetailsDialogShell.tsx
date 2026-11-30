import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { getTaskStatusBadgeClass } from "@/constants/taskStatus";
import { translatedStatusLabel } from "@/features/tasks/utils/taskCopy";
import { taskDetailsPriorityColor } from "@/features/tasks/components/taskDetailsDialogHelpers";
import type { TaskWithRelations, TaskStatus as WorkflowStatus } from "@/hooks/useTasks";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";

interface TaskDetailsDisplay {
  title: string;
  description?: string | null;
  control?: string | null;
  toggle: () => void;
}

interface StatusAction {
  target: WorkflowStatus;
  label: string;
  variant: "default" | "secondary" | "outline";
}

interface TaskDetailsDialogShellProps {
  open: boolean;
  onClose: () => void;
  currentTask: TaskWithRelations;
  display: TaskDetailsDisplay;
  kindLabel: string;
  scheduleLink: { shiftTitle: string; href: string } | null;
  t: TFunction;
  dueLabel: string | null;
  assigneeLabel: string;
  statusActions: StatusAction[];
  pendingTarget: WorkflowStatus | null;
  onStatusChange: (target: WorkflowStatus) => void;
  onDelete?: () => void;
  deletingTask?: boolean;
  onFillForm?: () => void;
  canEdit?: boolean;
  linkedFormId?: string;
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
  dueLabel,
  assigneeLabel,
  statusActions,
  pendingTarget,
  onStatusChange,
  onDelete,
  deletingTask = false,
  onFillForm,
  canEdit,
  linkedFormId,
  children,
}: TaskDetailsDialogShellProps) {
  const primaryAction = statusActions.find((a) => a.target === "completed");
  const overflowActions = statusActions.filter((a) => a.target !== "completed");

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        className="flex h-full w-full max-w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-none max-md:inset-0 max-md:h-[100dvh] max-md:max-w-none max-md:rounded-none md:left-auto md:right-0 md:w-[min(480px,96vw)] md:max-w-[480px]"
        data-testid="task-details-dialog"
      >
        <SheetHeader className="shrink-0 space-y-2 border-b border-border px-4 py-3 text-left">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div className="min-w-0 flex-1 space-y-1">
              <SheetTitle className="line-clamp-2 text-lg font-semibold leading-snug">
                {display.title}
              </SheetTitle>
              {display.description ? (
                <SheetDescription className="line-clamp-3 text-sm">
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
            <div className="flex shrink-0 items-center gap-1.5">
              <div
                className={`h-2.5 w-2.5 rounded-full ${taskDetailsPriorityColor(currentTask.priority)}`}
              />
              <Badge
                className={`shrink-0 whitespace-nowrap ${getTaskStatusBadgeClass(currentTask.status)}`}
              >
                {translatedStatusLabel(t, currentTask.status ?? "")}
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              {t("tasks.due")}: {dueLabel ?? t("tasks.notSet")}
            </span>
            <span aria-hidden>·</span>
            <span className="truncate">
              {t("tasks.assignee")}: {assigneeLabel}
            </span>
            <Badge variant="outline" className="font-normal">
              {kindLabel}
            </Badge>
            {scheduleLink ? (
              <Link
                href={scheduleLink.href}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("tasks.openShift")}
              </Link>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="task-details-actions">
            {primaryAction ? (
              <Button
                type="button"
                size="sm"
                className="h-8"
                data-testid="task-details-complete"
                disabled={!!pendingTarget}
                onClick={() => onStatusChange(primaryAction.target)}
              >
                {pendingTarget === primaryAction.target
                  ? t("tasks.updating")
                  : primaryAction.label}
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 px-0"
                  aria-label={t("tasks.moreActions")}
                  data-testid="task-details-overflow"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {linkedFormId && onFillForm ? (
                  <DropdownMenuItem
                    data-testid="task-details-fill"
                    onClick={onFillForm}
                  >
                    {t("tasks.fillAndSend")}
                  </DropdownMenuItem>
                ) : null}
                {overflowActions.map((action) => (
                  <DropdownMenuItem
                    key={action.target}
                    disabled={!!pendingTarget}
                    data-testid={
                      action.target === "todo"
                        ? "task-details-reopen"
                        : undefined
                    }
                    onClick={() => onStatusChange(action.target)}
                  >
                    {action.label}
                  </DropdownMenuItem>
                ))}
                {canEdit && onDelete ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      disabled={deletingTask}
                      data-testid="task-details-delete"
                      onClick={onDelete}
                    >
                      {deletingTask ? t("tasks.deleting") : t("tasks.delete")}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </SheetHeader>
        <Separator />
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}