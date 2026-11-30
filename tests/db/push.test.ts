import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Database } from "@/lib/database.types";
import {
  deleteSubscription,
  saveSubscription,
} from "@/lib/data/push-subscriptions";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const admin = adminClient() as SupabaseClient<Database>;
let a: TestUser, b: TestUser;
let asA: SupabaseClient<Database>, asB: SupabaseClient<Database>;

const subscription = (
  endpoint = `https://fcm.googleapis.com/fcm/send/${randomBytes(6).toString("hex")}`,
) => ({
  endpoint,
  expirationTime: null,
  keys: { p256dh: "BPublicKeyOfTheBrowser", auth: "authSecret" },
});

async function rows(endpoint: string) {
  const { data } = await admin
    .from("push_subscriptions")
    .select("owner_id, p256dh, auth, user_agent")
    .eq("endpoint", endpoint)
    .throwOnError();
  return data;
}

beforeAll(async () => {
  [a, b] = await Promise.all([
    createTestUser("push_a"),
    createTestUser("push_b"),
  ]);
  [asA, asB] = await Promise.all([clientAs(a), clientAs(b)]);
});

afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(deleteTestUser));
});

describe("saveSubscription", () => {
  test("stores the endpoint for the session's owner, and a second save updates the same row", async () => {
    const sub = subscription();
    expect(
      await saveSubscription(asA, admin, sub, "Mozilla/5.0 Android"),
    ).toEqual({ ok: true });
    expect(
      await saveSubscription(
        asA,
        admin,
        { ...sub, keys: { p256dh: "new", auth: "new" } },
        null,
      ),
    ).toEqual({ ok: true });
    expect(await rows(sub.endpoint)).toEqual([
      { owner_id: a.id, p256dh: "new", auth: "new", user_agent: null },
    ]);
  });

  test("an owner_id in the body is ignored", async () => {
    const sub = { ...subscription(), owner_id: b.id };
    await saveSubscription(asA, admin, sub, null);
    expect((await rows(sub.endpoint)).map((r) => r.owner_id)).toEqual([a.id]);
  });

  test("the same device signed in to another account moves to that account", async () => {
    const sub = subscription();
    await saveSubscription(asA, admin, sub, null);
    expect(await saveSubscription(asB, admin, sub, null)).toEqual({ ok: true });
    expect((await rows(sub.endpoint)).map((r) => r.owner_id)).toEqual([b.id]);
  });

  test.each([
    [{ endpoint: "http://push.invalid/x", keys: { p256dh: "k", auth: "a" } }],
    [{ endpoint: "javascript:alert(1)", keys: { p256dh: "k", auth: "a" } }],
    [{ endpoint: "https://push.invalid/x" }],
    [{ endpoint: "https://push.invalid/x", keys: { p256dh: "", auth: "a" } }],
    [
      {
        endpoint: "https://internal.invalid/x",
        keys: { p256dh: "k", auth: "a" },
      },
    ],
    [
      {
        endpoint: "https://storage.googleapis.com/x",
        keys: { p256dh: "k", auth: "a" },
      },
    ],
    [null],
  ])("rejects %j", async (body) => {
    expect(await saveSubscription(asA, admin, body, null)).toHaveProperty(
      "error",
    );
  });
});

describe("deleteSubscription", () => {
  test("deletes the caller's own endpoint only", async () => {
    const own = subscription();
    const other = subscription();
    await saveSubscription(asA, admin, own, null);
    await saveSubscription(asB, admin, other, null);

    expect(await deleteSubscription(asA, { endpoint: other.endpoint })).toEqual(
      { ok: true },
    );
    expect(await rows(other.endpoint)).toHaveLength(1);
    expect(await deleteSubscription(asA, { endpoint: own.endpoint })).toEqual({
      ok: true,
    });
    expect(await rows(own.endpoint)).toEqual([]);
  });

  test("user B cannot read user A's subscriptions", async () => {
    const sub = subscription();
    await saveSubscription(asA, admin, sub, null);
    const { data } = await asB
      .from("push_subscriptions")
      .select("id")
      .eq("endpoint", sub.endpoint);
    expect(data).toEqual([]);
  });
});
