import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { fulfillGetWithJson } from "./routeJson";
import { missingE2eEnv } from "./required-env";

const CHANNEL_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CHANNEL_NAME = "Screenshot seed chat";
const OUT_DIR = path.join(
  process.cwd(),
  "docs/plans/messages-p1-p2-screenshots",
);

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
      const pin = (row: unknown) =>
        row && typeof row === "object"
          ? { ...(row as Record<string, unknown>), language: "en", role: "owner" }
          : row;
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
});

test("capture messages after screenshots with seeded transcript", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);
  await injectScreenshotFixture(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app/messages");
  await waitForMessagesRoster(page);
  await assertNoHorizontalOverflow(page);
  await expect(page.getByTestId("chat-channel-unread-dot").first()).toBeVisible();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-desktop-list-1280.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 1024, height: 900 });
  await assertNoHorizontalOverflow(page);
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-desktop-list-1024.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  const chip = page.getByTestId("chat-channel").filter({ hasText: CHANNEL_NAME });
  await chip.click();
  const transcript = page.getByTestId("chat-transcript");
  await expect(transcript).toBeVisible({ timeout: 30_000 });
  await expect(transcript).toContainText("Morning briefing note");
  await expect(page.getByTestId("chat-composer").getByRole("textbox")).toBeEnabled();
  await expectOwnMessagesRightAligned(page);

  await page.setViewportSize({ width: 1024, height: 900 });
  await assertNoHorizontalOverflow(page);
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-desktop-thread-1024.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/messages");
  await waitForMessagesRoster(page);
  await assertNoHorizontalOverflow(page);
  await expect(page.getByTestId("chat-channel-unread-dot").first()).toBeVisible();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-phone-list-390.png"),
    fullPage: false,
  });

  await page.getByTestId("chat-channel").filter({ hasText: CHANNEL_NAME }).click();
  await expect(transcript).toContainText("Morning briefing note");
  await assertNoHorizontalOverflow(page);
  await expectOwnMessagesRightAligned(page);
  await expect(page.getByRole("button", { name: "Back to chats" })).toBeVisible();
  await expect(page.getByTestId("bottom-nav")).toBeHidden();
  const composer = page.getByTestId("chat-composer");
  await expect(composer.getByRole("button", { name: /attach file/i })).toBeVisible();
  await expect(composer.getByRole("textbox")).toBeVisible();
  await expect(
    composer.getByRole("button", { name: /send/i }),
  ).toBeVisible();
  await expect(page.getByTestId("chat-edit")).toHaveCount(0);
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-phone-thread-390.png"),
    fullPage: false,
  });
});

async function assertNoHorizontalOverflow(page: Page) {
  const overflows = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth + 1;
  });
  expect(overflows).toBe(false);
}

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

async function expectOwnMessagesRightAligned(page: Page) {
  const ownTexts = [
    "Morning briefing note",
    "Please confirm stock check before close.",
    "Earlier shift handoff complete.",
  ];
  for (const text of ownTexts) {
    const bubble = page.getByTestId("chat-bubble").filter({ hasText: text });
    await expect(bubble).toBeVisible();
    await expect(bubble).toHaveAttribute("data-own", "true");
    await expect(bubble).toHaveClass(/justify-end/);
  }
  const peerBubble = page
    .getByTestId("chat-bubble")
    .filter({ hasText: "Opening checklist is posted in Tasks." });
  await expect(peerBubble).toHaveAttribute("data-own", "false");
  await expect(peerBubble).toHaveClass(/justify-start/);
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

async function injectScreenshotFixture(page: Page) {
  const actorId = await readAuthUserId(page);
  if (actorId) signedInUserId = actorId;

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

  await page.route("**/rest/v1/message_channels*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    const userId = (await readAuthUserId(page)) || signedInUserId;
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
        created_by: userId,
        created_at: "2026-11-01T10:00:00.000Z",
        updated_at: "2026-11-30T15:30:00.000Z",
        latest_message_at: "2026-11-30T15:30:00.000Z",
        latest_message_preview: "Morning briefing note",
        channel_members: [{ user_id: userId, role: "member", last_read_at: null }],
      };
      const unreadRosterRow = {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        name: "Unread roster seed",
        type: "group",
        company_id: companyId,
        is_private: false,
        created_by: userId,
        created_at: "2026-11-20T10:00:00.000Z",
        updated_at: "2026-11-30T14:00:00.000Z",
        latest_message_at: "2026-11-30T14:00:00.000Z",
        latest_message_preview: "Ping from team",
        channel_members: [
          {
            user_id: userId,
            role: "member",
            last_read_at: "2026-11-29T08:00:00.000Z",
          },
        ],
      };
      const ids = new Set(
        rows
          .filter((row) => row && typeof row === "object")
          .map((row) => (row as { id?: string }).id),
      );
      const extras = [extra, unreadRosterRow].filter((row) => !ids.has(row.id));
      return extras.length === 0 ? rows : [...rows, ...extras];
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
    const userId = (await readAuthUserId(page)) || signedInUserId;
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
    if (!userId) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "[]",
      });
      return;
    }
    const peerId = "11111111-1111-4111-8111-111111111111";
    const viewerProfile = {
      first_name: viewerFirstName,
      last_name: viewerLastName,
      avatar_url: null,
    };
    const rows = [
      {
        id: "shot-msg-1",
        channel_id: CHANNEL_ID,
        sender_id: userId,
        content: "Morning briefing note",
        created_at: "2026-11-30T15:30:00.000Z",
        updated_at: "2026-11-30T15:30:00.000Z",
        attachments: [],
        senderprofile: viewerProfile,
      },
      {
        id: "shot-msg-2",
        channel_id: CHANNEL_ID,
        sender_id: userId,
        content: "Please confirm stock check before close.",
        created_at: "2026-11-30T15:29:30.000Z",
        updated_at: "2026-11-30T15:29:30.000Z",
        attachments: [],
        senderprofile: viewerProfile,
      },
      {
        id: "shot-msg-peer-1",
        channel_id: CHANNEL_ID,
        sender_id: peerId,
        content: "Opening checklist is posted in Tasks.",
        created_at: "2026-11-30T15:20:00.000Z",
        updated_at: "2026-11-30T15:20:00.000Z",
        attachments: [],
        senderprofile: { first_name: "Sam", last_name: "Manager", avatar_url: null },
      },
      {
        id: "shot-msg-peer-2",
        channel_id: CHANNEL_ID,
        sender_id: peerId,
        content: "Can you confirm the pastry count?",
        created_at: "2026-11-30T15:21:00.000Z",
        updated_at: "2026-11-30T15:21:00.000Z",
        attachments: [],
        senderprofile: { first_name: "Sam", last_name: "Manager", avatar_url: null },
      },
      {
        id: "shot-msg-3",
        channel_id: CHANNEL_ID,
        sender_id: userId,
        content: "Earlier shift handoff complete.",
        created_at: "2026-11-29T14:00:00.000Z",
        updated_at: "2026-11-30T14:00:00.000Z",
        attachments: [],
        senderprofile: viewerProfile,
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
  });
}