import type { Metadata } from "next";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export const metadata: Metadata = { title: "Akun · TensiKami" };

export default function AkunPage() {
  return (
    <>
      <h1 className="text-h1 font-bold">Akun</h1>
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
