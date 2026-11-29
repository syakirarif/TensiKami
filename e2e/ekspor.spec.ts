import { readFileSync } from "node:fs";
import { tz } from "@date-fns/tz";
import { format, subDays } from "date-fns";
import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { collectCspViolations, login } from "./helpers";

// PRD §13 US7. Fresh users per test; the default profile's full name is the display name "ekspor".
const ZONE = "Asia/Jakarta";
const HOUR = 60 * 60_000;

let user: TestUser;
let profileId: string;

test.beforeEach(async () => {
  user = await createTestUser("ekspor");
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

async function seed(profile: string, hoursAgo: number[]) {
  const now = Date.now();
  await adminClient()
    .from("readings")
    .insert(
      hoursAgo.map((ago, i) => ({
        profile_id: profile,
        measured_at: new Date(now - ago * HOUR).toISOString(),
        systolic: 120 + i,
        diastolic: 80,
        pulse: 64,
        period: "lainnya",
        medication_timing: i === 0 ? "sebelum" : null,
      })),
    )
    .throwOnError();
}

const ymd = (date: Date) => format(date, "yyyyMMdd", { in: tz(ZONE) });
// 7 days ends today in the account zone and starts 6 days before.
const sevenDayFile = (name: string) =>
  `tensi-${name}-${ymd(subDays(new Date(), 6))}-${ymd(new Date())}.pdf`;

const download = (page: Page) =>
  page.getByRole("button", { name: "Unduh PDF" });

// A desktop browser without the Web Share API takes the download path.
async function withoutShare(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "canShare", {
      value: undefined,
      configurable: true,
    });
  });
}

async function expectPdfDownload(page: Page, file: string) {
  const [event] = await Promise.all([
    page.waitForEvent("download"),
    download(page).click(),
  ]);
  expect(event.suggestedFilename()).toBe(file);
  const bytes = readFileSync(await event.path());
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.getByRole("status")).toHaveText(`PDF dibuat: ${file}`);
  await expect(download(page)).toBeEnabled();
}

test("0 readings disable the button and say so", async ({ page }) => {
  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}`);
  await expect(page.getByRole("heading", { name: "Ekspor PDF" })).toBeVisible();
  await expect(page.getByText("Tidak ada data di rentang ini.")).toBeVisible();
  await expect(download(page)).toBeDisabled();
  await expect(
    page.getByRole("definition").filter({ hasText: /^0$/ }),
  ).toBeVisible();
});

test("the Riwayat header links to Ekspor with the profile and range", async ({
  page,
}) => {
  await login(page, user);
  await page.goto(`/riwayat?p=${profileId}&range=90`);
  await page.getByRole("link", { name: "Ekspor PDF" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/riwayat/ekspor\\?p=${profileId}&range=90$`),
  );
  await expect(page.getByRole("link", { name: "90 hari" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("the count follows the chosen profile and range before any download", async ({
  page,
}) => {
  const { data: second } = await adminClient()
    .from("profiles")
    .insert({ owner_id: user.id, full_name: "Ibu Sari", nickname: "Ibu" })
    .select("id")
    .single()
    .throwOnError();
  await seed(profileId, [1, 30, 24 * 10]);
  await seed(second.id, [2]);

  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}&range=7`);
  const count = page.locator("dd.tabular-nums");
  await expect(count).toHaveText("2");
  await page.getByRole("link", { name: "30 hari" }).click();
  await expect(count).toHaveText("3");

  await page.getByRole("link", { name: "Ibu" }).click();
  await expect(page).toHaveURL(/range=30/);
  await expect(page.getByRole("link", { name: "Ibu" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("Ibu Sari")).toBeVisible();
  await expect(count).toHaveText("1");

  const today = format(new Date(), "yyyy-MM-dd", { in: tz(ZONE) });
  await page.getByLabel("Dari tanggal").fill(today);
  await page.getByLabel("Sampai tanggal").fill(today);
  await page.getByRole("button", { name: "Tampilkan rentang ini" }).click();
  await expect(page).toHaveURL(new RegExp(`from=${today}&to=${today}`));
  await expect(page.getByRole("link", { name: "Ibu" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("switching profile in the header stays on Ekspor", async ({ page }) => {
  const { data: second } = await adminClient()
    .from("profiles")
    .insert({ owner_id: user.id, full_name: "Ibu Sari", nickname: "Ibu" })
    .select("id")
    .single()
    .throwOnError();
  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}`);
  await page.getByRole("button", { name: /^Profil aktif:/ }).click();
  await page.getByRole("menuitemradio", { name: "Ibu" }).click();
  await expect(page).toHaveURL(new RegExp(`/riwayat/ekspor\\?p=${second.id}$`));
  await expect(page.getByText("Ibu Sari")).toBeVisible();
});

test("Unduh PDF builds the file in a Worker and downloads it by its PRD name", async ({
  page,
}) => {
  const violations = collectCspViolations(page);
  await seed(profileId, [1, 30]);
  await withoutShare(page);
  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}&range=7`);
  await expectPdfDownload(page, sevenDayFile("ekspor"));
  expect(violations).toEqual([]);
});

test("a PDF that cannot be built says so and the button works again", async ({
  page,
}) => {
  await seed(profileId, [1]);
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error("no worker");
      }
    } as unknown as typeof Worker;
  });
  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}&range=7`);
  await download(page).click();
  // Next's route announcer is an alert too, so the message is found by its text.
  await expect(
    page.getByRole("alert").filter({ hasText: "PDF gagal dibuat. Coba lagi." }),
  ).toBeVisible();
  await expect(download(page)).toBeEnabled();
});

test("a phone that can share files gets the share sheet", async ({ page }) => {
  await seed(profileId, [1]);
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared });
    Object.defineProperty(Navigator.prototype, "canShare", {
      value: () => true,
      configurable: true,
    });
    Object.defineProperty(Navigator.prototype, "share", {
      value: async (data: { files: File[] }) => {
        shared.push(...data.files.map((f) => `${f.name} ${f.type}`));
      },
      configurable: true,
    });
  });
  await login(page, user);
  await page.goto(`/riwayat/ekspor?p=${profileId}&range=7`);
  await download(page).click();
  const file = sevenDayFile("ekspor");
  await expect(page.getByRole("status")).toHaveText(`PDF dibuat: ${file}`);
  expect(
    await page.evaluate(
      () => (window as unknown as { shared: string[] }).shared,
    ),
  ).toEqual([`${file} application/pdf`]);
});
