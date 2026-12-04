"use server";

import { revalidatePath } from "next/cache";
import * as reminders from "@/lib/data/reminders";
import type { ReminderInput } from "@/lib/schemas";
import { unexpected } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

async function run(
  where: string,
  message: string,
  mutate: (
    client: Awaited<ReturnType<typeof createClient>>,
  ) => Promise<reminders.ReminderMutationResult>,
): Promise<reminders.ReminderMutationResult> {
  try {
    const result = await mutate(await createClient());
    if ("ok" in result) revalidatePath("/pengaturan/pengingat");
    return result;
  } catch (error) {
    return unexpected(where, error, message);
  }
}

export async function createReminders(inputs: ReminderInput[]) {
  return run("createReminders", "Gagal menyimpan. Coba lagi.", (client) =>
    reminders.createReminders(client, inputs),
  );
}

export async function updateReminder(id: string, input: ReminderInput) {
  return run("updateReminder", "Gagal menyimpan. Coba lagi.", (client) =>
    reminders.updateReminder(client, id, input),
  );
}

export async function setReminderEnabled(id: string, enabled: boolean) {
  return run("setReminderEnabled", "Gagal menyimpan. Coba lagi.", (client) =>
    reminders.setReminderEnabled(client, id, enabled),
  );
}

export async function deleteReminder(id: string) {
  return run("deleteReminder", "Gagal menghapus. Coba lagi.", (client) =>
    reminders.deleteReminder(client, id),
  );
}
