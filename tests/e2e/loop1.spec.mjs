import { test, expect, seed, farmSeed, ONE_FARM, go, store, upload, doneCard, fillOrder, visibleView, LETTUCE_VALUES, REPORT, M2, DEMO_WARN } from "./helpers.mjs";

const num = (s) => Number(String(s).replace(/[^\d]/g, ""));

test.describe("L01 데모 주문서 기본값", () => {
  test("L01 데모 기본값은 데모 중에만 보이고 초안에 저장되지 않는다", async ({ page }) => {
    await go(page, "upload");
    await page.click("#load-sample");
    await go(page, "order");
    await expect(page.locator("#ord-name")).toHaveValue("데모 농가");
    expect(((await store(page, "earthmatch-order-v1")) || {}).draft?.name ?? "").toBe("");
    await go(page, "agency"); // 데모를 나온다
    await go(page, "order");
    await expect(page.locator("#ord-name")).toHaveValue("");
    await expect(page.locator("#ord-phone")).toHaveValue("");
    await expect(page.locator("#ord-address")).toHaveValue("");
  });
  test("L01 이미 저장된 옛 데모 초안은 내 농가 모드에서 비운다", async ({ page }) => {
    await seed(page, { ...ONE_FARM(), "earthmatch-order-v1": { draft: { name: "데모 농가", phone: "010-1234-5678", address: "경기도 수원시", date: "2026-12-10", memo: "", method: "" } } });
    await go(page, "order");
    await expect(page.locator("#ord-name")).toHaveValue("");
    await expect(page.locator("#ord-phone")).toHaveValue("");
    expect((await store(page, "earthmatch-order-v1")).draft?.name ?? "").toBe("");
  });
  test("L01 내가 직접 쓴 초안은 지우지 않는다", async ({ page }) => {
    await seed(page, { ...ONE_FARM(), "earthmatch-order-v1": { draft: { name: "홍길동", phone: "010-9999-8888", address: "x", date: "", memo: "", method: "" } } });
    await go(page, "order");
    await expect(page.locator("#ord-name")).toHaveValue("홍길동");
  });
});

test.describe("L02 처음부터 다시", () => {
  for (const [where, button] of [["업로드", "#reset-upload"], ["신청", "#reset-farm"]]) {
    test(`L02 ${where} 화면의 '처음부터 다시'는 값이 있으면 확인하고 취소하면 그대로다`, async ({ page }) => {
      await seed(page, ONE_FARM());
      await go(page, where === "업로드" ? "upload" : "agency");
      const before = await store(page, "pilji-farm-v1");
      const values = await store(page, "earthmatch-report-v3-필지별");
      let message = "";
      page.once("dialog", (d) => { message = d.message(); d.dismiss(); });
      await page.click(button);
      expect(message).toContain("검정값");
      expect(await store(page, "pilji-farm-v1")).toEqual(before);
      expect(await store(page, "earthmatch-report-v3-필지별")).toEqual(values);
      page.once("dialog", (d) => d.accept());
      await page.click(button);
      expect((await store(page, "pilji-farm-v1")).parcels[0].area).toBe(0);
      expect(await store(page, "earthmatch-report-v3-필지별")).toBeNull();
    });
  }
  test("L02 지울 것이 없으면 묻지 않는다", async ({ page }) => {
    await go(page, "agency");
    let dialogs = 0;
    page.on("dialog", (d) => { dialogs++; d.dismiss(); });
    await page.click("#reset-farm");
    expect(dialogs).toBe(0);
  });
});

test.describe("L05 다른 탭에서 농가가 바뀔 때", () => {
  const change = (page, m2, ph) =>
    page.evaluate(([area, p]) => {
      const farm = JSON.parse(localStorage.getItem("pilji-farm-v1"));
      farm.parcels[0].area = area;
      localStorage.setItem("pilji-farm-v1", JSON.stringify(farm));
      const v = JSON.parse(localStorage.getItem("earthmatch-report-v3-필지별"));
      v.A.ph = p;
      localStorage.setItem("earthmatch-report-v3-필지별", JSON.stringify(v));
    }, [m2 / (400 / 121), ph]);
  test("L05 한가한 탭은 다시 불러와 화면을 갱신한다", async ({ context, page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    await expect(page.locator('#slots [data-area="A"]')).toHaveValue("1000");
    const other = await context.newPage();
    await other.goto("/index.html#upload");
    await change(other, 2000, 5.5);
    await expect(page.locator('#slots [data-area="A"]')).toHaveValue("2000");
    await expect(page.locator('input[data-p="A"][data-k="ph"]')).toHaveValue("5.5");
    await expect(page.locator("[data-stale-banner]")).toHaveCount(0);
    await other.close();
  });
  test("L05 입력 중인 탭은 새로고침 안내를 띄우고 그 상태에서 저장해 덮지 않는다", async ({ context, page }) => {
    await seed(page, ONE_FARM());
    await go(page, "upload");
    const input = page.locator('#slots [data-area="A"]');
    await input.focus();
    const other = await context.newPage();
    await other.goto("/index.html#upload");
    await change(other, 3000, 5.5);
    await expect(page.locator("[data-stale-banner]")).toBeVisible();
    await input.fill("1234");
    await page.locator('#slots [data-crop-select="A"]').selectOption("벼");
    const farm = await store(page, "pilji-farm-v1");
    expect(Math.round(farm.parcels[0].area * M2)).toBe(3000);
    expect(farm.parcels[0].crop).toBe("상추");
    await other.close();
  });
});

test.describe("L06 수동 수정하면 '처방서에서 읽음'을 뗀다", () => {
  test("L06 작물과 면적을 각각 떼어낸다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "a.txt", "면적: 500㎡\n" + REPORT);
    const tags = page.locator('.pcard[data-card="A"] .pcard-read span');
    await expect(tags.filter({ hasText: "처방서에서 읽음" })).toHaveCount(2);
    await page.locator('#slots [data-crop-select="A"]').selectOption("벼");
    await expect(tags.filter({ hasText: "처방서에서 읽음" })).toHaveCount(1);
    await expect(tags.filter({ hasText: "작물" })).not.toContainText("처방서에서 읽음");
    await page.locator('#slots [data-area="A"]').fill("700");
    await expect(tags.filter({ hasText: "처방서에서 읽음" })).toHaveCount(0);
    const found = (await store(page, "earthmatch-report-v3-필지별")).A._found;
    expect(found).toEqual({ crop: false, area: false });
  });
});

