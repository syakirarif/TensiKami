// Static skeleton (DESIGN.md bagian 9): blocks in the order and about the height of the cards, no shimmer.
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="h-9 w-40 rounded-md bg-divider" />
      <div aria-hidden="true" className="card h-56" />
      <div aria-hidden="true" className="grid grid-cols-3 gap-2">
        <div className="h-12 rounded-md bg-divider" />
        <div className="h-12 rounded-md bg-divider" />
        <div className="h-12 rounded-md bg-divider" />
      </div>
      <div aria-hidden="true" className="card h-[30rem]" />
      <div aria-hidden="true" className="card h-48" />
    </div>
  );
}
