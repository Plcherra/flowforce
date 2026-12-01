import { GoogleAuth } from "google-auth-library";

const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

type CachedToken = {
  token: string;
  expiresAtMs: number;
  projectId: string;
};

let cached: CachedToken | null = null;

type ServiceAccountJson = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

function parseServiceAccount(): ServiceAccountJson {
  const raw = process.env.FCM_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) {
    throw new Error("FCM_SERVICE_ACCOUNT_JSON is not configured");
  }
  const parsed = JSON.parse(raw) as ServiceAccountJson;
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error("FCM_SERVICE_ACCOUNT_JSON is missing required fields");
  }
  return parsed;
}

export function isFcmV1Configured(): boolean {
  return Boolean(process.env.FCM_SERVICE_ACCOUNT_JSON?.trim());
}

export async function getFcmAccessToken(): Promise<{
  accessToken: string;
  projectId: string;
}> {
  const serviceAccount = parseServiceAccount();
  const now = Date.now();
  if (cached && cached.expiresAtMs - 60_000 > now) {
    return { accessToken: cached.token, projectId: cached.projectId };
  }

  const auth = new GoogleAuth({
    credentials: serviceAccount,
    scopes: [FCM_SCOPE],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  const accessToken =
    typeof tokenResponse === "string" ? tokenResponse : tokenResponse?.token;
  if (!accessToken) {
    throw new Error("Failed to obtain FCM access token");
  }

  cached = {
    token: accessToken,
    projectId: serviceAccount.project_id,
    expiresAtMs: now + 3_300_000,
  };

  return { accessToken, projectId: serviceAccount.project_id };
}