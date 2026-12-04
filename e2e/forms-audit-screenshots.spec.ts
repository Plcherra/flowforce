import { expect, test, type Page } from "@playwright/test";
import { missingE2eEnv, playwrightBaseURL } from "./required-env";

test.beforeAll(() => {
  const missing = missingE2eEnv(playwrightBaseURL());
  if (missing.length > 0) {
    throw new Error(`Missing env: ${missing.join(", ")}`);
  }
});

test("capture forms audit screenshots desktop and phone", async ({ browser }) => {
  test.setTimeout(300_000);
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  const d = await desktop.newPage();
  const p = await phone.newPage();
  for (const page of [d, p]) await signIn(page);

  await capture(d, "forms-fix-desktop-1280-list.png", async (page) => {
    await page.goto("/app/forms");
    await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  });
  await capture(p, "forms-fix-phone-390-list.png", async (page) => {
    await page.goto("/app/forms");
    await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  });
  await capture(p, "forms-fix-phone-390-readiness.png", async (page) => {
    await page.goto("/app/forms");
    const panel = page.getByTestId("forms-readiness-panel");
    await expect(panel).toBeVisible({ timeout: 60_000 });
    await panel.scrollIntoViewIfNeeded();
  });

  const shotTitle = `Screenshot audit ${Date.now()}`;
  await d.getByTestId("forms-new-button").click();
  await d.getByLabel("Form title").fill(shotTitle);
  await d.getByRole("button", { name: "Create form" }).click();
  await expect(d.getByTestId("form-builder")).toBeVisible({ timeout: 45_000 });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-builder.png",
    fullPage: true,
  });

  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-add-question").click();
  await d.getByTestId("form-question-type-text").click();
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-next").click();
  await d.getByTestId("form-builder-publish").click();
  await expect(d.getByRole("status")).toContainText(/published/i, { timeout: 30_000 });

  await d.goto("/app/forms");
  await d.locator("#forms-search").fill(shotTitle);
  await d.getByTestId(/form-fill-/).first().click();
  await expect(d.getByTestId("form-fill-list")).toBeVisible({ timeout: 45_000 });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-fill-generic.png",
    fullPage: true,
  });

  await d.getByTestId("form-fill-list").locator("input").first().fill("ok");
  await d.getByRole("button", { name: "Submit form" }).click();
  await expect(d.getByRole("status")).toContainText(/response submitted/i, {
    timeout: 45_000,
  });
  await d.goto("/app/forms");
  await openFormSubmissions(d, shotTitle);
  await expect(d.getByTestId("form-submissions-dialog")).toBeVisible({
    timeout: 30_000,
  });
  await expect(d.getByTestId("form-submissions-list")).toBeVisible({
    timeout: 90_000,
  });
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-submission-date.png",
    fullPage: true,
  });
  const text = (await d.getByTestId("form-submissions-list").textContent()) ?? "";
  expect(text).not.toMatch(/1970/);

  await p.goto("/app/forms");
  await openFormSubmissions(p, shotTitle);
  await p.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-phone-390-submissions-header.png",
    fullPage: true,
  });

  await d.keyboard.press("Escape");
  await d.locator("#forms-search").fill(shotTitle);
  await d.getByRole("button", { name: "Delete form" }).first().click();
  await expect(d.getByRole("alertdialog")).toBeVisible();
  await d.screenshot({
    path: "/opt/cursor/artifacts/forms-fix-desktop-1280-delete-confirm.png",
    fullPage: true,
  });

  await desktop.close();
  await phone.close();
});

async function capture(
  page: Page,
  name: string,
  fn: (page: Page) => Promise<void>,
) {
  await fn(page);
  await page.screenshot({ path: `/opt/cursor/artifacts/${name}`, fullPage: true });
}

async function openFormSubmissions(page: Page, title: string) {
  await page.locator("#forms-search").fill(title);
  const row = page.getByTestId(/form-row-/).first();
  await expect(row).toBeVisible({ timeout: 45_000 });
  const submissions = page.getByTestId(/form-submissions-/).first();
  if (await submissions.isVisible()) {
    await submissions.click();
  } else {
    await row.getByLabel(/more form actions/i).click();
    await submissions.click();
  }
  await expect(page.getByTestId("form-submissions-dialog")).toBeVisible({
    timeout: 30_000,
  });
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