import { test, expect, seed, farmSeed, ONE_FARM, go, store, upload, doneCard, fillOrder, visibleView, requestSeed, DEMO_WARN, REPORT, LETTUCE_VALUES, M2, day } from "./helpers.mjs";

const warn = (page, view) => visibleView(page, view).locator('[role="note"]', { hasText: DEMO_WARN });

test.describe("F01 면적 읽기", () => {
  for (const unit of ["kg/1,000㎡", "kg/1000m²", "kg/1000㎡"]) {
    test("F01 '" + unit + "'의 1,000㎡를 면적으로 읽지 않는다", async ({ page }) => {
      await go(page, "upload");
      await upload(page, "A", "a.txt", REPORT + "질소 추천량: 10 " + unit + "\n");
      await expect(doneCard(page)).toBeVisible();
      await go(page, "agency");
      await expect(page.locator("#area-A")).toHaveValue("0");
    });
  }
  test("F01 '면적: 500평'이 있으면 라벨 없는 ㎡보다 우선한다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500평\n" + REPORT + "질소 추천량: 10 kg/1,000㎡\n");
    await expect(doneCard(page)).toBeVisible();
    await go(page, "agency");
    await expect(page.locator("#area-A")).toHaveValue(String(Math.round(500 * M2)));
  });
  test("F01 라벨 없는 ㎡는 면적으로 읽는다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "상추 2,221㎡ 토양검정\n" + REPORT);
    await expect(doneCard(page)).toBeVisible();
    await go(page, "agency");
    await expect(page.locator("#area-A")).toHaveValue("2221");
  });
});

test.describe("F02 면적 0 필지", () => {
  test("F02 면적이 0이면 주문서에서 빠지고 모두 빠지면 결제할 수 없다", async ({ page }) => {
    await seed(page, farmSeed([{ id: "A", m2: 0, crop: "상추", values: LETTUCE_VALUES }]));
    await go(page, "order");
    await expect(page.locator(".order-table")).toHaveCount(0);
    await fillOrder(page);
    await expect(page.locator("#pay-button")).toBeDisabled();
    await go(page, "prescription");
    await expect(visibleView(page, "prescription").locator(".senior-card").first()).toContainText("면적을 입력해 주세요");
  });
  test("F02 한 필지만 0이면 나머지로 주문하고 빠진 필지를 알려 준다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES },
      { id: "B", m2: 0, crop: "상추", values: LETTUCE_VALUES },
    ]));
    await go(page, "order");
    await expect(page.locator(".order-table tbody tr")).toHaveCount(1);
    await expect(visibleView(page, "order")).toContainText("필지 2");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    const o = await store(page, "earthmatch-order-v1");
    expect(o.history[0].items).toHaveLength(1);
    expect(o.history[0].items[0].bags).toBeGreaterThan(0);
  });
});

test.describe("F03 면적·작물을 업로드 카드에서 입력", () => {
  test("F03 면적을 못 읽으면 입력칸이 나오고 읽은 항목만 '처방서에서 읽음'이다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", REPORT);
    const card = page.locator('.pcard[data-card="A"]');
    await expect(doneCard(page)).toBeVisible();
    await expect(card.locator('[data-area="A"]')).toBeVisible();
    await expect(card.locator('[data-crop-select="A"]')).toBeVisible();
    await expect(card.locator(".pcard-read span", { hasText: "처방서에서 읽음" })).toHaveCount(1);
    await expect(card).toContainText("직접 입력해 주세요");
  });
  test("F03 면적을 입력하는 동안 포커스와 값이 유지된다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", REPORT);
    const input = page.locator('#slots [data-area="A"]');
    await input.click();
    await input.pressSequentially("1500", { delay: 20 });
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("1500");
    const farm = await store(page, "pilji-farm-v1");
    expect(Math.round(farm.parcels[0].area * M2)).toBe(1500);
    await page.locator('#slots [data-crop-select="A"]').selectOption("벼");
    expect((await store(page, "pilji-farm-v1")).parcels[0].crop).toBe("벼");
  });
});

