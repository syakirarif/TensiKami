import { tz } from "@date-fns/tz";
import { isValid, parse } from "date-fns";
import { z } from "zod";
import { normalizeUsername, USERNAME_PATTERN } from "@/lib/auth";
import { PERIODS } from "@/lib/bp";
import { parseDecimal } from "@/lib/profile";

// Any failed username check shows the same message as wrong credentials, so the form never
// reveals which part was wrong (PRD §13 US1).
export const loginSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .pipe(
      z
        .string()
        .min(1, "Isi username.")
        .regex(USERNAME_PATTERN, "Username atau password salah"),
    ),
  password: z.string().min(1, "Isi password."),
});

export type LoginInput = z.input<typeof loginSchema>;

// PRD §13 US10, US11. Supabase Auth (bcrypt) refuses more than 72 characters. The common-password
// check (D21) reads a file, so it runs only in the Server Actions (lib/password.ts).
const newPassword = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Isi password lama."),
    next: newPassword,
    confirm: z.string(),
  })
  .refine((values) => values.next === values.confirm, {
    path: ["confirm"],
    message: "Konfirmasi password tidak sama.",
  })
  .refine((values) => values.next !== values.current, {
    path: ["next"],
    message: "Password baru harus berbeda dari password lama.",
  });

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const adminCreateUserSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .pipe(
      z
        .string()
        .regex(
          USERNAME_PATTERN,
          "Username 3 sampai 20 karakter: huruf kecil, angka, atau _.",
        ),
    ),
  displayName: z
    .string()
    .trim()
    .min(1, "Isi nama tampilan.")
    .max(30, "Nama tampilan maksimal 30 karakter."),
  tempPassword: newPassword,
});

export type AdminCreateUserInput = z.input<typeof adminCreateUserSchema>;

export const adminResetPasswordSchema = z.object({
  userId: z.uuid(),
  tempPassword: newPassword,
});

export type AdminResetPasswordInput = z.input<typeof adminResetPasswordSchema>;

// The number fields are type="text" (plan T2.5), so the digit check lives here, not in the browser.
function wholeNumber(label: string, min: number, max: number) {
  const range = `${label} harus angka ${min} sampai ${max}.`;
  return (
    z
      .string({ error: `Isi ${label}.` })
      .trim()
      .min(1, `Isi ${label}.`)
      // \d* leaves "" to min(1), so an empty field gets one message and the SYS > DIA refine still runs.
      .regex(/^\d*$/, range)
      .transform(Number)
      .pipe(z.number().min(min, range).max(max, range))
  );
}

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const MAX_AHEAD_MS = 5 * 60_000;

// A factory because measuredAt is wall time in the account zone (app_users.timezone): the form
// and the Server Action both build it with that zone. Output measuredAt is an ISO UTC string.
export function makeReadingSchema(timeZone: string) {
  return z
    .object({
      profileId: z.uuid("Pilih profil."),
      measuredAt: z
        .string({ error: "Isi waktu ukur." })
        .transform((value, ctx) => {
          const date = parse(value, "yyyy-MM-dd'T'HH:mm", new Date(), {
            in: tz(timeZone),
          });
          // date-fns alone also accepts "26-11-27" and single-digit months, so the regex must pass too.
          if (!LOCAL_DATETIME.test(value) || !isValid(date)) {
            ctx.issues.push({
              code: "custom",
              message: "Isi waktu ukur.",
              input: value,
            });
            return z.NEVER;
          }
          if (date.getTime() > Date.now() + MAX_AHEAD_MS) {
            ctx.issues.push({
              code: "custom",
              message: "Waktu ukur tidak boleh lebih dari 5 menit ke depan.",
              input: value,
            });
            return z.NEVER;
          }
          // TZDate.toISOString keeps the zone offset; the database and the duplicate check want UTC.
          return new Date(date.getTime()).toISOString();
        }),
      systolic: wholeNumber("SYS", 50, 299),
      diastolic: wholeNumber("DIA", 30, 200),
      pulse: wholeNumber("PULSE", 30, 200),
      period: z.enum(PERIODS, { error: "Pilih periode." }),
      arm: z
        .enum(["kiri", "kanan"], { error: "Pilih lengan Kiri atau Kanan." })
        .nullable(),
      // D32: null = box "Saya minum obat tensi" unticked. The form keeps "" while the box is ticked
      // and no choice is made yet, and "" fails here like any other value.
      medicationTiming: z
        .enum(["sebelum", "sesudah"], {
          error: "Pilih sebelum atau sesudah minum obat.",
        })
        .nullable(),
      cuffOk: z.boolean({ error: "Isian manset tidak valid." }).nullable(),
      irregularHeartbeat: z
        .boolean({ error: "Isian detak tidak teratur tidak valid." })
        .default(false),
      note: z
        .string({ error: "Catatan tidak valid." })
        .trim()
        .max(500, "Catatan maksimal 500 karakter.")
        .nullish()
        .transform((note) => note || null),
    })
    .refine((reading) => reading.systolic > reading.diastolic, {
      message: "DIA harus lebih kecil dari SYS.",
      path: ["diastolic"],
      // By default an object refine waits for every field; the form should flag the pair as soon as both are valid.
      // A root issue (input not an object) has an empty path and must stop the refine too.
      when: ({ issues }) =>
        issues.every(
          (issue) =>
            !!issue.path?.length &&
            !["systolic", "diastolic"].includes(String(issue.path[0])),
        ),
    });
}

