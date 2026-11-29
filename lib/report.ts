import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  BP_CATEGORY_LABELS,
  bpCategory,
  HOME_BP_NOT_ENOUGH_TEXT,
  HOME_BP_STATUS_TEXT,
  homeBp,
  readingStats,
  toBpReading,
  toSessions,
} from "@/lib/bp";
import { ageOn, bmi, bmiLabel, formatDecimal, todayIn } from "@/lib/profile";
import { rangeBounds } from "@/lib/range";

// PRD §13 US7: everything the PDF prints, already written out as text. It is plain data, so it
// crosses from the server page to the PDF worker as is. No AI analysis goes in.

export type ReportProfile = {
  full_name: string;
  sex: string | null;
  birth_date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  weight_updated_at: string | null;
};

export type ReportReading = {
  measured_at: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  period: string;
  arm: string | null;
  medication_timing: string | null;
  note: string | null;
};

type Row = { label: string; value: string };
export type Report = ReturnType<typeof buildReport>;

const EMPTY = "Tidak diisi";
const METHOD =
  "Dihitung sesuai PNPK Hipertensi Dewasa 2026: rerata ≥ 3 hari, hari pertama tidak dihitung, pagi dan malam dipisah.";
const SEX: Record<string, string> = { L: "Laki-laki", P: "Perempuan" };
const PERIOD: Record<string, string> = {
  pagi: "Pagi",
  malam: "Malam",
  lainnya: "Lainnya",
};
const ARM: Record<string, string> = { kiri: "Kiri", kanan: "Kanan" };
const MEDICATION: Record<string, string> = {
  sebelum: "Sebelum obat",
  sesudah: "Sesudah obat",
};

const longDate = (date: Date) =>
  format(date, "d MMMM yyyy", { locale: localeId });
// "YYYY-MM-DD" is a calendar date, so it is read in UTC and never shifted by a zone.
const calendarDate = (date: string) =>
  longDate(new TZDate(`${date}T00:00:00Z`, "UTC"));
const mean = (m: { systolic: number; diastolic: number } | null) =>
  m ? `${m.systolic}/${m.diastolic}` : "Belum ada";

export const rangeLabel = (from: string, to: string) =>
  `${calendarDate(from)} sampai ${calendarDate(to)}`;

export function reportFileName(fullName: string, from: string, to: string) {
  const slug =
    fullName
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "profil";
  return `tensi-${slug}-${from.replaceAll("-", "")}-${to.replaceAll("-", "")}.pdf`;
}

function patientRows(profile: ReportProfile, timeZone: string, now: Date) {
  const { birth_date, height_cm, weight_kg, weight_updated_at } = profile;
  const weightDate = weight_updated_at
    ? ` (diperbarui ${longDate(new TZDate(weight_updated_at, timeZone))})`
    : "";
  const bmiValue =
    height_cm !== null && weight_kg !== null ? bmi(height_cm, weight_kg) : null;
  return [
    { label: "Nama lengkap", value: profile.full_name },
    {
      label: "Jenis kelamin",
      value: (profile.sex && SEX[profile.sex]) ?? EMPTY,
    },
    {
      label: "Tanggal lahir",
      value: birth_date
        ? `${calendarDate(birth_date)} (${ageOn(birth_date, todayIn(timeZone, now))} tahun)`
        : EMPTY,
    },
    {
      label: "Tinggi badan",
      value: height_cm !== null ? `${formatDecimal(height_cm)} cm` : EMPTY,
    },
    {
      label: "Berat badan",
      value:
        weight_kg !== null
          ? `${formatDecimal(weight_kg)} kg${weightDate}`
          : EMPTY,
    },
    {
      label: "IMT",
      value:
        bmiValue !== null
          ? `${formatDecimal(bmiValue)} (${bmiLabel(bmiValue)})`
          : EMPTY,
    },
  ] satisfies Row[];
}

export function buildReport({
  profile,
  readings,
  from,
  to,
  timeZone,
  now = new Date(),
}: {
  profile: ReportProfile;
  readings: ReportReading[];
  // Inclusive local dates, "YYYY-MM-DD".
  from: string;
  to: string;
  timeZone: string;
  now?: Date;
}) {
  const sorted = readings.toSorted(
    (a, b) => Date.parse(a.measured_at) - Date.parse(b.measured_at),
  );
  const bp = sorted.map(toBpReading);
  const sessions = toSessions(bp);
  const home = homeBp(sessions, timeZone);
  const stats = readingStats(bp);
  const { gte, lt } = rangeBounds({ kind: "custom", from, to }, timeZone);

  return {
    fileName: reportFileName(profile.full_name, from, to),
    patient: patientRows(profile, timeZone, now),
    range: rangeLabel(from, to),
    printedAt: format(new TZDate(now, timeZone), "d MMMM yyyy, HH.mm", {
      locale: localeId,
    }),
    homeBp: home.enough
      ? {
          rows: [
            { label: "Pagi", value: mean(home.morning) },
            { label: "Malam", value: mean(home.evening) },
            { label: "Gabungan pagi dan malam", value: mean(home.combined) },
          ],
          counted: `Dihitung dari ${home.days} hari, ${home.sessions} sesi.`,
          status: HOME_BP_STATUS_TEXT[home.status],
          method: METHOD,
        }
      : {
          rows: [] as Row[],
          counted: null,
          status: HOME_BP_NOT_ENOUGH_TEXT,
          method: METHOD,
        },
    summary: stats
      ? [
          {
            label: "SYS terendah / tertinggi",
            value: `${stats.systolic.min} / ${stats.systolic.max} mmHg`,
          },
          {
            label: "DIA terendah / tertinggi",
            value: `${stats.diastolic.min} / ${stats.diastolic.max} mmHg`,
          },
          { label: "Jumlah pengukuran", value: String(stats.count) },
          { label: "Rerata nadi", value: `${stats.pulse} bpm` },
          {
            label: "Rerata tekanan nadi (SYS − DIA)",
            value: `${stats.pulsePressure} mmHg`,
          },
        ]
      : [],
    chart: {
      domain: [Date.parse(gte!), Date.parse(lt!)] as [number, number],
      timeZone,
      points: sessions.map((s) => ({
        t: Date.parse(s.measuredAt),
        systolic: Math.round(s.systolic),
        diastolic: Math.round(s.diastolic),
      })),
    },
    rows: sorted.map((r) => {
      const local = new TZDate(r.measured_at, timeZone);
      return {
        date: format(local, "dd/MM/yyyy"),
        time: format(local, "HH.mm"),
        period: PERIOD[r.period] ?? r.period,
        arm: (r.arm && ARM[r.arm]) ?? "-",
        systolic: String(r.systolic),
        diastolic: String(r.diastolic),
        pulse: String(r.pulse),
        category: BP_CATEGORY_LABELS[bpCategory(r.systolic, r.diastolic)],
        medication:
          (r.medication_timing && MEDICATION[r.medication_timing]) ?? "-",
        note: r.note ?? "-",
      };
    }),
  };
}
