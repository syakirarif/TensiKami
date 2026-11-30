import type { BpCategory } from "@/lib/bp";

// DESIGN.md bagian 5 fills; text on every fill is `on-cat` (4.5:1 in both themes).
// Plain module (no "use client") so the chip and the Panduan table share it.
export const CATEGORY_FILLS: Record<BpCategory, string> = {
  normal: "bg-cat-normal",
  meningkat: "bg-cat-meningkat",
  "derajat-1": "bg-cat-derajat-1",
  "derajat-2": "bg-cat-derajat-2",
};
