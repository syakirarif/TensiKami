import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/app-shell";
import { SwRegister } from "@/components/shell/sw-register";
import { listProfiles } from "@/lib/data/profiles";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [profiles, cookieStore] = await Promise.all([
    createClient().then(listProfiles),
    cookies(),
  ]);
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
