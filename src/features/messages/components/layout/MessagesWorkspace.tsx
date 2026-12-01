import { useTranslation } from "react-i18next";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/lib/router-adapter";
import { cn } from "@/lib/utils";
import type { MessagesViewModel } from "../../hooks/useMessagesViewModel";
import { MessagesDesktopLayout } from "./MessagesDesktopLayout";
import { MessagesMobileLayout } from "./MessagesMobileLayout";
import { useCanSendMessages } from "@/features/messages/permissions/canSendMessages";
import { useMessagesMobileChrome } from "@/features/messages/hooks/useMessagesMobileChrome";
import { MessagesReconnectBanner } from "./MessagesReconnectBanner";

type FilterType = "all" | "unread" | "teams";

interface MessagesWorkspaceProps {
  vm: MessagesViewModel;
}

const FILTERS: FilterType[] = ["all", "unread", "teams"];

export function MessagesWorkspace({ vm }: MessagesWorkspaceProps) {
  const { t } = useTranslation();
  const canSend = useCanSendMessages();
  const mobileThreadOpen =
    vm.isMobile &&
    !vm.showMobileSidebar &&
    Boolean(vm.currentChannel) &&
    !vm.showDirectMessageDialog;

  useMessagesMobileChrome(mobileThreadOpen);

  return (
    <div
      className={cn(
        "messages-page flex h-full min-h-0 max-w-full flex-col overflow-x-hidden bg-muted/30",
        mobileThreadOpen && "messages-page--mobile-thread",
      )}
    >
      {!mobileThreadOpen ? (
      <header className="shrink-0 border-b bg-background py-2.5">
        <MessagesReconnectBanner visible={!vm.liveUpdatesConnected} />
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold">{t("common.messages")}</h1>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {canSend ? (
              <Button
                size="sm"
                variant={vm.showDirectMessageDialog ? "default" : "outline"}
                data-testid="new-chat"
                onClick={() => {
                  vm.closeThread();
                  vm.setShowDirectMessageDialog(true);
                  if (vm.isMobile) {
                    vm.setCurrentChannelId(null);
                    vm.setShowMobileSidebar(true);
                  }
                }}
              >
                {t("messages.newChat")}
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" asChild>
              <Link to="/app/company-updates">{t("common.companyUpdates")}</Link>
            </Button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div
            className="inline-flex shrink-0 rounded-lg border bg-muted/40 p-0.5"
            role="tablist"
            aria-label={t("messages.chatFilters")}
          >
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={vm.activeFilter === filter}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  vm.activeFilter === filter
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => vm.setActiveFilter(filter)}
              >
                {filter === "all"
                  ? t("messages.filterAll")
                  : filter === "unread"
                    ? t("messages.filterUnread")
                    : t("messages.filterGroups")}
              </button>
            ))}
          </div>

          <Label htmlFor="message-roster-search" className="sr-only">
            {t("messages.searchChats")}
          </Label>
          <Input
            id="message-roster-search"
            className="h-8 min-w-[10rem] flex-1 sm:max-w-[14rem]"
            value={vm.query}
            onChange={(event) => vm.setQuery(event.target.value)}
            placeholder={t("messages.searchChats")}
          />
        </div>

        {vm.channels.length > 0 && vm.filteredChannels.length === 0 ? (
          <p
            className="mt-2 text-sm text-muted-foreground"
            data-testid="message-roster-empty"
          >
            {t("messages.noChatsMatchSearch")}
          </p>
        ) : null}
      </header>
      ) : null}

      <div className="min-h-0 flex-1 overflow-hidden">
        {vm.isMobile ? (
          <MessagesMobileLayout vm={vm} canSend={canSend} />
        ) : (
          <MessagesDesktopLayout vm={vm} canSend={canSend} />
        )}
      </div>
    </div>
  );
}