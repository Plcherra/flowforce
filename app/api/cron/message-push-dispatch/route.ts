import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../_server/supabaseAdmin";
import { createServerLogger } from "../../_server/utils/logger";
import { verifyCronRequest } from "@/lib/cron/verifyCron";
import { dispatchMessagePushOutbox } from "@/server/mobile/dispatchMessagePushOutbox";

const loggerScope = "cron-message-push-dispatch";

export const dynamic = "force-dynamic";

const toPlainHeaders = (headers: Headers) => {
  const plain: Record<string, string> = {};
  headers.forEach((value, key) => {
    plain[key] = value;
  });
  return plain;
};

async function handle(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  const logger = createServerLogger(loggerScope, {
    requestId,
    tags: ["cron", "push", "messages"],
  });
  const auth = verifyCronRequest(toPlainHeaders(request.headers));

  if (!auth.ok) {
    logger.warn("Cron authentication failed", {
      context: { reason: auth.reason },
    });
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  logger.info("Message push dispatch run started");

  try {
    const result = await dispatchMessagePushOutbox(supabaseAdmin);

    logger.info("Message push dispatch run finished", {
      context: result,
    });

    return NextResponse.json(result);
  } catch (error) {
    logger.error("Message push dispatch failed", { error });
    return NextResponse.json(
      { error: "dispatch_failed" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
