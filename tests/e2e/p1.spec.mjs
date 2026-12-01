import { test, expect, seed, farmSeed, ONE_FARM, go, store, upload, doneCard, fillOrder, visibleView, requestSeed, dateSeedOrder, openAllDetails, LETTUCE_VALUES, REPORT, M2, day } from "./helpers.mjs";

const card = (page) => page.locator('.pcard[data-card="A"]');
const alertIn = (page) => page.locator('#slots [role="alert"]');

test.describe("F09 파일 형식·크기", () => {
  test("F09 허용하지 않는 형식·빈 파일·너무 큰 파일은 거부하고 이전 상태를 지킨다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "first.txt", "면적: 500㎡\n" + REPORT);
    await expect(doneCard(page)).toContainText("first.txt");
    const bad = [
      ["virus.exe", "MZ", "application/octet-stream"],
      ["empty.txt", "", "text/plain"],
      ["big.pdf", Buffer.alloc(10 * 1024 * 1024 + 1, 1), "application/pdf"],
      ["big.txt", Buffer.alloc(1024 * 1024 + 1, 97), "text/plain"],
      ["doc.docx", "PK", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ];
    for (const [name, body, mime] of bad) {
      await upload(page, "A", name, body, mime);
      await expect(alertIn(page).first(), name).toBeVisible();
      await expect(doneCard(page), name).toContainText("first.txt");
    }
    const farm = await store(page, "pilji-farm-v1");
    expect(Math.round(farm.parcels[0].area * M2)).toBe(500);
  });
  test("F09 txt·pdf·사진 형식은 받는다", async ({ page }) => {
    await go(page, "upload");
    for (const ext of ["jpg", "jpeg", "png", "webp", "heic", "heif", "gif", "pdf"]) {
      await upload(page, "A", "a." + ext, "x", ext === "pdf" ? "application/pdf" : "");
      await expect(card(page).locator(".drop.done"), ext).toContainText("a." + ext);
    }
  });
  test("F09 카드 밖에 파일을 놓아도 페이지를 떠나지 않는다", async ({ page }) => {
    await go(page, "upload");
    const prevented = await page.evaluate(() => {
      const out = [];
      for (const type of ["dragover", "drop"]) {
        const dt = new DataTransfer();
        dt.items.add(new File(["x"], "a.txt", { type: "text/plain" }));
        const ev = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(ev, "dataTransfer", { value: dt });
        document.body.dispatchEvent(ev);
        out.push(ev.defaultPrevented);
      }
      return out;
    });
    expect(prevented).toEqual([true, true]);
  });
});

test.describe("F10 인코딩", () => {
  const ko = (hex) => Buffer.from(hex, "hex");
  test("F10 CP949(EUC-KR) 텍스트를 읽는다", async ({ page }) => {
    await go(page, "upload");
    const body = Buffer.concat([ko("c0dbb9b03a20bbf3c3df0a"), ko("c0afb1e2b9b03a2035330a"), Buffer.from("pH: 6.1\n")]);
    await upload(page, "A", "euc.txt", body);
    await expect(doneCard(page)).toContainText("검정 수치 2개");
    await expect(page.locator('input[data-p="A"][data-k="om"]')).toHaveValue("53");
  });
  test("F10 UTF-16 BOM 텍스트를 읽는다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "u16.txt", Buffer.from("﻿pH: 6.1\n유기물: 53\n", "utf16le"));
    await expect(doneCard(page)).toContainText("검정 수치 2개");
  });
  test("F10 UTF-8 BOM 텍스트를 읽는다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "bom.txt", Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("pH: 6.1\n유기물: 53\n")]));
    await expect(doneCard(page)).toContainText("검정 수치 2개");
  });
});

