import { useState } from "react";
import { useMessageChannels } from "./useMessageChannels";
import { useChannelMessages } from "./useChannelMessages";
import { useMessageOperations } from "./useMessageOperations";

export function useMessages() {
  const [currentChannelId, setCurrentChannelId] = useState<string | null>(null);

  const {
    channels,
    loading: channelsLoading,
    createChannel,
    joinChannel,
    updateLastRead,
    refetchChannels,
    deleteChannel,
    channelsRealtimeSubscribed,
    error: channelsError,
    clearError: clearChannelsError,
  } = useMessageChannels();

  const {
    messages,
    loading: messagesLoading,
    loadingOlder,
    hasMoreOlder,
    refetchMessages,
    appendMessage,
    loadOlderMessages,
    messagesRealtimeSubscribed,
    error: messagesError,
    clearError: clearMessagesError,
  } = useChannelMessages(currentChannelId);

  const { sendMessage, searchMessages, deleteMessage } = useMessageOperations();

  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeMessages = Array.isArray(messages) ? messages : [];
  const loading = Boolean(channelsLoading);
  const clearError = () => {
    clearChannelsError();
    clearMessagesError();
  };

  return {
    // Channel state
    channels: safeChannels,
    currentChannelId,
    setCurrentChannelId,

    // Messages state
    messages: safeMessages,
    loading,
    messagesLoading,
    loadingOlder,
    hasMoreOlder,
    loadOlderMessages,
    isChannelListEmpty: safeChannels.length === 0,

    // Channel operations
    createChannel,
    joinChannel,
    updateLastRead,
    refetchChannels,
    deleteChannel,

    // Message operations
    sendMessage,
    searchMessages,
    refetchMessages,
    appendMessage,
    deleteMessage,

    channelsRealtimeSubscribed,
    messagesRealtimeSubscribed,

    // Error state
    error: channelsError ?? messagesError ?? null,
    clearError,
  };
}
