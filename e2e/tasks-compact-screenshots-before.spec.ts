import { expect, test, type Page } from "@playwright/test";
import { missingE2eEnv } from "./required-env";

const PRODUCTION = "https://www.flowforce.uk";

test.beforeAll(() => {
  const missing = missingE2eEnv();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See e2e/README.md.`);
  }
});

async function signIn(page: Page, baseUrl: string) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto(`${baseUrl}/auth?redirectTo=%2Fapp%2Ftasks`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 45_000 });
}

test("capture production tasks UI before screenshots", async ({ page }) => {
  test.skip(
    Boolean(process.env.CI),
    "Production before screenshots are captured locally for PR assets.",
  );
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await signIn(page, PRODUCTION);
  await page.goto(`${PRODUCTION}/app/tasks`);
  await page.getByTestId("tasks-mode-all").click();
  await expect(page.getByTestId("tasks-view-section")).toBeVisible({
    timeout: 45_000,
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-all-before-desktop-1280.png",
    fullPage: true,
  });

  const card = page.locator("[data-testid^='task-card-']").first();
  if (await card.isVisible()) {
    await card.click();
    await expect(page.getByTestId("task-details-dialog")).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/tasks-details-before-desktop-1280.png",
      fullPage: false,
    });
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "/opt/cursor/artifacts/tasks-all-before-phone-390.png",
    fullPage: true,
  });

  const mobileRow = page.locator("[data-testid^='task-mobile-row-']").first();
  const legacyCard = page.locator("[data-testid^='task-card-']").first();
  const target = (await mobileRow.isVisible()) ? mobileRow : legacyCard;
  if (await target.isVisible()) {
    await target.click();
    await expect(page.getByTestId("task-details-dialog")).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/tasks-details-before-phone-390.png",
      fullPage: false,
    });
  }
});