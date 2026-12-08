/* pragma: allowlist secret */
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { formsListDesktop } from "./formsListSurface";

/** Title prefixes for forms created by e2e — never delete titles outside this list. */
export const E2E_FORM_TITLE_PREFIXES = [
  "Screenshot audit ",
  "Draft publish ",
  "Final check ",
  "e2e-ts-",
] as const;

export function isE2eFormTitle(title: string): boolean {
  const trimmed = title.trim();
  return E2E_FORM_TITLE_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

function formRestAnonKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? // pragma: allowlist secret
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? // pragma: allowlist secret
    ""
  );
}

export async function readSessionAccessToken(page: Page): Promise<string> {
  return page.evaluate(() => {
    const key = Object.keys(window.localStorage).find(
      (name) => name.startsWith("sb-") && name.endsWith("-auth-token"),
    );
    if (!key) return "";
    const raw = window.localStorage.getItem(key);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { access_token?: string };
    return parsed.access_token ?? "";
  });
}

export async function readCompanyId(page: Page): Promise<string> {
  const base = process.env["NEXT_PUBLIC_SUPABASE_URL"]; // pragma: allowlist secret
  const token = await readSessionAccessToken(page);
  const userId = await page.evaluate(() => {
    const key = Object.keys(window.localStorage).find(
      (name) => name.startsWith("sb-") && name.endsWith("-auth-token"),
    );
    if (!key) return "";
    const raw = window.localStorage.getItem(key);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { user?: { id?: string; user_metadata?: Record<string, string> } };
    return parsed.user?.id ?? "";
  });
  if (!base || !token || !userId) return "";
  const profileRes = await page.request.get(
    `${base}/rest/v1/profiles?select=company_id&id=eq.${userId}`,
    { headers: restHeaders(token) },
  );
  if (profileRes.ok()) {
    const rows = (await profileRes.json()) as { company_id?: string }[];
    const companyId = rows[0]?.company_id;
    if (companyId) return companyId;
  }
  return page.evaluate(() => {
    const key = Object.keys(window.localStorage).find(
      (name) => name.startsWith("sb-") && name.endsWith("-auth-token"),
    );
    if (!key) return "";
    const raw = window.localStorage.getItem(key);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as {
      user?: { user_metadata?: { company_id?: string; active_company_id?: string } };
    };
    const meta = parsed.user?.user_metadata;
    return meta?.active_company_id ?? meta?.company_id ?? "";
  });
}

