"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useIgdWarning } from "@/components/readings/igd-warning";
import { ReadingForm } from "@/components/readings/reading-form";
import { createReading } from "@/lib/actions/readings";
import type { ReadingInput } from "@/lib/schemas";

// "YYYY-MM-DDTHH:mm" plus one minute, done in UTC so no device zone or DST shifts it.
const nextMinute = (wallTime: string) =>
  new Date(Date.parse(`${wallTime}:00Z`) + 60_000).toISOString().slice(0, 16);

export function CatatFlow({
  timeZone,
  initialValues,
  seq,
  previousSystolic,
}: {
  timeZone: string;
  initialValues: ReadingInput;
  seq: 1 | 2;
  previousSystolic: number | null;
}) {
  const router = useRouter();
  const { dialog, warnThen } = useIgdWarning();

  const finish = (input: ReadingInput) => {
    router.replace(`/?p=${input.profileId}`);
    if (seq === 2) {
      toast.success("Tersimpan", { closeButton: true });
      return;
    }
    const params = new URLSearchParams({
      p: input.profileId,
      seq: "2",
      period: input.period,
      ...(input.arm && { arm: input.arm }),
      at: nextMinute(input.measuredAt),
    });
    // Plan 5.4: a toast with an action stays until closed.
    const id = toast.success("Tersimpan", {
      duration: Infinity,
      closeButton: true,
      action: {
        label: "Catat pengukuran ke-2",
        onClick: () => {
          toast.dismiss(id);
          router.push(`/catat?${params}`);
        },
      },
    });
  };

  return (
    <>
      <ReadingForm
        timeZone={timeZone}
        initialValues={initialValues}
        submitAction={(input, options) =>
          createReading(input, { ...options, seq })
        }
        onSaved={(input) => warnThen(input, () => finish(input))}
        previousSystolic={previousSystolic}
      />
      {dialog}
    </>
  );
}