test.describe("F11 천 단위 쉼표", () => {
  test("F11 마크다운 표와 줄 형식의 1,217을 읽고 '1,2'는 거부한다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "t.txt", "| 항목 | 현재 | 적정 |\n| pH | 6.1 | x |\n| 유효인산 | 1,217 | x |\n| 유기물 | 1,2 | x |\n");
    await expect(doneCard(page)).toContainText("검정 수치 2개");
    await expect(page.locator('input[data-p="A"][data-k="p"]')).toHaveValue("1217");
    await expect(page.locator('input[data-p="A"][data-k="om"]')).toHaveValue("");
    await upload(page, "A", "l.txt", "유효인산: 1,217\n유기물: 1,2\n");
    await expect(doneCard(page)).toContainText("검정 수치 1개");
  });
});

test.describe("F12 값 범위", () => {
  test("F12 범위를 벗어난 값은 읽지 않고 pH 0은 거부, EC 0은 받는다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "r.txt", "pH: 65\nEC: 0\n유기물: 5000\n면적: 99999999㎡\n");
    await expect(doneCard(page)).toContainText("검정 수치 1개");
    await expect(page.locator('input[data-p="A"][data-k="ec"]')).toHaveValue("0");
    await upload(page, "A", "r2.txt", "pH: 0\n");
    await expect(doneCard(page)).toContainText("수치를 찾지 못했습니다");
    await expect(page.locator('#slots [data-area="A"]')).toHaveValue("");
  });
  test("F12 직접 입력이 범위를 벗어나면 aria-invalid와 안내를 보이고 값을 비운다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "result");
    await openAllDetails(page);
    const ph = page.locator('input[data-p="A"][data-k="ph"]');
    await ph.fill("65");
    await expect(ph).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#inputs-card")).toContainText("14 이하");
    expect((await store(page, "earthmatch-report-v3-필지별")).A.ph ?? null).toBeNull();
    await ph.fill("6.4");
    await expect(ph).not.toHaveAttribute("aria-invalid", "true");
    expect((await store(page, "earthmatch-report-v3-필지별")).A.ph).toBe(6.4);
  });
});

test.describe("F13 면적 비우기", () => {
  test("F13 면적을 비우거나 잘못 넣으면 0이 된다", async ({ page }) => {
    await go(page, "agency");
    const area = page.locator("#area-A");
    await area.fill("1000");
    expect(Math.round((await store(page, "pilji-farm-v1")).parcels[0].area * M2)).toBe(1000);
    await area.fill("");
    expect((await store(page, "pilji-farm-v1")).parcels[0].area).toBe(0);
    await area.fill("1000");
    await area.fill("-5");
    expect((await store(page, "pilji-farm-v1")).parcels[0].area).toBe(0);
    await expect(area).toHaveAttribute("aria-invalid", "true");
    await area.fill("1e9");
    expect((await store(page, "pilji-farm-v1")).parcels[0].area).toBe(0);
    await expect(area).toHaveAttribute("aria-invalid", "true");
    await area.fill("200");
    await expect(area).not.toHaveAttribute("aria-invalid", "true");
  });
});

test.describe("F14 포 무게", () => {
  test("F14 포 무게를 바꾸면 문구도 따라가고 비우면 안내한다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "prescription");
    await openAllDetails(page);
    await page.fill("[data-price=newKg]", "20");
    await expect(page.locator(".bags-line").first()).toContainText("20kg");
    await expect(page.locator(".bags-line").first()).not.toContainText("10kg");
    await page.fill("[data-price=newKg]", "");
    await expect(page.locator(".bags-line").first()).toContainText("포 무게를 확인해 주세요");
    await expect(page.locator("body")).not.toContainText("Infinity");
  });
  test("F14 주문 항목에 포 무게를 저장하고 내역에 그 무게로 보여 준다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "prescription");
    await openAllDetails(page);
    await page.fill("[data-price=newKg]", "20");
    await go(page, "order");
    await expect(page.locator(".order-table thead")).toContainText("20kg");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toContainText("20kg ×");
    expect((await store(page, "earthmatch-order-v1")).history[0].items[0].packKg).toBe(20);
  });
  test("F14 예전 주문은 10kg으로 보여 준다", async ({ page }) => {
    const old = dateSeedOrder();
    delete old.items[0].packKg;
    await seed(page, { "earthmatch-order-v1": { history: [old], last: old } });
    await go(page, "orders");
    await expect(page.locator(".order-list").first()).toContainText("10kg ×");
  });
  test("F14 저장된 포 무게가 무효면 기본값을 쓴다", async ({ page }) => {
    await seed(page, { ...ONE_FARM(), "earthmatch-prices-v2": { newKg: 0 } });
    await go(page, "prescription");
    await expect(page.locator(".bags-line").first()).toContainText("10kg");
  });
});

