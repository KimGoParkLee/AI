import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const near = (a, b, eps = 0.05) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);
const pc = (m2) => ({ area: m2 / C.M2_PER_PYEONG });

test("골든: 원문 예제(상추 OM 32.1, P 726, K .45, Ca 10.82, Mg 1.64) → 16/3/17.6", () => {
  const v = { ph: 6.5, ec: 1, om: 32.1, p: 726, k: 0.45, ca: 10.82, mg: 1.64 };
  const rec = C.soilRecommendation("상추", v);
  assert.equal(rec.rates[0], 16);
  assert.equal(rec.rates[1], 3);
  near(rec.rates[2], 17.6);
});

test("골든: 벼 OM38, P151 → 10.041/3/3 (유효규산 157 가정)", () => {
  const rec = C.soilRecommendation("벼", C.CASES.B.values);
  near(rec.rates[0], 10.041, 0.001);
  assert.equal(rec.rates[1], 3);
  assert.equal(rec.rates[2], 3);
  assert.match(rec.why[0], /유효규산 미측정, 157/);
  const withSi = C.soilRecommendation("벼", { ...C.CASES.B.values, si: 300 });
  near(withSi.rates[0], 11.17 - 0.133 * 38 + 0.025 * 180, 0.001); // 180까지만 반영
});

test("골든: 고구마는 질소 표준량, 인산·칼리는 범위 규칙", () => {
  const rec = C.soilRecommendation("고구마", C.CASES.C.values);
  assert.equal(rec.rates[0], 5.5);
  assert.equal(rec.rates[1], 6.3 * Math.min(1.5, 1 + (250 - 167) / 250));
  assert.equal(rec.rates[2], 15.6 * Math.min(1.5, 1 + (0.55 - 0.24) / 0.55));
});

test("골든: A/B/C 농가의 비교 범위 이탈 개수는 6/4/5", () => {
  const off = (id) => {
    const c = C.CASES[id];
    return C.measurements(c.crop).filter((n) => C.status(n, c.values[n.key]) !== "ok").length;
  };
  assert.deepEqual(["A", "B", "C"].map(off), [6, 4, 5]);
});

test("골든: 포대 수와 견적", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const rows = Object.entries(C.CASES).map(([id, c]) => {
    const p = pc(c.m2);
    const plan = C.seasonalPlan(p, c.values, c.crop);
    return { id, name: id, area: p.area, crop: c.crop, plan, kg: plan.kg };
  });
  const q = C.computeQuote(rows, prices);
  assert.equal(q.items.length, 3);
  assert.ok(q.oldTotal > q.newTotal);
  assert.equal(q.orderTotal, q.items.reduce((s, r) => s + r.price, 0));
  assert.equal(C.computeQuote(rows.slice(0, 1), prices).crops[0], "상추");
});

test("경계값: 범위 하한·상한 양쪽", () => {
  const ok = (k, x) => C.validReading(k, x);
  assert.equal(ok("ph", 0), false);
  assert.equal(ok("ph", 0.01), true);
  assert.equal(ok("ph", 14), true);
  assert.equal(ok("ph", 14.01), false);
  for (const [k, max] of Object.entries({ ec: 50, om: 1000, p: 10000, k: 100, ca: 200, mg: 100, rn: 100, rp: 100, rk: 100, si: 5000 })) {
    assert.equal(ok(k, 0), true, k + " 0");
    assert.equal(ok(k, max), true, k + " 상한");
    assert.equal(ok(k, max + 0.001), false, k + " 상한 초과");
    assert.equal(ok(k, -0.001), false, k + " 음수");
  }
  assert.equal(ok("ph", NaN), false);
  assert.equal(ok("ph", "6"), false);
  assert.equal(C.validAreaM2(0), false);
  assert.equal(C.validAreaM2(1), true);
  assert.equal(C.validAreaM2(1e7), true);
  assert.equal(C.validAreaM2(1e7 + 1), false);
});

test("경계값: 상태 판정은 범위 경계에서 적정", () => {
  const n = C.measurements("상추")[0]; // pH 6.5–7
  assert.equal(C.status(n, 6.5), "ok");
  assert.equal(C.status(n, 7), "ok");
  assert.equal(C.status(n, 6.49), "low");
  assert.equal(C.status(n, 7.01), "over");
});

test("경계값: 상추 유기물 구간(20·30)", () => {
  const base = { ph: 6.5, ec: 1, p: 300, k: 0.5, ca: 6, mg: 2 };
  const n = (om) => C.soilRecommendation("상추", { ...base, om }).rates[0];
  assert.deepEqual([n(20), n(20.01), n(30), n(30.01)], [24, 20, 20, 16]);
});

