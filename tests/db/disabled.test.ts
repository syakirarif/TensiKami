import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

// Migration 0006: a session issued before the account was disabled reads and writes nothing.
describe("disabled account with a live session", () => {
  let user: TestUser;
  let session: Awaited<ReturnType<typeof clientAs>>;
  let profileId: string;

  beforeAll(async () => {
    user = await createTestUser("mati");
    session = await clientAs(user);
    const { data } = await session
      .from("profiles")
      .select("id")
      .single()
      .throwOnError();
    profileId = data.id;
    await adminClient()
      .from("app_users")
      .update({ is_active: false })
      .eq("id", user.id)
      .throwOnError();
  });

  afterAll(async () => {
    await deleteTestUser(user);
  });

  test.each([
    "profiles",
    "readings",
    "reminders",
    "push_subscriptions",
    "ai_insights",
  ] as const)("reads no %s", async (table) => {
    const { data } = await session.from(table).select("*").throwOnError();
    expect(data).toEqual([]);
  });

  test("cannot write a reading or change the account", async () => {
    const insert = await session.from("readings").insert({
      profile_id: profileId,
      measured_at: new Date().toISOString(),
      systolic: 120,
      diastolic: 80,
      pulse: 64,
      period: "pagi",
    });
    expect(insert.error?.code).toBe("42501");
    const { data } = await session
      .from("app_users")
      .update({ display_name: "Masih ada" })
      .eq("id", user.id)
      .select("id")
      .throwOnError();
    expect(data).toEqual([]);
  });

  test("still reads its own account row, so the app can say why", async () => {
    const { data } = await session
      .from("app_users")
      .select("is_active")
      .eq("id", user.id)
      .single()
      .throwOnError();
    expect(data.is_active).toBe(false);
  });
});
