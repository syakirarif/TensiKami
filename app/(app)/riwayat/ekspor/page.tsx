import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { CustomRangeForm } from "@/components/dashboard/custom-range-form";
import { CHOICE, CHOSEN, RangeTabs } from "@/components/dashboard/range-tabs";
import { ExportForm } from "@/components/export/export-form";
import { getAccountTimezone } from "@/lib/data/account";
import { listProfiles } from "@/lib/data/profiles";
import { LIST_LIMIT, listReadings } from "@/lib/data/readings";
import { pickActiveProfile } from "@/lib/profile";
import { parseRange, rangeBounds, rangeDates } from "@/lib/range";
import { buildReport, rangeLabel } from "@/lib/report";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ekspor PDF · TensiKami" };

export default async function EksporPage({
  searchParams,
}: PageProps<"/riwayat/ekspor">) {
  const params = await searchParams;
  const client = await createClient();
  const [profiles, timeZone, cookieStore] = await Promise.all([
    listProfiles(client),
    getAccountTimezone(client),
    cookies(),
  ]);
  const profile = pickActiveProfile(profiles, {
    p: params.p,
    lastProfile: cookieStore.get("last_profile")?.value,
  });
  // Every account keeps at least one profile (PRD §9), so none is broken data, not an empty state.
  if (!profile) throw new Error("account has no profile");

  // The PDF names its dates, so "all" (a Riwayat-only choice) falls back to 30 days.
  const parsed = parseRange(params);
  const range =
    parsed.kind === "all" ? ({ kind: "days", days: 30 } as const) : parsed;
  const { from, to } = rangeDates(range, timeZone);
  const rows = await listReadings(
    client,
    profile.id,
    rangeBounds(range, timeZone),
  );

  // Past LIST_LIMIT the query drops rows silently, and a PDF missing readings misleads the doctor.
  const tooMany = rows.length >= LIST_LIMIT;
  const disabledReason = !rows.length
    ? "Tidak ada data di rentang ini."
    : tooMany
      ? `Rentang ini berisi ${LIST_LIMIT} pengukuran atau lebih. Persempit rentang untuk membuat PDF.`
      : null;
  const report = disabledReason
    ? null
    : buildReport({ profile, readings: rows, from, to, timeZone });

  const rangeParams: Record<string, string> =
    range.kind === "days" ? { range: String(range.days) } : { from, to };

  return (
    <>
      <h1 className="text-h1 font-bold">Ekspor PDF</h1>
      <p className="text-text-muted">
        Pilih profil dan rentang, lalu unduh PDF untuk dibawa ke dokter.
      </p>

      <section aria-labelledby="profil" className="card flex flex-col gap-4">
        <h2 id="profil" className="text-title font-bold">
          Profil
        </h2>
        <ul className="grid grid-cols-2 gap-2">
          {profiles.map((option) => {
            const chosen = option.id === profile.id;
            return (
              <li key={option.id} className="min-w-0">
                <Link
                  href={`/riwayat/ekspor?${new URLSearchParams({ p: option.id, ...rangeParams })}`}
                  aria-current={chosen ? "page" : undefined}
                  className={`${CHOICE} ${chosen ? CHOSEN : ""}`}
                >
                  <span className="truncate">{option.nickname}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="rentang" className="card flex flex-col gap-4">
        <h2 id="rentang" className="text-title font-bold">
          Rentang
        </h2>
        <RangeTabs
          path="/riwayat/ekspor"
          profileId={profile.id}
          days={range.kind === "days" ? range.days : null}
        />
        <CustomRangeForm
          path="/riwayat/ekspor"
          profileId={profile.id}
          custom={range.kind === "custom" ? { from, to } : null}
        />
      </section>

      <section aria-labelledby="isi-pdf" className="card flex flex-col gap-4">
        <h2 id="isi-pdf" className="text-title font-bold">
          Isi PDF
        </h2>
        <dl className="flex flex-col gap-2">
          <div className="flex flex-col">
            <dt className="text-text-muted">Atas nama</dt>
            <dd className="font-semibold">{profile.full_name}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-text-muted">Rentang</dt>
            <dd className="font-semibold">{rangeLabel(from, to)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-text-muted">Jumlah pengukuran</dt>
            <dd className="text-bp-pulse font-bold tabular-nums">
              {tooMany ? `${LIST_LIMIT} atau lebih` : rows.length}
            </dd>
          </div>
        </dl>
        <ExportForm report={report} disabledReason={disabledReason} />
      </section>
    </>
  );
}
