import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

// Fresh users per test (default account zone Asia/Jakarta).
const ZONE = "Asia/Jakarta";
let user: TestUser;
let profileId: string;

test.beforeEach(async () => {
  user = await createTestUser("beranda");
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

// The local date `daysAgo` days before today in Jakarta, at a wall-clock time.
function wall(daysAgo: number, time: string) {
  const today = new TZDate(Date.now(), ZONE);
  const day = new TZDate(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - daysAgo,
    ZONE,
  );
  return new Date(
    `${format(day, "yyyy-MM-dd")}T${time}:00+07:00`,
  ).toISOString();
}

// Each day: two pagi readings one minute apart (one session) and one malam reading.
async function seedDays(count: number) {
  const rows = [];
  for (let d = 1; d <= count; d++)
    rows.push(
      { at: wall(d, "06:00"), systolic: 142, diastolic: 92, period: "pagi" },
      { at: wall(d, "06:01"), systolic: 138, diastolic: 88, period: "pagi" },
      { at: wall(d, "21:00"), systolic: 130, diastolic: 80, period: "malam" },
    );
  await adminClient()
    .from("readings")
    .insert(
      rows.map((row) => ({
        profile_id: profileId,
        measured_at: row.at,
        systolic: row.systolic,
        diastolic: row.diastolic,
        pulse: 70,
        period: row.period,
      })),
    )
    .throwOnError();
}

async function openBeranda(page: Page, query = "") {
  await login(page, user);
  await page.goto(`/${query}`);
  await expect(page.getByRole("heading", { name: "Beranda" })).toBeVisible();
}

const card = (page: Page, name: string) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { name, exact: true }),
  });

test("7 days of data show the home averages, the status and the summary", async ({
  page,
}) => {
  await seedDays(7);
  await openBeranda(page);

  const home = card(page, "Rerata tensi rumah");
  // Pagi sessions are 140/90, malam 130/80; the first day is dropped, 6 days remain.
  await expect(home.getByText("Gabungan pagi dan malam")).toBeVisible();
  await expect(home).toContainText("135/85");
  await expect(home).toContainText("140/90");
  await expect(home).toContainText("130/80");
  await expect(
    home.getByText(
      "Di atas batas tensi rumah (135/85). Bawa data ini ke dokter.",
    ),
  ).toBeVisible();
  await expect(home).toContainText("Dari 6 hari");

  const summary = card(page, "Ringkasan");
  await expect(summary.getByRole("row", { name: /SYS/ })).toContainText(
    "130142",
  );
  await expect(summary).toContainText("Jumlah pengukuran21");
  await expect(summary).toContainText("Rerata nadi70 bpm");
});

test("2 days of data show the not-enough text instead of numbers", async ({
  page,
}) => {
  await seedDays(2);
  await openBeranda(page);
  const home = card(page, "Rerata tensi rumah");
  await expect(
    home.getByText(
      "Butuh pengukuran minimal 3 hari (dianjurkan 7 hari) untuk rerata tensi rumah.",
    ),
  ).toBeVisible();
  await expect(home.getByText("Gabungan pagi dan malam")).toBeHidden();
});

test("cards come in the PRD order and the range tabs keep ?p=", async ({
  page,
}) => {
  await seedDays(3);
  await openBeranda(page);
  const headings = page.locator("main h2");
  await expect(headings).toHaveText([
    "Pengukuran terakhir",
    "Grafik tensi",
    "Rerata tensi rumah",
    "Ringkasan",
    "Analisis AI",
  ]);

  const nav = page.getByRole("navigation", { name: "Rentang" });
  await expect(nav.getByRole("link", { name: "30 hari" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await nav.getByRole("link", { name: "7 hari" }).click();
  await expect(page).toHaveURL(new RegExp(`p=${profileId}&range=7$`));
  await expect(nav.getByRole("link", { name: "7 hari" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const box = await nav.getByRole("link", { name: "7 hari" }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(48);
});

test("the chart plots sessions, names its summary, toggles PULSE and fits 360px", async ({
  page,
}) => {
  await seedDays(3);
  await openBeranda(page);

  const figure = page.getByRole("figure");
  await expect(figure).toHaveAccessibleName(
    /^Grafik tensi 30 hari terakhir, 6 sesi\. Rerata semua sesi 135\/85\. SYS cenderung stabil\.$/,
  );
  const lines = page.locator(".recharts-line");
  await expect(lines).toHaveCount(2);
  await expect(page.getByText("Batas tensi rumah (135/85)")).toBeVisible();
  await expect(page.locator(".recharts-reference-line")).toHaveCount(2);

  // accessibilityLayer: the chart takes focus and the arrow keys walk the sessions.
  await page.locator(".recharts-surface").focus();
  await page.keyboard.press("ArrowRight");
  const tooltip = page.locator(".recharts-tooltip-wrapper");
  await expect(tooltip).toContainText("130/80 mmHg");
  await expect(tooltip).toContainText("1 pengukuran");
  await page.keyboard.press("ArrowLeft");
  await expect(tooltip).toContainText("140/90 mmHg");
  await expect(tooltip).toContainText("2 pengukuran");
  await expect(tooltip).toContainText("06.00");
  await expect(tooltip).toContainText("70 bpm");

  await page.getByLabel("Tampilkan nadi").click();
  await expect(lines).toHaveCount(3);
  await expect(
    page.getByRole("listitem").filter({ hasText: /^PULSE$/ }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test("a range without readings says so, and a profile without readings shows the first-reading button", async ({
  page,
}) => {
  await adminClient()
    .from("readings")
    .insert({
      profile_id: profileId,
      measured_at: wall(20, "06:00"),
      systolic: 120,
      diastolic: 80,
      pulse: 70,
      period: "pagi",
    })
    .throwOnError();
  await openBeranda(page, `?p=${profileId}&range=7`);
  await expect(
    page.getByRole("heading", { name: "Pengukuran terakhir" }),
  ).toBeVisible();
  await expect(
    page.getByText("Tidak ada pengukuran di rentang ini."),
  ).toBeVisible();
  await expect(page.getByRole("figure")).toHaveCount(0);

  await adminClient()
    .from("readings")
    .delete()
    .eq("profile_id", profileId)
    .throwOnError();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Catat pengukuran pertama" }),
  ).toBeVisible();
});
