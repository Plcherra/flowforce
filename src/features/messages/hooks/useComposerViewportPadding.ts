import { useEffect, useState } from "react";

/**
 * Keeps the sticky composer above the on-screen keyboard on mobile browsers.
 */
export function useComposerViewportPadding(enabled: boolean) {
  const [paddingBottom, setPaddingBottom] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !window.visualViewport) {
      setPaddingBottom(0);
      return;
    }

    const viewport = window.visualViewport;
    const sync = () => {
      const offset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      setPaddingBottom(offset);
    };

    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
    };
  }, [enabled]);

  return paddingBottom;
}