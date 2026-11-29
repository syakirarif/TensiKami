"use client";

import { Bell } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

type Status = "checking" | "unsupported" | "default" | "active" | "denied";

// The public key is base64url text; subscribe() wants the raw bytes on older Safari.
function keyBytes(base64url: string) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

const supported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

async function saveOnServer(subscription: PushSubscription) {
  const response = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(subscription),
  });
  if (!response.ok) throw new Error(`subscribe ${response.status}`);
}

export function PushPermissionBanner() {
  const [status, setStatus] = useState<Status>("checking");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  // Reads the current state only: requestPermission() is never called here (PRD §13 US8).
  useEffect(() => {
    let live = true;
    void (async () => {
      if (!supported()) return live && setStatus("unsupported");
      if (Notification.permission === "denied")
        return live && setStatus("denied");
      // ready never settles when registration failed (Firefox private mode); say unsupported then.
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(resolve, 10_000, null)),
      ]);
      if (!registration) return live && setStatus("unsupported");
      const subscription = await registration.pushManager.getSubscription();
      if (Notification.permission !== "granted" || !subscription)
        return live && setStatus("default");
      // Keeps the server row on this account, e.g. after another family member signed out here.
      await saveOnServer(subscription).catch(() => undefined);
      if (live) setStatus("active");
    })();
    return () => {
      live = false;
    };
  }, []);

  const enable = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "default");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(
            process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
          ),
        }));
      await saveOnServer(subscription);
      setStatus("active");
    } catch (error) {
      console.error({
        event: "push_subscribe_failed",
        message: error instanceof Error ? error.message : String(error),
      });
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="push-title"
      className="card flex min-h-28 flex-col gap-3"
    >
      <h2
        id="push-title"
        className="flex items-center gap-2 text-title font-bold"
      >
        <Bell size={24} weight="bold" aria-hidden="true" />
        Notifikasi di HP ini
      </h2>
      <div role="status" className="flex flex-col gap-3 empty:hidden">
        {status === "unsupported" && (
          <p>Browser ini belum bisa menerima notifikasi pengingat.</p>
        )}
        {status === "active" && <p>Notifikasi aktif di HP ini.</p>}
        {status === "default" && (
          <p>
            Notifikasi belum aktif di HP ini. Pengingat hanya tiba jika
            notifikasi diizinkan.
          </p>
        )}
        {status === "denied" && (
          <p className="font-semibold">
            Izin notifikasi ditolak. Izinkan lagi dari pengaturan, lalu buka
            ulang halaman ini.
          </p>
        )}
        {failed && (
          <p className="font-semibold text-error">
            Notifikasi gagal diaktifkan. Coba lagi.
          </p>
        )}
      </div>
      {status === "default" && (
        <button
          type="button"
          className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
          disabled={busy}
          onClick={enable}
        >
          {busy ? "Mengaktifkan…" : "Aktifkan notifikasi"}
        </button>
      )}
      {status === "denied" && (
        <div className="flex flex-col gap-3">
          <div>
            <h3 className="font-semibold">Android (Chrome)</h3>
            <ol className="list-decimal pl-6">
              <li>Buka menu Chrome (titik tiga), lalu Setelan.</li>
              <li>Pilih Setelan situs, lalu Notifikasi.</li>
              <li>Izinkan notifikasi untuk TensiKami.</li>
            </ol>
            <p className="text-text-muted">
              Jika TensiKami sudah terpasang: Setelan HP, Aplikasi, TensiKami,
              Notifikasi.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">iPhone</h3>
            <ol className="list-decimal pl-6">
              <li>Buka Pengaturan, lalu Notifikasi.</li>
              <li>Pilih TensiKami.</li>
              <li>Nyalakan Izinkan Notifikasi.</li>
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
