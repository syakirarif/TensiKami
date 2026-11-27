import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const RLS_DENIED = "42501";

let a: TestUser, b: TestUser, admin: TestUser;
let asA: SupabaseClient, asB: SupabaseClient, asAdmin: SupabaseClient;
const rowsOfA = {} as Record<
  "profiles" | "readings" | "reminders" | "push_subscriptions" | "ai_insights",
  string
>;
let profileOfB: string;

const reading = (profileId: string) => ({
  profile_id: profileId,
  measured_at: new Date().toISOString(),
  systolic: 120,
  diastolic: 80,
  pulse: 64,
  period: "pagi",
});
const subscription = (ownerId: string) => ({
  owner_id: ownerId,
  endpoint: `https://push.example.invalid/${crypto.randomUUID()}`,
  p256dh: "p256dh",
  auth: "auth",
});
const insight = (profileId: string) => ({
  profile_id: profileId,
  range_start: new Date(Date.now() - 86_400_000).toISOString(),
  range_end: new Date().toISOString(),
  reading_count: 5,
  model: "test",
  content: {},
});

async function insertAsA(table: keyof typeof rowsOfA, row: object) {
  const { data, error } = await asA
    .from(table)
    .insert(row)
    .select("id")
    .single();
  expect(error).toBeNull();
  rowsOfA[table] = data!.id;
}

beforeAll(async () => {
  [a, b, admin] = await Promise.all([
    createTestUser("rls_a"),
    createTestUser("rls_b"),
    createTestUser("rls_admin"),
  ]);
  const { error } = await adminClient()
    .from("app_users")
    .update({ role: "admin" })
    .eq("id", admin.id);
  expect(error).toBeNull();
  [asA, asB, asAdmin] = await Promise.all([
    clientAs(a),
    clientAs(b),
    clientAs(admin),
  ]);

  const own = await asA.from("profiles").select("id").single();
  expect(own.error).toBeNull();
  rowsOfA.profiles = own.data!.id;
  profileOfB = (await asB.from("profiles").select("id").single()).data!.id;

  await insertAsA("readings", reading(rowsOfA.profiles));
  await insertAsA("reminders", {
    owner_id: a.id,
    profile_id: rowsOfA.profiles,
    label: "Tensi pagi",
    time_local: "06:00",
  });
  await insertAsA("push_subscriptions", subscription(a.id));
  await insertAsA("ai_insights", insight(rowsOfA.profiles));
});

afterAll(async () => {
  await Promise.all([a, b, admin].filter(Boolean).map(deleteTestUser));
});

const tables = Object.keys({
  profiles: 1,
  readings: 1,
  reminders: 1,
  push_subscriptions: 1,
  ai_insights: 1,
}) as (keyof typeof rowsOfA)[];

