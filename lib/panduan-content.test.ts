import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BP_CATEGORY_LABELS,
  bpCategory,
  HOME_BP_NOT_ENOUGH_TEXT,
  HOME_BP_STATUS_TEXT,
  IGD_WARNING_TEXT,
} from "@/lib/bp";
import * as content from "@/lib/panduan-content";
import {
  CARA_PAKAI,
  CATEGORY_ROWS,
  formatRange,
  GUIDE_PARTS,
  MEASUREMENT_STEPS,
  RUJUKAN,
} from "@/lib/panduan-content";

const textOf = (topic: (typeof RUJUKAN)[number]) =>
  topic.body.flatMap((block) =>
    typeof block === "string" ? [block] : "list" in block ? block.list : [],
  );
const topic = (id: string) => RUJUKAN.find((t) => t.id === id)!;

describe("category table (US12: same as the chip)", () => {
  it("has one row per category, in order, named by BP_CATEGORY_LABELS", () => {
    expect(CATEGORY_ROWS.map((row) => row.category)).toEqual(
      Object.keys(BP_CATEGORY_LABELS),
    );
  });

  // Each bound, with the other number low, lands in the row's own category through bpCategory().
  it.each(CATEGORY_ROWS)("$category row agrees with bpCategory()", (row) => {
    const { category, systolic, diastolic } = row;
    for (const sys of [systolic.min, systolic.max])
      if (sys !== null) expect(bpCategory(sys, 60)).toBe(category);
    for (const dia of [diastolic.min, diastolic.max])
      if (dia !== null) expect(bpCategory(100, dia)).toBe(category);
    // Rows meet: one below a row's lower bound is the row before it.
    if (systolic.min !== null)
      expect(bpCategory(systolic.min - 1, 60)).not.toBe(category);
    if (diastolic.min !== null)
      expect(bpCategory(100, diastolic.min - 1)).not.toBe(category);
  });

  it("formats bounds the way the table shows them", () => {
    expect(formatRange({ min: null, max: 119 })).toBe("< 120");
    expect(formatRange({ min: 120, max: 139 })).toBe("120–139");
    expect(formatRange({ min: 160, max: null })).toBe("≥ 160");
  });

  it("explains why 115/75 is already Meningkat", () => {
    expect(bpCategory(115, 75)).toBe("meningkat");
    expect(textOf(topic("kategori")).join(" ")).toContain("115/75");
  });
});

describe("tensi rumah topic (US12)", () => {
  const text = () => textOf(topic("tensi-rumah")).join(" ");

  it("states 135/85, morning and evening apart, first day dropped, 3 and 7 days", () => {
    for (const part of [
      "135/85",
      "pagi dan malam",
      "hari pertama",
      "3 hari",
      "7 hari",
    ])
      expect(text()).toContain(part);
  });

  it("uses the HomeBpCard status sentences themselves", () => {
    const list = topic("tensi-rumah").body.find(
      (block) => typeof block === "object" && "list" in block,
    );
    expect(list).toEqual({ list: Object.values(HOME_BP_STATUS_TEXT) });
    expect(text()).toContain(HOME_BP_NOT_ENOUGH_TEXT);
  });
});

describe("one source for the measuring checklist (US12)", () => {
  it("cara-ukur lists MEASUREMENT_STEPS as the same array", () => {
    const list = topic("cara-ukur").body.find(
      (block) => typeof block === "object" && "list" in block,
    );
    expect(list && "list" in list && list.list).toBe(MEASUREMENT_STEPS);
  });

  it("MeasurementGuide imports it and keeps no copy", () => {
    const guide = readFileSync(
      "components/readings/measurement-guide.tsx",
      "utf8",
    );
    expect(guide).toContain("MEASUREMENT_STEPS");
    expect(guide).toMatch(/from "@\/lib\/panduan-content"/);
    expect(guide).not.toContain(MEASUREMENT_STEPS[0]);
  });
});

describe("kapan ke dokter (US12)", () => {
  it("repeats the IGD warning text word for word", () => {
    expect(textOf(topic("kapan-ke-dokter"))).toContain(IGD_WARNING_TEXT);
  });
});

describe("topics and sources (US12)", () => {
  it("has the PRD topic ids in both parts, in order", () => {
    expect(GUIDE_PARTS.map((part) => [part.id, part.title])).toEqual([
      ["cara-pakai", "Cara pakai TensiKami"],
      ["konsensus", "Rujukan klinis"],
    ]);
    expect(RUJUKAN.map((t) => t.id)).toEqual([
      "tentang-konsensus",
      "kategori",
      "tensi-rumah",
      "cara-ukur",
      "gaya-hidup",
      "kapan-ke-dokter",
      "batasan",
    ]);
    expect(CARA_PAKAI).toHaveLength(7);
  });

  it("every id is unique", () => {
    const ids = [
      ...GUIDE_PARTS.map((p) => p.id),
      ...CARA_PAKAI.map((t) => t.id),
      ...RUJUKAN.map((t) => t.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(RUJUKAN)("$id names a document, chapter or table, and page", (t) => {
    expect(t.sources.length).toBeGreaterThan(0);
    for (const source of t.sources) {
      expect(source.dokumen.trim()).not.toBe("");
      expect(source.bab.trim()).not.toBe("");
      expect(source.halaman).toMatch(/^\d+(–\d+)?$/);
    }
  });

  it.each(CARA_PAKAI)("$id has at most 5 sentences (PRD §6)", (t) => {
    const prose = t.body.filter((b) => typeof b === "string").join(" ");
    expect(prose.split(/(?<=[.!?])\s+/).length).toBeLessThanOrEqual(5);
  });
});

// PRD §13 US12: no drug name or class, no dose, no "Anda hipertensi". The plain word "obat" is allowed.
const FORBIDDEN = [
  /amlodipin|nifedipin|diltiazem|verapamil|kaptopril|captopril|lisinopril|enalapril|ramipril|perindopril/i,
  /valsartan|losartan|kandesartan|candesartan|telmisartan|irbesartan|olmesartan/i,
  /hidroklorotiazid|hydrochlorothiazide|\bHCT\b|furosemid|spironolakton|indapamid|klortalidon/i,
  /bisoprolol|propranolol|atenolol|metoprolol|karvedilol|klonidin|metildopa|doksazosin/i,
  /fenilefrin|pseudoefedrin|aspirin|ibuprofen|\bNSAID|\bOAINS/i,
  /ACE ?inhibitor|\bACEi\b|\bARB\b|\bCCB\b|beta ?blocker|penyekat|penghambat|antagonis|diuretik|tiazid|antihipertensi/i,
  /\d\s?mg\b/i,
  /\b(anda|kamu) (menderita |mengidap |terkena )?hipertensi/i,
  // R-02: no em dash.
  /—/,
];
const forbiddenIn = (text: string) =>
  FORBIDDEN.filter((pattern) => pattern.test(text)).map(String);

describe("forbidden words (US12)", () => {
  it("the check catches a drug, a dose and a diagnosis", () => {
    expect(forbiddenIn("Minum amlodipin 5 mg.")).toHaveLength(2);
    expect(forbiddenIn("Anda hipertensi.")).toHaveLength(1);
  });

  it("the plain word obat passes", () => {
    expect(
      forbiddenIn("Ukur sebelum minum obat. Obat dan dosis tidak dibahas."),
    ).toEqual([]);
  });

  it("neither the source file nor the exported text contains any", () => {
    const source = readFileSync("lib/panduan-content.ts", "utf8");
    expect(forbiddenIn(source)).toEqual([]);
    expect(forbiddenIn(JSON.stringify(content))).toEqual([]);
  });
});
