import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TaskDueByFields,
  type TaskDueByValue,
} from "@/features/tasks/components/TaskDueByFields";
import type { TaskPublishState } from "@/features/tasks/utils/taskSchedule";
import type { TaskExecutionFormState } from "@/features/tasks/components/TaskDetailsExecutionCard";

type TaskDetailsInlineEditFormProps = {
  executionForm: TaskExecutionFormState;
  onExecutionFormChange: (next: TaskExecutionFormState) => void;
  dueBy: TaskDueByValue;
  onDueByChange: (next: TaskDueByValue) => void;
  shopTimeZone: string;
  assignmentValue: string;
  onAssigneeChange: (value: string) => void;
  assignees: Array<{ id: string; first_name: string | null; last_name: string | null }>;
  optionsLoading: boolean;
  updatingAssignment: boolean;
  onSave: () => void;
  onCancel: () => void;
  savingExecution: boolean;
  /** When the edit form replaces read-only details (mobile edit mode). */
  replaceDetails?: boolean;
};

export function TaskDetailsInlineEditForm({
  executionForm,
  onExecutionFormChange,
  dueBy,
  onDueByChange,
  shopTimeZone,
  assignmentValue,
  onAssigneeChange,
  assignees,
  optionsLoading,
  updatingAssignment,
  onSave,
  onCancel,
  savingExecution,
  replaceDetails,
}: TaskDetailsInlineEditFormProps) {
  const showReplaceDetails = Boolean(replaceDetails); // pragma: allowlist secret
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "space-y-3",
        !showReplaceDetails && "border-t border-border pt-3",
      )}
      data-testid="task-details-edit-form"
    >
      <div className="space-y-1.5">
        <Label htmlFor="task-description" className="text-xs uppercase text-muted-foreground">
          {t("tasks.description")}
        </Label>
        <Textarea
          id="task-description"
          rows={3}
          value={executionForm.description}
          onChange={(event) =>
            onExecutionFormChange({
              ...executionForm,
              description: event.target.value,
            })
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs uppercase text-muted-foreground">
            {t("tasks.assignee")}
          </Label>
          <Select
            value={assignmentValue}
            onValueChange={onAssigneeChange}
            disabled={optionsLoading || updatingAssignment}
          >
            <SelectTrigger className="h-9">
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

        <div className="space-y-1.5">
          <Label className="text-xs uppercase text-muted-foreground">
            {t("tasks.priority")}
          </Label>
          <Select
            value={executionForm.priority}
            onValueChange={(value) =>
              onExecutionFormChange({ ...executionForm, priority: value })
            }
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder={t("tasks.priority")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">{t("tasks.low")}</SelectItem>
              <SelectItem value="medium">{t("tasks.medium")}</SelectItem>
              <SelectItem value="high">{t("tasks.high")}</SelectItem>
              <SelectItem value="urgent">{t("tasks.urgent")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-starts-at" className="text-xs uppercase text-muted-foreground">
            {t("tasks.starts")}
          </Label>
          <Input
            id="task-starts-at"
            type="datetime-local"
            className="h-9"
            value={executionForm.starts_at}
            onChange={(event) =>
              onExecutionFormChange({
                ...executionForm,
                starts_at: event.target.value,
              })
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-ends-at" className="text-xs uppercase text-muted-foreground">
            {t("tasks.ends")}
          </Label>
          <Input
            id="task-ends-at"
            type="datetime-local"
            className="h-9"
            value={executionForm.ends_at}
            onChange={(event) =>
              onExecutionFormChange({
                ...executionForm,
                ends_at: event.target.value,
              })
            }
          />
        </div>
      </div>

      <TaskDueByFields
        idPrefix="task-details"
        value={dueBy}
        timeZone={shopTimeZone}
        onChange={onDueByChange}
      />

      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          className="h-9"
          onClick={onSave}
          disabled={savingExecution}
          data-testid="task-details-save"
        >
          {savingExecution ? t("tasks.saving") : t("tasks.saveExecutionDetails")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-9"
          onClick={onCancel}
          disabled={savingExecution}
        >
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}