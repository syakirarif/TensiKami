import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { login } from "./helpers";

const PAGES = [
  { path: "/login", signedIn: false, title: "Masuk · TensiKami" },
  { path: "/", signedIn: true, title: "Beranda · TensiKami" },
  { path: "/akun", signedIn: true, title: "Akun · TensiKami" },
];

async function open(
  page: Page,
  path: string,
  signedIn: boolean,
  title: string,
) {
  if (signedIn)
    await login(page, undefined, `/login?next=${encodeURIComponent(path)}`);
  else await page.goto(path);
  await expect(page).toHaveURL(path);
  // Also waits out streamed metadata after a client-side navigation.
  await expect(page).toHaveTitle(title);
}

for (const { path, signedIn, title } of PAGES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} ${colorScheme}: no serious or critical axe violations`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, path, signedIn, title);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const blocking = violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      );
      expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }

  test(`${path}: reflow, tap targets, cursor, zoom`, async ({ page }) => {
    await open(page, path, signedIn, title);
    const viewport = await page
      .locator('meta[name="viewport"]')
      .getAttribute("content");
    expect(viewport).not.toMatch(/maximum-scale|user-scalable=no/);

    const controls = await page.evaluate(() =>
      [...document.querySelectorAll("a[href], button, input, label")]
        // A radio's tap target is its wrapping label, which is measured instead.
        .filter((el) => !el.matches("input[type=radio]"))
        // Plain field labels sit above their input and are not targets themselves.
        .filter((el) => !(el.tagName === "LABEL" && el.hasAttribute("for")))
        .map((el) => ({
          name: el.textContent?.trim() || el.id,
          height: Math.round(el.getBoundingClientRect().height),
          cursor: getComputedStyle(el).cursor,
          tag: el.tagName,
        })),
    );
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      expect(control.height, control.name).toBeGreaterThanOrEqual(48);
      if (control.tag !== "INPUT")
        expect(control.cursor, control.name).toBe("pointer");
    }

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
    }
  });
}

test("nav marks the current page and the skip link targets main", async ({
  page,
}) => {
  await login(page);
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link")).toHaveText(["Beranda", "Akun"]);
  await expect(nav.getByRole("link", { name: "Beranda" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(nav.getByRole("link", { name: "Akun" })).not.toHaveAttribute(
    "aria-current",
  );
  await expect(
    page.getByRole("link", { name: "Langsung ke isi" }),
  ).toHaveAttribute("href", "#main");
  await expect(page.locator("main#main")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
});
