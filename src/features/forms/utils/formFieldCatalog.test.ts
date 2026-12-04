import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { editorFieldTypeOptions, formFieldCatalog } from "./formFieldCatalog";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const en = JSON.parse(
  fs.readFileSync(path.join(root, "src/locales/en.json"), "utf8"),
) as { forms: Record<string, string> };

function resolveFormsKey(key: string): string {
  const id = key.startsWith("forms.") ? key.slice("forms.".length) : key;
  return en.forms[id] ?? "";
}

const pickerLabelKeys = new Set<string>([
  ...formFieldCatalog.map((item) => item.labelKey),
  ...editorFieldTypeOptions.map((item) => item.labelKey),
]);

for (const labelKey of pickerLabelKeys) {
  const label = resolveFormsKey(labelKey);
  assert.ok(label.length > 0, `missing locale for ${labelKey}`);
  assert.doesNotMatch(
    label,
    /\{\{/,
    `picker label ${labelKey} must not contain unresolved interpolation`,
  );
}

console.log("formFieldCatalog picker label tests passed");