"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  changePassword as changePasswordData,
  type SignInResult,
  signInWithThrottle,
} from "@/lib/data/auth";
import type { Database } from "@/lib/database.types";
import { requireEnv } from "@/lib/env";
import {
  changePasswordSchema,
  type ChangePasswordInput,
  loginSchema,
  type LoginInput,
} from "@/lib/schemas";
import { unexpected } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Returns instead of calling redirect(): a redirect makes Next fetch the target page from
// itself over localhost, which stalls for 10 s on Laptop B. The form navigates on ok.
export async function signIn(input: LoginInput): Promise<SignInResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    return await signInWithThrottle(
      await createClient(),
      createAdminClient(),
      parsed.data,
    );
  } catch (error) {
    return unexpected("signIn", error, "Gagal masuk. Coba lagi.");
  }
}

// Plan T8.2. Same return-not-redirect rule as signIn: the form goes to Beranda on ok.
export async function changePassword(
  input: ChangePasswordInput,
): Promise<SignInResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    // Checks the old password without touching the session cookies.
    const verifier = createSupabaseClient<Database>(
      requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
      requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    return await changePasswordData(
      await createClient(),
      verifier,
      createAdminClient(),
      parsed.data,
    );
  } catch (error) {
    return unexpected(
      "changePassword",
      error,
      "Gagal mengganti password. Coba lagi.",
    );
  }
}
