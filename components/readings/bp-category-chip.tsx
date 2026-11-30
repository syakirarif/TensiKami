"use client";

import { Info } from "@phosphor-icons/react";
import { useId } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { GuideLink } from "@/components/panduan/guide-link";
import { CATEGORY_FILLS } from "@/components/readings/category-fills";
import { BP_CATEGORY_LABELS, bpCategory } from "@/lib/bp";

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
        className={`inline-flex min-h-12 items-center gap-2 rounded-full px-4 py-2 text-left font-semibold text-on-cat underline-offset-4 hover:underline active:underline aria-expanded:underline ${CATEGORY_FILLS[category]}`}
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
        <GuideLink id="kategori" topic="kategori tekanan darah" />
      </PopoverContent>
    </Popover>
  );
}
