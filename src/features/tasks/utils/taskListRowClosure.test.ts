import assert from "node:assert/strict";
import {
  sortTasksWithClosedAtBottom,
  taskRowClosureState,
} from "./taskListRowClosure";

export function runTaskListRowClosureTests() {
  assert.equal(taskRowClosureState("todo"), "open");
  assert.equal(taskRowClosureState("completed"), "done");
  assert.equal(taskRowClosureState("cancelled"), "cancelled");

  const ordered = sortTasksWithClosedAtBottom([
    { id: "1", status: "completed" },
    { id: "2", status: "todo" },
    { id: "3", status: "cancelled" },
    { id: "4", status: "in_progress" },
  ]);
  assert.deepEqual(
    ordered.map((t) => t.id),
    ["2", "4", "3", "1"],
  );
}