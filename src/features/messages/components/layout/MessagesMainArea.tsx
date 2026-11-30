import { useTranslation } from "react-i18next";
import React from "react";
import { MessagesHeader } from "./MessagesHeader";
import { MessageInput } from "@/features/messages/components/conversations/MessageInput";
import { MessagesList } from "@/features/messages/components/conversations/MessagesList";
import { useComposerViewportPadding } from "@/features/messages/hooks/useComposerViewportPadding";
import type {
  MessageChannel,
  Message,
  ThreadMessage,
  MessageAttachment,
} from "@/types/messages";

interface MessagesMainAreaProps {
  channel: MessageChannel | null;
  messages: Message[];
  messagesLoading: boolean;
  loadingOlder?: boolean;
  hasMoreOlder?: boolean;
  onLoadOlder?: () => Promise<void>;
  isChannelAdmin: boolean;
  onShowChannelMembers: () => void;
  onShowChannelSettings: () => void;
  onSendMessage: (
    content: string,
    attachments: MessageAttachment[],
  ) => Promise<void>;
  onThreadMessage: (message: ThreadMessage) => void;
  isMobile?: boolean;
  onBack?: () => void;
  currentUserId: string | null;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onUpdateMessage?: (messageId: string, content: string) => Promise<void>;
}

export function MessagesMainArea({
  channel,
  messages,
  messagesLoading,
  loadingOlder = false,
  hasMoreOlder = false,
  onLoadOlder,
  isChannelAdmin,
  onShowChannelMembers,
  onShowChannelSettings,
  onSendMessage,
  onThreadMessage,
  isMobile = false,
  onBack,
  currentUserId,
  onDeleteMessage,
  onUpdateMessage,
}: MessagesMainAreaProps) {
  const { t } = useTranslation();
  const keyboardInset = useComposerViewportPadding(isMobile);

  if (!channel) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center">
        <div>
          <h3 className="mb-2 text-lg font-semibold">{t("messages.noConversationOpen")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("messages.useNewChatAndChooseSomeone")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MessagesHeader
        channel={channel}
        isChannelAdmin={isChannelAdmin}
        onShowChannelMembers={onShowChannelMembers}
        onShowChannelSettings={onShowChannelSettings}
        isMobile={isMobile}
        onBack={onBack}
      />

      <MessagesList
        messages={messages}
        loading={messagesLoading}
        loadingOlder={loadingOlder}
        hasMoreOlder={hasMoreOlder}
        onLoadOlder={onLoadOlder}
        onThreadMessage={onThreadMessage}
        currentUserId={currentUserId}
        onDeleteMessage={onDeleteMessage}
        onUpdateMessage={onUpdateMessage}
        channelMembers={channel?.channel_members ?? []}
      />

      <div
        className="sticky bottom-0 z-10 shrink-0 border-t bg-background pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        style={keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined}
        data-testid="chat-composer-host"
      >
        <MessageInput
          channelId={channel.id}
          channelName={channel.name}
          onSendMessage={onSendMessage}
        />
      </div>
    </div>
  );
}