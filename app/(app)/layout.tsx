import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { SwRegister } from "@/components/shell/sw-register";
import { getMustChangePassword } from "@/lib/data/account";
import { listProfiles } from "@/lib/data/profiles";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const client = await createClient();
  const [mustChange, profiles, cookieStore] = await Promise.all([
    getMustChangePassword(client),
    listProfiles(client),
    cookies(),
  ]);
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
