import { expect, type Page, type Request, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login, withoutServiceWorker } from "./helpers";

// Fresh users per test: readings at "now" would otherwise trip the duplicate check (±2 min).
let user: TestUser;
let profileId: string;

test.beforeEach(async () => {
  user = await createTestUser("catat");
  const { data } = await adminClient()
    .from("profiles")
    .select("id")
    .eq("owner_id", user.id)
    .single()
    .throwOnError();
  profileId = data.id;
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

// "YYYY-MM-DDTHH:mm" wall time in a zone, the same shape as the datetime-local value.
function wallTime(zone: string, date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(date)
    .replace(" ", "T");
}

const minutes = (n: number) => n * 60_000;

async function readingsOf(profile: string) {
  const { data } = await adminClient()
    .from("readings")
    .select("systolic, diastolic, pulse, profile_id")
    .eq("profile_id", profile)
    .throwOnError();
  return data;
}

// The date field gets its value when React hydrates, so waiting for it means the form is live.
async function gotoCatat(page: Page, path = "/catat") {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: "Catat pengukuran" }),
  ).toBeVisible();
  await expect(page.getByLabel("Waktu ukur")).not.toHaveValue("");
}

async function openCatat(page: Page) {
  await login(page, user);
  await gotoCatat(page);
}

const sys = (page: Page) => page.getByLabel("SYS (mmHg)");
const dia = (page: Page) => page.getByLabel("DIA (mmHg)");
const pulse = (page: Page) => page.getByLabel("PULSE (/menit)");
const measuredAt = (page: Page) => page.getByLabel("Waktu ukur");
const save = (page: Page) =>
  page.getByRole("button", { name: "Simpan pengukuran" });
const advanced = (page: Page) =>
  // By its summary: the Panduan ukur text also mentions "Opsi lanjutan".
  page.locator("details").filter({
    has: page.locator("summary", { hasText: "Opsi lanjutan" }),
  });

async function fillBp(page: Page, s: string, d: string, p: string) {
  await sys(page).fill(s);
  await dia(page).fill(d);
  await pulse(page).fill(p);
}

// T2.5: field order, labels, keyboard attributes, no auto-advance
test("the three numbers come in order with exact labels and keyboard hints", async ({
  page,
}) => {
  await openCatat(page);
  const boxes = [sys(page), dia(page), pulse(page)];
  for (const field of boxes) {
    await expect(field).toHaveAttribute("type", "text");
    await expect(field).toHaveAttribute("inputmode", "numeric");
    await expect(field).toHaveAttribute("enterkeyhint", "next");
  }
  const tops = await Promise.all(
    [...boxes, measuredAt(page)].map(
      async (field) => (await field.boundingBox())!.y,
    ),
  );
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);
  await expect(save(page)).toBeVisible();
});

test("a 3-digit SYS does not move focus on its own", async ({ page }) => {
  await openCatat(page);
  await sys(page).pressSequentially("120");
  await expect(sys(page)).toBeFocused();
});

test("the Next key moves to the next number, it does not submit", async ({
  page,
}) => {
  await openCatat(page);
  await sys(page).fill("120");
  await sys(page).press("Enter");
  await expect(dia(page)).toBeFocused();
  await dia(page).press("Enter");
  await expect(pulse(page)).toBeFocused();
  await expect(page).toHaveURL(/\/catat$/);
});

test("an error shows after blur, is linked with aria-describedby, and clears on input", async ({
  page,
}) => {
  await openCatat(page);
  await expect(sys(page)).not.toHaveAttribute("aria-invalid", "true");
  await sys(page).fill("40");
  await sys(page).press("Tab");
  const message = page.getByText("SYS harus angka 50 sampai 299.");
  await expect(message).toBeVisible();
  await expect(sys(page)).toHaveAttribute("aria-invalid", "true");
  await expect(sys(page)).toHaveAttribute("aria-describedby", "systolic-error");
  await expect(page.locator("#systolic-error")).toHaveText(
    "SYS harus angka 50 sampai 299.",
  );
  await sys(page).fill("120");
  await expect(message).toHaveCount(0);
  await expect(sys(page)).not.toHaveAttribute("aria-invalid", "true");
});

test("submit with empty fields focuses the first invalid field and lists the errors", async ({
  page,
}) => {
  await openCatat(page);
  await save(page).click();
  await expect(sys(page)).toBeFocused();
  await expect(page.getByText("Isi SYS.")).toBeVisible();
  await expect(page.getByText("Isi DIA.")).toBeVisible();
  await expect(page.getByText("Isi PULSE.")).toBeVisible();
  await expect(sys(page)).toHaveAttribute("aria-describedby", "systolic-error");
});

