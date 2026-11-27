import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Filtered by id because an admin's select policy returns every account.
export async function getAccountTimezone(client: SupabaseClient<Database>) {
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  const { data: account } = await client
    .from("app_users")
    .select("timezone")
    .eq("id", auth.claims.sub)
    .single()
    .throwOnError();
  return account.timezone;
}
