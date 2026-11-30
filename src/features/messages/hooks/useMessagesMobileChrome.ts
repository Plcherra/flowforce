import { useEffect } from "react";

const ROOT_ATTR = "data-messages-mobile-thread";

/** Hides bottom tab bar and drops main padding while a phone thread is open. */
export function useMessagesMobileChrome(active: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    if (active) {
      root.setAttribute(ROOT_ATTR, "true");
    } else {
      root.removeAttribute(ROOT_ATTR);
    }
    return () => {
      root.removeAttribute(ROOT_ATTR);
    };
  }, [active]);
}