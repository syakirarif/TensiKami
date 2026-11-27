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

test("sw.js is served as uncached JavaScript", async ({ request }) => {
  const response = await request.get("/sw.js");
  expect(response.headers()).toMatchObject({
    "content-type": "application/javascript; charset=utf-8",
    "cache-control": "no-cache, no-store, must-revalidate",
  });
});
