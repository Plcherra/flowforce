import React from "react";
import { MessagesSidebar } from "./MessagesSidebar";
import { MessagesMainArea } from "./MessagesMainArea";
import { NewChatPanel } from "./NewChatPanel";
import type { MessagesViewModel } from "../../hooks/useMessagesViewModel";
import { useCan } from "@/hooks/useCan";

interface MessagesMobileLayoutProps {
  vm: MessagesViewModel;
  canSend: boolean;
}

function isChannelAdmin(vm: MessagesViewModel) {
  if (!vm.currentChannel || !vm.profile) return false;
  const role = (vm.profile.role ?? "").toLowerCase();
  return (
    vm.currentChannel.created_by === vm.profile.id ||
    ["admin", "owner", "company_admin"].includes(role)
  );
}

export function MessagesMobileLayout({ vm, canSend }: MessagesMobileLayoutProps) {
  const { can } = useCan();
  const canManage = can("messages.manage");
  const showList =
    vm.showDirectMessageDialog ||
    vm.showMobileSidebar ||
    !vm.currentChannel;

  if (showList) {
    return (
      <div className="flex h-full min-h-0 flex-col pb-[env(safe-area-inset-bottom)]">
        {vm.showDirectMessageDialog && canSend ? (
          <NewChatPanel
            onClose={() => vm.setShowDirectMessageDialog(false)}
            onPickUser={vm.startDirectChat}
            onStartGroup={vm.startGroupChat}
          />
        ) : (
          <MessagesSidebar
            channels={vm.filteredChannels}
            currentChannelId={vm.currentChannelId}
            currentUserId={vm.profile?.id ?? null}
            onChannelSelect={(channelId) => {
              vm.setShowDirectMessageDialog(false);
              vm.setCurrentChannelId(channelId);
              vm.setShowMobileSidebar(false);
            }}
            onShowCreateDialog={() => vm.setShowCreateDialog(true)}
            onShowDirectMessageDialog={() => vm.setShowDirectMessageDialog(true)}
            query={vm.query}
            onQueryChange={vm.setQuery}
            showHeader={false}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MessagesMainArea
        channel={vm.currentChannel}
        messages={vm.messages}
        messagesLoading={vm.messagesLoading}
        loadingOlder={vm.loadingOlder}
        hasMoreOlder={vm.hasMoreOlder}
        onLoadOlder={vm.loadOlderMessages}
        isChannelAdmin={isChannelAdmin(vm) || canManage}
        onShowChannelMembers={() => vm.setShowChannelMembers(true)}
        onShowChannelSettings={() => vm.setShowChannelSettings(true)}
        onSendMessage={vm.handleSendMessage}
        onThreadMessage={vm.handleThreadMessage}
        isMobile
        onBack={() => {
          vm.setShowMobileSidebar(true);
          vm.setCurrentChannelId(null);
        }}
        currentUserId={vm.profile?.id ?? null}
        onDeleteMessage={vm.handleDeleteMessage}
        onUpdateMessage={vm.handleUpdateMessage}
      />
    </div>
  );
}