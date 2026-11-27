import { tz } from "@date-fns/tz";
import { isValid, parse } from "date-fns";
import { z } from "zod";
import { normalizeUsername, USERNAME_PATTERN } from "@/lib/auth";
import { PERIODS } from "@/lib/bp";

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
      medicationTaken: z.boolean({ error: "Pilih Ya atau Tidak." }).nullable(),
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