export type ReadingInput = z.input<ReturnType<typeof makeReadingSchema>>;
export type ReadingValues = z.output<ReturnType<typeof makeReadingSchema>>;

// Empty means "not filled in" and is stored as null (PRD §8: every field but the names is optional).
function decimalField(label: string, unit: string, min: number, max: number) {
  const range = `${label} harus ${min} sampai ${max} ${unit}.`;
  return z
    .string({ error: `${label} tidak valid.` })
    .transform((value, ctx) => {
      if (!value.trim()) return null;
      const number = parseDecimal(value);
      if (number === null) {
        ctx.issues.push({
          code: "custom",
          message: `${label} harus angka, paling banyak 1 angka di belakang koma.`,
          input: value,
        });
        return z.NEVER;
      }
      return number;
    })
    .pipe(z.number().min(min, range).max(max, range).nullable());
}

// today is the account zone's "YYYY-MM-DD" (lib/profile todayIn), so the form and the action agree.
export function makeProfileSchema(today: string) {
  return z.object({
    fullName: z
      .string({ error: "Isi nama lengkap." })
      .trim()
      .min(1, "Isi nama lengkap.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    nickname: z
      .string({ error: "Isi nama panggilan." })
      .trim()
      .min(1, "Isi nama panggilan.")
      .max(30, "Nama panggilan maksimal 30 karakter."),
    sex: z
      .enum(["L", "P"], { error: "Pilih Laki-laki atau Perempuan." })
      .nullable(),
    birthDate: z
      .string({ error: "Tanggal lahir tidak valid." })
      .transform((value, ctx) => {
        if (!value) return null;
        const issue = (message: string) => {
          ctx.issues.push({ code: "custom", message, input: value });
          return z.NEVER;
        };
        // A real calendar date, so "2026-02-30" is not silently March 2.
        const real =
          /^\d{4}-\d{2}-\d{2}$/.test(value) &&
          new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
        if (!real) return issue("Tanggal lahir tidak valid.");
        if (value < "1900-01-01")
          return issue("Tanggal lahir paling awal 1 Januari 1900.");
        if (value > today)
          return issue("Tanggal lahir tidak boleh di masa depan.");
        return value;
      }),
    heightCm: decimalField("Tinggi badan", "cm", 50, 250),
    weightKg: decimalField("Berat badan", "kg", 2, 300),
  });
}

// PRD §8 Reminder. Days come from checkboxes as numbers; sorted and deduplicated for display.
export const reminderSchema = z.object({
  label: z
    .string({ error: "Isi label." })
    .trim()
    .min(1, "Isi label.")
    .max(40, "Label maksimal 40 karakter."),
  timeLocal: z
    .string({ error: "Isi jam." })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Isi jam, contoh 06.00."),
  daysOfWeek: z
    .array(z.int({ error: "Hari tidak valid." }).min(0).max(6), {
      error: "Hari tidak valid.",
    })
    .min(1, "Pilih minimal satu hari.")
    .transform((days) => [...new Set(days)].sort()),
  // "" is the "Semua profil" option of the select.
  profileId: z
    .union([z.uuid(), z.literal("")], { error: "Profil tidak ditemukan." })
    .nullish()
    .transform((id) => id || null),
});

export type ReminderInput = z.input<typeof reminderSchema>;

// PRD §9 /api/push/subscribe: the browser's PushSubscriptionJSON. Push services are https only;
// the lengths bound what one request can store.
// The cron POSTs to this URL from the server, so only the browsers' push services are allowed
// (FCM for Chrome and Samsung, Mozilla, Apple, Windows), not any https host (SSRF).
const PUSH_HOST =
  /(^|\.)(fcm\.googleapis\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const pushEndpoint = z
  .url({
    protocol: /^https$/,
    hostname: PUSH_HOST,
    error: "Subscription tidak valid.",
  })
  .max(2048, "Subscription tidak valid.");

export const pushSubscriptionSchema = z.object({
  endpoint: pushEndpoint,
  keys: z.object(
    {
      p256dh: z.string().min(1).max(256),
      auth: z.string().min(1).max(64),
    },
    { error: "Subscription tidak valid." },
  ),
});

export const pushUnsubscribeSchema = z.object({ endpoint: pushEndpoint });

export type ProfileInput = z.input<ReturnType<typeof makeProfileSchema>>;
export type ProfileValues = z.output<ReturnType<typeof makeProfileSchema>>;

// PRD §8 AiInsightContent, also Gemini's response schema (D15). Gemini ignores the length
// limits, so safeParse enforces them before anything is saved or shown.
const insightText = (max: number) => z.string().min(1).max(max);
export const AiInsightContentSchema = z.object({
  ringkasan: insightText(600).describe("2 sampai 3 kalimat."),
  pola: z.array(insightText(300)).max(6),
  saran: z.array(insightText(300)).max(6),
  kapanKeDokter: insightText(600),
  keterbatasanData: insightText(400).nullable(),
});
export type AiInsightContent = z.infer<typeof AiInsightContentSchema>;

// PRD §9 POST /api/ai/insight. from and to are inclusive local dates, as in rangeDates.
const isoDate = z.iso.date();
export const aiInsightRequestSchema = z
  .object({ profileId: z.uuid(), from: isoDate, to: isoDate })
  .refine((body) => body.from <= body.to);
