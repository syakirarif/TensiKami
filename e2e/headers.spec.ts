import { expect, test } from "@playwright/test";

const securityHeaders = {
  "strict-transport-security": "max-age=300",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin-allow-popups",
};

for (const path of ["/", "/sw.js", "/tidak-ada"]) {
  test(`security headers on ${path}`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.headers()).toMatchObject(securityHeaders);
  });
}

test("HTML responses carry a fresh CSP nonce per request", async ({
  request,
}) => {
  const policies = await Promise.all(
    [1, 2].map(
      async () =>
        (await request.get("/login")).headers()["content-security-policy"],
    ),
  );
  const nonces = policies.map((p) => p?.match(/'nonce-([^']+)'/)?.[1]);
  expect(nonces[0]).toBeTruthy();
  expect(nonces[0]).not.toBe(nonces[1]);
  for (const directive of [
    "'strict-dynamic'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ])
    expect(policies[0]).toContain(directive);
});

test("every script in the page carries the CSP nonce", async ({ page }) => {
  const response = await page.goto("/login");
  const nonce = response
    ?.headers()
    ["content-security-policy"]?.match(/'nonce-([^']+)'/)?.[1];
  const scriptNonces = await page.evaluate(() =>
    [...document.querySelectorAll("script")].map((s) => s.nonce),
  );
  expect(scriptNonces.length).toBeGreaterThan(0);
  for (const value of scriptNonces) expect(value).toBe(nonce);
});

test("sw.js is served as uncached JavaScript", async ({ request }) => {
  const response = await request.get("/sw.js");
  expect(response.headers()).toMatchObject({
    "content-type": "application/javascript; charset=utf-8",
    "cache-control": "no-cache, no-store, must-revalidate",
  });
});
