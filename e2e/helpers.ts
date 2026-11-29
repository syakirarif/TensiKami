import { expect, type Page } from "@playwright/test";

// Seed users from supabase/seed.sql (local stack only).
export const BUDI = {
  username: "budi",
  password: "dev-budi-123",
  nickname: "Budi",
};

export async function login(
  page: Page,
  user: { username: string; password: string } = BUDI,
  path = "/login",
) {
  await page.goto(path);
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

export function collectCspViolations(page: Page) {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy"))
      violations.push(message.text());
  });
  return violations;
}

// WebKit sends every request of a page its service worker controls through that worker, where
// page.route() cannot see it. Tests that fake server answers keep the worker from registering.
export async function withoutServiceWorker(page: Page) {
  await page.addInitScript(() => {
    if (navigator.serviceWorker)
      navigator.serviceWorker.register = () =>
        Promise.reject(new Error("service worker off in this test"));
  });
}
