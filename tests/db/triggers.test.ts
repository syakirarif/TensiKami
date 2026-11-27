import { afterAll, beforeAll, expect, test } from "vitest";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";
import type { SupabaseClient } from "@supabase/supabase-js";

let user: TestUser;
let asUser: SupabaseClient;
let profileId: string;

beforeAll(async () => {
  user = await createTestUser("trig");
  asUser = await clientAs(user);
});

afterAll(async () => {
  if (user) await deleteTestUser(user);
});

const loadProfile = async () =>
  (
    await asUser
      .from("profiles")
      .select("id, weight_updated_at, updated_at")
      .eq("id", profileId)
      .single()
  ).data!;

test("a new app_users row gets one default profile named after display_name", async () => {
  const { data } = await asUser
    .from("profiles")
    .select("id, full_name, nickname");
  expect(data).toHaveLength(1);
  // createTestUser uses the username prefix as display_name.
  expect(data![0]).toMatchObject({ full_name: "trig", nickname: "trig" });
  profileId = data![0].id;
});

test("weight_updated_at moves only when weight_kg changes", async () => {
  expect((await loadProfile()).weight_updated_at).toBeNull();

  await asUser.from("profiles").update({ height_cm: 170 }).eq("id", profileId);
  expect((await loadProfile()).weight_updated_at).toBeNull();

  await asUser.from("profiles").update({ weight_kg: 65 }).eq("id", profileId);
  const afterWeight = (await loadProfile()).weight_updated_at;
  expect(afterWeight).not.toBeNull();

  await asUser
    .from("profiles")
    .update({ nickname: "Trig", weight_updated_at: "2000-01-01T00:00:00Z" })
    .eq("id", profileId);
  expect((await loadProfile()).weight_updated_at).toBe(afterWeight);

  await asUser.from("profiles").update({ weight_kg: 64.5 }).eq("id", profileId);
  expect(Date.parse((await loadProfile()).weight_updated_at!)).toBeGreaterThan(
    Date.parse(afterWeight!),
  );
});

test("updated_at moves on update", async () => {
  const before = (await loadProfile()).updated_at;
  await asUser
    .from("profiles")
    .update({ nickname: "Trig 2" })
    .eq("id", profileId);
  expect(Date.parse((await loadProfile()).updated_at)).toBeGreaterThan(
    Date.parse(before),
  );

  const row = await adminClient()
    .from("app_users")
    .select("updated_at")
    .eq("id", user.id)
    .single();
  await asUser
    .from("app_users")
    .update({ timezone: "Asia/Makassar" })
    .eq("id", user.id);
  const after = await adminClient()
    .from("app_users")
    .select("updated_at")
    .eq("id", user.id)
    .single();
  expect(Date.parse(after.data!.updated_at)).toBeGreaterThan(
    Date.parse(row.data!.updated_at),
  );
});
