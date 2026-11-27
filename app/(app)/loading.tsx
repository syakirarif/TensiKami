// Static skeleton (DESIGN.md bagian 9): same height as the card it replaces, no shimmer.
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="h-9 w-40 rounded-md bg-divider" />
      <div aria-hidden="true" className="card h-28" />
    </div>
  );
}
