"use client";

import { useId, useRef } from "react";
import { IGD_WARNING_TEXT, IGD_WARNING_TITLE, isVeryHigh } from "@/lib/bp";
import type { ReadingInput } from "@/lib/schemas";

// PRD §6: after a very high save the warning comes before leaving the page, on Catat and on edit.
export function useIgdWarning() {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const after = useRef<() => void>(null);

  const warnThen = (input: ReadingInput, next: () => void) => {
    if (!isVeryHigh(Number(input.systolic), Number(input.diastolic)))
      return next();
    after.current = next;
    ref.current?.showModal();
  };

  const dialog = (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={() => after.current?.()}
    >
      <h2 id={titleId} className="text-title font-bold">
        {IGD_WARNING_TITLE}
      </h2>
      <p>{IGD_WARNING_TEXT}</p>
      <form method="dialog">
        <button className="btn btn-primary w-full">Mengerti</button>
      </form>
    </dialog>
  );

  return { dialog, warnThen };
}
