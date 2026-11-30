"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isNativeApp } from "@/lib/mobile/isNativeApp";

export function MobileNativeOfflineScreen() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!isNativeApp()) {
      return;
    }

    let removeNetwork = () => undefined;
    let removeWindow = () => undefined;

    const bootstrap = async () => {
      try {
        const { Network } = await import("@capacitor/network");
        const status = await Network.getStatus();
        setOffline(!status.connected);

        const handle = await Network.addListener("networkStatusChange", (next) => {
          setOffline(!next.connected);
        });
        removeNetwork = () => {
          void handle.remove();
        };
      } catch {
        const updateFromNavigator = () => {
          setOffline(!window.navigator.onLine);
        };
        updateFromNavigator();
        window.addEventListener("online", updateFromNavigator);
        window.addEventListener("offline", updateFromNavigator);
        removeWindow = () => {
          window.removeEventListener("online", updateFromNavigator);
          window.removeEventListener("offline", updateFromNavigator);
        };
      }
    };

    void bootstrap();

    return () => {
      removeNetwork();
      removeWindow();
    };
  }, []);

  if (!offline) {
    return null;
  }

  return (
    <div
      className="native-offline-screen fixed inset-0 z-[100] flex items-center justify-center bg-background/95 px-6 backdrop-blur-sm"
      role="alertdialog"
      aria-labelledby="native-offline-title"
      aria-describedby="native-offline-body"
    >
      <div className="max-w-sm text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border bg-muted">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 id="native-offline-title" className="text-lg font-semibold">
          {t("mobile.native.offlineTitle")}
        </h2>
        <p id="native-offline-body" className="mt-2 text-sm text-muted-foreground">
          {t("mobile.native.offlineBody")}
        </p>
        <Button
          type="button"
          className="mt-4 min-h-11"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          {t("mobile.native.offlineRetry")}
        </Button>
      </div>
    </div>
  );
}