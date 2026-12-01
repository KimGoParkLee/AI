import AxeBuilder from "@axe-core/playwright";
import { test, expect, seed, farmSeed, go, upload, doneCard, requestSeed, dateSeedOrder, openAllDetails, LETTUCE_VALUES, REPORT, day, fillOrder } from "./helpers.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const rich = () =>
  farmSeed(
    [
      { id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES },
      { id: "B", m2: 800, crop: "벼", values: { ph: 5.8, ec: 0.78, om: 38, p: 151, k: 0.49, ca: 6.5, mg: 1.8 } },
    ],
    {},
    {
      "earthmatch-requests-v3": [requestSeed({ stage: 0 }), requestSeed({ no: "EM-R-2", stage: 3 }), requestSeed({ no: "EM-R-3", stage: 1, cancelled: true })],
      "earthmatch-order-v1": { last: dateSeedOrder(), history: [dateSeedOrder(), dateSeedOrder({ no: "EM-20261201-9999", date: day(-4) }), dateSeedOrder({ no: "EM-20261201-8888", cancelled: true })] },
    },
  );

async function check(page, label) {
  await openAllDetails(page);
  const results = await new AxeBuilder({ page }).options({ preload: false }).withTags(TAGS).analyze();
  const summary = results.violations.map((v) => v.id + ": " + v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | "));
  expect(summary, label + " 접근성 위반").toEqual([]);
}

const views = ["", "agency", "upload", "result", "prescription", "order", "orders", "paid", "applied", "progress"];

for (const view of views) {
  test("a11y: #" + (view || "landing") + " (내 농가)", async ({ page }) => {
    await seed(page, rich());
    await go(page, view);
    await check(page, view);
  });
  test("a11y: #" + (view || "landing") + " (데모 상태, 375px)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await go(page, "upload");
    await page.click("#load-sample");
    await go(page, view);
    await check(page, view + " 데모");
  });
}

test("a11y: 업로드 카드의 각 상태", async ({ page }) => {
  await go(page, "upload");
  await check(page, "빈 카드");
  await upload(page, "A", "a.txt", REPORT);
  await expect(doneCard(page)).toBeVisible();
  await check(page, "면적 없는 완료 카드");
  await upload(page, "A", "x.exe", "MZ");
  await expect(page.locator('#slots [role="alert"]').first()).toBeVisible();
  await check(page, "거부 메시지");
  await upload(page, "A", "a.pdf", "x", "application/pdf");
  await expect(doneCard(page)).toBeVisible();
  await check(page, "예시 값 카드");
});

test("a11y: 주문서 오류 상태", async ({ page }) => {
  await seed(page, rich());
  await go(page, "order");
  await fillOrder(page, { date: "2099-01-01" });
  await check(page, "주문 오류");
});

test("a11y: 저장 실패 배너", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("q", "QuotaExceededError"); }; });
  await go(page, "upload");
  await page.click("#load-sample");
  await expect(page.locator("[data-storage-banner]")).toBeVisible();
  await check(page, "배너");
});

test("a11y: 신청 수정 폼과 입력 오류 안내", async ({ page }) => {
  await seed(page, rich());
  await go(page, "progress");
  await page.locator('.req-card[data-no="EM-R-20261201-1111"] [data-edit-req]').click();
  await page.locator("[data-edit-phone]").fill("12");
  await page.locator("[data-save-edit]").click();
  await check(page, "신청 수정");
  await go(page, "agency");
  await page.fill("#area-A", "-3");
  await check(page, "면적 오류 안내");
  await go(page, "result");
  await page.locator('input[data-p="A"][data-k="ph"]').fill("99");
  await check(page, "검정값 오류 안내");
});
