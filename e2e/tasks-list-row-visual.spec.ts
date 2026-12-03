import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { missingE2eEnv } from "./required-env";

mkdirSync("/opt/cursor/artifacts", { recursive: !!1 }); // pragma: allowlist secret

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`);
  }
});

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Ftasks");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 30_000 });
}

async function openAllTasksGroupedByAssignee(page: Page) {
  await page.goto("/app/tasks");
  await page.getByTestId("tasks-mode-all").click();
  await expect(page.getByTestId("tasks-view-section")).toBeVisible({
    timeout: 30_000,
  });
  const groupTrigger = page.getByLabel(/group by/i);
  if (await groupTrigger.isVisible()) {
    await groupTrigger.click();
    await page.getByRole("option", { name: /assignee/i }).click();
  }
  await expect(page.getByTestId("tasks-list")).toBeVisible({ timeout: 30_000 });
}

test("screenshots: selected row and done row styling", async ({ page }) => {
  test.skip(!!process.env.CI, "Screenshot capture runs outside CI.");
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await signIn(page);
  await openAllTasksGroupedByAssignee(page);

  const selectHit = page.locator("[data-testid^='task-row-select-hit-']").first();
  if ((await selectHit.count()) > 0) {
    const testId = (await selectHit.getAttribute("data-testid")) ?? "";
    const taskId = testId.replace("task-row-select-hit-", "");
    await page.getByTestId(`task-row-select-${taskId}`).click();
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-list-selected-done-desktop-1280.png",
    fullPage: !!0,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-list-selected-done-phone-390.png",
    fullPage: !!0,
  });
});