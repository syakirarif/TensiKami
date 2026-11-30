"use client";

import {
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { TempPasswordField } from "@/components/admin/temp-password-field";
import { FieldError } from "@/components/ui/field-error";
import { adminCreateUser } from "@/lib/actions/admin";
import {
  type AdminCreateUserInput,
  adminCreateUserSchema,
} from "@/lib/schemas";

type Field = keyof AdminCreateUserInput;
const ORDER: Field[] = ["username", "displayName", "tempPassword"];

// PRD §7 AdminCreateUserForm. Mounted only while open, so every open starts empty.
export function AdminCreateUserForm({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  // Plan 5.4: validate on submit, focus the first invalid field. The action parses again.
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input: AdminCreateUserInput = {
      username: String(data.get("username") ?? ""),
      displayName: String(data.get("displayName") ?? ""),
      tempPassword: String(data.get("tempPassword") ?? ""),
    };
    const parsed = adminCreateUserSchema.safeParse(input);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues)
        next[issue.path[0] as Field] ??= issue.message;
      setErrors(next);
      const first = ORDER.find((field) => next[field]);
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      setFailure(undefined);
      const result = await adminCreateUser(input).catch(() => ({
        error: "Gagal membuat akun. Coba lagi.",
      }));
      if ("ok" in result) {
        toast.success(`Akun ${parsed.data.username} dibuat.`, {
          closeButton: true,
        });
        ref.current?.close();
        return;
      }
      if (result.error === "Username sudah dipakai.") {
        setErrors({ username: result.error });
        form.querySelector<HTMLElement>('[name="username"]')?.focus();
      } else setFailure(result.error);
    });
  };

  const clear = (field: Field) =>
    errors[field] && setErrors((all) => ({ ...all, [field]: undefined }));
  const invalid = (field: Field, hint?: string) => {
    const ids = [hint, errors[field] && `${field}-error`].filter(Boolean);
    return {
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": ids.join(" ") || undefined,
    };
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-title font-bold">
        Buat akun
      </h2>
      <form
        onSubmit={save}
        method="post"
        noValidate
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="username" className="font-semibold">
            Username
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            maxLength={20}
            className="input"
            onChange={() => clear("username")}
            {...invalid("username", "username-hint")}
          />
          <p id="username-hint" className="text-text-muted">
            3 sampai 20 karakter: huruf kecil, angka, atau _. Dipakai untuk
            masuk.
          </p>
          {errors.username && (
            <FieldError id="username-error" text={errors.username} />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="displayName" className="font-semibold">
            Nama tampilan
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="off"
            required
            maxLength={30}
            className="input"
            onChange={() => clear("displayName")}
            {...invalid("displayName", "displayName-hint")}
          />
          <p id="displayName-hint" className="text-text-muted">
            Juga menjadi nama profil pertama akun ini.
          </p>
          {errors.displayName && (
            <FieldError id="displayName-error" text={errors.displayName} />
          )}
        </div>

        <TempPasswordField
          id="tempPassword"
          error={errors.tempPassword}
          onChange={() => clear("tempPassword")}
        />

        <div role="alert" className="empty:hidden">
          {failure && <FieldError id="create-user-error" text={failure} />}
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending}
          >
            {pending ? "Menyimpan…" : "Buat akun"}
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
