import { describe, expect, test } from "vitest";
import {
  buildReport,
  type ReportProfile,
  type ReportReading,
  reportFileName,
} from "@/lib/report";

const TZ = "Asia/Jakarta";
// 17.30 WIB on 29 November 2026.
const now = new Date("2026-11-29T10:30:00Z");

const fullProfile: ReportProfile = {
  full_name: "Budi Santoso",
  sex: "L",
  birth_date: "1958-03-12",
  height_cm: 165,
  weight_kg: 70.5,
  weight_updated_at: "2026-11-03T02:00:00Z",
};
const emptyProfile: ReportProfile = {
  full_name: "Siti",
  sex: null,
  birth_date: null,
  height_cm: null,
  weight_kg: null,
  weight_updated_at: null,
};

const reading = (
  local: string,
  systolic: number,
  diastolic: number,
  extra: Partial<ReportReading> = {},
): ReportReading => ({
  measured_at: new Date(`${local}+07:00`).toISOString(),
  systolic,
  diastolic,
  pulse: 70,
  period: Number(local.slice(11, 13)) < 12 ? "pagi" : "malam",
  arm: null,
  medication_timing: null,
  note: null,
  ...extra,
});

// Five days of pagi 130/80 and malam 120/70; 1 November is the dropped first day.
const fiveDays = [1, 2, 3, 4, 5].flatMap((d) => {
  const day = `2026-11-0${d}`;
  return [
    reading(`${day}T06:00:00`, 130, 80),
    reading(`${day}T21:00:00`, 120, 70),
  ];
});

const build = (
  profile: ReportProfile,
  readings: ReportReading[],
  from = "2026-11-01",
  to = "2026-11-07",
) => buildReport({ profile, readings, from, to, timeZone: TZ, now });

const value = (rows: { label: string; value: string }[], label: string) =>
  rows.find((row) => row.label === label)?.value;

describe("buildReport: Data Pasien", () => {
  test("a full profile lists every field, with age, weight date and BMI", () => {
    const { patient } = build(fullProfile, fiveDays);
    expect(patient).toEqual([
      { label: "Nama lengkap", value: "Budi Santoso" },
      { label: "Jenis kelamin", value: "Laki-laki" },
      { label: "Tanggal lahir", value: "12 Maret 1958 (68 tahun)" },
      { label: "Tinggi badan", value: "165 cm" },
      { label: "Berat badan", value: "70,5 kg (diperbarui 3 November 2026)" },
      { label: "IMT", value: "25,9 (Obesitas)" },
    ]);
  });

  test("empty fields read Tidak diisi and are not left out", () => {
    const { patient } = build(emptyProfile, fiveDays);
    expect(patient).toEqual([
      { label: "Nama lengkap", value: "Siti" },
      { label: "Jenis kelamin", value: "Tidak diisi" },
      { label: "Tanggal lahir", value: "Tidak diisi" },
      { label: "Tinggi badan", value: "Tidak diisi" },
      { label: "Berat badan", value: "Tidak diisi" },
      { label: "IMT", value: "Tidak diisi" },
    ]);
  });

  test("BMI needs both height and weight; a weight without a date has no date", () => {
    const { patient } = build(
      { ...emptyProfile, sex: "P", weight_kg: 55, weight_updated_at: null },
      fiveDays,
    );
    expect(value(patient, "Jenis kelamin")).toBe("Perempuan");
    expect(value(patient, "Berat badan")).toBe("55 kg");
    expect(value(patient, "IMT")).toBe("Tidak diisi");
  });
});

describe("buildReport: Rerata Tensi Rumah (HBPM)", () => {
  test("enough days give pagi, malam and combined means, the counts and the status", () => {
    const { homeBp } = build(fullProfile, fiveDays);
    expect(homeBp.rows).toEqual([
      { label: "Pagi", value: "130/80" },
      { label: "Malam", value: "120/70" },
      { label: "Gabungan pagi dan malam", value: "125/75" },
    ]);
    expect(homeBp.counted).toBe("Dihitung dari 4 hari, 8 sesi.");
    expect(homeBp.status).toBe(
      "Di bawah batas tensi rumah (135/85), tetapi di atas normal. Terus pantau.",
    );
  });

  test("the method note is the PRD text, also when there are too few days", () => {
    const method =
      "Dihitung sesuai PNPK Hipertensi Dewasa 2026: rerata ≥ 3 hari, hari pertama tidak dihitung, pagi dan malam dipisah.";
    expect(build(fullProfile, fiveDays).homeBp.method).toBe(method);
    const short = build(fullProfile, fiveDays.slice(0, 4)).homeBp;
    expect(short.method).toBe(method);
    expect(short.rows).toEqual([]);
    expect(short.counted).toBeNull();
    expect(short.status).toBe(
      "Butuh pengukuran minimal 3 hari (dianjurkan 7 hari) untuk rerata tensi rumah.",
    );
  });
});

