import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Database } from "@/lib/database.types";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import {
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

let a: TestUser, b: TestUser;
let asA: SupabaseClient<Database>;
let oldest: string, second: string, foreign: string;

beforeAll(async () => {
  [a, b] = await Promise.all([
    createTestUser("active_a"),
    createTestUser("active_b"),
  ]);
  asA = await clientAs(a);
  oldest = (await asA.from("profiles").select("id").single()).data!.id;
  second = (
    await asA
      .from("profiles")
      .insert({ owner_id: a.id, full_name: "Profil Dua", nickname: "Dua" })
      .select("id")
      .single()
  ).data!.id;
  foreign = (await (await clientAs(b)).from("profiles").select("id").single())
    .data!.id;
});

afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(deleteTestUser));
});

const resolve = async (choice: Parameters<typeof resolveActiveProfile>[1]) =>
  (await resolveActiveProfile(asA, choice)).id;

test("falls back to the oldest profile", async () => {
  expect(await resolveActiveProfile(asA, {})).toEqual({
    id: oldest,
    nickname: "active_a",
  });
});

test("?p= picks an own profile and wins over the cookie", async () => {
  expect(await resolve({ p: second })).toBe(second);
  expect(await resolve({ p: oldest, lastProfile: second })).toBe(oldest);
});

test("the last_profile cookie is used without ?p=", async () => {
  expect(await resolve({ lastProfile: second })).toBe(second);
});

// Rows are functions: the ids exist only after beforeAll.
test.each([
  ["?p= of another account", () => ({ p: foreign })],
  ["cookie of another account", () => ({ lastProfile: foreign })],
  ["a malformed ?p=", () => ({ p: "bukan-uuid" })],
  ["a repeated ?p=", () => ({ p: [second, second] })],
])("ignores %s", async (_label, choice) => {
  expect(await resolve(choice())).toBe(oldest);
});

test("a foreign ?p= falls through to the cookie", async () => {
  expect(await resolve({ p: foreign, lastProfile: second })).toBe(second);
});
