"use client";

import { useEffect } from "react";
import { resolveNativeDeepLinkToWebUrl } from "@/services/mobile/mobileNativeDeepLink";
import { getNativePlatform, isNativeApp } from "@/lib/mobile/isNativeApp";
import { MobileNativeOfflineScreen } from "@/app-shell/mobile/MobileNativeOfflineScreen";

const FLOWFORCE_HOST_SUFFIXES = ["flowforce.uk", "flowforce.app"];

function isStayInWebViewUrl(target: URL) {
  const host = target.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") {
    return true;
  }

  return FLOWFORCE_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
}

export function CapacitorNativeShell() {
  useEffect(() => {
    if (!isNativeApp()) {
      return;
    }

    const platform = getNativePlatform();
    document.documentElement.classList.add("capacitor-native", `capacitor-${platform}`);
    document.documentElement.dataset.nativeApp = "true";
    document.documentElement.dataset.nativePlatform = platform;

    let removeBackButton = () => undefined;
    let removeUrlOpen = () => undefined;
    let removeLinkClick = () => undefined;

    const bootstrap = async () => {
      try {
        const [
          { App },
          { Browser },
          { SplashScreen },
          { StatusBar, Style },
        ] = await Promise.all([
          import("@capacitor/app"),
          import("@capacitor/browser"),
          import("@capacitor/splash-screen"),
          import("@capacitor/status-bar"),
        ]);

        await StatusBar.setStyle({ style: Style.Light });
        await StatusBar.setBackgroundColor({ color: "#ffffff" });
        await SplashScreen.hide();

        const backButtonHandle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
            return;
          }
          void App.minimizeApp();
        });
        removeBackButton = () => {
          void backButtonHandle.remove();
        };

        const urlOpenHandle = await App.addListener("appUrlOpen", (event) => {
          const resolved = resolveNativeDeepLinkToWebUrl(event.url);
          if (resolved) {
            window.location.assign(resolved);
            return;
          }

          try {
            const target = new URL(event.url);
            if (isStayInWebViewUrl(target)) {
              window.location.assign(event.url);
            }
          } catch {
            // Ignore malformed deep links.
          }
        });
        removeUrlOpen = () => {
          void urlOpenHandle.remove();
        };

        const handleDocumentClick = (event: MouseEvent) => {
          const target = event.target;
          if (!(target instanceof Element)) {
            return;
          }

          const anchor = target.closest("a[href]");
          if (!(anchor instanceof HTMLAnchorElement) || !anchor.href) {
            return;
          }

          if (anchor.target !== "_blank" && anchor.getAttribute("target") !== "_blank") {
            return;
          }

          try {
            const url = new URL(anchor.href);
            if (isStayInWebViewUrl(url)) {
              return;
            }

            event.preventDefault();
            event.stopPropagation();
            void Browser.open({ url: anchor.href, presentationStyle: "popover" });
          } catch {
            // Ignore malformed URLs.
          }
        };

        document.addEventListener("click", handleDocumentClick, true);
        removeLinkClick = () => {
          document.removeEventListener("click", handleDocumentClick, true);
        };

        window.dispatchEvent(new Event("resume"));
      } catch {
        // Native plugins are optional during local web development.
      }
    };

    void bootstrap();

    return () => {
      document.documentElement.classList.remove(
        "capacitor-native",
        `capacitor-${platform}`,
      );
      delete document.documentElement.dataset.nativeApp;
      delete document.documentElement.dataset.nativePlatform;
      removeBackButton();
      removeUrlOpen();
      removeLinkClick();
    };
  }, []);

  if (!isNativeApp()) {
    return null;
  }

  return <MobileNativeOfflineScreen />;
}