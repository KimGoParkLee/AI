import { test, expect, seed, ONE_FARM, go, store, upload, doneCard, requestSeed, dateSeedOrder, visibleView, fillOrder, M2 } from "../e2e/helpers.mjs";

// 시간 상한은 CI에서 흔들리지 않게 넉넉히 잡고, 실제 측정값은 항상 출력한다.
const report = (name, ms, limit) => {
  console.log(`[stress] ${name}: ${Math.round(ms)}ms (상한 ${limit}ms)`);
  test.info().annotations.push({ type: "측정", description: `${name} ${Math.round(ms)}ms` });
};

test("필지 6개 추가·삭제를 100번 반복해도 상태가 맞다", async ({ page }) => {
  await go(page, "upload");
  const ms = await page.evaluate(() => {
    const t0 = performance.now();
    for (let round = 0; round < 100; round++) {
      while (document.querySelectorAll("#slots .pcard").length < 6) document.getElementById("add-parcel-card").click();
      while (document.querySelectorAll("#slots .pcard").length > 1) {
        const buttons = document.querySelectorAll("#slots [data-remove]:not([disabled])");
        buttons[buttons.length - 1].click();
      }
    }
    return performance.now() - t0;
  });
  report("필지 추가·삭제 100회", ms, 60000);
  expect(ms).toBeLessThan(60000);
  await expect(page.locator("#slots .pcard")).toHaveCount(1);
  expect((await store(page, "pilji-farm-v1")).parcels).toHaveLength(1);
});

test("신청·주문 각 500건을 화면에 그린다", async ({ page }) => {
  const requests = Array.from({ length: 500 }, (_, i) => requestSeed({ no: "EM-R-20260101-" + (1000 + i), stage: i % 4, name: "농가" + i }));
  const history = Array.from({ length: 500 }, (_, i) => dateSeedOrder({ no: "EM-20260101-" + (1000 + i), date: i % 2 ? "2026-01-05" : "2027-06-05" }));
  await seed(page, { ...ONE_FARM(), "earthmatch-requests-v3": requests, "earthmatch-order-v1": { history, last: history[0] } });
  let t0 = Date.now();
  await go(page, "progress");
  await expect(page.locator(".req-card")).toHaveCount(500);
  report("신청 500건 화면", Date.now() - t0, 15000);
  expect(Date.now() - t0).toBeLessThan(15000);
  t0 = Date.now();
  await go(page, "orders");
  await expect(page.locator(".order-card")).toHaveCount(500);
  report("주문 500건 화면", Date.now() - t0, 15000);
  expect(Date.now() - t0).toBeLessThan(15000);
  t0 = Date.now();
  await go(page, "progress");
  await page.locator(".req-card [data-demo-next]").first().click();
  report("신청 500건에서 단계 올리기", Date.now() - t0, 10000);
  expect(Date.now() - t0).toBeLessThan(10000);
  expect(await store(page, "earthmatch-requests-v3")).toHaveLength(500);
});

test("빠른 입력 300번에도 값과 저장이 맞다", async ({ page }) => {
  await go(page, "agency");
  const ms = await page.evaluate(() => {
    const input = document.getElementById("area-A");
    const t0 = performance.now();
    for (let i = 1; i <= 300; i++) {
      input.value = String(i * 7);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return performance.now() - t0;
  });
  report("면적 입력 300회", ms, 20000);
  expect(ms).toBeLessThan(20000);
  expect(Math.round((await store(page, "pilji-farm-v1")).parcels[0].area * M2)).toBe(2100);
  const typed = Date.now();
  await page.locator("#area-A").fill("");
  await page.locator("#area-A").pressSequentially("1234567", { delay: 0 });
  report("키보드로 7글자 입력", Date.now() - typed, 10000);
  await expect(page.locator("#area-A")).toHaveValue("1234567");
});

test("1MB 텍스트와 ReDoS 패턴을 시간 안에 읽는다", async ({ page }) => {
  await go(page, "upload");
  const line = "유기물: 5\n";
  const body = line.repeat(Math.floor((1024 * 1024) / Buffer.byteLength(line)));
  expect(Buffer.byteLength(body)).toBeLessThanOrEqual(1024 * 1024);
  const t0 = Date.now();
  await upload(page, "A", "big.txt", body);
  await expect(doneCard(page)).toContainText("검정 수치");
  report("1MB 텍스트 업로드", Date.now() - t0, 10000);
  expect(Date.now() - t0).toBeLessThan(10000);
  const times = await page.evaluate(() => {
    const MB = 1024 * 1024;
    const inputs = {
      공백: " ".repeat(MB),
      쉼표숫자: "1,".repeat(MB / 2),
      파이프줄: "|\n".repeat(MB / 2),
      "표 머리 반복": "| 항목 | 현재 |\n".repeat(MB / 20),
      "원자료 첫줄": "pH, OM, P, K, Ca, Mg " + "1 a ".repeat(MB / 4),
      라벨반복: "유기물:".repeat(MB / 4),
      "㎡ 반복": "1㎡".repeat(MB / 3),
      "긴 숫자열": "9".repeat(MB) + "㎡",
      "공백 뒤 콜론": " ".repeat(MB / 2) + ":",
    };
    return Object.entries(inputs).map(([name, text]) => {
      const t = performance.now();
      EarthmatchCore.parseTextReport(text, "상추");
      EarthmatchCore.readCropArea(text);
      return [name, performance.now() - t];
    });
  });
  for (const [name, ms] of times) {
    report("ReDoS " + name, ms, 3000);
    expect(ms, name).toBeLessThan(3000);
  }
});

test("저장 공간이 가득 차도 앱이 깨지지 않고 알려 준다", async ({ page }) => {
  await seed(page, ONE_FARM());
  await go(page, "agency");
  await page.evaluate(() => {
    try {
      for (let i = 0; i < 100; i++) localStorage.setItem("junk" + i, "x".repeat(1 << 20));
    } catch {}
    try {
      for (let i = 0; i < 100000; i++) localStorage.setItem("fill" + i, "x".repeat(256));
    } catch {}
    try {
      for (let i = 0; i < 100000; i++) localStorage.setItem("f" + i, "x");
    } catch {}
  });
  await page.fill("#req-name", "홍길동");
  await page.fill("#req-phone", "010-1234-5678");
  await page.click("#submit-request");
  await expect(page.locator("#request-status")).toContainText("저장하지 못했습니다");
  await expect(visibleView(page, "agency")).toBeVisible();
  await go(page, "order");
  await fillOrder(page);
  await page.click("#pay-button");
  await expect(page.locator("#order-status")).toContainText("저장하지 못했습니다");
  await expect(page.locator("[data-storage-banner]")).toHaveCount(1);
});
