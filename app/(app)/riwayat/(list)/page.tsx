import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import {
  type ReadingGroup,
  ReadingList,
} from "@/components/readings/reading-list";
import { getAccountTimezone } from "@/lib/data/account";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import { LIST_LIMIT, listReadings } from "@/lib/data/readings";
import { parseRange, RANGE_DAYS, rangeBounds } from "@/lib/range";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Riwayat · TensiKami" };

const CHOICE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-md border-[1.5px] border-border-strong px-2 hover:bg-bg";
const CHOSEN = "border-2 border-primary font-semibold text-primary";

export default async function RiwayatPage({
  searchParams,
}: PageProps<"/riwayat">) {
  const params = await searchParams;
  const client = await createClient();
  const profile = await resolveActiveProfile(client, {
    p: params.p,
    lastProfile: (await cookies()).get("last_profile")?.value,
  });
  const timeZone = await getAccountTimezone(client);
  const range = parseRange(params);
  const readings = await listReadings(
    client,
    profile.id,
    rangeBounds(range, timeZone),
  );

  // Grouped by local date in the account zone; the query already sorts newest first.
  const groups: ReadingGroup[] = [];
  for (const reading of readings) {
    const local = new TZDate(reading.measured_at, timeZone);
    const date = format(local, "yyyy-MM-dd");
    let group = groups.at(-1);
    if (group?.date !== date) {
      group = {
        date,
        label: format(local, "EEEE, d MMMM yyyy", { locale: localeId }),
        readings: [],
      };
      groups.push(group);
    }
    group.readings.push({
      id: reading.id,
      measuredAt: reading.measured_at,
      time: format(local, "HH.mm"),
      systolic: reading.systolic,
      diastolic: reading.diastolic,
      pulse: reading.pulse,
      irregular: reading.irregular_heartbeat,
    });
  }

  const href = (extra: Record<string, string>) =>
    `/riwayat?${new URLSearchParams({ p: profile.id, ...extra })}`;

  return (
    <>
      <h1 className="text-h1 font-bold">Riwayat</h1>
      <p className="text-text-muted">Untuk {profile.nickname}.</p>
      <section aria-labelledby="rentang" className="card flex flex-col gap-4">
        <h2 id="rentang" className="text-title font-bold">
          Rentang
        </h2>
        <ul className="grid grid-cols-3 gap-2">
          {RANGE_DAYS.map((days) => {
            const chosen = range.kind === "days" && range.days === days;
            return (
              <li key={days}>
                <Link
                  href={href({ range: String(days) })}
                  aria-current={chosen ? "page" : undefined}
                  className={`${CHOICE} ${chosen ? CHOSEN : ""}`}
                >
                  {days} hari
                </Link>
              </li>
            );
          })}
        </ul>
        {/* A GET form, so the custom range lands in the URL without client code. */}
        <form action="/riwayat" className="flex flex-col gap-3">
          <input type="hidden" name="p" value={profile.id} />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="from">Dari tanggal</label>
              <input
                id="from"
                name="from"
                type="date"
                required
                className="input"
                defaultValue={range.kind === "custom" ? range.from : undefined}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="to">Sampai tanggal</label>
              <input
                id="to"
                name="to"
                type="date"
                required
                className="input"
                defaultValue={range.kind === "custom" ? range.to : undefined}
              />
            </div>
          </div>
          <button
            className={`btn btn-secondary ${range.kind === "custom" ? CHOSEN : ""}`}
          >
            Tampilkan rentang ini
          </button>
        </form>
        {readings.length >= LIST_LIMIT ? (
          <p>
            Menampilkan {LIST_LIMIT} pengukuran terbaru. Persempit rentang untuk
            melihat yang lebih lama.
          </p>
        ) : (
          range.kind === "all" && <p>Menampilkan semua pengukuran.</p>
        )}
      </section>
      {groups.length ? (
        <ReadingList groups={groups} profileId={profile.id} />
      ) : (
        <section className="card flex flex-col gap-4">
          <p>Tidak ada pengukuran di rentang ini.</p>
          <Link href={href({ range: "all" })} className="btn btn-primary">
            Lihat semua
          </Link>
        </section>
      )}
    </>
  );
}
