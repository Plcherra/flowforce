import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useTranslation } from "react-i18next";

import { useMessages } from "@/hooks/useMessages";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import type {
  Message,
  MessageAttachment,
  MessageChannel,
  ThreadMessage,
} from "@/types/messages";
import { threadReplyDraft } from "@/features/messages/threadReplies";
import { filterRosterChannels } from "@/features/messages/rosterFilters";
import { logger } from "@/utils/logger";
import { useAvailabilityStatus } from "./useAvailabilityStatus";
import { useChannelActions } from "./useChannelActions";
import { useMessageActions } from "./useMessageActions";
import { setChannelNotificationsMuted } from "@/features/messages/api/messageService";
import { supabase } from "@/integrations/supabase/client";
import { useOpenChannelFromQuery } from "./useOpenChannelFromQuery";
import { useMessageViewerIds } from "./messageViewerIds";
import { useMessagesLiveUpdates } from "./useMessagesLiveUpdates";
import {
  useMessagesFilterRoute,
  type MessagesFilterType,
} from "./useMessagesFilterRoute";

type ProfileDetails = ReturnType<typeof useProfile>["profile"];

interface MessagesViewModelState {
  isMobile: boolean;
  loading: boolean;
  messagesLoading: boolean;
  loadingOlder: boolean;
  hasMoreOlder: boolean;
  loadOlderMessages: () => Promise<void>;
  channels: MessageChannel[];
  messages: Message[];
  filteredChannels: MessageChannel[];
  currentChannel: MessageChannel | null;
  currentChannelId: string | null;
  setCurrentChannelId: Dispatch<SetStateAction<string | null>>;
  showMobileSidebar: boolean;
  setShowMobileSidebar: Dispatch<SetStateAction<boolean>>;
  showCreateDialog: boolean;
  setShowCreateDialog: Dispatch<SetStateAction<boolean>>;
  showDirectMessageDialog: boolean;
  setShowDirectMessageDialog: Dispatch<SetStateAction<boolean>>;
  showChannelMembers: boolean;
  setShowChannelMembers: Dispatch<SetStateAction<boolean>>;
  showChannelSettings: boolean;
  setShowChannelSettings: Dispatch<SetStateAction<boolean>>;
  showMessageSearch: boolean;
  setShowMessageSearch: Dispatch<SetStateAction<boolean>>;
  handleSendMessage: (
    content: string,
    attachments: MessageAttachment[],
  ) => Promise<void>;
  handleSendThreadReply: (content: string, parentId?: string) => Promise<void>;
  threadMessage: ThreadMessage | null;
  isThreadOpen: boolean;
  closeThread: () => void;
  handleThreadMessage: (message: ThreadMessage) => void;
  handleDeleteChannel: (channelId: string) => Promise<void>;
  handleChannelUpdated: () => Promise<void>;
  handleUpdateMessage: (messageId: string, content: string) => Promise<void>;
  handleDeleteMessage: (messageId: string) => Promise<void>;
  handleToggleNotificationsMute: () => Promise<void>;
  notificationsMuted: boolean;
  muteUpdating: boolean;
  startDirectChat: (user: {
    id: string;
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
  }) => Promise<void>;
  startGroupChat: (input: {
    name: string;
    memberIds: string[];
  }) => Promise<void>;
  sidebarWidth: number;
  setSidebarWidth: Dispatch<SetStateAction<number>>;
  activeFilter: MessagesFilterType;
  setActiveFilter: (value: MessagesFilterType) => void;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  available: boolean;
  handleAvailabilityChange: (value: boolean) => Promise<void>;
  canToggleAvailability: boolean;
  profile: ProfileDetails;
  viewerIds: string[];
  liveUpdatesConnected: boolean;
}

