import { describe, expect, test } from "vitest";
import {
  buildGeminiInput,
  type GeminiProfile,
  type GeminiReading,
} from "@/lib/gemini-input";

const TZ = "Asia/Jakarta";
const today = "2026-11-29";

const fullProfile: GeminiProfile = {
  full_name: "Budi Santoso",
  nickname: "Bapak",
  sex: "L",
  birth_date: "1958-03-12",
  height_cm: 165,
  weight_kg: 70.5,
};
const emptyProfile: GeminiProfile = {
  full_name: "Siti Aminah",
  nickname: "Ibu",
  sex: null,
  birth_date: null,
  height_cm: null,
  weight_kg: null,
};

const reading = (
  local: string,
  systolic: number,
  diastolic: number,
  extra: Partial<GeminiReading> = {},
): GeminiReading => ({
  measured_at: new Date(`${local}+07:00`).toISOString(),
  systolic,
  diastolic,
  pulse: 72,
  period: Number(local.slice(11, 13)) < 12 ? "pagi" : "malam",
  irregular_heartbeat: false,
  note: "habis makan sate di rumah Pak RT",
  ...extra,
});

// Newest first, the order listReadings returns. Four days of pagi and malam.
const readings = [
  reading("2026-11-28T21:00:00", 130, 84),
  reading("2026-11-28T06:30:00", 140, 88, { irregular_heartbeat: true }),
  reading("2026-11-27T21:00:00", 128, 82),
  reading("2026-11-27T06:30:00", 138, 86),
  reading("2026-11-26T21:00:00", 126, 80),
  reading("2026-11-26T06:30:00", 136, 84),
  reading("2026-11-25T06:30:00", 150, 95),
];

const build = (profile = fullProfile, rows = readings) =>
  buildGeminiInput({
    profile,
    readings: rows,
    timeZone: TZ,
    today,
    from: "2026-11-23",
    to: today,
  });

describe("buildGeminiInput: what is sent (PRD §9, §13 US6)", () => {
  test("age, sex, height, weight and BMI when the profile has them", () => {
    expect(build().profil).toEqual({
      umur: 68,
      jenisKelamin: "laki-laki",
      tinggiCm: 165,
      beratKg: 70.5,
      imt: 25.9,
    });
  });

  test("empty fields are null and named, so keterbatasanData can say so", () => {
    const input = build(emptyProfile);
    expect(input.profil).toEqual({
      umur: null,
      jenisKelamin: null,
      tinggiCm: null,
      beratKg: null,
      imt: null,
    });
    expect(input.dataDiriKosong).toEqual([
      "umur",
      "jenisKelamin",
      "tinggiCm",
      "beratKg",
      "imt",
    ]);
    expect(build().dataDiriKosong).toEqual([]);
  });

  test("readings oldest first, local time, only sys, dia, pulse and irregular heartbeat", () => {
    const { pengukuran } = build();
    expect(pengukuran).toHaveLength(7);
    expect(pengukuran[0]).toEqual({
      measuredAt: "2026-11-25 06:30",
      sys: 150,
      dia: 95,
      pulse: 72,
      irregularHeartbeat: false,
    });
    expect(pengukuran[5]).toMatchObject({
      measuredAt: "2026-11-28 06:30",
      irregularHeartbeat: true,
    });
  });

  test("computed summary: home BP (first day dropped), pulse, pulse pressure, sessions", () => {
    expect(build().ringkasan).toEqual({
      jumlahPengukuran: 7,
      jumlahSesi: 7,
      rerataNadi: 72,
      rerataTekananNadi: 50,
      tensiRumah: {
        cukupData: true,
        hari: 3,
        sesi: 6,
        pagi: { sys: 138, dia: 86 },
        malam: { sys: 128, dia: 82 },
        gabungan: { sys: 133, dia: 84 },
        status: "meningkat",
      },
    });
    expect(build().rentang).toEqual({ dari: "2026-11-23", sampai: today });
  });

  test("not enough days for home BP says so, without averages", () => {
    expect(
      build(fullProfile, readings.slice(0, 2)).ringkasan.tensiRumah,
    ).toEqual({ cukupData: false, hari: 0 });
  });
});

describe("buildGeminiInput: what is never sent (PRD §13 US6)", () => {
  test.each([
    ["full name", "Budi Santoso"],
    ["nickname", "Bapak"],
    ["exact birth date", "1958-03-12"],
    ["birth year", "1958"],
    ["note", "sate"],
  ])("no %s anywhere in the payload", (_, text) => {
    expect(JSON.stringify(build())).not.toContain(text);
  });

  test("only the keys the PRD lists", () => {
    const input = build();
    expect(Object.keys(input).sort()).toEqual(
      ["dataDiriKosong", "pengukuran", "profil", "rentang", "ringkasan"].sort(),
    );
    for (const row of input.pengukuran)
      expect(Object.keys(row).sort()).toEqual(
        ["dia", "irregularHeartbeat", "measuredAt", "pulse", "sys"].sort(),
      );
  });
});
