import type { SupabaseClient } from "@supabase/supabase-js";
import { toSyntheticEmail } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { COMMON_PASSWORD_ERROR, isCommonPassword } from "@/lib/password";

type Client = SupabaseClient<Database>;

export const LOGIN_ERRORS = {
  invalid: "Username atau password salah",
  disabled: "Akun dinonaktifkan. Hubungi admin.",
  throttled: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
};

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;

// D20. Records the try before counting, so parallel requests cannot all see a count below the
// limit. Returns false when the key is over the limit.
async function recordAttempt(admin: Client, key: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const { data: attempt } = await admin
    .from("login_attempts")
    .insert({ username: key })
    .select("id")
    .single()
    .throwOnError();
  // Failures of a key that never succeeds are never cleared by a success, so old rows go here.
  await admin
    .from("login_attempts")
    .delete()
    .eq("username", key)
    .lt("attempted_at", since)
    .throwOnError();
  const { count } = await admin
    .from("login_attempts")
    .select("*", { count: "exact", head: true })
    .eq("username", key)
    .gte("attempted_at", since)
    .throwOnError();
  if ((count ?? 0) <= MAX_FAILURES) return true;
  // A refused try is not recorded: otherwise one request every few minutes keeps the lock forever.
  await admin
    .from("login_attempts")
    .delete()
    .eq("id", attempt.id)
    .throwOnError();
  return false;
}

async function clearAttempts(admin: Client, key: string) {
  await admin
    .from("login_attempts")
    .delete()
    .eq("username", key)
    .throwOnError();
}

export type SignInResult = { ok: true } | { error: string };

// D20. `user` carries the session cookies; `admin` (secret key) is the only role that can
// touch login_attempts.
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

  if (!(await recordAttempt(admin, username))) {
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

  await clearAttempts(admin, username);
  return { ok: true };
}

export const PASSWORD_ERRORS = {
  wrongCurrent: "Password lama salah.",
  common: COMMON_PASSWORD_ERROR,
  throttled: "Terlalu banyak percobaan. Coba lagi dalam 15 menit.",
};

// PRD §9 changePassword, input already parsed by changePasswordSchema. `user` holds the session,
// `verifier` is a separate client without a stored session (it only checks the old password),
// `admin` (secret key) is the only role that can clear must_change_password (D7).
export async function changePassword(
  user: Client,
  verifier: Client,
  admin: Client,
  { current, next }: { current: string; next: string },
): Promise<SignInResult> {
  const { data: auth } = await user.auth.getClaims();
  if (!auth?.claims.email) throw new Error("no session");

  if (isCommonPassword(next)) return { error: PASSWORD_ERRORS.common };

  // A stolen session must not guess the old password freely. Its own key (":" is not allowed in a
  // username), so these tries never lock the login.
  const key = `password:${auth.claims.sub}`;
  if (!(await recordAttempt(admin, key)))
    return { error: PASSWORD_ERRORS.throttled };

  const { error: wrong } = await verifier.auth.signInWithPassword({
    email: auth.claims.email,
    password: current,
  });
  if (wrong) {
    if (wrong.code === "invalid_credentials")
      return { error: PASSWORD_ERRORS.wrongCurrent };
    throw wrong;
  }
  // scope local ends only the check's own session; the default (global) would sign the user out.
  await verifier.auth.signOut({ scope: "local" });
  await clearAttempts(admin, key);

  // changePasswordSchema already refuses next === current, so Supabase's same_password cannot occur.
  const { error } = await user.auth.updateUser({ password: next });
  if (error) throw error;

  await admin
    .from("app_users")
    .update({ must_change_password: false })
    .eq("id", auth.claims.sub)
    .throwOnError();
  return { ok: true };
}
