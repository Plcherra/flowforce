import { useTranslation } from "react-i18next";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useMessageTranslations } from "@/features/messages/hooks/useMessageTranslations";
import type { Message, ThreadMessage } from "@/types/messages";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/hooks/useCan";
import { cn } from "@/lib/utils";
import {
  safeArrayLength,
  safeArrayMap,
  asArray,
} from "@/utils/reactQueryTypes";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buildMessageLayoutMeta } from "./messageThreadLayout";
import { ChatMessageBubble } from "./ChatMessageBubble";
import { ChatDayDivider } from "./ChatDayDivider";
import {
  formatChatDayDividerLabel,
  localDayKeyFromIso,
} from "@/features/messages/chatTime";

interface MessagesListProps {
  messages: Message[];
  loading: boolean;
  loadingOlder?: boolean;
  hasMoreOlder?: boolean;
  onLoadOlder?: () => Promise<void>;
  onThreadMessage: (message: ThreadMessage) => void;
  viewerIds: string[];
  onDeleteMessage: (messageId: string) => Promise<void>;
  onUpdateMessage?: (messageId: string, content: string) => Promise<void>;
  channelMembers?: Array<{ user_id: string; last_read_at: string | null }>;
  allowThreadReplies?: boolean;
}

export function MessagesList({
  messages,
  loading,
  loadingOlder = false,
  hasMoreOlder = false,
  onLoadOlder,
  onThreadMessage,
  viewerIds,
  onDeleteMessage,
  onUpdateMessage,
  allowThreadReplies = false,
}: MessagesListProps) {
  const { t, i18n } = useTranslation();
  const { can } = useCan();
  const canModerateMessages = can("messages.manage");
  const messageSources = useMemo(
    () =>
      messages.map((message) => ({
        id: message.id,
        content: message.content,
        updated_at: message.updated_at,
      })),
    [messages],
  );
  const translations = useMessageTranslations(messageSources);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadOlderRef = useRef<HTMLDivElement>(null);
  const [messagePendingDelete, setMessagePendingDelete] =
    useState<Message | null>(null);
  const safeMessages = asArray(messages);
  const [deleting, setDeleting] = useState(false);
  const locale = i18n.resolvedLanguage || i18n.language;
  const dayDividerLabels = {
    today: t("messages.chatDayToday"),
    yesterday: t("messages.chatDayYesterday"),
  };

  const lastMessageId = safeMessages[safeArrayLength(safeMessages) - 1]?.id;
  useEffect(() => {
    if (!lastMessageId || loadingOlder) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lastMessageId, loadingOlder]);

  useEffect(() => {
    if (!hasMoreOlder || !onLoadOlder) return;
    const target = loadOlderRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && !loadingOlder) {
          void onLoadOlder();
        }
      },
      { root: null, threshold: 0.1 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMoreOlder, loadingOlder, onLoadOlder]);

  if (loading) {
    return (
      <ScrollArea
        className="flex-1 p-4"
        aria-label={t("messages.loadingConversationMessages")}
      >
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={`messages-skeleton-${index}`}
              className={cn("flex", index % 2 === 0 ? "justify-start" : "justify-end")}
            >
              <Skeleton className="h-12 w-40 rounded-2xl" />
            </div>
          ))}
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="min-h-0 flex-1 p-4" data-testid="chat-transcript">
      <div className="space-y-1" role="log" aria-live="polite">
        {hasMoreOlder ? (
          <div
            ref={loadOlderRef}
            className="mb-2 flex justify-center py-2"
            data-testid="chat-load-older-sentinel"
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={loadingOlder}
              onClick={() => onLoadOlder?.()}
            >
              {loadingOlder
                ? t("messages.loadingOlderMessages")
                : t("messages.loadOlderMessages")}
            </Button>
          </div>
        ) : null}
        {safeArrayLength(safeMessages) === 0 ? (
          <div className="py-8 text-center">
            <p className="text-muted-foreground">
              {t("messages.noMessagesYetBeTheFirstToSendOne")}
            </p>
          </div>
        ) : (
          safeArrayMap(safeMessages, (message, index) => {
            const previous = index > 0 ? safeMessages[index - 1] : null;
            const previousDay = localDayKeyFromIso(previous?.created_at);
            const messageDay = localDayKeyFromIso(message.created_at);
            const showDayDivider =
              Boolean(messageDay) &&
              (index === 0 || messageDay !== previousDay);
            const dividerLabel = showDayDivider
              ? formatChatDayDividerLabel(
                  message.created_at,
                  locale,
                  dayDividerLabels,
                )
              : "";
            return (
              <React.Fragment key={message.id}>
                {showDayDivider ? (
                  <ChatDayDivider label={dividerLabel} />
                ) : null}
                <ChatMessageBubble
                  message={message}
                  layout={buildMessageLayoutMeta(safeMessages, index, viewerIds)}
                  locale={locale}
                  translation={translations.get(message.id) ?? null}
                  canModerateMessages={canModerateMessages}
                  allowThreadReplies={allowThreadReplies}
                  onDeleteRequest={setMessagePendingDelete}
                  onThreadMessage={onThreadMessage}
                  onUpdateMessage={onUpdateMessage}
                />
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
        <AlertDialog
          open={Boolean(messagePendingDelete)}
          onOpenChange={(open) => !open && setMessagePendingDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("messages.deleteMessage")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("messages.thisWillPermanentlyDeleteYourMessageThisActionCannotBeUndone")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deleting}
                onClick={async () => {
                  if (!messagePendingDelete) return;
                  setDeleting(true);
                  try {
                    await onDeleteMessage(messagePendingDelete.id);
                  } finally {
                    setDeleting(false);
                    setMessagePendingDelete(null);
                  }
                }}
              >
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ScrollArea>
  );
}