import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// PRD §10 order (?p=, cookie, oldest); RLS drops foreign ids, and matching in JS needs no uuid check.
export async function resolveActiveProfile(
  client: SupabaseClient<Database>,
  { p, lastProfile }: { p?: string | string[]; lastProfile?: string },
) {
  const { data: profiles } = await client
    .from("profiles")
    .select("id, nickname")
    .order("created_at")
    .order("id")
    .throwOnError();
  const active =
    profiles.find((profile) => profile.id === p) ??
    profiles.find((profile) => profile.id === lastProfile) ??
    profiles[0];
  // Every account keeps at least one profile (PRD §9), so none is broken data, not an empty state.
  if (!active) throw new Error("account has no profile");
  return active;
}
