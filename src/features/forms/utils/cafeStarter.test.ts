/* pragma: allowlist secret */
import assert from "node:assert/strict";
import { readChecklistAddress } from "@/features/forms/utils/checklistForms";
import { readFormDistribution } from "@/features/forms/utils/formDistribution";
import { assembleMyShift } from "@/features/tasks/utils/myShiftView";
import {
  applyCafeStarter,
  baristaRoleInsert,
  cafeDefaultWindow,
  cafeListFields,
  cafeListSettings,
  cafeStarterGate,
  cafeWindowProblem,
  CAFE_BARISTA_ROLE_NAME,
  CAFE_LIST_SPECS,
  CAFE_STARTER_KEYS,
  CAFE_STARTER_SPECS,
  findBaristaRole,
  pendingCafeLists,
  readCafeStarterList,
  type CafeStarterKey,
} from "./cafeStarter";

export function runCafeStarterTests() {
  const opening = cafeDefaultWindow("opening");
  const closing = cafeDefaultWindow("closing");
  assert.equal(opening.showAt, "05:30");
  assert.equal(opening.dueTime, "09:00");
  assert.equal(opening.completeBy, "09:00");
  assert.equal(closing.showAt, "16:00");
  assert.equal(closing.dueTime, "21:30");
  assert.equal(closing.completeBy, "21:30");
  assert.notEqual(opening.showAt, closing.showAt);
  assert.equal(cafeWindowProblem(opening.showAt, opening.dueTime, opening.completeBy), null);
  assert.equal(cafeWindowProblem(opening.dueTime, opening.showAt, opening.completeBy), "due");

  const role = baristaRoleInsert("Makes drinks");
  assert.equal(role.name, CAFE_BARISTA_ROLE_NAME);
  assert.equal(role.product_level, "staff");
  assert.equal(role.permissions["forms.submit"], !!1);
  assert.equal(role.permissions.createForms, undefined);
  assert.equal(findBaristaRole([{ id: "r1", name: " barista " }])?.id, "r1");
  assert.equal(
    findBaristaRole([{ id: "r2", name: "Barista", is_active: false }]),
    null,
  );

  const settings = cafeListSettings({
    key: "opening",
    roleId: "role-barista",
    showAt: opening.showAt,
    dueTime: opening.dueTime,
    completeBy: opening.completeBy,
  });
  assert.equal(readChecklistAddress(settings), null);
  assert.equal("checklist" in settings, !1);
  assert.equal("automation" in settings, !1);
  assert.deepEqual(Object.keys(settings).sort(), ["distribution", "starter"]);
  const distribution = readFormDistribution(settings);
  assert.equal(distribution.recordKind, "list");
  assert.deepEqual(distribution.roleIds, ["role-barista"]);
  assert.equal(distribution.timeMode, "shift_day");
  assert.equal(distribution.showAt, "05:30");
  assert.equal(distribution.dueTime, "09:00");
  assert.equal(distribution.completeBy, "09:00");
  assert.equal(readCafeStarterList(settings), "opening");
  const fields = cafeListFields(["Turn on the espresso machine", "Count the till"]);
  assert.equal(fields.length, 2);
  assert.equal(fields[0]?.field_type, "yes_no");
  assert.equal(CAFE_LIST_SPECS[0]?.itemCount, 5);
  assert.equal(CAFE_LIST_SPECS[1]?.itemCount, 5);

  assert.equal(cafeStarterGate({ canCreateForms: false, canManageRoles: true, baristaExists: false }), "hidden");
  assert.equal(cafeStarterGate({ canCreateForms: true, canManageRoles: false, baristaExists: false }), "blocked");
  assert.equal(cafeStarterGate({ canCreateForms: true, canManageRoles: false, baristaExists: true }), "apply");
  assert.equal(cafeStarterGate({ canCreateForms: true, canManageRoles: true, baristaExists: false }), "apply");

  const morning = new Date(2026, 10, 6, 8, 0, 0);
  const evening = new Date(2026, 10, 6, 18, 0, 0);
  const openSettings = cafeListSettings({
    key: "opening",
    roleId: "role-barista",
    showAt: "05:30",
    dueTime: "09:00",
    completeBy: "09:00",
  });
  const closeSettings = cafeListSettings({
    key: "closing",
    roleId: "role-barista",
    showAt: "16:00",
    dueTime: "21:30",
    completeBy: "21:30",
  });
  const forms = [
    { id: "open-id", title: "Opening list", settings: openSettings, status: "published" },
    { id: "close-id", title: "Closing list", settings: closeSettings, status: "published" },
  ];
  const labels = ["Turn on the espresso machine", "Count the till"];
  const shift = (published: boolean, roleName: string, at: Date) => ({
    id: "shift-1",
    role: roleName,
    title: "Bar",
    start_time: new Date(at.getTime() - 60 * 60 * 1000).toISOString(),
    end_time: new Date(at.getTime() + 3 * 60 * 60 * 1000).toISOString(),
    user_id: "ada",
    is_published: published,
    is_template: false,
    position_id: null,
  });
  const board = (at: Date, published = !!1, roleName = "Barista") =>
    assembleMyShift({
      viewerId: "ada",
      now: at,
      schedules: [shift(published, roleName, at)],
      forms,
      fields: labels.map((label, index) => ({
        id: `field-${index}`,
        form_id: "open-id",
        label,
        field_order: index + 1,
      })),
      submissions: [],
      tasks: [],
      roles: [{ id: "role-barista", name: "Barista" }],
      positions: [],
    });

  const morningBoard = board(morning);
  assert.equal(morningBoard.kind, "ready");
  if (morningBoard.kind === "ready") {
    assert.deepEqual(
      morningBoard.view.roleLists.map((list) => list.title),
      ["Opening list"],
    );
    assert.deepEqual(
      morningBoard.view.roleLists[0]?.items.map((item) => item.label),
      labels,
    );
  }
  const eveningBoard = board(evening);
  assert.equal(eveningBoard.kind, "ready");
  if (eveningBoard.kind === "ready") {
    assert.deepEqual(
      eveningBoard.view.roleLists.map((list) => list.formId),
      ["close-id"],
    );
  }
  assert.equal(board(morning, !1).kind, "empty");
  const other = board(morning, true, "Dish");
  assert.equal(other.kind, "unmapped");

  const allExceptOpening = [
    "closing",
    "fridgeTemps",
    "cleaning",
    "delivery",
    "waste",
  ];
  assert.deepEqual(
    pendingCafeLists([{ settings: openSettings, status: "published" }]),
    allExceptOpening,
  );
  assert.deepEqual(
    pendingCafeLists([{ settings: openSettings, status: "archived" }]),
    CAFE_STARTER_KEYS,
  );
}

