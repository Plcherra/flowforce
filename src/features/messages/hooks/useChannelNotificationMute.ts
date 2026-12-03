import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { setChannelNotificationsMuted } from "@/features/messages/api/messageService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export function useChannelNotificationMute(
  channelId: string | null,
  userId: string | null | undefined,
  refetchChannels: () => Promise<unknown>,
  rosterMuted?: boolean | null,
) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [muteUpdating, setMuteUpdating] = useState(false);

  useEffect(() => {
    if (!userId || !channelId) {
      setNotificationsMuted(false);
      return;
    }
    if (typeof rosterMuted === "boolean") {
      setNotificationsMuted(rosterMuted);
      return;
    }
    let cancelled = false;
    void (async () => {
      const { data, error } = await supabase
        .from("channel_members")
        .select("notifications_muted")
        .eq("channel_id", channelId)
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
  }, [channelId, rosterMuted, userId]);

  const handleToggleNotificationsMute = useCallback(async () => {
    if (!userId || !channelId) return;
    const nextMuted = !notificationsMuted;
    setMuteUpdating(true);
    try {
      await setChannelNotificationsMuted(channelId, userId, nextMuted);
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
  }, [channelId, notificationsMuted, refetchChannels, t, toast, userId]);

  return {
    notificationsMuted,
    muteUpdating,
    handleToggleNotificationsMute,
  };
}