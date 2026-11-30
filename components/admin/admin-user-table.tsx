"use client";

import { Key, Plus, UserMinus, UserPlus } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AdminCreateUserForm } from "@/components/admin/admin-create-user-form";
import { AdminResetPasswordDialog } from "@/components/admin/admin-reset-password-dialog";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";
import { adminSetActive } from "@/lib/actions/admin";
import type { AdminUser } from "@/lib/data/admin";

const ACTION =
  "btn btn-secondary gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-60";

// PRD §7 AdminUserTable. One card per account, the same list shape as Pengingat and Profil:
// a 4-column table does not fit 360px. Only app_users fields; no profile or reading (US11).
export function AdminUserTable({
  users,
  actorId,
}: {
  users: AdminUser[];
  actorId: string;
}) {
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const [toggling, setToggling] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const setActive = (user: AdminUser, active: boolean) =>
    startTransition(async () => {
      setError(null);
      const result = await adminSetActive(user.id, active).catch(() => ({
        error: "Gagal menyimpan. Coba lagi.",
      }));
      if ("error" in result) setError(result.error);
      else
        toast.success(
          `Akun ${user.username} ${active ? "diaktifkan" : "dinonaktifkan"}.`,
          { closeButton: true },
        );
    });

  return (
    <>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={() => setCreating(true)}
      >
        <Plus size={20} weight="bold" aria-hidden="true" />
        Buat akun
      </button>

      <div role="alert" className="empty:hidden">
        {error && <p className="card font-semibold text-error">{error}</p>}
      </div>

      <ul className="flex flex-col gap-3" aria-label="Daftar akun">
        {users.map((user) => {
          const self = user.id === actorId;
          return (
            <li key={user.id} className="card flex flex-col gap-3">
              <div className="min-w-0">
                <h2 className="text-title font-bold break-words">
                  {user.display_name}
                  {self && " (kamu)"}
                </h2>
                <p className="break-words text-text-muted">
                  Username: {user.username}
                  {user.role === "admin" && " · Admin"}
                </p>
                <p className="font-semibold">
                  {user.is_active ? "Aktif" : "Nonaktif"}
                  {user.must_change_password && (
                    <span className="font-normal text-text-muted">
                      {" "}
                      · Belum ganti password sementara
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={ACTION}
                  disabled={pending}
                  onClick={() => setResetting(user)}
                >
                  <Key size={20} weight="bold" aria-hidden="true" />
                  Reset password
                  <span className="sr-only"> {user.username}</span>
                </button>
                {/* US11: an admin cannot disable their own account; the action refuses it too. */}
                {!self && (
                  <button
                    type="button"
                    className={ACTION}
                    disabled={pending}
                    onClick={() => setToggling(user)}
                  >
                    {user.is_active ? (
                      <UserMinus size={20} weight="bold" aria-hidden="true" />
                    ) : (
                      <UserPlus size={20} weight="bold" aria-hidden="true" />
                    )}
                    {user.is_active ? "Nonaktifkan" : "Aktifkan"}
                    <span className="sr-only"> {user.username}</span>
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {creating && <AdminCreateUserForm onClose={() => setCreating(false)} />}
      {resetting && (
        <AdminResetPasswordDialog
          key={resetting.id}
          user={resetting}
          onClose={() => setResetting(null)}
        />
      )}

      <ConfirmDialog
        open={toggling !== null}
        title={
          toggling?.is_active
            ? `Nonaktifkan ${toggling.username}?`
            : `Aktifkan ${toggling?.username ?? ""}?`
        }
        body={
          <p>
            {toggling?.is_active
              ? "Akun ini tidak bisa masuk sampai diaktifkan lagi. Data tensinya tetap tersimpan."
              : "Akun ini bisa masuk lagi dengan password terakhirnya."}
          </p>
        }
        confirmLabel={toggling?.is_active ? "Nonaktifkan" : "Aktifkan"}
        onConfirm={() => toggling && setActive(toggling, !toggling.is_active)}
        onClose={() => setToggling(null)}
      />
    </>
  );
}
