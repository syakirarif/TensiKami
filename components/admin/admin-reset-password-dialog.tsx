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
import { adminResetPassword } from "@/lib/actions/admin";
import { adminResetPasswordSchema } from "@/lib/schemas";

// PRD §7 AdminResetPasswordDialog. Mounted only while open (keyed per account).
export function AdminResetPasswordDialog({
  user,
  onClose,
}: {
  user: { id: string; username: string; display_name: string };
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = {
      userId: user.id,
      tempPassword: String(new FormData(form).get("tempPassword") ?? ""),
    };
    const parsed = adminResetPasswordSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      form.querySelector<HTMLElement>('[name="tempPassword"]')?.focus();
      return;
    }
    setError(undefined);
    startTransition(async () => {
      setFailure(undefined);
      const result = await adminResetPassword(input).catch(() => ({
        error: "Gagal mereset password. Coba lagi.",
      }));
      if ("ok" in result) {
        toast.success(`Password sementara ${user.username} disimpan.`, {
          closeButton: true,
        });
        ref.current?.close();
      } else setFailure(result.error);
    });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-title font-bold break-words">
        Reset password {user.display_name}
      </h2>
      <p>
        Password lama {user.username} langsung tidak berlaku. Berikan password
        sementara ini kepadanya.
      </p>
      <form
        onSubmit={save}
        method="post"
        noValidate
        className="flex flex-col gap-5"
      >
        <TempPasswordField
          id="resetTempPassword"
          error={error}
          onChange={() => setError(undefined)}
        />

        <div role="alert" className="empty:hidden">
          {failure && <FieldError id="reset-password-error" text={failure} />}
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending}
          >
            {pending ? "Menyimpan…" : "Simpan password sementara"}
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
