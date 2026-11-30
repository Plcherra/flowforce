export const FLOWFORCE_PRODUCTION_SERVER_URL = "https://flowforce.uk";

export const CAPACITOR_ALLOW_NAVIGATION = [
  "localhost",
  "127.0.0.1",
  "*.flowforce.app",
  "flowforce.app",
  "flowforce.uk",
  "www.flowforce.uk",
  "*.flowforce.uk",
] as const;

export const MOBILE_NATIVE_AUTH_CALLBACK_URL = "com.flowforce.app://auth/callback";

export function resolveCapacitorServerUrl(): string {
  const fromEnv = process.env.CAPACITOR_SERVER_URL?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return FLOWFORCE_PRODUCTION_SERVER_URL;
}

export function isCleartextCapacitorServer(url: string): boolean {
  return url.startsWith("http://");
}

export function isCapacitorServerContractReady() {
  return (
    FLOWFORCE_PRODUCTION_SERVER_URL === "https://flowforce.uk" &&
    CAPACITOR_ALLOW_NAVIGATION.includes("flowforce.uk") &&
    CAPACITOR_ALLOW_NAVIGATION.includes("www.flowforce.uk")
  );
}