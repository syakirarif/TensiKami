import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { homeBp, readingStats, toBpReading, toSessions } from "@/lib/bp";
import { ageOn, bmi } from "@/lib/profile";

// Rows as the tables give them; the builder picks the fields Gemini may see (PRD §9, plan 5.1).
export type GeminiProfile = {
  full_name: string;
  nickname: string;
  sex: string | null;
  birth_date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
};
export type GeminiReading = {
  measured_at: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  period: string;
  irregular_heartbeat: boolean;
  note?: string | null;
};

const SEX = { L: "laki-laki", P: "perempuan" } as const;

const pair = (mean: { systolic: number; diastolic: number } | null) =>
  mean && { sys: mean.systolic, dia: mean.diastolic };

// PRD §9 Gemini input: no full name, nickname, exact birth date, username or note ever leaves here.
export function buildGeminiInput({
  profile,
  readings,
  timeZone,
  today,
  from,
  to,
}: {
  profile: GeminiProfile;
  readings: GeminiReading[];
  timeZone: string;
  today: string;
  from: string;
  to: string;
}) {
  const { birth_date, height_cm, weight_kg, sex } = profile;
  const profil = {
    umur: birth_date ? ageOn(birth_date, today) : null,
    jenisKelamin: sex === "L" || sex === "P" ? SEX[sex] : null,
    tinggiCm: height_cm,
    beratKg: weight_kg,
    imt:
      height_cm !== null && weight_kg !== null
        ? bmi(height_cm, weight_kg)
        : null,
  };

  const bpReadings = readings.map(toBpReading);
  const sessions = toSessions(bpReadings);
  const stats = readingStats(bpReadings);
  const home = homeBp(sessions, timeZone);

  return {
    rentang: { dari: from, sampai: to },
    profil,
    dataDiriKosong: Object.entries(profil)
      .filter(([, value]) => value === null)
      .map(([key]) => key),
    ringkasan: {
      jumlahPengukuran: readings.length,
      jumlahSesi: sessions.length,
      rerataNadi: stats?.pulse ?? null,
      rerataTekananNadi: stats?.pulsePressure ?? null,
      tensiRumah: home.enough
        ? {
            cukupData: true,
            hari: home.days,
            sesi: home.sessions,
            pagi: pair(home.morning),
            malam: pair(home.evening),
            gabungan: pair(home.combined),
            status: home.status,
          }
        : { cukupData: false, hari: home.days },
    },
    pengukuran: readings
      .toSorted((a, b) => Date.parse(a.measured_at) - Date.parse(b.measured_at))
      .map((r) => ({
        measuredAt: format(r.measured_at, "yyyy-MM-dd HH:mm", {
          in: tz(timeZone),
        }),
        sys: r.systolic,
        dia: r.diastolic,
        pulse: r.pulse,
        irregularHeartbeat: r.irregular_heartbeat,
      })),
  };
}

export type GeminiInput = ReturnType<typeof buildGeminiInput>;
