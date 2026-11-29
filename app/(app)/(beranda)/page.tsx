import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { BpChart, type ChartPoint } from "@/components/dashboard/bp-chart";
import { HomeBpCard } from "@/components/dashboard/home-bp-card";
import { RangeTabs } from "@/components/dashboard/range-tabs";
import { StatsSummary } from "@/components/dashboard/stats-summary";
import { LatestReadingCard } from "@/components/readings/latest-reading-card";
import {
  type BpReading,
  bpCategory,
  homeBp,
  type Period,
  readingStats,
  roundedMean,
  systolicTrend,
  toSessions,
} from "@/lib/bp";
import { getAccountTimezone } from "@/lib/data/account";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import { getLatestReading, listReadings } from "@/lib/data/readings";
import { parseRange, rangeBounds } from "@/lib/range";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Beranda · TensiKami" };

const TREND = {
  naik: "SYS cenderung naik.",
  turun: "SYS cenderung turun.",
  stabil: "SYS cenderung stabil.",
};

export default async function BerandaPage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const client = await createClient();
  const profile = await resolveActiveProfile(client, {
    p: params.p,
    lastProfile: (await cookies()).get("last_profile")?.value,
  });
  const timeZone = await getAccountTimezone(client);
  // The dashboard has only the day ranges; anything else falls back to 30 days.
  const parsed = parseRange(params);
  const days = parsed.kind === "days" ? parsed.days : 30;
  const bounds = rangeBounds({ kind: "days", days }, timeZone);

  // One readings query per request; the latest reading needs a second one only when the range is empty.
  const rows = await listReadings(client, profile.id, bounds);
  const latest = rows[0] ?? (await getLatestReading(client, profile.id));

  if (!latest)
    return (
      <>
        <h1 className="text-h1 font-bold">Beranda</h1>
        <section className="card flex flex-col gap-4">
          <p>Belum ada pengukuran untuk {profile.nickname}.</p>
          <Link href={`/catat?p=${profile.id}`} className="btn btn-primary">
            Catat pengukuran pertama
          </Link>
        </section>
      </>
    );

  const readings: BpReading[] = rows.map((row) => ({
    measuredAt: row.measured_at,
    systolic: row.systolic,
    diastolic: row.diastolic,
    pulse: row.pulse,
    // The table's CHECK constraint holds period to these values.
    period: row.period as Period,
  }));
  const sessions = toSessions(readings);
  const stats = readingStats(readings);

  const points: ChartPoint[] = sessions.map((session) => {
    const local = new TZDate(session.measuredAt, timeZone);
    const systolic = Math.round(session.systolic);
    const diastolic = Math.round(session.diastolic);
    return {
      t: Date.parse(session.measuredAt),
      date: format(local, "EEEE, d MMM yyyy", { locale: localeId }),
      time: format(local, "HH.mm"),
      systolic,
      diastolic,
      pulse: Math.round(session.pulse),
      count: session.count,
      category: bpCategory(systolic, diastolic),
    };
  });
  const trend = systolicTrend(sessions);
  const all = roundedMean(sessions);
  const summary = all
    ? `Grafik tensi ${days} hari terakhir, ${sessions.length} sesi. Rerata semua sesi ${all.systolic}/${all.diastolic}. ${trend ? TREND[trend] : "Belum cukup sesi untuk melihat arah."}`
    : "";
  // Whole local days, today included, so 7 days always looks like 7 days.
  const domain: [number, number] = [
    Date.parse(bounds.gte!),
    Date.parse(bounds.lt!),
  ];

  return (
    <>
      <h1 className="text-h1 font-bold">Beranda</h1>
      <LatestReadingCard reading={latest} />
      <nav aria-label="Rentang">
        <RangeTabs path="/" profileId={profile.id} days={days} />
      </nav>
      {stats ? (
        <>
          <BpChart
            points={points}
            domain={domain}
            timeZone={timeZone}
            summary={summary}
          />
          <HomeBpCard homeBp={homeBp(sessions, timeZone)} />
          <StatsSummary stats={stats} />
        </>
      ) : (
        <section className="card flex flex-col gap-4">
          <p>Tidak ada pengukuran di rentang ini.</p>
          <Link
            href={`/riwayat?p=${profile.id}&range=all`}
            className="btn btn-secondary"
          >
            Lihat riwayat
          </Link>
        </section>
      )}
    </>
  );
}