test.describe("F15 합계", () => {
  test("F15 주문 금액은 행 금액(반올림)의 합과 같다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES },
      { id: "B", m2: 1013, crop: "상추", values: LETTUCE_VALUES },
    ]));
    await go(page, "order");
    const rows = await page.locator(".order-table tbody tr td:last-child").allInnerTexts();
    const num = (s) => Number(s.replace(/[^\d]/g, ""));
    const sum = rows.map(num).reduce((a, b) => a + b, 0);
    expect(num(await page.locator(".order-table tfoot td:last-child").innerText())).toBe(sum);
    expect(num(await page.locator(".order-total .grand dd").innerText())).toBe(sum);
    await fillOrder(page);
    await page.click("#pay-button");
    expect((await store(page, "earthmatch-order-v1")).history[0].total).toBe(sum);
  });
});

test.describe("F16 입력값 초기화", () => {
  test("F16 파일에서 읽은 값으로 되돌린다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\n" + REPORT);
    await expect(doneCard(page)).toBeVisible();
    await go(page, "result");
    await openAllDetails(page);
    const ph = page.locator('input[data-p="A"][data-k="ph"]');
    await ph.fill("6.9");
    await page.click("#reset-values");
    await expect(ph).toHaveValue("6.1");
  });
  test("F16 읽은 원본이 없는 옛 저장본은 확인 후 비운다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "result");
    await openAllDetails(page);
    const ph = page.locator('input[data-p="A"][data-k="ph"]');
    let dialogs = 0;
    page.once("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("#reset-values");
    expect(dialogs).toBe(1);
    await expect(ph).toHaveValue("6.1");
    page.once("dialog", (d) => { dialogs++; d.accept(); });
    await page.click("#reset-values");
    expect(dialogs).toBe(2);
    await expect(ph).toHaveValue("");
  });
});

