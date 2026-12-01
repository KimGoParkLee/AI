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
