import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  makeProfileSchema,
  makeReadingSchema,
  type ProfileInput,
  type ReadingInput,
} from "@/lib/schemas";

// 03:00 UTC is 10:00 in Asia/Jakarta (UTC+7) and 11:00 in Asia/Makassar (UTC+8).
const NOW = new Date("2026-11-27T03:00:00Z");

const valid: ReadingInput = {
  profileId: "6f1c2b9e-4d3a-4f5b-9c8d-7e6f5a4b3c2d",
  measuredAt: "2026-11-27T09:30",
  systolic: "120",
  diastolic: "80",
  pulse: "64",
  period: "pagi",
  arm: null,
  medicationTiming: null,
  cuffOk: null,
  note: "",
};

const jakarta = makeReadingSchema("Asia/Jakarta");

function fieldErrors(input: Partial<Record<keyof ReadingInput, unknown>>) {
  const result = jakarta.safeParse({ ...valid, ...input });
  expect(result.success).toBe(false);
  return z.flattenError(result.error!).fieldErrors;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("makeReadingSchema output", () => {
  it.each([null, undefined])("rejects %s without throwing", (input) => {
    expect(jakarta.safeParse(input).success).toBe(false);
  });

  it("turns form strings into a row-ready reading", () => {
    expect(jakarta.parse({ ...valid, systolic: " 120 " })).toEqual({
      profileId: valid.profileId,
      measuredAt: "2026-11-27T02:30:00.000Z",
      systolic: 120,
      diastolic: 80,
      pulse: 64,
      period: "pagi",
      arm: null,
      medicationTiming: null,
      cuffOk: null,
      irregularHeartbeat: false,
      note: null,
    });
  });

  it("keeps the optional answers", () => {
    const parsed = jakarta.parse({
      ...valid,
      arm: "kiri",
      medicationTiming: "sebelum",
      cuffOk: false,
      irregularHeartbeat: true,
      note: "  sesudah jalan pagi  ",
    });
    expect(parsed).toMatchObject({
      arm: "kiri",
      medicationTiming: "sebelum",
      cuffOk: false,
      irregularHeartbeat: true,
      note: "sesudah jalan pagi",
    });
  });

  it("reads measuredAt as wall time in the account zone", () => {
    const makassar = makeReadingSchema("Asia/Makassar");
    expect(makassar.parse(valid).measuredAt).toBe("2026-11-27T01:30:00.000Z");
  });
});

describe("measuredAt", () => {
  const future = "Waktu ukur tidak boleh lebih dari 5 menit ke depan.";

  it("accepts exactly 5 minutes ahead and rejects 6", () => {
    expect(
      jakarta.safeParse({ ...valid, measuredAt: "2026-11-27T10:05" }).success,
    ).toBe(true);
    expect(fieldErrors({ measuredAt: "2026-11-27T10:06" })).toEqual({
      measuredAt: [future],
    });
  });

  it("judges the future in the account zone", () => {
    // 10:30 is 30 minutes ahead in Jakarta but already past in Makassar (11:00 there).
    const makassar = makeReadingSchema("Asia/Makassar");
    expect(
      makassar.safeParse({ ...valid, measuredAt: "2026-11-27T10:30" }).success,
    ).toBe(true);
    expect(fieldErrors({ measuredAt: "2026-11-27T10:30" })).toEqual({
      measuredAt: [future],
    });
  });

  it.each([
    "",
    "2026-02-30T10:00",
    "2026-11-27T24:00",
    "2026-11-27T10:05:00",
    "26-11-27T10:05",
    "2026-11-27T10:05Z",
  ])("rejects %j", (measuredAt) => {
    expect(fieldErrors({ measuredAt })).toEqual({
      measuredAt: ["Isi waktu ukur."],
    });
  });
});

describe("SYS, DIA, PULSE", () => {
  it.each([
    ["systolic", "49", "SYS harus angka 50 sampai 299."],
    ["systolic", "300", "SYS harus angka 50 sampai 299."],
    ["diastolic", "29", "DIA harus angka 30 sampai 200."],
    ["diastolic", "201", "DIA harus angka 30 sampai 200."],
    ["pulse", "29", "PULSE harus angka 30 sampai 200."],
    ["pulse", "201", "PULSE harus angka 30 sampai 200."],
    ["systolic", "12a", "SYS harus angka 50 sampai 299."],
    ["systolic", "120.5", "SYS harus angka 50 sampai 299."],
    ["pulse", "-60", "PULSE harus angka 30 sampai 200."],
  ])("%s %j is out of range", (field, value, message) => {
    expect(fieldErrors({ systolic: "250", [field]: value })).toEqual({
      [field]: [message],
    });
  });

  it.each([
    ["systolic", "50", "31"],
    ["systolic", "299", "80"],
    ["diastolic", "250", "30"],
    ["diastolic", "250", "200"],
  ])("accepts the %s bound %s/%s", (_field, systolic, diastolic) => {
    expect(jakarta.safeParse({ ...valid, systolic, diastolic }).success).toBe(
      true,
    );
  });

  it.each(["30", "200"])("accepts PULSE %s", (pulse) => {
    expect(jakarta.safeParse({ ...valid, pulse }).success).toBe(true);
  });

  it.each([
    ["systolic", "Isi SYS."],
    ["diastolic", "Isi DIA."],
    ["pulse", "Isi PULSE."],
  ])("empty %s asks to fill it, once", (field, message) => {
    expect(fieldErrors({ [field]: "  " })).toEqual({ [field]: [message] });
  });

  it.each([
    ["120", "120"],
    ["110", "120"],
  ])("SYS %s with DIA %s is rejected on DIA", (systolic, diastolic) => {
    expect(fieldErrors({ systolic, diastolic })).toEqual({
      diastolic: ["DIA harus lebih kecil dari SYS."],
    });
  });

  it("flags SYS <= DIA while another field is still empty", () => {
    expect(
      fieldErrors({ systolic: "110", diastolic: "120", pulse: "" }),
    ).toEqual({
      diastolic: ["DIA harus lebih kecil dari SYS."],
      pulse: ["Isi PULSE."],
    });
  });
});

describe("other fields", () => {
  it("accepts a 500 character note and rejects 501", () => {
    expect(jakarta.safeParse({ ...valid, note: "a".repeat(500) }).success).toBe(
      true,
    );
    expect(fieldErrors({ note: "a".repeat(501) })).toEqual({
      note: ["Catatan maksimal 500 karakter."],
    });
  });

  it.each([
    ["period", "siang", "Pilih periode."],
    ["arm", "tengah", "Pilih lengan Kiri atau Kanan."],
    ["medicationTiming", "lain", "Pilih sebelum atau sesudah minum obat."],
    // "" is the form's state for a ticked "Saya minum obat tensi" with no choice yet.
    ["medicationTiming", "", "Pilih sebelum atau sesudah minum obat."],
    ["cuffOk", "ok", "Isian manset tidak valid."],
    ["irregularHeartbeat", null, "Isian detak tidak teratur tidak valid."],
    ["profileId", "bukan-uuid", "Pilih profil."],
  ])("%s %j is rejected in Indonesian", (field, value, message) => {
    expect(fieldErrors({ [field]: value })).toEqual({ [field]: [message] });
  });
});

describe("makeProfileSchema", () => {
  const schema = makeProfileSchema("2026-11-28");
  const profile: ProfileInput = {
    fullName: " Siti Aminah ",
    nickname: "Siti",
    sex: null,
    birthDate: "",
    heightCm: "",
    weightKg: "",
  };
  const errors = (input: Partial<ProfileInput>) => {
    const result = schema.safeParse({ ...profile, ...input });
    expect(result.success).toBe(false);
    return z.flattenError(result.error!).fieldErrors;
  };

  it("empty optional fields become null and names are trimmed", () => {
    expect(schema.parse(profile)).toEqual({
      fullName: "Siti Aminah",
      nickname: "Siti",
      sex: null,
      birthDate: null,
      heightCm: null,
      weightKg: null,
    });
  });

  it("takes a comma or a dot with one decimal", () => {
    const values = schema.parse({
      ...profile,
      sex: "P",
      birthDate: "2026-11-28",
      heightCm: "170,5",
      weightKg: "65.2",
    });
    expect(values).toMatchObject({
      sex: "P",
      birthDate: "2026-11-28",
      heightCm: 170.5,
      weightKg: 65.2,
    });
  });

  it("rejects out-of-range numbers with Indonesian messages", () => {
    expect(errors({ heightCm: "49,9" }).heightCm).toEqual([
      "Tinggi badan harus 50 sampai 250 cm.",
    ]);
    expect(errors({ heightCm: "250,1" }).heightCm).toHaveLength(1);
    expect(errors({ weightKg: "1,9" }).weightKg).toEqual([
      "Berat badan harus 2 sampai 300 kg.",
    ]);
    expect(errors({ weightKg: "300,1" }).weightKg).toHaveLength(1);
    expect(errors({ weightKg: "65,25" }).weightKg).toEqual([
      "Berat badan harus angka, paling banyak 1 angka di belakang koma.",
    ]);
  });

  it("checks the birth date", () => {
    expect(errors({ birthDate: "2026-11-29" }).birthDate).toEqual([
      "Tanggal lahir tidak boleh di masa depan.",
    ]);
    expect(errors({ birthDate: "1899-12-31" }).birthDate).toEqual([
      "Tanggal lahir paling awal 1 Januari 1900.",
    ]);
    expect(errors({ birthDate: "2026-02-30" }).birthDate).toEqual([
      "Tanggal lahir tidak valid.",
    ]);
    expect(
      schema.parse({ ...profile, birthDate: "1900-01-01" }).birthDate,
    ).toBe("1900-01-01");
  });

  it("requires both names within their limits", () => {
    expect(errors({ fullName: "  " }).fullName).toEqual(["Isi nama lengkap."]);
    expect(errors({ nickname: "" }).nickname).toEqual(["Isi nama panggilan."]);
    expect(errors({ nickname: "A".repeat(31) }).nickname).toEqual([
      "Nama panggilan maksimal 30 karakter.",
    ]);
    expect(errors({ fullName: "A".repeat(101) }).fullName).toHaveLength(1);
  });

  it("rejects an unknown sex", () => {
    expect(errors({ sex: "X" as "L" }).sex).toEqual([
      "Pilih Laki-laki atau Perempuan.",
    ]);
  });
});
