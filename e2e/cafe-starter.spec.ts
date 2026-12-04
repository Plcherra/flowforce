/* pragma: allowlist secret */
import { expect, test, type Page, type Route } from "@playwright/test";
import { missingE2eEnv } from "./required-env";

const ROLE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa17";
const CAFE_FORM_IDS: Record<string, string> = {
  opening: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb17",
  closing: "cccccccc-cccc-4ccc-8ccc-cccccccccc17",
  fridgeTemps: "dddddddd-dddd-4ddd-8ddd-dddddddddd17",
  cleaning: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeee17",
  delivery: "ffffffff-ffff-4fff-8fff-fffffffffff17",
  waste: "11111111-1111-4111-8111-111111111117",
};
const CAFE_LIST_KEYS = Object.keys(CAFE_FORM_IDS);
const CAFE_STARTER_ORDER = [
  "opening",
  "closing",
  "fridgeTemps",
  "cleaning",
  "delivery",
  "waste",
] as const;

type CapturedForm = {
  id: string;
  title: string;
  settings: Record<string, unknown>;
  status: string;
};

type CapturedField = {
  id: string;
  form_id: string;
  label: string;
  field_order: number;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await page.route("**/rest/v1/profiles*", async (route) => {
    const request = route.request();
    if (request.method() !== "GET" || !request.url().includes("language")) {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const json = (await response.json()) as unknown;
    const pin = (row: unknown) =>
      row && typeof row === "object"
        ? { ...(row as Record<string, unknown>), language: "en" }
        : row;
    const body = Array.isArray(json) ? json.map(pin) : pin(json);
    await route.fulfill({
      status: response.status(),
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
});

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`,
    );
  }
});

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("café starter adds Barista and six shift-day forms for My Shift", async ({
  page,
}) => {
  const forms: CapturedForm[] = [];
  const fields: CapturedField[] = [];
  let createdRole = !1;
  let replay = !1;
  let blankFormsCatalog = !!1;
  const unexpected: string[] = [];

  page.on("request", (request) => {
    const method = request.method();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
    const url = request.url();
    if (url.includes("/rest/v1/rpc/")) return;
    if (url.includes("/rest/v1/company_roles")) return;
    if (url.includes("/rest/v1/forms")) return;
    if (url.includes("/rest/v1/form_fields")) return;
    if (url.includes("/api/i18n/content-translations")) return;
    if (url.includes("/rest/v1/") || url.includes("/api/")) unexpected.push(`${method} ${url}`);
  });

  await page.route("**/api/i18n/content-translations", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });
  await page.route("**/rest/v1/company_roles*", async (route) => {
    await handleRoles(route, () => createdRole, (value) => {
      createdRole = value;
    }, () => replay);
  });
  await page.route("**/rest/v1/forms*", async (route) => {
    await handleForms(route, forms, () => replay, () => blankFormsCatalog);
  });
  await page.route("**/rest/v1/form_fields*", async (route) => {
    await handleFields(route, forms, fields, () => replay);
  });
  await page.route("**/rest/v1/schedules*", async (route) => {
    await handleSchedules(route, page, () => replay);
  });
  await page.route("**/rest/v1/form_submissions*", async (route) => {
    if (replay && route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
      return;
    }
    await route.continue();
  });
  await page.route("**/rest/v1/positions*", async (route) => {
    if (replay && route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
      return;
    }
    await route.continue();
  });

  await signIn(page);
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 30_000 });
  const starter = page.getByTestId("cafe-starter-button");
  await expect(starter).toBeVisible({ timeout: 20_000 });
  await starter.click();
  const dialog = page.getByTestId("cafe-starter-dialog");
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId("cafe-starter-role")).toContainText("Barista");
  await expect(page.getByTestId("cafe-list-opening")).toContainText("Opening list");
  await expect(page.getByTestId("cafe-list-fridgeTemps")).toContainText("Fridge");
  await expect(page.getByTestId("cafe-item-opening-1")).toContainText("espresso machine");
  await expect(page.getByTestId("cafe-item-fridgeTemps-1")).toContainText("Walk-in");
  await expect(page.getByTestId("cafe-item-delivery-2")).toContainText("reference");
  await expect(page.getByTestId("cafe-show-from-opening")).toBeVisible();
  await expect(page.getByTestId("cafe-due-at-closing")).toBeVisible();
  await expect(page.getByTestId("cafe-starter-apply")).toBeVisible();
  await dialog.screenshot({ path: "/opt/cursor/artifacts/cafe-starter-dialog.png" });

  const showAt = "00:00";
  const dueTime = "23:58";
  const completeBy = "23:59";
  for (const list of CAFE_LIST_KEYS) {
    await page.getByTestId(`cafe-show-from-${list}`).fill(showAt);
    await page.getByTestId(`cafe-due-at-${list}`).fill(dueTime);
    await page.getByTestId(`cafe-complete-by-${list}`).fill(completeBy);
  }
  await page.getByTestId("cafe-starter-apply").click();
  await expect
    .poll(() => forms.length, { timeout: 90_000, message: "café starter form creates" })
    .toBe(6);
  blankFormsCatalog = !1;
  expect(fields.length).toBeGreaterThanOrEqual(10);
  await expect(dialog).toBeHidden({ timeout: 90_000 });

  const roleIds = forms.flatMap((form) => roleIdsOf(form.settings));
  expect(new Set(roleIds).size).toBe(1);
  expect(roleIds[0]).toBeTruthy();
  const listKeys = new Set(["opening", "closing", "cleaning"]);
  for (const form of forms) {
    const distribution = distributionOf(form.settings);
    const starterList = (form.settings.starter as { list?: string }).list ?? "";
    if (listKeys.has(starterList)) {
      expect(distribution.record_kind).toBe("list");
    } else {
      expect(distribution.record_kind).toBe("form");
    }
    expect(distribution.time_mode).toBe("shift_day");
    expect(distribution.show_at).toBe(showAt);
    expect(distribution.due_time).toBe(dueTime);
    expect(distribution.complete_by).toBe(completeBy);
    expect(distribution.show_from).toBeNull();
    expect(distribution.due_at).toBeNull();
    expect(form.settings.checklist).toBeUndefined();
    expect(form.settings.automation).toBeUndefined();
    const starter = form.settings.starter as { pack?: string; list?: string };
    expect(starter.pack).toBe("cafe");
    expect(CAFE_LIST_KEYS).toContain(starter.list);
  }
  const createdStarterKeys = forms
    .map((form) => (form.settings.starter as { list: string }).list)
    .sort();
  expect(createdStarterKeys.length).toBe(forms.length);
  for (const key of createdStarterKeys) {
    expect(CAFE_LIST_KEYS).toContain(key);
  }
  if (createdRole) {
    expect(roleIds[0]).toBe(ROLE_ID);
  }
  expect(unexpected.filter((url) => /automation|workflow/i.test(url))).toEqual([]);

  replay = !!1;
  await page.goto("/app/tasks");
  await expect(page.getByTestId("tasks-page")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("tasks-mode-shift").click();
  await expect(page.getByTestId("my-shift-error")).toHaveCount(0, { timeout: 30_000 });
  await expect(
    page.getByTestId(/my-shift-(tasks|empty|unmapped|loading)/),
  ).toBeVisible({ timeout: 30_000 });
});

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function distributionOf(settings: Record<string, unknown>): Record<string, unknown> {
  return asRecord(settings.distribution);
}

function roleIdsOf(settings: Record<string, unknown>): string[] {
  const ids = distributionOf(settings).role_ids;
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
}

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fforms");
  await expect(page.getByLabel("Email")).toBeVisible({ timeout: 20_000 });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 30_000 });
}

async function handleRoles(
  route: Route,
  created: () => boolean,
  markCreated: (value: boolean) => void,
  replay: () => boolean,
) {
  const request = route.request();
  if (request.method() === "POST") {
    const body = asRecord(request.postDataJSON());
    expect(body.name).toBe("Barista");
    expect(body.product_level).toBe("staff");
    const permissions = asRecord(body.permissions);
    expect(permissions["forms.submit"]).toBe(!!1);
    expect(permissions.createForms).toBeUndefined();
    markCreated(!!1);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ id: ROLE_ID, ...body }),
    });
    return;
  }
  if (request.method() === "GET" && replay()) {
    if (created()) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ id: ROLE_ID, name: "Barista" }]),
      });
      return;
    }
    const response = await route.fetch();
    const json = (await response.json()) as unknown;
    const rows = Array.isArray(json) ? json : [];
    await route.fulfill({
      status: response.status(),
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
    return;
  }
  await route.continue();
}

async function handleForms(
  route: Route,
  forms: CapturedForm[],
  replay: () => boolean,
  blankCatalog: () => boolean,
) {
  const request = route.request();
  if (request.method() === "GET" && blankCatalog()) {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
    return;
  }
  if (request.method() === "POST") {
    const body = asRecord(request.postDataJSON());
    const settings = asRecord(body.settings);
    const starter = asRecord(settings.starter);
    const listKey =
      typeof starter.list === "string" && starter.list
        ? starter.list
        : CAFE_STARTER_ORDER[forms.length] ?? "";
    if (listKey && !starter.list) {
      settings.starter = { pack: "cafe", list: listKey };
    }
    const id = CAFE_FORM_IDS[listKey] ?? `form-${forms.length + 1}`;
    const row = {
      id,
      company_id: typeof body.company_id === "string" ? body.company_id : null,
      title: typeof body.title === "string" ? body.title : "",
      description: typeof body.description === "string" ? body.description : null,
      status: typeof body.status === "string" ? body.status : "published",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: typeof body.created_by === "string" ? body.created_by : null,
      department_id: null,
      is_anonymous: false,
      max_submissions: null,
      settings,
      start_date: null,
      end_date: null,
    };
    forms.push({ id, title: row.title, settings, status: row.status });
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify(row),
    });
    return;
  }
  if (request.method() === "GET" && replay()) {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        forms.map((form) => ({
          id: form.id,
          title: form.title,
          settings: form.settings,
          status: form.status,
        })),
      ),
    });
    return;
  }
  await route.continue();
}

async function handleFields(
  route: Route,
  forms: CapturedForm[],
  fields: CapturedField[],
  replay: () => boolean,
) {
  const request = route.request();
  if (request.method() === "DELETE") {
    await route.fulfill({ status: 204, body: "" });
    return;
  }
  if (request.method() === "POST") {
    const body = request.postDataJSON() as unknown;
    const rows = Array.isArray(body) ? body : [body];
    const created = rows.map((row, index) => {
      const record = asRecord(row);
      const formId =
        typeof record.form_id === "string" ? record.form_id : forms.at(-1)?.id ?? OPEN_ID;
      const field: CapturedField = {
        id: `${formId}-field-${fields.length + index + 1}`,
        form_id: formId,
        label: typeof record.label === "string" ? record.label : "",
        field_order: typeof record.field_order === "number" ? record.field_order : index + 1,
      };
      return field;
    });
    fields.push(...created);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify(
        created.map((field) => ({
          id: field.id,
          label: field.label,
          description: null,
          placeholder: null,
          options: null,
        })),
      ),
    });
    return;
  }
  if (request.method() === "GET") {
    if (replay()) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fields),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
    return;
  }
  await route.continue();
}

async function handleSchedules(route: Route, page: Page, replay: () => boolean) {
  const request = route.request();
  if (!replay() || request.method() !== "GET") {
    await route.continue();
    return;
  }
  const userId = await page.evaluate(() => {
    const key = Object.keys(window.localStorage).find(
      (name) => name.startsWith("sb-") && name.endsWith("-auth-token"),
    );
    if (!key) return "";
    const raw = window.localStorage.getItem(key);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { user?: { id?: string } };
    return parsed.user?.id ?? "";
  });
  const start = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const end = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd17",
        role: "Barista",
        title: "Bar",
        start_time: start,
        end_time: end,
        user_id: userId,
        is_published: true,
        is_template: false,
        position_id: null,
      },
    ]),
  });
}
