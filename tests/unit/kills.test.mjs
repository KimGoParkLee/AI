// 변이 시험(tests/mutation)에서 살아남았던 결함을 잡는 시험. 기대값은 손으로 계산했다(코드 출력을 베끼지 않음).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ""} ${a} ≈ ${b} (±${eps})`);
const lettuce = { ph: 6.5, ec: 1, om: 25, k: 0.5, ca: 6, mg: 2 };
const rate = (crop, v, i) => C.soilRecommendation(crop, v).rates[i];

test("M01 상추 인산식 74.893−26.377·log10(P): clamp에 걸리지 않는 값", () => {
  near(rate("상추", { ...lettuce, p: 100 }, 1), 22.139, 0.0005); // 74.893 − 26.377×2
  near(rate("상추", { ...lettuce, p: 300 }, 1), 9.554, 0.002); // log10(300)=2.4771
  near(rate("상추", { ...lettuce, p: 250 }, 1), 11.6425, 0.005);
  assert.equal(rate("상추", { ...lettuce, p: 726 }, 1), 3); // 식 값이 음수 → 최소량
  // 칼리식 27.476−77.646·K/√(Ca+Mg), K=0.5 Ca+Mg=8
  near(rate("상추", { ...lettuce, p: 100 }, 2), 13.7507, 0.005);
});

test("M01 상추 필수값·분모 가드", () => {
  const ok = { ...lettuce, p: 100 };
  assert.ok(C.soilRecommendation("상추", ok));
  for (const k of Object.keys(ok)) {
    const v = { ...ok };
    delete v[k];
    assert.equal(C.soilRecommendation("상추", v), null, k + " 없음");
  }
  assert.equal(C.soilRecommendation("상추", { ...ok, p: 0 }), null);
  assert.equal(C.soilRecommendation("상추", { ...ok, ca: 0, mg: 0 }), null);
  assert.equal(C.soilRecommendation("상추", {}), null);
  assert.equal(C.soilRecommendation("벼", { p: 100, k: 0.2 }), null); // 유기물 없음
  assert.equal(C.soilRecommendation("고구마", { p: 100 }), null); // 칼륨 없음
  assert.equal(C.soilRecommendation("마늘", ok), null);
});

test("M01 고구마 rangeRule 경계: 표준 인산 6.3, 칼리 15.6, 범위 인산 250~350 · 칼리 0.55~0.65", () => {
  const r = (p, k) => C.soilRecommendation("고구마", { p, k });
  assert.equal(r(350, 0.65).rates[1], 6.3); // 상한은 적정
  assert.equal(r(350, 0.65).rates[2], 15.6);
  assert.equal(r(351, 0.6501).rates[1], 3); // 상한을 넘으면 최소량
  assert.equal(r(351, 0.6501).rates[2], 3);
  assert.match(r(250, 0.55).why[1], /알맞음/); // 하한도 적정(모자람이 아님)
  assert.match(r(250, 0.55).why[2], /알맞음/);
  assert.equal(r(250, 0.55).rates[1], 6.3);
  assert.match(r(249, 0.54).why[1], /모자람/);
  near(r(200, 0.44).rates[1], 6.3 * 1.2, 1e-9); // 부족 비율 (250−200)/250 = 0.2
  near(r(200, 0.44).rates[2], 15.6 * 1.2, 1e-9); // (0.55−0.44)/0.55 = 0.2
  near(r(100, 0).rates[1], 6.3 * 1.5, 1e-9); // 1.6배가 되지만 최대 1.5배
  near(r(100, 0).rates[2], 15.6 * 1.5, 1e-9);
  assert.equal(r(300, 0.6).rates[0], 5.5); // 질소는 늘 표준량
});

test("M01 벼 rangeRule 경계: 칼리 0.2~0.3, 표준 5.7", () => {
  const base = { om: 38, p: 151 };
  const k = (x) => C.soilRecommendation("벼", { ...base, k: x });
  assert.equal(k(0.3).rates[2], 5.7);
  assert.equal(k(0.3001).rates[2], 3);
  assert.equal(k(0.2).rates[2], 5.7);
  assert.match(k(0.2).why[2], /알맞음/);
  near(k(0.15).rates[2], 5.7 * 1.25, 1e-9);
  near(k(0.1).rates[2], 5.7 * 1.5, 1e-9);
  near(k(0).rates[2], 5.7 * 1.5, 1e-9);
});

