import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, seed, farmSeed, go, upload, requestSeed, dateSeedOrder, LETTUCE_VALUES, REPORT, openAllDetails } from "./helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

// 지시어 집합 전체를 정확히 비교한다. 하나라도 늘거나 줄거나 완화되면 실패한다.
const EXPECTED_CSP = {
  "default-src": ["'self'"],
  "script-src": ["'self'"],
  "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
  "font-src": ["https://cdn.jsdelivr.net"],
  "img-src": ["'self'", "data:"],
  "connect-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
};
const parseCsp = (value) =>
  Object.fromEntries(
    value
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...tokens] = d.split(/\s+/);
        return [name, tokens];
      }),
  );

test("보안 헤더가 배포 설정(vercel.json)대로 정확히 내려온다", async ({ page }) => {
  const res = await page.goto("/index.html");
  const h = res.headers();
  expect(parseCsp(h["content-security-policy"])).toEqual(EXPECTED_CSP);
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  const json = JSON.parse(fs.readFileSync(path.join(process.env.SITE_DIR || path.join(here, "../../soil-prescription/site"), "vercel.json"), "utf8"));
  expect(json.headers).toHaveLength(1);
  expect(json.headers[0].source).toBe("/(.*)");
  expect(json.headers[0].headers.map((x) => x.key).sort()).toEqual(["Content-Security-Policy", "Permissions-Policy", "Referrer-Policy", "X-Content-Type-Options"]);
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
