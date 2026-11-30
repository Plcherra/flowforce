import type { ReminderRecord } from "@/features/tasks/repositories/remindersRepository";
import { normalizeStatus } from "./normalization";
import type { TaskDueShape } from "./taskDueTiming";

interface ReminderReadinessTask extends TaskDueShape {
  id: string;
  status?: string | null;
  due_date?: string | null;
  due_at?: string | null;
}

function isOpen(status?: string | null) {
  const normalized = normalizeStatus(status);
  return (
    normalized !== "done" &&
    normalized !== "completed" &&
    normalized !== "cancelled"
  );
}

export function activeReminderTaskIds(reminders: ReminderRecord[]): Set<string> {
  return new Set(
    reminders
      .filter((reminder) => reminder.task_id && !reminder.completed)
      .map((reminder) => reminder.task_id as string),
  );
}

export function isMissingReminderTask(
  task: ReminderReadinessTask,
  reminderTaskIds: Set<string>,
): boolean {
  if (!isOpen(task.status)) return false;
  if (!task.due_date && !task.due_at) return false;
  return !reminderTaskIds.has(task.id);
}

export function countMissingReminderTasks(
  tasks: ReminderReadinessTask[],
  reminderTaskIds: Set<string>,
): number {
  return tasks.filter((task) => isMissingReminderTask(task, reminderTaskIds))
    .length;
}

export function applyMissingReminderFilter<T extends ReminderReadinessTask>(
  tasks: T[],
  reminderTaskIds: Set<string>,
): T[] {
  return tasks.filter((task) => isMissingReminderTask(task, reminderTaskIds));
}