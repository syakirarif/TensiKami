import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { expect, test } from "vitest";
import {
  registerFonts,
  reportDocument,
} from "@/components/export/report-document";
import { buildReport, type ReportReading } from "@/lib/report";

// T5.4: the real document renders with the real fonts. PDF_OUT=<file> keeps a copy to look at.
test("ReportDocument renders 90 days of readings into a PDF", async () => {
  registerFonts(resolve("public/fonts"));
  const start = Date.parse("2026-09-01T06:00:00+07:00");
  const readings: ReportReading[] = Array.from({ length: 180 }, (_, i) => ({
    measured_at: new Date(
      start + Math.floor(i / 2) * 86_400_000 + (i % 2) * 15 * 3_600_000,
    ).toISOString(),
    systolic: 118 + ((i * 7) % 45),
    diastolic: 72 + ((i * 5) % 28),
    pulse: 62 + (i % 20),
    period: i % 2 ? "malam" : "pagi",
    arm: i % 3 ? "kiri" : null,
    medication_timing: i % 4 === 0 ? "sebelum" : i % 4 === 1 ? "sesudah" : null,
    note: i % 9 === 0 ? "Pusing sedikit setelah bangun tidur, kopi pagi" : null,
  }));
  const report = buildReport({
    profile: {
      full_name: "Budi Santoso",
      sex: "L",
      birth_date: "1958-03-12",
      height_cm: 165,
      weight_kg: 70.5,
      weight_updated_at: "2026-11-03T02:00:00Z",
    },
    readings,
    from: "2026-09-01",
    to: "2026-11-29",
    timeZone: "Asia/Jakarta",
  });

  const pdf = await renderToBuffer(reportDocument(report));
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  // Page 1 is the summary; 180 table rows need more than one more page.
  const pages = pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;
  expect(pages).toBeGreaterThan(2);
  if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, pdf);
}, 30_000);
