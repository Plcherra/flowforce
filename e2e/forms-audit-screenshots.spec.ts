/* pragma: allowlist secret */
import { expect, test, devices, type Page } from "@playwright/test";
import { formsListDesktop, formsListMobile } from "./helpers/formsListSurface";
import {
  deleteFormByTitleThroughUi,
  teardownE2eForms,
} from "./helpers/formsCleanup";
import { missingE2eEnv, playwrightBaseURL } from "./required-env";

test.beforeAll(() => {
  const missing = missingE2eEnv(playwrightBaseURL());
  if (missing.length > 0) {
    throw new Error(`Missing env: ${missing.join(", ")}`);
  }
});

test.afterAll(async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  try {
    await signIn(page);
    await teardownE2eForms(page);
  } finally {
    await context.close();
  }
});

async function captureReadinessAndCafeStarter(
  page: Page,
  readinessPath: string,
  cafePath: string,
) {
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  const readiness = page.getByTestId("forms-readiness-panel");
  await expect(readiness).toBeVisible({ timeout: 60_000 });
  await expect(readiness.locator("dl")).toBeVisible({ timeout: 60_000 });
  await expect(readiness).not.toContainText("…", { timeout: 60_000 });
  await readiness.screenshot({ path: readinessPath });
  const starter = page.getByTestId("cafe-starter-button");
  if (await starter.isVisible()) {
    await starter.click();
    const dialog = page.getByTestId("cafe-starter-dialog");
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByTestId("cafe-list-opening")).toBeVisible({ timeout: 15_000 });
    await expect(
      dialog.getByTestId("cafe-starter-apply").or(dialog.getByTestId("cafe-starter-done")),
    ).toBeVisible({ timeout: 15_000 });
    await dialog.screenshot({ path: cafePath });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 15_000 });
  }
}

