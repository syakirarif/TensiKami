"use server";

import { type SignInResult, signInWithThrottle } from "@/lib/data/auth";
import { loginSchema, type LoginInput } from "@/lib/schemas";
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
