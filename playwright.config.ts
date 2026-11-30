import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// e2e/disabled.spec.ts talks to the local database with the secret key.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // One worker: on Laptop B parallel workers stall up to 30 s before requests reach
  // next start (proxy logs 0-23 ms per request). Serial run takes about 40 s.
  workers: 1,
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } },
    },
    {
      name: "webkit-iphone",
      use: { ...devices["iPhone 15"] },
    },
  ],
  webServer: {
    command: "npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    // e2e/ai.spec.ts: a fixed Gemini answer, so tests never spend the free quota (plan 5.6).
    // A server started by hand for e2e needs GEMINI_FAKE=1 too.
    env: { GEMINI_FAKE: "1" },
  },
});
