"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

export function useSmartBack(fallbackHref: string = "/") {
  const router = useRouter();

  const goBack = useCallback(() => {
    let cameFromSameOrigin = false;
    try {
      if (typeof document !== "undefined" && document.referrer) {
        cameFromSameOrigin =
          new URL(document.referrer).origin === window.location.origin;
      }
    } catch {
      cameFromSameOrigin = false;
    }

    if (cameFromSameOrigin && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }, [router, fallbackHref]);

  return goBack;
}
