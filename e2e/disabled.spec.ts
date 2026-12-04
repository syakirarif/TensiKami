import { expect, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { login } from "./helpers";

let user: TestUser;

test.beforeAll(async () => {
  user = await createTestUser("nonaktif");
  await adminClient()
    .from("app_users")
    .update({ is_active: false })
    .eq("id", user.id)
    .throwOnError();
});

test.afterAll(async () => {
  await deleteTestUser(user);
});

test("a disabled account is refused and keeps no session cookie", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Akun dinonaktifkan. Hubungi admin.",
  );

  await page.goto("/akun");
  await expect(page).toHaveURL("/login?next=%2Fpengaturan");
});

test("a signed-in user opening /login?next=... goes to that path", async ({
  page,
}) => {
  await login(page);
  await page.goto("/login?next=%2Fpengaturan");
  await expect(page).toHaveURL("/pengaturan");
  await page.goto("/login?next=https%3A%2F%2Fevil.example");
  await expect(page).toHaveURL("/");
});

test("an account disabled while signed in sees only the disabled notice", async ({
  page,
}) => {
  const open = await createTestUser("terbuka");
  try {
    await login(page, open);
    await adminClient()
      .from("app_users")
      .update({ is_active: false })
      .eq("id", open.id)
      .throwOnError();
    await page.goto("/riwayat");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Akun dinonaktifkan. Hubungi admin.",
    );
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL("/login");
  } finally {
    await deleteTestUser(open);
  }
});
