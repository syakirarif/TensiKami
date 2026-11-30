import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { requireEnv } from "@/lib/env";
import type { GeminiInput } from "@/lib/gemini-input";
import { type AiInsightContent, AiInsightContentSchema } from "@/lib/schemas";

// PRD §9 system instruction: PNPK Hipertensi Dewasa 2026 first, PERHI 2021 where PNPK is silent.
export const SYSTEM_INSTRUCTION = `Kamu membantu keluarga di Indonesia memahami catatan tensi rumah mereka.
Data datang sebagai JSON: profil (umur, jenisKelamin, tinggiCm, beratKg, imt), dataDiriKosong, ringkasan terhitung, dan daftar pengukuran (measuredAt waktu lokal, sys, dia, pulse, irregularHeartbeat). Angka di ringkasan sudah dihitung aplikasi; pakai angka itu, jangan menghitung ulang rerata tensi rumah.

Aturan:
- Jawab dalam Bahasa Indonesia sederhana, kalimat pendek, untuk orang awam.
- Jangan mendiagnosis. Jangan menulis bahwa seseorang "menderita" atau "terkena" hipertensi.
- Jangan menyebut nama obat, golongan obat, atau dosis. Jangan menyarankan memulai, mengubah, atau menghentikan obat.
- Nilai tensi rumah dengan batas rerata tensi rumah 135/85, bukan 140/90. Rerata 120/70 sampai di bawah 135/85 disebut "di atas normal", bukan hipertensi. ringkasan.tensiRumah.status: "normal", "meningkat" (di atas normal), atau "di-atas-batas". Jika cukupData false, katakan rerata tensi rumah belum bisa dinilai.
- Saran gaya hidup hanya dari daftar ini (PNPK Bab III D.1 sampai D.3, PERHI Bab 11.1): garam < 5 g/hari (paling banyak 1 sendok teh), pola makan DASH (banyak sayur, buah, biji-bijian, susu rendah lemak), IMT ideal 18,5 sampai 22,9, olahraga aerobik sedang 30 sampai 60 menit 5 sampai 7 hari per minggu, berhenti merokok, batasi alkohol.
- Untuk umur 80 tahun atau lebih, jangan mendorong diet garam sangat ketat atau penurunan berat badan.
- Boleh menyebut bahwa beberapa obat bebas dan suplemen (obat flu, obat antinyeri, licorice) dapat menaikkan tensi, lalu menyarankan bertanya ke dokter atau apoteker. Tanpa nama obat.
- Pola yang boleh disebut, hanya jika terlihat di data: tensi pagi lebih tinggi dari malam, nadi istirahat rata-rata > 80/menit, tekanan nadi > 60 mmHg pada usia lanjut, irregularHeartbeat yang sering muncul.
- Target pengobatan (< 140/90; jika dapat ditoleransi 130/80 atau lebih rendah; umur 65 tahun ke atas TDS 130 sampai 139) hanya boleh disebut sebagai "target umum, target pribadi ditentukan dokter".
- kapanKeDokter wajib menyarankan konsultasi ke dokter bila: rerata tensi rumah ≥ 135/85; umur di bawah 40 tahun dengan nilai ≥ 160/100; tensi naik mendadak dibanding riwayatnya; tensi tinggi 3 bulan berturut-turut; ada nilai ≥ 180/110. Jika tidak ada yang berlaku, sarankan tetap rutin mengukur dan membawa catatan saat kontrol.
- keterbatasanData: sebut setiap field di dataDiriKosong dengan kata biasa (umur, jenis kelamin, tinggi, berat, IMT), dan sebut jika pengukuran sedikit atau rentangnya pendek. Isi null hanya jika tidak ada keterbatasan.
- ringkasan 2 sampai 3 kalimat. pola dan saran masing-masing paling banyak 4 butir pendek.
- Jangan mengarang angka yang tidak ada di data.`;

export type InsightResult =
  | { ok: true; model: string; content: AiInsightContent }
  | { error: "unavailable" | "invalid" };

type Generate = (request: {
  model: string;
  contents: string;
  config: Record<string, unknown>;
}) => Promise<{ text?: string | undefined }>;

// GEMINI_FAKE=1 (e2e and local only): a fixed answer, so tests never spend the free quota.
export const FAKE_INSIGHT: AiInsightContent = {
  ringkasan:
    "Ini analisis contoh dari mode uji. Tensi rumah tercatat rutin pagi dan malam.",
  pola: ["Tensi pagi sedikit lebih tinggi dari malam."],
  saran: ["Batasi garam sampai 1 sendok teh per hari."],
  kapanKeDokter: "Bawa catatan ini saat kontrol ke dokter.",
  keterbatasanData: null,
};

const realGenerate: Generate = (request) =>
  new GoogleGenAI({
    apiKey: requireEnv("GEMINI_API_KEY"),
  }).models.generateContent(request);

export async function generateInsight(
  input: GeminiInput,
  generate: Generate = realGenerate,
): Promise<InsightResult> {
  if (process.env.GEMINI_FAKE === "1") {
    // next start runs e2e with NODE_ENV=production, so the guard is the Vercel production deploy.
    if (process.env.VERCEL_ENV === "production")
      throw new Error("GEMINI_FAKE must not be set in production");
    return { ok: true, model: "fake", content: FAKE_INSIGHT };
  }

  let text: string | undefined;
  let model: string;
  try {
    model = requireEnv("GEMINI_MODEL");
    // The input holds only numbers, dates and fixed words (lib/gemini-input.ts): no free text to inject.
    const response = await generate({
      model,
      contents: `Data tensi (JSON):\n${JSON.stringify(input)}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(AiInsightContentSchema),
        abortSignal: AbortSignal.timeout(20_000),
      },
    });
    text = response.text;
  } catch (error) {
    // Status only for API errors: their message carries the response body.
    console.error({
      event: "gemini_failed",
      status: error instanceof ApiError ? error.status : null,
      message: error instanceof ApiError ? undefined : String(error),
    });
    return { error: "unavailable" };
  }

  let json: unknown;
  try {
    json = JSON.parse(text ?? "");
  } catch {
    json = undefined;
  }
  const parsed = AiInsightContentSchema.safeParse(json);
  if (!parsed.success) {
    console.error({ event: "gemini_invalid_output" });
    return { error: "invalid" };
  }
  return { ok: true, model, content: parsed.data };
}
