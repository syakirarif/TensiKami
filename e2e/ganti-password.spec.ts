import { expect, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

let user: TestUser;

test.afterEach(async () => {
  if (user) await deleteTestUser(user);
});

async function mustChange(id: string) {
  const { data } = await adminClient()
    .from("app_users")
    .select("must_change_password")
    .eq("id", id)
    .single()
    .throwOnError();
  return data.must_change_password;
}

test("a temporary password opens only /ganti-password until it is changed", async ({
  page,
}) => {
  user = await createTestUser("wajib", { mustChangePassword: true });
  await login(page, user);
  await expect(page).toHaveURL("/ganti-password");
  await expect(page).toHaveTitle("Ganti password · TensiKami");

  await page.goto("/riwayat");
  await expect(page).toHaveURL("/ganti-password");

  const form = page.locator("form").filter({ hasText: "Password lama" });
  const save = form.getByRole("button", { name: "Simpan password baru" });
  await save.click();
  await expect(form.getByText("Isi password lama.")).toBeVisible();
  await expect(form.getByText("Password minimal 8 karakter.")).toBeVisible();
  await expect(form.getByLabel("Password lama")).toBeFocused();

  await form.getByLabel("Password lama").fill(user.password);
  await form
    .getByLabel("Password baru", { exact: true })
    .fill("tensi-baru-2026");
  await form.getByLabel("Ulangi password baru").fill("tensi-baru-2027");
  await save.click();
  await expect(form.getByText("Konfirmasi password tidak sama.")).toBeVisible();

  await form.getByLabel("Password baru", { exact: true }).fill("password1");
  await form.getByLabel("Ulangi password baru").fill("password1");
  await save.click();
  await expect(form.getByRole("alert")).toHaveText(
    "Password ini terlalu umum. Pilih password lain.",
  );

  await form.getByLabel("Password lama").fill("salah-sekali");
  await form
    .getByLabel("Password baru", { exact: true })
    .fill("tensi-baru-2026");
  await form.getByLabel("Ulangi password baru").fill("tensi-baru-2026");
  await save.click();
  await expect(form.getByRole("alert")).toHaveText("Password lama salah.");
  await expect(form.getByLabel("Password lama")).toBeFocused();
  expect(await mustChange(user.id)).toBe(true);

  await form.getByLabel("Password lama").fill(user.password);
  await save.click();
  await expect(page).toHaveURL("/");
  await expect(page).toHaveTitle("Beranda · TensiKami");
  expect(await mustChange(user.id)).toBe(false);

  await page.goto("/riwayat");
  await expect(page).toHaveURL("/riwayat");
  await page.goto("/ganti-password");
  await expect(page).toHaveURL("/");
});

test("Pengaturan changes the password and the new one signs in", async ({
  page,
}) => {
  user = await createTestUser("akunpw");
  await login(page, user, "/login?next=%2Fpengaturan");
  const section = page.getByRole("region", { name: "Ganti password" });
  await section.getByLabel("Password lama").fill(user.password);
  await section
    .getByLabel("Password baru", { exact: true })
    .fill("tensi-baru-2026");
  await section.getByLabel("Ulangi password baru").fill("tensi-baru-2026");
  await section.getByRole("button", { name: "Simpan password baru" }).click();
  await expect(page.getByText("Password diganti.")).toBeVisible();
  await expect(section.getByLabel("Password lama")).toHaveValue("");
  await expect(page).toHaveURL("/pengaturan");

  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login/);
  await login(page, { username: user.username, password: "tensi-baru-2026" });
  await expect(page).toHaveURL("/");
});

test("an admin reset while the user is signed in redirects the next in-app navigation", async ({
  page,
}) => {
  user = await createTestUser("direset");
  await login(page, user, "/login?next=%2Fpengaturan");
  await adminClient()
    .from("app_users")
    .update({ must_change_password: true })
    .eq("id", user.id)
    .throwOnError();
  // A bottom-nav link navigates on the client: the layout is not rendered again, the proxy decides.
  await page.getByRole("link", { name: "Panduan" }).click();
  await expect(page).toHaveURL("/ganti-password");
});