export async function runCafeStarterApplyTests() {
  const createdRoles: string[] = [];
  const createdLists: string[] = [];
  const first = await applyCafeStarter({
    roles: [],
    forms: [],
    roleDescription: "Makes drinks",
    canManageRoles: true,
    lists: [
      {
        key: "opening",
        title: "Opening list",
        description: "Set up the bar",
        recordKind: "list",
        showAt: "05:30",
        dueTime: "09:00",
        completeBy: "09:00",
        itemLabels: ["Turn on the espresso machine"],
        fieldTypes: ["yes_no"],
      },
      {
        key: "closing",
        title: "Closing list",
        description: "Close the bar",
        recordKind: "list",
        showAt: "16:00",
        dueTime: "21:30",
        completeBy: "21:30",
        itemLabels: ["Lock up"],
        fieldTypes: ["yes_no"],
      },
    ],
    createRole: async (role) => {
      createdRoles.push(role.name);
      assert.equal(role.permissions["forms.submit"], !!1);
      return { id: "role-barista" };
    },
    createList: async (list) => {
      createdLists.push(list.key);
      assert.equal(readChecklistAddress(list.settings), null);
      assert.deepEqual(readFormDistribution(list.settings).roleIds, ["role-barista"]);
      assert.equal(list.fields.length > 0, !!1);
      return { id: list.key };
    },
  });
  assert.equal(first.already, !1);
  if (!first.already) {
    assert.equal(first.createdRole, !!1);
    assert.deepEqual(first.createdLists, ["opening", "closing"]);
  }
  assert.deepEqual(createdRoles, ["Barista"]);
  assert.deepEqual(createdLists, ["opening", "closing"]);

  const fullCreated: CafeStarterKey[] = [];
  const fullPack = await applyCafeStarter({
    roles: [{ id: "role-barista", name: "Barista" }],
    forms: [],
    roleDescription: "Makes drinks",
    canManageRoles: !!1,
    lists: CAFE_STARTER_KEYS.map((key) => {
      const spec = CAFE_STARTER_SPECS.find((item) => item.key === key);
      if (!spec) throw new Error(key);
      return {
        key,
        title: `${key} title`,
        description: `${key} description`,
        recordKind: spec.recordKind,
        showAt: "06:00",
        dueTime: "22:00",
        completeBy: "22:00",
        itemLabels: spec.fields.map((_, index) => `${key} item ${index + 1}`),
        fieldTypes: spec.fields.map((field) => field.fieldType),
      };
    }),
    createRole: async () => {
      throw new Error("role");
    },
    createList: async (list) => {
      fullCreated.push(list.key);
      const spec = CAFE_STARTER_SPECS.find((item) => item.key === list.key);
      assert.equal(readFormDistribution(list.settings).recordKind, spec?.recordKind);
      return { id: list.key };
    },
  });
  assert.equal(fullPack.already, !1);
  if (!fullPack.already) {
    assert.deepEqual(fullPack.createdLists, CAFE_STARTER_KEYS);
    assert.deepEqual(fullCreated, CAFE_STARTER_KEYS);
  }

  const again = await applyCafeStarter({
    roles: [{ id: "role-barista", name: "Barista" }],
    forms: CAFE_STARTER_KEYS.map((key) => ({
      status: "published",
      settings: cafeListSettings({
        key,
        roleId: "role-barista",
        showAt: null,
        dueTime: null,
        completeBy: null,
      }),
    })),
    lists: [],
    roleDescription: "Makes drinks",
    canManageRoles: true,
    createRole: async () => {
      throw new Error("role");
    },
    createList: async () => {
      throw new Error("list");
    },
  });
  assert.deepEqual(again, { already: true });

  await assert.rejects(
    () =>
      applyCafeStarter({
        roles: [],
        forms: [],
        lists: [],
        roleDescription: "Makes drinks",
        canManageRoles: false,
        createRole: async () => ({ id: "nope" }),
        createList: async () => ({ id: "nope" }),
      }),
    /blocked/,
  );
}
