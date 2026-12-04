import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

// Fresh users per test, never the seed user budi (e2e/login.spec.ts expects him empty).
const ZONE = "Asia/Jakarta";
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

let user: TestUser;
let profileId: string;

async function firstProfile(owner: TestUser) {
  const { data } = await adminClient()
    .from("profiles")
    .select("id")
    .eq("owner_id", owner.id)
    .single()
    .throwOnError();
  return data.id;
}

test.beforeEach(async () => {
  user = await createTestUser("riwayat");
  profileId = await firstProfile(user);
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

type Seed = {
  ago: number;
  systolic?: number;
  diastolic?: number;
  pulse?: number;
  irregular?: boolean;
};

async function seed(profile: string, readings: Seed[]) {
  const now = Date.now();
  const { data } = await adminClient()
    .from("readings")
    .insert(
      readings.map((r) => ({
        profile_id: profile,
        measured_at: new Date(now - r.ago).toISOString(),
        systolic: r.systolic ?? 120,
        diastolic: r.diastolic ?? 80,
        pulse: r.pulse ?? 64,
        period: "lainnya",
        irregular_heartbeat: r.irregular ?? false,
      })),
    )
    .select("id, measured_at, updated_at")
    .throwOnError();
  return data;
}

const local = (iso: string, pattern: string) =>
  format(new TZDate(iso, ZONE), pattern, { locale: localeId });

const dateHeadings = (page: Page) =>
  // Dialog titles are h2 too (Hapus confirm), so only headings outside a dialog count.
  page.locator("main h2:not(dialog h2)").filter({ hasNotText: "Rentang" });
const rows = (page: Page) => page.locator("main li.card");

async function openRiwayat(page: Page, query = "") {
  await login(page, user);
  await page.goto(`/riwayat${query}`);
  await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
}

test("groups by local date, newest first, 30 days by default", async ({
  page,
}) => {
  const seeded = await seed(profileId, [
    { ago: 1 * HOUR },
    { ago: 2 * DAY },
    { ago: 2 * DAY + 2 * HOUR },
    { ago: 40 * DAY },
  ]);
  await openRiwayat(page);
  await expect(page.getByRole("link", { name: "30 hari" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const expected = [
    ...new Set(
      seeded.slice(0, 3).map((r) => local(r.measured_at, "EEEE, d MMMM yyyy")),
    ),
  ];
  await expect(dateHeadings(page)).toHaveText(expected);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).locator("time")).toHaveText(
    seeded.slice(0, 3).map((r) => local(r.measured_at, "HH.mm")),
  );
});

test("7, 30, 90 days and a custom range live in the URL", async ({ page }) => {
  const seeded = await seed(profileId, [
    { ago: 1 * HOUR },
    { ago: 10 * DAY },
    { ago: 60 * DAY },
    { ago: 120 * DAY },
  ]);
  await openRiwayat(page, `?p=${profileId}`);

  await page.getByRole("link", { name: "7 hari" }).click();
  await expect(page).toHaveURL(/range=7/);
  await expect(page).toHaveURL(new RegExp(`p=${profileId}`));
  await expect(rows(page)).toHaveCount(1);

  await page.getByRole("link", { name: "30 hari" }).click();
  await expect(page).toHaveURL(/range=30/);
  await expect(rows(page)).toHaveCount(2);

  await page.getByRole("link", { name: "90 hari" }).click();
  await expect(page).toHaveURL(/range=90/);
  await expect(rows(page)).toHaveCount(3);

  const day = local(seeded[3].measured_at, "yyyy-MM-dd");
  await page.getByLabel("Dari tanggal").fill(day);
  await page.getByLabel("Sampai tanggal").fill(day);
  await page.getByRole("button", { name: "Tampilkan rentang ini" }).click();
  await expect(page).toHaveURL(new RegExp(`from=${day}&to=${day}`));
  await expect(page).toHaveURL(new RegExp(`p=${profileId}`));
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).locator("time")).toHaveText(
    local(seeded[3].measured_at, "HH.mm"),
  );

  // Junk falls back to the default.
  await page.goto(`/riwayat?range=abc&p=${profileId}`);
  await expect(page.getByRole("link", { name: "30 hari" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(rows(page)).toHaveCount(2);
});

test("a row shows time, SYS/DIA, PULSE, chip and the irregular heartbeat text", async ({
  page,
}) => {
  const [reading] = await seed(profileId, [
    { ago: HOUR, systolic: 142, diastolic: 91, pulse: 77, irregular: true },
    { ago: 2 * HOUR },
  ]);
  await openRiwayat(page);
  const row = rows(page).first();
  await expect(row.locator("time")).toHaveText(
    local(reading.measured_at, "HH.mm"),
  );
  await expect(row).toContainText("142/91");
  await expect(row).toContainText("77 bpm");
  await expect(row.getByRole("button", { name: /Kategori:/ })).toBeVisible();
  await expect(row.getByText("Detak tidak teratur")).toHaveCount(1);
  await expect(rows(page).nth(1).getByText("Detak tidak teratur")).toHaveCount(
    0,
  );
});

test('empty range shows the PRD text and "Lihat semua" clears the range', async ({
  page,
}) => {
  await seed(profileId, [{ ago: 100 * DAY }]);
  await openRiwayat(page);
  await expect(
    page.getByText("Tidak ada pengukuran di rentang ini."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Lihat semua" }).click();
  await expect(page).toHaveURL(/range=all/);
  await expect(rows(page)).toHaveCount(1);
});

test("Ubah opens the filled form and saving moves updated_at", async ({
  page,
}) => {
  const [reading] = await seed(profileId, [
    { ago: HOUR, systolic: 131, diastolic: 84, pulse: 70 },
  ]);
  await openRiwayat(page);
  await rows(page).getByRole("link", { name: /^Ubah/ }).click();
  await expect(page).toHaveURL(new RegExp(`/riwayat/${reading.id}/edit`));
  await expect(page.getByLabel("SYS (mmHg)")).toHaveValue("131");
  await expect(page.getByLabel("DIA (mmHg)")).toHaveValue("84");
  await expect(page.getByLabel("PULSE (/menit)")).toHaveValue("70");
  await expect(page.getByLabel("Waktu ukur")).toHaveValue(
    local(reading.measured_at, "yyyy-MM-dd'T'HH:mm"),
  );

  await page.getByLabel("PULSE (/menit)").fill("75");
  await page.getByRole("button", { name: "Simpan pengukuran" }).click();
  await expect(page).toHaveURL(new RegExp(`/riwayat\\?p=${profileId}`));
  await expect(rows(page).first()).toContainText("75 bpm");

  const { data } = await adminClient()
    .from("readings")
    .select("pulse, updated_at, profile_id")
    .eq("id", reading.id)
    .single()
    .throwOnError();
  expect(data.pulse).toBe(75);
  expect(data.profile_id).toBe(profileId);
  expect(Date.parse(data.updated_at)).toBeGreaterThan(
    Date.parse(reading.updated_at),
  );
});

test("editing to a very high reading shows the IGD warning, closing it returns to Riwayat", async ({
  page,
}) => {
  const [reading] = await seed(profileId, [{ ago: HOUR }]);
  await openRiwayat(page);
  await page.goto(`/riwayat/${reading.id}/edit`);
  await expect(page.getByLabel("SYS (mmHg)")).toHaveValue("120");
  await page.getByLabel("SYS (mmHg)").fill("181");
  await page.getByLabel("DIA (mmHg)").fill("90");
  await page.getByRole("button", { name: "Simpan pengukuran" }).click();
  const dialog = page.getByRole("dialog", { name: "Tensi sangat tinggi." });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/riwayat/${reading.id}/edit`));
  await dialog.getByRole("button", { name: "Mengerti" }).click();
  await expect(page).toHaveURL(new RegExp(`/riwayat\\?p=${profileId}`));
  await expect(rows(page).first()).toContainText("181/90");
});

test("another account's reading and an unknown id are 404", async ({
  page,
}) => {
  const other = await createTestUser("riwayat_lain");
  try {
    const [foreign] = await seed(await firstProfile(other), [{ ago: HOUR }]);
    await login(page, user);
    for (const id of [foreign.id, crypto.randomUUID(), "bukan-uuid"]) {
      const response = await page.goto(`/riwayat/${id}/edit`);
      expect(response?.status(), id).toBe(404);
      await expect(
        page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Kembali ke Beranda" }),
      ).toHaveAttribute("href", "/");
    }
  } finally {
    await deleteTestUser(other);
  }
});

test("Hapus asks first with focus on Batal, Escape keeps the row, confirm removes it without a reload", async ({
  page,
}) => {
  const [keep, gone] = await seed(profileId, [
    { ago: HOUR, systolic: 118 },
    { ago: 2 * HOUR, systolic: 133 },
  ]);
  await openRiwayat(page);
  // A full navigation would wipe this marker.
  await page.evaluate(() => ((window as { marker?: number }).marker = 1));
  const dialog = page.getByRole("dialog", { name: "Hapus pengukuran ini?" });
  const target = rows(page).filter({ hasText: "133/80" });

  await target.getByRole("button", { name: /^Hapus/ }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Batal" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(rows(page)).toHaveCount(2);

  await target.getByRole("button", { name: /^Hapus/ }).click();
  await dialog.getByRole("button", { name: "Hapus" }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("118/80");
  expect(
    await page.evaluate(() => (window as { marker?: number }).marker),
  ).toBe(1);

  const { data } = await adminClient()
    .from("readings")
    .select("id")
    .in("id", [keep.id, gone.id])
    .throwOnError();
  expect(data.map((r) => r.id)).toEqual([keep.id]);
});

test("nav: Beranda, Riwayat, Catat in the middle, Panduan, Pengaturan; keeps ?p=; every target is 200 and 48px", async ({
  page,
}) => {
  await openRiwayat(page, `?p=${profileId}`);
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  const links = nav.getByRole("link");
  await expect(links).toHaveText([
    "Beranda",
    "Riwayat",
    "Catat",
    "Panduan",
    "Pengaturan",
  ]);
  await expect(nav.getByRole("link", { name: "Riwayat" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const link of await links.all()) {
    const href = await link.getAttribute("href");
    expect(href).toContain(`p=${profileId}`);
    expect((await page.request.get(href ?? "")).status(), href ?? "").toBe(200);
    const box = await link.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(48);
  }
  // DESIGN.md bagian 4: Catat carries the one full teal block in the nav.
  const block = nav
    .getByRole("link", { name: "Catat" })
    .locator("span.bg-primary");
  await expect(block).toHaveCount(1);
  await nav.getByRole("link", { name: "Catat" }).click();
  await expect(page).toHaveURL(new RegExp(`/catat\\?p=${profileId}`));
});
