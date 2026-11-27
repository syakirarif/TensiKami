import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.beforeEach(async ({ page }) => {
  await login(page, undefined, "/login?next=%2Fakun");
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
}) => {
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/keluar")),
    page.getByRole("button", { name: "Keluar" }).click(),
  ]);
  expect(response.status()).toBe(303);
  await expect(page).toHaveURL("/login");

  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/akun");
  await expect(page).toHaveURL("/login?next=%2Fakun");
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
  await page.goto("/akun");
  await expect(page).toHaveURL("/akun");
});