test.describe("F04 예시 값 경고", () => {
  test("F04 데모 버튼은 모든 단계에 경고를 띄우고 주문 기록에 demo를 남긴다", async ({ page }) => {
    await go(page, "upload");
    await page.click("#load-sample");
    await expect(warn(page, "upload")).toBeVisible();
    await expect(page.locator(".pcard-read span", { hasText: "예시 값" }).first()).toBeVisible();
    for (const view of ["result", "prescription", "order"]) {
      await go(page, view);
      await expect(warn(page, view)).toBeVisible();
    }
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(warn(page, "paid")).toBeVisible();
    await go(page, "orders");
    await expect(warn(page, "orders").first()).toBeVisible();
    expect((await store(page, "earthmatch-order-v1")).history[0].demo).toBe(true);
  });
  test("F04 PDF를 올리면 예시 값으로 채우고 경고한다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.pdf", "%PDF-1.4 x", "application/pdf");
    await expect(doneCard(page)).toBeVisible();
    await expect(warn(page, "upload")).toBeVisible();
    await expect(page.locator('.pcard[data-card="A"] .pcard-read span', { hasText: "예시 값" }).first()).toBeVisible();
    await expect(page.locator('.pcard[data-card="A"]')).not.toContainText("처방서에서 읽음");
    await go(page, "result");
    await expect(warn(page, "result")).toBeVisible();
  });
  test("F04 직접 올린 텍스트 검정서에는 경고가 없다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\n" + REPORT);
    await expect(doneCard(page)).toBeVisible();
    for (const view of ["upload", "result", "prescription"]) {
      await go(page, view);
      await expect(visibleView(page, view).locator('[role="note"]:visible', { hasText: "예시 값으로 계산" })).toHaveCount(0);
    }
  });
});

test.describe("F05 데모와 내 농가", () => {
  test("F05 데모에서 '처음부터 다시'를 눌러도 내 저장값이 남고 복원된다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    await page.click("#load-sample");
    await expect(page.locator("#slots .pcard")).toHaveCount(3);
    await page.click("#reset-upload");
    expect((await store(page, "earthmatch-report-v3-필지별")).A.ph).toBe(6.1);
    expect((await store(page, "earthmatch-my-parcels")).parcels).toHaveLength(1);
    await expect(page.locator("#slots .pcard")).toHaveCount(1);
    await expect(doneCard(page)).toBeVisible();
  });
  test("F05 데모에서 내 농가를 바꾸려면 확인하고, 취소하면 아무것도 바꾸지 않는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    const mine = await store(page, "earthmatch-my-parcels");
    await page.click("#load-sample");
    let dialogs = 0;
    page.on("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("#add-parcel-card");
    await upload(page, "A", "b.txt", "면적: 300㎡\n" + REPORT);
    await page.waitForTimeout(300);
    expect(dialogs).toBeGreaterThanOrEqual(2);
    expect(await store(page, "earthmatch-my-parcels")).toEqual(mine);
    expect((await store(page, "earthmatch-report-v3-필지별")).A.ph).toBe(6.1);
    await expect(page.locator("#slots .pcard")).toHaveCount(3);
    await expect(warn(page, "upload")).toBeVisible();
  });
  test("F05 확인하면 진행한다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    await page.click("#load-sample");
    page.once("dialog", (d) => d.accept());
    await page.click("#add-parcel-card");
    await expect(page.locator("#slots .pcard")).toHaveCount(4);
  });
  test("F05 저장한 내 농가가 없으면 묻지 않는다", async ({ page }) => {
    await go(page, "upload");
    let dialogs = 0;
    page.on("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("#load-sample");
    await page.click("#add-parcel-card");
    expect(dialogs).toBe(0);
    await expect(page.locator("#slots .pcard")).toHaveCount(4);
  });
});