test("capture forms audit screenshots desktop and phone", async ({ browser }) => {
  test.setTimeout(300_000);
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const phone = await browser.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
  });
  const d = await desktop.newPage();
  const p = await phone.newPage();
  for (const page of [d, p]) await signIn(page);
  await teardownE2eForms(d);
  await d.reload();

  try {

  const polishDraftTitle = `Draft publish polish-list-${Date.now()}`;
  await d.goto("/app/forms");
  await expect(d.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  await d.getByTestId("forms-new-button").click();
  await d.getByLabel("Form title").fill(polishDraftTitle);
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

  const polishPublishedTitle = `Screenshot audit polish-fill-${Date.now()}`;
  await d.getByTestId("forms-new-button").click();
  await d.getByLabel("Form title").fill(polishPublishedTitle);
  await d.getByRole("button", { name: "Create form" }).click();
  await expect(d.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-add-question").click();
  await d.getByTestId("form-question-type-text").click();
  await d.getByTestId("form-question-list").locator("input").first().fill("Audit note");
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-publish").click();
  await expect(d.getByRole("status")).toContainText(/published/i, { timeout: 30_000 });

  await d.goto("/app/forms");
  await d.getByRole("tab", { name: /all forms/i }).click();
  await expect(d.getByRole("heading", { name: /archived forms/i })).toHaveCount(0);
  await expect(formsListDesktop(d).getByText(polishDraftTitle)).toBeVisible({
    timeout: 30_000,
  });
  await expect(formsListDesktop(d).getByText(polishPublishedTitle)).toBeVisible({
    timeout: 30_000,
  });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-polish-desktop-1280-list.png",
    fullPage: !!1,
  });

  await p.goto("/app/forms");
  await expect(p.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  const mobileList = p.getByTestId("forms-mobile-list");
  await expect(mobileList).toBeVisible({ timeout: 60_000 });
  await expect(mobileList.getByText(polishDraftTitle)).toBeVisible({ timeout: 30_000 });
  await expect(mobileList.getByText(polishPublishedTitle)).toBeVisible({ timeout: 30_000 });
  await expect(p.getByTestId("cafe-starter-button")).toBeVisible();
  await expect(p.getByTestId("forms-new-button")).toBeVisible();
  await expect(mobileList.getByTestId(/^form-fill-/).first()).toBeVisible({ timeout: 30_000 });
  await p.screenshot({
    path: "/opt/cursor/artifacts/forms-polish-phone-390-list.png",
    fullPage: !!1,
  });

  await captureReadinessAndCafeStarter(
    d,
    "/opt/cursor/artifacts/forms-polish-desktop-1280-readiness.png",
    "/opt/cursor/artifacts/forms-polish-desktop-1280-cafe-starter.png",
  );
  await captureReadinessAndCafeStarter(
    p,
    "/opt/cursor/artifacts/forms-polish-phone-390-readiness.png",
    "/opt/cursor/artifacts/forms-polish-phone-390-cafe-starter.png",
  );

  await capture(d, "forms-fix-desktop-1280-list.png", async (page) => {
    await page.goto("/app/forms");
    await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  });

  const shotTitle = `Screenshot audit ${Date.now()}`;
  await d.getByTestId("forms-new-button").click();
  await d.getByLabel("Form title").fill(shotTitle);
  await d.getByRole("button", { name: "Create form" }).click();
  await expect(d.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });

  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-add-question").click();
  await expect(d.getByTestId("form-question-type-text")).toBeVisible({ timeout: 15_000 });
  const picker = d.getByTestId("form-question-picker");
  await expect(picker).toBeVisible();
  await expect(picker).not.toContainText("{{");
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-builder-field-picker.png",
    fullPage: !!1,
  });
  await d.getByTestId("form-question-type-text").click();
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-builder.png",
    fullPage: !!1,
  });

  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-publish").click();
  await expect(d.getByRole("status")).toContainText(/published/i, { timeout: 30_000 });

  await d.goto("/app/forms");
  await d.locator("#forms-search").fill(shotTitle);
  await formsListDesktop(d).getByTestId(/form-fill-/).first().click();
  await expect(d.getByTestId("form-fill-list")).toBeVisible({ timeout: 45_000 });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-fill-generic.png",
    fullPage: !!1,
  });

  await d.getByTestId("form-fill-list").locator("input").first().fill("ok");
  await d.getByRole("button", { name: "Submit form" }).click();
  await expect(d.getByRole("status")).toContainText(/response submitted/i, {
    timeout: 45_000,
  });

  await openFormSubmissions(d, shotTitle);
  await expect(d.getByTestId("form-submissions-list")).toBeVisible({
    timeout: 90_000,
  });
  await d.getByTestId("form-submissions-dialog").screenshot({
    path: "/opt/cursor/artifacts/forms-polish-desktop-1280-submissions-dialog.png",
  });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-submission-date.png",
    fullPage: !!1,
  });
  const desktopBody = (await d.getByTestId("form-submissions-list").textContent()) ?? "";
  expect(desktopBody).not.toMatch(/1970/);

  await openFormSubmissions(p, shotTitle);
  await expect(p.getByTestId("form-submissions-list")).toBeVisible({
    timeout: 90_000,
  });
  await expect(p.getByTestId("form-submissions-export")).toBeVisible();
  await p.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-phone-390-submissions-header.png",
    fullPage: !!1,
  });
  const phoneBody = (await p.getByTestId("form-submissions-list").textContent()) ?? "";
  expect(phoneBody).not.toMatch(/1970/);

  await d.keyboard.press("Escape");
  await d.locator("#forms-search").fill(shotTitle);
  await d.getByRole("button", { name: "Delete form" }).first().click();
  await expect(d.getByRole("alertdialog")).toBeVisible();
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-delete-confirm.png",
    fullPage: !!1,
  });
  await d.getByRole("button", { name: "Cancel" }).click();

  const draftTitle = `Draft publish ${Date.now()}`;
  await d.getByTestId("forms-new-button").click();
  await d.getByLabel("Form title").fill(draftTitle);
  await d.getByRole("button", { name: "Create form" }).click();
  await expect(d.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-add-question").click();
  await d.getByTestId("form-question-type-text").click();
  await d.getByRole("button", { name: /save changes/i }).click();
  await expect(d.getByRole("status")).toContainText(/saved/i, { timeout: 30_000 });

  await capture(p, "forms-fix-phone-390-list.png", async (page) => {
    await page.goto("/app/forms");
    await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("tab", { name: /all forms/i })).toBeVisible();
    const mobileList = page.getByTestId("forms-mobile-list");
    await expect(mobileList).toBeVisible({ timeout: 90_000 });
    await expect(mobileList.getByText(shotTitle)).toBeVisible({ timeout: 30_000 });
    await expect(mobileList.getByText(draftTitle)).toBeVisible({ timeout: 30_000 });
    const mobile = formsListMobile(page);
    await expect(mobile.getByTestId(/^form-fill-/).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(mobile.getByTestId(/^form-edit-/).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  await d.goto("/app/forms");
  await d.getByRole("tab", { name: /drafts/i }).click();
  await d.locator("#forms-search").fill(draftTitle);
  const draftRow = formsListDesktop(d).getByTestId(/form-row-/).first();
  await expect(draftRow).toBeVisible({ timeout: 30_000 });
  await draftRow.getByRole("button", { name: /^Publish$/i }).click();
  await expect(d.getByRole("alertdialog")).toBeVisible();
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-publish-confirm.png",
    fullPage: !!1,
  });

  await deleteFormByTitleThroughUi(d, shotTitle);
  await deleteFormByTitleThroughUi(d, draftTitle);
  await teardownE2eForms(d);
  } finally {
    await teardownE2eForms(d).catch(() => undefined);
    await desktop.close();
    await phone.close();
  }
});

async function capture(
  page: Page,
  name: string,
  fn: (page: Page) => Promise<void>,
) {
  await fn(page);
  await page.screenshot({ path: `/opt/cursor/artifacts/${name}`, fullPage: !!1 });
}

async function openFormSubmissions(page: Page, title: string) {
  await page.goto("/app/forms");
  await page.locator("#forms-search").fill(title);
  const isPhone = Boolean(page.viewportSize() && page.viewportSize()!.width < 768);
  const surface = isPhone ? formsListMobile(page) : formsListDesktop(page);
  const row = surface.getByTestId(/form-row-/).first();
  await expect(row).toBeVisible({ timeout: 45_000 });
  if (isPhone) {
    await row.getByLabel(/more form actions/i).click();
    await page
      .getByRole("menuitem", { name: /view submissions/i })
      .click({ timeout: 15_000 });
  } else {
    await surface.getByTestId(/form-submissions-/).first().click();
  }
  await expect(page.getByTestId("form-submissions-dialog")).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/loading submissions/i)).toBeHidden({ timeout: 90_000 });
}

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fforms");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 60_000 });
}