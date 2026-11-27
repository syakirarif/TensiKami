"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useIgdWarning } from "@/components/readings/igd-warning";
import { ReadingForm } from "@/components/readings/reading-form";
import { updateReading } from "@/lib/actions/readings";
import type { ReadingInput } from "@/lib/schemas";

// An edit has no duplicate check, so the confirm option is ignored.
export function EditReadingForm({
  id,
  timeZone,
  initialValues,
}: {
  id: string;
  timeZone: string;
  initialValues: ReadingInput;
}) {
  const router = useRouter();
  const { dialog, warnThen } = useIgdWarning();
  return (
    <>
      <ReadingForm
        timeZone={timeZone}
        initialValues={initialValues}
        submitAction={(input) => updateReading(id, input)}
        onSaved={(input) =>
          warnThen(input, () => {
            router.replace(`/riwayat?p=${input.profileId}`);
            toast.success("Tersimpan", { closeButton: true });
          })
        }
      />
      {dialog}
    </>
  );
}
