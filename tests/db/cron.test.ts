import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { POST, maxDuration } from "@/app/api/cron/reminders/route";
import { runReminderCron } from "@/lib/data/reminder-cron";
import type { PushPayload, PushResult, PushTarget } from "@/lib/push";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

// A fixed instant far from the times other test files use: Sunday 2031-01-05 03:17 in Jakarta.
const NOW = new Date("2031-01-05T03:17:00+07:00");
const admin = adminClient();

let user: TestUser;
let profile: { id: string; nickname: string };

const endpoint = () => `https://push.invalid/${randomBytes(6).toString("hex")}`;

async function addSubscription(owner: TestUser) {
  const { data } = await admin
    .from("push_subscriptions")
    .insert({
      owner_id: owner.id,
      endpoint: endpoint(),
      p256dh: "k",
      auth: "a",
    })
    .select("id, endpoint")
    .single()
    .throwOnError();
  return data;
}

async function addReminder(
  owner: TestUser,
  fields: Record<string, unknown> = {},
) {
  const { data } = await admin
    .from("reminders")
    .insert({
      owner_id: owner.id,
      label: "Tensi subuh",
      time_local: "03:15",
      ...fields,
    })
    .select("id")
    .single()
    .throwOnError();
  return data.id;
}

// Records the endpoints it was asked to reach; the answer per endpoint is configurable.
function fakeSender(answers: Record<string, PushResult> = {}) {
  const calls: { endpoint: string; payload: PushPayload }[] = [];
  const send = async (target: PushTarget, payload: PushPayload) => {
    calls.push({ endpoint: target.endpoint, payload });
    return answers[target.endpoint] ?? "sent";
  };
  return { calls, send };
}

beforeAll(async () => {
  user = await createTestUser("cron");
  const { data } = await admin
    .from("profiles")
    .select("id, nickname")
    .eq("owner_id", user.id)
    .single()
    .throwOnError();
  profile = data;
});

afterAll(async () => {
  if (user) await deleteTestUser(user);
});

describe("runReminderCron", () => {
  test("sends a due reminder to every subscription of the owner, once per local day", async () => {
    const [phone, tablet] = [
      await addSubscription(user),
      await addSubscription(user),
    ];
    const id = await addReminder(user, { profile_id: profile.id });
    const { calls, send } = fakeSender();

    await runReminderCron(admin, send, NOW);
    const ours = calls.filter((c) =>
      [phone.endpoint, tablet.endpoint].includes(c.endpoint),
    );
    expect(ours.map((c) => c.endpoint).sort()).toEqual(
      [phone.endpoint, tablet.endpoint].sort(),
    );
    expect(ours[0].payload).toEqual({
      title: "Waktunya cek tensi",
      body: `Tensi subuh · ${profile.nickname}`,
      url: `/catat?p=${profile.id}`,
    });

    const { data } = await admin
      .from("reminders")
      .select("last_sent_date")
      .eq("id", id)
      .single();
    expect(data?.last_sent_date).toBe("2031-01-05");

    // A minute later, still inside the window: already sent today.
    const again = fakeSender();
    await runReminderCron(admin, again.send, new Date(NOW.getTime() + 60_000));
    expect(again.calls.filter((c) => c.endpoint === phone.endpoint)).toEqual(
      [],
    );

    await admin.from("reminders").delete().eq("id", id).throwOnError();
    await admin
      .from("push_subscriptions")
      .delete()
      .in("id", [phone.id, tablet.id])
      .throwOnError();
  });

  test("two parallel runs send only once", async () => {
    const phone = await addSubscription(user);
    const id = await addReminder(user);
    const { calls, send } = fakeSender();

    await Promise.all([
      runReminderCron(admin, send, NOW),
      runReminderCron(admin, send, NOW),
      runReminderCron(admin, send, NOW),
    ]);
    expect(calls.filter((c) => c.endpoint === phone.endpoint)).toHaveLength(1);

    await admin.from("reminders").delete().eq("id", id).throwOnError();
    await admin
      .from("push_subscriptions")
      .delete()
      .eq("id", phone.id)
      .throwOnError();
  });

  test("a gone subscription is deleted, the others stay; disabled and not-due reminders are skipped", async () => {
    const [gone, alive] = [
      await addSubscription(user),
      await addSubscription(user),
    ];
    const ids = [
      await addReminder(user),
      await addReminder(user, { label: "Mati", enabled: false }),
      await addReminder(user, { label: "Belum", time_local: "03:30" }),
      await addReminder(user, { label: "Bukan hari ini", days_of_week: [1] }),
    ];
    const { calls, send } = fakeSender({ [gone.endpoint]: "gone" });

    const result = await runReminderCron(admin, send, NOW);
    const ours = calls.filter((c) =>
      [gone.endpoint, alive.endpoint].includes(c.endpoint),
    );
    expect(ours.map((c) => c.payload.body)).toEqual([
      "Tensi subuh",
      "Tensi subuh",
    ]);
    expect(result.removed).toBeGreaterThanOrEqual(1);
    const { data } = await admin
      .from("push_subscriptions")
      .select("id")
      .eq("owner_id", user.id);
    expect(data?.map((s) => s.id)).toEqual([alive.id]);

    await admin.from("reminders").delete().in("id", ids).throwOnError();
    await admin
      .from("push_subscriptions")
      .delete()
      .eq("id", alive.id)
      .throwOnError();
  });
});

describe("POST /api/cron/reminders", () => {
  const post = (authorization?: string) =>
    POST(
      new NextRequest("http://localhost/api/cron/reminders", {
        method: "POST",
        headers: authorization ? { authorization } : {},
      }),
    );

  test("401 without, or with a wrong, Bearer, and when CRON_SECRET is empty", async () => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
    expect((await post()).status).toBe(401);
    expect((await post("Bearer wrong")).status).toBe(401);
    expect((await post("test-cron-secret")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await post("Bearer ")).status).toBe(401);
    vi.unstubAllEnvs();
  });

  test("the right Bearer answers { sent, removed } and maxDuration is 10", async () => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
    const response = await post("Bearer test-cron-secret");
    expect(response.status).toBe(200);
    expect(Object.keys(await response.json()).sort()).toEqual([
      "removed",
      "sent",
    ]);
    expect(maxDuration).toBe(10);
    vi.unstubAllEnvs();
  });
});