test("경계값: 포대 수 올림과 부동소수점 오차", () => {
  assert.equal(C.packCount(10, 10), 1);
  assert.equal(C.packCount(10.004, 10), 1);
  assert.equal(C.packCount(10.01, 10), 2);
  assert.equal(C.packCount(0, 10), 0);
  assert.equal(C.packCount(0.004, 10), 0);
});

test("F02: 면적 0·포 0 필지는 견적에서 빠지고 모두 빠지면 null", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const mk = (id, m2) => {
    const p = pc(m2);
    const plan = C.seasonalPlan(p, C.CASES.A.values, "상추");
    return { id, name: "필지 " + id, area: p.area, crop: "상추", plan, kg: plan.kg };
  };
  const q = C.computeQuote([mk("A", 1000), mk("B", 0)], prices);
  assert.deepEqual(q.skipped, ["B"]);
  assert.deepEqual(q.skippedNames, ["필지 B"]);
  assert.equal(C.computeQuote([mk("B", 0)], prices), null);
  assert.equal(C.computeQuote([mk("A", 1000)], { ...prices, newKg: 0 }), null);
  assert.equal(C.computeQuote([mk("A", 1000)], { ...prices, newKg: NaN }), null);
});

test("F15: 주문 금액은 반올림한 행 금액의 합", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const mk = (id, m2) => {
    const p = pc(m2);
    const plan = C.seasonalPlan(p, C.CASES.A.values, "상추");
    return { id, name: id, area: p.area, crop: "상추", plan, kg: plan.kg };
  };
  const q = C.computeQuote([mk("A", 1000), mk("B", 1013)], prices);
  assert.equal(q.orderTotal, q.items[0].price + q.items[1].price);
  assert.notEqual(q.orderTotal, Math.round(q.newTotal)); // 비교 금액은 그대로 둔다
  assert.equal(Math.round(q.newTotal), 125230);
  assert.equal(q.orderTotal, 125231);
});

test("파서: 한 줄 형식·단위·추천량", () => {
  const v = C.parseTextReport("pH: 6.1\nEC = 1.5 dS/m\n유기물\t53 g/kg\n유효인산: 1,217 mg/kg\n질소 추천량: 10 kg/1,000㎡\n인산 추천량: 5 kg/10a\n칼리 추천량: 8 kg/잘못된\n칼륨: 2.87 cmolc/kg\n칼슘: 5.7 mg/kg", "상추");
  assert.deepEqual(v, { _own: true, ph: 6.1, ec: 1.5, om: 53, p: 1217, rn: 10, rp: 5, k: 2.87 });
});

test("파서: F11 천 단위 쉼표와 '1,2' 거부, 표 형식", () => {
  assert.equal(C.parseNumber("1,217"), 1217);
  assert.equal(C.parseNumber("1,217.5"), 1217.5);
  assert.equal(C.parseNumber("1,2"), null);
  assert.equal(C.parseNumber("12,34"), null);
  assert.equal(C.parseNumber(",5"), null);
  assert.equal(C.parseNumber(".45"), 0.45);
  assert.equal(C.parseNumber("abc"), null);
  assert.equal(C.parseNumber(""), null);
  const t = C.parseTextReport("| 항목 | 현재 | 적정 |\n| --- | --- | --- |\n| pH | 6.1 | x |\n| 유효인산 | 1,217 | x |\n| 유기물 | 1,2 | x |\n| 칼륨 | 2.87 | x |\n", "상추");
  assert.deepEqual(t, { _own: true, ph: 6.1, p: 1217, k: 2.87 });
});

test("파서: 범위를 벗어난 값은 읽지 않는다", () => {
  const v = C.parseTextReport("pH: 65\nEC: 0\npH: 0\n유기물: 5000\n질소 추천량: 101 kg/10a\n칼륨: 100\n", "상추");
  assert.deepEqual(v, { _own: true, ec: 0, k: 100 });
});

test("파서: 첨부 원자료 첫 줄 배치(상추) — 일곱 값 전부", () => {
  const text = "pH, OM, P, K, Ca, Mg 6.1 적정 1.51 2.0이하 53 과잉 1,217 과잉 2.87 과잉 5.7 부족 3.1 과잉\n뒤의 해설 줄은 읽지 않는다 6.9 7.7";
  const v = C.parseTextReport(text, "상추");
  assert.deepEqual(v, { _own: true, ph: 6.1, ec: 1.51, om: 53, p: 1217, k: 2.87, ca: 5.7, mg: 3.1 });
});

