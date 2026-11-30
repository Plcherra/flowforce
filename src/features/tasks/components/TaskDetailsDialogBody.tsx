import { format } from "date-fns";
import { Calendar, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { TaskTimeline } from "./TaskTimeline";
import { TaskDetailsExecutionCard } from "./TaskDetailsExecutionCard";
import { TaskAudienceFields } from "./TaskAudienceFields";
import { TaskDetailsCommentsPanel } from "./TaskDetailsCommentsPanel";
import { formatTaskDueLabel } from "@/features/tasks/utils/formatTaskDue";
import type { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";
import type { TaskStatus as WorkflowStatus } from "@/hooks/useTasks";

type Controller = ReturnType<typeof useTaskDetailsController>;

interface TaskDetailsDialogBodyProps {
  controller: Controller;
  onFillForm?: (formId: string) => void;
}

export function TaskDetailsDialogBody({
  controller,
  onFillForm,
}: TaskDetailsDialogBodyProps) {
  const {
    t,
    language,
    shopTimeZone,
    user,
    can,
    canEdit,
    currentTask,
    assignmentValue,
    viewAudience,
    editAudience,
    savingAudience,
    updatingAssignment,
    executionForm,
    setExecutionForm,
    dueBy,
    setDueBy,
    savingExecution,
    deletingTask,
    comments,
    loadingComments,
    commentsError,
    addingComment,
    newComment,
    setNewComment,
    commentTranslations,
    pendingTarget,
    optionsLoading,
    assignees,
    positions,
    roles,
    departments,
    statusActions,
    taskIsOpen,
    linkedFormId,
    handleSaveExecution,
    handleSaveAudience,
    handleDeleteTask,
    handleAssigneeChange,
    handleAddComment,
    handleStatusChange,
    refreshComments,
    setViewAudience,
    setEditAudience,
    open,
  } = controller;

  if (!currentTask) return null;

  const showAudience =
    currentTask.created_by === user?.id || can("editTasks");
  const primaryAction = statusActions.find(
    (action) => action.target === "completed",
  );

  return (
    <div className="flex flex-col gap-3 pt-3">
      <div className="grid gap-2 text-sm md:grid-cols-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="text-xs uppercase tracking-wide">{t("tasks.assignee")}</span>
          <Select
            value={assignmentValue}
            onValueChange={handleAssigneeChange}
            disabled={!canEdit || optionsLoading || updatingAssignment}
          >
            <SelectTrigger className="h-8">
              <SelectValue placeholder={t("tasks.selectTeamMember")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("tasks.unassigned")}</SelectItem>
              {assignees.map((assignee) => (
                <SelectItem key={assignee.id} value={assignee.id}>
                  {assignee.first_name} {assignee.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {currentTask.due_date || currentTask.due_at ? (
          <div className="flex items-center gap-2 text-sm" data-testid="task-details-due">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{t("tasks.due")}</span>
            <span>{formatTaskDueLabel(currentTask, t, language, shopTimeZone)}</span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2" data-testid="task-details-actions">
        {primaryAction ? (
          <Button
            type="button"
            size="sm"
            className="h-8"
            data-testid="task-details-complete"
            disabled={!!pendingTarget}
            onClick={() => handleStatusChange(primaryAction.target as WorkflowStatus)}
          >
            {pendingTarget === primaryAction.target
              ? t("tasks.updating")
              : primaryAction.label}
          </Button>
        ) : null}
        {linkedFormId ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8"
            data-testid="task-details-fill"
            onClick={() => onFillForm?.(linkedFormId)}
          >
            {t("tasks.fillAndSend")}
          </Button>
        ) : null}
        {statusActions
          .filter((action) => action.target !== "completed")
          .map((action) => (
            <Button
              key={action.target}
              type="button"
              size="sm"
              variant={action.variant}
              className="h-8"
              data-testid={
                action.target === "todo" ? "task-details-reopen" : undefined
              }
              disabled={!!pendingTarget}
              onClick={() => handleStatusChange(action.target as WorkflowStatus)}
            >
              {pendingTarget === action.target
                ? t("tasks.updating")
                : action.label}
            </Button>
          ))}
        <Badge variant="secondary" className="font-normal">
          {taskIsOpen ? t("tasks.statusTodo") : t("tasks.statusDone")}
        </Badge>
      </div>

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid h-9 w-full grid-cols-3">
          <TabsTrigger value="details" className="text-xs">
            {t("tasks.detailsTab")}
          </TabsTrigger>
          <TabsTrigger value="people" className="text-xs">
            {t("tasks.peopleTab")}
          </TabsTrigger>
          <TabsTrigger value="activity" className="text-xs">
            {t("tasks.activityTab")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-3 space-y-3">
          {canEdit ? (
            <TaskDetailsExecutionCard
              executionForm={executionForm}
              onExecutionFormChange={setExecutionForm}
              dueBy={dueBy}
              onDueByChange={setDueBy}
              shopTimeZone={shopTimeZone}
              onSave={() => void handleSaveExecution()}
              savingExecution={savingExecution}
              onDelete={() => void handleDeleteTask()}
              deletingTask={deletingTask}
            />
          ) : (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">{t("tasks.created")}</dt>
                <dd>{format(new Date(currentTask.created_at), "MMM dd, yyyy")}</dd>
              </div>
              {currentTask.completed_at ? (
                <div className="flex justify-between gap-4 border-b border-border pb-2">
                  <dt className="text-muted-foreground">{t("tasks.completed")}</dt>
                  <dd className="flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5" />
                    {format(new Date(currentTask.completed_at), "MMM dd, yyyy")}
                  </dd>
                </div>
              ) : null}
              {currentTask.department ? (
                <div className="flex justify-between gap-4 border-b border-border pb-2">
                  <dt className="text-muted-foreground">{t("tasks.department")}</dt>
                  <dd>{currentTask.department.name}</dd>
                </div>
              ) : null}
            </dl>
          )}
        </TabsContent>

        <TabsContent value="people" className="mt-3 space-y-3">
          {showAudience ? (
            <Collapsible defaultOpen={false}>
              <CollapsibleTrigger
                type="button"
                className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-sm font-medium"
              >
                {t("tasks.peopleAndVisibility")}
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-3 pt-3">
                <TaskAudienceFields
                  idPrefix="edit-task"
                  viewAudience={viewAudience}
                  editAudience={editAudience}
                  people={assignees.map((person) => ({
                    id: person.id,
                    label: `${person.first_name} ${person.last_name}`.trim(),
                  }))}
                  positions={positions.map((item) => ({
                    id: item.id,
                    label: item.name,
                  }))}
                  roles={roles.map((item) => ({ id: item.id, label: item.name }))}
                  departments={departments.map((item) => ({
                    id: item.id,
                    label: item.name,
                  }))}
                  onViewChange={setViewAudience}
                  onEditChange={setEditAudience}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSaveAudience()}
                  disabled={savingAudience}
                >
                  {savingAudience
                    ? t("tasks.savingVisibility")
                    : t("tasks.saveVisibility")}
                </Button>
              </CollapsibleContent>
            </Collapsible>
          ) : (
            <p className="text-sm text-muted-foreground">{t("common.notAvailable")}</p>
          )}
        </TabsContent>

        <TabsContent value="activity" className="mt-3 space-y-4">
          <TaskTimeline taskId={currentTask.id} open={open} />
          <Separator />
          <TaskDetailsCommentsPanel
            comments={comments}
            loadingComments={loadingComments}
            commentsError={commentsError}
            addingComment={addingComment}
            newComment={newComment}
            onNewCommentChange={setNewComment}
            onAddComment={() => void handleAddComment()}
            onRetry={() => void refreshComments()}
            commentTranslations={commentTranslations}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}