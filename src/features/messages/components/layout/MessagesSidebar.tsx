import { useTranslation } from "react-i18next";
import React from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Users } from "lucide-react";
import { ChatListAvatar } from "@/features/messages/components/chatListAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MessageChannel } from "@/types/messages";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useCanSendMessages } from "@/features/messages/permissions/canSendMessages";
import {
  chatIsUnread,
  directChatTitle,
} from "@/features/messages/channelScope";
import { formatChatRosterTime } from "@/features/messages/chatTime";

interface MessagesSidebarProps {
  channels: MessageChannel[];
  currentChannelId: string | null;
  currentUserId?: string | null;
  onChannelSelect: (channelId: string) => void;
  onShowCreateDialog: () => void;
  onShowDirectMessageDialog: () => void;
  query?: string;
  onQueryChange?: (v: string) => void;
  showHeader?: boolean;
}

function isDirectChat(channel: MessageChannel) {
  return (channel.type ?? "").toLowerCase() === "direct";
}

export function MessagesSidebar({
  channels,
  currentChannelId,
  currentUserId = null,
  onChannelSelect,
  onShowCreateDialog,
  onShowDirectMessageDialog,
  query,
  onQueryChange,
  showHeader = true,
}: MessagesSidebarProps) {
  const { t } = useTranslation();
  const canSend = useCanSendMessages();
  const people = channels.filter(isDirectChat);
  const groups = channels.filter((channel) => !isDirectChat(channel));

  return (
    <div className="flex h-full min-h-0 flex-col">
      {showHeader ? (
        <div className="space-y-3 border-b p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("messages.chats")}</h2>
            {canSend ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" aria-label={t("messages.startAChat")}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onShowDirectMessageDialog}>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    {t("messages.messageSomeone")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onShowCreateDialog}>
                    <Users className="mr-2 h-4 w-4" />
                    {t("messages.newGroup")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>

          {typeof onQueryChange === "function" && typeof query === "string" ? (
            <div>
              <Label htmlFor="messages-sidebar-search" className="sr-only">
                {t("messages.searchChats")}
              </Label>
              <Input
                id="messages-sidebar-search"
                placeholder={t("messages.searchChats")}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 px-4 py-2">
          {channels.length === 0 ? (
            <div className="px-2 py-10 text-center">
              <p className="mb-4 text-sm text-muted-foreground">
                {t("messages.noChatsYet")}
              </p>
              {canSend ? (
                <div className="flex flex-col gap-2">
                  <Button variant="outline" onClick={onShowDirectMessageDialog}>
                    {t("messages.messageSomeone")}
                  </Button>
                  <Button onClick={onShowCreateDialog}>{t("messages.newGroup")}</Button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <ChatSection
                title={t("messages.directSection")}
                channels={people}
                currentChannelId={currentChannelId}
                currentUserId={currentUserId}
                onChannelSelect={onChannelSelect}
                emptyLabel={t("messages.noDirectMessages")}
              />
              <ChatSection
                title={t("messages.channelsSection")}
                channels={groups}
                currentChannelId={currentChannelId}
                currentUserId={currentUserId}
                onChannelSelect={onChannelSelect}
                emptyLabel={t("messages.noGroupsYet")}
              />
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function ChatSection({
  title,
  channels,
  currentChannelId,
  currentUserId,
  onChannelSelect,
  emptyLabel,
}: {
  title: string;
  channels: MessageChannel[];
  currentChannelId: string | null;
  currentUserId: string | null;
  onChannelSelect: (channelId: string) => void;
  emptyLabel: string;
}) {
  const { t, i18n } = useTranslation();
  return (
    <section className="space-y-0.5">
      <p className="py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      {channels.length === 0 ? (
        <p className="px-2 py-2 text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        channels.map((channel) => {
          const direct = isDirectChat(channel);
          const label = direct
            ? directChatTitle(channel, currentUserId, t("messages.teamMember"))
            : t("messages.groupChip", { name: channel.name });
          const unread = chatIsUnread(channel, currentUserId, currentChannelId);
          const preview =
            channel.latest_message_preview?.trim() ||
            t("messages.noMessagesYet");
          const timeLabel = channel.latest_message_at
            ? formatChatRosterTime(
                channel.latest_message_at,
                i18n.resolvedLanguage || i18n.language,
              )
            : null;
          return (
            <button
              key={channel.id}
              type="button"
              data-testid="chat-channel"
              data-channel-name={label}
              className={cn(
                "flex w-full min-w-0 items-center gap-2 rounded-lg py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                currentChannelId === channel.id
                  ? "bg-primary/10"
                  : "hover:bg-muted/80",
              )}
              onClick={() => onChannelSelect(channel.id)}
              aria-pressed={currentChannelId === channel.id}
            >
              <ChatListAvatar
                initials={direct ? label.trim().charAt(0).toUpperCase() : (channel.name ?? "G").charAt(0).toUpperCase()}
                group={!direct}
              />
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">{preview}</p>
                </div>
                <div
                  className="flex w-[3.25rem] shrink-0 flex-col items-end justify-center gap-1 py-0.5"
                  data-testid="chat-channel-meta"
                >
                  {timeLabel ? (
                    <time
                      className="whitespace-nowrap text-[11px] tabular-nums text-muted-foreground"
                      dateTime={channel.latest_message_at ?? undefined}
                    >
                      {timeLabel}
                    </time>
                  ) : (
                    <span className="h-[13px]" aria-hidden="true" />
                  )}
                  {unread ? (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-primary"
                      data-testid="chat-channel-unread-dot"
                      aria-label={t("messages.unreadChat")}
                      title={t("messages.unreadChat")}
                    />
                  ) : (
                    <span className="h-2 w-2 shrink-0" aria-hidden="true" />
                  )}
                </div>
              </div>
            </button>
          );
        })
      )}
    </section>
  );
}
