"use server";

import { revalidatePath } from "next/cache";
import * as account from "@/lib/data/account";
import { unexpected } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

// Plan T7.6 and T7.5: Pengaturan's switch and the card's "Setuju dan buat analisis".
export async function setAiConsent(
  on: boolean,
): Promise<{ ok: true } | { error: string }> {
  // A Server Action is a public endpoint: the argument is untrusted.
  if (typeof on !== "boolean") return { error: "Permintaan tidak valid." };
  try {
    await account.setAiConsent(await createClient(), on);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return unexpected("setAiConsent", error, "Gagal menyimpan. Coba lagi.");
  }
}
