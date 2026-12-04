import { expect, test } from "@playwright/test";
import { adminClient } from "../tests/db/helpers";
import { BUDI, login } from "./helpers";

test.beforeEach(async ({ page }) => {
  await login(page, undefined, "/login?next=%2Fpengaturan");
});

// PRD §6: Panduan is a bottom-nav item; Pengingat opens from the Pengaturan menu.
test("Pengaturan menu opens Pengingat and no longer links to Panduan", async ({
  page,
}) => {
  await expect(
    page.getByRole("main").getByRole("link", { name: "Panduan" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Pengingat" }).click();
  await expect(page).toHaveURL("/pengaturan/pengingat");
  await expect(page).toHaveTitle("Pengingat · TensiKami");
});

test("the bottom nav keeps Pengaturan active inside Pengingat", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await page.getByRole("link", { name: "Pengingat" }).click();
  await expect(nav.getByRole("link", { name: "Pengaturan" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("old routes redirect permanently", async ({ page }) => {
  const akun = await page.request.get("/akun", { maxRedirects: 0 });
  expect(akun.status()).toBe(308);
  expect(akun.headers()["location"]).toBe("/pengaturan");

  const pengingat = await page.request.get("/pengingat?p=abc", {
    maxRedirects: 0,
  });
  expect(pengingat.status()).toBe(308);
  expect(pengingat.headers()["location"]).toBe("/pengaturan/pengingat?p=abc");
});

test("theme choice applies and survives a reload", async ({ page }) => {
  const group = page.getByRole("group", { name: "Tema" });
  await expect(group.getByRole("radio")).toHaveCount(3);
  await expect(group.getByRole("radio", { name: /Sistem/ })).toBeChecked();

  await group.getByRole("radio", { name: "Gelap" }).check();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(group.getByRole("radio", { name: "Gelap" })).toBeChecked();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await group.getByRole("radio", { name: "Terang" }).check();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("Keluar clears the session and the back button asks for login", async ({
  page,
  browserName,
}) => {
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/keluar")),
    page.getByRole("button", { name: "Keluar" }).click(),
  ]);
  expect(response.status()).toBe(303);
  await expect(page).toHaveURL("/login");

  await page.goBack();
  // The settings page must not come back. With the service worker, WebKit shows the login page
  // but keeps /pengaturan in the address bar (log 2026-11-29, T6.5), so the check is the content.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Masuk");
  await expect(page.getByRole("button", { name: "Keluar" })).toHaveCount(0);
  if (browserName === "chromium") await expect(page).toHaveURL(/\/login/);
  await page.goto("/akun");
  await expect(page).toHaveURL("/login?next=%2Fpengaturan");
});

// Checked on the raw response: WebKit hides this header on redirects seen through page events.
test("Keluar answers 303 with Clear-Site-Data", async ({ page, baseURL }) => {
  const response = await page.request.post("/keluar", {
    headers: { origin: baseURL! },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(303);
  expect(response.headers()["clear-site-data"]).toBe('"cache", "cookies"');
  expect(response.headers()["location"]).toMatch(/\/login$/);
});

test("Keluar from another origin is refused", async ({ page }) => {
  const response = await page.request.post("/keluar", {
    headers: { origin: "https://evil.example" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(403);
  await page.goto("/pengaturan");
  await expect(page).toHaveURL("/pengaturan");
});

// T6.11 / D22. A stubbed PushManager stands in for the push service, which headless browsers lack.
test("Keluar removes this device's push subscription first", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit here has no PushManager");
  const endpoint = `https://fcm.googleapis.com/fcm/send/keluar-${Date.now()}`;
  const { data: budi } = await adminClient()
    .from("app_users")
    .select("id")
    .eq("username", BUDI.username)
    .single()
    .throwOnError();
  await adminClient()
    .from("push_subscriptions")
    .insert({ owner_id: budi.id, endpoint, p256dh: "k", auth: "a" })
    .throwOnError();
  await page.evaluate((endpoint) => {
    PushManager.prototype.getSubscription = async () =>
      ({
        endpoint,
        unsubscribe: async () => true,
      }) as unknown as PushSubscription;
  }, endpoint);
  await page.evaluate(() => navigator.serviceWorker.ready);

  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL("/login");
  const { data } = await adminClient()
    .from("push_subscriptions")
    .select("id")
    .eq("endpoint", endpoint)
    .throwOnError();
  expect(data).toEqual([]);
});
