import { expect, test, type Page } from "@playwright/test";
import { missingE2eEnv } from "./required-env";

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
  if (await card.isVisible()) {
    await card.click();
    await expect(page.getByTestId("task-details-dialog")).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/tasks-details-after-desktop-1280.png",
      fullPage: false,
    });
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-all-after-phone-390.png",
    fullPage: true,
  });

  const mobileRow = page.locator("[data-testid^='task-mobile-row-']").first();
  if (await mobileRow.isVisible()) {
    await mobileRow.click();
    await expect(page.getByTestId("task-details-dialog")).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/tasks-details-after-phone-390.png",
      fullPage: false,
    });
  }
});