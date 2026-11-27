"use client";

import { Heartbeat, PencilSimple, Trash } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BpCategoryChip } from "@/components/readings/bp-category-chip";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";
import { deleteReading } from "@/lib/actions/readings";

type Row = {
  id: string;
  measuredAt: string;
  time: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  irregular: boolean;
};
export type ReadingGroup = { date: string; label: string; readings: Row[] };

const ACTION =
  "btn btn-secondary gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-60";

// A list, not a table: five short fields per row stack at 320px without sideways scrolling.
export function ReadingList({
  groups,
  profileId,
}: {
  groups: ReadingGroup[];
  profileId: string;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<Row | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = (row: Row) =>
    startTransition(async () => {
      setError(null);
      const result = await deleteReading(row.id);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      // Hidden at once; the refresh brings the server list in line without a full reload.
      setRemoved((ids) => [...ids, row.id]);
      router.refresh();
    });

  const visible = groups
    .map((group) => ({
      ...group,
      readings: group.readings.filter((row) => !removed.includes(row.id)),
    }))
    .filter((group) => group.readings.length);

  return (
    <>
      {error && (
        <p role="alert" className="card font-semibold text-error">
          {error}
        </p>
      )}
      {visible.map((group) => (
        <section
          key={group.date}
          aria-labelledby={`d-${group.date}`}
          className="flex flex-col gap-2"
        >
          <h2 id={`d-${group.date}`} className="text-title font-bold">
            {group.label}
          </h2>
          <ul className="flex flex-col gap-2">
            {group.readings.map((row) => (
              <li key={row.id} className="card flex flex-col gap-3">
                <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
                  <time dateTime={row.measuredAt} className="text-text-muted">
                    {row.time}
                  </time>
                  <span className="text-title font-bold">
                    {row.systolic}
                    <span className="font-normal text-text-muted">/</span>
                    {row.diastolic}
                  </span>
                  <span>
                    {row.pulse} <span className="text-text-muted">bpm</span>
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <BpCategoryChip
                    systolic={row.systolic}
                    diastolic={row.diastolic}
                  />
                  {row.irregular && (
                    <span className="inline-flex items-center">
                      <Heartbeat size={20} weight="bold" aria-hidden="true" />
                      <span className="sr-only">Detak tidak teratur</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/riwayat/${row.id}/edit?p=${profileId}`}
                    prefetch={false}
                    className={ACTION}
                  >
                    <PencilSimple size={20} weight="bold" aria-hidden="true" />
                    Ubah
                    <span className="sr-only">
                      {" "}
                      pengukuran pukul {row.time}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className={ACTION}
                    disabled={pending}
                    onClick={() => setTarget(row)}
                  >
                    <Trash size={20} weight="bold" aria-hidden="true" />
                    Hapus
                    <span className="sr-only">
                      {" "}
                      pengukuran pukul {row.time}
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ConfirmDialog
        open={target !== null}
        title="Hapus pengukuran ini?"
        body={
          target && (
            <p>
              {target.systolic}/{target.diastolic} pukul {target.time} akan
              dihapus dan tidak bisa dikembalikan.
            </p>
          )
        }
        confirmLabel="Hapus"
        onConfirm={() => target && remove(target)}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
