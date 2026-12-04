import { expect, type Page, test } from "@playwright/test";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "../tests/db/helpers";
import { collectCspViolations, login } from "./helpers";

// Fresh users per test; createTestUser("ingat") makes a default profile named "ingat".
let user: TestUser;

test.beforeEach(async ({ page }) => {
  user = await createTestUser("ingat");
  await login(page, user, "/login?next=%2Fpengaturan%2Fpengingat");
  await expect(page).toHaveTitle("Pengingat · TensiKami");
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

async function remindersOf(owner: TestUser) {
  const { data } = await adminClient()
    .from("reminders")
    .select("label, time_local, days_of_week, enabled, profile_id")
    .eq("owner_id", owner.id)
    .order("time_local")
    .throwOnError();
  return data;
}

const card = (page: Page, label: string) =>
  page.getByRole("listitem").filter({ hasText: label });

test("empty state: the pagi dan malam button makes 06.00 and 21.00", async ({
  page,
}) => {
  const violations = collectCspViolations(page);
  await expect(
    page.getByText(
      "Belum ada pengingat. Pedoman hipertensi menganjurkan ukur pagi (1 jam setelah bangun) dan malam (sebelum tidur).",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tambah pengingat pagi dan malam" })
    .click();

  await expect(card(page, "Pagi 1 jam setelah bangun")).toContainText("06.00");
  await expect(card(page, "Malam sebelum tidur")).toContainText("21.00");
  await expect(card(page, "Malam sebelum tidur")).toContainText("Setiap hari");
  expect(await remindersOf(user)).toEqual([
    {
      label: "Pagi 1 jam setelah bangun",
      time_local: "06:00",
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      profile_id: null,
    },
    {
      label: "Malam sebelum tidur",
      time_local: "21:00",
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      profile_id: null,
    },
  ]);
  expect(violations).toEqual([]);
});

test("Tambah pengingat: validates, saves label, time, days and profile; Escape closes", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Tambah pengingat", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Tambah pengingat" });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await page
    .getByRole("button", { name: "Tambah pengingat", exact: true })
    .click();
  const days = dialog.getByRole("group", { name: "Hari" });
  for (const day of await days.getByRole("checkbox").all()) await day.uncheck();
  await dialog.getByRole("button", { name: "Simpan pengingat" }).click();
  await expect(dialog.getByText("Isi label.")).toBeVisible();
  await expect(dialog.getByLabel("Label")).toBeFocused();
  await expect(dialog.getByText("Pilih minimal satu hari.")).toBeVisible();

  await dialog.getByLabel("Label").fill("Tensi siang");
  await dialog.getByLabel("Jam").fill("13:30");
  await days.getByRole("checkbox", { name: "Senin" }).check();
  await days.getByRole("checkbox", { name: "Rabu" }).check();
  await dialog.getByLabel("Profil (opsional)").selectOption({ label: "ingat" });
  await dialog.getByRole("button", { name: "Simpan pengingat" }).click();
  await expect(dialog).toHaveCount(0);

  await expect(card(page, "Tensi siang")).toContainText("13.30");
  await expect(card(page, "Tensi siang")).toContainText("Sen, Rab · ingat");
  const [saved] = await remindersOf(user);
  expect(saved).toMatchObject({
    label: "Tensi siang",
    time_local: "13:30",
    days_of_week: [1, 3],
  });
  expect(saved.profile_id).not.toBeNull();
});

test("the switch saves at once, and rolls back with a message when saving fails", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Tambah pengingat pagi dan malam" })
    .click();
  const malam = page.getByRole("switch", { name: "Aktif Malam sebelum tidur" });
  await expect(malam).toBeChecked();

  await malam.click();
  await expect(malam).not.toBeChecked();
  await expect
    .poll(async () => (await remindersOf(user))[1].enabled)
    .toBe(false);
  await page.reload();
  await expect(malam).not.toBeChecked();
  // The banner text appears only after hydration; a click before it does nothing.
  await expect(
    page
      .getByRole("region", { name: "Notifikasi di HP ini" })
      .getByRole("status"),
  ).toHaveText(/\S/);

  // Deleted elsewhere (another phone): the save fails on the server and the switch goes back.
  await adminClient()
    .from("reminders")
    .delete()
    .eq("owner_id", user.id)
    .eq("label", "Malam sebelum tidur")
    .throwOnError();
  await malam.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Pengingat tidak ditemukan. Mungkin sudah dihapus.",
  );
  await expect(malam).not.toBeChecked();
});