describe("user B cannot touch user A's rows", () => {
  test.each(tables)("select %s returns nothing", async (table) => {
    const { data, error } = await asB
      .from(table)
      .select("id")
      .eq("id", rowsOfA[table]);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  test.each(tables.filter((t) => t !== "ai_insights"))(
    "update %s changes nothing",
    async (table) => {
      const patch =
        table === "profiles"
          ? { nickname: "Diubah" }
          : table === "readings"
            ? { pulse: 99 }
            : table === "reminders"
              ? { label: "Diubah" }
              : { user_agent: "Diubah" };
      const { data, error } = await asB
        .from(table)
        .update(patch)
        .eq("id", rowsOfA[table])
        .select("id");
      expect(error).toBeNull();
      expect(data).toEqual([]);
    },
  );

  test.each(tables)("delete %s removes nothing", async (table) => {
    const { error } = await asB.from(table).delete().eq("id", rowsOfA[table]);
    expect(error).toBeNull();
    const still = await adminClient()
      .from(table)
      .select("id")
      .eq("id", rowsOfA[table]);
    expect(still.data).toHaveLength(1);
  });

  test.each([
    [
      "profiles",
      () => ({ owner_id: a.id, full_name: "Palsu", nickname: "Palsu" }),
    ],
    ["readings", () => reading(rowsOfA.profiles)],
    [
      "reminders",
      () => ({ owner_id: a.id, label: "Palsu", time_local: "07:00" }),
    ],
    ["push_subscriptions", () => subscription(a.id)],
    ["ai_insights", () => insight(rowsOfA.profiles)],
  ] as [keyof typeof rowsOfA, () => object][])(
    "insert into %s for A is rejected",
    async (table, row) => {
      const { error } = await asB.from(table).insert(row());
      expect(error?.code).toBe(RLS_DENIED);
    },
  );

  test("reminder of B pointing at A's profile is rejected", async () => {
    const { error } = await asB.from("reminders").insert({
      owner_id: b.id,
      profile_id: rowsOfA.profiles,
      label: "Palsu",
      time_local: "07:00",
    });
    expect(error?.code).toBe(RLS_DENIED);
  });

  test("A cannot move own reading into B's profile", async () => {
    const { error } = await asA
      .from("readings")
      .update({ profile_id: profileOfB })
      .eq("id", rowsOfA.readings);
    expect(error?.code).toBe(RLS_DENIED);
  });
});

describe("app_users", () => {
  test("B cannot read or update A's account", async () => {
    expect(
      (await asB.from("app_users").select("id").eq("id", a.id)).data,
    ).toEqual([]);
    const { data } = await asB
      .from("app_users")
      .update({ display_name: "Diubah" })
      .eq("id", a.id)
      .select("id");
    expect(data).toEqual([]);
  });

  test("user can update own display_name, timezone, ai_consent_at", async () => {
    const { data, error } = await asA
      .from("app_users")
      .update({
        display_name: "Ani",
        timezone: "Asia/Makassar",
        ai_consent_at: new Date().toISOString(),
      })
      .eq("id", a.id)
      .select("display_name");
    expect(error).toBeNull();
    expect(data).toEqual([{ display_name: "Ani" }]);
  });

  test.each([
    ["role", "admin"],
    ["is_active", false],
    ["must_change_password", false],
    ["username", "ganti_nama"],
  ] as const)("user cannot update own %s", async (column, value) => {
    const { error } = await asA
      .from("app_users")
      .update({ [column]: value })
      .eq("id", a.id);
    expect(error?.code).toBe(RLS_DENIED);
  });

  test("user cannot insert or delete app_users rows", async () => {
    const insert = await asA.from("app_users").insert({
      id: crypto.randomUUID(),
      username: "palsu_x",
      display_name: "Palsu",
    });
    expect(insert.error?.code).toBe(RLS_DENIED);
    await asA.from("app_users").delete().eq("id", a.id);
    expect(
      (await adminClient().from("app_users").select("id").eq("id", a.id)).data,
    ).toHaveLength(1);
  });
});

describe("admin", () => {
  test("admin reads every app_users row", async () => {
    const { data } = await asAdmin
      .from("app_users")
      .select("id")
      .in("id", [a.id, b.id]);
    expect(data).toHaveLength(2);
  });

  test.each(["profiles", "readings", "ai_insights"] as const)(
    "admin cannot read A's %s",
    async (table) => {
      const { data, error } = await asAdmin
        .from(table)
        .select("id")
        .eq("id", rowsOfA[table]);
      expect(error).toBeNull();
      expect(data).toEqual([]);
    },
  );
});

describe("login_attempts and is_admin()", () => {
  const anon = () =>
    createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        auth: { persistSession: false },
      },
    );

  test("anon and authenticated read 0 login_attempts rows", async () => {
    const username = `la_${crypto.randomUUID().slice(0, 8)}`;
    const seeded = await adminClient()
      .from("login_attempts")
      .insert({ username });
    expect(seeded.error).toBeNull();
    try {
      for (const client of [anon(), asA]) {
        const { data } = await client
          .from("login_attempts")
          .select("id")
          .eq("username", username);
        expect(data ?? []).toEqual([]);
      }
      const insert = await asA.from("login_attempts").insert({ username });
      expect(insert.error?.code).toBe(RLS_DENIED);
    } finally {
      await adminClient()
        .from("login_attempts")
        .delete()
        .eq("username", username);
    }
  });

  test("anon cannot execute is_admin()", async () => {
    const { error } = await anon().rpc("is_admin");
    expect(error?.code).toBe(RLS_DENIED);
  });

  test("is_admin() is true only for an active admin", async () => {
    expect((await asAdmin.rpc("is_admin")).data).toBe(true);
    expect((await asA.rpc("is_admin")).data).toBe(false);
  });
});
