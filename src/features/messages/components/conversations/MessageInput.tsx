import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import { MessageAttachments } from "./MessageAttachments";
import { ComposerAttachmentPreview } from "./ComposerAttachmentPreview";
import type { MessageAttachment } from "@/types/messages";
import { useToast } from "@/hooks/use-toast";
import { useCanSendMessages } from "@/features/messages/permissions/canSendMessages";
import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ChannelMemberRecord } from "@/features/messages/channelScope";
import { MessageMentionPicker } from "@/features/messages/mentions/MessageMentionPicker";
import { useMentionComposer } from "@/features/messages/mentions/useMentionComposer";
import { measureTextareaCaretAnchor } from "@/features/messages/mentions/mentionCaretPosition";
import { logger } from "@/utils/logger";

interface MessageInputProps {
  channelId: string;
  channelName: string;
  channelMembers?: ChannelMemberRecord[];
  onSendMessage: (
    content: string,
    attachments: MessageAttachment[],
  ) => Promise<void>;
}

export function MessageInput({
  channelId,
  channelName,
  channelMembers = [],
  onSendMessage,
}: MessageInputProps) {
  const { t } = useTranslation();
  const canSend = useCanSendMessages();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [messageInput, setMessageInput] = useState("");
  const [messageAttachments, setMessageAttachments] = useState<
    MessageAttachment[]
  >([]);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { toast } = useToast();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [desktopMentionAnchor, setDesktopMentionAnchor] = useState<{
    left: number;
    bottom: number;
  } | null>(null);
  const mentionComposer = useMentionComposer(
    channelMembers,
    user?.id,
    t("messages.teamMember"),
  );

  const mentionState = useMemo(
    () =>
      mentionComposer.resolveMentionState(messageInput, mentionComposer.caretIndex),
    [mentionComposer, messageInput],
  );
  const mentionStart =
    "start" in mentionState && typeof mentionState.start === "number"
      ? mentionState.start
      : 0;

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const measured = el.scrollHeight;
    el.style.height = `${Math.min(120, measured)}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [messageInput, resizeTextarea]);

  useLayoutEffect(() => {
    if (isMobile || !mentionState.open || !textareaRef.current) {
      setDesktopMentionAnchor(null);
      return;
    }
    setDesktopMentionAnchor(
      measureTextareaCaretAnchor(
        textareaRef.current,
        mentionComposer.caretIndex,
      ),
    );
  }, [
    isMobile,
    mentionComposer.caretIndex,
    mentionState.open,
    mentionState.options.length,
    messageInput,
  ]);

  useEffect(() => {
    if (messageAttachments.length === 0) {
      resizeTextarea();
    }
  }, [messageAttachments.length, resizeTextarea]);

  const pickMention = useCallback(
    (index: number) => {
      const option = mentionState.options[index];
      if (!option || !mentionState.open) return;
      const next = mentionComposer.pickMention(
        messageInput,
        option,
        mentionStart,
        mentionComposer.caretIndex,
      );
      setMessageInput(next.nextContent);
      requestAnimationFrame(() => {
        textareaRef.current?.setSelectionRange(next.nextCaret, next.nextCaret);
        mentionComposer.setCaretIndex(next.nextCaret);
      });
    },
    [mentionComposer, mentionStart, mentionState, messageInput],
  );

  const submitMessage = useCallback(async () => {
    const content = messageInput.trim();
    if (!content && messageAttachments.length === 0) return;

    const payload = content || t("messages.fileAttachment");
    try {
      setSending(true);
      setErrorMessage(null);
      await onSendMessage(payload, messageAttachments);
      setMessageInput("");
      setMessageAttachments([]);
      resizeTextarea();
    } catch (error) {
      logger.error("Failed to send message", { error, tags: ["error"] });
      setErrorMessage(t("messages.unableToSend"));
      toast({
        title: t("messages.messageNotSent"),
        description: t("messages.couldNotDeliver"),
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  }, [messageAttachments, messageInput, onSendMessage, resizeTextarea, t, toast]);

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await submitMessage();
    },
    [submitMessage],
  );

  const handleKeyDown = useCallback(
    async (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (mentionState.open && mentionState.options.length > 0) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          mentionComposer.setActiveIndex(
            (mentionComposer.activeIndex + 1) % mentionState.options.length,
          );
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          mentionComposer.setActiveIndex(
            (mentionComposer.activeIndex - 1 + mentionState.options.length) %
              mentionState.options.length,
          );
          return;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          event.preventDefault();
          pickMention(mentionComposer.activeIndex);
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          return;
        }
      }

      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        await submitMessage();
      }
    },
    [mentionComposer, mentionState, pickMention, submitMessage],
  );

  const submitDisabled =
    !canSend ||
    (!messageInput.trim() && messageAttachments.length === 0) ||
    sending;

  return (
    <div className="border-t border-border/70 px-4 py-2">
      {messageAttachments.length > 0 ? (
        <div className="mb-2 space-y-1.5">
          <ComposerAttachmentPreview
            attachments={messageAttachments}
            onRemove={(attachment) =>
              setMessageAttachments((current) =>
                current.filter((item) => item.id !== attachment.id),
              )
            }
          />
          <p className="text-[10px] text-muted-foreground">
            {t("messages.attachmentMaxSizeHint")}
          </p>
        </div>
      ) : null}
      {isMobile ? (
        <MessageMentionPicker
          open={mentionState.open}
          options={mentionState.options}
          activeIndex={mentionComposer.activeIndex}
          onPick={(option) => {
            const index = mentionState.options.findIndex(
              (row) => row.userId === option.userId,
            );
            if (index >= 0) pickMention(index);
          }}
          onHover={mentionComposer.setActiveIndex}
          isMobile
          desktopAnchor={null}
        />
      ) : null}
      <form
        onSubmit={handleFormSubmit}
        className="flex items-end gap-1"
        aria-busy={sending}
        data-testid="chat-composer"
      >
        <MessageAttachments
          messageId={channelId}
          attachments={messageAttachments}
          onAttachmentsChange={setMessageAttachments}
          composerInline
        />
        <div className="relative min-w-0 flex-1">
          {!isMobile ? (
            <MessageMentionPicker
              open={mentionState.open}
              options={mentionState.options}
              activeIndex={mentionComposer.activeIndex}
              onPick={(option) => {
                const index = mentionState.options.findIndex(
                  (row) => row.userId === option.userId,
                );
                if (index >= 0) pickMention(index);
              }}
              onHover={mentionComposer.setActiveIndex}
              isMobile={false}
              desktopAnchor={desktopMentionAnchor}
            />
          ) : null}
          <Textarea
            ref={textareaRef}
            value={messageInput}
            onChange={(event) => {
              setMessageInput(event.target.value);
              mentionComposer.setCaretIndex(event.target.selectionStart ?? 0);
              mentionComposer.setActiveIndex(0);
              resizeTextarea();
            }}
            onClick={(event) => {
              mentionComposer.setCaretIndex(
                event.currentTarget.selectionStart ?? 0,
              );
            }}
            onKeyUp={(event) => {
              mentionComposer.setCaretIndex(
                event.currentTarget.selectionStart ?? 0,
              );
            }}
            placeholder={
              canSend
                ? t("messages.messageChannel", { name: channelName })
                : t("messages.sendingTurnedOff")
            }
            aria-label={t("messages.messageChannel", { name: channelName })}
            aria-invalid={Boolean(errorMessage)}
            className="min-h-[2.5rem] w-full resize-none py-2"
            rows={1}
            disabled={!canSend}
            onKeyDown={handleKeyDown}
          />
        </div>
        <Button
          type="submit"
          size="icon"
          className="h-10 w-10 shrink-0"
          disabled={submitDisabled}
          aria-disabled={submitDisabled}
          aria-label={sending ? t("messages.sending") : t("messages.send")}
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
      {errorMessage ? (
        <p className="mt-1 text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}