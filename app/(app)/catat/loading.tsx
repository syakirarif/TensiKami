// Static skeleton (DESIGN.md bagian 9) in the shape of the Catat form, no shimmer.
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="h-9 w-56 rounded-md bg-divider" />
      <div aria-hidden="true" className="h-5 w-32 rounded-md bg-divider" />
      <div aria-hidden="true" className="card h-14" />
      <div aria-hidden="true" className="card flex flex-col gap-5">
        <div className="h-14 rounded-md bg-divider" />
        <div className="h-14 rounded-md bg-divider" />
        <div className="h-14 rounded-md bg-divider" />
        <div className="h-14 rounded-md bg-divider" />
        <div className="h-40 rounded-md bg-divider" />
        <div className="h-12 rounded-md bg-divider" />
      </div>
    </div>
  );
}
