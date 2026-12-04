import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login, withoutServiceWorker } from "./helpers";

// PRD §13 US6 with GEMINI_FAKE=1 (playwright.config.ts). Fresh users per test.
const LABEL =
  "Dibuat oleh AI (Gemini). Bukan diagnosis medis. Konsultasikan dengan dokter.";
const FAKE_RINGKASAN = "Ini analisis contoh dari mode uji.";
const SAVED_RINGKASAN = "Analisis lama yang tersimpan.";

let user: TestUser;
let profileId: string;
const admin = adminClient();

test.beforeEach(async () => {
  user = await createTestUser("ai");
  const { data } = await admin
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

// One reading per hour going back from now, all inside the last 7 days.
async function seedReadings(count: number) {
  await admin
    .from("readings")
    .insert(
      Array.from({ length: count }, (_, i) => ({
        profile_id: profileId,
        measured_at: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
        systolic: 130,
        diastolic: 82,
        pulse: 70,
        period: "pagi",
      })),
    )
    .throwOnError();
}

const consent = (on: boolean) =>
  admin
    .from("app_users")
    .update({ ai_consent_at: on ? new Date().toISOString() : null })
    .eq("id", user.id)
    .throwOnError();

const consentAt = async () =>
  (
    await admin
      .from("app_users")
      .select("ai_consent_at")
      .eq("id", user.id)
      .single()
  ).data?.ai_consent_at;

async function saveInsight() {
  await admin
    .from("ai_insights")
    .insert({
      profile_id: profileId,
      range_start: new Date(Date.now() - 7 * 86_400_000).toISOString(),
      range_end: new Date().toISOString(),
      reading_count: 5,
      model: "fake",
      content: {
        ringkasan: SAVED_RINGKASAN,
        pola: [],
        saran: ["Batasi garam."],
        kapanKeDokter: "Bawa catatan saat kontrol.",
        keterbatasanData: null,
      },
    })
    .throwOnError();
}

const aiCard = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { name: "Analisis AI", exact: true }),
  });

async function openBeranda(page: Page) {
  await login(page, user);
  await page.goto("/");
  await expect(aiCard(page)).toBeVisible();
}

test("consent, then the analysis shows its label, sections and time; reopening Beranda does not call the AI", async ({
  page,
}) => {
  await seedReadings(6);
  await openBeranda(page);
  const card = aiCard(page);
  await expect(card.getByText(LABEL)).toBeVisible();
  await expect(
    card.getByText(/Nama, tanggal lahir, dan catatan tidak dikirim/),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Buat analisis AI" }),
  ).toHaveCount(0);

  await card.getByRole("button", { name: "Setuju dan buat analisis" }).click();
  await expect(card.getByText(FAKE_RINGKASAN, { exact: false })).toBeVisible();
  for (const heading of [
    "Ringkasan",
    "Pola",
    "Saran",
    "Kapan ke dokter",
    "Keterbatasan data",
  ])
    await expect(
      card.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
  await expect(
    card.getByText(
      /^Dibuat \d{1,2} \w{3} \d{4}, \d{2}\.\d{2} dari 6 pengukuran$/,
    ),
  ).toBeVisible();
  // The label sits above the result.
  const label = await card.getByText(LABEL).boundingBox();
  const result = await card
    .getByRole("heading", { name: "Ringkasan" })
    .boundingBox();
  expect(label!.y).toBeLessThan(result!.y);

  const calls: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/ai/insight")) calls.push(request.url());
  });
  await page.reload();
  await expect(
    aiCard(page).getByText(FAKE_RINGKASAN, { exact: false }),
  ).toBeVisible();
  // Consent was saved: the next step is the plain button.
  await expect(
    aiCard(page).getByRole("button", { name: "Buat analisis AI" }),
  ).toBeEnabled();
  expect(calls).toHaveLength(0);
});

test("fewer than 5 readings disable the button and say how many there are", async ({
  page,
}) => {
  await consent(true);
  await seedReadings(2);
  await openBeranda(page);
  const card = aiCard(page);
  await expect(
    card.getByText("Analisis butuh minimal 5 pengukuran. Saat ini: 2."),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Buat analisis AI" }),
  ).toBeDisabled();
});

test("a profile under 18 cannot be analysed, and says why (R3)", async ({
  page,
}) => {
  await consent(true);
  await seedReadings(6);
  await admin
    .from("profiles")
    .update({ birth_date: `${new Date().getFullYear() - 10}-01-01` })
    .eq("id", profileId)
    .throwOnError();
  await openBeranda(page);
  const card = aiCard(page);
  await expect(
    card.getByText("Analisis AI hanya untuk profil berumur 18 tahun ke atas."),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Buat analisis AI" }),
  ).toBeDisabled();
});

test("a failed analysis shows the PRD message and keeps the last one", async ({
  page,
}) => {
  await withoutServiceWorker(page);
  await consent(true);
  await seedReadings(6);
  await saveInsight();
  await page.route("**/api/ai/insight", (route) =>
    route.fulfill({ status: 503, json: { error: "x" } }),
  );
  await openBeranda(page);
  const card = aiCard(page);
  await expect(card.getByText(SAVED_RINGKASAN)).toBeVisible();
  await card.getByRole("button", { name: "Buat analisis AI" }).click();
  await expect(card.getByRole("alert")).toHaveText(
    "Analisis AI sedang tidak tersedia. Coba lagi nanti.",
  );
  await expect(card.getByText(SAVED_RINGKASAN)).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Buat analisis AI" }),
  ).toBeEnabled();
});

test("Pengaturan: switching Analisis AI off clears the consent, and Beranda asks again", async ({
  page,
}) => {
  await consent(true);
  await seedReadings(6);
  await login(page, user);
  await page.goto("/pengaturan");
  const toggle = page.getByRole("switch", { name: "Analisis AI" });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect.poll(consentAt).toBeNull();
  await page.reload();
  await expect(toggle).not.toBeChecked();

  await page.goto("/");
  await expect(
    aiCard(page).getByRole("button", { name: "Setuju dan buat analisis" }),
  ).toBeVisible();

  await page.goto("/pengaturan");
  await page.getByRole("switch", { name: "Analisis AI" }).click();
  await expect.poll(consentAt).not.toBeNull();
});

test("Pengaturan: a failed save puts the switch back and says so", async ({
  page,
}) => {
  await withoutServiceWorker(page);
  await consent(true);
  await login(page, user);
  await page.goto("/pengaturan");
  const toggle = page.getByRole("switch", { name: "Analisis AI" });
  await expect(toggle).toBeChecked();
  // The Server Action is a POST to the page itself.
  await page.route("**/pengaturan", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 500, body: "" })
      : route.continue(),
  );
  await toggle.click();
  await expect(page.getByText("Gagal menyimpan. Coba lagi.")).toBeVisible();
  await expect(toggle).toBeChecked();
  expect(await consentAt()).not.toBeNull();
});

test("/api/ai/insight without a session is 401, and from another origin 403", async ({
  playwright,
  baseURL,
}) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  const data = { profileId, from: "2026-01-01", to: "2026-01-07" };
  const own = await anonymous.post("/api/ai/insight", {
    headers: { origin: baseURL! },
    data,
    maxRedirects: 0,
  });
  expect(own.status()).toBe(401);
  const foreign = await anonymous.post("/api/ai/insight", {
    headers: { origin: "https://evil.example" },
    data,
    maxRedirects: 0,
  });
  expect(foreign.status()).toBe(403);
  await anonymous.dispose();
});