test.describe("L07 표시 금액", () => {
  test("L07 처방 화면의 '검정 처방대로' 금액과 절감액이 결제 금액과 맞는다", async ({ page }) => {
    await seed(page, farmSeed([
      { id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES },
      { id: "B", m2: 1013, crop: "상추", values: LETTUCE_VALUES },
    ]));
    await go(page, "order");
    const grand = num(await page.locator(".order-total .grand dd").innerText());
    await go(page, "prescription");
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    const lines = await page.locator("[data-cost-summary] .cost-line strong").allInnerTexts();
    expect(num(lines[1])).toBe(grand);
    const delta = num(await page.locator("[data-cost-summary] .delta-title").innerText());
    expect(delta).toBe(Math.abs(num(lines[0]) - num(lines[1])));
  });
});

test.describe("L08 입력 길이", () => {
  test("L08 주문·신청 입력에 maxlength가 있고 넘으면 막는다", async ({ page }) => {
    await seed(page, ONE_FARM());
    await go(page, "order");
    for (const [id, max] of [["ord-name", 60], ["ord-phone", 30], ["ord-address", 200], ["ord-memo", 200]]) {
      await expect(page.locator("#" + id)).toHaveAttribute("maxlength", String(max));
    }
    await fillOrder(page);
    await page.evaluate(() => { const i = document.getElementById("ord-name"); i.value = "가".repeat(61); i.dispatchEvent(new Event("input", { bubbles: true })); });
    await expect(page.locator("#pay-button")).toBeDisabled();
    await expect(page.locator("#order-status")).toContainText("받는 분");
    await go(page, "agency");
    await expect(page.locator("#req-name")).toHaveAttribute("maxlength", "60");
    await expect(page.locator("#req-phone")).toHaveAttribute("maxlength", "30");
    await page.evaluate(() => { document.getElementById("req-name").value = "가".repeat(61); });
    await page.fill("#req-phone", "010-1234-5678");
    await page.click("#submit-request");
    await expect(page.locator("#request-status")).toContainText("신청인 이름");
  });
});

test.describe("L10 읽은 값 위에 PDF·사진", () => {
  test("L10 실제로 읽은 값이 있으면 확인하고 취소하면 그대로다", async ({ page }) => {
    await go(page, "upload");
    await upload(page, "A", "real.txt", "면적: 500㎡\n" + REPORT);
    await expect(doneCard(page)).toContainText("real.txt");
    let dialogs = 0;
    page.once("dialog", (d) => { dialogs++; d.dismiss(); });
    await upload(page, "A", "x.pdf", "%PDF", "application/pdf");
    await page.waitForTimeout(900);
    expect(dialogs).toBe(1);
    await expect(doneCard(page)).toContainText("real.txt");
    expect((await store(page, "earthmatch-report-v3-필지별")).A._demo).toBeUndefined();
    await expect(visibleView(page, "upload").locator('[role="note"]:visible', { hasText: DEMO_WARN })).toHaveCount(0);
    page.once("dialog", (d) => { dialogs++; d.accept(); });
    await upload(page, "A", "x.pdf", "%PDF", "application/pdf");
    await expect(doneCard(page)).toContainText("x.pdf");
    await expect(visibleView(page, "upload").locator('[role="note"]:visible', { hasText: DEMO_WARN })).toBeVisible();
    expect(dialogs).toBe(2);
  });
});

test.describe("L11 모두 지운 뒤 다른 탭의 초안", () => {
  for (const how of ["모두 지우기", "키 삭제"]) {
    test(`L11 ${how} 뒤 다른 탭의 주문서 초안과 폼이 비워진다`, async ({ context, page }) => {
      await go(page, "upload");
      await page.evaluate((f) => { for (const [k, v] of Object.entries(f)) localStorage.setItem(k, JSON.stringify(v)); }, ONE_FARM());
      const other = await context.newPage();
      await other.goto("/index.html#order");
      await other.reload();
      await fillOrder(other);
      await expect(other.locator("#ord-name")).toHaveValue("홍길동");
      expect(await store(other, "earthmatch-order-v1")).not.toBeNull();
      if (how === "모두 지우기") {
        page.once("dialog", (d) => d.accept());
        await page.click("#clear-all");
        await page.waitForLoadState();
      } else await page.evaluate(() => localStorage.removeItem("earthmatch-order-v1"));
      await expect(other.locator("#ord-name")).toHaveValue("");
      await expect(other.locator("#ord-agree")).not.toBeChecked();
      await other.waitForTimeout(300);
      expect(await store(other, "earthmatch-order-v1")).toBeNull();
      await other.close();
    });
  }
});