test("DIA not below SYS is rejected on the DIA field", async ({ page }) => {
  await openCatat(page);
  await sys(page).fill("100");
  await dia(page).fill("120");
  await dia(page).press("Tab");
  await expect(page.getByText("DIA harus lebih kecil dari SYS.")).toBeVisible();
  await expect(dia(page)).toHaveAttribute(
    "aria-describedby",
    "diastolic-error",
  );
});

test("a measured time more than 5 minutes ahead is rejected", async ({
  page,
}) => {
  await openCatat(page);
  await measuredAt(page).fill(
    wallTime("Asia/Jakarta", new Date(Date.now() + minutes(10))),
  );
  await measuredAt(page).blur();
  await expect(
    page.getByText("Waktu ukur tidak boleh lebih dari 5 menit ke depan."),
  ).toBeVisible();
});

test("the default measured time is now in the account zone", async ({
  page,
}) => {
  await adminClient()
    .from("app_users")
    .update({ timezone: "Asia/Makassar" })
    .eq("id", user.id)
    .throwOnError();
  const before = wallTime("Asia/Makassar", new Date());
  await openCatat(page);
  const after = wallTime("Asia/Makassar", new Date());
  // Same minute as the server render, or the next minute if the boundary passed.
  expect([before, after]).toContain(await measuredAt(page).inputValue());
});

test("save creates the reading and lands on Beranda for the same profile", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  await expect(page).toHaveURL(new RegExp(`/\\?p=${profileId}$`));
  await expect(page.getByRole("heading", { name: "Beranda" })).toBeVisible();

  const rows = await readingsOf(profileId);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ systolic: 120, diastolic: 80, pulse: 70 });
});

test("a second save in the same minute asks in a dialog; Escape closes, confirm saves", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  await expect(page).toHaveURL(beranda());

  await gotoCatat(page);
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  const dialog = page.getByRole("dialog", {
    name: "Sepertinya sudah tercatat. Simpan lagi?",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Batal" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/catat$/);
  expect(await readingsOf(profileId)).toHaveLength(1);

  await save(page).click();
  await dialog.getByRole("button", { name: "Simpan lagi" }).click();
  await expect(page).toHaveURL(beranda());
  expect(await readingsOf(profileId)).toHaveLength(2);
});

// T2.8: toast, second measurement, IGD warning, failures, offline
const beranda = () => new RegExp(`/\\?p=${profileId}$`);
const toasts = (page: Page) =>
  page.getByRole("region", { name: /Notifikasi/ }).getByRole("listitem");

test("save shows a lasting toast whose action prefills the second measurement", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  const at = await measuredAt(page).inputValue();
  await page.getByRole("radio", { name: "Lainnya" }).check();
  await advanced(page).locator("summary").click();
  await page.getByRole("radio", { name: "Kanan" }).check();
  await save(page).click();
  await expect(page).toHaveURL(beranda());

  const toast = toasts(page);
  await expect(toast).toContainText("Tersimpan");
  await expect(
    toast.getByRole("button", { name: /tutup|close/i }),
  ).toBeVisible();
  // Sonner's default lifetime is 4 s; a toast with an action must outlive it.
  await page.waitForTimeout(5000);
  await expect(toast).toBeVisible();

  await toast.getByRole("button", { name: "Catat pengukuran ke-2" }).click();
  const next = new Date(Date.parse(`${at}:00Z`) + 60_000)
    .toISOString()
    .slice(0, 16);
  const url = new URL(
    `/catat?${new URLSearchParams({ p: profileId, seq: "2", period: "lainnya", arm: "kanan", at: next })}`,
    page.url(),
  );
  await expect(page).toHaveURL(url.href);
  await expect(measuredAt(page)).toHaveValue(next);
  await expect(page.getByRole("radio", { name: "Lainnya" })).toBeChecked();
  await advanced(page).locator("summary").click();
  await expect(page.getByRole("radio", { name: "Kanan" })).toBeChecked();

  // seq=2: a gap over 10 mmHg is pointed out, and the ±2 minute dialog is skipped.
  const hint = page.getByRole("status").filter({
    hasText: "Selisih lebih dari 10 mmHg. Disarankan ukur sekali lagi.",
  });
  await fillBp(page, "130", "80", "70");
  await expect(hint).toHaveCount(0);
  await sys(page).fill("131");
  await expect(hint).toBeVisible();
  await save(page).click();
  await expect(page).toHaveURL(beranda());
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(toasts(page).filter({ hasText: "Tersimpan" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Catat pengukuran ke-2" }),
  ).toHaveCount(0);
  expect(await readingsOf(profileId)).toHaveLength(2);
});

test("a very high reading shows the IGD warning before Beranda, and the toast after it", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "185", "100", "80");
  await save(page).click();
  const dialog = page.getByRole("dialog", { name: "Tensi sangat tinggi." });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    "Ukur ulang setelah 5 menit duduk tenang. Jika tetap tinggi atau ada nyeri dada, sesak, sakit kepala hebat, atau lemah sebelah badan, segera ke IGD.",
  );
  await expect(page).toHaveURL(/\/catat$/);
  await expect(toasts(page)).toHaveCount(0);
  await dialog.getByRole("button", { name: "Mengerti" }).click();
  await expect(page).toHaveURL(beranda());
  await expect(toasts(page)).toContainText("Tersimpan");
});

