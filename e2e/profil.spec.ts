import { expect, type Page, test } from "@playwright/test";
import { ageOn, todayIn } from "../lib/profile";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { collectCspViolations, login } from "./helpers";

// Fresh users per test; createTestUser("profil") makes a default profile named "profil".
let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser("profil");
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

async function profilesOf(owner: TestUser) {
  const { data } = await adminClient()
    .from("profiles")
    .select("id, nickname, height_cm, weight_kg")
    .eq("owner_id", owner.id)
    .order("created_at")
    .throwOnError();
  return data;
}

async function addReading(profileId: string) {
  await adminClient()
    .from("readings")
    .insert({
      profile_id: profileId,
      measured_at: new Date(Date.now() - 60 * 60_000).toISOString(),
      systolic: 128,
      diastolic: 82,
      pulse: 70,
      period: "lainnya",
    })
    .throwOnError();
}

const switcher = (page: Page) =>
  page.getByRole("button", { name: /^Profil aktif:/ });

test("tambah profil Bapak, pindah profil, data terpisah, profil terakhir bertahan", async ({
  page,
  browser,
}) => {
  const violations = collectCspViolations(page);
  const [own] = await profilesOf(user);
  await addReading(own.id);
  await login(page, user);
  await page.goto("/profil");

  // The default profile has only names, so it asks for the rest.
  await expect(
    page.getByText("Lengkapi data diri agar analisis AI lebih akurat."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Tambah profil" }).click();
  const dialog = page.getByRole("dialog", { name: "Tambah profil" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Nama lengkap")).toBeFocused();

  await dialog.getByLabel("Nama lengkap").fill("Bapak Sutrisno");
  await expect(dialog.getByLabel("Nama panggilan")).toHaveValue("Bapak");

  const height = dialog.getByLabel("Tinggi badan");
  await expect(height).toHaveAttribute("inputmode", "decimal");
  await expect(dialog.getByText("cm", { exact: true })).toBeVisible();
  await expect(dialog.getByText("kg", { exact: true })).toBeVisible();
  await height.fill("300");
  await height.blur();
  await expect(
    dialog.getByText("Tinggi badan harus 50 sampai 250 cm."),
  ).toBeVisible();
  await expect(height).toHaveAttribute("aria-invalid", "true");

  const today = todayIn("Asia/Jakarta");
  await expect(dialog.getByLabel("Tanggal lahir")).toHaveAttribute(
    "max",
    today,
  );
  await dialog.getByLabel("Laki-laki").check();
  await dialog.getByLabel("Tanggal lahir").fill("1960-03-15");
  await height.fill("170");
  await dialog.getByLabel("Berat badan").fill("65,0");
  await expect(
    dialog.getByText(`${ageOn("1960-03-15", today)} tahun`),
  ).toBeVisible();
  await expect(dialog.getByText("22,5 (Ideal)")).toBeVisible();

  await dialog.getByRole("button", { name: "Simpan profil" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Bapak" })).toBeVisible();
  const bapak = (await profilesOf(user)).find((p) => p.nickname === "Bapak")!;
  expect(bapak).toMatchObject({ height_cm: 170, weight_kg: 65 });

  // Editing keeps a typed nickname; Escape closes without saving.
  await page.getByRole("button", { name: "Ubah profil Bapak" }).click();
  const edit = page.getByRole("dialog", { name: "Ubah profil" });
  await expect(edit.getByLabel("Tinggi badan")).toHaveValue("170");
  await edit.getByLabel("Nama panggilan").fill("Ayah");
  await page.keyboard.press("Escape");
  await expect(edit).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Bapak" })).toBeVisible();

  // ProfileSwitcher: the chip names the active profile and the choice changes the data.
  await page.goto("/");
  await expect(switcher(page)).toHaveAccessibleName("Profil aktif: profil");
  await expect(page.getByText("Belum ada pengukuran untuk")).toHaveCount(0);
  await switcher(page).click();
  await page.getByRole("menuitemradio", { name: "Bapak" }).click();
  await expect(page).toHaveURL(`/?p=${bapak.id}`);
  await expect(
    page.getByText("Belum ada pengukuran untuk Bapak."),
  ).toBeVisible();
  await expect(switcher(page)).toHaveAccessibleName("Profil aktif: Bapak");

  await page.getByRole("link", { name: "Riwayat" }).click();
  await expect(page).toHaveURL(new RegExp(`p=${bapak.id}`));
  await expect(
    page.getByText("Tidak ada pengukuran di rentang ini."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Catat" }).click();
  await expect(page).toHaveURL(new RegExp(`/catat\\?p=${bapak.id}`));

  // A closed and reopened app has no ?p=, so the last_profile cookie decides.
  const reopened = await browser.newContext({
    storageState: await page.context().storageState(),
  });
  const again = await reopened.newPage();
  await again.goto("/");
  await expect(
    again.getByText("Belum ada pengukuran untuk Bapak."),
  ).toBeVisible();
  await expect(switcher(again)).toHaveAccessibleName("Profil aktif: Bapak");

  // The menu also links to the profile page.
  await switcher(again).click();
  await again.getByRole("menuitem", { name: "Kelola profil" }).click();
  await expect(again).toHaveURL(/\/profil\?p=/);
  await reopened.close();

  expect(violations).toEqual([]);
});

test("hapus profil butuh nama panggilan, profil terakhir tidak bisa dihapus", async ({
  page,
}) => {
  await login(page, user);
  await page.goto("/profil");
  await expect(
    page.getByRole("button", { name: "Hapus profil profil" }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "Profil terakhir tidak bisa dihapus. Tambah profil lain dulu.",
    ),
  ).toBeVisible();

  const { data: ibu } = await adminClient()
    .from("profiles")
    .insert({ owner_id: user.id, full_name: "Ibu Sri", nickname: "Ibu" })
    .select("id")
    .single()
    .throwOnError();
  await addReading(ibu.id);
  await page.reload();

  await page.getByRole("button", { name: "Hapus profil Ibu" }).click();
  const dialog = page.getByRole("dialog", { name: "Hapus profil Ibu?" });
  // The typed name is the safety gate, so focus starts there; Hapus stays disabled until it matches.
  await expect(dialog.getByLabel("Ketik Ibu untuk menghapus")).toBeFocused();
  const confirm = dialog.getByRole("button", {
    name: "Hapus profil",
    exact: true,
  });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Ketik Ibu untuk menghapus").fill("ibu");
  await expect(confirm).toBeDisabled();
  // Enter in the field must not close the dialog.
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Ketik Ibu untuk menghapus").fill("Ibu");
  await confirm.click();

  await expect(page.getByRole("heading", { name: "Ibu" })).toHaveCount(0);
  expect((await profilesOf(user)).map((p) => p.nickname)).toEqual(["profil"]);
  const { count } = await adminClient()
    .from("readings")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", ibu.id)
    .throwOnError();
  expect(count).toBe(0);
  await expect(
    page.getByRole("button", { name: "Hapus profil profil" }),
  ).toBeDisabled();
});

test("Pengaturan menaut ke halaman Profil", async ({ page }) => {
  await login(page, user);
  await page.goto("/pengaturan");
  await page.getByRole("link", { name: "Profil", exact: true }).click();
  await expect(page).toHaveURL("/profil");
  await expect(
    page.getByRole("heading", { name: "Profil", level: 1 }),
  ).toBeVisible();
});

// Regression: the form kept the first profile's id, so after switching on /catat it asked
// "Sepertinya sudah tercatat" (own reading nearby) and would have saved to the wrong profile.
test("pindah profil di halaman Catat menyimpan ke profil yang baru", async ({
  page,
}) => {
  const [own] = await profilesOf(user);
  await adminClient()
    .from("readings")
    .insert({
      profile_id: own.id,
      measured_at: new Date(Date.now() - 30_000).toISOString(),
      systolic: 128,
      diastolic: 82,
      pulse: 70,
      period: "lainnya",
    })
    .throwOnError();
  const { data: annisa } = await adminClient()
    .from("profiles")
    .insert({ owner_id: user.id, full_name: "Annisa", nickname: "Annisa" })
    .select("id")
    .single()
    .throwOnError();

  await login(page, user);
  await page.goto("/catat");
  await switcher(page).click();
  await page.getByRole("menuitemradio", { name: "Annisa" }).click();
  await expect(page.getByText("Untuk Annisa.")).toBeVisible();

  await page.getByLabel("SYS (mmHg)").fill("98");
  await page.getByLabel("DIA (mmHg)").fill("80");
  await page.getByLabel("PULSE (/menit)").fill("60");
  await page.getByRole("button", { name: "Simpan pengukuran" }).click();

  await expect(page).toHaveURL(`/?p=${annisa.id}`);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const { data } = await adminClient()
    .from("readings")
    .select("profile_id")
    .eq("systolic", 98)
    .throwOnError();
  expect(data).toEqual([{ profile_id: annisa.id }]);
});
