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

test("row select checkbox does not open task details", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    window.localStorage.setItem("i18nextLng", "en");
  });
  await signIn(page);
  await page.goto("/app/tasks");
  await page.getByTestId("tasks-mode-all").click();
  await expect(page.getByTestId("tasks-list")).toBeVisible({ timeout: 30_000 });

  const openRowCount = await page
    .locator("[data-testid^='task-row-select-hit-']")
    .count();
  test.skip(openRowCount === 0, "No open tasks with a selection checkbox in this tenant.");

  const selectHit = page.locator("[data-testid^='task-row-select-hit-']").first();
  const testId = (await selectHit.getAttribute("data-testid")) ?? "";
  const taskId = testId.replace("task-row-select-hit-", "");
  const checkbox = page.getByTestId(`task-row-select-${taskId}`);

  await checkbox.click();
  await expect(page.getByTestId("task-details-dialog")).toHaveCount(0);

  const titleCell = page.getByRole("cell", { name: /^Open task /i }).first();
  await titleCell.click();
  await expect(page.getByTestId("task-details-dialog")).toBeVisible({
    timeout: 15_000,
  });
});