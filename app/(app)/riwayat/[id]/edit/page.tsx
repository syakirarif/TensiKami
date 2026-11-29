import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditReadingForm } from "@/components/readings/edit-reading-form";
import { getAccountTimezone } from "@/lib/data/account";
import { getReading } from "@/lib/data/readings";
import type { ReadingInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ubah pengukuran · TensiKami" };

export default async function EditReadingPage({
  params,
}: PageProps<"/riwayat/[id]/edit">) {
  const { id } = await params;
  const client = await createClient();
  // RLS: another account's reading reads as missing, so both are a 404.
  const reading = await getReading(client, id);
  if (!reading) notFound();
  const timeZone = await getAccountTimezone(client);

  return (
    <>
      <h1 className="text-h1 font-bold">Ubah pengukuran</h1>
      <section className="card">
        <EditReadingForm
          id={reading.id}
          timeZone={timeZone}
          initialValues={{
            profileId: reading.profile_id,
            measuredAt: format(reading.measured_at, "yyyy-MM-dd'T'HH:mm", {
              in: tz(timeZone),
            }),
            systolic: String(reading.systolic),
            diastolic: String(reading.diastolic),
            pulse: String(reading.pulse),
            // The table's CHECK constraints hold these to the schema's values.
            period: reading.period as ReadingInput["period"],
            arm: reading.arm as ReadingInput["arm"],
            medicationTiming:
              reading.medication_timing as ReadingInput["medicationTiming"],
            cuffOk: reading.cuff_ok,
            irregularHeartbeat: reading.irregular_heartbeat,
            note: reading.note ?? "",
          }}
        />
      </section>
    </>
  );
}