test("a DIA of 110 alone also warns, and Escape continues to Beranda", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "150", "110", "80");
  await save(page).click();
  await expect(
    page.getByRole("dialog", { name: "Tensi sangat tinggi." }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(beranda());
});

// Server Actions are POSTs to the page URL with a Next-Action header.
const isSave = (request: Request) =>
  request.method() === "POST" && "next-action" in request.headers();

test("a network failure keeps the inputs and Coba lagi saves", async ({
  page,
}) => {
  await withoutServiceWorker(page);
  await openCatat(page);
  await page.route("**/catat*", (route) =>
    isSave(route.request()) ? route.abort() : route.fallback(),
  );
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  const alert = page
    .getByRole("alert")
    .filter({ hasText: "Gagal menyimpan. Coba lagi." });
  await expect(alert).toBeVisible();
  expect((await alert.boundingBox())!.y).toBeLessThan(
    (await save(page).boundingBox())!.y,
  );
  await expect(sys(page)).toHaveValue("120");
  await expect(dia(page)).toHaveValue("80");
  await expect(pulse(page)).toHaveValue("70");
  expect(await readingsOf(profileId)).toHaveLength(0);

  await page.unroute("**/catat*");
  await alert.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page).toHaveURL(beranda());
  expect(await readingsOf(profileId)).toHaveLength(1);
});

test("an { error } result from the action shows the same message and retry", async ({
  page,
}) => {
  await withoutServiceWorker(page);
  await openCatat(page);
  // The action answers { error } when the database throws; rewrite a real answer into that.
  await page.route("**/catat*", async (route) => {
    if (!isSave(route.request())) return route.fallback();
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /\{"ok":true\}/,
      '{"error":"Gagal menyimpan. Coba lagi."}',
    );
    await route.fulfill({ response, body });
  });
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  const alert = page
    .getByRole("alert")
    .filter({ hasText: "Gagal menyimpan. Coba lagi." });
  await expect(alert).toBeVisible();
  await expect(sys(page)).toHaveValue("120");
  await expect(page).toHaveURL(/\/catat$/);

  await page.unroute("**/catat*");
  // The rewritten save did reach the database, so the retry asks about the duplicate.
  await alert.getByRole("button", { name: "Coba lagi" }).click();
  await expect(
    page.getByRole("dialog", {
      name: "Sepertinya sudah tercatat. Simpan lagi?",
    }),
  ).toBeVisible();
});

test("the save button reads Menyimpan… and is disabled while saving", async ({
  page,
}) => {
  await openCatat(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/catat*", async (route) => {
    if (!isSave(route.request())) return route.fallback();
    await held;
    await route.fallback();
  });
  await fillBp(page, "120", "80", "70");
  await save(page).click();
  await expect(page.getByRole("button", { name: "Menyimpan…" })).toBeDisabled();
  release();
  await expect(page).toHaveURL(beranda());
});

test("offline shows the banner and disables save", async ({
  page,
  context,
}) => {
  await openCatat(page);
  const banner = page.getByText(
    "Kamu sedang offline. Pengukuran belum bisa disimpan.",
  );
  await expect(banner).toHaveCount(0);
  await context.setOffline(true);
  await expect(banner).toBeVisible();
  await expect(save(page)).toBeDisabled();
  await context.setOffline(false);
  await expect(banner).toHaveCount(0);
  await expect(save(page)).toBeEnabled();
});

