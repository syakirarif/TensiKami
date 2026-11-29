"use client";

import {
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { OfflineBanner, useOnline } from "@/components/shell/offline-banner";
import { FieldError } from "@/components/ui/field-error";
import { createReminders, updateReminder } from "@/lib/actions/reminders";
import { type ReminderInput, reminderSchema } from "@/lib/schemas";

// Monday first, the order an Indonesian calendar reads; values stay 0 = Minggu (PRD §8).
export const DAYS = [
  { value: 1, name: "Senin", short: "Sen" },
  { value: 2, name: "Selasa", short: "Sel" },
  { value: 3, name: "Rabu", short: "Rab" },
  { value: 4, name: "Kamis", short: "Kam" },
  { value: 5, name: "Jumat", short: "Jum" },
  { value: 6, name: "Sabtu", short: "Sab" },
  { value: 0, name: "Minggu", short: "Min" },
] as const;

export const EMPTY_REMINDER: ReminderInput = {
  label: "",
  timeLocal: "",
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  profileId: null,
};

type Field = "label" | "timeLocal" | "daysOfWeek" | "profileId";

const CHOICE =
  "flex min-h-12 items-center gap-3 rounded-md border-[1.5px] border-border-strong px-4 py-2 hover:bg-bg has-checked:border-2 has-checked:border-primary";

// Mounted only while open (the parent keys it per reminder), so every open starts from the saved values.
export function ReminderForm({
  reminderId,
  initialValues,
  profiles,
  onClose,
}: {
  // null adds a new reminder.
  reminderId: string | null;
  initialValues: ReminderInput;
  profiles: { id: string; nickname: string }[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const online = useOnline();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const read = (form: HTMLFormElement): ReminderInput => {
    const data = new FormData(form);
    return {
      label: String(data.get("label") ?? ""),
      timeLocal: String(data.get("timeLocal") ?? ""),
      daysOfWeek: data.getAll("daysOfWeek").map(Number),
      profileId: String(data.get("profileId") ?? ""),
    };
  };

  // Plan 5.4: validate on submit, focus the first invalid field. The action parses the input again.
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = read(form);
    const parsed = reminderSchema.safeParse(input);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]) as Field;
        next[field] ??= issue.message;
      }
      setErrors(next);
      const first = (["label", "timeLocal", "daysOfWeek"] as const).find(
        (field) => next[field],
      );
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      setFailure(undefined);
      let result: Awaited<ReturnType<typeof createReminders>>;
      try {
        result = reminderId
          ? await updateReminder(reminderId, input)
          : await createReminders([input]);
      } catch {
        result = { error: "Gagal menyimpan. Coba lagi." };
      }
      if ("ok" in result) ref.current?.close();
      else setFailure(result.error);
    });
  };

  const clear = (field: Field) =>
    errors[field] && setErrors((all) => ({ ...all, [field]: undefined }));
  const invalid = (field: Field) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });
  const fieldError = (field: Field) =>
    errors[field] && <FieldError id={`${field}-error`} text={errors[field]} />;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-title font-bold">
        {reminderId ? "Ubah pengingat" : "Tambah pengingat"}
      </h2>
      <form
        onSubmit={save}
        method="post"
        noValidate
        className="flex flex-col gap-5"
      >
        <OfflineBanner />
        <div className="flex flex-col gap-2">
          <label htmlFor="label" className="font-semibold">
            Label
          </label>
          <input
            id="label"
            name="label"
            type="text"
            autoComplete="off"
            required
            maxLength={40}
            defaultValue={initialValues.label}
            className="input"
            onChange={() => clear("label")}
            {...invalid("label")}
          />
          {fieldError("label")}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="timeLocal" className="font-semibold">
            Jam
          </label>
          <input
            id="timeLocal"
            name="timeLocal"
            type="time"
            required
            defaultValue={initialValues.timeLocal}
            className="input max-w-48 tabular-nums"
            onChange={() => clear("timeLocal")}
            {...invalid("timeLocal")}
          />
          {fieldError("timeLocal")}
        </div>

        <fieldset {...invalid("daysOfWeek")}>
          <legend className="mb-2 font-semibold">Hari</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {DAYS.map((day) => (
              <label key={day.value} className={CHOICE}>
                <input
                  type="checkbox"
                  name="daysOfWeek"
                  value={day.value}
                  defaultChecked={initialValues.daysOfWeek.includes(day.value)}
                  className="size-5 shrink-0 accent-primary"
                  onChange={() => clear("daysOfWeek")}
                />
                {day.name}
              </label>
            ))}
          </div>
          <div className="mt-2 empty:hidden">{fieldError("daysOfWeek")}</div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="profileId" className="font-semibold">
            Profil (opsional)
          </label>
          <select
            id="profileId"
            name="profileId"
            defaultValue={initialValues.profileId ?? ""}
            aria-describedby="profileId-hint"
            className="input"
          >
            <option value="">Tanpa profil</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.nickname}
              </option>
            ))}
          </select>
          <p id="profileId-hint" className="text-text-muted">
            Jika dipilih, notifikasi menyebut nama profil dan membuka Catat
            untuk profil itu.
          </p>
        </div>

        <div role="alert" className="empty:hidden">
          {failure && <FieldError id="reminder-save-error" text={failure} />}
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending || !online}
          >
            {pending ? "Menyimpan…" : "Simpan pengingat"}
          </button>
          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={() => ref.current?.close()}
          >
            Batal
          </button>
        </div>
      </form>
    </dialog>
  );
}