test("파서: 원자료 첫 줄 배치는 상추일 때만", () => {
  const text = "pH, OM, P, K, Ca, Mg 6.1 적정 1.51 2.0이하 53 과잉 1,217 과잉 2.87 과잉 5.7 부족 3.1 과잉";
  assert.deepEqual(C.parseTextReport(text, "벼"), { _own: true });
  assert.equal(C.parseTextReport(text, "상추").mg, 3.1);
});

test("면적 읽기: F01", () => {
  const a = (t) => C.readCropArea(t).m2;
  assert.equal(a("질소 추천량: 10 kg/1,000㎡"), null);
  assert.equal(a("질소 추천량: 10 kg/1000m²"), null);
  assert.equal(a("질소 10kg/ 1,000 ㎡"), null);
  near(a("면적: 500평\n질소 추천량: 10 kg/1,000㎡"), 500 * C.M2_PER_PYEONG, 0.001);
  assert.equal(a("면적: 800㎡\n 2,221㎡"), 800);
  assert.equal(a("토지 2,221㎡"), 2221);
  assert.equal(a("(밭) 3,306"), 3306);
  assert.equal(a("면적: 0㎡"), null);
  assert.equal(a("면적: 99999999㎡"), null);
  assert.equal(a("면적: 1,2㎡"), null);
  assert.equal(C.readCropArea("작물: 벼(일반답)").crop, "벼");
  assert.equal(C.readCropArea("메모").crop, null);
});

test("파일 확인: F09", () => {
  const f = (name, type, size) => C.checkUpload({ name, type, size });
  assert.equal(f("a.txt", "text/plain", 5).kind, "text");
  assert.equal(f("a.TXT", "", 5).kind, "text");
  assert.equal(f("a.pdf", "application/pdf", 5).kind, "pdf");
  for (const e of ["jpg", "jpeg", "png", "webp", "heic", "heif", "gif"]) assert.equal(f("a." + e, "", 5).kind, "image");
  assert.equal(f("noext", "image/png", 5).kind, "image");
  assert.equal(f("a.exe", "text/plain", 5).ok, false);
  assert.equal(f("a.svg", "image/svg+xml", 5).ok, false);
  assert.equal(f("a.txt", "text/plain", 0).ok, false);
  assert.equal(f("a.txt", "text/plain", C.TEXT_MAX).ok, true);
  assert.equal(f("a.txt", "text/plain", C.TEXT_MAX + 1).ok, false);
  assert.equal(f("a.pdf", "application/pdf", C.FILE_MAX).ok, true);
  assert.equal(f("a.pdf", "application/pdf", C.FILE_MAX + 1).ok, false);
  assert.equal(f("a.jpg", "", C.FILE_MAX + 1).ok, false);
});

test("글자 풀기: F10", () => {
  const euc = Buffer.concat([Buffer.from("c0dbb9b03a20bbf3c3df", "hex")]);
  assert.equal(C.decodeText(euc), "작물: 상추");
  assert.equal(C.decodeText(Buffer.from("작물: 상추")), "작물: 상추");
  assert.equal(C.decodeText(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("가")])), "가");
  assert.equal(C.decodeText(Buffer.from("﻿가나", "utf16le")), "가나");
  const be = Buffer.from("﻿가나", "utf16le").swap16();
  assert.equal(C.decodeText(be), "가나");
  assert.equal(C.decodeText(new Uint8Array(0)), "");
});

test("날짜·번호", () => {
  assert.equal(C.isRealDate("2026-02-28"), true);
  assert.equal(C.isRealDate("2026-02-30"), false);
  assert.equal(C.isRealDate("2028-02-29"), true);
  assert.equal(C.isRealDate("2026-2-3"), false);
  assert.equal(C.isRealDate(""), false);
  assert.equal(C.makeNo("EM-1", ["EM-1-1000"], () => 0), "EM-1-1001");
  const all = Array.from({ length: 9000 }, (_, i) => "P-" + (1000 + i));
  assert.equal(C.makeNo("P", all, () => 0), "P-10000-1");
  assert.equal(C.makeNo("P", [], () => 0.5), "P-" + (1000 + 4500));
});

test("출처: 벼 링크가 바른 주소다", () => {
  const rice = C.SOURCES.find((s) => s.key === "rice");
  assert.equal(rice.href, "https://repository.krei.re.kr/handle/2018.oak/21185");
  for (const s of C.SOURCES) if (s.href) assert.match(s.href, /^https:\/\//);
});
