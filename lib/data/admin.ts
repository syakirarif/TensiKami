import type { SupabaseClient } from "@supabase/supabase-js";
import { toSyntheticEmail } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { COMMON_PASSWORD_ERROR, isCommonPassword } from "@/lib/password";

type Client = SupabaseClient<Database>;
export type AdminResult = { ok: true } | { error: string };

export const ADMIN_ERRORS = {
  taken: "Username sudah dipakai.",
  common: COMMON_PASSWORD_ERROR,
  self: "Kamu tidak bisa menonaktifkan akunmu sendiri.",
  missing: "Akun tidak ditemukan. Muat ulang halaman.",
};

// Supabase Auth has no permanent ban: 100 years is what the plan uses (T8.6).
const BAN_FOREVER = "876000h";

// is_admin() (migration 0001) reads the role with the caller's own session, so a forged
// argument cannot make anyone admin. An inactive admin is not an admin.
export async function isAdmin(user: Client): Promise<boolean> {
  const { data } = await user.rpc("is_admin").throwOnError();
  return data === true;
}

// The app_users select policy lets an admin read every account; profiles and readings stay
// owner-only, so this is all the admin page can show (PRD §13 US11).
export async function listUsers(user: Client) {
  const { data } = await user
    .from("app_users")
    .select("id, username, display_name, role, is_active, must_change_password")
    .order("username")
    .throwOnError();
  return data;
}

export type AdminUser = Awaited<ReturnType<typeof listUsers>>[number];

// The callers below take the secret-key client and must run only after isAdmin passed
// (lib/auth-guards.ts requireAdmin). Input is already parsed by the admin schemas.

export async function createUser(
  admin: Client,
  {
    username,
    displayName,
    tempPassword,
  }: { username: string; displayName: string; tempPassword: string },
): Promise<AdminResult> {
  if (isCommonPassword(tempPassword)) return { error: ADMIN_ERRORS.common };

  const { data, error } = await admin.auth.admin.createUser({
    email: toSyntheticEmail(username),
    password: tempPassword,
    email_confirm: true,
  });
  if (error) {
    if (error.code === "email_exists") return { error: ADMIN_ERRORS.taken };
    throw error;
  }

  // The app_users insert trigger creates the default profile (PRD §8 Trigger).
  const { error: insertError } = await admin.from("app_users").insert({
    id: data.user.id,
    username,
    display_name: displayName,
    role: "user",
    must_change_password: true,
  });
  if (insertError) {
    // No Auth user without an app_users row: it could sign in but never open a page.
    await admin.auth.admin.deleteUser(data.user.id);
    if (insertError.code === "23505") return { error: ADMIN_ERRORS.taken };
    throw insertError;
  }
  return { ok: true };
}

export async function resetPassword(
  admin: Client,
  { userId, tempPassword }: { userId: string; tempPassword: string },
): Promise<AdminResult> {
  if (isCommonPassword(tempPassword)) return { error: ADMIN_ERRORS.common };

  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: tempPassword,
  });
  if (error) {
    if (error.code === "user_not_found") return { error: ADMIN_ERRORS.missing };
    throw error;
  }
  await admin
    .from("app_users")
    .update({ must_change_password: true })
    .eq("id", userId)
    .throwOnError();
  return { ok: true };
}

// The Auth ban refuses the next login and the next token refresh (PRD §13 US11); is_active is
// what the login check, is_admin() and the admin page read.
export async function setActive(
  admin: Client,
  actorId: string,
  { userId, active }: { userId: string; active: boolean },
): Promise<AdminResult> {
  if (userId === actorId && !active) return { error: ADMIN_ERRORS.self };

  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: active ? "none" : BAN_FOREVER,
  });
  if (error) {
    if (error.code === "user_not_found") return { error: ADMIN_ERRORS.missing };
    throw error;
  }
  await admin
    .from("app_users")
    .update({ is_active: active })
    .eq("id", userId)
    .throwOnError();
  return { ok: true };
}
