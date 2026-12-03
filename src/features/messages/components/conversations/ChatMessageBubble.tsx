import { useTranslation } from "react-i18next";
import React, { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import {
  MessageReactions,
  type MessageReactionsHandle,
} from "./MessageReactions";
import { MessageAttachments } from "./MessageAttachments";
import { MessageBody } from "@/features/messages/components/conversations/MessageBody";
import { MessageEditDialog } from "./MessageEditDialog";
import { MessageBubbleMobileActionSheet } from "./MessageBubbleMobileActionSheet";
import { ChatListAvatar } from "@/features/messages/components/chatListAvatar";
import {
  messageToThreadMessage,
  normalizeMessageAttachments,
  senderDisplayName,
} from "@/features/messages/threadReplies";
import { formatChatBubbleTime } from "@/features/messages/chatTime";
import type { Message, ThreadMessage } from "@/types/messages";
import type { MessageTranslation } from "@/features/messages/messageContent";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import type { MessageLayoutMeta } from "./messageThreadLayout";

interface ChatMessageBubbleProps {
  message: Message;
  layout: MessageLayoutMeta;
  locale: string;
  translation: MessageTranslation | null;
  canModerateMessages: boolean;
  allowThreadReplies?: boolean;
  onDeleteRequest: (message: Message) => void;
  onThreadMessage?: (message: ThreadMessage) => void;
  onUpdateMessage?: (messageId: string, content: string) => Promise<void>;
}

const LONG_PRESS_MS = 450;

export function ChatMessageBubble({
  message,
  layout,
  locale,
  translation,
  canModerateMessages,
  allowThreadReplies = false,
  onDeleteRequest,
  onThreadMessage,
  onUpdateMessage,
}: ChatMessageBubbleProps) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const senderProfile = message.senderprofile ?? {
    first_name: "",
    last_name: "",
    avatar_url: null,
  };
  const displayName = senderDisplayName(senderProfile, t("messages.teamMember"));
  const initials =
    `${senderProfile.first_name?.charAt(0) ?? ""}${senderProfile.last_name?.charAt(0) ?? ""}`.trim() ||
    displayName.charAt(0).toUpperCase() ||
    "U";
  const { mine } = layout;
  const timestamp = formatChatBubbleTime(message.created_at, locale);
  const attachments = normalizeMessageAttachments(message.attachments);
  const canDelete = mine || canModerateMessages;
  const canEdit = mine && Boolean(onUpdateMessage);
  const canThread = allowThreadReplies && Boolean(onThreadMessage);
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const reactionsRef = useRef<MessageReactionsHandle | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const openThread = useCallback(() => {
    if (!onThreadMessage) return;
    onThreadMessage(messageToThreadMessage(message, displayName));
  }, [displayName, message, onThreadMessage]);

  const saveEdit = useCallback(
    async (content: string) => {
      if (!onUpdateMessage) return;
      setSavingEdit(true);
      try {
        await onUpdateMessage(message.id, content);
        setEditing(false);
      } finally {
        setSavingEdit(false);
      }
    },
    [message.id, onUpdateMessage],
  );

  const showDesktopActions = !isMobile && (canThread || canEdit || canDelete);

  return (
    <>
      <div
        data-testid="chat-bubble"
        data-own={mine ? "true" : "false"}
        className={cn(
          "group/message flex w-full",
          mine ? "justify-end" : "justify-start",
          layout.isGroupedWithPrevious ? "mt-0.5" : "mt-2",
        )}
        onTouchStart={
          isMobile
            ? () => {
                clearLongPress();
                longPressTimerRef.current = window.setTimeout(() => {
                  setMobileSheetOpen(true);
                }, LONG_PRESS_MS);
              }
            : undefined
        }
        onTouchEnd={isMobile ? clearLongPress : undefined}
        onTouchCancel={isMobile ? clearLongPress : undefined}
        onContextMenu={
          isMobile
            ? (event) => {
                event.preventDefault();
                setMobileSheetOpen(true);
              }
            : undefined
        }
      >
        <div
          className={cn(
            "flex max-w-[min(85%,28rem)] items-end gap-2 sm:max-w-[min(75%,32rem)]",
            mine ? "flex-row-reverse" : "flex-row",
          )}
        >
          {!mine && layout.showAvatarColumn ? (
            <ChatListAvatar
              initials={initials}
              avatarUrl={senderProfile.avatar_url}
              className={layout.isGroupedWithPrevious ? "invisible" : undefined}
            />
          ) : !mine ? (
            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
          ) : null}

          <div
            className={cn(
              "relative min-w-0 rounded-2xl px-3 py-2 text-sm shadow-sm",
              mine
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground",
              layout.isGroupedWithPrevious && !mine ? "rounded-tl-md" : null,
              layout.isGroupedWithPrevious && mine ? "rounded-tr-md" : null,
            )}
          >
            {layout.showSenderHeader ? (
              <p className="mb-1 text-xs font-medium">{displayName}</p>
            ) : null}
            <MessageBody
              content={message.content}
              translation={translation}
              isOwnBubble={mine}
              className={cn(
                "whitespace-pre-wrap break-words text-sm",
                mine ? "text-primary-foreground" : "text-foreground",
              )}
            />
            {attachments.length > 0 ? (
              <MessageAttachments attachments={attachments} readOnly />
            ) : null}
            <div
              className={cn(
                "mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] leading-none",
                mine ? "justify-end text-primary-foreground/80" : "text-muted-foreground",
              )}
            >
              <MessageReactions
                ref={reactionsRef}
                messageId={message.id}
                revealOnInteraction={!isMobile}
                hideAddControl={isMobile}
              />
              {timestamp ? (
                <time dateTime={message.created_at} className="tabular-nums">
                  {timestamp}
                </time>
              ) : null}
              {message.edited_at ? <span>{t("messages.edited")}</span> : null}
              {showDesktopActions && canThread ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-6 gap-1 px-1.5 text-[11px] opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100",
                    mine &&
                      "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground",
                  )}
                  data-testid="chat-thread-reply"
                  onClick={openThread}
                >
                  <MessageSquare className="h-3 w-3" aria-hidden />
                  <span>{t("messages.thread")}</span>
                </Button>
              ) : null}
              {showDesktopActions && canEdit ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-6 w-6 p-0 opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100",
                    mine &&
                      "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground",
                  )}
                  data-testid="chat-edit"
                  aria-label={t("messages.editMessage")}
                  onClick={() => setEditing(true)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              ) : null}
              {showDesktopActions && canDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-6 w-6 p-0 opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100",
                    mine &&
                      "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground",
                  )}
                  data-testid="chat-delete"
                  aria-label={t("messages.deleteMessage")}
                  onClick={() => onDeleteRequest(message)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {isMobile ? (
        <MessageBubbleMobileActionSheet
          open={mobileSheetOpen}
          onOpenChange={setMobileSheetOpen}
          canEdit={canEdit}
          canDelete={canDelete}
          canThread={canThread}
          onEdit={() => setEditing(true)}
          onDelete={() => onDeleteRequest(message)}
          onThread={openThread}
          onAddReaction={() => reactionsRef.current?.openEmojiPicker()}
        />
      ) : null}
      {canEdit ? (
        <MessageEditDialog
          open={editing}
          initialContent={message.content}
          saving={savingEdit}
          onClose={() => setEditing(false)}
          onSave={saveEdit}
        />
      ) : null}
    </>
  );
}