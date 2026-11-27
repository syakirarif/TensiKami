"use server";

import { revalidatePath } from "next/cache";
import * as readings from "@/lib/data/readings";
import type { ReadingInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

// Logs only the error message: never the input, which holds BP values and notes (plan 5.8).
function unexpected(where: string, error: unknown, message: string) {
  console.error({
    event: "unexpected_error",
    where,
    message: error instanceof Error ? error.message : String(error),
  });
  return { error: message };
}

function revalidateReadings() {
  revalidatePath("/");
  revalidatePath("/riwayat");
}

// No redirect() here (see lib/actions/auth.ts); the form navigates on ok.
export async function createReading(
  input: ReadingInput,
  options?: readings.CreateReadingOptions,
): Promise<readings.CreateReadingResult> {
  try {
    const result = await readings.createReading(
      await createClient(),
      input,
      options,
    );
    if ("ok" in result) revalidateReadings();
    return result;
  } catch (error) {
    return unexpected("createReading", error, "Gagal menyimpan. Coba lagi.");
  }
}

export async function updateReading(
  id: string,
  input: ReadingInput,
): Promise<readings.ReadingMutationResult> {
  try {
    const result = await readings.updateReading(
      await createClient(),
      id,
      input,
    );
    if ("ok" in result) revalidateReadings();
    return result;
  } catch (error) {
    return unexpected("updateReading", error, "Gagal menyimpan. Coba lagi.");
  }
}

export async function deleteReading(
  id: string,
): Promise<readings.ReadingMutationResult> {
  try {
    const result = await readings.deleteReading(await createClient(), id);
    if ("ok" in result) revalidateReadings();
    return result;
  } catch (error) {
    return unexpected("deleteReading", error, "Gagal menghapus. Coba lagi.");
  }
}
