import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { LatestReadingCard } from "@/components/readings/latest-reading-card";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import { getLatestReading } from "@/lib/data/readings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Beranda · TensiKami" };

export default async function BerandaPage({ searchParams }: PageProps<"/">) {
  const client = await createClient();
  const profile = await resolveActiveProfile(client, {
    p: (await searchParams).p,
    lastProfile: (await cookies()).get("last_profile")?.value,
  });
  const latest = await getLatestReading(client, profile.id);
  return (
    <>
      <h1 className="text-h1 font-bold">Beranda</h1>
      {latest ? (
        <LatestReadingCard reading={latest} />
      ) : (
        <section className="card flex flex-col gap-4">
          <p>Belum ada pengukuran untuk {profile.nickname}.</p>
          <Link href={`/catat?p=${profile.id}`} className="btn btn-primary">
            Catat pengukuran pertama
          </Link>
        </section>
      )}
    </>
  );
}
