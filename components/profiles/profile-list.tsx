"use client";

import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { EMPTY_PROFILE, ProfileForm } from "@/components/profiles/profile-form";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";
import { deleteProfile } from "@/lib/actions/profiles";
import type { ProfileInput } from "@/lib/schemas";

export type ProfileRow = {
  id: string;
  nickname: string;
  // "66 tahun", or null when the birth date is empty.
  age: string | null;
  complete: boolean;
  values: ProfileInput;
};

const ACTION =
  "btn btn-secondary gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-60";

export function ProfileList({
  profiles,
  today,
}: {
  profiles: ProfileRow[];
  today: string;
}) {
  // "new" opens the add form; a row opens its edit form.
  const [editing, setEditing] = useState<ProfileRow | "new" | null>(null);
  const [target, setTarget] = useState<ProfileRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const last = profiles.length === 1;

  // The action revalidates the layout, so the list and the ProfileSwitcher refresh together.
  const remove = (row: ProfileRow, typed: string) =>
    startTransition(async () => {
      setError(null);
      const result = await deleteProfile(row.id, typed).catch(() => ({
        error: "Gagal menghapus. Coba lagi.",
      }));
      if ("error" in result) setError(result.error);
    });

  return (
    <>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={() => setEditing("new")}
      >
        <Plus size={20} weight="bold" aria-hidden="true" />
        Tambah profil
      </button>

      {error && (
        <p role="alert" className="card font-semibold text-error">
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {profiles.map((row) => (
          <li key={row.id} className="card flex flex-col gap-3">
            <div>
              <h2 className="text-title font-bold">{row.nickname}</h2>
              <p className="text-text-muted">{row.age ?? "Umur belum diisi"}</p>
            </div>
            {row.complete ? (
              <p>Data diri lengkap.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <p>Lengkapi data diri agar analisis AI lebih akurat.</p>
                <button
                  type="button"
                  className="btn btn-secondary self-start"
                  onClick={() => setEditing(row)}
                >
                  Lengkapi data
                  <span className="sr-only"> {row.nickname}</span>
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={ACTION}
                onClick={() => setEditing(row)}
              >
                <PencilSimple size={20} weight="bold" aria-hidden="true" />
                Ubah
                <span className="sr-only"> profil {row.nickname}</span>
              </button>
              <button
                type="button"
                className={ACTION}
                disabled={last || pending}
                aria-describedby={last ? "last-profile-reason" : undefined}
                onClick={() => setTarget(row)}
              >
                <Trash size={20} weight="bold" aria-hidden="true" />
                Hapus
                <span className="sr-only"> profil {row.nickname}</span>
              </button>
            </div>
            {last && (
              <p id="last-profile-reason" className="text-text-muted">
                Profil terakhir tidak bisa dihapus. Tambah profil lain dulu.
              </p>
            )}
          </li>
        ))}
      </ul>

      {editing && (
        <ProfileForm
          key={editing === "new" ? "new" : editing.id}
          profileId={editing === "new" ? null : editing.id}
          initialValues={editing === "new" ? EMPTY_PROFILE : editing.values}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={target !== null}
        title={`Hapus profil ${target?.nickname ?? ""}?`}
        body={
          <p>
            Semua pengukuran {target?.nickname} ikut terhapus dan tidak bisa
            dikembalikan.
          </p>
        }
        confirmLabel="Hapus profil"
        typeToConfirm={target?.nickname}
        onConfirm={(typed) => target && remove(target, typed)}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