test.describe("F17 처방서로 추천 받기", () => {
  test("F17 올린 값이 있으면 확인하고, 취소하면 그대로 둔다", async ({ page }) => {
    await seed(page, { ...ONE_FARM(), "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    let dialogs = 0;
    page.once("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("[data-to-upload]");
    expect(dialogs).toBe(1);
    expect((await store(page, "earthmatch-report-v3-필지별")).A.ph).toBe(6.1);
    await expect(visibleView(page, "progress")).toBeVisible();
    page.once("dialog", (d) => { dialogs++; d.accept(); });
    await page.click("[data-to-upload]");
    await expect(visibleView(page, "upload")).toBeVisible();
    expect(Object.keys((await store(page, "earthmatch-report-v3-필지별")).A || {}).filter((k) => k === "ph")).toEqual([]);
  });
  test("F17 올린 값이 없으면 묻지 않는다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3 })] });
    await go(page, "progress");
    let dialogs = 0;
    page.on("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("[data-to-upload]");
    await expect(visibleView(page, "upload")).toBeVisible();
    expect(dialogs).toBe(0);
  });
});

test.describe("F18 번호 충돌", () => {
  test("F18 주문번호가 겹쳐도 이전 주문이 사라지지 않는다", async ({ page }) => {
    const today = day(0).replaceAll("-", "");
    await page.addInitScript(() => { Math.random = () => 0; });
    await seed(page, { ...ONE_FARM(), "earthmatch-order-v1": { history: [dateSeedOrder({ no: "EM-" + today + "-1000" })] } });
    await go(page, "order");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    const nos = (await store(page, "earthmatch-order-v1")).history.map((o) => o.no);
    expect(nos).toHaveLength(2);
    expect(new Set(nos).size).toBe(2);
  });
  test("F18 신청번호가 겹쳐도 이전 신청이 사라지지 않는다", async ({ page }) => {
    const today = day(0).replaceAll("-", "");
    await page.addInitScript(() => { Math.random = () => 0; });
    await seed(page, { ...ONE_FARM(), "earthmatch-requests-v3": [requestSeed({ no: "EM-R-" + today + "-1000" })] });
    await go(page, "agency");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    const nos = (await store(page, "earthmatch-requests-v3")).map((r) => r.no);
    expect(new Set(nos).size).toBe(2);
  });
});

test.describe("F19 잘못된 hash", () => {
  for (const hash of ["%", "%E0%A4%A", "%zz"]) {
    test("F19 #" + hash + "는 처음 화면으로", async ({ page }) => {
      await go(page, "upload");
      await page.evaluate((h) => { location.hash = h; }, hash);
      await expect(visibleView(page, "landing")).toBeVisible();
      await page.goto("/index.html#" + hash);
      await expect(visibleView(page, "landing")).toBeVisible();
    });
  }
});

test.describe("F20 이스케이프", () => {
  test("F20 저장소 값이 HTML로 해석되지 않는다", async ({ page }) => {
    const xss = '<img src=x onerror="window.__xss=1">';
    const evil = dateSeedOrder({ no: "EM-" + xss, name: xss, address: xss, method: xss, memo: xss });
    const odd = dateSeedOrder({ no: "EM-20261201-7777", name: xss, address: xss, method: xss, memo: xss, date: "<b>x</b>" });
    await seed(page, {
      "earthmatch-order-v1": { history: [evil, odd], last: odd },
      "earthmatch-requests-v3": [requestSeed({ no: "EM-R-" + xss, name: xss, phone: xss }), requestSeed({ no: "EM-R-7777", name: xss, phone: xss, province: xss })],
    });
    for (const view of ["orders", "paid", "progress", "applied"]) {
      await go(page, view);
      await openAllDetails(page);
      await expect(visibleView(page, view)).toBeVisible();
    }
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await expect(page.locator("img[src=x]")).toHaveCount(0);
    await go(page, "orders");
    await openAllDetails(page);
    await expect(page.locator(".order-card").first().locator("dt", { hasText: "도착 예정" }).locator("xpath=following-sibling::dd")).toHaveText("–");
  });
});

test.describe("F21 주문서", () => {
  test("F21 결제 뒤 동의 체크가 해제된다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    await go(page, "order");
    await expect(page.locator("#ord-agree")).not.toBeChecked();
    await expect(page.locator("#pay-button")).toBeDisabled();
  });
  test("F21 희망 도착일은 1년 이내의 실제 날짜여야 한다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    await expect(page.locator("#ord-date")).toHaveAttribute("max", /^\d{4}-\d{2}-\d{2}$/);
    await fillOrder(page, { date: "2099-01-01" });
    await expect(page.locator("#pay-button")).toBeDisabled();
    await expect(page.locator("#order-status")).toContainText("희망 도착일");
    await page.fill("#ord-date", day(30));
    await expect(page.locator("#pay-button")).toBeEnabled();
    await page.evaluate(() => { const i = document.getElementById("ord-date"); i.value = "2026-02-30"; i.dispatchEvent(new Event("input", { bubbles: true })); });
    await expect(page.locator("#pay-button")).toBeDisabled();
  });
});

test.describe("F22 작물 변경", () => {
  test("F22 작물을 바꾸면 작물별 추천량이 비워진다", async ({ page }) => {
    await seed(page, farmSeed([{ id: "A", m2: 1000, crop: "상추", values: { ...LETTUCE_VALUES, rn: 10, rp: 5, rk: 8 } }]));
    await go(page, "agency");
    await page.locator('#parcel-list [data-crop-select="A"]').selectOption("벼");
    const v = (await store(page, "earthmatch-report-v3-필지별")).A;
    expect(v.rn ?? null).toBeNull();
    expect(v.rp ?? null).toBeNull();
    expect(v.rk ?? null).toBeNull();
    expect(v.ph).toBe(6.1);
  });
});

test.describe("F23 필지 이름 표기", () => {
  test("F23 요약에 'A·B'가 아니라 필지 이름을 쓴다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES },
      { id: "B", m2: 800, crop: "상추", values: LETTUCE_VALUES },
      { id: "C", m2: 800, crop: "상추", values: {} },
    ]));
    await go(page, "prescription");
    await openAllDetails(page);
    const sum = page.locator("[data-cost-summary] .fine");
    await expect(sum).toContainText("필지 1·필지 2");
    await expect(sum).toContainText("필지 3");
    await expect(sum).not.toContainText(/\bA·B\b/);
    await go(page, "order");
    await expect(visibleView(page, "order")).toContainText("필지 3");
  });
});