export function useMessagesViewModel(): MessagesViewModelState {
  const {
    channels,
    messages,
    loading,
    messagesLoading,
    loadingOlder,
    hasMoreOlder,
    loadOlderMessages,
    currentChannelId,
    setCurrentChannelId,
    createChannel,
    refetchChannels,
    refetchMessages,
    appendMessage,
    error: messagesError,
    clearError: clearMessagesError,
    channelsRealtimeSubscribed,
    messagesRealtimeSubscribed,
  } = useMessages();
  const { user } = useAuth();
  const { profile } = useProfile();
  const viewerIds = useMessageViewerIds(user, profile);
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const { activeFilter, navigateToFilter, locationSearch } =
    useMessagesFilterRoute();
  const {
    deleteChannel: deleteChannelAction,
    updateLastRead: updateLastReadAction,
  } = useChannelActions();
  const {
    sendMessage: sendMessageAction,
    deleteMessage: deleteMessageAction,
    updateMessage: updateMessageAction,
  } = useMessageActions();

  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDirectMessageDialog, setShowDirectMessageDialog] = useState(false);
  const [showChannelMembers, setShowChannelMembers] = useState(false);
  const [showChannelSettings, setShowChannelSettings] = useState(false);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [threadMessage, setThreadMessage] = useState<ThreadMessage | null>(
    null,
  );
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const [query, setQuery] = useState("");
  const { available, updateAvailability } = useAvailabilityStatus();

  const currentChannel = useMemo(() => {
    if (!Array.isArray(channels) || channels.length === 0) return null;
    return channels.find((channel) => channel.id === currentChannelId) ?? null;
  }, [channels, currentChannelId]);

  useOpenChannelFromQuery(locationSearch, channels, setCurrentChannelId);

  useEffect(() => {
    if (currentChannelId && isMobile) {
      setShowMobileSidebar(false);
    }
  }, [currentChannelId, isMobile]);

  useEffect(() => {
    if (currentChannelId) {
      updateLastReadAction(currentChannelId);
    }
  }, [currentChannelId, updateLastReadAction]);

  const lastMessagesErrorRef = useRef<Error | null>(null);
  useEffect(() => {
    if (!messagesError) {
      lastMessagesErrorRef.current = null;
      return;
    }
    // Avoid duplicate toasts for the same error (e.g. React Strict Mode double-invoke)
    if (lastMessagesErrorRef.current === messagesError) return;
    lastMessagesErrorRef.current = messagesError;

    logger.error("Messages module error", { error: messagesError });
    toast({
      title: t("common.somethingWentWrong"),
      description: messagesError.message ?? t("messages.pleaseTryAgainShortly"),
      variant: "destructive",
    });
    clearMessagesError();
  }, [clearMessagesError, messagesError, t, toast]);

  const canToggleAvailability = useMemo(() => {
    const role = (profile?.role ?? "").toLowerCase();
    return [
      "supervisor",
      "manager",
      "admin",
      "owner",
      "company_admin",
    ].includes(role);
  }, [profile?.role]);

  const filteredChannels = useMemo<MessageChannel[]>(
    () =>
      filterRosterChannels({
        channels,
        activeFilter,
        query,
        userId: profile?.id,
        openChannelId: currentChannelId,
        teamMemberFallback: t("messages.teamMember"),
        groupChipLabel: (name) => t("messages.groupChip", { name }),
      }),
    [activeFilter, channels, currentChannelId, profile?.id, query, t],
  );

  const handleAvailabilityChange = useCallback(
    async (value: boolean): Promise<void> => {
      await updateAvailability(value);
    },
    [updateAvailability],
  );

  const handleSendMessage = useCallback(
    async (
      content: string,
      attachments: MessageAttachment[],
    ): Promise<void> => {
      if (!currentChannelId) return;
      const sent = await sendMessageAction(currentChannelId, content, {
        attachments,
        channelName: currentChannel?.name ?? undefined,
        members: currentChannel?.channel_members,
      });
      appendMessage(sent);
    },
    [
      appendMessage,
      currentChannel?.channel_members,
      currentChannel?.name,
      currentChannelId,
      sendMessageAction,
    ],
  );

  const handleSendThreadReply = useCallback(
    async (content: string, parentId?: string): Promise<void> => {
      if (!currentChannelId || !threadMessage) return;
      const draft = threadReplyDraft(content, threadMessage.id, parentId);
      if (!draft) return;
      const sent = await sendMessageAction(currentChannelId, draft.content, {
        replyToId: draft.replyToId,
      });
      appendMessage(sent);
    },
    [appendMessage, currentChannelId, sendMessageAction, threadMessage],
  );

  const handleThreadMessage = useCallback((message: ThreadMessage): void => {
    setThreadMessage(message);
  }, []);

  useEffect(() => {
    setThreadMessage(null);
  }, [currentChannelId]);

  useEffect(() => {
    if (!threadMessage) return;
    const stillVisible = messages.some((message) => message.id === threadMessage.id);
    if (!stillVisible) setThreadMessage(null);
  }, [messages, threadMessage]);

  const closeThread = useCallback((): void => {
    setThreadMessage(null);
  }, []);

  const handleDeleteChannel = useCallback(
    async (channelId: string): Promise<void> => {
      try {
        await deleteChannelAction(channelId);
        if (currentChannelId === channelId) {
          setCurrentChannelId(null);
        }
        await refetchChannels();
      } catch {
        // toast handled inside action
      }
    },
    [
      currentChannelId,
      deleteChannelAction,
      refetchChannels,
      setCurrentChannelId,
    ],
  );

  const handleChannelUpdated = useCallback(async () => {
    await refetchChannels();
  }, [refetchChannels]);

  const handleUpdateMessage = useCallback(
    async (messageId: string, content: string): Promise<void> => {
      try {
        await updateMessageAction(messageId, content);
        await refetchMessages();
      } catch {
        // toast handled inside action
      }
    },
    [updateMessageAction, refetchMessages],
  );

  const startDirectChat = useCallback(
    async (user: {
      id: string;
      first_name?: string | null;
      last_name?: string | null;
      email?: string | null;
    }) => {
      const existing = channels.find(
        (channel) =>
          (channel.type ?? "").toLowerCase() === "direct" &&
          channel.channel_members?.some((member) => member.user_id === user.id),
      );
      if (existing) {
        setCurrentChannelId(existing.id);
        setShowDirectMessageDialog(false);
        setShowMobileSidebar(false);
        return;
      }

      const channelName =
        `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() ||
        user.email ||
        t("messages.directMessage2");
      const { data, error } = await createChannel({
        name: channelName,
        description: t("messages.directMessageWith", { name: channelName }),
        type: "direct",
        is_private: true,
        memberids: [user.id],
      });
      if (error) {
        toast({
          title: t("messages.couldNotStartChat"),
          description: error.message || t("messages.tryAgainMoment"),
          variant: "destructive",
        });
        return;
      }
      if (data?.id) {
        setCurrentChannelId(data.id);
      }
      setShowDirectMessageDialog(false);
      setShowMobileSidebar(false);
    },
    [channels, createChannel, setCurrentChannelId, t, toast],
  );

  const startGroupChat = useCallback(
    async (input: { name: string; memberIds: string[] }) => {
      const name = input.name.trim();
      if (!name || input.memberIds.length === 0) return;
      const { data, error } = await createChannel({
        name,
        type: "group",
        is_private: true,
        memberids: input.memberIds,
      });
      if (error) {
        toast({
          title: t("messages.couldNotStartGroup"),
          description: error.message || t("messages.tryAgainMoment"),
          variant: "destructive",
        });
        return;
      }
      if (data?.id) {
        setCurrentChannelId(data.id);
      }
      setShowDirectMessageDialog(false);
      setShowMobileSidebar(false);
    },
    [createChannel, setCurrentChannelId, t, toast],
  );

  const handleDeleteMessage = useCallback(
    async (messageId: string): Promise<void> => {
      try {
        await deleteMessageAction(messageId);
        await refetchMessages();
      } catch {
        // toast handled inside action
      }
    },
    [deleteMessageAction, refetchMessages],
  );

  const [muteUpdating, setMuteUpdating] = useState(false);

  const [notificationsMuted, setNotificationsMuted] = useState(false);

  useEffect(() => {
    const userId = profile?.id;
    if (!userId || !currentChannelId) {
      setNotificationsMuted(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      const { data, error } = await supabase
        .from("channel_members")
        .select("notifications_muted")
        .eq("channel_id", currentChannelId)
        .eq("user_id", userId)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setNotificationsMuted(false);
        return;
      }
      setNotificationsMuted(Boolean(data?.notifications_muted));
    })();
    return () => {
      cancelled = true;
    };
  }, [currentChannelId, profile?.id]);

  const handleToggleNotificationsMute = useCallback(async () => {
    const userId = profile?.id;
    if (!userId || !currentChannelId) return;
    const nextMuted = !notificationsMuted;
    setMuteUpdating(true);
    try {
      await setChannelNotificationsMuted(
        currentChannelId,
        userId,
        nextMuted,
      );
      setNotificationsMuted(nextMuted);
      await refetchChannels();
      toast({
        title: nextMuted
          ? t("messages.chatNotificationsMutedTitle")
          : t("messages.chatNotificationsUnmutedTitle"),
        description: nextMuted
          ? t("messages.chatNotificationsMutedBody")
          : t("messages.chatNotificationsUnmutedBody"),
      });
    } catch (error) {
      toast({
        title: t("messages.unableToUpdateChatNotifications"),
        description:
          error instanceof Error
            ? error.message
            : t("messages.pleaseTryAgainShortly"),
        variant: "destructive",
      });
    } finally {
      setMuteUpdating(false);
    }
  }, [
    currentChannelId,
    notificationsMuted,
    profile?.id,
    refetchChannels,
    t,
    toast,
  ]);

  const liveUpdatesConnected = useMessagesLiveUpdates({
    channelsRealtimeSubscribed,
    messagesRealtimeSubscribed,
    currentChannelId,
  });

  return {
    isMobile,
    loading,
    messagesLoading,
    loadingOlder,
    hasMoreOlder,
    loadOlderMessages,
    channels,
    messages,
    filteredChannels,
    currentChannel,
    currentChannelId,
    setCurrentChannelId,
    showMobileSidebar,
    setShowMobileSidebar,
    showCreateDialog,
    setShowCreateDialog,
    showDirectMessageDialog,
    setShowDirectMessageDialog,
    showChannelMembers,
    setShowChannelMembers,
    showChannelSettings,
    setShowChannelSettings,
    showMessageSearch,
    setShowMessageSearch,
    handleSendMessage,
    handleSendThreadReply,
    threadMessage,
    isThreadOpen: Boolean(threadMessage),
    closeThread,
    handleThreadMessage,
    sidebarWidth,
    setSidebarWidth,
    activeFilter,
    setActiveFilter: navigateToFilter,
    query,
    setQuery,
    available,
    handleAvailabilityChange,
    canToggleAvailability,
    profile,
    viewerIds,
    handleDeleteChannel,
    handleChannelUpdated,
    handleUpdateMessage,
    handleDeleteMessage,
    startDirectChat,
    startGroupChat,
    liveUpdatesConnected,
    handleToggleNotificationsMute,
    notificationsMuted,
    muteUpdating,
  };
}

export type MessagesViewModel = MessagesViewModelState;
