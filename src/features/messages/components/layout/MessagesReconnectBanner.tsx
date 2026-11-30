import { useTranslation } from "react-i18next";
import React from "react";
import { WifiOff } from "lucide-react";

interface MessagesReconnectBannerProps {
  visible: boolean;
}

export function MessagesReconnectBanner({ visible }: MessagesReconnectBannerProps) {
  const { t } = useTranslation();
  if (!visible) return null;

  return (
    <div
      className="flex items-center justify-center gap-2 border-b bg-amber-50 px-3 py-1.5 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
      role="status"
      data-testid="messages-reconnect-banner"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{t("messages.reconnectingLiveUpdates")}</span>
    </div>
  );
}