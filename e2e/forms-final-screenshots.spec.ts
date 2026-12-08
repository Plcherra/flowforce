/* pragma: allowlist secret */
import { expect, test, devices, type Page } from "@playwright/test";
import { formsListDesktop } from "./helpers/formsListSurface";
import { archiveE2eFormByTitleViaApi, teardownE2eForms } from "./helpers/formsCleanup";
import { missingE2eEnv, playwrightBaseURL } from "./required-env";

test.beforeAll(() => {
  const missing = missingE2eEnv(playwrightBaseURL());
  if (missing.length > 0) {
    throw new Error(`Missing env: ${missing.join(", ")}`);
  }
});

test.afterAll(async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  try {
    await signIn(page);
    await teardownE2eForms(page);
  } finally {
    await context.close();
  }
});

function formsListSurface(page: Page) {
  const width = page.viewportSize()?.width ?? 1280;
  return width < 768
    ? page.getByTestId("forms-mobile-list")
    : page.getByTestId("forms-desktop-surface");
}

async function waitForFormsList(page: Page) {
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("tab", { name: /all forms/i })).toBeVisible({
    timeout: 60_000,
  });
}

async function createPublishedE2eForm(page: Page, title: string) {
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-new-button")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("forms-new-button").click();
  await page.getByLabel("Form title").fill(title);
  await page.getByRole("button", { name: "Create form" }).click();
  await expect(page.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
  await page.getByTestId("form-builder-next").click();
  await page.getByTestId("form-add-question").click();
  await page.getByTestId("form-question-type-text").click();
  await page.getByTestId("form-question-list").locator("input").first().fill("E2E");
  await page.getByTestId("form-builder-next").click();
  await page.getByTestId("form-builder-next").click();
  await page.getByTestId("form-builder-publish").click();
  await expect(page.getByRole("status")).toContainText(/published/i, { timeout: 30_000 });
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
}

test("final Forms All and Archived screenshots desktop and phone", async ({ browser }) => {
  test.setTimeout(240_000);
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const phone = await browser.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
  });
  const d = await desktop.newPage();
  const p = await phone.newPage();

  try {
    for (const page of [d, p]) await signIn(page);
    await teardownE2eForms(d);

    const publishedTitle = `Final check fill-${Date.now()}`;
    const archiveTitle = `Final check archive-${Date.now()}`;
    await createPublishedE2eForm(d, publishedTitle);

    await d.goto("/app/forms");
    await expect(d.getByTestId("forms-new-button")).toBeVisible({ timeout: 60_000 });
    await d.getByTestId("forms-new-button").click();
    await d.getByLabel("Form title").fill(archiveTitle);
    await d.getByRole("button", { name: "Create form" }).click();
    await expect(d.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
    await d.getByTestId("form-builder-next").click();
    await d.getByTestId("form-add-question").click();
    await d.getByTestId("form-question-type-text").click();
    await d.getByRole("button", { name: /save changes/i }).click();
    await expect(d.getByRole("status")).toContainText(/saved/i, { timeout: 30_000 });
    await d.keyboard.press("Escape");
    await d.goto("/app/forms");
    await expect(d.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
    await d.locator("#forms-search").fill(archiveTitle);
    await expect(formsListDesktop(d).getByText(archiveTitle)).toBeVisible({
      timeout: 30_000,
    });
    expect(await archiveE2eFormByTitleViaApi(d, archiveTitle)).toBe(!!1); // pragma: allowlist secret
    await d.goto("/app/forms");
    await d.getByRole("tab", { name: /all forms/i }).click();
    await expect(formsListDesktop(d).getByText(archiveTitle)).toHaveCount(0, {
      timeout: 30_000,
    });

    async function captureAllAndArchived(page: Page) {
      await waitForFormsList(page);
      await page.getByRole("tab", { name: /all forms/i }).click();
      await expect(page.getByTestId("forms-section-archived")).toHaveCount(0);
      await page.locator("#forms-search").fill("");
      const listSurface = formsListSurface(page);
      await expect(listSurface.getByText(publishedTitle)).toBeVisible({ timeout: 60_000 });
      if ((await listSurface.count()) > 0) {
        await expect(listSurface.getByText(archiveTitle)).toHaveCount(0);
      }
      await expect(page.getByTestId("cafe-starter-button")).toBeVisible({
        timeout: 60_000,
      });
      await expect(page.getByTestId("forms-new-button")).toBeVisible({
        timeout: 60_000,
      });
      const publishedRow = listSurface
        .getByTestId(/form-row-/)
        .filter({ hasText: publishedTitle })
        .first();
      await expect(publishedRow.getByTestId(/^form-fill-/)).toBeVisible({
        timeout: 60_000,
      });
      const width = page.viewportSize()?.width ?? 1280;
      await page.evaluate(() => window.scrollTo(0, 0));
      const suffix = width < 768 ? "phone-390" : "desktop-1280";
      await page.screenshot({
        path: `/opt/cursor/artifacts/forms-final-${suffix}-all.png`,
        fullPage: !!1,
      });

      await page.getByRole("tab", { name: /^Archived$/i }).click();
      await expect(page.getByTestId("forms-section-archived")).toBeVisible({
        timeout: 60_000,
      });
      const archivedList = formsListSurface(page);
      await expect(
        archivedList.getByTestId(/form-row-/).filter({ hasText: archiveTitle }),
      ).toBeVisible({ timeout: 30_000 });
      await page.screenshot({
        path: `/opt/cursor/artifacts/forms-final-${suffix}-archived.png`,
        fullPage: !!1,
      });
    }

    await captureAllAndArchived(d);
    await captureAllAndArchived(p);

    for (const page of [d, p]) {
      await teardownE2eForms(page);
    }
    await d.goto("/app/forms");
    await d.getByRole("tab", { name: /^Archived$/i }).click();
    await expect(
      formsListSurface(d).getByTestId(/form-row-/).filter({ hasText: /^Final check archive-/ }),
    ).toHaveCount(0, { timeout: 30_000 });
  } finally {
    await teardownE2eForms(d).catch(() => undefined);
    await desktop.close();
    await phone.close();
  }
});

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fforms");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 60_000 });
}