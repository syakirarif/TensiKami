"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guards";
import * as admin from "@/lib/data/admin";
import { unexpected } from "@/lib/log";
import {
  type AdminCreateUserInput,
  adminCreateUserSchema,
  type AdminResetPasswordInput,
  adminResetPasswordSchema,
} from "@/lib/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

// Plan T8.4: every action checks the role first, outside the try, so notFound() is not
// swallowed as an unexpected error. Server Actions are public endpoints: input is untrusted.

export async function adminCreateUser(
  input: AdminCreateUserInput,
): Promise<admin.AdminResult> {
  await requireAdmin();
  const parsed = adminCreateUserSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const result = await admin.createUser(createAdminClient(), parsed.data);
    revalidatePath("/admin");
    return result;
  } catch (error) {
    return unexpected(
      "adminCreateUser",
      error,
      "Gagal membuat akun. Coba lagi.",
    );
  }
}

export async function adminResetPassword(
  input: AdminResetPasswordInput,
): Promise<admin.AdminResult> {
  await requireAdmin();
  const parsed = adminResetPasswordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const result = await admin.resetPassword(createAdminClient(), parsed.data);
    revalidatePath("/admin");
    return result;
  } catch (error) {
    return unexpected(
      "adminResetPassword",
      error,
      "Gagal mereset password. Coba lagi.",
    );
  }
}

const setActiveSchema = z.object({ userId: z.uuid(), active: z.boolean() });

export async function adminSetActive(
  userId: string,
  active: boolean,
): Promise<admin.AdminResult> {
  const { actorId } = await requireAdmin();
  const parsed = setActiveSchema.safeParse({ userId, active });
  if (!parsed.success) return { error: "Permintaan tidak valid." };
  try {
    const result = await admin.setActive(
      createAdminClient(),
      actorId,
      parsed.data,
    );
    revalidatePath("/admin");
    return result;
  } catch (error) {
    return unexpected("adminSetActive", error, "Gagal menyimpan. Coba lagi.");
  }
}
