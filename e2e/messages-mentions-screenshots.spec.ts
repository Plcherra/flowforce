import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { fulfillGetWithJson } from "./routeJson";
import { missingE2eEnv } from "./required-env";

const CHANNEL_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CHANNEL_NAME = "Mention screenshot chat";
const MEMBER_A = "11111111-1111-4111-8111-111111111111";
const MEMBER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MEMBER_C = "22222222-2222-4222-8222-222222222222";
const COMPANY_ID = "00000000-0000-4000-8000-000000000001";
const OUT_DIR = "/opt/cursor/artifacts";

let signedInUserId = "";
let viewerFirstName = "You";
let viewerLastName = "Viewer";

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`);
  }
});

test.beforeEach(async ({ page }) => {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await page.route("**/rest/v1/profiles*", async (route) => {
    await fulfillGetWithJson(route, (json) => {
      const pin = (row: unknown) => {
        if (!row || typeof row !== "object") return row;
        const record = row as Record<string, unknown>;
        const companyId =
          (typeof record.company_id === "string" && record.company_id) ||
          COMPANY_ID;
        return {
          ...record,
          language: "en",
          role: typeof record.role === "string" ? record.role : "owner",
          company_id: companyId,
        };
      };
      const body = Array.isArray(json) ? json.map(pin) : pin(json);
      if (Array.isArray(body)) {
        const row = body.find(
          (item) => item && typeof item === "object" && "id" in item,
        ) as { id?: string; first_name?: string; last_name?: string } | undefined;
        if (row?.id) signedInUserId = row.id;
        if (row?.first_name) viewerFirstName = row.first_name;
        if (row?.last_name) viewerLastName = row.last_name;
      } else if (body && typeof body === "object" && "id" in body) {
        const row = body as { id: string; first_name?: string; last_name?: string };
        signedInUserId = row.id;
        if (row.first_name) viewerFirstName = row.first_name;
        if (row.last_name) viewerLastName = row.last_name;
      }
      return body;
    });
  });
  await injectMentionFixture(page);
});

test("capture mention picker and highlighted mention", async ({ page }) => {
  test.skip(
    Boolean(process.env.CI),
    "Mention screenshot capture runs locally for PR assets; CI uses unit scripts instead.",
  );
  test.setTimeout(180_000);
  await signIn(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/app/messages?channel=${CHANNEL_ID}`);
  const composer = page.getByTestId("chat-composer");
  await expect(composer).toBeVisible({ timeout: 60_000 });
  const textarea = composer.locator("textarea");
  await textarea.fill("@S");
  const picker = page.getByTestId("message-mention-picker-desktop");
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("option").first()).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(picker.getByRole("option")).toHaveCount(3, { timeout: 15_000 });
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-picker-desktop-1280.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await textarea.fill("@S");
  await expect(page.getByTestId("message-mention-picker-mobile")).toBeVisible();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-picker-mobile-390.png"),
    fullPage: false,
  });

  await textarea.fill(
    `Please review @[user:${MEMBER_B}|Sam Manager] before close`,
  );
  await textarea.press("Enter");
  await expect(page.getByTestId("message-mention").first()).toBeVisible({
    timeout: 30_000,
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-highlight-bubble-1280.png"),
    fullPage: false,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-highlight-bubble-390.png"),
    fullPage: false,
  });
});

async function waitForMessagesRoster(page: Page) {
  await expect(page.getByRole("heading", { name: /^Messages$/i })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(/loading your profile/i)).toHaveCount(0, {
    timeout: 60_000,
  });
  await expect(page.getByTestId("chat-channel").first()).toBeVisible({
    timeout: 60_000,
  });
}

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

async function injectMentionFixture(page: Page) {
  const supabaseRest =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";

  const channelsPattern = supabaseRest
    ? `${supabaseRest}/rest/v1/message_channels*`
    : "**/rest/v1/message_channels*";

  await page.route("**/rest/v1/channel_members*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    const userId = (await readAuthUserId(page)) || signedInUserId;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ channel_id: CHANNEL_ID, user_id: userId }),
    });
  });

  await page.route(channelsPattern, async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    const userId = (await readAuthUserId(page)) || signedInUserId;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: CHANNEL_ID,
          name: CHANNEL_NAME,
          type: "group",
          company_id: COMPANY_ID,
          is_private: false,
          created_by: userId,
          created_at: "2026-11-01T10:00:00.000Z",
          updated_at: "2026-11-30T15:30:00.000Z",
          department_id: null,
          channel_members: [
            {
              user_id: userId,
              role: "member",
              last_read_at: null,
            },
            { user_id: MEMBER_A, role: "member", last_read_at: null },
            { user_id: MEMBER_B, role: "member", last_read_at: null },
            { user_id: MEMBER_C, role: "member", last_read_at: null },
          ],
        },
      ]),
    });
  });

  await page.route("**/rest/v1/messages*", async (route) => {
    const request = route.request();
    if (request.method() !== "GET") {
      if (request.method() === "POST") {
        await route.continue();
        return;
      }
      await route.continue();
      return;
    }
    const url = request.url();
    const userId = (await readAuthUserId(page)) || signedInUserId;
    if (url.includes("select=created_at") && url.includes("limit=1")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          created_at: "2026-11-30T15:21:00.000Z",
          content: "Shift handoff",
        }),
      });
      return;
    }
    if (!url.includes(CHANNEL_ID)) {
      await fulfillGetWithJson(route, () => []);
      return;
    }
    const rows = [
      {
        id: "shot-msg-peer-mention",
        channel_id: CHANNEL_ID,
        sender_id: MEMBER_B,
        content: `Please review @[user:${userId}|${viewerFirstName} ${viewerLastName}] before close`,
        mentions: [{ user_id: userId }],
        created_at: "2026-11-30T15:21:00.000Z",
        updated_at: "2026-11-30T15:21:00.000Z",
        attachments: [],
        senderprofile: {
          first_name: "Sam",
          last_name: "Manager",
          avatar_url: null,
        },
      },
      {
        id: "shot-msg-handoff",
        channel_id: CHANNEL_ID,
        sender_id: userId,
        content: "Shift handoff complete.",
        mentions: [],
        created_at: "2026-11-30T15:20:00.000Z",
        updated_at: "2026-11-30T15:20:00.000Z",
        attachments: [],
        senderprofile: {
          first_name: viewerFirstName,
          last_name: viewerLastName,
          avatar_url: null,
        },
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
  });

}