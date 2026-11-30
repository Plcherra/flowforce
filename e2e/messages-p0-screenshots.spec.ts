import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { fulfillGetWithJson } from "./routeJson";
import { missingE2eEnv } from "./required-env";

const CHANNEL_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CHANNEL_NAME = "Screenshot seed chat";
const OUT_DIR = path.join(
  process.cwd(),
  "docs/plans/messages-p0-screenshots/after",
);

let signedInUserId = "";

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`);
  }
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await page.route("**/rest/v1/profiles*", async (route) => {
    await fulfillGetWithJson(route, (json) => {
      const pin = (row: unknown) =>
        row && typeof row === "object"
          ? { ...(row as Record<string, unknown>), language: "en", role: "owner" }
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

test("capture messages after screenshots with seeded transcript", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);
  await injectScreenshotFixture(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app/messages");
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-desktop-list-1280.png"),
    fullPage: false,
  });

  const chip = page.getByTestId("chat-channel").filter({ hasText: CHANNEL_NAME });
  await chip.click();
  const transcript = page.getByTestId("chat-transcript");
  await expect(transcript).toBeVisible({ timeout: 30_000 });
  await expect(transcript).toContainText("Morning briefing note");
  await expect(page.getByTestId("chat-composer").getByRole("textbox")).toBeEnabled();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-desktop-thread-1280.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/messages");
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-phone-list-390.png"),
    fullPage: false,
  });

  await page.getByTestId("chat-channel").filter({ hasText: CHANNEL_NAME }).click();
  await expect(transcript).toContainText("Morning briefing note");
  await expect(page.getByRole("button", { name: "Back to chats" })).toBeVisible();
  await expect(page.getByTestId("bottom-nav")).toBeHidden();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-phone-thread-390.png"),
    fullPage: false,
  });
});

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fmessages");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 60_000 });
}

async function injectScreenshotFixture(page: Page) {
  const userId = () => signedInUserId || "99999999-9999-4999-8999-999999999999";

  await page.route("**/rest/v1/channel_members*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ channel_id: CHANNEL_ID, user_id: userId() }),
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
      const extra = {
        id: CHANNEL_ID,
        name: CHANNEL_NAME,
        type: "group",
        company_id: companyId,
        is_private: false,
        created_by: userId(),
        created_at: "2026-11-01T10:00:00.000Z",
        updated_at: "2026-11-30T15:30:00.000Z",
        channel_members: [{ user_id: userId(), role: "member", last_read_at: null }],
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
          {
            channel_id: CHANNEL_ID,
            created_at: "2026-11-30T15:30:00.000Z",
            content: "Morning briefing note",
          },
        ]),
      });
      return;
    }
    if (!url.includes(CHANNEL_ID)) {
      await fulfillGetWithJson(route, () => []);
      return;
    }
    const rows = [
      {
        id: "shot-msg-1",
        channel_id: CHANNEL_ID,
        sender_id: userId(),
        content: "Morning briefing note",
        created_at: "2026-11-30T15:30:00.000Z",
        updated_at: "2026-11-30T15:30:00.000Z",
        attachments: [],
        senderprofile: { first_name: "Owner", last_name: "QA", avatar_url: null },
      },
      {
        id: "shot-msg-2",
        channel_id: CHANNEL_ID,
        sender_id: userId(),
        content: "Please confirm stock check before close.",
        created_at: "2026-11-30T15:28:00.000Z",
        updated_at: "2026-11-30T15:28:00.000Z",
        attachments: [],
        senderprofile: { first_name: "Owner", last_name: "QA", avatar_url: null },
      },
      {
        id: "shot-msg-3",
        channel_id: CHANNEL_ID,
        sender_id: userId(),
        content: "Earlier shift handoff complete.",
        created_at: "2026-11-30T14:00:00.000Z",
        updated_at: "2026-11-30T14:00:00.000Z",
        attachments: [],
        senderprofile: { first_name: "Owner", last_name: "QA", avatar_url: null },
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
  });
}