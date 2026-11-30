import type { TaskWithRelations } from "@/hooks/useTasks";
import type { TaskContentTranslation } from "@/features/tasks/taskContentFields";

export interface TaskDetailsDialogProps {
  task: TaskWithRelations | null;
  open: boolean;
  onClose: () => void;
  onTaskUpdate?: (task: TaskWithRelations) => void;
  translation?: TaskContentTranslation | null;
  onFillForm?: (formId: string) => void;
}