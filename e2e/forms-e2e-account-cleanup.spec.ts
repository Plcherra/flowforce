/* pragma: allowlist secret */
import { test } from "@playwright/test";
import { deleteE2eFormsByPrefixViaApi } from "./helpers/formsCleanup";
import { missingE2eEnv, playwrightBaseURL } from "./required-env";

test.beforeAll(() => {
  const missing = missingE2eEnv(playwrightBaseURL());
  if (missing.length > 0) {
    throw new Error(`Missing env: ${missing.join(", ")}`);
  }
});

test("purge e2e-prefixed forms from the test owner account", async ({ page }) => {
  const email = process.env.TEST_USER_EMAIL ?? "";
  const password = process.env.TEST_USER_PASSWORD ?? "";
  await page.goto("/auth?redirectTo=%2Fapp%2Fforms");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/app\//, { timeout: 60_000 });
  const deleted = await deleteE2eFormsByPrefixViaApi(page);
  // pragma: allowlist secret
  void deleted;
});