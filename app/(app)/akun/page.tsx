import type { Metadata } from "next";
import Link from "next/link";
import { AiSwitch } from "@/components/account/ai-switch";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { getAiConsent } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Akun · TensiKami" };

export default async function AkunPage({ searchParams }: PageProps<"/akun">) {
  const { p } = await searchParams;
  const aiOn = await getAiConsent(await createClient());
  return (
    <>
      <h1 className="text-h1 font-bold">Akun</h1>
      {/* PRD §6 Akun: profiles are managed from here too, not only from the ProfileSwitcher. */}
      <Link
        href={
          typeof p === "string"
            ? `/profil?p=${encodeURIComponent(p)}`
            : "/profil"
        }
        className="btn btn-secondary w-full"
      >
        Kelola profil
      </Link>
      <section className="card">
        <ThemeToggle />
      </section>
      <section className="card">
        <AiSwitch on={aiOn} />
      </section>
      {/* D22: a plain POST underneath, so it works before hydration and can send Clear-Site-Data. */}
      <SignOutButton />
    </>
  );
}
