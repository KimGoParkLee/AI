import { test, expect, seed, farmSeed, ONE_FARM, go, store, upload, doneCard, fillOrder, visibleView, requestSeed, dateSeedOrder, openAllDetails, LETTUCE_VALUES, REPORT, M2 } from "./helpers.mjs";

const num = (s) => Number(String(s).replace(/[^\d]/g, ""));
const WARN_ALL = "예시 값으로 계산했습니다. 내 밭의 검정값이 아닙니다.";
const note = (page, view) => visibleView(page, view).locator('[role="note"]:visible');

test.describe("N01 구형 브라우저", () => {
  test("N01 최신 API를 지운 브라우저에서도 전 과정이 오류 없이 돈다", async ({ page }) => {
    await page.addInitScript(() => {
      delete Array.prototype.at;
      delete String.prototype.replaceAll;
      for (const proto of [Element.prototype, Document.prototype, DocumentFragment.prototype]) delete proto.replaceChildren;
      delete Object.hasOwn;
      delete window.structuredClone;
      const scrollTo = window.scrollTo.bind(window);
      window.scrollTo = (a, b) => {
        if (a && typeof a === "object" && a.behavior === "instant") throw new TypeError("'instant' is not a valid ScrollBehavior");
        return scrollTo(a, b);
      };
    });
    await page.goto("/index.html");
    await expect(page.locator("#vision-hero-title mark")).toContainText("약 80만 원");
    await go(page, "agency");
    await page.fill("#area-A", "500");
    await page.fill("#req-name", "홍길동");
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(visibleView(page, "applied")).toBeVisible();
    await go(page, "progress");
    for (let i = 0; i < 3; i++) await page.click("[data-demo-next]");
    await page.click("[data-to-upload]");
    await upload(page, "A", "a.txt", REPORT);
    await expect(doneCard(page)).toBeVisible();
    await page.click("#add-parcel-card");
    await page.locator("#load-sample").click();
    await expect(page.locator("#slots .pcard")).toHaveCount(3);
    await go(page, "result");
    await go(page, "prescription");
    await go(page, "order");
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(visibleView(page, "paid")).toBeVisible();
    await go(page, "orders");
    await expect(page.locator(".order-card")).toHaveCount(1);
  });
});

test.describe("N02 모자란 값 안내", () => {
  const partial = "pH: 6.1\n유기물: 53\n";
  test("N02 업로드 카드와 처방 카드에 읽은 개수와 빠진 항목을 보이고 입력 칸으로 데려간다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\n" + partial);
    const msg = "7개 중 2개를 읽었습니다. 빠진 항목: EC, 유효인산, 칼륨, 칼슘, 마그네슘";
    await expect(page.locator('.pcard[data-card="A"]')).toContainText(msg);
    await go(page, "prescription");
    await expect(visibleView(page, "prescription").locator(".senior-card").first()).toContainText(msg);
    await visibleView(page, "prescription").locator("[data-fill-missing]").click();
    await expect(visibleView(page, "result")).toBeVisible();
    await expect(page.locator("#inputs-card")).toHaveJSProperty("open", true);
    await expect(page.locator('input[data-p="A"][data-k="ec"]')).toBeFocused();
  });
  test("N02 업로드 카드의 버튼도 같은 곳으로 간다(첫 빈 칸은 빠진 항목 순서)", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\npH: 6.1\nEC: 1.2\n칼륨: 0.5\n");
    await page.locator('.pcard[data-card="A"] [data-fill-missing]').click();
    await expect(page.locator('input[data-p="A"][data-k="om"]')).toBeFocused();
  });
  test("N02 값이 다 있거나 추천량 3개가 다 있으면 안내하지 않는다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\n" + REPORT);
    await expect(page.locator('.pcard[data-card="A"]')).not.toContainText("빠진 항목");
    await upload(page, "A", "b.txt", "면적: 500㎡\n질소 추천량: 10 kg/10a\n인산 추천량: 5 kg/10a\n칼리 추천량: 8 kg/10a\n");
    await expect(doneCard(page)).toContainText("b.txt");
    await expect(page.locator('.pcard[data-card="A"]')).not.toContainText("빠진 항목");
    await expect(page.locator("[data-fill-missing]")).toHaveCount(0);
  });
  test("N02 새 단위 표기와 전각 콜론이 화면까지 이어진다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "작물：상추\n면적：500㎡\npH：6.1\nEC: 1.5 ds/m\n유기물: 53 g/kg\n유효인산: 1217 ppm\n칼륨: 2.87 cmol+/kg\n칼슘: 5.7 cmol(+)/kg\n마그네슘: 3.1 cmol/kg\n");
    await expect(doneCard(page)).toContainText("검정 수치 7개");
    await expect(page.locator('.pcard[data-card="A"]')).not.toContainText("빠진 항목");
  });
});