test("M01 포대 수 정확값: 사례 A 121포, 사례 B 9포(배합비 40%)", () => {
  const plan = (id) => {
    const c = C.CASES[id];
    return C.seasonalPlan({ area: c.m2 / C.M2_PER_PYEONG }, c.values, c.crop);
  };
  // A: 성분 합 16+3+3=22kg/10a × 21,848㎡ = 480.656kg → ÷0.4 = 1,201.64kg → 10kg 포 121개
  near(plan("A").nutrients, 480.656, 1e-6);
  near(plan("A").kg, 1201.64, 1e-6);
  assert.equal(C.packCount(plan("A").kg, 10), 121);
  // B: (10.041+3+3)=16.041 × 2,221㎡ = 35.627kg → ÷0.4 = 89.07kg → 9포
  near(plan("B").kg, 89.0677, 0.001);
  assert.equal(C.packCount(plan("B").kg, 10), 9);
});

test("M01 포 수 올림의 부동소수점 오차 보정", () => {
  assert.equal(C.packCount(0.7, 0.1), 7); // 0.7/0.1 = 7.000000000000001
  assert.equal(C.packCount(1.1, 0.1), 11);
  assert.equal(C.packCount(0.3, 0.1), 3);
  assert.equal(C.packCount(10.004, 10), 1);
  assert.equal(C.packCount(10.006, 10), 2);
  assert.equal(C.packCount(20, 10), 2);
  assert.equal(C.packCount(20.01, 10), 3);
  // 나눗셈이 정수보다 아주 조금 크게 나오는 경우(2.1/0.3 = 7.000000000000001): 7포여야지 8포가 아니다
  assert.equal(C.packCount(2.1, 0.3), 7);
  assert.equal(C.packCount(2.7, 0.3), 9);
  assert.equal(C.packCount(4.2, 0.3), 14);
  assert.equal(C.packCount(2.1, 0.7), 3);
  assert.equal(C.packCount(4.9, 0.7), 7);
});

test("M01 견적: 성분량 0(포 0개)이거나 면적 0이면 제외", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const row = (m2, v) => {
    const p = { area: m2 / C.M2_PER_PYEONG };
    const plan = C.seasonalPlan(p, v, "상추");
    return { id: "A", name: "필지 1", area: p.area, crop: "상추", plan, kg: plan && plan.kg };
  };
  assert.equal(C.computeQuote([row(1000, { rn: 0, rp: 0, rk: 0 })], prices), null); // 추천량이 전부 0 → 0포
  const q = C.computeQuote([row(1000, { rn: 0, rp: 0, rk: 0 }), row(1000, C.CASES.A.values)], prices);
  assert.deepEqual(q.skipped, ["A"]);
  assert.equal(q.items.length, 1);
  assert.equal(C.computeQuote([row(0, C.CASES.A.values)], prices), null);
});

test("M01 가격 검증 경계: 하한·상한·단위", () => {
  const f = (key) => C.priceFields.find((x) => x.key === key);
  assert.equal(C.validPrice(f("urea"), 1), true);
  assert.equal(C.validPrice(f("urea"), 0.9), false);
  assert.equal(C.validPrice(f("urea"), 0), false);
  assert.equal(C.validPrice(f("urea"), 10000000), true);
  assert.equal(C.validPrice(f("urea"), 10000001), false);
  assert.equal(C.validPrice(f("urea"), 1.5), false); // 원 단위는 정수
  assert.equal(C.validPrice(f("newKg"), 0.1), true);
  assert.equal(C.validPrice(f("newKg"), 0.05), false);
  assert.equal(C.validPrice(f("newKg"), 0.15), false); // 0.1kg 단위
  assert.equal(C.validPrice(f("newKg"), 20.5), true);
  assert.equal(C.validPrice(f("newKg"), 10000000), true);
  assert.equal(C.validPrice(f("newKg"), 10000000.1), false);
  assert.equal(C.validPrice(f("newKg"), "10"), false);
  assert.equal(C.validPrice(f("newKg"), null), false);
});

