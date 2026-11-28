// Static skeleton (DESIGN.md bagian 9): the add button and a few profile cards, no shimmer.
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="h-9 w-32 rounded-md bg-divider" />
      <div aria-hidden="true" className="h-12 rounded-md bg-divider" />
      <div aria-hidden="true" className="card h-40" />
      <div aria-hidden="true" className="card h-40" />
    </div>
  );
}
