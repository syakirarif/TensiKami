import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { getMustChangePassword } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ganti password · TensiKami" };

// PRD §6 Ganti password wajib. Outside the (app) layout, which sends flagged accounts here.
// proxy.ts already requires a session.
export default async function GantiPasswordPage() {
  if (!(await getMustChangePassword(await createClient()))) redirect("/");
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col gap-6 px-4 py-10">
      <header>
        <p className="text-title font-bold text-primary">TensiKami</p>
      </header>
      <main id="main" className="flex flex-col gap-6">
        <h1 className="text-h1 font-bold">Ganti password</h1>
        <p>
          Password kamu masih password sementara dari admin. Buat password baru
          sebelum mulai mencatat.
        </p>
        <div className="card">
          <ChangePasswordForm mode="required" />
        </div>
        <SignOutButton />
      </main>
    </div>
  );
}
