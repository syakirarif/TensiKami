"use client";

import { useEffect } from "react";

// D12. updateViaCache "none": the browser always checks /sw.js itself for a new version.
export function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) =>
        console.error({
          event: "sw_register_failed",
          message: error instanceof Error ? error.message : String(error),
        }),
      );
  }, []);
  return null;
}
