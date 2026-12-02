// 변이 시험에서 살아남았던 동작을 직접 확인하는 시험(M01~M03). 화면에서 숨긴 버튼만 믿지 않고 핸들러 가드까지 본다.
import { test, expect, seed, ONE_FARM, go, store, upload, fillOrder, visibleView, requestSeed, dateSeedOrder, openAllDetails, day } from "./helpers.mjs";

const NO = "EM-R-20261201-1111";
const ONO = "EM-20261201-1001";
const acceptDialogs = (page) => page.on("dialog", (d) => d.accept());

/** 화면에 없는 버튼(또는 폼)을 카드 안에 만들어 눌러 본다. 핸들러가 스스로 상태를 지키는지 확인한다. */
const press = (page, host, attr, value = "") =>
  page.evaluate(
    ([sel, name, v]) => {
      const el = document.querySelector(sel);
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute(name, v);
      el.appendChild(b);
      b.click();
      b.remove();
    },
    [host, attr, value],
  );

test.describe("M02 이스케이프", () => {
  const payload = `" autofocus onfocus="window.__x=1" x='&amp;<b>&quot;`; // 60자 이하
  test("M02 신청 수정 폼은 큰따옴표·작은따옴표·&·<를 값 그대로 보존하고 속성을 탈출하지 못한다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ no: NO, stage: 1, name: payload })] });
    await go(page, "progress");
    await page.click("[data-edit-req]");
    const input = page.locator("[data-edit-name]");
    await expect(input).toHaveValue(payload);
    expect(await input.evaluate((el) => [...el.attributes].map((a) => a.name).sort())).toEqual(["aria-label", "autocomplete", "data-edit-name", "maxlength", "value"]);
    expect(await page.evaluate(() => window.__x)).toBeUndefined();
    // 저장해도 값이 바뀌지 않는다
    await page.locator("[data-edit-phone]").fill("010-9999-8888");
    await page.locator("[data-save-edit]").click();
    expect((await store(page, "earthmatch-requests-v3"))[0].name).toBe(payload);
  });
  test("M02 신청·주문 화면의 텍스트는 입력한 글자 그대로다", async ({ page }) => {
    const text = `A&amp;B "큰" '작은' <i>x</i>`;
    const order = dateSeedOrder({ name: text, address: text, memo: text, method: text });
    await seed(page, {
      "earthmatch-requests-v3": [requestSeed({ no: NO, stage: 1, name: text })],
      "earthmatch-order-v1": { last: order, history: [order] },
    });
    await go(page, "progress");
    await openAllDetails(page);
    await expect(page.locator(".req-card dt", { hasText: "신청인" }).locator("xpath=following-sibling::dd")).toHaveText(text);
    for (const view of ["orders", "paid"]) {
      await go(page, view);
      await openAllDetails(page);
      const v = visibleView(page, view);
      await expect(v.locator("dt", { hasText: "받는 분" }).locator("xpath=following-sibling::dd").first()).toContainText(text);
      await expect(v.locator("dt", { hasText: "결제 수단" }).locator("xpath=following-sibling::dd").first()).toHaveText(text);
      await expect(v.locator("i")).toHaveCount(0);
    }
  });
});

