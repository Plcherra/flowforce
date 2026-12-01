import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { fulfillGetWithJson } from "./routeJson";
import { missingE2eEnv } from "./required-env";

const CHANNEL_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CHANNEL_NAME = "Mention screenshot chat";
const MEMBER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MEMBER_NAME = "Blair Bean";
const OUT_DIR = path.join(process.cwd(), "docs/plans/messages-mentions-screenshots");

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
});

test("capture mention picker and highlighted mention", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);
  await injectMentionFixture(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/app/messages?channel=${CHANNEL_ID}`);
  const composer = page.getByTestId("chat-composer");
  await expect(composer).toBeVisible();
  const textarea = composer.locator("textarea");
  await textarea.fill("@Bla");
  await expect(page.getByTestId("message-mention-picker-desktop")).toBeVisible();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-picker-desktop-1280.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await textarea.fill("@Bla");
  await expect(page.getByTestId("message-mention-picker-mobile")).toBeVisible();
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-picker-mobile-390.png"),
    fullPage: false,
  });

  await textarea.fill(`Please check this @[user:${MEMBER_ID}|${MEMBER_NAME}]`);
  await textarea.press("Enter");

  await expect(page.getByTestId("message-mention").first()).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: path.join(OUT_DIR, "messages-mention-highlight-bubble-1280.png"),
    fullPage: false,
  });
});

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;
  if (!email || !password) {
    throw new Error("TEST_USER_EMAIL and TEST_USER_PASSWORD required");
  }
  await page.goto("/auth");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/app/, { timeout: 60_000 });
}

async function injectMentionFixture(page: Page) {
  await page.route("**/rest/v1/message_channels*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    await fulfillGetWithJson(route, () => [
      {
        id: CHANNEL_ID,
        name: CHANNEL_NAME,
        type: "team",
        company_id: "1c000000-0000-4000-8000-000000000001",
        channel_members: [
          {
            user_id: MEMBER_ID,
            role: "member",
            first_name: "Blair",
            last_name: "Bean",
          },
        ],
      },
    ]);
  });

  await page.route("**/rest/v1/messages*", async (route) => {
    const method = route.request().method();
    if (method === "GET") {
      await fulfillGetWithJson(route, () => []);
      return;
    }
    if (method === "POST") {
      const body = route.request().postDataJSON() as {
        content?: string;
        mentions?: unknown;
      };
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            channel_id: CHANNEL_ID,
            content: body.content ?? "",
            mentions: body.mentions ?? [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            attachments: [],
            message_type: "text",
            senderprofile: {
              first_name: "You",
              last_name: "Viewer",
              avatar_url: null,
            },
          },
        ]),
      });
      return;
    }
    await route.continue();
  });
}