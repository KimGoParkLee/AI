import { test, expect, seed, farmSeed, go, store, upload, doneCard, fillOrder, visibleView, requestSeed, dateSeedOrder, day, ONE_FARM, REPORT, M2 } from "./helpers.mjs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

test("전 과정: 신청 → 단계 → 업로드 → 분석 → 처방 → 주문 → 내역", async ({ page }) => {
  await page.goto("/index.html");
  await expect(visibleView(page, "landing")).toBeVisible();
  await expect(page.locator("#vision-hero-title mark")).toContainText("약 80만 원");
  await page.getByRole("link", { name: "무료 대리검정 신청" }).first().click();
  await expect(visibleView(page, "agency")).toBeVisible();
  await page.fill("#area-A", "500");
  await page.fill("#req-name", "홍길동");
  await page.fill("#req-phone", "010-1234-5678");
  await page.click("#submit-request");
  await expect(visibleView(page, "applied")).toContainText("신청이 완료되었습니다");
  await page.getByRole("link", { name: "신청 내역 보기" }).click();
  await expect(page.locator(".req-state")).toHaveText("신청 완료");
  for (const label of ["흙 뜨러 방문", "농업기술센터 검정", "처방서 도착"]) {
    await page.click("[data-demo-next]");
    await expect(page.locator(".req-state")).toHaveText(label);
  }
  await page.click("[data-to-upload]");
  await expect(visibleView(page, "upload")).toBeVisible();
  await upload(page, "A", "처방서.txt", REPORT);
  await expect(doneCard(page)).toContainText("검정 수치 7개");
  await page.click("#to-result");
  await expect(visibleView(page, "result")).toBeVisible();
  await expect(visibleView(page, "result").locator(".senior-card")).toContainText("상추");
  await page.getByRole("link", { name: /필지별 비료 처방 보기/ }).click();
  await expect(page.locator(".rx-hero")).toContainText("비료값");
  await expect(page.locator(".bags-line b")).toContainText("포대");
  await page.getByRole("link", { name: /처방대로 주문하기/ }).click();
  await fillOrder(page);
  await page.click("#pay-button");
  await expect(visibleView(page, "paid")).toContainText("결제가 완료되었습니다");
  await page.getByRole("link", { name: "주문 내역 보기" }).click();
  await expect(page.locator(".order-card")).toHaveCount(1);
  await expect(page.locator(".order-card .order-state")).toHaveText("배송 준비 중");
  const o = (await store(page, "earthmatch-order-v1")).history[0];
  expect(o.items[0].bags).toBeGreaterThan(0);
  expect(o.total).toBe(o.items.reduce((s, r) => s + r.price, 0));
  expect(o.demo).toBeFalsy();
  const farm = await store(page, "pilji-farm-v1");
  expect(Math.round(farm.parcels[0].area * M2)).toBe(500);
});

test("데모 흐름과 랜딩 숫자는 그대로다", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator("#vision-hero-title")).toContainText("약 80만 원");
  await expect(page.locator('[data-render="landing-example"] .fig')).toHaveCount(3);
  await go(page, "upload");
  await page.click("#load-sample");
  await expect(page.locator("#slots .pcard")).toHaveCount(3);
  await page.click("#to-result");
  await expect(visibleView(page, "result")).toBeVisible();
  await go(page, "prescription");
  await expect(visibleView(page, "prescription").locator(".senior-card")).toHaveCount(3);
  await expect(page.locator(".rx-hero .save-big")).toContainText("아낍니다");
});

test("키보드만으로 주문서를 채우고 결제한다", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit은 기본 설정에서 Tab이 버튼·라디오를 건너뛴다");
  const today = day(5);
  await seed(page, { ...ONE_FARM(), "earthmatch-order-v1": { draft: { name: "", phone: "", address: "", date: today, memo: "", method: "" } } });
  await go(page, "order");
  const tabTo = async (selector) => {
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return;
      await page.keyboard.press("Tab");
    }
    throw new Error("Tab으로 " + selector + "에 닿지 못했습니다");
  };
  await tabTo("#ord-name");
  await page.keyboard.type("홍길동");
  await tabTo("#ord-phone");
  await page.keyboard.type("010-1234-5678");
  await tabTo("#ord-address");
  await page.keyboard.type("경기도 수원시");
  await tabTo('input[name="method"]');
  await page.keyboard.press("Space");
  await tabTo("#ord-agree");
  await page.keyboard.press("Space");
  await tabTo("#pay-button");
  await expect(page.locator("#pay-button")).toBeEnabled();
  await page.keyboard.press("Enter");
  await expect(visibleView(page, "paid")).toContainText("결제가 완료되었습니다");
});

test("file://로 열어도 신청·업로드·데모가 동작한다", async ({ page }) => {
  const url = pathToFileURL(path.resolve(process.env.SITE_DIR || path.join(here, "../../soil-prescription/site"), "index.html")).href;
  await page.goto(url);
  await expect(visibleView(page, "landing")).toBeVisible();
  await page.goto(url + "#upload");
  await page.click("#load-sample");
  await expect(page.locator("#slots .pcard")).toHaveCount(3);
  await page.goto(url + "#upload");
  await page.click("#reset-upload");
  await upload(page, "A", "a.txt", "면적: 500㎡\n" + REPORT);
  await expect(doneCard(page)).toContainText("검정 수치");
  await page.click("#to-result");
  await expect(visibleView(page, "result")).toBeVisible();
});

test("신청 화면에서 이름·연락처가 비면 막는다", async ({ page }) => {
  await seed(page, ONE_FARM());
  await go(page, "agency");
  await page.click("#submit-request");
  await expect(page.locator("#request-status")).toContainText("신청인 이름");
  await expect(page.locator("#request-status")).toContainText("연락처");
  expect(await store(page, "earthmatch-requests-v3")).toBeNull();
});

void farmSeed; void requestSeed; void dateSeedOrder;
