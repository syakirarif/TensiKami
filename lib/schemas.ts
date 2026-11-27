import { z } from "zod";
import { normalizeUsername, USERNAME_PATTERN } from "@/lib/auth";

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
