import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-h1 font-bold">Halaman tidak ditemukan</h1>
      <section className="card flex flex-col items-start gap-4">
        <p>Halaman ini tidak ada, atau sudah dihapus.</p>
        <Link href="/" className="btn btn-primary">
          Kembali ke Beranda
        </Link>
      </section>
    </>
  );
}