// T2.9: Beranda latest card and empty state
test("Beranda shows the empty state button, then the latest reading after a save", async ({
  page,
}) => {
  await login(page, user);
  await page.goto("/");
  await expect(
    page.getByText("Belum ada pengukuran untuk catat."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Catat pengukuran pertama" }).click();
  await expect(page).toHaveURL(new RegExp(`/catat\\?p=${profileId}$`));
  await expect(measuredAt(page)).not.toHaveValue("");

  await fillBp(page, "128", "84", "64");
  await save(page).click();
  await expect(page).toHaveURL(beranda());
  const card = page.getByRole("region", { name: "Pengukuran terakhir" });
  await expect(card).toContainText("128/84");
  await expect(card).toContainText("64 bpm");
  await expect(card.getByRole("button", { name: /^Kategori: / })).toBeVisible();
  await expect(card.locator("time")).toHaveText(/yang lalu/);
  await expect(page.getByText(/Belum ada pengukuran/)).toHaveCount(0);
});

// T2.6: optional section, note counter, period, chip, popover
test("advanced options are closed by default and hold every field", async ({
  page,
}) => {
  await openCatat(page);
  await expect(advanced(page)).not.toHaveAttribute("open", "");
  await expect(page.getByText("Manset terpasang benar (ikon OK)")).toBeHidden();

  await advanced(page).locator("summary").click();
  await expect(
    page.getByLabel("Manset terpasang benar (ikon OK)"),
  ).toBeVisible();
  await expect(page.getByLabel("Detak tidak teratur terdeteksi")).toBeVisible();
  await expect(page.getByRole("group", { name: "Lengan" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Kiri" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Kanan" })).toBeVisible();
  await expect(page.getByLabel("Saya minum obat tensi")).not.toBeChecked();
  await expect(
    page.getByRole("group", { name: "Waktu ukur terhadap obat" }),
  ).toBeHidden();
  await expect(page.getByLabel("Catatan")).toBeVisible();
});

// D32: the box opens a required Sebelum / Sesudah choice; unticking clears it.
test("the medication box needs a choice, unticking clears it, the choice is saved", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  await advanced(page).locator("summary").click();
  const box = page.getByLabel("Saya minum obat tensi");
  const before = page.getByRole("radio", { name: "Sebelum minum obat" });
  const after = page.getByRole("radio", { name: "Sesudah minum obat" });

  await box.check();
  await expect(before).not.toBeChecked();
  await expect(after).not.toBeChecked();
  await save(page).click();
  await expect(
    page.getByText("Pilih sebelum atau sesudah minum obat."),
  ).toBeVisible();
  await expect(before).toHaveAccessibleDescription(
    "Pilih sebelum atau sesudah minum obat.",
  );
  expect(await readingsOf(profileId)).toHaveLength(0);

  await after.check();
  await expect(
    page.getByText("Pilih sebelum atau sesudah minum obat."),
  ).toBeHidden();
  await box.uncheck();
  await expect(after).toBeHidden();
  await box.check();
  await expect(after).not.toBeChecked();

  await before.check();
  await save(page).click();
  await expect(page).toHaveURL(new RegExp(`/\\?p=${profileId}$`));
  const { data } = await adminClient()
    .from("readings")
    .select("id, medication_timing")
    .eq("profile_id", profileId)
    .single()
    .throwOnError();
  expect(data.medication_timing).toBe("sebelum");

  // The edit form in Riwayat shows the saved box and choice.
  await page.goto(`/riwayat/${data.id}/edit`);
  await advanced(page).locator("summary").click();
  await expect(page.getByLabel("Saya minum obat tensi")).toBeChecked();
  await expect(
    page.getByRole("radio", { name: "Sebelum minum obat" }),
  ).toBeChecked();
});

test("a medication choice missing with Opsi lanjutan closed reopens it with the error", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  await advanced(page).locator("summary").click();
  await page.getByLabel("Saya minum obat tensi").check();
  await advanced(page).locator("summary").click();
  await save(page).click();
  await expect(
    page.getByText("Pilih sebelum atau sesudah minum obat."),
  ).toBeVisible();
});

test("the note counter counts characters up to 500", async ({ page }) => {
  await openCatat(page);
  await advanced(page).locator("summary").click();
  await expect(page.getByText("0 dari 500 karakter")).toBeVisible();
  await page.getByLabel("Catatan").fill("pusing!");
  await expect(page.getByText("7 dari 500 karakter")).toBeVisible();
});

