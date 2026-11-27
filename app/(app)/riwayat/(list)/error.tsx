"use client";

export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-4">
      <p>Data gagal dimuat.</p>
      <button type="button" className="btn btn-primary" onClick={() => retry()}>
        Coba lagi
      </button>
    </div>
  );
}
