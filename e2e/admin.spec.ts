import { randomBytes } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { adminClient } from "../tests/db/helpers";
import { BUDI, login } from "./helpers";

// Seed admin from supabase/seed.sql (local stack only).
const ADMIN = { username: "admin_lokal", password: "dev-admin-123" };

const created: string[] = [];

test.afterAll(async () => {
  for (const username of created) {
    const { data } = await adminClient()
      .from("app_users")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (data) await adminClient().auth.admin.deleteUser(data.id);
  }
});

const card = (page: Page, username: string) =>
  page.getByRole("listitem").filter({ hasText: `Username: ${username}` });

async function tryLogin(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test("a user who is not admin gets 404 at /admin and no Admin link", async ({
  page,
}) => {
  await login(page, BUDI, "/login?next=%2Fpengaturan");
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
});

test("admin creates, resets and disables an account", async ({
  page,
  browser,
}) => {
  const username = `uji_${randomBytes(3).toString("hex")}`;
  created.push(username);

  await login(page, ADMIN, "/login?next=%2Fpengaturan");
  await page.getByRole("link", { name: "Admin" }).click();
  await expect(page).toHaveURL("/admin");
  await expect(page).toHaveTitle("Admin · TensiKami");
  // US11: the admin's own card has no Nonaktifkan; nothing from profiles or readings shows.
  const self = card(page, ADMIN.username);
  await expect(self.getByRole("button", { name: /Nonaktifkan/ })).toHaveCount(
    0,
  );
  await expect(page.getByText("mmHg")).toHaveCount(0);

  await page.getByRole("button", { name: "Buat akun" }).click();
  let dialog = page.getByRole("dialog", { name: "Buat akun" });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await page.getByRole("button", { name: "Buat akun" }).click();
  dialog = page.getByRole("dialog", { name: "Buat akun" });
  await dialog.getByRole("button", { name: "Buat akun" }).click();
  await expect(
    dialog.getByText(
      "Username 3 sampai 20 karakter: huruf kecil, angka, atau _.",
    ),
  ).toBeVisible();
  await expect(dialog.getByLabel("Username")).toBeFocused();
  await expect(dialog.getByText("Isi nama tampilan.")).toBeVisible();

  await dialog.getByLabel("Username").fill(BUDI.username);
  await dialog.getByLabel("Nama tampilan").fill("Uji");
  await dialog.getByLabel("Password sementara").fill("sementara-2026");
  await dialog.getByRole("button", { name: "Buat akun" }).click();
  await expect(dialog.getByText("Username sudah dipakai.")).toBeVisible();
  await expect(dialog.getByLabel("Username")).toBeFocused();

  await dialog.getByLabel("Username").fill(username);
  await dialog.getByRole("button", { name: "Buat akun" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(`Akun ${username} dibuat.`)).toBeVisible();
  await expect(card(page, username)).toContainText(
    "Aktif · Belum ganti password sementara",
  );

  // The new owner signs in with the temporary password and must change it.
  const owner = await browser.newPage();
  await login(owner, { username, password: "sementara-2026" });
  await expect(owner).toHaveURL("/ganti-password");
  await owner.close();

  await card(page, username)
    .getByRole("button", { name: `Reset password ${username}` })
    .click();
  dialog = page.getByRole("dialog", { name: "Reset password Uji" });
  await dialog.getByLabel("Password sementara").fill("iloveyou");
  await dialog
    .getByRole("button", { name: "Simpan password sementara" })
    .click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Password ini terlalu umum. Pilih password lain.",
  );
  await dialog.getByLabel("Password sementara").fill("reset-sementara-9");
  await dialog
    .getByRole("button", { name: "Simpan password sementara" })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText(`Password sementara ${username} disimpan.`),
  ).toBeVisible();

  await card(page, username)
    .getByRole("button", { name: `Nonaktifkan ${username}` })
    .click();
  const confirm = page.getByRole("dialog", {
    name: `Nonaktifkan ${username}?`,
  });
  await confirm.getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(card(page, username)).toContainText("Nonaktif");
  await expect(
    card(page, username).getByRole("button", { name: `Aktifkan ${username}` }),
  ).toBeVisible();

  const refused = await browser.newPage();
  await tryLogin(refused, username, "reset-sementara-9");
  await expect(refused.locator("form").getByRole("alert")).toHaveText(
    "Akun dinonaktifkan. Hubungi admin.",
  );
  await refused.close();
});
