"use client";

import { useSyncExternalStore } from "react";

type Platform = "ios" | "android" | null;

const standaloneQuery = "(display-mode: standalone)";

function subscribe(onChange: () => void) {
  const query = matchMedia(standaloneQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// iPadOS reports itself as a Mac; touch points tell them apart.
function platform(): Platform {
  const standalone =
    matchMedia(standaloneQuery).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "android";
}

// PRD §7 InstallGuide, §13 US9. Hidden once opened from the Home Screen.
export function InstallGuide() {
  // The server cannot know the device, so it renders nothing and the client fills in.
  const shown = useSyncExternalStore(subscribe, platform, () => null);
  if (!shown) return null;
  return (
    <section
      aria-labelledby="install-title"
      className="card flex flex-col gap-3"
    >
      <h2 id="install-title" className="text-title font-bold">
        Pasang di Layar Utama
      </h2>
      {shown === "ios" ? (
        <>
          <p>
            Di iPhone, notifikasi pengingat hanya tiba jika TensiKami dipasang
            di Layar Utama dan dibuka dari sana.
          </p>
          <ol className="list-decimal pl-6">
            <li>
              Di Safari, ketuk tombol Bagikan (kotak dengan panah ke atas).
            </li>
            <li>Pilih Tambahkan ke Layar Utama, lalu ketuk Tambah.</li>
            <li>Buka TensiKami dari Layar Utama, lalu aktifkan notifikasi.</li>
          </ol>
        </>
      ) : (
        <>
          <p>TensiKami bisa dipasang seperti aplikasi biasa.</p>
          <ol className="list-decimal pl-6">
            <li>Di Chrome, buka menu (titik tiga).</li>
            <li>Pilih Instal aplikasi atau Tambahkan ke layar utama.</li>
            <li>Buka TensiKami dari layar utama.</li>
          </ol>
        </>
      )}
    </section>
  );
}
