export const PERIODS = ["pagi", "malam", "lainnya"] as const;
export type Period = (typeof PERIODS)[number];

export type BpCategory = "normal" | "normal-tinggi" | "derajat-1" | "derajat-2";

// PRD §6 Tabel 1 wording. A category is always written out, never shown by color alone.
export const BP_CATEGORY_LABELS: Record<BpCategory, string> = {
  normal: "Normal",
  "normal-tinggi": "Normal-tinggi",
  "derajat-1": "Hipertensi derajat 1",
  "derajat-2": "Hipertensi derajat 2",
};

// PRD §6, Tabel 1 PERHI 2021: the worse of SYS and DIA decides.
export function bpCategory(systolic: number, diastolic: number): BpCategory {
  if (systolic >= 160 || diastolic >= 100) return "derajat-2";
  if (systolic >= 140 || diastolic >= 90) return "derajat-1";
  if (systolic >= 130 || diastolic >= 85) return "normal-tinggi";
  return "normal";
}

// PRD §6: the after-save IGD warning threshold.
export function isVeryHigh(systolic: number, diastolic: number): boolean {
  return systolic >= 180 || diastolic >= 110;
}

// PRD §8: 03.00-11.59 pagi, 17.00-02.59 malam, otherwise lainnya. Every boundary is on the hour.
export function defaultPeriod(hour: number): Period {
  if (hour >= 3 && hour < 12) return "pagi";
  if (hour >= 17 || hour < 3) return "malam";
  return "lainnya";
}