test.describe("F06 손상된 저장값", () => {
  const cases = {
    "requests가 배열이 아님": [{ "earthmatch-requests-v3": '{"a":1}' }, "progress", "earthmatch-requests-v3"],
    "parcels에 null": [{ "pilji-farm-v1": '{"place":"x","crop":"필지별","parcels":[null]}' }, "upload", "pilji-farm-v1"],
    "중복 id와 비정상 면적": [
      { "pilji-farm-v1": '{"province":"경기도","place":"수원시","crop":"필지별","parcels":[{"id":"A","area":5,"crop":"상추"},{"id":"A","area":6,"crop":"상추"},{"id":"B","area":-1,"crop":"상추"},{"id":"C","area":1e99,"crop":"상추"}]}' },
      "upload", "pilji-farm-v1",
    ],
    "orders history 항목에 items 없음": [
      { "earthmatch-order-v1": '{"history":[{"no":"1"},null,7]}' }, "orders", "earthmatch-order-v1",
    ],
    "my-parcels 손상": [{ "earthmatch-my-parcels": '"junk"' }, "upload", "earthmatch-my-parcels"],
    "province 이상": [
      { "pilji-farm-v1": '{"province":5,"place":"수원시","crop":"필지별","parcels":[{"id":"A","area":5,"crop":"상추"}]}' },
      "agency", "pilji-farm-v1",
    ],
    "stage 비숫자": [
      { "earthmatch-requests-v3": '[{"no":"EM-R-1","stage":"x","name":"a","phone":"b","createdAt":"zz","parcels":[{"id":"A","area":10,"crop":"상추"}]}]' },
      "progress", "earthmatch-requests-v3",
    ],
    "values 항목 이상형": [
      { "earthmatch-report-v3-필지별": '{"A":"str","B":[1],"C":{"ph":"x","p":-4}}', "pilji-farm-v1": '{"province":"경기도","place":"수원시","crop":"필지별","parcels":[{"id":"A","area":5,"crop":"상추"},{"id":"C","area":5,"crop":"벼"}]}' },
      "upload", "earthmatch-report-v3-필지별",
    ],
    "prices 이상": [{ "earthmatch-prices-v2": '{"urea":"x","newKg":-1}' }, "prescription", "earthmatch-prices-v2"],
  };
  for (const [name, [items, view, key]] of Object.entries(cases)) {
    test("F06 " + name, async ({ page }) => {
      await seed(page, items, true);
      await go(page, view);
      await expect(visibleView(page, view)).toBeVisible();
      await expect(page.locator("#slots .pcard").first()).toBeAttached();
      expect(await page.evaluate((k) => localStorage.getItem(k + ".bak"), key), "원본을 .bak에 백업").toBe(items[key]);
    });
  }
  test("F06 손상된 신청 중 정상 항목은 살린다", async ({ page }) => {
    const good = requestSeed();
    await seed(page, { "earthmatch-requests-v3": [null, { no: "x" }, good, 4] });
    await go(page, "progress");
    await expect(page.locator(".req-card")).toHaveCount(1);
  });
});

test.describe("F07 저장 실패", () => {
  const failKey = (prefix) => `(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (${prefix === "*" ? "true" : `k.startsWith('${prefix}')`}) throw new DOMException('quota', 'QuotaExceededError'); return o.call(this, k, v); }; })();`;
  test("F07 신청을 저장하지 못하면 완료 화면으로 가지 않는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await page.addInitScript({ content: failKey("earthmatch-requests") });
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(page.locator("#request-status")).toContainText("저장하지 못했습니다");
    await expect(visibleView(page, "applied")).toHaveCount(0);
    await expect(visibleView(page, "agency")).toBeVisible();
    expect(await store(page, "earthmatch-requests-v3")).toBeNull();
  });
  test("F07 주문을 저장하지 못하면 결제 완료 화면으로 가지 않는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await page.addInitScript({ content: failKey("earthmatch-order") });
    await go(page, "order");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(page.locator("#order-status")).toContainText("저장하지 못했습니다");
    await expect(visibleView(page, "paid")).toHaveCount(0);
    await page.goto("/index.html#paid");
    await expect(visibleView(page, "paid")).toContainText("결제한 주문이 없습니다");
  });
  test("F07 일반 저장 실패는 상단 배너를 한 번만 띄운다", async ({ page }) => {
    await page.addInitScript({ content: failKey("*") });
    await go(page, "upload");
    await page.click("#load-sample");
    await page.click("#add-parcel-card");
    await page.click("#reset-upload");
    await expect(page.locator("[data-storage-banner]")).toHaveCount(1);
    await expect(page.locator("[data-storage-banner]")).toContainText("저장하지 못했습니다");
  });
});

test.describe("F08 중복 제출", () => {
  test("F08 신청을 연속으로 제출해도 한 건만 만든다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.evaluate(() => { const b = document.getElementById("submit-request"); b.click(); b.click(); b.click(); });
    await expect(visibleView(page, "applied")).toBeVisible();
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(1);
  });
  test("F08 결제를 연속으로 제출해도 한 건만 만든다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    await fillOrder(page);
    await page.evaluate(() => { document.getElementById("order-form").requestSubmit(); document.getElementById("order-form").requestSubmit(); });
    await expect(visibleView(page, "paid")).toBeVisible();
    expect((await store(page, "earthmatch-order-v1")).history).toHaveLength(1);
  });
  test("F08 같은 화면에서 다시 신청하면 새 건이 생긴다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    await go(page, "agency");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(2);
  });
});

void day;
