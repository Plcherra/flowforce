import assert from "node:assert/strict";
import { yes, no } from "@/lib/flag";
import {
  attachableShiftForms,
  canPublishForm,
  canSubmitForm,
  shouldDiscardEmptyDraft,
} from "./formLifecycle";

export function runFormLifecycleTests() {
  assert.equal(canPublishForm(0), no);
  assert.equal(canPublishForm(3), yes);
  assert.equal(canSubmitForm(0), no);
  assert.equal(canSubmitForm(1), yes);
  assert.equal(
    shouldDiscardEmptyDraft({ discardIfEmpty: yes, savedFieldCount: 0 }),
    yes,
  );
  assert.equal(
    shouldDiscardEmptyDraft({ discardIfEmpty: yes, savedFieldCount: 2 }),
    no,
  );
  assert.equal(
    shouldDiscardEmptyDraft({ discardIfEmpty: no, savedFieldCount: 0 }),
    no,
  );
  assert.equal(
    shouldDiscardEmptyDraft({
      discardIfEmpty: yes,
      savedFieldCount: 0,
      currentFieldCount: 2,
    }),
    no,
  );

  const choices = attachableShiftForms([
    { id: "draft", title: "Event Registration", status: "draft" },
    { id: "live", title: "Opening checklist", status: "published" },
    { id: "old", title: "Archived", status: "archived" },
  ]);
  assert.deepEqual(
    choices.map((form) => form.id),
    ["live"],
  );
}