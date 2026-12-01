import { test, expect, seed, go, store, requestSeed, dateSeedOrder, openAllDetails, visibleView, day } from "./helpers.mjs";

test.describe("C01 신청 수정", () => {
  test("C01 도착 전에는 이름·연락처를 고칠 수 있고 검증은 신청과 같다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 1 })] });
    await go(page, "progress");
    await page.click("[data-edit-req]");
    const form = page.locator("[data-edit-form]");
    await expect(form).toBeVisible();
    await form.locator("[data-edit-name]").fill("김철수");
    await form.locator("[data-edit-phone]").fill("12345");
    await form.locator("[data-save-edit]").click();
    await expect(form).toContainText("연락처");
    expect((await store(page, "earthmatch-requests-v3"))[0].name).toBe("홍길동");
    await form.locator("[data-edit-phone]").fill("010-9999-8888");
    await form.locator("[data-save-edit]").click();
    const r = (await store(page, "earthmatch-requests-v3"))[0];
    expect([r.name, r.phone]).toEqual(["김철수", "010-9999-8888"]);
    await openAllDetails(page);
    await expect(page.locator(".req-card").first()).toContainText("김철수");
  });
  test("C01 처방서가 도착하면 고칠 수 없다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    await expect(page.locator("[data-edit-req]")).toHaveCount(0);
  });
});

test.describe("C02 신청 취소·기록 지우기", () => {
  test("C02 도착 전 신청을 취소하면 '취소됨'으로 남고 다음 단계로 못 간다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 1 })] });
    await go(page, "progress");
    await expect(page.locator("[data-delete-req]")).toHaveCount(0);
    page.once("dialog", (d) => d.dismiss());
    await page.click("[data-cancel-req]");
    expect((await store(page, "earthmatch-requests-v3"))[0].cancelled).toBeFalsy();
    page.once("dialog", (d) => d.accept());
    await page.click("[data-cancel-req]");
    await expect(page.locator(".req-state")).toHaveText("취소됨");
    await expect(page.locator("[data-demo-next]")).toHaveCount(0);
    await expect(page.locator("[data-edit-req]")).toHaveCount(0);
    expect((await store(page, "earthmatch-requests-v3"))[0].cancelled).toBe(true);
    page.once("dialog", (d) => d.accept());
    await page.click("[data-delete-req]");
    await expect(page.locator(".req-card")).toHaveCount(0);
    expect(await store(page, "earthmatch-requests-v3")).toEqual([]);
  });
  test("C02 처방서가 도착한 기록은 지울 수 있고 취소는 못 한다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    await expect(page.locator("[data-cancel-req]")).toHaveCount(0);
    page.once("dialog", (d) => d.accept());
    await page.click("[data-delete-req]");
    await expect(page.locator(".req-card")).toHaveCount(0);
  });
});

test.describe("C03 주문 취소·기록 지우기", () => {
  test("C03 도착 예정일 전 주문은 취소하고, 지난 주문은 기록을 지운다", async ({ page }) => {
    const soon = dateSeedOrder({ no: "EM-20261201-1001", date: day(5) });
    const past = dateSeedOrder({ no: "EM-20261201-1002", date: day(-3) });
    await seed(page, { "earthmatch-order-v1": { last: soon, history: [soon, past] } });
    await go(page, "orders");
    await openAllDetails(page);
    await expect(page.locator('[data-cancel-order="EM-20261201-1002"]')).toHaveCount(0);
    await expect(page.locator('[data-delete-order="EM-20261201-1001"]')).toHaveCount(0);
    page.once("dialog", (d) => d.dismiss());
    await page.click('[data-cancel-order="EM-20261201-1001"]');
    expect((await store(page, "earthmatch-order-v1")).history[0].cancelled).toBeFalsy();
    page.once("dialog", (d) => d.accept());
    await page.click('[data-cancel-order="EM-20261201-1001"]');
    await expect(page.locator(".order-card").first().locator(".order-state")).toHaveText("주문 취소");
    const after = await store(page, "earthmatch-order-v1");
    expect(after.history.find((o) => o.no === "EM-20261201-1001").cancelled).toBe(true);
    expect(after.last?.no).not.toBe("EM-20261201-1001");
    await openAllDetails(page);
    page.once("dialog", (d) => d.accept());
    await page.click('[data-delete-order="EM-20261201-1002"]');
    await expect(page.locator(".order-card")).toHaveCount(1);
    page.once("dialog", (d) => d.accept());
    await page.click('[data-delete-order="EM-20261201-1001"]');
    await expect(page.locator(".order-card")).toHaveCount(0);
    const end = await store(page, "earthmatch-order-v1");
    expect(end.history).toEqual([]);
    expect(end.last ?? null).toBeNull();
  });
});

test.describe("C04 기록 모두 지우기", () => {
  test("C04 이 기기의 우리 기록만 지우고 처음 화면으로 돌아간다", async ({ page }) => {
    await go(page, "upload");
    await page.evaluate(() => {
      localStorage.setItem("earthmatch-requests-v3", "[]");
      localStorage.setItem("earthmatch-requests-v3.bak", "x");
      localStorage.setItem("pilji-farm-v1", "{}");
      localStorage.setItem("other-app", "keep");
    });
    page.once("dialog", (d) => d.dismiss());
    await page.click("#clear-all");
    expect(await page.evaluate(() => localStorage.getItem("pilji-farm-v1"))).toBe("{}");
    page.once("dialog", (d) => d.accept());
    await page.click("#clear-all");
    await expect(visibleView(page, "landing")).toBeVisible();
    const keys = await page.evaluate(() => Object.keys(localStorage));
    expect(keys.filter((k) => k.startsWith("pilji-") || k.startsWith("earthmatch-"))).toEqual([]);
    expect(keys).toContain("other-app");
  });
});
