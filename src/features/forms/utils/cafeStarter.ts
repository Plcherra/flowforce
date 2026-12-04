import { readChecklistAddress } from "@/features/forms/utils/checklistForms";
import { clockWindowProblem } from "@/features/forms/utils/formDayWindow";
import {
  withFormDistribution,
  type FormDistribution,
} from "@/features/forms/utils/formDistribution";
import type { TemplateField } from "@/features/forms/utils/formTemplates";
import { clampPermissionsToProductLevel } from "@/features/roles/constants/productLevels";
import { getProductRoleDefinition } from "@/features/roles/constants/productRoles";
import { emptyTaskAudience } from "@/features/tasks/utils/taskAudience";
import type { FormFieldType } from "@/types/forms";
import {
  CAFE_BARISTA_ROLE_NAME,
  CAFE_LIST_KEYS,
  CAFE_LIST_SPECS,
  CAFE_STARTER_KEYS,
  CAFE_STARTER_PACK,
  CAFE_STARTER_SPECS,
  type CafeListKey,
  type CafeStarterKey,
  type CafeStarterSpec,
} from "@/features/forms/utils/cafeStarterSpecs";

export {
  CAFE_BARISTA_ROLE_NAME,
  CAFE_LIST_KEYS,
  CAFE_LIST_SPECS,
  CAFE_STARTER_KEYS,
  CAFE_STARTER_PACK,
  CAFE_STARTER_SPECS,
};
export type { CafeListKey, CafeStarterKey };

export type CafeListSpec = {
  key: CafeStarterKey;
  showAt: string;
  dueTime: string;
  completeBy: string;
  itemCount: number;
};

export type CafeRoleInsert = {
  name: string;
  description: string;
  color: string;
  icon: string;
  hierarchy_level: number;
  product_level: "staff";
  permissions: Record<string, boolean>;
};

export type CafeListWrite = {
  key: CafeStarterKey;
  title: string;
  description: string;
  recordKind: "list" | "form";
  showAt: string | null;
  dueTime: string | null;
  completeBy: string | null;
  itemLabels: string[];
  fieldTypes: FormFieldType[];
};

export type CafeFormRef = {
  settings?: unknown;
  status?: string | null;
};

export function cafeCopyKey(
  list: CafeStarterKey,
  part: "Title" | "Description",
): string {
  return `forms.cafe.${list}${part}`;
}

export function cafeItemCopyKey(list: CafeStarterKey, index: number): string {
  return `forms.cafe.${list}Item${index + 1}`;
}

export function clockOnDay(day: Date, hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hours,
    minutes,
    0,
    0,
  ).toISOString();
}

export function cafeDefaultWindow(
  key: CafeStarterKey,
): { showAt: string; dueTime: string; completeBy: string } {
  const spec = CAFE_STARTER_SPECS.find((item) => item.key === key);
  return {
    showAt: spec?.showAt ?? "00:00",
    dueTime: spec?.dueTime ?? "00:00",
    completeBy: spec?.completeBy ?? spec?.dueTime ?? "00:00",
  };
}

export function findBaristaRole<
  T extends { id: string; name?: string | null; is_active?: boolean | null },
>(roles: readonly T[]): T | null {
  return (
    roles.find(
      (role) =>
        role.is_active !== false &&
        role.name?.trim().toLowerCase() === CAFE_BARISTA_ROLE_NAME.toLowerCase(),
    ) ?? null
  );
}

export function baristaRoleInsert(description: string): CafeRoleInsert {
  const staff = getProductRoleDefinition("staff");
  const permissions: Record<string, boolean> = {};
  for (const [key, enabled] of Object.entries(staff.permissions)) {
    if (enabled === true) permissions[key] = true;
  }
  return {
    name: CAFE_BARISTA_ROLE_NAME,
    description,
    color: staff.color,
    icon: staff.icon,
    hierarchy_level: staff.hierarchy_level,
    product_level: "staff",
    permissions: clampPermissionsToProductLevel("staff", permissions),
  };
}

export function cafeStarterSettings(input: {
  key: CafeStarterKey;
  roleId: string;
  recordKind: "list" | "form";
  showAt: string | null;
  dueTime: string | null;
  completeBy: string | null;
}): Record<string, unknown> {
  const distribution: FormDistribution = {
    recordKind: input.recordKind,
    roleIds: input.roleId ? [input.roleId] : [],
    fillAudience: emptyTaskAudience("company"),
    seeAudience: emptyTaskAudience("company"),
    showFrom: null,
    dueAt: null,
    showAt: input.showAt,
    dueTime: input.dueTime,
    completeBy: input.completeBy,
    timeMode: "shift_day",
  };
  const settings = withFormDistribution(null, distribution);
  settings.starter = { pack: CAFE_STARTER_PACK, list: input.key };
  return settings;
}

