import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { SwRegister } from "@/components/shell/sw-register";
import { getIsActive, getMustChangePassword } from "@/lib/data/account";
import { LOGIN_ERRORS } from "@/lib/data/auth";
import { listProfiles } from "@/lib/data/profiles";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const client = await createClient();
  const [active, mustChange, profiles, cookieStore] = await Promise.all([
    getIsActive(client),
    getMustChangePassword(client),
    listProfiles(client),
    cookies(),
  ]);
  // Not a redirect: /login sends a signed-in browser back here. Keluar ends the session.
  if (!active)
    return (
      <main className="mx-auto flex max-w-[40rem] flex-col gap-4 px-4 py-8">
        <h1 className="text-h1 font-bold">{LOGIN_ERRORS.disabled}</h1>
        <SignOutButton />
      </main>
    );
  // PRD §13 US10: a temporary password opens no other page until it is replaced.
  if (mustChange) redirect("/ganti-password");
  return (
    <AppShell
      profiles={profiles.map(({ id, nickname }) => ({ id, nickname }))}
      lastProfile={cookieStore.get("last_profile")?.value}
    >
      <SwRegister />
      {children}
    </AppShell>
  );
}
