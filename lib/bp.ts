import { tz } from "@date-fns/tz";
import { format } from "date-fns";

export const PERIODS = ["pagi", "malam", "lainnya"] as const;
export type Period = (typeof PERIODS)[number];

export type BpCategory = "normal" | "meningkat" | "derajat-1" | "derajat-2";

// PRD §6 category table wording. A category is always written out, never shown by color alone.
export const BP_CATEGORY_LABELS: Record<BpCategory, string> = {
  normal: "Normal",
  meningkat: "Meningkat",
  "derajat-1": "Hipertensi derajat 1",
  "derajat-2": "Hipertensi derajat 2",
};

// PRD §6, D31: PNPK 2026 Tabel 2 (ESC 2024) below 140/90, PNPK grades above. The worse of SYS and DIA decides.
export function bpCategory(systolic: number, diastolic: number): BpCategory {
  if (systolic >= 160 || diastolic >= 100) return "derajat-2";
  if (systolic >= 140 || diastolic >= 90) return "derajat-1";
  if (systolic >= 120 || diastolic >= 70) return "meningkat";
  return "normal";
}

// PRD §6: the after-save IGD warning threshold.
export function isVeryHigh(systolic: number, diastolic: number): boolean {
  return systolic >= 180 || diastolic >= 110;
}
// Shared by the warning dialog and Panduan #kapan-ke-dokter (PRD §6), so the two never differ.
export const IGD_WARNING_TITLE = "Tensi sangat tinggi.";
export const IGD_WARNING_TEXT =
  "Ukur ulang setelah 5 menit duduk tenang. Jika tetap tinggi atau ada nyeri dada, sesak, sakit kepala hebat, atau lemah sebelah badan, segera ke IGD.";

// PRD §8: 03.00-11.59 pagi, 17.00-02.59 malam, otherwise lainnya. Every boundary is on the hour.
export function defaultPeriod(hour: number): Period {
  if (hour >= 3 && hour < 12) return "pagi";
  if (hour >= 17 || hour < 3) return "malam";
  return "lainnya";
}

// PRD §6 langkah 8: a second SYS more than 10 mmHg away asks for one more measurement.
export function bigSystolicGap(previous: number, current: number): boolean {
  return Math.abs(current - previous) > 10;
}

export type BpReading = {
  measuredAt: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  period: Period;
};

// The readings table's CHECK constraint holds period to the Period values.
export const toBpReading = (row: {
  measured_at: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  period: string;
}): BpReading => ({
  measuredAt: row.measured_at,
  systolic: row.systolic,
  diastolic: row.diastolic,
  pulse: row.pulse,
  period: row.period as Period,
});

// Values are unrounded means: rounding happens once, where a number is shown.
export type Session = BpReading & { count: number };

const MINUTE = 60_000;
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const meanOf = <T>(items: T[], pick: (item: T) => number) =>
  mean(items.map(pick));

// D8: a reading at most 10 minutes after the first reading of a session joins it; the session
// takes the first reading's time and period.
export function toSessions(readings: BpReading[]): Session[] {
  const sorted = readings.toSorted(
    (a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt),
  );
  const groups: BpReading[][] = [];
  for (const reading of sorted) {
    const group = groups.at(-1);
    if (
      group &&
      Date.parse(reading.measuredAt) - Date.parse(group[0].measuredAt) <=
        10 * MINUTE
    )
      group.push(reading);
    else groups.push([reading]);
  }
  return groups.map((group) => ({
    measuredAt: group[0].measuredAt,
    period: group[0].period,
    systolic: meanOf(group, (r) => r.systolic),
    diastolic: meanOf(group, (r) => r.diastolic),
    pulse: meanOf(group, (r) => r.pulse),
    count: group.length,
  }));
}

export type HomeBpStatus = "normal" | "meningkat" | "di-atas-batas";

