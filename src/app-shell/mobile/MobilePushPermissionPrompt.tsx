"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BellRing } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isNativeApp } from "@/lib/mobile/isNativeApp";

type MobilePushPermissionPromptProps = {
  userId: string | null | undefined;
};

export function MobilePushPermissionPrompt({
  userId,
}: MobilePushPermissionPromptProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!userId || !isNativeApp()) {
      setVisible(false);
      return;
    }

    let cancelled = false;

    const checkPermission = async () => {
      try {
        const { PushNotifications } = await import("@capacitor/push-notifications");
        const permissions = await PushNotifications.checkPermissions();
        if (!cancelled && permissions.receive === "prompt") {
          setVisible(true);
        }
      } catch {
        if (!cancelled) {
          setVisible(false);
        }
      }
    };

    void checkPermission();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!visible) {
    return null;
  }

  return (
    <section
      className="border-b border-primary/20 bg-primary/5 px-4 py-3"
      aria-label={t("mobile.native.pushPromptTitle")}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t("mobile.native.pushPromptTitle")}</p>
            <p className="text-xs text-muted-foreground">
              {t("mobile.native.pushPromptBody")}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            size="sm"
            className="min-h-9"
            onClick={() => {
              setVisible(false);
              void import("@capacitor/push-notifications")
                .then(async ({ PushNotifications }) => {
                  const result = await PushNotifications.requestPermissions();
                  if (result.receive === "granted") {
                    await PushNotifications.register();
                  }
                })
                .catch(() => undefined);
            }}
          >
            {t("mobile.native.pushPromptEnable")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-9"
            onClick={() => setVisible(false)}
          >
            {t("mobile.native.pushPromptDismiss")}
          </Button>
        </div>
      </div>
    </section>
  );
}