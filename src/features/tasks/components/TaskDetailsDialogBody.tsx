import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { TaskTimeline } from "./TaskTimeline";
import { TaskAudienceFields } from "./TaskAudienceFields";
import { TaskDetailsCommentsPanel } from "./TaskDetailsCommentsPanel";
import { TaskDetailsDetailsPanel } from "./TaskDetailsDetailsPanel";
import type { useTaskDetailsController } from "@/features/tasks/hooks/useTaskDetailsController";

type Controller = ReturnType<typeof useTaskDetailsController>;

interface TaskDetailsDialogBodyProps {
  controller: Controller;
}

export function TaskDetailsDialogBody({ controller }: TaskDetailsDialogBodyProps) {
  const {
    t,
    can,
    currentTask,
    viewAudience,
    editAudience,
    savingAudience,
    comments,
    loadingComments,
    commentsError,
    addingComment,
    newComment,
    setNewComment,
    commentTranslations,
    assignees,
    positions,
    roles,
    departments,
    handleSaveAudience,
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

        <TabsContent value="details" className="mt-3">
          <TaskDetailsDetailsPanel controller={controller} />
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