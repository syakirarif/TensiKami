import type { SupabaseClient } from "@supabase/supabase-js";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Database } from "@/lib/database.types";
import {
  createReading,
  deleteReading,
  getLatestReading,
  getSessionSystolic,
  LIST_LIMIT,
  listReadings,
  updateReading,
} from "@/lib/data/readings";
import type { ReadingInput } from "@/lib/schemas";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const NOT_FOUND = "Pengukuran tidak ditemukan. Mungkin sudah dihapus.";

let a: TestUser, b: TestUser;
let asA: SupabaseClient<Database>, asB: SupabaseClient<Database>;
let profileA: string, secondProfileA: string, profileB: string;

// Each test uses its own minutes in the past, so readings from other tests are never within ±2 minutes.
const base = Date.now() - 24 * 60 * 60_000;
const at = (minute: number) => base + minute * 60_000;

// The form sends wall time in the account zone (default Asia/Jakarta).
const wallTime = (ms: number, zone = "Asia/Jakarta") =>
  format(new TZDate(ms, zone), "yyyy-MM-dd'T'HH:mm");
const minuteIso = (ms: number) =>
  new Date(Math.floor(ms / 60_000) * 60_000).toISOString();

const input = (
  profileId: string,
  ms: number,
  overrides: Partial<ReadingInput> = {},
): ReadingInput => ({
  profileId,
  measuredAt: wallTime(ms),
  systolic: "120",
  diastolic: "80",
  pulse: "64",
  period: "pagi",
  arm: null,
  medicationTiming: null,
  cuffOk: null,
  note: "",
  ...overrides,
});

async function rowsAt(profileId: string, ms: number) {
  const { data } = await adminClient()
    .from("readings")
    .select("id")
    .eq("profile_id", profileId)
    .eq("measured_at", minuteIso(ms))
    .throwOnError();
  return data;
}

async function created(
  client: SupabaseClient<Database>,
  reading: ReadingInput,
) {
  const result = await createReading(client, reading);
  if (!("ok" in result))
    throw new Error(`expected ok, got ${JSON.stringify(result)}`);
  // createReading returns no row, so read back the newest one this client can see.
  const { data } = await client
    .from("readings")
    .select()
    .order("created_at", { ascending: false })
    .limit(1)
    .single()
    .throwOnError();
  return data;
}

beforeAll(async () => {
  [a, b] = await Promise.all([
    createTestUser("readings_a"),
    createTestUser("readings_b"),
  ]);
  [asA, asB] = await Promise.all([clientAs(a), clientAs(b)]);
  profileA = (await asA.from("profiles").select("id").single()).data!.id;
  profileB = (await asB.from("profiles").select("id").single()).data!.id;
  secondProfileA = (
    await asA
      .from("profiles")
      .insert({ owner_id: a.id, full_name: "Profil Dua", nickname: "Dua" })
      .select("id")
      .single()
  ).data!.id;
});

afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(deleteTestUser));
});