test.describe("M03 저장소 재읽기(storage 이벤트 없이)", () => {
  const blockEvents = (page) => page.addInitScript(() => window.addEventListener("storage", (e) => e.stopImmediatePropagation(), true));
  test("F25 쓰기 직전에 저장소를 다시 읽어 다른 탭이 지운 신청을 되살리지 않는다", async ({ context, page }) => {
    await blockEvents(page);
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ no: "EM-R-A1" }), requestSeed({ no: "EM-R-B2", name: "이영희" })] });
    await go(page, "progress");
    const other = await context.newPage();
    await other.goto("/index.html");
    await other.evaluate(() => {
      const list = JSON.parse(localStorage.getItem("earthmatch-requests-v3")).filter((r) => r.no !== "EM-R-B2");
      list.push({ ...list[0], no: "EM-R-C3" });
      localStorage.setItem("earthmatch-requests-v3", JSON.stringify(list));
    });
    await expect(page.locator(".req-card")).toHaveCount(2); // 이벤트가 오지 않아 화면은 그대로다
    await page.locator('.req-card[data-no="EM-R-A1"] [data-demo-next]').click();
    const list = await store(page, "earthmatch-requests-v3");
    expect(list.map((r) => [r.no, r.stage]).sort()).toEqual([["EM-R-A1", 1], ["EM-R-C3", 0]]);
    await other.close();
  });
  test("F25 주문도 쓰기 직전에 다시 읽어 다른 탭의 주문을 덮지 않는다", async ({ context, page }) => {
    await blockEvents(page);
    await seed(page, ONE_FARM());
    await go(page, "order");
    const other = await context.newPage();
    await other.goto("/index.html");
    await other.evaluate((o) => localStorage.setItem("earthmatch-order-v1", JSON.stringify({ history: [o], last: o })), dateSeedOrder({ no: "EM-20261201-7777" }));
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    const nos = (await store(page, "earthmatch-order-v1")).history.map((o) => o.no);
    expect(nos).toHaveLength(2);
    expect(nos).toContain("EM-20261201-7777");
    await other.close();
  });
  test("F25 신청 제출도 다른 탭이 방금 넣은 신청을 지키고 새 신청을 더한다", async ({ context, page }) => {
    await blockEvents(page);
    await seed(page, ONE_FARM());
    await go(page, "agency");
    const other = await context.newPage();
    await other.goto("/index.html");
    await other.evaluate((r) => localStorage.setItem("earthmatch-requests-v3", JSON.stringify([r])), requestSeed({ no: "EM-R-OTHER" }));
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    expect((await store(page, "earthmatch-requests-v3")).map((r) => r.no)).toContain("EM-R-OTHER");
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(2);
    await other.close();
  });
});

test.describe("M01 상태 조건은 핸들러가 스스로 지킨다", () => {
  const card = (no = NO) => `.req-card[data-no="${no}"]`;
  test("A32 처방서가 도착한 신청은 취소 핸들러가 막는다", async ({ page }) => {
    acceptDialogs(page);
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    await press(page, card(), "data-cancel-req");
    const r = (await store(page, "earthmatch-requests-v3"))[0];
    expect([r.stage, r.cancelled ?? false]).toEqual([3, false]);
  });
  test("A33 진행 중인 신청은 기록 지우기 핸들러가 막는다", async ({ page }) => {
    acceptDialogs(page);
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 1 })] });
    await go(page, "progress");
    await press(page, card(), "data-delete-req");
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(1);
  });
  for (const [label, over] of [["도착한", { stage: 3 }], ["취소한", { stage: 1, cancelled: true }]]) {
    test(`A34 ${label} 신청은 수정 핸들러가 막는다`, async ({ page }) => {
      await seed(page, { "earthmatch-requests-v3": [requestSeed(over)] });
      await go(page, "progress");
      await page.evaluate((sel) => {
        const host = document.querySelector(sel);
        const form = document.createElement("form");
        form.setAttribute("data-edit-form", "");
        form.innerHTML = '<input data-edit-name value="바뀐이름"><input data-edit-phone value="010-1111-2222"><p data-edit-status></p><button type="submit"></button>';
        host.appendChild(form);
        form.requestSubmit();
      }, card());
      const r = (await store(page, "earthmatch-requests-v3"))[0];
      expect([r.name, r.phone]).toEqual(["홍길동", "010-1234-5678"]);
    });
  }
  test("A35 취소한 신청은 다음 단계 핸들러가 막는다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 1, cancelled: true })] });
    await go(page, "progress");
    await press(page, card(), "data-demo-next");
    expect((await store(page, "earthmatch-requests-v3"))[0].stage).toBe(1);
  });
  test("A36 다음 단계는 처방서 도착(3)을 넘지 않는다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    await press(page, card(), "data-demo-next");
    const raw = await page.evaluate(() => JSON.parse(localStorage.getItem("earthmatch-requests-v3"))[0].stage);
    expect(raw).toBe(3);
  });
  test("A30 도착 예정일 당일 주문은 취소 핸들러가 막는다", async ({ page }) => {
    acceptDialogs(page);
    const o = dateSeedOrder({ no: ONO, date: day(0) });
    await seed(page, { "earthmatch-order-v1": { last: o, history: [o] } });
    await go(page, "orders");
    await expect(page.locator("[data-cancel-order]")).toHaveCount(0);
    await press(page, ".order-card", "data-cancel-order", ONO);
    expect((await store(page, "earthmatch-order-v1")).history[0].cancelled ?? false).toBe(false);
  });
  test("A31 배송 전 주문은 기록 지우기 핸들러가 막는다", async ({ page }) => {
    acceptDialogs(page);
    const o = dateSeedOrder({ no: ONO, date: day(5) });
    await seed(page, { "earthmatch-order-v1": { last: o, history: [o] } });
    await go(page, "orders");
    await press(page, ".order-card", "data-delete-order", ONO);
    expect((await store(page, "earthmatch-order-v1")).history).toHaveLength(1);
  });
  test("A31 도착 당일 주문은 기록을 지울 수 있다", async ({ page }) => {
    acceptDialogs(page);
    const o = dateSeedOrder({ no: ONO, date: day(0) });
    await seed(page, { "earthmatch-order-v1": { last: o, history: [o] } });
    await go(page, "orders");
    await page.click(`[data-delete-order="${ONO}"]`);
    await expect(page.locator(".order-card")).toHaveCount(0);
  });
  test("A14 신청 기록 지우기는 확인을 거절하면 그대로다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    page.once("dialog", (d) => d.dismiss());
    await page.click("[data-delete-req]");
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(1);
    await expect(page.locator(".req-card")).toHaveCount(1);
  });
  test("A16 주문 기록 지우기는 확인을 거절하면 그대로다", async ({ page }) => {
    const o = dateSeedOrder({ no: ONO, date: day(-3) });
    await seed(page, { "earthmatch-order-v1": { last: o, history: [o] } });
    await go(page, "orders");
    page.once("dialog", (d) => d.dismiss());
    await page.click(`[data-delete-order="${ONO}"]`);
    expect((await store(page, "earthmatch-order-v1")).history).toHaveLength(1);
  });
});

