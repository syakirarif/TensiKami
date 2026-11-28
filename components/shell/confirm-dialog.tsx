"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

// D13: native modal dialog. The browser gives Escape, focus containment and focus return.
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  typeToConfirm,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  // PRD §6 hapus profil: confirm stays disabled until this exact text is typed. onConfirm gets
  // the typed text so the server can check it again.
  typeToConfirm?: string;
  onConfirm: (typed: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const typedId = useId();
  const [typed, setTyped] = useState("");
  const typedOk = typeToConfirm === undefined || typed.trim() === typeToConfirm;

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={(event) => {
        const dialog = event.currentTarget;
        const confirmed = dialog.returnValue === "confirm";
        // Escape sets no value and browsers differ on clearing the last one.
        dialog.returnValue = "";
        const text = typed;
        setTyped("");
        onClose();
        if (confirmed && typedOk) onConfirm(text);
      }}
    >
      <h2 id={titleId} className="text-title font-bold">
        {title}
      </h2>
      {body}
      {/* Outside the form: Enter here must not submit, since the form's first button is Batal.
          First in order, so showModal() focuses it; confirm stays disabled until the text matches. */}
      {typeToConfirm !== undefined && (
        <div className="flex flex-col gap-2">
          <label htmlFor={typedId} className="font-semibold">
            Ketik {typeToConfirm} untuk menghapus
          </label>
          <input
            id={typedId}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="input"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
      )}
      <form method="dialog" className="flex flex-col gap-3">
        {/* First in order, so showModal() focuses the safe action. */}
        <button value="cancel" className="btn btn-secondary w-full">
          Batal
        </button>
        <button
          value="confirm"
          disabled={!typedOk}
          className="btn btn-primary w-full"
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
