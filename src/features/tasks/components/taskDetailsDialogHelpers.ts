import type { TaskStatus as WorkflowStatus } from "@/hooks/useTasks";

type ButtonVariant = "default" | "secondary" | "outline";

export function taskDetailsPriorityColor(priority?: string | null) {
  switch (priority) {
    case "urgent":
      return "bg-destructive";
    case "high":
      return "bg-warning";
    case "medium":
      return "bg-warning";
    case "low":
      return "bg-success";
    default:
      return "bg-foreground";
  }
}

export function taskDetailsActionVariant(
  _current: WorkflowStatus,
  target: WorkflowStatus,
): ButtonVariant {
  if (target === "completed" || target === "done") return "default";
  if (target === "todo") return "secondary";
  return "outline";
}