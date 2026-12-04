"use client";

import {
  BookOpen,
  ClockCounterClockwise,
  Gear,
  House,
  type Icon,
  Plus,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// R-24: only pages that exist.
const ITEMS: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/riwayat", label: "Riwayat", icon: ClockCounterClockwise },
  { href: "/catat", label: "Catat", icon: Plus },
  { href: "/panduan", label: "Panduan", icon: BookOpen },
  { href: "/pengaturan", label: "Pengaturan", icon: Gear },
];

export function BottomNav() {
  const pathname = usePathname();
  // PRD §10: the active profile travels with ?p= between pages.
  const p = useSearchParams().get("p");
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-surface pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-24 lg:border-t-0 lg:border-r lg:pt-20 lg:pb-0"
    >
      <ul className="mx-auto flex max-w-[40rem] lg:flex-col lg:gap-2">
        {ITEMS.map(({ href, label, icon: ItemIcon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          // DESIGN.md bagian 4: Catat is the one nav item with a full teal block.
          const primary = href === "/catat";
          return (
            <li key={href} className="flex-1">
              <Link
                href={p ? `${href}?p=${encodeURIComponent(p)}` : href}
                aria-current={active ? "page" : undefined}
                className={`group flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-caption hover:bg-bg ${
                  active ? "font-semibold text-primary" : "text-text-muted"
                }`}
              >
                <span
                  className={
                    primary
                      ? "flex h-8 w-12 items-center justify-center rounded-md bg-primary text-on-primary group-hover:bg-primary-hover"
                      : "flex h-8 items-center"
                  }
                >
                  <ItemIcon
                    size={24}
                    weight={active ? "fill" : "bold"}
                    aria-hidden="true"
                  />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
