import { expect, test, type Page } from "@playwright/test";
import { fulfillGetWithJson } from "./routeJson";
import { missingE2eEnv } from "./required-env";

const CHANNEL_ID = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const CHANNEL_NAME = "P0 chat";
const ALPHA_UNREAD = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BETA_READ = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
let signedInUserId = "";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await page.route("**/rest/v1/profiles*", async (route) => {
    await fulfillGetWithJson(route, (json) => {
      const pin = (row: unknown) =>
        row && typeof row === "object"
          ? { ...(row as Record<string, unknown>), language: "en" }
          : row;
      const body = Array.isArray(json) ? json.map(pin) : pin(json);
      if (Array.isArray(body)) {
        const row = body.find(
          (item) => item && typeof item === "object" && "id" in item,
        ) as { id?: string } | undefined;
        if (row?.id) signedInUserId = row.id;
      } else if (body && typeof body === "object" && "id" in body) {
        signedInUserId = String((body as { id: string }).id);
      }
      return body;
    });
  });
});

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`);
  }
});

test("latest message window keeps newest rows at the bottom", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);
  await injectWindowChannel(page);

  await page.goto("/app/messages");
  await page.getByTestId("chat-channel").filter({ hasText: `${CHANNEL_NAME} · group` }).click();
  const transcript = page.getByTestId("chat-transcript");
  await expect(transcript).toBeVisible({ timeout: 20_000 });
  await expect(transcript).toContainText("Newest floor note");
  await expect(page.getByTestId("chat-load-older-sentinel")).toBeVisible();
  const composer = page.getByTestId("chat-composer").getByRole("textbox");
  await expect(composer).toBeEnabled();
  await expect(composer).not.toHaveAttribute(
    "placeholder",
    /Sending is turned off/i,
  );
});

test("mobile thread shows back affordance and list navigation", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);
  await injectWindowChannel(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/messages");
  await page.getByTestId("chat-channel").filter({ hasText: `${CHANNEL_NAME} · group` }).click();
  await expect(page.getByRole("button", { name: "Back to chats" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByTestId("chat-composer-host")).toBeVisible();
  await page.getByRole("button", { name: "Back to chats" }).click();
  await expect(page.getByTestId("chat-channel").first()).toBeVisible();
});

test("unread filter follows latest_message_at", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);
  await injectUnreadRoster(page);
  await page.goto("/app/messages/unread");
  await expect(
    page.getByTestId("chat-channel").filter({ hasText: "Unread Alpha · group" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByTestId("chat-channel").filter({ hasText: "Read Beta · group" }),
  ).toHaveCount(0);
});

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fmessages");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 60_000 });
  await waitForSignedInUserId();
  const authId = await readAuthUserId(page);
  if (authId) signedInUserId = authId;
}

async function readAuthUserId(page: Page): Promise<string> {
  return page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (!key.includes("auth-token")) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const session = JSON.parse(raw) as { user?: { id?: string } };
        if (session.user?.id) return session.user.id;
      } catch {
        continue;
      }
    }
    return "";
  });
}

async function waitForSignedInUserId(maxMs = 30_000) {
  const started = Date.now();
  while (!signedInUserId && Date.now() - started < maxMs) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!signedInUserId) {
    throw new Error("signedInUserId was not captured from profiles responses");
  }
}

async function injectWindowChannel(page: Page) {
  const actorId = await readAuthUserId(page);
  if (actorId) signedInUserId = actorId;

  await page.route("**/rest/v1/channel_members*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    const userId = signedInUserId || "99999999-9999-4999-8999-999999999999";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ channel_id: CHANNEL_ID, user_id: userId }),
    });
  });

  await page.route("**/rest/v1/message_channels*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    await fulfillGetWithJson(route, (json) => {
      const rows = Array.isArray(json) ? [...json] : [];
      const companyId =
        rows[0] && typeof rows[0] === "object"
          ? ((rows[0] as { company_id?: string }).company_id ?? null)
          : null;
      const userId = signedInUserId || CHANNEL_ID;
      const extra = {
        id: CHANNEL_ID,
        name: CHANNEL_NAME,
        type: "group",
        company_id: companyId,
        is_private: false,
        created_by: userId,
        created_at: "2026-11-01T10:00:00.000Z",
        updated_at: "2026-11-01T10:00:00.000Z",
        channel_members: [{ user_id: userId, role: "member", last_read_at: null }],
      };
      const ids = new Set(
        rows
          .filter((row) => row && typeof row === "object")
          .map((row) => (row as { id?: string }).id),
      );
      return ids.has(CHANNEL_ID) ? rows : [...rows, extra];
    });
  });

  await page.route("**/rest/v1/messages*", async (route) => {
    const request = route.request();
    if (request.method() !== "GET") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({}),
      });
      return;
    }
    const url = request.url();
    if (url.includes("select=created_at") && url.includes("limit=1")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { channel_id: CHANNEL_ID, created_at: "2026-11-30T15:00:00.000Z" },
        ]),
      });
      return;
    }
    if (!url.includes(CHANNEL_ID)) {
      await fulfillGetWithJson(route, () => []);
      return;
    }
    if (!signedInUserId) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "[]",
      });
      return;
    }
    const rows = [
      {
        id: "msg-new",
        channel_id: CHANNEL_ID,
        sender_id: signedInUserId,
        senderid: signedInUserId,
        content: "Newest floor note",
        created_at: "2026-11-30T15:00:00.000Z",
        updated_at: "2026-11-30T15:00:00.000Z",
        attachments: [],
        senderprofile: { first_name: "P", last_name: "0", avatar_url: null },
      },
      ...Array.from({ length: 49 }, (_, index) => ({
        id: `msg-fill-${index}`,
        channel_id: CHANNEL_ID,
        sender_id: signedInUserId,
        senderid: signedInUserId,
        content: `fill-${index}`,
        created_at: new Date(2026, 10, 1, 10, index).toISOString(),
        updated_at: new Date(2026, 10, 1, 10, index).toISOString(),
        attachments: [],
        senderprofile: { first_name: "P", last_name: "0", avatar_url: null },
      })),
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
  });
}

async function injectUnreadRoster(page: Page) {
  await page.route("**/rest/v1/message_channels*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    await fulfillGetWithJson(route, (json) => {
      const rows = Array.isArray(json) ? [...json] : [];
      const companyId =
        rows[0] && typeof rows[0] === "object"
          ? ((rows[0] as { company_id?: string }).company_id ?? null)
          : null;
      const userId = signedInUserId || ALPHA_UNREAD;
      const extras = [
        {
          id: ALPHA_UNREAD,
          name: "Unread Alpha",
          type: "group",
          company_id: companyId,
          created_by: userId,
          created_at: "2026-11-01T10:00:00.000Z",
          updated_at: "2026-11-01T10:00:00.000Z",
          channel_members: [
            {
              user_id: userId,
              role: "member",
              last_read_at: "2026-11-30T10:00:00.000Z",
            },
          ],
        },
        {
          id: BETA_READ,
          name: "Read Beta",
          type: "group",
          company_id: companyId,
          created_by: userId,
          created_at: "2026-11-01T10:00:00.000Z",
          updated_at: "2026-11-01T10:00:00.000Z",
          channel_members: [
            {
              user_id: userId,
              role: "member",
              last_read_at: "2026-11-30T18:00:00.000Z",
            },
          ],
        },
      ];
      const ids = new Set(
        rows
          .filter((row) => row && typeof row === "object")
          .map((row) => (row as { id?: string }).id),
      );
      return [...rows, ...extras.filter((row) => !ids.has(row.id))];
    });
  });

  await page.route("**/rest/v1/messages*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    const url = route.request().url();
    if (url.includes(ALPHA_UNREAD)) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { channel_id: ALPHA_UNREAD, created_at: "2026-11-30T16:00:00.000Z" },
        ]),
      });
      return;
    }
    if (url.includes(BETA_READ)) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { channel_id: BETA_READ, created_at: "2026-11-29T10:00:00.000Z" },
        ]),
      });
      return;
    }
    await fulfillGetWithJson(route, () => []);
  });
}