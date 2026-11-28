import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const CHECK_VIOLATION = "23514";

let user: TestUser;
let profileId: string;
const db = adminClient();

beforeAll(async () => {
  user = await createTestUser("cons");
  profileId = (
    await db.from("profiles").select("id").eq("owner_id", user.id).single()
  ).data!.id;
});

afterAll(async () => {
  if (user) await deleteTestUser(user);
});

const reading = (patch: object) => ({
  profile_id: profileId,
  measured_at: new Date().toISOString(),
  systolic: 120,
  diastolic: 80,
  pulse: 64,
  period: "pagi",
  ...patch,
});
const profile = (patch: object) => ({
  owner_id: user.id,
  full_name: "Ani",
  nickname: "Ani",
  ...patch,
});
const reminder = (patch: object) => ({
  owner_id: user.id,
  label: "Tensi pagi",
  time_local: "06:00",
  ...patch,
});

const isoDay = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

describe("readings", () => {
  test.each([
    ["systolic 49", { systolic: 49, diastolic: 40 }],
    ["systolic 300", { systolic: 300 }],
    ["diastolic 29", { diastolic: 29 }],
    ["diastolic 201", { systolic: 250, diastolic: 201 }],
    ["pulse 29", { pulse: 29 }],
    ["pulse 201", { pulse: 201 }],
    ["systolic equal to diastolic", { systolic: 90, diastolic: 90 }],
    [
      "measured_at 6 minutes ahead",
      { measured_at: new Date(Date.now() + 6 * 60_000).toISOString() },
    ],
    ["note of 501 characters", { note: "a".repeat(501) }],
    ["unknown period", { period: "siang" }],
    ["unknown arm", { arm: "tengah" }],
  ])("rejects %s", async (_name, patch) => {
    const { error } = await db.from("readings").insert(reading(patch));
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  test("accepts the boundary values", async () => {
    const { error } = await db.from("readings").insert([
      reading({ systolic: 50, diastolic: 30, pulse: 30, arm: "kiri" }),
      reading({
        systolic: 299,
        diastolic: 200,
        pulse: 200,
        period: "lainnya",
        note: "a".repeat(500),
      }),
      reading({
        measured_at: new Date(Date.now() + 4 * 60_000).toISOString(),
        period: "malam",
        arm: "kanan",
      }),
    ]);
    expect(error).toBeNull();
  });
});

describe("profiles", () => {
  test.each([
    ["empty full_name", { full_name: "" }],
    ["full_name of 101 characters", { full_name: "a".repeat(101) }],
    ["empty nickname", { nickname: "" }],
    ["nickname of 31 characters", { nickname: "a".repeat(31) }],
    ["birth_date before 1900", { birth_date: "1899-12-31" }],
    ["birth_date in the future", { birth_date: isoDay(2) }],
    ["height 49.9", { height_cm: 49.9 }],
    ["height 250.1", { height_cm: 250.1 }],
    ["weight 1.9", { weight_kg: 1.9 }],
    ["weight 300.1", { weight_kg: 300.1 }],
    ["unknown sex", { sex: "X" }],
  ])("rejects %s", async (_name, patch) => {
    const { error } = await db.from("profiles").insert(profile(patch));
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  // UTC tomorrow is already "today" in WIB, so a baby born there at 02:00 must be accepted.
  test("accepts a birth_date one day ahead of UTC", async () => {
    const { error } = await db
      .from("profiles")
      .insert(profile({ birth_date: isoDay(1) }));
    expect(error).toBeNull();
  });

  test("accepts the boundary values", async () => {
    const { error } = await db.from("profiles").insert([
      profile({
        full_name: "a".repeat(100),
        nickname: "a".repeat(30),
        birth_date: "1900-01-01",
        height_cm: 50,
        weight_kg: 2,
        sex: "L",
      }),
      profile({
        birth_date: isoDay(-1),
        height_cm: 250,
        weight_kg: 300,
        sex: "P",
      }),
    ]);
    expect(error).toBeNull();
  });
});

describe("app_users", () => {
  test.each([
    ["uppercase username", { username: "Budi_1" }],
    ["username of 2 characters", { username: "ab" }],
    ["username of 21 characters", { username: "a".repeat(21) }],
    ["username with a dash", { username: "budi-1" }],
    ["unknown role", { role: "root" }],
  ])("rejects %s", async (_name, patch) => {
    const { error } = await db
      .from("app_users")
      .update(patch)
      .eq("id", user.id);
    expect(error?.code).toBe(CHECK_VIOLATION);
  });
});

describe("reminders", () => {
  test.each([
    ["time 24:00", { time_local: "24:00" }],
    ["time 7:00", { time_local: "7:00" }],
    ["empty label", { label: "" }],
    ["label of 41 characters", { label: "a".repeat(41) }],
    ["no days", { days_of_week: [] }],
    ["day 7", { days_of_week: [7] }],
  ])("rejects %s", async (_name, patch) => {
    const { error } = await db.from("reminders").insert(reminder(patch));
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  test("accepts the boundary values and defaults to every day", async () => {
    const { data, error } = await db
      .from("reminders")
      .insert(
        [
          reminder({ time_local: "00:00", label: "a".repeat(40) }),
          reminder({ time_local: "23:59", days_of_week: [0, 6] }),
        ],
        { defaultToNull: false },
      )
      .select("days_of_week");
    expect(error).toBeNull();
    expect(data![0].days_of_week).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe("app_users", () => {
  test.each([
    ["empty display_name", { display_name: "" }],
    ["display_name of 31 characters", { display_name: "a".repeat(31) }],
    ["unknown timezone", { timezone: "Mars/Olympus" }],
  ])("rejects %s", async (_name, patch) => {
    const { error } = await db
      .from("app_users")
      .update(patch)
      .eq("id", user.id);
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  test("accepts 30 characters and a valid timezone", async () => {
    const { error } = await db
      .from("app_users")
      .update({ display_name: "a".repeat(30), timezone: "Asia/Makassar" })
      .eq("id", user.id);
    expect(error).toBeNull();
  });
});
