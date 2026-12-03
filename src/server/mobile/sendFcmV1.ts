import { getFcmAccessToken } from "@/server/mobile/fcmAccessToken";

export type FcmV1SendResult = {
  ok: boolean;
  status: number;
  body: string;
  errorCode?: string;
  unregisterToken?: boolean;
};

function readErrorCode(body: string): string | undefined {
  try {
    const parsed = JSON.parse(body) as {
      error?: {
        details?: { errorCode?: string }[];
        status?: string;
      };
    };
    const detailCode = parsed.error?.details?.find((row) => row.errorCode)?.errorCode;
    if (detailCode) return detailCode;
    return parsed.error?.status;
  } catch {
    return undefined;
  }
}

export async function sendFcmV1Push(input: {
  token: string;
  title: string;
  body: string;
  data: Record<string, string>;
}): Promise<FcmV1SendResult> {
  const { accessToken, projectId } = await getFcmAccessToken();
  const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        token: input.token,
        notification: {
          title: input.title,
          body: input.body,
        },
        data: input.data,
        android: { priority: "HIGH" },
      },
    }),
  });

  const body = await response.text();
  const errorCode = readErrorCode(body);
  const unregisterToken =
    errorCode === "UNREGISTERED" ||
    errorCode === "INVALID_ARGUMENT" ||
    body.includes("NOT_FOUND");

  return {
    ok: response.ok,
    status: response.status,
    body,
    errorCode,
    unregisterToken,
  };
}