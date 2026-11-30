import type { MessageChannel } from "@/types/messages";
import { chatIsUnread, directChatTitle } from "@/features/messages/channelScope";

export type RosterFilter = "all" | "unread" | "teams";

export function filterRosterChannels(input: {
  channels: MessageChannel[];
  activeFilter: RosterFilter;
  query: string;
  userId?: string | null;
  openChannelId?: string | null;
  teamMemberFallback: string;
  groupChipLabel: (name: string) => string;
}): MessageChannel[] {
  let list = input.channels.slice();

  if (input.activeFilter === "unread") {
    list = list.filter((channel) =>
      chatIsUnread(channel, input.userId, input.openChannelId),
    );
  }

  if (input.activeFilter === "teams") {
    list = list.filter((channel) => channel.type !== "direct");
  }

  if (input.query.trim()) {
    const keyword = input.query.toLowerCase();
    list = list.filter((channel) => {
      const title = directChatTitle(channel, input.userId, input.teamMemberFallback);
      const groupLabel = input.groupChipLabel(channel.name ?? "");
      const haystack = `${title} ${groupLabel} ${channel.description ?? ""}`.toLowerCase();
      return haystack.includes(keyword);
    });
  }

  return list.sort((left, right) => {
    const leftStamp = left.latest_message_at ?? left.updated_at;
    const rightStamp = right.latest_message_at ?? right.updated_at;
    return new Date(rightStamp).getTime() - new Date(leftStamp).getTime();
  });
}