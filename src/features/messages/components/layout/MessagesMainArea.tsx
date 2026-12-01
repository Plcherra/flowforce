import { useTranslation } from "react-i18next";
import React from "react";
import { MessagesHeader } from "./MessagesHeader";
import { MessageInput } from "@/features/messages/components/conversations/MessageInput";
import { MessagesList } from "@/features/messages/components/conversations/MessagesList";
import { useComposerViewportPadding } from "@/features/messages/hooks/useComposerViewportPadding";
import { MessagesReconnectBanner } from "./MessagesReconnectBanner";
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
  viewerIds: string[];
  onDeleteMessage: (messageId: string) => Promise<void>;
  onUpdateMessage?: (messageId: string, content: string) => Promise<void>;
  onOpenSearch?: () => void;
  liveUpdatesConnected?: boolean;
  notificationsMuted?: boolean;
  onToggleNotificationsMute?: () => void;
  muteUpdating?: boolean;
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
  viewerIds,
  onDeleteMessage,
  onUpdateMessage,
  onOpenSearch,
  liveUpdatesConnected = true,
  notificationsMuted = false,
  onToggleNotificationsMute,
  muteUpdating = false,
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

  const channelType = (channel.type ?? "").toLowerCase();
  const allowThreadReplies = channelType !== "direct";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MessagesReconnectBanner visible={!liveUpdatesConnected} />
      <MessagesHeader
        channel={channel}
        isChannelAdmin={isChannelAdmin}
        onShowChannelMembers={onShowChannelMembers}
        onShowChannelSettings={onShowChannelSettings}
        notificationsMuted={notificationsMuted}
        onToggleNotificationsMute={onToggleNotificationsMute ?? (() => undefined)}
        muteUpdating={muteUpdating}
        isMobile={isMobile}
        onBack={onBack}
        onOpenSearch={onOpenSearch}
      />

      <MessagesList
        messages={messages}
        loading={messagesLoading}
        loadingOlder={loadingOlder}
        hasMoreOlder={hasMoreOlder}
        onLoadOlder={onLoadOlder}
        onThreadMessage={onThreadMessage}
        viewerIds={viewerIds}
        onDeleteMessage={onDeleteMessage}
        onUpdateMessage={onUpdateMessage}
        allowThreadReplies={allowThreadReplies}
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
          channelMembers={channel.channel_members ?? []}
          onSendMessage={onSendMessage}
        />
      </div>
    </div>
  );
}