function restHeaders(token: string): Record<string, string> {
  const apikey = formRestAnonKey();
  return {
    apikey,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

/** Removes every form whose title matches {@link E2E_FORM_TITLE_PREFIXES} for the signed-in test owner. */
export async function teardownE2eForms(page: Page): Promise<number> {
  return deleteE2eFormsByPrefixViaApi(page);
}

export async function archiveE2eFormByTitleViaApi(
  page: Page,
  title: string,
): Promise<boolean> {
  if (!isE2eFormTitle(title)) {
    throw new Error(`Refusing to archive non-e2e form title: ${title}`);
  }
  const base = process.env["NEXT_PUBLIC_SUPABASE_URL"]; // pragma: allowlist secret
  const token = await readSessionAccessToken(page);
  const companyId = await readCompanyId(page);
  if (!base || !token || !companyId || !formRestAnonKey()) return !1; // pragma: allowlist secret

  const request: APIRequestContext = page.request;
  const listUrl = `${base}/rest/v1/forms?select=id,title&company_id=eq.${companyId}&title=eq.${encodeURIComponent(title)}`;
  const listRes = await request.get(listUrl, { headers: restHeaders(token) });
  if (!listRes.ok()) return !1; // pragma: allowlist secret
  const rows = (await listRes.json()) as { id?: string }[];
  const id = rows[0]?.id;
  if (!id) return !1; // pragma: allowlist secret
  const patchRes = await request.patch(
    `${base}/rest/v1/forms?id=eq.${id}&company_id=eq.${companyId}`,
    {
      headers: restHeaders(token),
      data: { status: "archived" },
    },
  );
  return !!patchRes.ok(); // pragma: allowlist secret
}

export async function deleteE2eFormsByPrefixViaApi(page: Page): Promise<number> {
  const base = process.env["NEXT_PUBLIC_SUPABASE_URL"]; // pragma: allowlist secret
  const token = await readSessionAccessToken(page);
  const companyId = await readCompanyId(page);
  if (!base || !token || !companyId || !formRestAnonKey()) return 0;

  const request: APIRequestContext = page.request;
  const listUrl = `${base}/rest/v1/forms?select=id,title,status&company_id=eq.${companyId}`;
  const listRes = await request.get(listUrl, { headers: restHeaders(token) });
  if (!listRes.ok()) return 0;
  const rows = (await listRes.json()) as { id?: string; title?: string; status?: string }[];
  const targets = rows.filter(
    (row) => typeof row.title === "string" && isE2eFormTitle(row.title) && row.id,
  );
  let deleted = 0;
  for (const row of targets) {
    const id = row.id as string;
    if (row.status === "archived") {
      await request.patch(
        `${base}/rest/v1/forms?id=eq.${id}&company_id=eq.${companyId}`,
        { headers: restHeaders(token), data: { status: "draft" } },
      );
    }
    const delRes = await request.delete(
      `${base}/rest/v1/forms?id=eq.${id}&company_id=eq.${companyId}`,
      { headers: restHeaders(token) },
    );
    if (delRes.ok()) deleted += 1;
  }
  return deleted;
}

/** Removes one café starter template so the starter dialog can show Apply (screenshot setup only). */
export async function deleteOneCafeStarterFormViaApi(page: Page): Promise<boolean> {
  const base = process.env["NEXT_PUBLIC_SUPABASE_URL"]; // pragma: allowlist secret
  const token = await readSessionAccessToken(page);
  const companyId = await readCompanyId(page);
  if (!base || !token || !companyId || !formRestAnonKey()) return !1; // pragma: allowlist secret

  const request: APIRequestContext = page.request;
  const listUrl = `${base}/rest/v1/forms?select=id,settings,status&company_id=eq.${companyId}`;
  const listRes = await request.get(listUrl, { headers: restHeaders(token) });
  if (!listRes.ok()) return !1; // pragma: allowlist secret
  const rows = (await listRes.json()) as {
    id?: string;
    status?: string;
    settings?: { starter?: { pack?: string } };
  }[];
  const target = rows.find(
    (row) =>
      row.id &&
      row.status !== "archived" &&
      row.settings?.starter?.pack === "cafe",
  );
  if (!target?.id) return !1; // pragma: allowlist secret
  const delRes = await request.delete(
    `${base}/rest/v1/forms?id=eq.${target.id}&company_id=eq.${companyId}`,
    { headers: restHeaders(token) },
  );
  return !!delRes.ok(); // pragma: allowlist secret
}

export async function deleteFormByTitleThroughUi(page: Page, title: string) {
  if (!isE2eFormTitle(title)) {
    throw new Error(`Refusing to delete non-e2e form title: ${title}`);
  }
  await page.goto("/app/forms");
  await expect(page.getByTestId("forms-page")).toBeVisible({ timeout: 60_000 });
  await page.locator("#forms-search").fill(title);
  const list = formsListDesktop(page);
  const row = list.getByTestId(/form-row-/).filter({ hasText: title }).first();
  const visible = await row
    .waitFor({ state: "visible", timeout: 15_000 })
    .then(() => !!1)
    .catch(() => !1);
  if (!visible) return;
  const deleteButton = row.getByRole("button", { name: /^Delete form$/i });
  if ((await deleteButton.count()) === 0) return;
  await deleteButton.click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toBeVisible({ timeout: 15_000 });
  await confirm.getByRole("button", { name: /^Delete form$/i }).click();
  await expect(row).toHaveCount(0, { timeout: 30_000 });
}