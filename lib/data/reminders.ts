import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/database.types";
import { type ReminderInput, reminderSchema } from "@/lib/schemas";

type Client = SupabaseClient<Database>;

export type ReminderMutationResult = { ok: true } | { error: string };

const NOT_FOUND = "Pengingat tidak ditemukan. Mungkin sudah dihapus.";
const NO_PROFILE = "Profil tidak ditemukan. Mungkin sudah dihapus.";

const isId = (id: string) => z.uuid().safeParse(id).success;

export async function listReminders(client: Client) {
  const { data } = await client
    .from("reminders")
    .select("id, label, time_local, days_of_week, enabled, profile_id")
    .order("time_local")
    .order("created_at")
    .throwOnError();
  return data;
}

// RLS also rejects a foreign profile_id; checking first gives a readable message instead of an error.
async function parseReminders(
  client: Client,
  inputs: ReminderInput[],
): Promise<
  | { error: string }
  | {
      rows: {
        label: string;
        time_local: string;
        days_of_week: number[];
        profile_id: string | null;
      }[];
    }
> {
  const rows = [];
  for (const input of inputs) {
    const parsed = reminderSchema.safeParse(input);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    rows.push({
      label: parsed.data.label,
      time_local: parsed.data.timeLocal,
      days_of_week: parsed.data.daysOfWeek,
      profile_id: parsed.data.profileId,
    });
  }
  const profileIds = [...new Set(rows.map((row) => row.profile_id))].filter(
    (id) => id !== null,
  );
  if (profileIds.length) {
    const { data } = await client
      .from("profiles")
      .select("id")
      .in("id", profileIds)
      .throwOnError();
    if (data.length !== profileIds.length) return { error: NO_PROFILE };
  }
  return { rows };
}

// Several at once for the "pagi dan malam" button: one insert, so it saves both or neither.
export async function createReminders(
  client: Client,
  inputs: ReminderInput[],
): Promise<ReminderMutationResult> {
  const parsed = await parseReminders(client, inputs);
  if ("error" in parsed) return parsed;
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  await client
    .from("reminders")
    .insert(parsed.rows.map((row) => ({ ...row, owner_id: auth.claims.sub })))
    .throwOnError();
  return { ok: true };
}

// last_sent_date stays: an edit right after a notification must not send it twice that day.
export async function updateReminder(
  client: Client,
  id: string,
  input: ReminderInput,
): Promise<ReminderMutationResult> {
  if (!isId(id)) return { error: NOT_FOUND };
  const parsed = await parseReminders(client, [input]);
  if ("error" in parsed) return parsed;
  const { data } = await client
    .from("reminders")
    .update(parsed.rows[0])
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true } : { error: NOT_FOUND };
}

export async function setReminderEnabled(
  client: Client,
  id: string,
  enabled: boolean,
): Promise<ReminderMutationResult> {
  if (!isId(id) || typeof enabled !== "boolean") return { error: NOT_FOUND };
  const { data } = await client
    .from("reminders")
    .update({ enabled })
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true } : { error: NOT_FOUND };
}

export async function deleteReminder(
  client: Client,
  id: string,
): Promise<ReminderMutationResult> {
  if (!isId(id)) return { error: NOT_FOUND };
  const { data } = await client
    .from("reminders")
    .delete()
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true } : { error: NOT_FOUND };
}
