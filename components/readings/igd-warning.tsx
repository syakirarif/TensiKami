"use client";

import { useId, useRef } from "react";
import { isVeryHigh } from "@/lib/bp";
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
        Tensi sangat tinggi.
      </h2>
      <p>
        Ukur ulang setelah 5 menit duduk tenang. Jika tetap tinggi atau ada
        nyeri dada, sesak, sakit kepala hebat, atau lemah sebelah badan, segera
        ke IGD.
      </p>
      <form method="dialog">
        <button className="btn btn-primary w-full">Mengerti</button>
      </form>
    </dialog>
  );

  return { dialog, warnThen };
}