describe("buildReport: header, summary, chart and table", () => {
  test("range and print date are local dates in Bahasa Indonesia", () => {
    const report = build(fullProfile, fiveDays);
    expect(report.range).toBe("1 November 2026 sampai 7 November 2026");
    expect(report.printedAt).toBe("29 November 2026, 17.30");
  });

  test("summary has min, max, count, mean pulse and mean pulse pressure", () => {
    const { summary } = build(fullProfile, fiveDays);
    expect(summary).toEqual([
      { label: "SYS terendah / tertinggi", value: "120 / 130 mmHg" },
      { label: "DIA terendah / tertinggi", value: "70 / 80 mmHg" },
      { label: "Jumlah pengukuran", value: "10" },
      { label: "Rerata nadi", value: "70 bpm" },
      { label: "Rerata tekanan nadi (SYS − DIA)", value: "50 mmHg" },
    ]);
  });

  test("the chart holds one point per session over the whole local range", () => {
    const second = reading("2026-11-01T06:05:00", 140, 90);
    const { chart } = build(fullProfile, [...fiveDays, second]);
    expect(chart.points).toHaveLength(10);
    // The two readings 5 minutes apart are one session: (130+140)/2.
    expect(chart.points[0]).toMatchObject({ systolic: 135, diastolic: 85 });
    expect(chart.domain).toEqual([
      Date.parse("2026-10-31T17:00:00Z"),
      Date.parse("2026-11-07T17:00:00Z"),
    ]);
    expect(chart.timeZone).toBe(TZ);
  });

  test("table rows are oldest first with every column written out", () => {
    const rows = build(fullProfile, [
      reading("2026-11-02T21:00:00", 165, 95, {
        arm: "kiri",
        medication_timing: "sesudah",
        note: "Habis jalan pagi",
      }),
      reading("2026-11-02T06:30:00", 118, 69, {
        arm: "kanan",
        medication_timing: "sebelum",
      }),
      reading("2026-11-02T14:00:00", 128, 82, { period: "lainnya" }),
    ]).rows;
    expect(rows).toEqual([
      {
        date: "02/11/2026",
        time: "06.30",
        period: "Pagi",
        arm: "Kanan",
        systolic: "118",
        diastolic: "69",
        pulse: "70",
        category: "Normal",
        medication: "Sebelum obat",
        note: "-",
      },
      {
        date: "02/11/2026",
        time: "14.00",
        period: "Lainnya",
        arm: "-",
        systolic: "128",
        diastolic: "82",
        pulse: "70",
        category: "Meningkat",
        medication: "-",
        note: "-",
      },
      {
        date: "02/11/2026",
        time: "21.00",
        period: "Malam",
        arm: "Kiri",
        systolic: "165",
        diastolic: "95",
        pulse: "70",
        category: "Hipertensi derajat 2",
        medication: "Sesudah obat",
        note: "Habis jalan pagi",
      },
    ]);
  });

  test("the report carries no AI analysis", () => {
    expect(Object.keys(build(fullProfile, fiveDays)).toSorted()).toEqual([
      "chart",
      "fileName",
      "homeBp",
      "patient",
      "printedAt",
      "range",
      "rows",
      "summary",
    ]);
  });
});

describe("reportFileName", () => {
  test.each([
    ["Budi Santoso", "tensi-budi-santoso-20261101-20261107.pdf"],
    [
      "  Siti Nur'aini  Ábdul ",
      "tensi-siti-nur-aini-abdul-20261101-20261107.pdf",
    ],
    ["李", "tensi-profil-20261101-20261107.pdf"],
  ])("%s", (name, file) => {
    expect(reportFileName(name, "2026-11-01", "2026-11-07")).toBe(file);
  });
});
