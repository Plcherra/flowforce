import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import type { Message } from "@/types/messages";
import { loadInsertedMessage } from "@/features/messages/api/insertedMessage";
import { messagesRepository } from "@/features/messages/api/messagesRepository";
import {
  MESSAGE_PAGE_SIZE,
  mergeMessagePages,
  sortMessagesChronologically,
} from "@/features/messages/api/listMessagesWindow";
import { useRealtime } from "@/hooks/useRealtime";
import { useRefreshWhileVisible } from "@/features/messages/hooks/useRefreshWhileVisible";
import { logger } from "@/utils/logger";
import { asArray, safeArrayLength } from "@/utils/reactQueryTypes";

export function useChannelMessages(channelId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const newestTimestampRef = useRef<string | null>(null);
  const loadGenerationRef = useRef(0);

  const syncNewestRef = useCallback((list: Message[]) => {
    if (safeArrayLength(list) === 0) {
      newestTimestampRef.current = null;
      return;
    }
    const last = list[list.length - 1];
    newestTimestampRef.current = last?.created_at ?? null;
  }, []);

  const fetchLatestWindow = useCallback(
    async (targetChannelId: string, silent = false) => {
      if (!user?.id) return;
      const generation = ++loadGenerationRef.current;
      if (!silent) setLoading(true);
      try {
        const data = await messagesRepository.listMessages(targetChannelId, user.id, {
          limit: MESSAGE_PAGE_SIZE,
        });
        if (generation !== loadGenerationRef.current) return;
        const window = sortMessagesChronologically(asArray(data));
        setMessages(window);
        setHasMoreOlder(window.length >= MESSAGE_PAGE_SIZE);
        syncNewestRef(window);
        setError(null);
      } catch (fetchError) {
        if (generation !== loadGenerationRef.current) return;
        const issue =
          fetchError instanceof Error
            ? fetchError
            : new Error("Error fetching messages");
        logger.error("Error fetching messages", {
          error: issue,
          tags: ["error"],
        });
        if (!silent) setError(issue);
      } finally {
        if (!silent && generation === loadGenerationRef.current) {
          setLoading(false);
        }
      }
    },
    [syncNewestRef, user?.id],
  );

  const fetchNewer = useCallback(
    async (targetChannelId: string) => {
      if (!user?.id || !newestTimestampRef.current) return;
      try {
        const data = await messagesRepository.listMessages(targetChannelId, user.id, {
          after: newestTimestampRef.current,
          limit: MESSAGE_PAGE_SIZE,
        });
        const incoming = asArray(data);
        if (incoming.length === 0) return;
        setMessages((prev) => {
          const merged = mergeMessagePages(asArray(prev), incoming);
          syncNewestRef(merged);
          return merged;
        });
      } catch (fetchError) {
        logger.error("Error fetching newer messages", {
          error: fetchError,
          tags: ["error", "messages"],
        });
      }
    },
    [syncNewestRef, user?.id],
  );

  const loadOlderMessages = useCallback(async () => {
    if (!channelId || !user?.id || loadingOlder || !hasMoreOlder) {
      return;
    }
    const oldest = messages[0]?.created_at;
    if (!oldest) return;
    setLoadingOlder(true);
    try {
      const data = await messagesRepository.listMessages(channelId, user.id, {
        before: oldest,
        limit: MESSAGE_PAGE_SIZE,
      });
      const batch = asArray(data);
      setHasMoreOlder(batch.length >= MESSAGE_PAGE_SIZE);
      if (batch.length > 0) {
        setMessages((prev) => mergeMessagePages(batch, asArray(prev)));
      }
      setError(null);
    } catch (fetchError) {
      const issue =
        fetchError instanceof Error
          ? fetchError
          : new Error("Error loading older messages");
      logger.error("Error loading older messages", {
        error: issue,
        tags: ["error"],
      });
      setError(issue);
    } finally {
      setLoadingOlder(false);
    }
  }, [channelId, hasMoreOlder, loadingOlder, messages, user?.id]);

  const appendMessage = useCallback(
    (message: Message) => {
      setMessages((prev) => {
        const merged = mergeMessagePages(asArray(prev), [message]);
        syncNewestRef(merged);
        return merged;
      });
    },
    [syncNewestRef],
  );

  const appendMessageRef = useRef(appendMessage);
  appendMessageRef.current = appendMessage;

  const refreshMessages = useCallback(() => {
    if (!channelId) return;
    void fetchLatestWindow(channelId, true);
  }, [channelId, fetchLatestWindow]);

  const { subscribed: messagesRealtimeSubscribed } = useRealtime({
    channel: channelId ? `messages:${channelId}` : "messages",
    events: channelId
      ? [
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `channel_id=eq.${channelId}`,
          },
        ]
      : [],
    enabled: Boolean(channelId && user?.id),
    onPayload: (payload) => {
      if (!channelId || payload.eventType !== "INSERT") return;
      const inserted = payload.new as { id?: string; channel_id?: string } | null;
      if (!inserted?.id || inserted.channel_id !== channelId) return;
      void loadInsertedMessage(inserted.id)
        .then((message) => {
          if (!message) return;
          appendMessageRef.current(message);
        })
        .catch((loadError) => {
          logger.error("Failed to load realtime message", {
            error: loadError,
            tags: ["error", "realtime"],
          });
          void fetchNewer(channelId);
        });
    },
  });

  useRefreshWhileVisible(Boolean(channelId && user?.id), refreshMessages, {
    realtimeSubscribed: messagesRealtimeSubscribed,
  });

  useEffect(() => {
    if (!channelId || !user?.id) {
      loadGenerationRef.current += 1;
      setLoading(false);
      setMessages([]);
      setError(null);
      newestTimestampRef.current = null;
      setHasMoreOlder(false);
      return;
    }

    newestTimestampRef.current = null;
    void fetchLatestWindow(channelId, false);
  }, [channelId, fetchLatestWindow, user?.id]);

  const clearError = useCallback(() => setError(null), []);

  return {
    messages: asArray(messages),
    loading,
    loadingOlder,
    hasMoreOlder,
    refetchMessages: () => {
      if (!channelId) return Promise.resolve();
      return fetchLatestWindow(channelId, false);
    },
    appendMessage,
    loadOlderMessages,
    messagesRealtimeSubscribed,
    error,
    clearError,
  };
}