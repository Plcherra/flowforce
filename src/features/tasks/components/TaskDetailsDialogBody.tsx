import { format } from "date-fns";
import { CheckCircle } from "lucide-react";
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
import type { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";

type Controller = ReturnType<typeof useTaskDetailsController>;

interface TaskDetailsDialogBodyProps {
  controller: Controller;
}

export function TaskDetailsDialogBody({ controller }: TaskDetailsDialogBodyProps) {
  const {
    t,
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
    optionsLoading,
    assignees,
    positions,
    roles,
    departments,
    shopTimeZone,
    handleSaveExecution,
    handleSaveAudience,
    handleDeleteTask,
    handleAssigneeChange,
    handleAddComment,
    refreshComments,
    setViewAudience,
    setEditAudience,
    open,
    user,
  } = controller;

  if (!currentTask) return null;

  const showAudience =
    currentTask.created_by === user?.id || can("editTasks");

  return (
    <div className="flex flex-col gap-3 pt-3">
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
          <div className="space-y-2 border-b border-border pb-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("tasks.assignee")}
            </span>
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
              <CollapsibleContent className="space-y-3 border-t border-border pt-3">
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