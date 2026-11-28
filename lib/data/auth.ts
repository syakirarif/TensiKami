import type { SupabaseClient } from "@supabase/supabase-js";
import { toSyntheticEmail } from "@/lib/auth";
import type { Database } from "@/lib/database.types";

type Client = SupabaseClient<Database>;

export const LOGIN_ERRORS = {
  invalid: "Username atau password salah",
  disabled: "Akun dinonaktifkan. Hubungi admin.",
  throttled: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
};

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;

export type SignInResult = { ok: true } | { error: string };

// D20. `user` carries the session cookies; `admin` (secret key) is the only role that can
// touch login_attempts. The attempt is recorded before the count, so parallel requests
// cannot all see a count below the limit.
export async function signInWithThrottle(
  user: Client,
  admin: Client,
  { username, password }: { username: string; password: string },
): Promise<SignInResult> {
  // Unknown usernames never reach Auth or login_attempts. Supabase's per-IP sign-in limit sees
  // only Vercel's IP, so random usernames from outside would otherwise lock out the whole family,
  // and the table would grow without bound. Cost: unknown names answer a little faster than
  // wrong passwords; with usernames this short that leak is accepted.
  const { data: known } = await admin
    .from("app_users")
    .select("id")
    .eq("username", username)
    .maybeSingle()
    .throwOnError();
  if (!known) return { error: LOGIN_ERRORS.invalid };

  const { data: attempt } = await admin
    .from("login_attempts")
    .insert({ username })
    .select("id")
    .single()
    .throwOnError();
  // Failures of a username that never logs in are never cleared by a success, so old rows go here.
  await admin
    .from("login_attempts")
    .delete()
    .eq("username", username)
    .lt("attempted_at", new Date(Date.now() - WINDOW_MS).toISOString())
    .throwOnError();
  const { count } = await admin
    .from("login_attempts")
    .select("*", { count: "exact", head: true })
    .eq("username", username)
    .gte("attempted_at", new Date(Date.now() - WINDOW_MS).toISOString())
    .throwOnError();
  if ((count ?? 0) > MAX_FAILURES) {
    // A refused try is not recorded: otherwise one request every few minutes keeps the lock forever.
    await admin
      .from("login_attempts")
      .delete()
      .eq("id", attempt.id)
      .throwOnError();
    console.info({ event: "login_throttled" });
    return { error: LOGIN_ERRORS.throttled };
  }

  const { data, error } = await user.auth.signInWithPassword({
    email: toSyntheticEmail(username),
    password,
  });
  if (error) {
    if (error.code === "user_banned") return { error: LOGIN_ERRORS.disabled };
    if (error.code === "invalid_credentials") {
      console.info({ event: "login_failed" });
      return { error: LOGIN_ERRORS.invalid };
    }
    throw error;
  }

  const { data: appUser } = await user
    .from("app_users")
    .select("is_active")
    .eq("id", data.user.id)
    .maybeSingle()
    .throwOnError();
  if (!appUser?.is_active) {
    await user.auth.signOut();
    return { error: LOGIN_ERRORS.disabled };
  }

  await admin
    .from("login_attempts")
    .delete()
    .eq("username", username)
    .throwOnError();
  return { ok: true };
}