test.describe("N03 좁은 화면의 주문 표", () => {
  const seedTwo = () => farmSeed([{ id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES }, { id: "B", m2: 1013, crop: "상추", values: LETTUCE_VALUES }]);
  for (const width of [320, 375]) {
    test(`N03 ${width}px에서 금액이 스크롤 없이 보인다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await seed(page, seedTwo());
      await go(page, "order");
      const cells = page.locator('.order-table td[data-label="금액"]');
      await expect(cells).toHaveCount(3); // 필지 2 + 합계 행
      for (const cell of await cells.all()) {
        await expect(cell).toBeVisible();
        const box = await cell.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      const over = await page.locator(".order-sheet .table-scroll").evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(over).toBeLessThanOrEqual(0);
    });
  }
  test("N03 표 의미(역할)는 그대로이고 데스크톱 모양은 표다", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, seedTwo());
    await go(page, "order");
    const table = page.getByRole("table");
    await expect(table).toHaveCount(1);
    await expect(table.getByRole("columnheader")).toHaveCount(4);
    await expect(table.getByRole("rowheader")).toHaveCount(3);
    await expect(table.getByRole("cell")).toHaveCount(9);
    await expect(table.getByRole("row")).toHaveCount(4);
    expect(await page.locator(".order-table td").first().evaluate((el) => getComputedStyle(el).display)).toBe("table-cell");
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(page.getByRole("table").getByRole("cell")).toHaveCount(9);
    await expect(page.getByRole("table").getByRole("columnheader")).toHaveCount(4);
  });
});

test.describe("N04 성분별 비교 금액", () => {
  test("N04 성분 행의 금액을 합하면 합계 행과 정확히 같다(절감액도 같다)", async ({ page }) => {
    await seed(page, farmSeed([{ id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES }, { id: "B", m2: 1013, crop: "상추", values: LETTUCE_VALUES }]));
    await go(page, "prescription");
    await openAllDetails(page);
    const signed = async (row) => {
      const cell = row.locator(".cmp-won");
      const sign = (await cell.getAttribute("class")).includes("down") ? 1 : -1;
      return sign * num(await cell.innerText());
    };
    const rows = page.locator(".cmp .cmp-row:not(.total)");
    await expect(rows).toHaveCount(3);
    let sum = 0;
    for (const row of await rows.all()) sum += await signed(row);
    const total = await signed(page.locator(".cmp .cmp-row.total"));
    expect(sum).toBe(total);
    const title = (await page.locator("[data-cost-summary] .delta-title").innerText()).includes("절감") ? 1 : -1;
    expect(title * num(await page.locator("[data-cost-summary] .delta-title").innerText())).toBe(total);
  });
});

test.describe("N05 예시가 사용자가 적은 값을 덮지 않는다", () => {
  const WARN_B = "필지 2는 " + WARN_ALL;
  test("N05 직접 고른 작물과 적은 면적은 그대로 두고 그 작물의 예시값을 쓴다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: { ...LETTUCE_VALUES, _fileName: "a.txt" } },
      { id: "B", m2: 500, crop: "벼", cropSet: true },
    ]));
    await go(page, "upload");
    await upload(page, "B", "x.pdf", "%PDF", "application/pdf");
    await expect(page.locator('.pcard[data-card="B"] .drop.done')).toBeVisible();
    await expect(page.locator('#slots [data-area="B"]')).toHaveValue("500");
    await expect(page.locator('#slots [data-crop-select="B"]')).toHaveValue("벼");
    const v = await store(page, "earthmatch-report-v3-필지별");
    expect([v.B._demo, v.B.ph, v.B.om, v.A._demo]).toEqual([true, 5.8, 38, undefined]);
    await expect(note(page, "upload")).toHaveText(WARN_B);
  });
  test("N05 면적만 적었으면 면적은 그대로 두고 작물은 예시 순서를 따른다", async ({ page }) => {
    await seed(page, farmSeed([{ id: "A", m2: 1000, crop: "상추", values: { ...LETTUCE_VALUES } }, { id: "B", m2: 700, crop: "상추" }]));
    await go(page, "upload");
    await upload(page, "B", "x.jpg", "x", "image/jpeg");
    await expect(page.locator('.pcard[data-card="B"] .drop.done')).toBeVisible();
    await expect(page.locator('#slots [data-area="B"]')).toHaveValue("700");
    await expect(page.locator('#slots [data-crop-select="B"]')).toHaveValue("벼");
  });
  test("N05 카드·신청 화면에서 고른 작물은 사용자가 고른 것으로 본다", async ({ page }) => {
    await seed(page, farmSeed([{ id: "A", m2: 1000, crop: "상추", values: { ...LETTUCE_VALUES } }, { id: "B", m2: 500, crop: "상추" }]));
    await go(page, "agency");
    await page.locator('#parcel-list [data-crop-select="B"]').selectOption("고구마");
    await go(page, "upload");
    await upload(page, "B", "x.pdf", "%PDF", "application/pdf");
    await expect(page.locator('.pcard[data-card="B"] .drop.done')).toBeVisible();
    await expect(page.locator('#slots [data-crop-select="B"]')).toHaveValue("고구마");
    await expect(page.locator('#slots [data-area="B"]')).toHaveValue("500");
    expect((await store(page, "earthmatch-report-v3-필지별")).B.p).toBe(167);
  });
  test("N05 아무것도 안 적은 필지는 지금처럼 예시 작물·면적으로 채운다(데모 흐름 불변)", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "x.pdf", "%PDF", "application/pdf");
    await expect(doneCard(page)).toBeVisible();
    await expect(page.locator('#slots [data-area="A"]')).toHaveValue("21848");
    await expect(page.locator('#slots [data-crop-select="A"]')).toHaveValue("상추");
    await expect(note(page, "upload")).toHaveText(WARN_ALL);
  });
  test("N05 신청에서 넘어온 필지의 면적·작물은 사용자가 적은 것으로 본다", async ({ page }) => {
    await seed(page, { "earthmatch-requests-v3": [requestSeed({ stage: 3, parcels: [{ id: "A", area: 1000 / M2, crop: "고구마" }] })] });
    await go(page, "progress");
    await page.click("[data-to-upload]");
    await upload(page, "A", "x.pdf", "%PDF", "application/pdf");
    await expect(doneCard(page)).toBeVisible();
    await expect(page.locator('#slots [data-area="A"]')).toHaveValue("1000");
    await expect(page.locator('#slots [data-crop-select="A"]')).toHaveValue("고구마");
    expect((await store(page, "earthmatch-report-v3-필지별")).A.p).toBe(167);
  });
  test("N05 섞였을 때 주문 기록에 항목별 demo를 남기고 옛 기록은 기존 문구로 보여 준다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: { ...LETTUCE_VALUES } },
      { id: "B", m2: 500, crop: "벼", cropSet: true },
    ]));
    await go(page, "upload");
    await upload(page, "B", "x.pdf", "%PDF", "application/pdf");
    await expect(page.locator('.pcard[data-card="B"] .drop.done')).toBeVisible();
    await go(page, "order");
    await expect(note(page, "order")).toHaveText(WARN_B);
    await fillOrder(page);
    await page.click("#pay-button");
    await expect(note(page, "paid")).toHaveText(WARN_B);
    const o = (await store(page, "earthmatch-order-v1")).history[0];
    expect(o.demo).toBe(true);
    expect(o.items.map((i) => [i.id, i.demo ?? false])).toEqual([["A", false], ["B", true]]);
    await go(page, "orders");
    await expect(note(page, "orders")).toHaveText(WARN_B);
  });
  test("N05 항목별 표시가 없는 옛 데모 주문은 기존 문구다", async ({ page }) => {
    const old = dateSeedOrder({ demo: true });
    await seed(page, { "earthmatch-order-v1": { last: old, history: [old] } });
    for (const view of ["orders", "paid"]) {
      await go(page, view);
      await expect(note(page, view)).toHaveText(WARN_ALL);
    }
  });
});

test.describe("N06 랜딩 숫자", () => {
  test("N06 내가 바꾼 가격과 상관없이 기본 가격(농협 판매가) 기준이다", async ({ page }) => {
    await seed(page, { ...ONE_FARM(), "earthmatch-prices-v2": { urea: 90000, phos: 90000, potash: 90000, newKg: 10 } });
    await page.goto("/index.html");
    await expect(page.locator("#vision-hero-title mark")).toHaveText("약 80만 원");
    const figs = await page.locator('[data-render="landing-example"] .fig strong').allInnerTexts();
    await go(page, "prescription");
    await go(page, "top");
    expect(figs[0]).toMatch(/^[\d,]{7,}원$/);
    expect(num(figs[0])).toBeGreaterThan(790000);
    expect(num(figs[0])).toBeLessThan(900000);
  });
});
