import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT || 4173);
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  expect: { timeout: 8000 },
  fullyParallel: true,
  workers: process.env.CI ? 4 : 2, // 팬 없는 노트북이라 로컬은 2개만 쓴다.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: "http://127.0.0.1:" + port, locale: "ko-KR", timezoneId: "Asia/Seoul", trace: "retain-on-failure" },
  webServer: {
    command: "node tests/server.mjs",
    url: "http://127.0.0.1:" + port + "/index.html",
    env: { PORT: String(port), ...(process.env.SITE_DIR ? { SITE_DIR: process.env.SITE_DIR } : {}) },
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 14"] } },
  ],
});
