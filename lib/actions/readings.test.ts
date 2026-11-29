import { afterEach, describe, expect, test, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const data = vi.hoisted(() => ({
  createReading: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/data/readings", () => data);

import { createReading, deleteReading, updateReading } from "./readings";

const input = {
  profileId: "p",
  measuredAt: "2026-11-28T08:00",
  systolic: "181",
  diastolic: "99",
  pulse: "70",
  period: "pagi",
  arm: null,
  medicationTiming: null,
  cuffOk: null,
  note: "rahasia",
} as const;

afterEach(() => vi.clearAllMocks());

describe("reading actions", () => {
  test("a throw becomes the Indonesian error and the log never holds the input", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    data.createReading.mockRejectedValue(new Error("db down"));

    expect(await createReading({ ...input })).toEqual({
      error: "Gagal menyimpan. Coba lagi.",
    });

    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("db down");
    for (const secret of ["181", "99", "rahasia"])
      expect(logged).not.toContain(secret);
    expect(revalidatePath).not.toHaveBeenCalled();
    log.mockRestore();
  });

  test("delete failure uses its own text", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    data.deleteReading.mockRejectedValue(new Error("db down"));
    expect(await deleteReading("x")).toEqual({
      error: "Gagal menghapus. Coba lagi.",
    });
  });

  test("ok revalidates Beranda and Riwayat; needsConfirm and error do not", async () => {
    data.createReading.mockResolvedValueOnce({ ok: true });
    await createReading({ ...input });
    expect(revalidatePath.mock.calls).toEqual([["/"], ["/riwayat"]]);

    revalidatePath.mockClear();
    data.createReading.mockResolvedValueOnce({ needsConfirm: true });
    data.updateReading.mockResolvedValueOnce({ error: "nope" });
    await createReading({ ...input });
    await updateReading("x", { ...input });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
