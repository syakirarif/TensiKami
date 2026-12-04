import type { Metadata } from "next";
import { AiSwitch } from "@/components/account/ai-switch";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { SettingsMenu } from "@/components/settings/settings-menu";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { getAiConsent, getIsAdmin } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengaturan · TensiKami" };

export default async function PengaturanPage({
  searchParams,
}: PageProps<"/pengaturan">) {
  const { p } = await searchParams;
  const client = await createClient();
  const [aiOn, isAdmin] = await Promise.all([
    getAiConsent(client),
    getIsAdmin(client),
  ]);
  return (
    <>
      <h1 className="text-h1 font-bold">Pengaturan</h1>
      <SettingsMenu
        p={typeof p === "string" ? p : undefined}
        isAdmin={isAdmin}
      />
      <section className="card">
        <ThemeToggle />
      </section>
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