test("M01 숫자 길이와 줄 길이 한도", () => {
  assert.equal(C.parseNumber("1".repeat(41)), null);
  assert.notEqual(C.parseNumber("1".repeat(40)), null);
  const pad = (s, n) => s + " ".repeat(n - s.length);
  assert.equal(C.parseTextReport(pad("유기물: 53", 300), "상추").om, 53);
  assert.equal(C.parseTextReport(pad("유기물: 53", 301), "상추").om, undefined);
  const table = (row) => "| 항목 | 현재 | 적정 |\n" + row + "\n";
  assert.equal(C.parseTextReport(table(pad("| 유기물 | 53 | x |", 300)), "상추").om, 53);
  assert.equal(C.parseTextReport(table(pad("| 유기물 | 53 | x |", 301)), "상추").om, undefined);
});

test("M01 라벨 이름 조회는 객체 기본 속성에 속지 않는다", () => {
  const v = C.parseTextReport("constructor: 5\n__proto__: 3\ntoString: 1\nhasOwnProperty: 2\nvalueOf: 9 mg/kg\n", "상추");
  assert.deepEqual(v, { _own: true });
});

test("M01 필지 정리: stage·id·면적 경계", () => {
  const one = (p) => C.sanitizeParcels([{ id: "A", area: 1, crop: "상추", ...p }], { dropped: 0 })[0];
  assert.equal(one({ stage: 3 }).stage, 3);
  assert.equal(one({ stage: 0 }).stage, 0);
  assert.equal(one({ stage: 4 }).stage, 0);
  assert.equal(one({ stage: 9 }).stage, 0);
  assert.equal(one({ stage: -1 }).stage, 0);
  assert.equal(one({ stage: 2.5 }).stage, 0);
  assert.equal(one({ stage: "2" }).stage, 0);
  assert.equal(one({}).stage, undefined);
  const r = { dropped: 0 };
  assert.equal(C.sanitizeParcels([{ id: "A", area: 0, crop: "벼" }], r).length, 1); // 면적 0은 입력 전 상태
  assert.equal(C.sanitizeParcels([{ id: "A", area: -0.001 }], r).length, 0);
  assert.equal(C.sanitizeParcels([{ id: "A", area: C.MAX_AREA_M2 / C.M2_PER_PYEONG }], r).length, 1);
  assert.equal(C.sanitizeParcels([{ id: "A", area: (C.MAX_AREA_M2 + 1) / C.M2_PER_PYEONG }], r).length, 0);
  // 필지는 6개를 넘을 수 없다: id가 A~F 여섯 글자뿐이라 일곱 번째는 id 검사로 걸러진다.
  const seven = [..."ABCDEFG"].map((id) => ({ id, area: 1 }));
  assert.deepEqual(C.sanitizeParcels(seven, { dropped: 0 }).map((p) => p.id), [..."ABCDEF"]);
});

test("M01 요청 정리: stage 0~3, 취소 유지, 번호 중복", () => {
  const base = { no: "EM-R-1", name: "a", phone: "010", parcels: [{ id: "A", area: 1 }] };
  const st = (stage) => C.sanitizeRequests([{ ...base, stage }], { dropped: 0 })[0].stage;
  assert.deepEqual([0, 1, 2, 3].map(st), [0, 1, 2, 3]);
  assert.deepEqual([4, 9, 99, -1, 1.5, "1", null, undefined].map(st), [0, 0, 0, 0, 0, 0, 0, 0]);
});

