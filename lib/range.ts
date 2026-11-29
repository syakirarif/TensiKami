import { TZDate, tz } from "@date-fns/tz";
import { format } from "date-fns";

export const RANGE_DAYS = [7, 30, 90] as const;

export type Range =
  | { kind: "days"; days: (typeof RANGE_DAYS)[number] }
  | { kind: "custom"; from: string; to: string }
  | { kind: "all" };

const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

// A real calendar date, so "2026-02-30" is junk rather than March 2.
function isDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

// PRD §10: the range lives in the URL. Anything malformed falls back to 30 days.
export function parseRange(params: {
  range?: string | string[];
  from?: string | string[];
  to?: string | string[];
}): Range {
  const range = one(params.range);
  if (range === "all") return { kind: "all" };
  const days = RANGE_DAYS.find((n) => String(n) === range);
  if (days) return { kind: "days", days };
  const from = one(params.from);
  const to = one(params.to);
  if (!range && isDate(from) && isDate(to) && from <= to)
    return { kind: "custom", from, to };
  return { kind: "days", days: 30 };
}

// Plain calendar math in UTC, so the server's own zone never shifts the day.
const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);

const dayStart = (date: string, timeZone: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(new TZDate(y, m - 1, d, timeZone).getTime());
};

// Inclusive local dates; "days" ends today in the account zone.
export function rangeDates(
  range: Exclude<Range, { kind: "all" }>,
  timeZone: string,
  now = new Date(),
) {
  if (range.kind === "custom") return { from: range.from, to: range.to };
  const today = format(now, "yyyy-MM-dd", { in: tz(timeZone) });
  return { from: shiftDay(today, 1 - range.days), to: today };
}

// Inclusive local dates become a UTC [gte, lt) window.
export function rangeBounds(range: Range, timeZone: string, now = new Date()) {
  if (range.kind === "all") return {};
  const { from, to } = rangeDates(range, timeZone, now);
  const end = shiftDay(to, 1);
  return {
    gte: dayStart(from, timeZone).toISOString(),
    lt: dayStart(end, timeZone).toISOString(),
  };
}
