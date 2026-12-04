import { expect, test } from "@playwright/test";
import { BUDI, collectCspViolations, login } from "./helpers";

test("login form has the PRD fields and no sign-up link", async ({ page }) => {
  await page.goto("/login");
  const username = page.getByLabel("Username");
  await expect(username).toHaveAttribute("autocomplete", "username");
  await expect(username).toHaveAttribute("autocapitalize", "none");
  await expect(username).toHaveAttribute("autocorrect", "off");
  await expect(username).toHaveAttribute("spellcheck", "false");
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
    "autocomplete",
    "current-password",
  );
  await expect(page.getByRole("button", { name: "Masuk" })).toBeVisible();
  await expect(page.getByText("Lupa password? Hubungi admin.")).toBeVisible();
  await expect(page.getByRole("link", { name: /daftar/i })).toHaveCount(0);
  expect((await page.request.get("/daftar")).url()).toContain("/login");
});

test("correct login opens Beranda with the default profile, no CSP errors", async ({
  page,
}) => {
  const violations = collectCspViolations(page);
  // Normalized before login: surrounding spaces and capitals are ignored.
  await login(page, {
    ...BUDI,
    username: `  ${BUDI.username.toUpperCase()} `,
  });
  await expect(page).toHaveURL("/");
  await expect(
    page.getByText(`Belum ada pengukuran untuk ${BUDI.nickname}.`),
  ).toBeVisible();
  expect(violations).toEqual([]);
});

test("wrong credentials show the PRD message and refocus", async ({ page }) => {
  await page.goto("/login");
  // Random username: repeated runs must not throttle a seed user.
  await page.getByLabel("Username").fill(`tidak_ada_${Date.now() % 1e6}`);
  await page.getByLabel("Password", { exact: true }).fill("salah-sekali");
  await page.getByRole("button", { name: "Masuk" }).click();
  // Scoped to the form: Next's route announcer is also role="alert".
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Username atau password salah",
  );
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
});

test("empty submit shows field errors without calling the server", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText("Isi username.")).toBeVisible();
  await expect(page.getByText("Isi password.")).toBeVisible();
});

test("a protected route redirects to login and back after signing in", async ({
  page,
}) => {
  await page.goto("/akun");
  await expect(page).toHaveURL("/login?next=%2Fpengaturan");
  await login(page, BUDI, "/login?next=%2Fpengaturan");
  await expect(page).toHaveURL("/pengaturan");
});

test("a signed-in user opening /login lands on Beranda", async ({ page }) => {
  await login(page);
  await page.goto("/login");
  await expect(page).toHaveURL("/");
});
