import { defineConfig, devices } from "@playwright/test";

// 러너가 UTC여도 기대 날짜를 브라우저(Asia/Seoul)와 같은 시간대로 계산한다.
process.env.TZ = "Asia/Seoul";

const port = Number(process.env.PORT || 4174);
export default defineConfig({
  testDir: "tests/stress",
  timeout: 180000,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:" + port, locale: "ko-KR", timezoneId: "Asia/Seoul" },
  webServer: {
    command: "node tests/server.mjs",
    url: "http://127.0.0.1:" + port + "/index.html",
    env: { PORT: String(port) },
    reuseExistingServer: false,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
