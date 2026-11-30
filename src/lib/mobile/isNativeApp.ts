type CapacitorLike = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

export function getCapacitorRuntime(): CapacitorLike | null {
  if (typeof window === "undefined") {
    return null;
  }

  const runtime = (window as Window & { Capacitor?: CapacitorLike }).Capacitor;
  return runtime ?? null;
}

export function isNativeApp(): boolean {
  return getCapacitorRuntime()?.isNativePlatform?.() === true;
}

export function getNativePlatform(): "ios" | "android" | "web" {
  const platform = getCapacitorRuntime()?.getPlatform?.();
  if (platform === "ios" || platform === "android") {
    return platform;
  }
  return "web";
}