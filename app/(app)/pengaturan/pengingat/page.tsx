import type { Metadata } from "next";
import { InstallGuide } from "@/components/reminders/install-guide";
import { PushPermissionBanner } from "@/components/reminders/push-permission-banner";
import { ReminderList } from "@/components/reminders/reminder-list";
import { listProfiles } from "@/lib/data/profiles";
import { listReminders } from "@/lib/data/reminders";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengingat · TensiKami" };

export default async function PengingatPage() {
  const client = await createClient();
  const [reminders, profiles] = await Promise.all([
    listReminders(client),
    listProfiles(client),
  ]);
  return (
    <>
      <h1 className="text-h1 font-bold">Pengingat</h1>
      {/* iPhone needs the Home Screen install before push works, so the guide sits by the status. */}
      <PushPermissionBanner />
      <InstallGuide />
      <ReminderList
        reminders={reminders}
        profiles={profiles.map(({ id, nickname }) => ({ id, nickname }))}
      />
    </>
  );
}
