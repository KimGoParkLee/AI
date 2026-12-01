import http from "node:http";
import { test, expect, seed, farmSeed, go, upload, requestSeed, dateSeedOrder, LETTUCE_VALUES, REPORT, openAllDetails } from "./helpers.mjs";

const REQUIRED = ["default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'", "connect-src 'none'"];

test("보안 헤더가 배포 설정(vercel.json)대로 내려온다", async ({ page }) => {
  const res = await page.goto("/index.html");
  const h = res.headers();
  for (const part of REQUIRED) expect(h["content-security-policy"], part).toContain(part);
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["permissions-policy"]).toContain("camera=()");
});

test("모든 화면을 돌아도 CSP 위반·콘솔 오류가 없다", async ({ page }) => {
  await seed(page, farmSeed([{ id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES }], {}, {
    "earthmatch-requests-v3": [requestSeed({ stage: 3 })],
    "earthmatch-order-v1": { last: dateSeedOrder(), history: [dateSeedOrder()] },
  }));
  const violations = [];
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => (window.__csp = (window.__csp || []).concat(e.violatedDirective))));
  await page.goto("/index.html");
  for (const view of ["agency", "upload", "result", "prescription", "order", "orders", "paid", "applied", "progress"]) {
    await go(page, view);
    await openAllDetails(page);
  }
  await go(page, "upload");
  await upload(page, "A", "a.txt", REPORT);
  await page.click("#load-sample");
  await go(page, "prescription");
  violations.push(...(await page.evaluate(() => window.__csp || [])));
  expect(violations).toEqual([]);
});

test("서버는 사이트 폴더 밖 경로를 내주지 않는다", async () => {
  const port = Number(process.env.PORT || 4173);
  for (const p of ["/../package.json", "/..%2fpackage.json", "/%2e%2e%2fpackage.json", "/%00", "/%E0%A4%A"]) {
    const status = await new Promise((resolve, reject) => {
      http.get({ host: "127.0.0.1", port, path: p }, (res) => { res.resume(); resolve(res.statusCode); }).on("error", reject);
    });
    expect([400, 403, 404], p).toContain(status);
  }
});
