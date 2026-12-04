import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("the manifest has the fields US9 asks for", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.status()).toBe(200);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: "TensiKami",
    short_name: "TensiKami",
    start_url: "/",
    display: "standalone",
    lang: "id",
  });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192" }),
      expect.objectContaining({ sizes: "512x512", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    ]),
  );
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).status(), icon.src).toBe(200);
});

test("/offline is reachable without a session", async ({ page }) => {
  await page.goto("/offline");
  await expect(page).toHaveURL("/offline");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Kamu sedang offline",
  );
});

test("offline, a page opens /offline and Cache Storage holds no session page", async ({
  page,
  context,
}) => {
  await login(page);
  // Controlled only after the worker activates and claims the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, {
          once: true,
        }),
      );
  });
  await page.goto("/riwayat");

  await context.setOffline(true);
  await page.goto("/catat");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Kamu sedang offline",
  );
  await context.setOffline(false);

  const cached = await page.evaluate(async () => {
    const paths: string[] = [];
    for (const key of await caches.keys())
      for (const request of await (await caches.open(key)).keys())
        paths.push(new URL(request.url).pathname);
    return paths;
  });
  expect(cached).toContain("/offline");
  for (const path of cached)
    expect(path, path).toMatch(/^\/(offline$|icons\/|_next\/static\/)/);
});

test("InstallGuide: iPhone steps in Safari, Android steps in Chrome, hidden when installed", async ({
  page,
  browserName,
}) => {
  await login(page, undefined, "/login?next=%2Fpengaturan%2Fpengingat");
  const guide = page.getByRole("region", { name: "Pasang di Layar Utama" });
  if (browserName === "webkit") {
    await expect(guide).toContainText("Bagikan");
    await expect(guide).toContainText("Tambahkan ke Layar Utama");
  } else {
    await expect(guide).toContainText("Instal aplikasi");
  }

  // Opened from the Home Screen: display-mode is standalone.
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query: string) =>
      query === "(display-mode: standalone)"
        ? ({
            ...real(query),
            matches: true,
            addEventListener() {},
            removeEventListener() {},
          } as MediaQueryList)
        : real(query);
  });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pengingat");
  await expect(guide).toHaveCount(0);
});

test("/offline carries the nonce CSP like every page", async ({ request }) => {
  const response = await request.get("/offline");
  expect(response.headers()["content-security-policy"]).toMatch(
    /script-src 'nonce-[^']+' 'strict-dynamic'/,
  );
});
