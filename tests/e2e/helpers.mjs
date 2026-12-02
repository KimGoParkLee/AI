import { test as base, expect } from "@playwright/test";

export { expect };
export const M2 = 400 / 121;
export const DEMO_WARN = "예시 값으로 계산했습니다. 내 밭의 검정값이 아닙니다.";
export const LETTUCE_VALUES = { ph: 6.1, ec: 1.51, om: 53, p: 1217, k: 2.87, ca: 5.7, mg: 3.1 };
export const REPORT = "작물: 상추\npH: 6.1\nEC: 1.5\n유기물: 53\n유효인산: 1,217\n칼륨: 2.87\n칼슘: 5.7\n마그네슘: 3.1\n";

export const test = base.extend({
  // Pretendard CDN은 빈 CSS로 가로채 외부망에 기대지 않는다. 쓰기 오류·콘솔 오류는 테스트 끝에 확인한다.
  page: async ({ page, browserName }, use) => {
    const errors = [];
    page.errors = errors;
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("console", (m) => {
      // Firefox는 화면을 옮기며 끊긴 큰 배경 이미지를 이렇게 남긴다. 이미지 파일에 한해서만 뺀다.
      if (browserName === "firefox" && /^\[JavaScript Error: "Image corrupt or truncated\." \{file: "[^"]*\/images\/(?:hero|field|soil|crop)\.jpg"/.test(m.text())) return;
      if (m.type() === "error") errors.push("console: " + m.text());
    });
    await page.route("**/cdn.jsdelivr.net/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/css", body: "" }),
    );
    await use(page);
    expect(errors, "페이지 오류·콘솔 오류가 없어야 한다").toEqual([]);
  },
});

/** 키가 아직 없을 때만 저장소를 채운다(새로고침해도 사용자가 바꾼 값은 지우지 않는다). 값은 JSON으로 저장한다. */
export async function seed(page, items, raw = false) {
  await page.addInitScript(
    ([data, isRaw]) => {
      for (const k of Object.keys(data)) {
        if (localStorage.getItem(k) === null) localStorage.setItem(k, isRaw ? data[k] : JSON.stringify(data[k]));
      }
    },
    [items, raw],
  );
}

export function farmSeed(parcels, values = {}, extra = {}) {
  const list = parcels.map((p) => ({ id: p.id, area: p.m2 / M2, crop: p.crop || "상추", ...(p.cropSet ? { cropSet: true } : {}) }));
  const vals = {};
  for (const p of parcels) if (p.values) vals[p.id] = { _own: true, ...p.values };
  Object.assign(vals, values);
  return {
    "pilji-farm-v1": { province: "경기도", place: "수원시", crop: "필지별", parcels: list },
    "earthmatch-my-parcels": { crop: "필지별", parcels: list, province: "경기도", place: "수원시" },
    "earthmatch-report-v3-필지별": vals,
    ...extra,
  };
}

export const ONE_FARM = () => farmSeed([{ id: "A", m2: 1000, crop: "상추", values: LETTUCE_VALUES }]);

export function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

export const store = (page, key) =>
  page.evaluate((k) => {
    const raw = localStorage.getItem(k);
    try {
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return "RAW:" + raw;
    }
  }, key);

export async function go(page, hash) {
  await page.goto("/index.html#" + hash);
}

export function visibleView(page, name) {
  return page.locator('[data-view="' + name + '"]:not([hidden])');
}

export async function upload(page, id, name, body, mimeType) {
  const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const mime = mimeType || (name.endsWith(".txt") ? "text/plain" : name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream");
  await page.setInputFiles("#file-" + id, { name, mimeType: mime, buffer });
}

export const doneCard = (page, id = "A") => page.locator('.pcard[data-card="' + id + '"] .drop.done');

export function dateSeedOrder(over = {}) {
  return {
    no: "EM-20261201-4321",
    total: 100000,
    method: "계좌이체",
    date: day(5),
    name: "홍길동",
    phone: "010-1234-5678",
    address: "경기도 수원시",
    memo: "",
    items: [{ id: "A", name: "필지 1", crop: "상추", bags: 10, price: 100000, packKg: 10 }],
    paidAt: new Date().toISOString(),
    ...over,
  };
}

export function requestSeed(over = {}) {
  return {
    no: "EM-R-20261201-1111",
    province: "경기도",
    place: "수원시",
    name: "홍길동",
    phone: "010-1234-5678",
    stage: 0,
    createdAt: new Date().toISOString(),
    parcels: [{ id: "A", area: 1000 / M2, crop: "상추" }],
    ...over,
  };
}

/** 주문서를 채우고 결제 버튼을 누른다(처방이 준비된 상태에서). */
export async function fillOrder(page, { date = day(5), method = "계좌이체", name = "홍길동" } = {}) {
  await page.fill("#ord-name", name);
  await page.fill("#ord-phone", "010-1234-5678");
  await page.fill("#ord-address", "경기도 수원시 팔달구");
  await page.fill("#ord-date", date);
  await page.locator(".pay-methods label", { hasText: method }).click();
  await page.locator("#ord-agree").check();
}

export async function openAllDetails(page) {
  await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
}