test("M01 주문 정리: 음수·0·길이", () => {
  const item = (o) => ({ id: "A", name: "필지 1", crop: "상추", bags: 2, price: 100, ...o });
  const order = (items, extra) => C.sanitizeOrder({ no: "EM-1", total: 1, items, ...extra }, { dropped: 0 });
  assert.equal(order([item({ bags: -1 })]).items.length, 0);
  assert.equal(order([item({ bags: 0 })]).items.length, 1);
  assert.equal(order([item({ price: -1 })]).items.length, 0);
  assert.equal(order([item({ price: 0 })]).items.length, 1);
  assert.equal(order([item({ bags: 2.6 })]).items[0].bags, 3);
  assert.equal(order([item({ packKg: 0 })]).items[0].packKg, 10);
  assert.equal(order([item({ packKg: -5 })]).items[0].packKg, 10);
  assert.equal(order([item({ packKg: 0.1 })]).items[0].packKg, 0.1);
  assert.equal(order([item({ packKg: 20 })]).items[0].packKg, 20);
  assert.equal(order([item({ packKg: "20" })]).items[0].packKg, 10);
  assert.deepEqual(C.FIELD_MAX, { name: 60, phone: 30, address: 200, memo: 200 });
  const o = order([], { name: "n".repeat(100), phone: "1".repeat(100), address: "a".repeat(500), memo: "m".repeat(500) });
  assert.deepEqual([o.name.length, o.phone.length, o.address.length, o.memo.length], [60, 30, 200, 200]);
  assert.equal(order([], { total: -5 }).total, 0); // 합계가 음수면 항목 합으로
  assert.equal(order([item({ price: 70 }), item({ price: 30 })], { total: "x" }).total, 100);
});

test("M01·M10 농가 정리: 지역명은 60자 이하면 그대로, 시·도는 DISTRICTS에 있어야 한다", () => {
  const farm = (f) => C.sanitizeFarm({ crop: "필지별", parcels: [{ id: "A", area: 1 }], ...f }, { dropped: 0 });
  assert.equal(farm({ province: "경기도", place: "가".repeat(60) }).place.length, 60);
  assert.equal(farm({ province: "경기도", place: "가".repeat(61) }), null);
  assert.equal(farm({ province: "경기도", place: "" }), null);
  assert.equal(farm({ province: "경기도", place: "옛 지역명(개편 전)" }).place, "옛 지역명(개편 전)"); // 잃지 않는다
  assert.equal(farm({ province: "경기도", place: "서산" }).place, "서산시");
  assert.equal(farm({ province: "충청남도", place: "서산시" }).province, "충청남도");
  assert.equal(farm({ province: "가짜도", place: "서산시" }).province, "충청남도"); // 지역명으로 시·도를 찾는다
  assert.equal(farm({ province: "constructor", place: "수원시" }).province, "경기도");
  assert.equal(farm({ province: "__proto__", place: "제주시" }).province, "제주특별자치도");
  assert.equal(farm({ province: "toString", place: "알 수 없는 곳" }).province, "경기도"); // 못 찾으면 기본값
  assert.equal(farm({ place: "수원시", province: undefined }).province, "경기도");
});

test("M01 값·초안 길이 한도", () => {
  const v = C.sanitizeValueSet({ _fileName: "f".repeat(200), _own: true }, { dropped: 0 });
  assert.equal(v._fileName.length, 120);
  const s = C.sanitizeOrderStore({ draft: { name: "n".repeat(500), memo: "x" } }, { dropped: 0 });
  assert.equal(s.draft.name.length, 300);
  assert.equal(s.draft.memo, "x");
  assert.equal(C.sanitizeOrderStore({ draft: { name: 5 } }, { dropped: 0 }).draft.name, undefined);
});

test("M01 가격 정리: 무효 값은 기본값, 유효 값은 유지", () => {
  const p = C.sanitizePrices({ urea: 30000, phos: 0, potash: "x", newKg: 15 }, { dropped: 0 });
  assert.deepEqual(p, { urea: 30000, phos: 15700, potash: 16700, newKg: 15 });
});

test("M01 면적 읽기: '/' 단위·당·기준·10a( 제외는 각각 독립", () => {
  const a = (t) => C.readCropArea(t).m2;
  assert.equal(a("질소 10 kg/ 1,000㎡\n면적 700㎡"), 700); // '/' 뒤 숫자
  assert.equal(a("1,000㎡당 10kg\n토지 700㎡"), 700);
  assert.equal(a("1,000 ㎡ 기준\n토지 700㎡"), 700);
  assert.equal(a("10a(1,000㎡)\n토지 700㎡"), 700);
  assert.equal(a("10A (1,000㎡)\n토지 700㎡"), 700);
  assert.equal(a("토지 700㎡\n10a(1,000㎡)"), 700);
});
