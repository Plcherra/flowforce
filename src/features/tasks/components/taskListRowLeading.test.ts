import "@/i18n/config";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TaskListRowLeading } from "./TaskListRowLeading";

export function runTaskListRowLeadingTests() {
  const selectHtml = renderToStaticMarkup(
    createElement(TaskListRowLeading, {
      taskId: "task-1",
      closureState: "open",
      rowSelected: Boolean(),
      onToggleRowSelected: () => undefined,
    }),
  );
  assert.match(selectHtml, /data-testid="task-row-select-hit-task-1"/);
  assert.match(selectHtml, /data-testid="task-row-select-task-1"/);

  const doneHtml = renderToStaticMarkup(
    createElement(TaskListRowLeading, {
      taskId: "task-2",
      closureState: "done",
      rowSelected: Boolean(),
      onToggleRowSelected: () => undefined,
    }),
  );
  assert.match(doneHtml, /data-testid="task-row-done-task-2"/);
  assert.doesNotMatch(doneHtml, /task-row-select-task-2/);
}