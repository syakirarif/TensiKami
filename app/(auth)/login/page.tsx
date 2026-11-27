import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Masuk · TensiKami" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col gap-6 px-4 py-10">
      <header>
        <p className="text-title font-bold text-primary">TensiKami</p>
      </header>
      <main id="main" className="flex flex-col gap-6">
        <h1 className="text-h1 font-bold">Masuk</h1>
        <div className="card">
          <LoginForm next={typeof next === "string" ? next : null} />
        </div>
        <p className="text-text-muted">Lupa password? Hubungi admin.</p>
      </main>
    </div>
  );
}
