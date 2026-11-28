import Link from "next/link";
import type { ReactNode } from "react";
import { ProfileSwitcher } from "@/components/profiles/profile-switcher";
import { BottomNav } from "@/components/shell/bottom-nav";
import { Toaster } from "@/components/ui/sonner";

export function AppShell({
  children,
  profiles,
  lastProfile,
}: {
  children: ReactNode;
  profiles: { id: string; nickname: string }[];
  lastProfile?: string;
}) {
  return (
    <>
      <a
        href="#main"
        className="btn btn-primary fixed top-2 left-2 z-20 -translate-y-[200%] focus:translate-y-0"
      >
        Langsung ke isi
      </a>
      <div className="lg:pl-24">
        <header className="mx-auto flex min-h-14 max-w-[40rem] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center text-title font-bold text-primary"
          >
            TensiKami
          </Link>
          <ProfileSwitcher profiles={profiles} lastProfile={lastProfile} />
        </header>
        {/* Bottom padding keeps the last item clear of the fixed nav on phones. */}
        <main
          id="main"
          className="mx-auto flex max-w-[40rem] flex-col gap-6 px-4 pt-2 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 lg:pb-10"
        >
          {children}
        </main>
      </div>
      <BottomNav />
      {/* One named region for every toast (plan 5.4); top, so it never covers the bottom nav. */}
      <Toaster position="top-center" containerAriaLabel="Notifikasi" />
    </>
  );
}
