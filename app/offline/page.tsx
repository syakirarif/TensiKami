import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline · TensiKami" };

// D12: precached by public/sw.js and shown when a page cannot load. Static: no session, no user data.
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col gap-6 px-4 py-10">
      <header>
        <p className="text-title font-bold text-primary">TensiKami</p>
      </header>
      <main id="main" className="flex flex-col gap-6">
        <h1 className="text-h1 font-bold">Kamu sedang offline</h1>
        <p>
          TensiKami butuh internet untuk membuka data tensi. Sambungkan
          internet, lalu coba lagi.
        </p>
        <Link href="/" className="btn btn-primary w-full">
          Coba lagi
        </Link>
      </main>
    </div>
  );
}
