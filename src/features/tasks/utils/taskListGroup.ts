import type { TFunction } from "i18next";
import type { TaskWithRelations } from "@/hooks/useTasks";
import { translatedKindLabel, translatedStatusLabel } from "./taskCopy";
import { readTaskKind } from "./taskKind";
import { displayStatusKey } from "./simpleTaskWorkflow";
import { isUnassignedTask } from "./readinessFilters";
import { sortTasksWithClosedAtBottom } from "./taskListRowClosure";

export type TaskGroupByKey = "none" | "status" | "type" | "assignee";

const GROUP_URL_VALUES: TaskGroupByKey[] = ["none", "status", "type", "assignee"];

export function parseTaskGroupByKey(raw: string | null): TaskGroupByKey {
  if (raw && GROUP_URL_VALUES.includes(raw as TaskGroupByKey)) {
    return raw as TaskGroupByKey;
  }
  return "status";
}

export interface TaskListGroup<T extends TaskWithRelations = TaskWithRelations> {
  id: string;
  label: string;
  tasks: T[];
}

function groupKeyForTask(
  task: TaskWithRelations,
  groupBy: TaskGroupByKey,
  t: TFunction,
): string {
  if (groupBy === "type") {
    return readTaskKind(task);
  }
  if (groupBy === "assignee") {
    if (isUnassignedTask(task)) return "__unassigned__";
    const profile = task.assignedprofile;
    if (profile?.first_name || profile?.last_name) {
      return `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim();
    }
    return task.assigned_to ?? "__unassigned__";
  }
  return displayStatusKey(task.status ?? "todo");
}

function groupLabelForKey(
  key: string,
  groupBy: TaskGroupByKey,
  t: TFunction,
): string {
  if (groupBy === "type") {
    return translatedKindLabel(t, key as ReturnType<typeof readTaskKind>);
  }
  if (groupBy === "assignee") {
    if (key === "__unassigned__") return t("tasks.unassigned");
    return key;
  }
  return translatedStatusLabel(t, key, key);
}

export function groupTasksForList<T extends TaskWithRelations>(
  tasks: T[],
  groupBy: TaskGroupByKey,
  t: TFunction,
): TaskListGroup<T>[] {
  if (groupBy === "none" || tasks.length === 0) {
    return [{ id: "all", label: "", tasks: sortTasksWithClosedAtBottom(tasks) }];
  }

  const buckets = new Map<string, T[]>();
  for (const task of tasks) {
    const key = groupKeyForTask(task, groupBy, t);
    const list = buckets.get(key) ?? [];
    list.push(task);
    buckets.set(key, list);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map(([key, grouped]) => ({
      id: key,
      label: groupLabelForKey(key, groupBy, t),
      tasks: sortTasksWithClosedAtBottom(grouped),
    }));
}