describe("createReading", () => {
  test("saves a valid reading and returns only ok", async () => {
    const values = input(profileA, at(0), {
      systolic: "131",
      irregularHeartbeat: true,
    });
    expect(await createReading(asA, values)).toEqual({ ok: true });
    const { data } = await adminClient()
      .from("readings")
      .select()
      .eq("profile_id", profileA)
      .eq("measured_at", minuteIso(at(0)))
      .single()
      .throwOnError();
    expect(data).toMatchObject({
      systolic: 131,
      diastolic: 80,
      pulse: 64,
      period: "pagi",
      irregular_heartbeat: true,
      note: null,
    });
  });

  test.each(["sebelum", "sesudah"] as const)(
    "saves medicationTiming %s",
    async (medicationTiming) => {
      const minute = medicationTiming === "sebelum" ? 400 : 410;
      const reading = await created(
        asA,
        input(profileA, at(minute), { medicationTiming }),
      );
      expect(reading.medication_timing).toBe(medicationTiming);
    },
  );

  test("the table check refuses another medication_timing", async () => {
    const { error } = await asA.from("readings").insert({
      profile_id: profileA,
      measured_at: minuteIso(at(420)),
      systolic: 120,
      diastolic: 80,
      pulse: 64,
      period: "pagi",
      medication_timing: "lain",
    });
    expect(error?.code).toBe("23514");
  });

  test.each([
    [{ systolic: "300" }, "SYS harus angka 50 sampai 299."],
    [{ systolic: "80", diastolic: "80" }, "DIA harus lebih kecil dari SYS."],
    [{ note: "a".repeat(501) }, "Catatan maksimal 500 karakter."],
  ])("rejects invalid input %j before writing", async (overrides, error) => {
    expect(
      await createReading(asA, input(profileA, at(10), overrides)),
    ).toEqual({ error });
    expect(await rowsAt(profileA, at(10))).toEqual([]);
  });

  test("reads measuredAt in the account timezone from app_users", async () => {
    const { error } = await asB
      .from("app_users")
      .update({ timezone: "Asia/Makassar" })
      .eq("id", b.id);
    expect(error).toBeNull();
    // The same wall-clock string means one hour earlier in UTC+8 than in UTC+7.
    const reading = await created(asB, input(profileB, at(20)));
    expect(Date.parse(reading.measured_at)).toBe(
      Date.parse(minuteIso(at(20))) - 60 * 60_000,
    );
  });

  // Each case saves its own first reading at its own minute, so the cases run in any order.
  describe("duplicate within ±2 minutes", () => {
    const first = (minute: number) => created(asA, input(profileA, at(minute)));

    test.each([
      [-2, 300],
      [2, 310],
    ])(
      "%i minutes asks to confirm and writes nothing",
      async (offset, minute) => {
        await first(minute);
        expect(
          await createReading(asA, input(profileA, at(minute + offset))),
        ).toEqual({ needsConfirm: true });
        expect(await rowsAt(profileA, at(minute + offset))).toEqual([]);
      },
    );

    test("3 minutes away is not a duplicate", async () => {
      await first(320);
      expect(await createReading(asA, input(profileA, at(323)))).toEqual({
        ok: true,
      });
    });

    test("another profile at the same minute is not a duplicate", async () => {
      // Earlier than every other minute, so session reads still see their own newest row.
      await first(-100);
      expect(await createReading(asA, input(secondProfileA, at(-100)))).toEqual(
        {
          ok: true,
        },
      );
    });

    test("confirmDuplicate saves anyway", async () => {
      await first(340);
      expect(
        await createReading(asA, input(profileA, at(341)), {
          confirmDuplicate: true,
        }),
      ).toEqual({ ok: true });
    });

    test("seq=2 skips the check", async () => {
      await first(350);
      expect(
        await createReading(asA, input(profileA, at(351)), { seq: 2 }),
      ).toEqual({ ok: true });
    });
  });

  test("cannot write into another account's profile", async () => {
    // 42501: the insert policy rejects it, not some other failure.
    await expect(
      createReading(asB, input(profileA, at(40))),
    ).rejects.toMatchObject({ code: "42501" });
    expect(await rowsAt(profileA, at(40))).toEqual([]);
  });
});

