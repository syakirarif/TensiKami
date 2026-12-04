import {
  Bell,
  CaretRight,
  ShieldCheck,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

const ROW =
  "flex min-h-14 items-center gap-3 px-4 py-3 font-semibold hover:bg-bg";

export function SettingsMenu({ p, isAdmin }: { p?: string; isAdmin: boolean }) {
  const profileHref =
    p === undefined ? "/profil" : `/profil?p=${encodeURIComponent(p)}`;

  return (
    <nav aria-label="Menu Pengaturan">
      <ul className="card flex flex-col divide-y divide-divider p-0">
        <li>
          <Link href="/pengaturan/pengingat" className={ROW}>
            <Bell size={20} weight="bold" aria-hidden="true" />
            <span className="flex-1">Pengingat</span>
            <CaretRight
              size={16}
              weight="bold"
              className="text-text-muted"
              aria-hidden="true"
            />
          </Link>
        </li>
        <li>
          <Link href={profileHref} className={ROW}>
            <UsersThree size={20} weight="bold" aria-hidden="true" />
            <span className="flex-1">Profil</span>
            <CaretRight
              size={16}
              weight="bold"
              className="text-text-muted"
              aria-hidden="true"
            />
          </Link>
        </li>
        {isAdmin && (
          <li>
            <Link href="/admin" className={ROW}>
              <ShieldCheck size={20} weight="bold" aria-hidden="true" />
              <span className="flex-1">Admin</span>
              <CaretRight
                size={16}
                weight="bold"
                className="text-text-muted"
                aria-hidden="true"
              />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
