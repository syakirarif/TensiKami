import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// shortcut: oldest profile is the default until the last_profile cookie exists (T3, ProfileSwitcher).
export async function getDefaultProfile(client: SupabaseClient<Database>) {
  const { data } = await client
    .from("profiles")
    .select("id, nickname")
    .order("created_at")
    .order("id")
    .limit(1)
    .single()
    .throwOnError();
  return data;
}
