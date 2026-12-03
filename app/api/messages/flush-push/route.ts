import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../_server/supabaseAdmin";
import { createServerLogger } from "../../_server/utils/logger";
import { dispatchMessagePushOutbox } from "@/server/mobile/dispatchMessagePushOutbox";

export const dynamic = "force-dynamic";

const loggerScope = "message-push-flush";

function bearer(request: NextRequest): string | null {
  const header = request.headers.get("authorization") ?? "";
  return header.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;
}

export async function POST(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  const logger = createServerLogger(loggerScope, {
    requestId,
    tags: ["messages", "push"],
  });

  const token = bearer(request);
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: userResult, error: userError } =
    await supabaseAdmin.auth.getUser(token); // pragma: allowlist secret
  if (userError || !userResult?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let messageId = "";
  try {
    const body = (await request.json()) as { messageId?: string };
    messageId = body.messageId?.trim() ?? "";
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!messageId) {
    return NextResponse.json({ error: "message_id_required" }, { status: 400 });
  }

  const { data: messageRow, error: messageError } = await supabaseAdmin
    .from("messages")
    .select("id, sender_id")
    .eq("id", messageId)
    .maybeSingle();

  if (messageError) {
    logger.error("Message lookup failed", { error: messageError });
    return NextResponse.json({ error: "message_lookup_failed" }, { status: 500 });
  }

  if (!messageRow || messageRow.sender_id !== userResult.user.id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  try {
    const result = await dispatchMessagePushOutbox(supabaseAdmin, {
      messageId,
    });

    logger.info("Message push flush finished", { context: result });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    logger.error("Message push flush failed", { error });
    return NextResponse.json({ error: "flush_failed" }, { status: 500 });
  }
}