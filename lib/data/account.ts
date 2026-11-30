import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { Database } from "@/lib/database.types";

// One read per request and client: the layout needs the password flag, Beranda the zone and the consent. Filtered by id
// because an admin's select policy returns every account.
const getAccount = cache(async function getAccount(
  client: SupabaseClient<Database>,
) {
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  const { data } = await client
    .from("app_users")
    .select("timezone, ai_consent_at, must_change_password, role, is_active")
    .eq("id", auth.claims.sub)
    .single()
    .throwOnError();
  return data;
});

export async function getAccountTimezone(client: SupabaseClient<Database>) {
  return (await getAccount(client)).timezone;
}

// PRD §13 US10: a temporary password from the admin must be replaced before any other page.
export async function getMustChangePassword(client: SupabaseClient<Database>) {
  return (await getAccount(client)).must_change_password;
}

// A disabled account can still hold a session; RLS (migration 0006) already gives it no data.
export async function getIsActive(client: SupabaseClient<Database>) {
  return (await getAccount(client)).is_active;
}

// Only shows the Admin link; /admin and the admin actions check is_admin() themselves.
export async function getIsAdmin(client: SupabaseClient<Database>) {
  return (await getAccount(client)).role === "admin";
}

// D16: consent is the time it was given; null means the AI analysis is off for the account.
export async function getAiConsent(client: SupabaseClient<Database>) {
  return (await getAccount(client)).ai_consent_at !== null;
}

// The column grant (migration 0001) lets a user write only this, display_name and timezone.
export async function setAiConsent(
  client: SupabaseClient<Database>,
  on: boolean,
) {
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  await client
    .from("app_users")
    .update({ ai_consent_at: on ? new Date().toISOString() : null })
    .eq("id", auth.claims.sub)
    .throwOnError();
}
