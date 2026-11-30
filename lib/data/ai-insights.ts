import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AI_ACCOUNT_DAILY_LIMIT,
  AI_DAILY_LIMIT,
  AI_MESSAGES,
  AI_MIN_READINGS,
  isMinor,
  notEnoughText,
} from "@/lib/ai";
import type { Database } from "@/lib/database.types";
import { listReadings } from "@/lib/data/readings";
import type { InsightResult } from "@/lib/gemini";
import { buildGeminiInput, type GeminiInput } from "@/lib/gemini-input";
import { todayIn } from "@/lib/profile";
import { rangeBounds } from "@/lib/range";
import { aiInsightRequestSchema } from "@/lib/schemas";

type Client = SupabaseClient<Database>;

const INSIGHT_COLUMNS =
  "id, created_at, range_start, range_end, reading_count, model, content";

// PRD §10: the latest per profile, whatever its range, so reopening Beranda never calls Gemini.
export async function getLatestInsight(client: Client, profileId: string) {
  const { data } = await client
    .from("ai_insights")
    .select(INSIGHT_COLUMNS)
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
    .throwOnError();
  return data;
}

export type Insight = NonNullable<Awaited<ReturnType<typeof getLatestInsight>>>;

type Reply = { status: number; body: Record<string, unknown> };

// PRD §9 POST /api/ai/insight with the user's session: RLS hides other accounts' profiles (404)
// and lets the insert through only for an own profile.
export async function createInsight(
  client: Client,
  body: unknown,
  generate: (input: GeminiInput) => Promise<InsightResult>,
  now = new Date(),
): Promise<Reply> {
  const parsed = aiInsightRequestSchema.safeParse(body);
  if (!parsed.success)
    return { status: 400, body: { error: AI_MESSAGES.invalid } };
  const { profileId, from, to } = parsed.data;

  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  // Filtered by id because an admin's select policy returns every account.
  const { data: account } = await client
    .from("app_users")
    .select("timezone, ai_consent_at")
    .eq("id", auth.claims.sub)
    .single()
    .throwOnError();
  const { data: profile } = await client
    .from("profiles")
    .select("full_name, nickname, sex, birth_date, height_cm, weight_kg")
    .eq("id", profileId)
    .maybeSingle()
    .throwOnError();
  if (!profile) return { status: 404, body: { error: AI_MESSAGES.notFound } };
  if (!account.ai_consent_at)
    return { status: 403, body: { error: AI_MESSAGES.consent } };

  const timeZone = account.timezone;
  const today = todayIn(timeZone, now);
  if (isMinor(profile.birth_date, today))
    return { status: 403, body: { error: AI_MESSAGES.minor } };

  const bounds = rangeBounds({ kind: "custom", from, to }, timeZone, now);
  const readings = await listReadings(client, profileId, bounds);
  if (readings.length < AI_MIN_READINGS)
    return {
      status: 422,
      body: { error: notEnoughText(readings.length), count: readings.length },
    };

  // shortcut: count then insert is not atomic, so two parallel requests can make a 6th; the card
  // disables its button while one runs. Move to a DB check if the limit must be exact.
  const dayStart = rangeBounds(
    { kind: "custom", from: today, to: today },
    timeZone,
    now,
  ).gte!;
  // RLS limits ai_insights to this account's profiles, so the second count is the account total.
  const countToday = async (forProfile: boolean) => {
    let query = client
      .from("ai_insights")
      .select("id", { count: "exact", head: true })
      .gte("created_at", dayStart);
    if (forProfile) query = query.eq("profile_id", profileId);
    return (await query.throwOnError()).count ?? 0;
  };
  if (
    (await countToday(true)) >= AI_DAILY_LIMIT ||
    (await countToday(false)) >= AI_ACCOUNT_DAILY_LIMIT
  )
    return { status: 429, body: { error: AI_MESSAGES.limit } };

  const result = await generate(
    buildGeminiInput({ profile, readings, timeZone, today, from, to }),
  );
  // Nothing is saved on a failed or invalid answer (PRD §13 US6).
  if ("error" in result)
    return {
      status: result.error === "invalid" ? 502 : 503,
      body: { error: AI_MESSAGES.unavailable },
    };

  const { data: insight } = await client
    .from("ai_insights")
    .insert({
      profile_id: profileId,
      range_start: bounds.gte!,
      range_end: bounds.lt!,
      reading_count: readings.length,
      model: result.model,
      content: result.content,
    })
    .select(INSIGHT_COLUMNS)
    .single()
    .throwOnError();
  return { status: 200, body: insight };
}
