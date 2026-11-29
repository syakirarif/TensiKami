"use client";

import { Info } from "@phosphor-icons/react";
import { useId } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { BP_CATEGORY_LABELS, type BpCategory, bpCategory } from "@/lib/bp";

// DESIGN.md bagian 5 fills; text on every fill is `on-cat` (4.5:1 in both themes).
const FILLS: Record<BpCategory, string> = {
  normal: "bg-cat-normal",
  meningkat: "bg-cat-meningkat",
  "derajat-1": "bg-cat-derajat-1",
  "derajat-2": "bg-cat-derajat-2",
};

// D14: a Popover, not a Tooltip, because a tooltip never opens on touch.
export function BpCategoryChip({
  systolic,
  diastolic,
}: {
  systolic: number;
  diastolic: number;
}) {
  const category = bpCategory(systolic, diastolic);
  const triggerId = useId();
  return (
    <Popover>
      <PopoverTrigger
        id={triggerId}
        className={`inline-flex min-h-12 items-center gap-2 rounded-full px-4 py-2 text-left font-semibold text-on-cat underline-offset-4 hover:underline active:underline aria-expanded:underline ${FILLS[category]}`}
      >
        <span className="sr-only">Kategori: </span>
        {BP_CATEGORY_LABELS[category]}
        <Info size={20} weight="bold" aria-hidden="true" className="shrink-0" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={16}
        aria-labelledby={triggerId}
      >
        {category === "meningkat" && (
          <p className="mb-2">
            Tekanan darah di atas normal, belum termasuk hipertensi. Terus
            pantau dan jaga pola hidup.
          </p>
        )}
        <p>
          Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan
          diagnosis.
        </p>
      </PopoverContent>
    </Popover>
  );
}
