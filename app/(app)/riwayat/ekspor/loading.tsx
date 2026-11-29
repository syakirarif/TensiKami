// Static skeleton (DESIGN.md bagian 9): the profile, range and PDF cards, no shimmer.
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="h-9 w-48 rounded-md bg-divider" />
      <div aria-hidden="true" className="card h-32" />
      <div aria-hidden="true" className="card h-56" />
      <div aria-hidden="true" className="card h-64" />
    </div>
  );
}
