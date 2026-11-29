import Link from "next/link";
import { RANGE_DAYS } from "@/lib/range";

export const CHOICE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-md border-[1.5px] border-border-strong px-2 hover:bg-bg";
export const CHOSEN = "border-2 border-primary font-semibold text-primary";

// PRD §7 RangeTabs: plain links, so the range lives in the URL and ?p= stays with it.
export function RangeTabs({
  path,
  profileId,
  days,
}: {
  path: "/" | "/riwayat" | "/riwayat/ekspor";
  profileId: string;
  // null: no day range chosen (custom dates or "Lihat semua" in Riwayat).
  days: number | null;
}) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {RANGE_DAYS.map((option) => {
        const chosen = option === days;
        return (
          <li key={option}>
            <Link
              href={`${path}?${new URLSearchParams({ p: profileId, range: String(option) })}`}
              aria-current={chosen ? "page" : undefined}
              className={`${CHOICE} ${chosen ? CHOSEN : ""}`}
            >
              {option} hari
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
