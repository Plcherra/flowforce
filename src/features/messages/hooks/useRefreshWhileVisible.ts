import { useEffect, useRef } from "react";

const DEFAULT_INTERVAL_MS = 4000;
const REALTIME_FALLBACK_INTERVAL_MS = 90_000;
const MAX_BACKOFF_INTERVAL_MS = 30_000;

export interface RefreshWhileVisibleOptions {
  /** When live realtime is connected, poll only as a rare safety net. */
  realtimeSubscribed?: boolean;
  baseIntervalMs?: number;
  maxIntervalMs?: number;
}

export function useRefreshWhileVisible(
  enabled: boolean,
  refresh: () => void,
  options?: RefreshWhileVisibleOptions,
) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const realtimeSubscribed = options?.realtimeSubscribed ?? false;
  const baseIntervalMs = options?.baseIntervalMs ?? DEFAULT_INTERVAL_MS;
  const maxIntervalMs = options?.maxIntervalMs ?? MAX_BACKOFF_INTERVAL_MS;

  useEffect(() => {
    if (!enabled) return;

    let backoffMs = baseIntervalMs;
    let timer: number | undefined;

    const schedule = () => {
      const delay = realtimeSubscribed
        ? REALTIME_FALLBACK_INTERVAL_MS
        : Math.min(backoffMs, maxIntervalMs);
      timer = window.setTimeout(tick, delay);
    };

    const tick = () => {
      if (document.visibilityState !== "visible") {
        schedule();
        return;
      }
      refreshRef.current();
      if (!realtimeSubscribed) {
        backoffMs = Math.min(backoffMs * 1.6, maxIntervalMs);
      }
      schedule();
    };

    const onFocus = () => {
      if (document.visibilityState !== "visible") return;
      backoffMs = baseIntervalMs;
      refreshRef.current();
    };

    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    schedule();

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
    };
  }, [baseIntervalMs, enabled, maxIntervalMs, realtimeSubscribed]);
}