import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";
import { getAccountTimezone } from "@/lib/data/account";
import type { Database } from "@/lib/database.types";
import { todayIn } from "@/lib/profile";
import {
  makeProfileSchema,
  type ProfileInput,
  type ProfileValues,
} from "@/lib/schemas";

type Client = SupabaseClient<Database>;

export type ProfileMutationResult =
  { ok: true; id: string } | { error: string };

const NOT_FOUND = "Profil tidak ditemukan. Mungkin sudah dihapus.";

const isId = (id: string) => z.uuid().safeParse(id).success;

async function parseProfile(client: Client, input: ProfileInput) {
  const today = todayIn(await getAccountTimezone(client));
  return makeProfileSchema(today).safeParse(input);
}

// Column by column, so nothing outside the schema reaches the table (owner_id is set only on insert).
function toRow(values: ProfileValues) {
  return {
    full_name: values.fullName,
    nickname: values.nickname,
    sex: values.sex,
    birth_date: values.birthDate,
    height_cm: values.heightCm,
    weight_kg: values.weightKg,
  };
}

// Oldest first, the same order resolveActiveProfile falls back on. Cached per request and client,
// so the layout and the page read the table once.
export const listProfiles = cache(async function listProfiles(client: Client) {
  const { data } = await client
    .from("profiles")
    .select(
      "id, full_name, nickname, sex, birth_date, height_cm, weight_kg, weight_updated_at",
    )
    .order("created_at")
    .order("id")
    .throwOnError();
  return data;
});

export async function createProfile(
  client: Client,
  input: ProfileInput,
): Promise<ProfileMutationResult> {
  const parsed = await parseProfile(client, input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  const { data } = await client
    .from("profiles")
    .insert({ ...toRow(parsed.data), owner_id: auth.claims.sub })
    .select("id")
    .single()
    .throwOnError();
  return { ok: true, id: data.id };
}

// RLS hides other accounts' rows, so a foreign id updates nothing and reads as not found.
export async function updateProfile(
  client: Client,
  id: string,
  input: ProfileInput,
): Promise<ProfileMutationResult> {
  if (!isId(id)) return { error: NOT_FOUND };
  const parsed = await parseProfile(client, input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data } = await client
    .from("profiles")
    .update(toRow(parsed.data))
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true, id } : { error: NOT_FOUND };
}

// PRD §9: an account keeps at least one profile. The typed nickname is checked here, not only
// in the dialog, because every reading of the profile goes with it (on delete cascade).
// shortcut: count then delete is not atomic, so two tabs deleting the last two profiles at once
// can leave none; move the check into a database function if that ever shows up.
export async function deleteProfile(
  client: Client,
  id: string,
  typedNickname: string,
): Promise<ProfileMutationResult> {
  const { data: profiles } = await client
    .from("profiles")
    .select("id, nickname")
    .throwOnError();
  const target = profiles.find((profile) => profile.id === id);
  if (!target) return { error: NOT_FOUND };
  if (profiles.length < 2)
    return { error: "Profil terakhir tidak bisa dihapus." };
  if (typedNickname.trim() !== target.nickname)
    return { error: "Nama panggilan tidak cocok." };
  const { data } = await client
    .from("profiles")
    .delete()
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true, id } : { error: NOT_FOUND };
}