// PRD §6 Rerata tensi rumah, verbatim (D31). Shared by the Beranda card and the PDF.
export const HOME_BP_STATUS_TEXT: Record<HomeBpStatus, string> = {
  normal: "Di bawah batas tensi rumah (135/85). Dalam rentang normal.",
  meningkat:
    "Di bawah batas tensi rumah (135/85), tetapi di atas normal. Terus pantau.",
  "di-atas-batas":
    "Di atas batas tensi rumah (135/85). Bawa data ini ke dokter.",
};
export const HOME_BP_NOT_ENOUGH_TEXT =
  "Butuh pengukuran minimal 3 hari (dianjurkan 7 hari) untuk rerata tensi rumah.";

// D31: the home line is 135/85; below it, ESC 2024 (PNPK Tabel 2) splits normal at 120/70.
export function homeBpStatus(
  systolic: number,
  diastolic: number,
): HomeBpStatus {
  if (systolic >= 135 || diastolic >= 85) return "di-atas-batas";
  if (systolic >= 120 || diastolic >= 70) return "meningkat";
  return "normal";
}

type Mean = { systolic: number; diastolic: number };
export type HomeBp =
  | { enough: false; days: number }
  | {
      enough: true;
      days: number;
      sessions: number;
      morning: Mean | null;
      evening: Mean | null;
      combined: Mean;
      status: HomeBpStatus;
    };

const MIN_DAYS = 3;

// D9: Math.round is half up for these positive values.
export function roundedMean(sessions: Session[]): Mean | null {
  if (!sessions.length) return null;
  return {
    systolic: Math.round(meanOf(sessions, (s) => s.systolic)),
    diastolic: Math.round(meanOf(sessions, (s) => s.diastolic)),
  };
}

// PRD §6 Rerata tensi rumah: drop the first local day with any reading, then average the pagi and
// malam sessions. Enough means 3 distinct days with a pagi or malam session after that.
export function homeBp(sessions: Session[], timeZone: string): HomeBp {
  const dayOf = (session: Session) =>
    format(session.measuredAt, "yyyy-MM-dd", { in: tz(timeZone) });
  const firstDay = sessions.map(dayOf).toSorted()[0];
  const counted = sessions.filter(
    (s) => s.period !== "lainnya" && dayOf(s) !== firstDay,
  );
  const days = new Set(counted.map(dayOf)).size;
  if (days < MIN_DAYS) return { enough: false, days };
  const combined = roundedMean(counted)!;
  return {
    enough: true,
    days,
    sessions: counted.length,
    morning: roundedMean(counted.filter((s) => s.period === "pagi")),
    evening: roundedMean(counted.filter((s) => s.period === "malam")),
    combined,
    status: homeBpStatus(combined.systolic, combined.diastolic),
  };
}

export type ReadingStats = {
  count: number;
  systolic: { min: number; max: number };
  diastolic: { min: number; max: number };
  pulse: number;
  pulsePressure: number;
};

// PRD §6 Ringkasan, from single readings (not sessions): pulse pressure is SYS − DIA.
export function readingStats(readings: BpReading[]): ReadingStats | null {
  if (!readings.length) return null;
  const sys = readings.map((r) => r.systolic);
  const dia = readings.map((r) => r.diastolic);
  return {
    count: readings.length,
    systolic: { min: Math.min(...sys), max: Math.max(...sys) },
    diastolic: { min: Math.min(...dia), max: Math.max(...dia) },
    pulse: Math.round(meanOf(readings, (r) => r.pulse)),
    pulsePressure: Math.round(
      meanOf(readings, (r) => r.systolic - r.diastolic),
    ),
  };
}

// For the chart's text summary: the mean SYS of the newer half against the older half. An odd
// middle session belongs to neither half. Under 5 mmHg apart reads as stable.
export function systolicTrend(
  sessions: Session[],
): "naik" | "turun" | "stabil" | null {
  if (sessions.length < 2) return null;
  const half = Math.floor(sessions.length / 2);
  const older = meanOf(sessions.slice(0, half), (s) => s.systolic);
  const newer = meanOf(sessions.slice(-half), (s) => s.systolic);
  if (newer - older >= 5) return "naik";
  if (older - newer >= 5) return "turun";
  return "stabil";
}