test("period follows the measured hour until the user picks one", async ({
  page,
}) => {
  await openCatat(page);
  // Yesterday: a future time would show an error on blur and shift the radios under the tap.
  const today = wallTime(
    "Asia/Jakarta",
    new Date(Date.now() - minutes(24 * 60)),
  ).slice(0, 10);
  const pick = (value: string) =>
    page.getByRole("radio", { name: value, exact: true });

  await measuredAt(page).fill(`${today}T09:00`);
  await expect(pick("Pagi")).toBeChecked();
  await measuredAt(page).fill(`${today}T20:00`);
  await expect(pick("Malam")).toBeChecked();

  await pick("Lainnya").check();
  await measuredAt(page).fill(`${today}T09:00`);
  await expect(pick("Lainnya")).toBeChecked();
});

test("the category chip shows for a valid pair and the popover opens by tap and Enter", async ({
  page,
}) => {
  await openCatat(page);
  await fillBp(page, "120", "80", "70");
  const chip = page.getByRole("button", { name: "Kategori: Meningkat" });
  await expect(chip).toBeVisible();

  const text =
    "Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan diagnosis.";
  await chip.click();
  await expect(page.getByText(text)).toBeVisible();
  await expect(
    page.getByText(
      "Tekanan darah di atas normal, belum termasuk hipertensi. Terus pantau dan jaga pola hidup.",
    ),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText(text)).toBeHidden();

  await chip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(text)).toBeVisible();
});

test("the chip reads the worse of SYS and DIA", async ({ page }) => {
  await openCatat(page);
  await fillBp(page, "150", "95", "70");
  await expect(
    page.getByRole("button", { name: "Kategori: Hipertensi derajat 1" }),
  ).toBeVisible();
  await dia(page).fill("80");
  await expect(
    page.getByRole("button", { name: "Kategori: Hipertensi derajat 1" }),
  ).toBeVisible();
  await sys(page).fill("119");
  await dia(page).fill("80");
  await expect(
    page.getByRole("button", { name: "Kategori: Meningkat" }),
  ).toBeVisible();
  await dia(page).fill("69");
  await expect(
    page.getByRole("button", { name: "Kategori: Normal" }),
  ).toBeVisible();
});

// T2.7: measurement guide
test("the guide opens on visits 1 to 3 and is closed from visit 4", async ({
  page,
}) => {
  await login(page, user);
  const guide = page.locator("details").filter({ hasText: "Panduan ukur" });
  for (const visit of [1, 2, 3]) {
    await page.goto("/catat");
    await expect(guide, `visit ${visit}`).toHaveAttribute("open", "");
  }
  await page.goto("/catat");
  await expect(guide).not.toHaveAttribute("open", "");
  await guide.locator("summary").click();
  await expect(guide).toHaveAttribute("open", "");
  await expect(
    guide.getByText(
      "Duduk bersandar, kaki menapak, lengan di meja setinggi jantung.",
    ),
  ).toBeVisible();
});

// T2.3 ruling: another account's ?p= is ignored, an own non-default ?p= is used
test("?p= with another account's profile falls back to the own profile", async ({
  page,
}) => {
  const other = await createTestUser("lain");
  try {
    const { data: foreign } = await adminClient()
      .from("profiles")
      .select("id")
      .eq("owner_id", other.id)
      .single()
      .throwOnError();

    await login(page, user);
    await gotoCatat(page, `/catat?p=${foreign.id}`);
    await expect(page.getByText("Untuk catat.")).toBeVisible();
    await fillBp(page, "120", "80", "70");
    await save(page).click();
    await expect(page).toHaveURL(new RegExp(`/\\?p=${profileId}$`));
    expect(await readingsOf(profileId)).toHaveLength(1);
    expect(await readingsOf(foreign.id)).toHaveLength(0);
  } finally {
    await deleteTestUser(other);
  }
});

test("?p= with an own second profile is used", async ({ page }) => {
  const { data: second } = await adminClient()
    .from("profiles")
    .insert({ owner_id: user.id, full_name: "Ibu Catat", nickname: "Ibu" })
    .select("id")
    .single()
    .throwOnError();

  await login(page, user);
  await gotoCatat(page, `/catat?p=${second.id}`);
  await expect(page.getByText("Untuk Ibu.")).toBeVisible();
  await fillBp(page, "128", "82", "66");
  await save(page).click();
  await expect(page).toHaveURL(new RegExp(`/\\?p=${second.id}$`));
  expect(await readingsOf(second.id)).toHaveLength(1);
});
