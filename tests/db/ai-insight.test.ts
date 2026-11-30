import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { maxDuration } from "@/app/api/ai/insight/route";
import { AI_MESSAGES } from "@/lib/ai";
import { createInsight, getLatestInsight } from "@/lib/data/ai-insights";
import type { Database } from "@/lib/database.types";
import { FAKE_INSIGHT, type InsightResult } from "@/lib/gemini";
import type { GeminiInput } from "@/lib/gemini-input";
import { todayIn } from "@/lib/profile";
import { rangeDates } from "@/lib/range";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const admin = adminClient() as SupabaseClient<Database>;
const TZ = "Asia/Jakarta";
const { from, to } = rangeDates({ kind: "days", days: 7 }, TZ);

let a: TestUser, b: TestUser;
let asA: SupabaseClient<Database>, asB: SupabaseClient<Database>;
const ids = { adult: "", few: "", minor: "", limit: "", ofB: "" };

const ok = (): Promise<InsightResult> =>
  Promise.resolve({ ok: true, model: "fake", content: FAKE_INSIGHT });
const fake = (answer: () => Promise<InsightResult> = ok) =>
  vi.fn<(input: GeminiInput) => Promise<InsightResult>>(answer);

async function addProfile(owner: TestUser, fields: Record<string, unknown>) {
  const { data } = await admin
    .from("profiles")
    .insert({
      owner_id: owner.id,
      full_name: "Uji",
      nickname: "Uji",
      ...fields,
    })
    .select("id")
    .single()
    .throwOnError();
  return data.id;
}

// One reading per hour going back from now, all inside the last 7 days.
async function addReadings(profileId: string, count: number) {
  const rows = Array.from({ length: count }, (_, i) => ({
    profile_id: profileId,
    measured_at: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
    systolic: 130 + i,
    diastolic: 80,
    pulse: 70,
    period: "pagi",
    note: "catatan rahasia",
  }));
  await admin.from("readings").insert(rows).throwOnError();
}

const insightCount = async (profileId: string) =>
  (
    await admin
      .from("ai_insights")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profileId)
  ).count;

beforeAll(async () => {
  [a, b] = await Promise.all([createTestUser("ai_a"), createTestUser("ai_b")]);
  [asA, asB] = await Promise.all([clientAs(a), clientAs(b)]);
  await admin
    .from("app_users")
    .update({ ai_consent_at: new Date().toISOString() })
    .eq("id", a.id)
    .throwOnError();

  const today = todayIn(TZ);
  const minorBirth = `${Number(today.slice(0, 4)) - 17}-01-01`;
  ids.adult = await addProfile(a, {
    full_name: "Budi Santoso",
    nickname: "Bapak",
    sex: "L",
    birth_date: "1958-03-12",
  });
  ids.few = await addProfile(a, {});
  ids.minor = await addProfile(a, { birth_date: minorBirth });
  ids.limit = await addProfile(a, {});
  ids.ofB = await addProfile(b, {});
  await Promise.all([
    addReadings(ids.adult, 6),
    addReadings(ids.few, 2),
    addReadings(ids.minor, 5),
    addReadings(ids.limit, 5),
    addReadings(ids.ofB, 5),
  ]);
});

afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(deleteTestUser));
});

