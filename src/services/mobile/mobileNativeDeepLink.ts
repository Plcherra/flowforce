import {
  FLOWFORCE_PRODUCTION_SERVER_URL,
  MOBILE_NATIVE_AUTH_CALLBACK_URL,
} from "@/services/mobile/capacitorServerContract";
import {
  buildSameOriginAuthUrl,
  mobileAuthRouteContract,
} from "@/services/mobile/mobileAuthRouting";
import { isNativeApp } from "@/lib/mobile/isNativeApp";

export {
  FLOWFORCE_PRODUCTION_SERVER_URL,
  MOBILE_NATIVE_AUTH_CALLBACK_URL,
};

export function getMobileNativeAuthCallbackUrl() {
  return MOBILE_NATIVE_AUTH_CALLBACK_URL;
}

export function resolveNativeDeepLinkToWebUrl(deepLink: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    if (
      deepLink.startsWith(`${MOBILE_NATIVE_AUTH_CALLBACK_URL}`) ||
      deepLink.startsWith("com.flowforce.app://")
    ) {
      const parsed = new URL(deepLink);
      const webOrigin =
        window.location.origin || FLOWFORCE_PRODUCTION_SERVER_URL;
      const target = new URL(
        `/auth${parsed.search}${parsed.hash}`,
        webOrigin,
      );
      return target.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export function getMobileAuthEmailRedirectUrl(
  kind: "signup" | "password_reset",
): string {
  if (isNativeApp()) {
    return getMobileNativeAuthCallbackUrl();
  }

  if (kind === "signup") {
    return buildSameOriginAuthUrl(mobileAuthRouteContract.signup);
  }

  return buildSameOriginAuthUrl(mobileAuthRouteContract.reset);
}

export const mobileAuthNativeRedirectAllowlist = [
  "https://flowforce.uk/**",
  MOBILE_NATIVE_AUTH_CALLBACK_URL,
  "com.flowforce.app://**",
] as const;

export function isMobileNativeDeepLinkReady() {
  return (
    mobileAuthNativeRedirectAllowlist.includes(
      MOBILE_NATIVE_AUTH_CALLBACK_URL,
    ) &&
    mobileAuthNativeRedirectAllowlist.some((entry) =>
      entry.includes("flowforce.uk"),
    )
  );
}