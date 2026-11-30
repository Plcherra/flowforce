import { useTranslation } from "react-i18next";
import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { MessageReactions } from "./MessageReactions";
import { MessageAttachments } from "./MessageAttachments";
import { MessageBody } from "@/features/messages/components/conversations/MessageBody";
import {
  normalizeMessageAttachments,
  senderDisplayName,
} from "@/features/messages/threadReplies";
import { formatChatTime } from "@/features/messages/chatTime";
import type { Message } from "@/types/messages";
import type { MessageTranslation } from "@/features/messages/messageContent";
import { cn } from "@/lib/utils";
import type { MessageLayoutMeta } from "./messageThreadLayout";

interface ChatMessageBubbleProps {
  message: Message;
  layout: MessageLayoutMeta;
  locale: string;
  translation: MessageTranslation | null;
  canModerateMessages: boolean;
  onDeleteRequest: (message: Message) => void;
}

export function ChatMessageBubble({
  message,
  layout,
  locale,
  translation,
  canModerateMessages,
  onDeleteRequest,
}: ChatMessageBubbleProps) {
  const { t } = useTranslation();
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
  const timestamp = formatChatTime(message.created_at, locale);
  const attachments = normalizeMessageAttachments(message.attachments);
  const canDelete = mine || canModerateMessages;

  return (
    <div
      data-testid="chat-bubble"
      data-own={mine ? "true" : "false"}
      className={cn(
        "group/message flex w-full",
        mine ? "justify-end" : "justify-start",
        layout.isGroupedWithPrevious ? "mt-0.5" : "mt-2",
      )}
    >
      <div
        className={cn(
          "flex max-w-[min(85%,28rem)] items-end gap-2 sm:max-w-[min(75%,32rem)]",
          mine ? "flex-row-reverse" : "flex-row",
        )}
      >
        {!mine ? (
          layout.showSenderHeader ? (
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage src={senderProfile.avatar_url || undefined} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          ) : (
            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
          )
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
              "mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-none",
              mine ? "justify-end text-primary-foreground/80" : "text-muted-foreground",
            )}
          >
            <MessageReactions messageId={message.id} revealOnInteraction />
            {timestamp ? (
              <time dateTime={message.created_at} className="tabular-nums">
                {timestamp}
              </time>
            ) : null}
            {message.edited_at ? <span>{t("messages.edited")}</span> : null}
            {canDelete ? (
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
  );
}