import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

const CLOSING =
  "TensiKami adalah alat bantu mencatat, bukan alat diagnosis. Keputusan pengobatan ada di dokter.";
const topic = (page: Page, id: string) => page.locator(`details#${id}`);

test("/panduan without a session goes to login and comes back", async ({
  page,
}) => {
  await page.goto("/panduan");
  await expect(page).toHaveURL("/login?next=%2Fpanduan");
});

test.describe("signed in", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, undefined, "/login?next=%2Fpanduan");
    await expect(page).toHaveTitle("Panduan · TensiKami");
  });

  test("two parts, a contents list to every topic, and the closing line", async ({
    page,
  }) => {
    for (const name of ["Cara pakai TensiKami", "Rujukan klinis"])
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    const contents = page.getByRole("navigation", { name: "Daftar isi" });
    const ids = await page
      .locator("details[id]")
      .evaluateAll((els) => els.map((el) => el.id));
    expect(ids).toHaveLength(14);
    for (const id of ["cara-pakai", "konsensus", ...ids])
      await expect(contents.locator(`a[href="#${id}"]`)).toHaveCount(1);
    await expect(page.getByText(CLOSING)).toBeVisible();
    // Panduan has no bottom nav item of its own.
    await expect(
      page.getByRole("navigation", { name: "Menu utama" }).getByRole("link"),
    ).toHaveCount(5);
  });

  test("a contents link opens its topic, and a topic folds", async ({
    page,
  }) => {
    const kategori = topic(page, "kategori");
    await expect(kategori).not.toHaveAttribute("open", "");
    await page
      .getByRole("navigation", { name: "Daftar isi" })
      .getByRole("link", { name: "Kategori tekanan darah" })
      .click();
    await expect(page).toHaveURL(/#kategori$/);
    await expect(kategori).toHaveAttribute("open", "");
    await expect(
      kategori.getByRole("table", { name: "Kategori tekanan darah (mmHg)" }),
    ).toBeVisible();
    await kategori.locator("summary").click();
    await expect(kategori).not.toHaveAttribute("open", "");
  });

  test("the category table reads at 360px without horizontal scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate(() =>
      document.querySelectorAll("details").forEach((d) => (d.open = true)),
    );
    const rows = topic(page, "kategori").locator("tbody tr");
    await expect(rows).toHaveText([
      /Normal\s*< 120\s*< 70/,
      /Meningkat\s*120–139\s*70–89/,
      /Hipertensi derajat 1\s*140–159\s*90–99/,
      /Hipertensi derajat 2\s*≥ 160\s*≥ 100/,
    ]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const fontSize = await page
      .locator("details#tensi-rumah p")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(17);
  });
});

test("a hash in the URL opens that topic on load", async ({ page }) => {
  await login(page, undefined, "/login?next=%2Fpanduan%23kategori");
  await expect(page).toHaveURL(/\/panduan#kategori$/);
  await expect(topic(page, "kategori")).toHaveAttribute("open", "");
  await expect(topic(page, "tensi-rumah")).not.toHaveAttribute("open", "");
});

test("without JavaScript every topic is in the page and opens by its summary", async ({
  browser,
  baseURL,
}) => {
  // Sign in where JavaScript runs, then read the page with the same cookies and JavaScript off.
  const withJs = await browser.newContext({ baseURL });
  await login(await withJs.newPage(), undefined, "/login?next=%2Fpanduan");
  const storageState = await withJs.storageState();
  await withJs.close();

  const noJs = await browser.newContext({
    baseURL,
    storageState,
    javaScriptEnabled: false,
    viewport: { width: 360, height: 800 },
  });
  try {
    const page = await noJs.newPage();
    await page.goto("/panduan");
    await expect(page).toHaveTitle("Panduan · TensiKami");
    await expect(page.locator("details[id]")).toHaveCount(14);
    // Closed topics still carry their text in the HTML.
    await expect(topic(page, "cara-ukur")).toContainText(
      "Duduk bersandar, kaki menapak, lengan di meja setinggi jantung.",
    );
    await expect(topic(page, "batasan")).toContainText("hal. 44");
    const tensiRumah = topic(page, "tensi-rumah");
    await tensiRumah.locator("summary").click();
    await expect(tensiRumah.getByText("Tabel 10, hal. 22")).toBeVisible();
    await expect(page.getByText(CLOSING)).toBeVisible();
  } finally {
    await noJs.close();
  }
});

test("Pelajari in the category chip opens the Kategori topic", async ({
  page,
}) => {
  await login(page, undefined, "/login?next=%2Fcatat");
  await page.getByLabel("SYS (mmHg)").fill("120");
  await page.getByLabel("DIA (mmHg)").fill("80");
  await page.getByRole("button", { name: "Kategori: Meningkat" }).click();
  await page
    .getByRole("link", { name: "Pelajari kategori tekanan darah di Panduan" })
    .click();
  await expect(page).toHaveURL("/panduan#kategori");
  await expect(topic(page, "kategori")).toHaveAttribute("open", "");
});

test("Pelajari in Panduan ukur opens the Cara ukur topic", async ({ page }) => {
  await login(page, undefined, "/login?next=%2Fcatat");
  // Visit 1: the panel is open.
  await page
    .getByRole("link", { name: "Pelajari cara ukur yang benar di Panduan" })
    .click();
  await expect(page).toHaveURL("/panduan#cara-ukur");
  await expect(topic(page, "cara-ukur")).toHaveAttribute("open", "");
});

test("Pelajari in Rerata tensi rumah opens the Tensi rumah topic", async ({
  page,
}) => {
  // Beranda shows the card only with a reading, and the seed user budi stays empty.
  const user = await createTestUser("panduan");
  try {
    const { data: profile } = await adminClient()
      .from("profiles")
      .select("id")
      .eq("owner_id", user.id)
      .single()
      .throwOnError();
    await adminClient()
      .from("readings")
      .insert({
        profile_id: profile.id,
        measured_at: new Date(Date.now() - 60 * 60_000).toISOString(),
        systolic: 120,
        diastolic: 80,
        pulse: 64,
        period: "pagi",
      })
      .throwOnError();
    await login(page, user);
    await page
      .getByRole("link", { name: "Pelajari rerata tensi rumah di Panduan" })
      .click();
    await expect(page).toHaveURL("/panduan#tensi-rumah");
    await expect(topic(page, "tensi-rumah")).toHaveAttribute("open", "");
  } finally {
    await deleteTestUser(user);
  }
});