test.describe("M01 입력 경계", () => {
  const PHONES = { ok: ["010-1234-5678", "01012345678", "02-123-4567", "031-123-4567", "0101234567"], bad: ["1012345678", "010-1234-567", "abc", "010 1234 5678", "010-1234-56789", "0-123-4567", "01-1234-5678a"] };
  test("A24 주문 연락처 형식", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    await fillOrder(page);
    for (const phone of PHONES.ok) {
      await page.fill("#ord-phone", phone);
      await expect(page.locator("#pay-button"), phone).toBeEnabled();
    }
    for (const phone of PHONES.bad) {
      await page.fill("#ord-phone", phone);
      await expect(page.locator("#pay-button"), phone).toBeDisabled();
      await expect(page.locator("#order-status")).toContainText("연락처");
    }
  });
  test("A25 신청 연락처 형식", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    for (const phone of PHONES.bad) {
      await page.fill("#req-phone", phone);
      await page.click("#submit-request");
      await expect(page.locator("#request-status"), phone).toContainText("연락처");
    }
    expect(await store(page, "earthmatch-requests-v3")).toBeNull();
    await page.fill("#req-phone", "02-123-4567");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
  });
  test("A26 수정 연락처 형식", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 1 })] });
    await go(page, "progress");
    await page.click("[data-edit-req]");
    for (const phone of PHONES.bad) {
      await page.locator("[data-edit-phone]").fill(phone);
      await page.locator("[data-save-edit]").click();
      await expect(page.locator("[data-edit-status]"), phone).toContainText("연락처");
    }
    expect((await store(page, "earthmatch-requests-v3"))[0].phone).toBe("010-1234-5678");
  });
  test("A27·A28 희망 도착일: 오늘은 안 되고 내일부터, 오늘로부터 1년까지", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    await fillOrder(page, { date: day(1) });
    await expect(page.locator("#pay-button")).toBeEnabled();
    await page.fill("#ord-date", day(0));
    await expect(page.locator("#pay-button")).toBeDisabled();
    await expect(page.locator("#order-status")).toContainText("희망 도착일");
    await page.fill("#ord-date", day(-1));
    await expect(page.locator("#pay-button")).toBeDisabled();
    const limit = new Date();
    limit.setFullYear(limit.getFullYear() + 1);
    const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    await page.fill("#ord-date", iso(limit));
    await expect(page.locator("#pay-button")).toBeEnabled();
    limit.setDate(limit.getDate() + 1);
    await page.fill("#ord-date", iso(limit));
    await expect(page.locator("#pay-button")).toBeDisabled();
  });
  test("A56 신청에 면적 0인 필지가 있으면 접수하지 않는다", async ({ page }) => {
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(page.locator("#request-status")).toContainText("필지 면적");
    expect(await store(page, "earthmatch-requests-v3")).toBeNull();
  });
  test("A55 알 수 없는 주소 조각(#foo)은 처음 화면으로", async ({ page }) => {
    for (const hash of ["foo", "__proto__", "constructor", "UPLOAD", "upload/"]) {
      await go(page, hash);
      await expect(page.locator("[data-view]:not([hidden])")).toHaveCount(1);
      await expect(visibleView(page, "landing"), hash).toBeVisible();
    }
  });
  test("A22 .bak은 처음 한 번만 만든다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": '{"a":1}', "earthmatch-requests-v3.bak": "처음 백업" }, true);
    await go(page, "progress");
    await expect(page.locator("#receipt .big-line")).toContainText("아직 신청한 대리검정이 없습니다");
    expect(await page.evaluate(() => localStorage.getItem("earthmatch-requests-v3.bak"))).toBe("처음 백업");
  });
  test("A45 무효한 가격은 저장하지 않는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "prescription");
    await openAllDetails(page);
    await page.fill("[data-price=urea]", "30000");
    expect(await store(page, "earthmatch-prices-v2")).toEqual({ urea: 30000, phos: 15700, potash: 16700, newKg: 10 });
    for (const bad of ["0", "", "10000001", "-5"]) {
      await page.fill("[data-price=newKg]", bad);
      await expect(page.locator("[data-price=newKg]").first()).toHaveAttribute("aria-invalid", "true");
    }
    expect(await store(page, "earthmatch-prices-v2")).toEqual({ urea: 30000, phos: 15700, potash: 16700, newKg: 10 });
    await page.fill("[data-price=newKg]", "0.5");
    expect((await store(page, "earthmatch-prices-v2")).newKg).toBe(0.5);
  });
});