test("Ubah and Hapus", async ({ page }) => {
  await page
    .getByRole("button", { name: "Tambah pengingat pagi dan malam" })
    .click();
  await page
    .getByRole("button", { name: "Ubah pengingat Pagi 1 jam setelah bangun" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Ubah pengingat" });
  await expect(dialog.getByLabel("Jam")).toHaveValue("06:00");
  await dialog.getByLabel("Jam").fill("05:30");
  await dialog.getByRole("button", { name: "Simpan pengingat" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(card(page, "Pagi 1 jam setelah bangun")).toContainText("05.30");

  await page
    .getByRole("button", { name: "Hapus pengingat Malam sebelum tidur" })
    .click();
  await page
    .getByRole("button", { name: "Hapus pengingat", exact: true })
    .click();
  await expect(card(page, "Malam sebelum tidur")).toHaveCount(0);
  expect((await remindersOf(user)).map((r) => r.time_local)).toEqual(["05:30"]);
});

// T6.6. Headless browsers have no push service, so Notification and PushManager are stubbed:
// the test checks when the page asks and what it sends, not the delivery (T6.13 on real phones).
async function stubPush(page: Page, permission: NotificationPermission) {
  await page.addInitScript((initial) => {
    const state = {
      permission: initial,
      asked: 0,
      subscription: null as unknown,
    };
    Object.assign(window, { pushState: state });
    Object.defineProperty(Notification, "permission", {
      get: () => state.permission,
    });
    Notification.requestPermission = async () => {
      state.asked += 1;
      state.permission = "granted";
      return "granted";
    };
    const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-${Date.now()}`;
    PushManager.prototype.getSubscription = async () =>
      state.subscription as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      state.subscription = {
        endpoint,
        unsubscribe: async () => true,
        toJSON: () => ({ endpoint, keys: { p256dh: "BKey", auth: "auth" } }),
      };
      return state.subscription as PushSubscription;
    };
  }, permission);
  await page.reload();
}

const asked = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { pushState: { asked: number } }).pushState.asked,
  );

test("opening Pengingat asks for no permission; Aktifkan notifikasi asks once and saves this device", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit here has no PushManager");
  await stubPush(page, "default");
  await expect(
    page.getByText("Notifikasi belum aktif di HP ini.", { exact: false }),
  ).toBeVisible();
  expect(await asked(page)).toBe(0);

  await page.getByRole("button", { name: "Aktifkan notifikasi" }).click();
  await expect(page.getByText("Notifikasi aktif di HP ini.")).toBeVisible();
  expect(await asked(page)).toBe(1);
  const { data } = await adminClient()
    .from("push_subscriptions")
    .select("endpoint, p256dh")
    .eq("owner_id", user.id)
    .throwOnError();
  expect(data).toEqual([
    {
      endpoint: expect.stringMatching(
        /^https:\/\/fcm\.googleapis\.com\/fcm\/send\/e2e-/,
      ),
      p256dh: "BKey",
    },
  ]);
});

test("denied permission shows how to allow it on Android and iPhone", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit here has no PushManager");
  await stubPush(page, "denied");
  await expect(
    page.getByText("Izin notifikasi ditolak.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Android (Chrome)" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "iPhone" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Aktifkan notifikasi" }),
  ).toHaveCount(0);
  expect(await asked(page)).toBe(0);
});

test("/api/push/subscribe without a session is 401", async ({
  playwright,
  baseURL,
}) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  const body = {
    endpoint: "https://fcm.googleapis.com/fcm/send/x",
    keys: { p256dh: "k", auth: "a" },
  };
  for (const method of ["post", "delete"] as const) {
    const response = await anonymous[method]("/api/push/subscribe", {
      headers: { origin: baseURL! },
      data: body,
      maxRedirects: 0,
    });
    expect(response.status(), method).toBe(401);
  }
  await anonymous.dispose();
});
