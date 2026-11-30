import { GuideLink } from "@/components/panduan/guide-link";
import {
  HOME_BP_NOT_ENOUGH_TEXT,
  HOME_BP_STATUS_TEXT,
  type HomeBp,
} from "@/lib/bp";

function Value({
  mean,
}: {
  mean: { systolic: number; diastolic: number } | null;
}) {
  if (!mean) return <span className="text-text-muted">Belum ada</span>;
  return (
    <span className="font-semibold tabular-nums">
      {mean.systolic}
      <span className="font-normal text-text-muted">/</span>
      {mean.diastolic}
    </span>
  );
}

export function HomeBpCard({ homeBp }: { homeBp: HomeBp }) {
  return (
    <section
      className="card flex flex-col gap-3"
      aria-labelledby="rerata-rumah"
    >
      <h2 id="rerata-rumah" className="text-title font-bold">
        Rerata tensi rumah
      </h2>
      {homeBp.enough ? (
        <>
          {/* The combined mean is the number the doctor reads, so it takes the motif size. */}
          <p className="flex flex-col">
            <span className="text-text-muted">Gabungan pagi dan malam</span>
            <span className="text-bp-reading font-bold tabular-nums">
              {homeBp.combined.systolic}
              <span className="font-normal text-text-muted">/</span>
              {homeBp.combined.diastolic}
            </span>
          </p>
          <p className="font-semibold">{HOME_BP_STATUS_TEXT[homeBp.status]}</p>
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-text-muted">Pagi</dt>
              <dd className="text-bp-pulse">
                <Value mean={homeBp.morning} />
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">Malam</dt>
              <dd className="text-bp-pulse">
                <Value mean={homeBp.evening} />
              </dd>
            </div>
          </dl>
          <p className="text-caption text-text-muted">
            Dari {homeBp.days} hari, tanpa hari pertama di rentang ini.
          </p>
        </>
      ) : (
        <p>{HOME_BP_NOT_ENOUGH_TEXT}</p>
      )}
      <GuideLink id="tensi-rumah" topic="rerata tensi rumah" />
    </section>
  );
}
