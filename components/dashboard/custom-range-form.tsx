import { CHOSEN } from "@/components/dashboard/range-tabs";

// A GET form, so the custom range lands in the URL without client code.
export function CustomRangeForm({
  path,
  profileId,
  custom,
}: {
  path: "/riwayat" | "/riwayat/ekspor";
  profileId: string;
  // The chosen custom dates, or null when another range is chosen.
  custom: { from: string; to: string } | null;
}) {
  return (
    <form action={path} className="flex flex-col gap-3">
      <input type="hidden" name="p" value={profileId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="from">Dari tanggal</label>
          <input
            id="from"
            name="from"
            type="date"
            required
            className="input"
            defaultValue={custom?.from}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="to">Sampai tanggal</label>
          <input
            id="to"
            name="to"
            type="date"
            required
            className="input"
            defaultValue={custom?.to}
          />
        </div>
      </div>
      <button className={`btn btn-secondary ${custom ? CHOSEN : ""}`}>
        Tampilkan rentang ini
      </button>
    </form>
  );
}
