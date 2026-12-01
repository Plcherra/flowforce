import { useTranslation } from "react-i18next";
import React from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Bell,
  BellOff,
  MoreVertical,
  Search,
  Settings,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MessageChannel } from "@/types/messages";
import { directChatTitle } from "@/features/messages/channelScope";
import { useProfile } from "@/hooks/useProfile";

interface MessagesHeaderProps {
  channel: MessageChannel;
  isChannelAdmin: boolean;
  onShowChannelMembers: () => void;
  onShowChannelSettings: () => void;
  notificationsMuted: boolean;
  onToggleNotificationsMute: () => void;
  muteUpdating?: boolean;
  isMobile?: boolean;
  onBack?: () => void;
  onOpenSearch?: () => void;
}

export function MessagesHeader({
  channel,
  isChannelAdmin,
  onShowChannelMembers,
  onShowChannelSettings,
  notificationsMuted,
  onToggleNotificationsMute,
  muteUpdating = false,
  isMobile = false,
  onBack,
  onOpenSearch,
}: MessagesHeaderProps) {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const isDirect = (channel.type ?? "").toLowerCase() === "direct";
  const title = directChatTitle(channel, profile?.id, t("messages.teamMember"));
  const memberCount = channel.channel_members?.length ?? 0;

  return (
    <div className="border-b px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {isMobile && onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              aria-label={t("messages.backToChats")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
            {isDirect ? (
              title.trim().charAt(0).toUpperCase()
            ) : (
              <Users className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold">{title}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {isDirect
                ? t("messages.chatLabel")
                : memberCount > 0
                  ? t("messages.peopleCount", { count: memberCount })
                  : t("messages.groupLabel")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onOpenSearch ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={onOpenSearch}
              aria-label={t("messages.searchMessages")}
              data-testid="messages-search-open"
            >
              <Search className="h-4 w-4" />
            </Button>
          ) : null}
          {!isDirect ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={onShowChannelMembers}
              aria-label={t("messages.groupMembers")}
            >
              <Users className="h-4 w-4" />
            </Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t("messages.chatOptions")}
                data-testid="messages-chat-options"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={muteUpdating}
                onClick={onToggleNotificationsMute}
                data-testid="messages-toggle-chat-mute"
              >
                {notificationsMuted ? (
                  <Bell className="mr-2 h-4 w-4" />
                ) : (
                  <BellOff className="mr-2 h-4 w-4" />
                )}
                {notificationsMuted
                  ? t("messages.unmuteChatNotifications")
                  : t("messages.muteChatNotifications")}
              </DropdownMenuItem>
              {!isDirect && isChannelAdmin ? (
                <DropdownMenuItem onClick={onShowChannelSettings}>
                  <Settings className="mr-2 h-4 w-4" />
                  {t("messages.groupSettings")}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}