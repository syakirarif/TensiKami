"use client";

import { CaretDown, UsersThree } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pickActiveProfile } from "@/lib/profile";

// Body size and a 48px row for every item (DESIGN.md bagian 6), with a visible focus outline.
const ITEM =
  "min-h-12 cursor-pointer px-3 text-[length:inherit] focus:outline-3 focus:outline-focus";

export function ProfileSwitcher({
  profiles,
  lastProfile,
}: {
  profiles: { id: string; nickname: string }[];
  lastProfile?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const p = useSearchParams().get("p") ?? undefined;
  // The layout cannot read ?p=, so the same PRD §10 order runs here as in resolveActiveProfile.
  const active = pickActiveProfile(profiles, { p, lastProfile });
  if (!active) return null;

  // An edit page belongs to one reading of the old profile, so switching goes back to the list.
  const base = pathname.startsWith("/riwayat/") ? "/riwayat" : pathname;

  return (
    // Not modal: a modal menu sets aria-hidden on the page while its controls stay focusable (axe aria-hidden-focus).
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className="btn btn-secondary max-w-48 gap-2 rounded-full px-4">
        <span className="sr-only">Profil aktif: </span>
        <span className="truncate">{active.nickname}</span>
        <CaretDown size={16} weight="bold" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-64 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuLabel className="px-3 text-caption text-text-muted">
          Pilih profil
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={active.id}
          // proxy.ts stores ?p= as the last_profile cookie on this navigation.
          onValueChange={(id) =>
            router.push(`${base}?p=${encodeURIComponent(id)}`)
          }
        >
          {profiles.map((profile) => (
            <DropdownMenuRadioItem
              key={profile.id}
              value={profile.id}
              className={`${ITEM} pr-9`}
            >
              <span className="truncate">{profile.nickname}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={`${ITEM} gap-3 font-semibold`}>
          <Link href={`/profil?p=${encodeURIComponent(active.id)}`}>
            <UsersThree size={20} weight="bold" aria-hidden="true" />
            Kelola profil
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
