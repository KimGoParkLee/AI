import { test, expect, seed, farmSeed, go, requestSeed, dateSeedOrder, openAllDetails, LETTUCE_VALUES, day } from "./helpers.mjs";

const views = ["", "agency", "upload", "result", "prescription", "order", "orders", "paid", "applied", "progress"];
const seeds = () =>
  farmSeed([{ id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES }], {}, {
    "earthmatch-requests-v3": [requestSeed({ stage: 1 }), requestSeed({ no: "EM-R-2", stage: 3 })],
    "earthmatch-order-v1": { last: dateSeedOrder(), history: [dateSeedOrder(), dateSeedOrder({ no: "EM-20261201-9999", date: day(-4) })] },
  });

for (const width of [320, 375, 768, 1440]) {
  test("가로 넘침 없음: " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page, seeds());
    for (const demo of [false, true]) {
      if (demo) {
        await go(page, "upload");
        await page.click("#load-sample");
      }
      for (const view of views) {
        await go(page, view);
        await openAllDetails(page);
        const over = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        expect(over.sw, "#" + view + (demo ? " 데모" : "") + " @" + width).toBeLessThanOrEqual(over.cw);
      }
    }
  });
}

// 대체 글꼴(Pretendard를 못 받은 기기)은 글자 폭이 더 넓다. CI의 Linux WebKit에서 실제로 넘쳤다.
test("N07 글자 폭이 넓어져도 320px 처방 화면이 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await go(page, "upload");
  await page.click("#load-sample");
  await go(page, "prescription");
  await openAllDetails(page);
  await page.evaluate(() => (document.body.style.letterSpacing = "7px"));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});
