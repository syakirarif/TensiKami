"use server";

import { revalidatePath } from "next/cache";
import * as profiles from "@/lib/data/profiles";
import type { ProfileInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

// Logs only the error message: never the input, which holds names and the birth date (plan 5.8).
function unexpected(where: string, error: unknown, message: string) {
  console.error({
    event: "unexpected_error",
    where,
    message: error instanceof Error ? error.message : String(error),
  });
  return { error: message };
}

// The layout holds the ProfileSwitcher, so every page under it shows the new names.
const revalidateProfiles = () => revalidatePath("/", "layout");

export async function createProfile(
  input: ProfileInput,
): Promise<profiles.ProfileMutationResult> {
  try {
    const result = await profiles.createProfile(await createClient(), input);
    if ("ok" in result) revalidateProfiles();
    return result;
  } catch (error) {
    return unexpected("createProfile", error, "Gagal menyimpan. Coba lagi.");
  }
}

export async function updateProfile(
  id: string,
  input: ProfileInput,
): Promise<profiles.ProfileMutationResult> {
  try {
    const result = await profiles.updateProfile(
      await createClient(),
      id,
      input,
    );
    if ("ok" in result) revalidateProfiles();
    return result;
  } catch (error) {
    return unexpected("updateProfile", error, "Gagal menyimpan. Coba lagi.");
  }
}

export async function deleteProfile(
  id: string,
  typedNickname: string,
): Promise<profiles.ProfileMutationResult> {
  try {
    const result = await profiles.deleteProfile(
      await createClient(),
      id,
      typedNickname,
    );
    if ("ok" in result) revalidateProfiles();
    return result;
  } catch (error) {
    return unexpected("deleteProfile", error, "Gagal menghapus. Coba lagi.");
  }
}
