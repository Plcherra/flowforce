import { useMemo } from "react";

export function useMessagesLiveUpdates(input: {
  channelsRealtimeSubscribed: boolean;
  messagesRealtimeSubscribed: boolean;
  currentChannelId: string | null;
}): boolean {
  return useMemo(() => {
    if (!input.channelsRealtimeSubscribed) return false;
    if (!input.currentChannelId) return true;
    return input.messagesRealtimeSubscribed;
  }, [
    input.channelsRealtimeSubscribed,
    input.currentChannelId,
    input.messagesRealtimeSubscribed,
  ]);
}