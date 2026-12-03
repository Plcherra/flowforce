import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export function flushMessagePushAfterSend(messageId: string): void {
  if (!messageId) return;

  void (async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return;

    try {
      const response = await fetch("/api/messages/flush-push", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messageId }),
      });
      if (!response.ok) {
        logger.warn("Message push flush returned non-OK status", {
          status: response.status,
          tags: ["messages", "push"],
        });
      }
    } catch (error) {
      logger.warn("Message push flush request failed", {
        error,
        tags: ["messages", "push"],
      });
    }
  })();
}