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
}