import { normalizeTaskStatus } from "@/hooks/useTasks";

export type TaskRowClosureState = "open" | "done" | "cancelled";

/** Whether a list row should read as finished (done or cancelled). */
export function taskRowClosureState(
  status: string | null | undefined,
): TaskRowClosureState {
  const normalized = normalizeTaskStatus(status);
  if (normalized === "cancelled") return "cancelled";
  if (normalized === "done" || normalized === "completed") return "done";
  return "open";
}

/** Sort open tasks first, cancelled next, done last (stable within each bucket). */
export function sortTasksWithClosedAtBottom<T extends { status?: string | null }>(
  tasks: T[],
): T[] {
  const rank = (task: T): number => {
    const closure = taskRowClosureState(task.status);
    if (closure === "done") return 2;
    if (closure === "cancelled") return 1;
    return 0;
  };
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const byRank = rank(a.task) - rank(b.task);
      return byRank !== 0 ? byRank : a.index - b.index;
    })
    .map(({ task }) => task);
}