test.describe("F24 산정 근거", () => {
  test("F24 자세한 계산 보기 안에 산정 근거와 출처 링크가 나온다", async ({ page }) => {
    await go(page, "upload");
    await page.click("#load-sample");
    await go(page, "prescription");
    await openAllDetails(page);
    const list = page.locator("[data-quote=farm] .source-list li");
    await expect(list).toHaveCount(4); // 상추 식 · 벼 식 · 범위 규칙 · 비료값
    const links = page.locator("[data-quote=farm] .source-list a");
    for (const a of await links.all()) {
      await expect(a).toHaveAttribute("target", "_blank");
      await expect(a).toHaveAttribute("rel", /noopener/);
    }
    await expect(page.locator('[data-quote=farm] .source-list a[href="https://repository.krei.re.kr/handle/2018.oak/21185"]')).toHaveCount(1);
    await expect(page.locator("[data-quote=farm]")).toContainText("산정 근거");
  });
});

test.describe("F25 다중 탭", () => {
  test("F25 다른 탭에서 지운 신청을 이 탭의 변경이 되살리지 않는다", async ({ context, page }) => {
    await seed(page, {
      "earthmatch-requests-v3": [requestSeed({ no: "EM-R-A1" }), requestSeed({ no: "EM-R-B2", name: "이영희" })],
    });
    await go(page, "progress");
    await expect(page.locator(".req-card")).toHaveCount(2);
    const other = await context.newPage();
    await other.goto("/index.html#progress");
    await other.evaluate(() => {
      const list = JSON.parse(localStorage.getItem("earthmatch-requests-v3")).filter((r) => r.no !== "EM-R-B2");
      localStorage.setItem("earthmatch-requests-v3", JSON.stringify(list));
    });
    await page.locator('.req-card[data-no="EM-R-A1"] [data-demo-next]').click();
    const list = await store(page, "earthmatch-requests-v3");
    expect(list.map((r) => r.no)).toEqual(["EM-R-A1"]);
    expect(list[0].stage).toBe(1);
    await other.close();
  });
  test("F25 다른 탭의 신청·주문이 이 탭 화면에 바로 반영된다", async ({ context, page }) => {
    await seed(page, ONE_FARM());
    await go(page, "progress");
    await expect(page.locator(".req-card")).toHaveCount(0);
    const other = await context.newPage();
    await other.goto("/index.html#agency");
    await other.fill("#req-name", "홍길동");
    await other.fill("#req-phone", "010-1234-5678");
    await other.click("#submit-request");
    await expect(page.locator(".req-card")).toHaveCount(1);
    await go(page, "orders");
    await expect(page.locator(".order-card")).toHaveCount(0);
    await other.goto("/index.html#order");
    await fillOrder(other);
    await other.click("#pay-button");
    await expect(page.locator(".order-card")).toHaveCount(1);
    await other.close();
  });
  test("F25 두 탭이 동시에 주문해도 둘 다 남는다", async ({ context, page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    const other = await context.newPage();
    await other.goto("/index.html#order");
    await fillOrder(page);
    await fillOrder(other);
    await page.click("#pay-button");
    await other.click("#pay-button");
    await expect(visibleView(other, "paid")).toBeVisible();
    expect((await store(page, "earthmatch-order-v1")).history).toHaveLength(2);
    await other.close();
  });
});