test.describe("M01 저장 실패 뒤 재시도와 업로드 경쟁", () => {
  const failing = (prefix) =>
    `(() => { const o = Storage.prototype.setItem; window.__fail = true; Storage.prototype.setItem = function (k, v) { if (window.__fail && k.startsWith('${prefix}')) throw new DOMException('quota', 'QuotaExceededError'); return o.call(this, k, v); }; })();`;
  test("A51 신청 저장에 실패해도 다시 누르면 접수된다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await page.addInitScript({ content: failing("earthmatch-requests") });
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(page.locator("#request-status")).toContainText("저장하지 못했습니다");
    await page.evaluate(() => { window.__fail = false; });
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    expect(await store(page, "earthmatch-requests-v3")).toHaveLength(1);
  });
  test("A52 주문 저장에 실패해도 다시 누르면 결제된다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await page.addInitScript({ content: failing("earthmatch-order") });
    await go(page, "order");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(page.locator("#order-status")).toContainText("저장하지 못했습니다");
    await page.evaluate(() => { window.__fail = false; });
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    expect((await store(page, "earthmatch-order-v1")).history).toHaveLength(1);
  });
  test("A46 읽는 중에 필지를 지우고 다시 추가해도 옛 읽기 결과가 새 필지에 들어가지 않는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    await page.click("#add-parcel-card");
    await upload(page, "B", "x.pdf", "%PDF", "application/pdf");
    await expect(page.locator('.pcard[data-card="B"] .drop.reading')).toBeVisible();
    await page.click('#slots [data-remove="B"]');
    await page.click("#add-parcel-card");
    await expect(page.locator('.pcard[data-card="B"] .drop.reading')).toHaveCount(0);
    // 읽기(0.7초)가 끝날 때까지 기다린 뒤에도 새 필지는 비어 있어야 한다. 일어나지 않아야 하는 일이라 시간을 둔다.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));
    await expect(page.locator('.pcard[data-card="B"] .drop.done')).toHaveCount(0);
    expect(Object.keys(((await store(page, "earthmatch-report-v3-필지별")) || {}).B || {})).toEqual([]);
  });
});
