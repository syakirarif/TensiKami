import type { Metadata } from "next";
import { getDefaultProfile } from "@/lib/data/profiles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Beranda · TensiKami" };

export default async function BerandaPage() {
  const profile = await getDefaultProfile(await createClient());
  return (
    <>
      <h1 className="text-h1 font-bold">Beranda</h1>
      {/* "Catat pengukuran pertama" arrives with the Catat page in T2.9 (R-26). */}
      <section className="card">
        <p>Belum ada pengukuran untuk {profile.nickname}.</p>
      </section>
    </>
  );
}
