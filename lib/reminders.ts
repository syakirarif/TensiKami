import { TZDate, tz } from "@date-fns/tz";
import { format } from "date-fns";

export const DUE_WINDOW_MS = 10 * 60_000;

export type ReminderSchedule = {
  time_local: string; // "HH:mm" in the account zone
  days_of_week: number[]; // 0 = Minggu
  last_sent_date: string | null; // local "YYYY-MM-DD"
};

// PRD §9 cron step 2: the local date of the occurrence due in (now - 10 min, now], or null.
// Yesterday is checked too, so 23:55 still fires at 00:03. The cron claims this date (D10).
export function dueDate(
  reminder: ReminderSchedule,
  timeZone: string,
  now = new Date(),
): string | null {
  const [hours, minutes] = reminder.time_local.split(":").map(Number);
  const today = format(now, "yyyy-MM-dd", { in: tz(timeZone) });
  const yesterday = format(now.getTime() - 86_400_000, "yyyy-MM-dd", {
    in: tz(timeZone),
  });
  for (const date of [today, yesterday]) {
    const [y, m, d] = date.split("-").map(Number);
    const at = new TZDate(y, m - 1, d, hours, minutes, timeZone).getTime();
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (
      at <= now.getTime() &&
      at > now.getTime() - DUE_WINDOW_MS &&
      reminder.days_of_week.includes(day) &&
      reminder.last_sent_date !== date
    )
      return date;
  }
  return null;
}
