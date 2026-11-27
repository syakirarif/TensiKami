"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

// D13: native modal dialog. The browser gives Escape, focus containment and focus return.
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
        onClose();
        if (confirmed) onConfirm();
      }}
    >
      <h2 id={titleId} className="text-title font-bold">
        {title}
      </h2>
      {body}
      <form method="dialog" className="flex flex-col gap-3">
        {/* First in order, so showModal() focuses the safe action. */}
        <button value="cancel" className="btn btn-secondary w-full">
          Batal
        </button>
        <button value="confirm" className="btn btn-primary w-full">
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
