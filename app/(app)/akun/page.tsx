import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export const metadata: Metadata = { title: "Akun · TensiKami" };

export default async function AkunPage({ searchParams }: PageProps<"/akun">) {
  const { p } = await searchParams;
  return (
    <>
      <h1 className="text-h1 font-bold">Akun</h1>
      {/* PRD §6 Akun: profiles are managed from here too, not only from the ProfileSwitcher. */}
      <Link
        href={
          typeof p === "string"
            ? `/profil?p=${encodeURIComponent(p)}`
            : "/profil"
        }
        className="btn btn-secondary w-full"
      >
        Kelola profil
      </Link>
      <section className="card">
        <ThemeToggle />
      </section>
      {/* D22: a plain POST, so it works before hydration and can send Clear-Site-Data. */}
      <form method="post" action="/keluar">
        <button type="submit" className="btn btn-secondary w-full">
          Keluar
        </button>
      </form>
    </>
  );
}
