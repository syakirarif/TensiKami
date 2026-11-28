import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { listProfiles } from "@/lib/data/profiles";
import { pickActiveProfile } from "@/lib/profile";

// PRD §10 order (?p=, cookie, oldest); RLS drops foreign ids, and matching in JS needs no uuid check.
export async function resolveActiveProfile(
  client: SupabaseClient<Database>,
  choice: { p?: string | string[]; lastProfile?: string },
) {
  const profiles = await listProfiles(client);
  const active = pickActiveProfile(profiles, choice);
  // Every account keeps at least one profile (PRD §9), so none is broken data, not an empty state.
  if (!active) throw new Error("account has no profile");
  return { id: active.id, nickname: active.nickname };
}