describe("createInsight (PRD §9 /api/ai/insight)", () => {
  test("the route may run 30 s", () => {
    expect(maxDuration).toBe(30);
  });

  test.each([
    [null],
    [{ profileId: "x", from, to }],
    [{ profileId: crypto.randomUUID(), from: "kemarin", to }],
    [{ profileId: crypto.randomUUID(), from: to, to: from }],
  ])("rejects body %j with 400", async (body) => {
    const generate = fake();
    expect((await createInsight(asA, body, generate)).status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  test("another account's profile is 404", async () => {
    const generate = fake();
    const reply = await createInsight(
      asA,
      { profileId: ids.ofB, from, to },
      generate,
    );
    expect(reply).toEqual({
      status: 404,
      body: { error: AI_MESSAGES.notFound },
    });
    expect(generate).not.toHaveBeenCalled();
  });

  test("no consent is 403", async () => {
    const reply = await createInsight(
      asB,
      { profileId: ids.ofB, from, to },
      fake(),
    );
    expect(reply).toEqual({
      status: 403,
      body: { error: AI_MESSAGES.consent },
    });
  });

  test("a profile under 18 is 403 (R3)", async () => {
    const reply = await createInsight(
      asA,
      { profileId: ids.minor, from, to },
      fake(),
    );
    expect(reply).toEqual({ status: 403, body: { error: AI_MESSAGES.minor } });
  });

  test("fewer than 5 readings is 422 with the count", async () => {
    const reply = await createInsight(
      asA,
      { profileId: ids.few, from, to },
      fake(),
    );
    expect(reply).toEqual({
      status: 422,
      body: {
        error: "Analisis butuh minimal 5 pengukuran. Saat ini: 2.",
        count: 2,
      },
    });
  });

  test("an invalid answer is 502 and an unavailable one 503; nothing is saved", async () => {
    for (const [error, status] of [
      ["invalid", 502],
      ["unavailable", 503],
    ] as const) {
      const reply = await createInsight(
        asA,
        { profileId: ids.adult, from, to },
        fake(() => Promise.resolve({ error })),
      );
      expect(reply).toEqual({
        status,
        body: { error: AI_MESSAGES.unavailable },
      });
    }
    expect(await insightCount(ids.adult)).toBe(0);
  });

  test("success saves model, content, count and range; Gemini sees no name or note", async () => {
    const generate = fake();
    const reply = await createInsight(
      asA,
      { profileId: ids.adult, from, to },
      generate,
    );
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({
      model: "fake",
      content: FAKE_INSIGHT,
      reading_count: 6,
    });
    const sent = JSON.stringify(generate.mock.calls[0][0]);
    for (const text of ["Budi", "Bapak", "1958-03-12", "rahasia", a.username])
      expect(sent).not.toContain(text);

    const latest = await getLatestInsight(asA, ids.adult);
    expect(latest).toEqual(reply.body);
    expect(
      Date.parse(latest!.range_end) - Date.parse(latest!.range_start),
    ).toBe(7 * 86_400_000);
    // RLS: the other account sees nothing.
    expect(await getLatestInsight(asB, ids.adult)).toBeNull();
  });

  test("the 6th request of the local day for one profile is 429", async () => {
    const generate = fake();
    for (let i = 0; i < 5; i++)
      expect(
        (await createInsight(asA, { profileId: ids.limit, from, to }, generate))
          .status,
      ).toBe(200);
    const reply = await createInsight(
      asA,
      { profileId: ids.limit, from, to },
      generate,
    );
    expect(reply).toEqual({
      status: 429,
      body: { error: "Batas analisis hari ini tercapai." },
    });
    expect(generate).toHaveBeenCalledTimes(5);
  });
});

describe("account-wide limit", () => {
  test("many profiles of one account stop at 15 a day", async () => {
    const generate = fake();
    const profiles = await Promise.all(
      Array.from({ length: 4 }, async () => {
        const id = await addProfile(a, {});
        await addReadings(id, 5);
        return id;
      }),
    );
    // ids.adult, ids.limit and the other tests already spent some; fill up to 15 directly.
    const { count } = await admin
      .from("ai_insights")
      .select("id, profiles!inner(owner_id)", { count: "exact", head: true })
      .eq("profiles.owner_id", a.id);
    const fill = 15 - (count ?? 0);
    await admin
      .from("ai_insights")
      .insert(
        Array.from({ length: fill }, (_, i) => ({
          profile_id: profiles[i % 4],
          range_start: new Date().toISOString(),
          range_end: new Date().toISOString(),
          reading_count: 5,
          model: "fake",
          content: FAKE_INSIGHT,
        })),
      )
      .throwOnError();
    const reply = await createInsight(
      asA,
      { profileId: profiles[0], from, to },
      generate,
    );
    expect(reply).toEqual({ status: 429, body: { error: AI_MESSAGES.limit } });
    expect(generate).not.toHaveBeenCalled();
  });
});

describe("ai_consent_at (T7.1)", () => {
  test("a user sets and clears only their own consent", async () => {
    const own = await asB
      .from("app_users")
      .update({ ai_consent_at: new Date().toISOString() })
      .eq("id", b.id)
      .select("id");
    expect(own.data).toEqual([{ id: b.id }]);
    await asB
      .from("app_users")
      .update({ ai_consent_at: null })
      .eq("id", b.id)
      .throwOnError();

    const foreign = await asB
      .from("app_users")
      .update({ ai_consent_at: null })
      .eq("id", a.id)
      .select("id");
    expect(foreign.data).toEqual([]);
    const { data } = await admin
      .from("app_users")
      .select("ai_consent_at")
      .eq("id", a.id)
      .single();
    expect(data?.ai_consent_at).not.toBeNull();
  });
});
