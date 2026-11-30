import type { Metadata } from "next";
import Link from "next/link";
import { AiSwitch } from "@/components/account/ai-switch";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { getAiConsent, getIsAdmin } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Akun · TensiKami" };

export default async function AkunPage({ searchParams }: PageProps<"/akun">) {
  const { p } = await searchParams;
  const client = await createClient();
  const [aiOn, isAdmin] = await Promise.all([
    getAiConsent(client),
    getIsAdmin(client),
  ]);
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
      {/* PRD §6: Panduan has no bottom nav item; Akun is its entry. */}
      <Link href="/panduan" className="btn btn-secondary w-full">
        Panduan
      </Link>
      <section className="card">
        <ThemeToggle />
      </section>
      {isAdmin && (
        <Link href="/admin" className="btn btn-secondary w-full">
          Admin
        </Link>
      )}
      <section className="card">
        <AiSwitch on={aiOn} />
      </section>
      <section
        aria-labelledby="ganti-password"
        className="card flex flex-col gap-4"
      >
        <h2 id="ganti-password" className="text-title font-bold">
          Ganti password
        </h2>
        <ChangePasswordForm mode="normal" />
      </section>
      {/* D22: a plain POST underneath, so it works before hydration and can send Clear-Site-Data. */}
      <SignOutButton />
    </>
  );
}
