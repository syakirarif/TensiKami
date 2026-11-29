import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { PushPayload, PushResult, PushTarget } from "@/lib/push";
import { reminderPayload } from "@/lib/push";
import { dueDate } from "@/lib/reminders";

type Send = (target: PushTarget, payload: PushPayload) => Promise<PushResult>;

// PRD §9 /api/cron/reminders. Runs with the secret key (RLS off), so every query names its owner.
// shortcut: reads every enabled reminder each minute; fine for a few families, move the due
// check into SQL if the table grows past a few thousand rows.
export async function runReminderCron(
  admin: SupabaseClient<Database>,
  send: Send,
  now = new Date(),
) {
  const { data: reminders } = await admin
    .from("reminders")
    .select(
      "id, owner_id, label, time_local, days_of_week, last_sent_date, profile:profiles(id, nickname), owner:app_users!inner(timezone, is_active)",
    )
    .eq("enabled", true)
    .eq("owner.is_active", true)
    .throwOnError();

  const due = reminders.flatMap((reminder) => {
    const date = dueDate(reminder, reminder.owner.timezone, now);
    return date ? [{ reminder, date }] : [];
  });

  // D10: claim before sending. A parallel run finds last_sent_date already set and gets no row.
  const claimed = [];
  for (const { reminder, date } of due) {
    const { data } = await admin
      .from("reminders")
      .update({ last_sent_date: date })
      .eq("id", reminder.id)
      .or(`last_sent_date.is.null,last_sent_date.neq.${date}`)
      .select("id")
      .throwOnError();
    if (data.length) claimed.push(reminder);
  }
  if (!claimed.length) return { sent: 0, removed: 0 };

  const { data: subscriptions } = await admin
    .from("push_subscriptions")
    .select("id, owner_id, endpoint, p256dh, auth")
    .in("owner_id", [...new Set(claimed.map((r) => r.owner_id))])
    .throwOnError();

  const results = await Promise.all(
    claimed.flatMap((reminder) =>
      subscriptions
        .filter((sub) => sub.owner_id === reminder.owner_id)
        .map(async (sub) => ({
          sub,
          result: await send(
            sub,
            reminderPayload(reminder.label, reminder.profile),
          ),
        })),
    ),
  );

  // PRD §9 step 5: 404/410 means the device unsubscribed; drop it.
  const gone = [
    ...new Set(results.filter((r) => r.result === "gone").map((r) => r.sub.id)),
  ];
  let removed = 0;
  if (gone.length) {
    const { data } = await admin
      .from("push_subscriptions")
      .delete()
      .in("id", gone)
      .select("id")
      .throwOnError();
    removed = data.length;
  }
  return {
    sent: results.filter((r) => r.result === "sent").length,
    removed,
  };
}
