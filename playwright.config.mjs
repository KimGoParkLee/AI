import { defineConfig, devices } from "@playwright/test";

// 러너가 UTC여도 기대 날짜를 브라우저(Asia/Seoul)와 같은 시간대로 계산한다.
process.env.TZ = "Asia/Seoul";

const port = Number(process.env.PORT || 4173);
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  expect: { timeout: 8000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // test.only가 남은 채로 CI를 통과하지 못하게
  failOnFlakyTests: !!process.env.CI, // 재시도로만 통과한 시험도 실패로 본다(retries는 원인 추적용)
  workers: process.env.CI ? 4 : 2, // 팬 없는 노트북이라 로컬은 2개만 쓴다.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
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
