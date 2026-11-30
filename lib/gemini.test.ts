import { ApiError } from "@google/genai";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";
import {
  FAKE_INSIGHT,
  generateInsight,
  SYSTEM_INSTRUCTION,
} from "@/lib/gemini";
import { buildGeminiInput } from "@/lib/gemini-input";
import { AiInsightContentSchema } from "@/lib/schemas";

const input = buildGeminiInput({
  profile: {
    full_name: "Budi",
    nickname: "Bapak",
    sex: "L",
    birth_date: "1958-03-12",
    height_cm: 165,
    weight_kg: 70,
  },
  readings: [],
  timeZone: "Asia/Jakarta",
  today: "2026-11-29",
  from: "2026-11-23",
  to: "2026-11-29",
});

const valid = {
  ringkasan: "Tensi rumah rata-rata 133/84.",
  pola: ["Pagi lebih tinggi dari malam."],
  saran: ["Kurangi garam."],
  kapanKeDokter: "Bawa data ini ke dokter.",
  keterbatasanData: null,
};

const answering = (text: string | undefined) => vi.fn(async () => ({ text }));

beforeEach(() => {
  vi.stubEnv("GEMINI_MODEL", "gemini-test-flash");
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("GEMINI_FAKE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("generateInsight", () => {
  test("asks GEMINI_MODEL for JSON in the AiInsightContent schema, with a 20 s timeout", async () => {
    const generate = answering(JSON.stringify(valid));
    expect(await generateInsight(input, generate)).toEqual({
      ok: true,
      model: "gemini-test-flash",
      content: valid,
    });
    const [request] = generate.mock.calls[0] as unknown as [
      {
        model: string;
        contents: string;
        config: Record<string, unknown> & { abortSignal: AbortSignal };
      },
    ];
    expect(request.model).toBe("gemini-test-flash");
    expect(request.contents).toContain(JSON.stringify(input));
    expect(request.config).toMatchObject({
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(AiInsightContentSchema),
    });
    expect(request.config.abortSignal).toBeInstanceOf(AbortSignal);
  });

  test.each([
    ["not JSON", "Maaf, saya tidak bisa."],
    ["empty", undefined],
    ["missing a field", JSON.stringify({ ...valid, saran: undefined })],
    ["a wrong type", JSON.stringify({ ...valid, pola: "naik" })],
    [
      "text past the limit",
      JSON.stringify({ ...valid, ringkasan: "a".repeat(601) }),
    ],
  ])("output that is %s is invalid (PRD §13 US6)", async (_, text) => {
    expect(await generateInsight(input, answering(text))).toEqual({
      error: "invalid",
    });
  });

  test.each([
    ["a quota error", new ApiError({ message: "quota", status: 429 })],
    ["a timeout", new DOMException("timeout", "TimeoutError")],
  ])("%s means unavailable", async (_, error) => {
    const generate = vi.fn(async () => {
      throw error;
    });
    expect(await generateInsight(input, generate)).toEqual({
      error: "unavailable",
    });
  });

  test("a missing GEMINI_MODEL means unavailable, not a crash", async () => {
    vi.stubEnv("GEMINI_MODEL", "");
    expect(await generateInsight(input, answering("{}"))).toEqual({
      error: "unavailable",
    });
  });

  test("GEMINI_FAKE=1 answers a fixed, valid insight without calling Gemini", async () => {
    vi.stubEnv("GEMINI_FAKE", "1");
    const generate = answering("{}");
    expect(await generateInsight(input, generate)).toEqual({
      ok: true,
      model: "fake",
      content: FAKE_INSIGHT,
    });
    expect(generate).not.toHaveBeenCalled();
    expect(AiInsightContentSchema.parse(FAKE_INSIGHT)).toEqual(FAKE_INSIGHT);
  });

  test("GEMINI_FAKE=1 throws on the Vercel production deploy", async () => {
    vi.stubEnv("GEMINI_FAKE", "1");
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(generateInsight(input, answering("{}"))).rejects.toThrow(
      /GEMINI_FAKE/,
    );
  });
});

describe("SYSTEM_INSTRUCTION carries every rule of PRD §9", () => {
  test.each([
    ["plain Indonesian", "Bahasa Indonesia sederhana"],
    ["no diagnosis", "Jangan mendiagnosis"],
    ["no drug names, classes or doses", "nama obat, golongan obat, atau dosis"],
    ["home line 135/85, not 140/90", "135/85, bukan 140/90"],
    ["above normal is not hypertension", "di atas normal"],
    ["salt", "< 5 g/hari"],
    ["DASH", "DASH"],
    ["BMI", "18,5 sampai 22,9"],
    ["exercise", "30 sampai 60 menit"],
    ["smoking", "berhenti merokok"],
    ["alcohol", "alkohol"],
    ["80 and over", "80 tahun"],
    ["OTC drugs and supplements", "licorice"],
    ["morning pattern", "pagi lebih tinggi dari malam"],
    ["pulse over 80", "80/menit"],
    ["pulse pressure over 60", "60 mmHg"],
    ["general target only", "target umum, target pribadi ditentukan dokter"],
    ["doctor: home average", "rerata tensi rumah ≥ 135/85"],
    ["doctor: under 40, grade 2", "di bawah 40 tahun"],
    ["doctor: sudden rise", "naik mendadak"],
    ["doctor: 3 months", "3 bulan berturut-turut"],
    ["doctor: 180/110", "180/110"],
    ["missing fields named", "dataDiriKosong"],
  ])("%s", (_, text) => {
    expect(SYSTEM_INSTRUCTION).toContain(text);
  });

  test("no em dash", () => {
    expect(SYSTEM_INSTRUCTION).not.toContain("—");
  });
});
