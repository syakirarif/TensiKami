import { tz } from "@date-fns/tz";
import { format } from "date-fns";

// PRD §8 Nilai turunan: computed for display, never stored.

export const todayIn = (timeZone: string, now = new Date()) =>
  format(now, "yyyy-MM-dd", { in: tz(timeZone) });

// Dates are "YYYY-MM-DD"; today is the account zone's date. Comparing "MM-DD" strings puts a
// 29 February birthday on 1 March in non-leap years.
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

export function bmi(heightCm: number, weightKg: number): number {
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

// Konsensus Bab 11.1, on the value already rounded to one decimal (plan T3.1).
export function bmiLabel(value: number) {
  if (value < 18.5) return "Di bawah ideal";
  if (value < 23) return "Ideal";
  if (value <= 25) return "Di atas ideal";
  return "Obesitas";
}

export function nicknameFromFullName(fullName: string): string {
  return (fullName.trim().split(/\s+/)[0] ?? "").slice(0, 30);
}

// Plan 5.7: input takes a comma or a dot, at most one decimal.
export function parseDecimal(value: string): number | null {
  const text = value.trim();
  if (!/^\d+([.,]\d)?$/.test(text)) return null;
  return Number(text.replace(",", "."));
}

const decimal = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
  useGrouping: false,
});
export const formatDecimal = (value: number) => decimal.format(value);

// The fields the AI analysis uses (PRD §13 US4 ajakan lengkapi data).
export function isProfileComplete(profile: {
  sex: string | null;
  birth_date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
}) {
  return (
    profile.sex !== null &&
    profile.birth_date !== null &&
    profile.height_cm !== null &&
    profile.weight_kg !== null
  );
}

// PRD §10 order: ?p= if it is one of the account's profiles, then the last_profile cookie, then the oldest.
export function pickActiveProfile<T extends { id: string }>(
  profiles: T[],
  { p, lastProfile }: { p?: string | string[]; lastProfile?: string },
): T | undefined {
  return (
    profiles.find((profile) => profile.id === p) ??
    profiles.find((profile) => profile.id === lastProfile) ??
    profiles[0]
  );
}
