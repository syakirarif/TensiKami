import type { ReadingStats } from "@/lib/bp";

export function StatsSummary({ stats }: { stats: ReadingStats }) {
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="ringkasan">
      <h2 id="ringkasan" className="text-title font-bold">
        Ringkasan
      </h2>
      <table className="w-full text-left tabular-nums">
        <thead>
          <tr className="border-b border-divider text-text-muted">
            <th scope="col" className="py-2 font-normal">
              <span className="sr-only">Nilai</span>
            </th>
            <th scope="col" className="py-2 font-normal">
              Terendah
            </th>
            <th scope="col" className="py-2 font-normal">
              Tertinggi
            </th>
          </tr>
        </thead>
        <tbody>
          {(["systolic", "diastolic"] as const).map((key) => (
            <tr key={key} className="border-b border-divider">
              <th scope="row" className="py-2 font-semibold">
                {key === "systolic" ? "SYS" : "DIA"}
              </th>
              <td className="py-2">{stats[key].min}</td>
              <td className="py-2">{stats[key].max}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="flex flex-col gap-2">
        <div className="flex justify-between gap-4">
          <dt>Jumlah pengukuran</dt>
          <dd className="font-semibold tabular-nums">{stats.count}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Rerata nadi</dt>
          <dd className="font-semibold tabular-nums">{stats.pulse} bpm</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Rerata tekanan nadi (SYS − DIA)</dt>
          <dd className="font-semibold tabular-nums">
            {stats.pulsePressure} mmHg
          </dd>
        </div>
      </dl>
    </section>
  );
}
