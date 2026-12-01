type FcmDispatchResult = {
  ok: boolean;
  status: number;
  body: string;
};

export async function sendFcmLegacyPush(input: {
  serverKey: string;
  token: string;
  title: string;
  body: string;
  data: Record<string, string>;
}): Promise<FcmDispatchResult> {
  const response = await fetch("https://fcm.googleapis.com/fcm/send", {
    method: "POST",
    headers: {
      Authorization: `key=${input.serverKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: input.token,
      notification: {
        title: input.title,
        body: input.body,
      },
      data: input.data,
      priority: "high",
    }),
  });

  const body = await response.text();
  return { ok: response.ok, status: response.status, body };
}