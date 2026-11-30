import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { AiInsightCard } from "@/components/dashboard/ai-insight-card";
import { BpChart, type ChartPoint } from "@/components/dashboard/bp-chart";
import { HomeBpCard } from "@/components/dashboard/home-bp-card";
import { RangeTabs } from "@/components/dashboard/range-tabs";
import { StatsSummary } from "@/components/dashboard/stats-summary";
import { LatestReadingCard } from "@/components/readings/latest-reading-card";
import { isMinor } from "@/lib/ai";
import {
  bpCategory,
  homeBp,
  readingStats,
  roundedMean,
  systolicTrend,
  toBpReading,
  toSessions,
} from "@/lib/bp";
import { getAccountTimezone, getAiConsent } from "@/lib/data/account";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import { getLatestInsight } from "@/lib/data/ai-insights";
import { listProfiles } from "@/lib/data/profiles";
import { getLatestReading, listReadings } from "@/lib/data/readings";
import { todayIn } from "@/lib/profile";
import { parseRange, rangeBounds, rangeDates } from "@/lib/range";
import { AiInsightContentSchema } from "@/lib/schemas";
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

  const readings = rows.map(toBpReading);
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

  // PRD §10: the saved analysis shows again without calling Gemini.
  const [consented, saved, profiles] = await Promise.all([
    getAiConsent(client),
    getLatestInsight(client, profile.id),
    listProfiles(client),
  ]);
  const content = saved && AiInsightContentSchema.safeParse(saved.content);
  const birthDate =
    profiles.find((row) => row.id === profile.id)?.birth_date ?? null;
  const { from, to } = rangeDates({ kind: "days", days }, timeZone);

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
      <AiInsightCard
        // A new profile or range starts a fresh card, so no state leaks between them.
        key={`${profile.id}-${days}`}
        profileId={profile.id}
        from={from}
        to={to}
        count={rows.length}
        minor={isMinor(birthDate, todayIn(timeZone))}
        consented={consented}
        timeZone={timeZone}
        latest={
          saved && content?.success ? { ...saved, content: content.data } : null
        }
      />
    </>
  );
}
