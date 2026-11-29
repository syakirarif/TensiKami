import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Database } from "@/lib/database.types";
import { listProfiles } from "@/lib/data/profiles";
import {
  createReminders,
  deleteReminder,
  listReminders,
  setReminderEnabled,
  updateReminder,
} from "@/lib/data/reminders";
import type { ReminderInput } from "@/lib/schemas";
import {
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const NOT_FOUND = "Pengingat tidak ditemukan. Mungkin sudah dihapus.";

let a: TestUser, b: TestUser;
let asA: SupabaseClient<Database>, asB: SupabaseClient<Database>;
let profileA: string, profileB: string;

const input = (overrides: Partial<ReminderInput> = {}): ReminderInput => ({
  label: "Tensi pagi",
  timeLocal: "06:00",
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  profileId: null,
  ...overrides,
});

async function onlyReminder(client: SupabaseClient<Database>) {
  const list = await listReminders(client);
  return list[list.length - 1];
}

beforeAll(async () => {
  [a, b] = await Promise.all([
    createTestUser("reminders_a"),
    createTestUser("reminders_b"),
  ]);
  [asA, asB] = await Promise.all([clientAs(a), clientAs(b)]);
  [profileA, profileB] = await Promise.all([
    listProfiles(asA).then((p) => p[0].id),
    listProfiles(asB).then((p) => p[0].id),
  ]);
});

afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(deleteTestUser));
});

describe("createReminders", () => {
  test("saves several reminders at once, sorted by time, days deduplicated", async () => {
    expect(
      await createReminders(asA, [
        input({
          label: "Malam sebelum tidur",
          timeLocal: "21:00",
          profileId: profileA,
        }),
        input({ daysOfWeek: [3, 1, 1] }),
      ]),
    ).toEqual({ ok: true });
    expect(await listReminders(asA)).toMatchObject([
      {
        label: "Tensi pagi",
        time_local: "06:00",
        days_of_week: [1, 3],
        profile_id: null,
        enabled: true,
      },
      {
        label: "Malam sebelum tidur",
        time_local: "21:00",
        profile_id: profileA,
      },
    ]);
  });

  test.each([
    [{ label: "x".repeat(41) }, "Label maksimal 40 karakter."],
    [{ label: "  " }, "Isi label."],
    [{ timeLocal: "6:00" }, "Isi jam, contoh 06.00."],
    [{ timeLocal: "24:00" }, "Isi jam, contoh 06.00."],
    [{ daysOfWeek: [] }, "Pilih minimal satu hari."],
    [{ daysOfWeek: [7] }, "Hari tidak valid."],
    [{ daysOfWeek: [-1] }, "Hari tidak valid."],
  ])("rejects %j", async (overrides, message) => {
    expect(await createReminders(asB, [input(overrides)])).toEqual({
      error: message,
    });
  });

  test("rejects another account's profile and saves nothing", async () => {
    expect(
      await createReminders(asB, [input(), input({ profileId: profileA })]),
    ).toEqual({
      error: "Profil tidak ditemukan. Mungkin sudah dihapus.",
    });
    expect(await listReminders(asB)).toEqual([]);
  });
});

describe("other accounts", () => {
  test("user B cannot read, change, toggle or delete user A's reminders", async () => {
    const reminderA = await onlyReminder(asA);
    expect(await listReminders(asB)).toEqual([]);
    expect(
      await updateReminder(asB, reminderA.id, input({ profileId: profileB })),
    ).toEqual({
      error: NOT_FOUND,
    });
    expect(await setReminderEnabled(asB, reminderA.id, false)).toEqual({
      error: NOT_FOUND,
    });
    expect(await deleteReminder(asB, reminderA.id)).toEqual({
      error: NOT_FOUND,
    });
    expect(await onlyReminder(asA)).toEqual(reminderA);
  });
});

describe("update, toggle, delete", () => {
  test("updates the fields and toggles enabled", async () => {
    const { id } = await onlyReminder(asA);
    expect(
      await updateReminder(
        asA,
        id,
        input({ label: "Malam", timeLocal: "21:30" }),
      ),
    ).toEqual({
      ok: true,
    });
    expect(await setReminderEnabled(asA, id, false)).toEqual({ ok: true });
    expect(await onlyReminder(asA)).toMatchObject({
      id,
      label: "Malam",
      time_local: "21:30",
      profile_id: null,
      enabled: false,
    });
  });

  test("deletes and then reports not found", async () => {
    const { id } = await onlyReminder(asA);
    expect(await deleteReminder(asA, id)).toEqual({ ok: true });
    expect(await deleteReminder(asA, id)).toEqual({ error: NOT_FOUND });
    expect(await updateReminder(asA, "bukan-id", input())).toEqual({
      error: NOT_FOUND,
    });
  });
});
