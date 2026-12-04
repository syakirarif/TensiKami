"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FieldError } from "@/components/ui/field-error";
import { changePassword } from "@/lib/actions/auth";
import { type ChangePasswordInput, changePasswordSchema } from "@/lib/schemas";

const EMPTY: ChangePasswordInput = { current: "", next: "", confirm: "" };
const WRONG_CURRENT = "Password lama salah.";

// PRD §7 ChangePasswordForm. "required" is the forced step after a temporary password: on success
// it goes to Beranda. "normal" sits on Pengaturan and stays there.
export function ChangePasswordForm({ mode }: { mode: "required" | "normal" }) {
  const id = useId();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setServerError(null);
      const result = await changePassword(values).catch(() => ({
        error: "Gagal mengganti password. Coba lagi.",
      }));
      if ("ok" in result) {
        if (mode === "required") {
          // Inside the transition, so the button stays "Menyimpan…" until Beranda shows.
          router.replace("/");
          return;
        }
        reset(EMPTY);
        toast.success("Password diganti.", { closeButton: true });
        return;
      }
      setServerError(result.error);
      setFocus(result.error === WRONG_CURRENT ? "current" : "next");
    }),
  );

  const field = (
    name: keyof ChangePasswordInput,
    label: string,
    autoComplete: "current-password" | "new-password",
    hint?: string,
  ) => {
    const error = errors[name]?.message;
    const describedBy = [
      hint && `${id}-${name}-hint`,
      error && `${id}-${name}-error`,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-${name}`} className="font-semibold">
          {label}
        </label>
        <input
          id={`${id}-${name}`}
          type="password"
          autoComplete={autoComplete}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className="input"
          {...register(name)}
        />
        {hint && (
          <p id={`${id}-${name}-hint`} className="text-text-muted">
            {hint}
          </p>
        )}
        {error && <FieldError id={`${id}-${name}-error`} text={error} />}
      </div>
    );
  };

  return (
    // method="post": a submit before hydration must not put the passwords in the URL.
    <form
      onSubmit={onSubmit}
      method="post"
      noValidate
      className="flex flex-col gap-5"
    >
      {field("current", "Password lama", "current-password")}
      {field("next", "Password baru", "new-password", "Minimal 8 karakter.")}
      {field("confirm", "Ulangi password baru", "new-password")}

      <div role="alert" className="empty:hidden">
        {serverError && (
          <FieldError id={`${id}-server-error`} text={serverError} />
        )}
      </div>

      <button
        type="submit"
        className="btn btn-primary w-full"
        disabled={pending}
      >
        {pending ? "Menyimpan…" : "Simpan password baru"}
      </button>
    </form>
  );
}
