import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { BpCategoryChip } from "@/components/readings/bp-category-chip";

// DESIGN.md bagian 2: the reading looks like the OMRON display, numbers tabular.
export function LatestReadingCard({
  reading,
}: {
  reading: {
    systolic: number;
    diastolic: number;
    pulse: number;
    measured_at: string;
  };
}) {
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="latest">
      <h2 id="latest" className="text-title font-bold">
        Pengukuran terakhir
      </h2>
      <p className="flex flex-col gap-1 tabular-nums">
        <span className="text-bp-reading font-bold">
          {reading.systolic}
          <span className="font-normal text-text-muted">/</span>
          {reading.diastolic}
        </span>
        <span className="text-bp-pulse font-semibold">
          {reading.pulse}{" "}
          <span className="font-normal text-text-muted">bpm</span>
        </span>
      </p>
      <div>
        <BpCategoryChip
          systolic={reading.systolic}
          diastolic={reading.diastolic}
        />
      </div>
      <p className="text-text-muted">
        <time dateTime={reading.measured_at}>
          {formatDistanceToNow(reading.measured_at, {
            addSuffix: true,
            locale: id,
          })}
        </time>
      </p>
    </section>
  );
}
