import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

const PAGES = [
  { path: "/login", signedIn: false, title: "Masuk · TensiKami" },
  { path: "/", signedIn: true, title: "Beranda · TensiKami" },
  { path: "/pengaturan", signedIn: true, title: "Pengaturan · TensiKami" },
  { path: "/catat", signedIn: true, title: "Catat · TensiKami" },
  { path: "/riwayat", signedIn: true, title: "Riwayat · TensiKami" },
  { path: "/riwayat/ekspor", signedIn: true, title: "Ekspor PDF · TensiKami" },
  { path: "/profil", signedIn: true, title: "Profil · TensiKami" },
  {
    path: "/pengaturan/pengingat",
    signedIn: true,
    title: "Pengingat · TensiKami",
  },
  { path: "/panduan", signedIn: true, title: "Panduan · TensiKami" },
];

async function open(
  page: Page,
  path: string,
  signedIn: boolean,
  title: string,
) {
  if (signedIn)
    await login(page, undefined, `/login?next=${encodeURIComponent(path)}`);
  else await page.goto(path);
  await expect(page).toHaveURL(path);
  // Also waits out streamed metadata after a client-side navigation.
  await expect(page).toHaveTitle(title);
}

for (const { path, signedIn, title } of PAGES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} ${colorScheme}: no serious or critical axe violations`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, path, signedIn, title);
      await expectNoBlockingAxe(page);
    });
  }

  test(`${path}: reflow, tap targets, cursor, zoom`, async ({ page }) => {
    await open(page, path, signedIn, title);
    await expectTargetsAndReflow(page);
  });
}

async function expectNoBlockingAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const blocking = violations.filter((v) =>
    ["serious", "critical"].includes(v.impact ?? ""),
  );
  expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function expectTargetsAndReflow(page: Page) {
  const viewport = await page
    .locator('meta[name="viewport"]')
    .getAttribute("content");
  expect(viewport).not.toMatch(/maximum-scale|user-scalable=no/);

  // Open every <details> so controls inside them (Opsi lanjutan) are measured too.
  await page.evaluate(() =>
    document.querySelectorAll("details").forEach((d) => (d.open = true)),
  );
  const controls = await page.evaluate(() =>
    [...document.querySelectorAll("a[href], button, input, label")]
      // A radio's, checkbox's or switch's tap target is its wrapping label, measured instead.
      .filter(
        (el) =>
          !el.matches(
            "input[type=radio], input[type=checkbox], label > [role=switch]",
          ),
      )
      // Guard: an element with no box (display: none) is not a tap target.
      .filter((el) => el.getClientRects().length > 0)
      // Plain field labels sit above their input and are not targets themselves.
      .filter((el) => !(el.tagName === "LABEL" && el.hasAttribute("for")))
      .map((el) => ({
        name: el.textContent?.trim() || el.id,
        height: Math.round(el.getBoundingClientRect().height),
        cursor: getComputedStyle(el).cursor,
        tag: el.tagName,
        disabled: el.matches(":disabled"),
      })),
  );
  expect(controls.length).toBeGreaterThan(0);
  for (const control of controls) {
    expect(control.height, control.name).toBeGreaterThanOrEqual(48);
    // R-39: disabled controls show not-allowed.
    if (control.tag !== "INPUT")
      expect(control.cursor, control.name).toBe(
        control.disabled ? "not-allowed" : "pointer",
      );
  }

  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
  }
}

// The edit page needs a reading, and the seed user budi must stay empty, so a fresh user.
test("/riwayat/[id]/edit: axe in both themes, tap targets, reflow", async ({
  page,
}) => {
  const user = await createTestUser("a11y_edit");
  try {
    const { data: profile } = await adminClient()
      .from("profiles")
      .select("id")
      .eq("owner_id", user.id)
      .single()
      .throwOnError();
    const { data: reading } = await adminClient()
      .from("readings")
      .insert({
        profile_id: profile.id,
        measured_at: new Date(Date.now() - 60 * 60_000).toISOString(),
        systolic: 120,
        diastolic: 80,
        pulse: 64,
        period: "pagi",
      })
      .select("id")
      .single()
      .throwOnError();
    const path = `/riwayat/${reading.id}/edit`;
    await login(page, user, `/login?next=${encodeURIComponent(path)}`);
    await expect(page).toHaveTitle("Ubah pengukuran · TensiKami");
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      // Reloaded so no theme transition is mid-way when axe reads colors.
      await page.reload();
      await expect(page.getByLabel("SYS (mmHg)")).toHaveValue("120");
      await expectNoBlockingAxe(page);
    }
    await expectTargetsAndReflow(page);
  } finally {
    await deleteTestUser(user);
  }
});

test("nav marks the current page and the skip link targets main", async ({
  page,
}) => {
  await login(page);
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link")).toHaveText([
    "Beranda",
    "Riwayat",
    "Catat",
    "Panduan",
    "Pengaturan",
  ]);
  await expect(nav.getByRole("link", { name: "Beranda" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    nav.getByRole("link", { name: "Pengaturan" }),
  ).not.toHaveAttribute("aria-current");
  await expect(
    page.getByRole("link", { name: "Langsung ke isi" }),
  ).toHaveAttribute("href", "#main");
  await expect(page.locator("main#main")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
});

// Open overlays are outside the page scan above. Nothing is saved, so the seed user budi is fine.
for (const colorScheme of ["light", "dark"] as const) {
  test(`/profil ${colorScheme}: ProfileForm dialog and ProfileSwitcher menu`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, "/profil", true, "Profil · TensiKami");

    await page.getByRole("button", { name: "Tambah profil" }).click();
    const dialog = page.getByRole("dialog", { name: "Tambah profil" });
    await dialog.getByLabel("Tinggi badan").fill("170");
    await dialog.getByLabel("Berat badan").fill("65");
    await dialog.getByLabel("Tanggal lahir").fill("1990-01-01");
    await expectNoBlockingAxe(page);
    for (const box of await dialog
      .locator("button, input:not([type=radio]), label:has(input)")
      .evaluateAll((els) =>
        els.map((el) => Math.round(el.getBoundingClientRect().height)),
      ))
      expect(box).toBeGreaterThanOrEqual(48);
    await dialog.getByRole("button", { name: "Batal" }).click();
    await expect(dialog).toHaveCount(0);

    await page.getByRole("button", { name: /^Profil aktif:/ }).click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expectNoBlockingAxe(page);
    const items = await menu.locator("[role^=menuitem]").evaluateAll((els) =>
      els.map((el) => ({
        height: el.getBoundingClientRect().height,
        cursor: getComputedStyle(el).cursor,
      })),
    );
    expect(items.length).toBeGreaterThan(1);
    for (const { height, cursor } of items) {
      expect(height).toBeGreaterThanOrEqual(48);
      expect(cursor).toBe("pointer");
    }
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  });
}

// Phase 8 pages need their own account: the seed admin for /admin (with the Buat akun dialog
// open too), a fresh flagged user for /ganti-password. Nothing is saved.
test("/admin and its dialog: axe in both themes, tap targets, reflow", async ({
  page,
}) => {
  await login(
    page,
    { username: "admin_lokal", password: "dev-admin-123" },
    "/login?next=%2Fadmin",
  );
  await expect(page).toHaveTitle("Admin · TensiKami");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.reload();
    await expect(page.getByRole("button", { name: "Buat akun" })).toBeVisible();
    await expectNoBlockingAxe(page);
    await page.getByRole("button", { name: "Buat akun" }).click();
    await expect(page.getByRole("dialog", { name: "Buat akun" })).toBeVisible();
    await expectNoBlockingAxe(page);
    await page.keyboard.press("Escape");
  }
  await expectTargetsAndReflow(page);
});

test("/ganti-password: axe in both themes, tap targets, reflow", async ({
  page,
}) => {
  const user = await createTestUser("a11y_pw", { mustChangePassword: true });
  try {
    await login(page, user);
    await expect(page).toHaveTitle("Ganti password · TensiKami");
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.reload();
      await expect(page.getByLabel("Password lama")).toBeVisible();
      await expectNoBlockingAxe(page);
    }
    await expectTargetsAndReflow(page);
  } finally {
    await deleteTestUser(user);
  }
});
