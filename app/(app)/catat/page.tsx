import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { MeasurementGuide } from "@/components/readings/measurement-guide";
import { CatatFlow } from "@/components/readings/catat-flow";
import { defaultPeriod, PERIODS } from "@/lib/bp";
import { getAccountTimezone } from "@/lib/data/account";
import { resolveActiveProfile } from "@/lib/data/active-profile";
import { getSessionSystolic } from "@/lib/data/readings";
import { makeReadingSchema, type ReadingInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catat · TensiKami" };

const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

export default async function CatatPage({ searchParams }: PageProps<"/catat">) {
  const params = await searchParams;
  const client = await createClient();
  const profile = await resolveActiveProfile(client, {
    p: params.p,
    lastProfile: (await cookies()).get("last_profile")?.value,
  });
  const timeZone = await getAccountTimezone(client);
  const schema = makeReadingSchema(timeZone);

  // The "Catat pengukuran ke-2" toast action carries these; anything malformed falls back to defaults.
  const seq = one(params.seq) === "2" ? 2 : 1;
  const atParam = one(params.at);
  const at = schema.shape.measuredAt.safeParse(atParam);
  const period = PERIODS.find((value) => value === one(params.period));
  const arm = one(params.arm);

  // Server-side "now" avoids a hydration mismatch and uses the account zone, not the device's.
  const measuredAt =
    at.success && atParam
      ? atParam
      : format(new Date(), "yyyy-MM-dd'T'HH:mm", { in: tz(timeZone) });
  const previousSystolic =
    seq === 2 && at.success
      ? await getSessionSystolic(client, profile.id, at.data)
      : null;
  const initialValues: ReadingInput = {
    profileId: profile.id,
    measuredAt,
    systolic: "",
    diastolic: "",
    pulse: "",
    period: period ?? defaultPeriod(Number(measuredAt.slice(11, 13))),
    arm: arm === "kiri" || arm === "kanan" ? arm : null,
    medicationTiming: null,
    cuffOk: null,
    irregularHeartbeat: false,
    note: null,
  };

  return (
    <>
      <h1 className="text-h1 font-bold">Catat pengukuran</h1>
      <p className="text-text-muted">Untuk {profile.nickname}.</p>
      <MeasurementGuide />
      <section className="card">
        {/* useForm reads defaultValues only on mount: a new key remounts the form after a profile switch. */}
        <CatatFlow
          key={profile.id}
          timeZone={timeZone}
          initialValues={initialValues}
          seq={seq}
          previousSystolic={previousSystolic}
        />
      </section>
    </>
  );
}