/** @deprecated use cafeStarterSettings */
export function cafeListSettings(input: {
  key: CafeListKey;
  roleId: string;
  showAt: string | null;
  dueTime: string | null;
  completeBy: string | null;
}): Record<string, unknown> {
  const spec = CAFE_STARTER_SPECS.find((item) => item.key === input.key);
  return cafeStarterSettings({ ...input, recordKind: spec?.recordKind ?? "list" });
}

export function readCafeStarterList(settings: unknown): CafeStarterKey | null {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return null;
  }
  const starter = (settings as Record<string, unknown>).starter;
  if (!starter || typeof starter !== "object" || Array.isArray(starter)) {
    return null;
  }
  const record = starter as Record<string, unknown>;
  if (record.pack !== CAFE_STARTER_PACK) return null;
  const list = record.list;
  if (typeof list !== "string") return null;
  return CAFE_STARTER_KEYS.includes(list as CafeStarterKey)
    ? (list as CafeStarterKey)
    : null;
}

export function cafeStarterFields(
  labels: readonly string[],
  fieldTypes: readonly FormFieldType[],
): TemplateField[] {
  return labels.map((label, index) => ({
    company_id: null,
    field_order: index + 1,
    field_type: fieldTypes[index] ?? "yes_no",
    label,
    placeholder: null,
    description: null,
    is_required: true,
    options: null,
    validation_rules: null,
    min_value: null,
    max_value: null,
    step_value: null,
    formula_expression: null,
    dependent_fields: null,
    rating_config: null,
    scan_config: null,
    media_config: null,
  }));
}

/** @deprecated use cafeStarterFields */
export function cafeListFields(labels: readonly string[]): TemplateField[] {
  return cafeStarterFields(
    labels,
    labels.map(() => "yes_no"),
  );
}

export function starterSpecForKey(key: CafeStarterKey): CafeStarterSpec | undefined {
  return CAFE_STARTER_SPECS.find((item) => item.key === key);
}

export function pendingCafeLists(forms: readonly CafeFormRef[]): CafeStarterKey[] {
  const present = new Set<CafeStarterKey>();
  for (const form of forms) {
    if (form.status === "archived") continue;
    const key = readCafeStarterList(form.settings);
    if (key) present.add(key);
  }
  return CAFE_STARTER_KEYS.filter((key) => !present.has(key));
}

export function cafeStarterGate(input: {
  canCreateForms: boolean;
  canManageRoles: boolean;
  baristaExists: boolean;
}): "hidden" | "apply" | "blocked" {
  if (!input.canCreateForms) return "hidden";
  if (!input.baristaExists && !input.canManageRoles) return "blocked";
  return "apply";
}

export function cafeWindowProblem(
  showAt: string | null,
  dueTime: string | null,
  completeBy: string | null,
): "due" | "complete" | null {
  return clockWindowProblem(showAt, dueTime, completeBy);
}

export async function applyCafeStarter(input: {
  roles: readonly { id: string; name?: string | null; is_active?: boolean | null }[];
  forms: readonly CafeFormRef[];
  lists: readonly CafeListWrite[];
  roleDescription: string;
  canManageRoles: boolean;
  createRole: (role: CafeRoleInsert) => Promise<{ id: string }>;
  createList: (list: {
    key: CafeStarterKey;
    title: string;
    description: string;
    settings: Record<string, unknown>;
    fields: TemplateField[];
  }) => Promise<{ id: string }>;
}): Promise<
  | { already: true }
  | {
      already: false;
      roleId: string;
      createdRole: boolean;
      createdLists: CafeStarterKey[];
    }
> {
  const existing = findBaristaRole(input.roles);
  const pending = pendingCafeLists(input.forms);
  if (!existing && !input.canManageRoles) {
    throw new Error("blocked");
  }
  if (existing && pending.length === 0) return { already: true };

  const writes = pending.flatMap((key) => {
    const list = input.lists.find((item) => item.key === key);
    return list ? [list] : [];
  });
  for (const list of writes) {
    const problem = cafeWindowProblem(list.showAt, list.dueTime, list.completeBy);
    if (problem) {
      throw new Error(problem);
    }
  }

  let roleId = existing?.id ?? "";
  let createdRole = false;
  if (!existing) {
    const created = await input.createRole(baristaRoleInsert(input.roleDescription));
    roleId = created.id;
    createdRole = true;
  }

  const createdLists: CafeStarterKey[] = [];
  for (const list of writes) {
    const settings = cafeStarterSettings({
      key: list.key,
      roleId,
      recordKind: list.recordKind,
      showAt: list.showAt,
      dueTime: list.dueTime,
      completeBy: list.completeBy,
    });
    if (readChecklistAddress(settings)) {
      throw new Error("slot");
    }
    await input.createList({
      key: list.key,
      title: list.title,
      description: list.description,
      settings,
      fields: cafeStarterFields(list.itemLabels, list.fieldTypes),
    });
    createdLists.push(list.key);
  }

  return { already: false, roleId, createdRole, createdLists };
}