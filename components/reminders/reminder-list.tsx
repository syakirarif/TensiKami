"use client";

import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { useOptimistic, useState, useTransition } from "react";
import {
  DAYS,
  EMPTY_REMINDER,
  ReminderForm,
} from "@/components/reminders/reminder-form";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";
import { Switch } from "@/components/ui/switch";
import {
  createReminders,
  deleteReminder,
  setReminderEnabled,
} from "@/lib/actions/reminders";

export type ReminderRow = {
  id: string;
  label: string;
  time_local: string;
  days_of_week: number[];
  enabled: boolean;
  profile_id: string | null;
};

type Profile = { id: string; nickname: string };

const ACTION =
  "btn btn-secondary gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-60";

// PRD §6 empty state: two editable reminders, morning and evening.
const PAGI_MALAM = [
  { label: "Pagi 1 jam setelah bangun", timeLocal: "06:00" },
  { label: "Malam sebelum tidur", timeLocal: "21:00" },
].map((preset) => ({ ...EMPTY_REMINDER, ...preset }));

// "06:00" reads "06.00" in Indonesian.
const clock = (time: string) => time.replace(":", ".");

function daysText(days: number[]) {
  if (days.length === 7) return "Setiap hari";
  return DAYS.filter((day) => days.includes(day.value))
    .map((day) => day.short)
    .join(", ");
}

export function ReminderList({
  reminders,
  profiles,
}: {
  reminders: ReminderRow[];
  profiles: Profile[];
}) {
  const [editing, setEditing] = useState<ReminderRow | "new" | null>(null);
  const [target, setTarget] = useState<ReminderRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Switch state shown while the action runs. When it ends React drops it: on success the
  // revalidated row carries the value, on failure the saved value shows again (rollback).
  const [optimistic, setOptimistic] = useOptimistic(
    {} as Record<string, boolean>,
    (state, [id, enabled]: [string, boolean]) => ({ ...state, [id]: enabled }),
  );
  const [pending, startTransition] = useTransition();
  const nickname = (id: string | null) =>
    profiles.find((profile) => profile.id === id)?.nickname;

  const act = (
    run: () => Promise<{ ok: true } | { error: string }>,
    fallback: string,
    before?: () => void,
  ) =>
    startTransition(async () => {
      before?.();
      setError(null);
      const result = await run().catch(() => ({ error: fallback }));
      if ("error" in result) setError(result.error);
    });

  const toggle = (row: ReminderRow, enabled: boolean) =>
    act(
      () => setReminderEnabled(row.id, enabled),
      "Gagal menyimpan. Coba lagi.",
      () => setOptimistic([row.id, enabled]),
    );

  return (
    <>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={() => setEditing("new")}
      >
        <Plus size={20} weight="bold" aria-hidden="true" />
        Tambah pengingat
      </button>

      <div role="alert" className="empty:hidden">
        {error && <p className="card font-semibold text-error">{error}</p>}
      </div>

      {reminders.length === 0 ? (
        <section className="card flex flex-col gap-3">
          <p>
            Belum ada pengingat. Pedoman hipertensi menganjurkan ukur pagi (1
            jam setelah bangun) dan malam (sebelum tidur).
          </p>
          <button
            type="button"
            className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending}
            onClick={() =>
              act(
                () => createReminders(PAGI_MALAM),
                "Gagal menyimpan. Coba lagi.",
              )
            }
          >
            Tambah pengingat pagi dan malam
          </button>
        </section>
      ) : (
        <ul className="flex flex-col gap-3">
          {reminders.map((row) => {
            const enabled = optimistic[row.id] ?? row.enabled;
            const who = nickname(row.profile_id);
            return (
              <li key={row.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-h1 font-bold tabular-nums">
                      {clock(row.time_local)}
                    </p>
                    <h2
                      id={`${row.id}-label`}
                      className="text-title font-bold break-words"
                    >
                      {row.label}
                    </h2>
                    <p className="text-text-muted">
                      {daysText(row.days_of_week)}
                      {who && ` · ${who}`}
                    </p>
                  </div>
                  {/* Name "Aktif <label>": the visible word comes first (WCAG 2.5.3), the switch shows the state. */}
                  <label
                    htmlFor={`${row.id}-switch`}
                    className="flex min-h-12 shrink-0 items-center gap-3 font-semibold"
                  >
                    <span id={`${row.id}-on`}>Aktif</span>
                    <Switch
                      id={`${row.id}-switch`}
                      checked={enabled}
                      onCheckedChange={(value) => toggle(row, value)}
                      aria-labelledby={`${row.id}-on ${row.id}-label`}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ACTION}
                    onClick={() => setEditing(row)}
                  >
                    <PencilSimple size={20} weight="bold" aria-hidden="true" />
                    Ubah
                    <span className="sr-only"> pengingat {row.label}</span>
                  </button>
                  <button
                    type="button"
                    className={ACTION}
                    disabled={pending}
                    onClick={() => setTarget(row)}
                  >
                    <Trash size={20} weight="bold" aria-hidden="true" />
                    Hapus
                    <span className="sr-only"> pengingat {row.label}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <ReminderForm
          key={editing === "new" ? "new" : editing.id}
          reminderId={editing === "new" ? null : editing.id}
          initialValues={
            editing === "new"
              ? EMPTY_REMINDER
              : {
                  label: editing.label,
                  timeLocal: editing.time_local,
                  daysOfWeek: editing.days_of_week,
                  profileId: editing.profile_id,
                }
          }
          profiles={profiles}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={target !== null}
        title={`Hapus pengingat ${target?.label ?? ""}?`}
        confirmLabel="Hapus pengingat"
        onConfirm={() =>
          target &&
          act(() => deleteReminder(target.id), "Gagal menghapus. Coba lagi.")
        }
        onClose={() => setTarget(null)}
      />
    </>
  );
}
