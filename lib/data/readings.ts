import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getAccountTimezone } from "@/lib/data/account";
import type { Database } from "@/lib/database.types";
import {
  makeReadingSchema,
  type ReadingInput,
  type ReadingValues,
} from "@/lib/schemas";

type Client = SupabaseClient<Database>;

export type CreateReadingResult =
  { ok: true } | { needsConfirm: true } | { error: string };
export type ReadingMutationResult = { ok: true } | { error: string };
export type CreateReadingOptions = { confirmDuplicate?: boolean; seq?: number };

const NOT_FOUND = "Pengukuran tidak ditemukan. Mungkin sudah dihapus.";
const DUPLICATE_WINDOW_MS = 2 * 60_000;

async function parseReading(client: Client, input: ReadingInput) {
  return makeReadingSchema(await getAccountTimezone(client)).safeParse(input);
}

// Column by column, so nothing outside the schema reaches the table. profile_id is set only on
// insert: an edit never moves a reading to another profile.
function toRow(values: ReadingValues) {
  return {
    measured_at: values.measuredAt,
    systolic: values.systolic,
    diastolic: values.diastolic,
    pulse: values.pulse,
    period: values.period,
    arm: values.arm,
    medication_timing: values.medicationTiming,
    cuff_ok: values.cuffOk,
    irregular_heartbeat: values.irregularHeartbeat,
    note: values.note,
  };
}

const isId = (id: string) => z.uuid().safeParse(id).success;

// PRD §13 US2: another reading on the same profile within ±2 minutes asks first. The planned
// second measurement (seq=2) sits one minute after the first, so it is never asked.
export async function createReading(
  client: Client,
  input: ReadingInput,
  { confirmDuplicate, seq }: CreateReadingOptions = {},
): Promise<CreateReadingResult> {
  const parsed = await parseReading(client, input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const values = parsed.data;

  if (confirmDuplicate !== true && seq !== 2) {
    const measuredAt = Date.parse(values.measuredAt);
    const { count } = await client
      .from("readings")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", values.profileId)
      .gte(
        "measured_at",
        new Date(measuredAt - DUPLICATE_WINDOW_MS).toISOString(),
      )
      .lte(
        "measured_at",
        new Date(measuredAt + DUPLICATE_WINDOW_MS).toISOString(),
      )
      .throwOnError();
    if (count) return { needsConfirm: true };
  }

  await client
    .from("readings")
    .insert({ ...toRow(values), profile_id: values.profileId })
    .throwOnError();
  return { ok: true };
}

// RLS hides other accounts' rows, so a foreign id updates nothing and reads as not found.
export async function updateReading(
  client: Client,
  id: string,
  input: ReadingInput,
): Promise<ReadingMutationResult> {
  if (!isId(id)) return { error: NOT_FOUND };
  const parsed = await parseReading(client, input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data } = await client
    .from("readings")
    .update(toRow(parsed.data))
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true } : { error: NOT_FOUND };
}

export async function deleteReading(
  client: Client,
  id: string,
): Promise<ReadingMutationResult> {
  if (!isId(id)) return { error: NOT_FOUND };
  const { data } = await client
    .from("readings")
    .delete()
    .eq("id", id)
    .select("id")
    .throwOnError();
  return data.length ? { ok: true } : { error: NOT_FOUND };
}

export async function getLatestReading(client: Client, profileId: string) {
  const { data } = await client
    .from("readings")
    .select("systolic, diastolic, pulse, measured_at")
    .eq("profile_id", profileId)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle()
    .throwOnError();
  return data;
}

// D8: the first measurement of a session is the latest one in the 10 minutes before the second.
export async function getSessionSystolic(
  client: Client,
  profileId: string,
  before: string,
): Promise<number | null> {
  const end = Date.parse(before);
  const { data } = await client
    .from("readings")
    .select("systolic")
    .eq("profile_id", profileId)
    .lt("measured_at", before)
    .gte("measured_at", new Date(end - 10 * 60_000).toISOString())
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle()
    .throwOnError();
  return data?.systolic ?? null;
}

export async function getReading(client: Client, id: string) {
  if (!isId(id)) return null;
  const { data } = await client
    .from("readings")
    .select()
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  return data;
}

// Same as the API's max_rows: past it rows vanish silently, so the page must say so.
export const LIST_LIMIT = 1000;

// shortcut: newest LIST_LIMIT rows only, no paging; add paging when a range holds more.
export async function listReadings(
  client: Client,
  profileId: string,
  { gte, lt }: { gte?: string; lt?: string },
) {
  let query = client
    .from("readings")
    .select(
      "id, measured_at, systolic, diastolic, pulse, period, irregular_heartbeat, arm, medication_timing, note",
    )
    .eq("profile_id", profileId);
  if (gte) query = query.gte("measured_at", gte);
  if (lt) query = query.lt("measured_at", lt);
  const { data } = await query
    .order("measured_at", { ascending: false })
    .limit(LIST_LIMIT)
    .throwOnError();
  return data;
}