describe("updateReading", () => {
  test("changes the values and moves updated_at", async () => {
    const reading = await created(asA, input(profileA, at(50)));
    expect(
      await updateReading(
        asA,
        reading.id,
        input(profileA, at(50), { pulse: "72", note: "ulang" }),
      ),
    ).toEqual({ ok: true });
    const { data } = await adminClient()
      .from("readings")
      .select("pulse, note, updated_at")
      .eq("id", reading.id)
      .single()
      .throwOnError();
    expect(data.pulse).toBe(72);
    expect(data.note).toBe("ulang");
    expect(Date.parse(data.updated_at)).toBeGreaterThan(
      Date.parse(reading.updated_at),
    );
  });

  test("skips the duplicate check", async () => {
    const reading = await created(asA, input(profileA, at(60)));
    await created(asA, input(profileA, at(63)));
    expect(
      await updateReading(asA, reading.id, input(profileA, at(62))),
    ).toEqual({ ok: true });
  });

  test("rejects invalid input", async () => {
    const reading = await created(asA, input(profileA, at(70)));
    expect(
      await updateReading(
        asA,
        reading.id,
        input(profileA, at(70), { pulse: "" }),
      ),
    ).toEqual({ error: "Isi PULSE." });
  });

  test("an update never moves the reading to another own profile", async () => {
    const reading = await created(asA, input(profileA, at(85)));
    expect(
      await updateReading(asA, reading.id, input(secondProfileA, at(85))),
    ).toEqual({ ok: true });
    const { data } = await adminClient()
      .from("readings")
      .select("profile_id")
      .eq("id", reading.id)
      .single()
      .throwOnError();
    expect(data.profile_id).toBe(profileA);
  });

  test("user B cannot update user A's reading", async () => {
    const reading = await created(asA, input(profileA, at(80)));
    expect(
      await updateReading(
        asB,
        reading.id,
        input(profileA, at(80), { systolic: "199" }),
      ),
    ).toEqual({ error: NOT_FOUND });
    const { data } = await adminClient()
      .from("readings")
      .select("systolic")
      .eq("id", reading.id)
      .single()
      .throwOnError();
    expect(data.systolic).toBe(120);
  });

  test.each([crypto.randomUUID(), "bukan-uuid"])(
    "unknown id %s is an error",
    async (id) => {
      expect(await updateReading(asA, id, input(profileA, at(90)))).toEqual({
        error: NOT_FOUND,
      });
    },
  );
});

describe("deleteReading", () => {
  test("removes the user's own reading", async () => {
    const reading = await created(asA, input(profileA, at(100)));
    expect(await deleteReading(asA, reading.id)).toEqual({ ok: true });
    expect(await rowsAt(profileA, at(100))).toEqual([]);
  });

  test("user B cannot delete user A's reading", async () => {
    const reading = await created(asA, input(profileA, at(110)));
    expect(await deleteReading(asB, reading.id)).toEqual({ error: NOT_FOUND });
    expect(await rowsAt(profileA, at(110))).toHaveLength(1);
  });

  test.each([crypto.randomUUID(), "bukan-uuid"])(
    "unknown id %s is an error",
    async (id) => {
      expect(await deleteReading(asA, id)).toEqual({ error: NOT_FOUND });
    },
  );
});

describe("session reads", () => {
  // Minutes 200+ on the second profile of A (Jakarta zone), clear of every other test's readings.
  test("getSessionSystolic takes the latest reading within 10 minutes before", async () => {
    await created(asA, input(secondProfileA, at(200), { systolic: "150" }));
    await created(asA, input(secondProfileA, at(205), { systolic: "140" }));
    const before = (minute: number) => minuteIso(at(minute));
    expect(await getSessionSystolic(asA, secondProfileA, before(206))).toBe(
      140,
    );
    expect(await getSessionSystolic(asA, secondProfileA, before(205))).toBe(
      150,
    );
    expect(
      await getSessionSystolic(asA, secondProfileA, before(216)),
    ).toBeNull();
    expect(
      await getSessionSystolic(asB, secondProfileA, before(206)),
    ).toBeNull();
  });

  test("getLatestReading returns the newest row or null", async () => {
    expect(await getLatestReading(asB, secondProfileA)).toBeNull();
    const latest = await getLatestReading(asA, secondProfileA);
    expect(latest).toMatchObject({ systolic: 140 });
  });
});

describe("listReadings", () => {
  test("returns at most LIST_LIMIT rows, newest first, so the page can say it cut the list", async () => {
    const { data: profile } = await asB
      .from("profiles")
      .insert({
        owner_id: b.id,
        full_name: "Profil Banyak",
        nickname: "Banyak",
      })
      .select("id")
      .single()
      .throwOnError();
    const now = Date.now();
    const rows = Array.from({ length: LIST_LIMIT + 5 }, (_, i) => ({
      profile_id: profile.id,
      measured_at: new Date(now - (i + 1) * 60_000).toISOString(),
      systolic: 120,
      diastolic: 80,
      pulse: 64,
      period: "pagi",
    }));
    await adminClient().from("readings").insert(rows).throwOnError();

    const listed = await listReadings(asB, profile.id, {});
    expect(listed).toHaveLength(LIST_LIMIT);
    expect(Date.parse(listed[0].measured_at)).toBe(
      Date.parse(rows[0].measured_at),
    );
  });
});
