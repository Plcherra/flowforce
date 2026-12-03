import assert from "node:assert/strict";
import i18n from "@/i18n/config";
import {
  groupTasksForList,
  parseTaskGroupByKey,
} from "./taskListGroup";

export function runTaskListGroupTests() {
  assert.equal(parseTaskGroupByKey(null), "status");
  assert.equal(parseTaskGroupByKey("type"), "type");
  assert.equal(parseTaskGroupByKey("invalid"), "status");

  const t = i18n.getFixedT("en");
  const groups = groupTasksForList(
    [
      { id: "1", status: "todo", title: "A" },
      { id: "2", status: "completed", title: "B" },
    ],
    "status",
    t,
  );
  assert.equal(groups.length, 2);
  assert.equal(groups[0].tasks.length + groups[1].tasks.length, 2);

  const assigneeGroups = groupTasksForList(
    [
      { id: "done", status: "completed", title: "Done", assigned_to: "u1" },
      { id: "open", status: "todo", title: "Open", assigned_to: "u1" },
    ],
    "assignee",
    t,
  );
  assert.equal(assigneeGroups.length, 1);
  assert.equal(assigneeGroups[0].tasks[0].id, "open");
  assert.equal(assigneeGroups[0].tasks[1].id, "done");
}