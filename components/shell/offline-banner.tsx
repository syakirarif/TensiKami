"use client";

import { WifiSlash } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

// The server render assumes online, so the save button is never disabled in the HTML.
export function useOnline() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" className="empty:hidden">
      {!online && (
        <p className="flex items-center gap-3 rounded-md border-[1.5px] border-border-strong bg-bg px-4 py-3 font-semibold">
          <WifiSlash
            size={20}
            weight="bold"
            aria-hidden="true"
            className="shrink-0"
          />
          Kamu sedang offline. Pengukuran belum bisa disimpan.
        </p>
      )}
    </div>
  );
}
