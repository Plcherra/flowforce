import { expect, test, type Page } from "@playwright/test";
import { formsListDesktop } from "./helpers/formsListSurface";
import {
  deleteE2eFormsByPrefixViaApi,
  deleteFormByTitleThroughUi,
} from "./helpers/formsCleanup";
import { missingE2eEnv, playwrightBaseURL } from "./required-env";

const runTitle = `e2e-ts-${Date.now()}`;

test.beforeAll(() => {
  const missing = missingE2eEnv(playwrightBaseURL());
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
});

test.afterEach(async ({ page }) => {
  await deleteFormByTitleThroughUi(page, runTitle).catch(() => undefined);
  await deleteE2eFormsByPrefixViaApi(page);
});

test("submission stores a real submitted_at visible in the dialog", async ({ page }) => {
  test.setTimeout(300_000);
  await signIn(page);
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 30_000 });

  await page.getByTestId("forms-new-button").click();
  await page.getByLabel("Form title").fill(runTitle);
  await page.getByRole("button", { name: "Create form" }).click();
  await expect(page.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
  await page.getByTestId("form-builder-next").click();
  await expect(page.getByTestId("form-questions-empty")).toBeVisible({ timeout: 20_000 });

  await page.getByTestId("form-add-question").click();
  await page.getByTestId("form-question-type-text").click();
  await page.getByTestId("form-question-list").locator("input").first().fill("Audit note");
  await page.getByTestId("form-builder-next").click();
  await page.getByTestId("form-builder-next").click();
  await page.getByTestId("form-builder-publish").click();
  await expect(page.getByRole("status")).toContainText(/published/i, {
    timeout: 30_000,
  });

  await page.locator("#forms-search").fill(runTitle);
  const list = formsListDesktop(page);
  const row = list.getByTestId(/form-row-/).first();
  await expect(row).toBeVisible({ timeout: 30_000 });
  await row.getByTestId(/form-fill-/).click();

  await expect(page.getByTestId("form-fill-list")).toBeVisible({ timeout: 45_000 });
  await page.getByTestId("form-fill-list").locator("input").first().fill("timestamp check");
  await page.getByRole("button", { name: "Submit form" }).click();
  await expect(page.getByRole("status")).toContainText(/response submitted/i, {
    timeout: 30_000,
  });

  await page.locator("#forms-search").fill(runTitle);
  await formsListDesktop(page)
    .getByRole("button", { name: "View submissions" })
    .first()
    .click();
  await expect(page.getByTestId("form-submissions-dialog")).toBeVisible({
    timeout: 30_000,
  });
  const body = await page.getByTestId("form-submissions-list").textContent();
  expect(body ?? "").not.toMatch(/1970/);

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("form-submissions-dialog")).toBeHidden({
    timeout: 15_000,
  });
  await page.getByRole("button", { name: "Delete form" }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete form" }).click();
});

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