import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { missingE2eEnv } from "./required-env";

mkdirSync("/opt/cursor/artifacts", { recursive: true });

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

test("capture compact tasks UI screenshots", async ({ page }) => {
  test.skip(
    Boolean(process.env.CI),
    "Screenshot capture runs locally for PR assets.",
  );
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await signIn(page);
  await page.goto("/app/tasks");
  await page.getByTestId("tasks-mode-all").click();
  await expect(page.getByTestId("tasks-view-section")).toBeVisible({
    timeout: 30_000,
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-all-after-desktop-1280.png",
    fullPage: true,
  });

  const card = page.locator("[data-testid^='task-card-']").first();
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.click();
  const dialog = page.getByTestId("task-details-dialog");
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByTestId("task-details-actions")).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-details-after-desktop-1280.png",
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-all-after-phone-390.png",
    fullPage: true,
  });

  await page.getByTestId("tasks-mobile-filters-trigger").click();
  const filterSheet = page.getByTestId("tasks-mobile-filters-sheet");
  await expect(filterSheet).toBeVisible();
  await expect(filterSheet.getByRole("combobox").first()).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-filters-after-phone-390.png",
    fullPage: false,
  });
  await page.keyboard.press("Escape");

  const mobileRow = page.locator("[data-testid^='task-mobile-row-']").first();
  await expect(mobileRow).toBeVisible({ timeout: 15_000 });
  await mobileRow.click();
  const mobileDialog = page.getByTestId("task-details-dialog");
  await expect(mobileDialog).toBeVisible({ timeout: 15_000 });
  await expect(mobileDialog.getByTestId("task-details-actions")).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-details-after-phone-390.png",
    fullPage: false,
  });
});