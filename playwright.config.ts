import { defineConfig, devices } from "@playwright/test";

/**
 * Browser link tests. BASE_URL selects the site under test (e.g. the production URL);
 * without it, a local production server is started from an existing `next build`.
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:3100";
const useChromeChannel = !process.env.CI; // locally: installed Google Chrome; in CI: Playwright's Chromium

const xInAppUA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/10.71";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["json", { outputFile: "reports/playwright.json" }]],
  use: { baseURL, trace: "off" },
  webServer: process.env.BASE_URL ? undefined : { command: "npx next start -p 3100", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], ...(useChromeChannel ? { channel: "chrome" } : {}) } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "safari-webkit", use: { ...devices["Desktop Safari"] } },
    { name: "ios-safari-webkit", use: { ...devices["iPhone 15"] } },
    { name: "x-in-app-webkit", use: { ...devices["iPhone 15"], userAgent: xInAppUA } },
    { name: "android-chrome", use: { ...devices["Pixel 7"], ...(useChromeChannel ? { channel: "chrome" } : {}) } },
  ],
});
