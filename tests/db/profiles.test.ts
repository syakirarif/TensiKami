import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Database } from "@/lib/database.types";
import {
  createProfile,
  deleteProfile,
  listProfiles,
  updateProfile,
} from "@/lib/data/profiles";
import type { ProfileInput } from "@/lib/schemas";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const NOT_FOUND = "Profil tidak ditemukan. Mungkin sudah dihapus.";

let a: TestUser, b: TestUser, solo: TestUser;
let asA: SupabaseClient<Database>, asB: SupabaseClient<Database>;
let defaultA: string;

const input = (overrides: Partial<ProfileInput> = {}): ProfileInput => ({
  fullName: "Bapak Sutrisno",
  nickname: "Bapak",
  sex: "L",
  birthDate: "1960-03-15",
  heightCm: "165,5",
  weightKg: "70",
  ...overrides,
});

async function newProfile(client: SupabaseClient<Database>) {
  const result = await createProfile(client, input());
  if (!("ok" in result)) throw new Error(result.error);
  return result.id;
}

async function row(id: string) {
  const { data } = await adminClient()
    .from("profiles")
    .select()
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  return data;
}

beforeAll(async () => {
  [a, b, solo] = await Promise.all([
    createTestUser("profiles_a"),
    createTestUser("profiles_b"),
    createTestUser("profiles_solo"),
  ]);
  [asA, asB] = await Promise.all([clientAs(a), clientAs(b)]);
  defaultA = (await listProfiles(asA))[0].id;
});

afterAll(async () => {
  await Promise.all([a, b, solo].filter(Boolean).map(deleteTestUser));
});

describe("createProfile", () => {
  test("saves a profile owned by the caller, decimals with a comma", async () => {
    const id = await newProfile(asA);
    expect(await row(id)).toMatchObject({
      owner_id: a.id,
      full_name: "Bapak Sutrisno",
      nickname: "Bapak",
      sex: "L",
      birth_date: "1960-03-15",
      height_cm: 165.5,
      weight_kg: 70,
    });
    expect((await listProfiles(asA)).map((p) => p.id)).toContain(id);
  });

  test("rejects invalid input with the schema message", async () => {
    expect(await createProfile(asA, input({ heightCm: "251" }))).toEqual({
      error: "Tinggi badan harus 50 sampai 250 cm.",
    });
    expect(await createProfile(asA, input({ weightKg: "1,5" }))).toEqual({
      error: "Berat badan harus 2 sampai 300 kg.",
    });
    expect(
      await createProfile(asA, input({ birthDate: "1899-12-31" })),
    ).toEqual({ error: "Tanggal lahir paling awal 1 Januari 1900." });
    expect(
      await createProfile(asA, input({ birthDate: "2999-01-01" })),
    ).toEqual({ error: "Tanggal lahir tidak boleh di masa depan." });
  });
});

describe("updateProfile", () => {
  test("changing the weight sets weight_updated_at, other fields do not", async () => {
    const id = await newProfile(asA);
    const before = (await row(id))!.weight_updated_at;

    expect(
      await updateProfile(asA, id, input({ fullName: "Bapak S." })),
    ).toEqual({ ok: true, id });
    expect((await row(id))!.weight_updated_at).toBe(before);

    expect(await updateProfile(asA, id, input({ weightKg: "71,5" }))).toEqual({
      ok: true,
      id,
    });
    const after = await row(id);
    expect(after!.weight_kg).toBe(71.5);
    expect(after!.weight_updated_at).not.toBe(before);
  });

  test("user B cannot change user A's profile", async () => {
    const id = await newProfile(asA);
    expect(await updateProfile(asB, id, input({ nickname: "Diubah" }))).toEqual(
      { error: NOT_FOUND },
    );
    expect((await row(id))!.nickname).toBe("Bapak");
    expect(await updateProfile(asA, "bukan-uuid", input())).toEqual({
      error: NOT_FOUND,
    });
  });
});

describe("deleteProfile", () => {
  test("needs the matching nickname and takes the readings with it", async () => {
    const id = await newProfile(asA);
    await adminClient()
      .from("readings")
      .insert({
        profile_id: id,
        measured_at: new Date(Date.now() - 60 * 60_000).toISOString(),
        systolic: 120,
        diastolic: 80,
        pulse: 64,
        period: "lainnya",
      })
      .throwOnError();

    expect(await deleteProfile(asA, id, "bapak")).toEqual({
      error: "Nama panggilan tidak cocok.",
    });
    expect(await row(id)).not.toBeNull();

    expect(await deleteProfile(asA, id, " Bapak ")).toEqual({ ok: true, id });
    expect(await row(id)).toBeNull();
    const { count } = await adminClient()
      .from("readings")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", id)
      .throwOnError();
    expect(count).toBe(0);
  });

  test("the last profile cannot be deleted", async () => {
    const asSolo = await clientAs(solo);
    const [only] = await listProfiles(asSolo);
    expect(await deleteProfile(asSolo, only.id, only.nickname)).toEqual({
      error: "Profil terakhir tidak bisa dihapus.",
    });
    expect(await row(only.id)).not.toBeNull();
  });

  test("user B cannot delete user A's profile", async () => {
    const id = await newProfile(asA);
    expect(await deleteProfile(asB, id, "Bapak")).toEqual({
      error: NOT_FOUND,
    });
    expect(await row(id)).not.toBeNull();
    expect(await row(defaultA)).not.toBeNull();
  });
});
