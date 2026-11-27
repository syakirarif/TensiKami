"use client";

import { House, type Icon, UserCircle } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// R-24: only pages that exist. Riwayat, Catat and Pengingat join when their phases ship.
const ITEMS: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/akun", label: "Akun", icon: UserCircle },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-surface pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-24 lg:border-t-0 lg:border-r lg:pt-20 lg:pb-0"
    >
      <ul className="mx-auto flex max-w-[40rem] lg:flex-col lg:gap-2">
        {ITEMS.map(({ href, label, icon: ItemIcon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-caption hover:bg-bg ${
                  active ? "font-semibold text-primary" : "text-text-muted"
                }`}
              >
                <ItemIcon
                  size={24}
                  weight={active ? "fill" : "bold"}
                  aria-hidden="true"
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
