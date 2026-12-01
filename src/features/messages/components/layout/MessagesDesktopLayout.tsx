import React from "react";
import { MessagesSidebar } from "./MessagesSidebar";
import { MessagesMainArea } from "./MessagesMainArea";
import { NewChatPanel } from "./NewChatPanel";
import type { MessagesViewModel } from "../../hooks/useMessagesViewModel";
import { useCan } from "@/hooks/useCan";

interface MessagesDesktopLayoutProps {
  vm: MessagesViewModel;
  canSend: boolean;
}

export function MessagesDesktopLayout({ vm, canSend }: MessagesDesktopLayoutProps) {
  const { can } = useCan();
  const canManage = can("messages.manage");

  return (
    <div className="grid h-full min-h-0 max-w-full grid-cols-[minmax(240px,300px)_minmax(0,1fr)] overflow-x-hidden">
      <aside className="min-h-0 border-r bg-background">
        <MessagesSidebar
          channels={vm.filteredChannels}
          currentChannelId={vm.currentChannelId}
          currentUserId={vm.profile?.id ?? null}
          onChannelSelect={(channelId) => {
            vm.setShowDirectMessageDialog(false);
            vm.setCurrentChannelId(channelId);
          }}
          onShowCreateDialog={() => vm.setShowCreateDialog(true)}
          onShowDirectMessageDialog={() => vm.setShowDirectMessageDialog(true)}
          query={vm.query}
          onQueryChange={vm.setQuery}
          showHeader={false}
        />
      </aside>
      <section className="flex min-h-0 flex-col bg-background">
        {vm.showDirectMessageDialog && canSend ? (
          <NewChatPanel
            onClose={() => vm.setShowDirectMessageDialog(false)}
            onPickUser={vm.startDirectChat}
            onStartGroup={vm.startGroupChat}
          />
        ) : (
          <MessagesMainArea
            channel={vm.currentChannel}
            messages={vm.messages}
            messagesLoading={vm.messagesLoading}
            loadingOlder={vm.loadingOlder}
            hasMoreOlder={vm.hasMoreOlder}
            onLoadOlder={vm.loadOlderMessages}
            isChannelAdmin={canManage}
            onShowChannelMembers={() => vm.setShowChannelMembers(true)}
            onShowChannelSettings={() => vm.setShowChannelSettings(true)}
            onSendMessage={vm.handleSendMessage}
            onThreadMessage={vm.handleThreadMessage}
            viewerIds={vm.viewerIds}
            onDeleteMessage={vm.handleDeleteMessage}
            onUpdateMessage={vm.handleUpdateMessage}
            onOpenSearch={() => vm.setShowMessageSearch(true)}
            liveUpdatesConnected={vm.liveUpdatesConnected}
            notificationsMuted={vm.notificationsMuted}
            onToggleNotificationsMute={vm.handleToggleNotificationsMute}
            muteUpdating={vm.muteUpdating}
          />
        )}
      </section>
    </div>
  );
}