import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import fc from "fast-check";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const site = new URL("../../soil-prescription/site/", import.meta.url);
const line = (t, crop = "상추") => C.parseTextReport(t, crop);

test("N01 사이트 스크립트에 구형 브라우저에서 없는 API가 없다", () => {
  const banned = [/\.at\(/, /\.replaceAll\(/, /\.replaceChildren\(/, /Object\.hasOwn\(/, /structuredClone\(/, /behavior:\s*["']instant["']/];
  for (const f of ["earthmatch-core.js", "earthmatch.js"]) {
    const src = fs.readFileSync(new URL(f, site), "utf8");
    for (const re of banned) assert.doesNotMatch(src, re, f + " " + re);
  }
});

test("N02 교환성 양이온 단위 표기와 대소문자를 모두 받는다", () => {
  for (const unit of ["cmol+/kg", "cmol/kg", "cmol(+)/kg", "cmolc/kg", "cmol⁺/kg", "CMOLC/KG", "Cmol+/Kg", "cmol (+) / kg"]) {
    assert.equal(line(`칼륨: 0.5 ${unit}`).k, 0.5, unit);
    assert.equal(line(`칼슘: 6 ${unit}`).ca, 6, unit);
    assert.equal(line(`마그네슘: 2 ${unit}`).mg, 2, unit);
  }
  for (const unit of ["dS/m", "ds/m", "DS/M", "dS /m"]) assert.equal(line(`EC: 1.5 ${unit}`).ec, 1.5, unit);
  assert.equal(line("유기물: 25 G/KG").om, 25);
});

test("N02 인산·유효규산의 ppm은 mg/kg과 같다", () => {
  assert.equal(line("유효인산: 300 ppm").p, 300);
  assert.equal(line("유효인산: 300 PPM").p, 300);
  assert.equal(line("유효규산: 157 ppm", "벼").si, 157);
  assert.equal(line("유효규산: 157 mg/kg", "벼").si, 157);
});

test("N02 맞지 않는 단위는 여전히 거부한다", () => {
  assert.equal(line("유기물: 25 mg/kg").om, undefined);
  assert.equal(line("칼륨: 0.5 ppm").k, undefined);
  assert.equal(line("유효인산: 300 g/kg").p, undefined);
  assert.equal(line("EC: 1.5 mS").ec, undefined);
  assert.equal(line("질소 추천량: 10 ppm").rn, undefined);
  assert.equal(line("질소 추천량: 10 KG/10A").rn, 10);
});

test("N02 전각 콜론을 받고 공백만으로 구분된 줄은 읽지 않는다", () => {
  assert.equal(line("유기물：25 g/kg").om, 25);
  assert.equal(line("pH：6.1").ph, 6.1);
  assert.equal(line("유기물 ： 25").om, 25);
  assert.equal(C.readCropArea("작물：상추").crop, "상추");
  assert.equal(C.readCropArea("이전 작물: 고구마\n작물：상추").crop, "상추"); // 라벨 우선(전각 콜론도)
  assert.equal(C.readCropArea("작물：마늘\n상추 밭").crop, null);
  assert.equal(C.readCropArea("면적：500㎡").m2, 500);
  assert.equal(C.readCropArea("면적：500평").m2, 500 * C.M2_PER_PYEONG);
  assert.deepEqual(line("유기물 25 g/kg\n칼륨 0.5\npH 6.1"), { _own: true });
});

test("N02 처방에 필요한 값이 모자라면 읽은 개수와 빠진 항목을 알려 준다", () => {
  const m = C.missingRequired("상추", { ph: 6.1, om: 53 });
  assert.equal(m.total, 7);
  assert.equal(m.read, 2);
  assert.deepEqual(m.missing.map((x) => x.key), ["ec", "p", "k", "ca", "mg"]);
  assert.deepEqual(m.missing.map((x) => x.name), ["EC", "유효인산", "칼륨", "칼슘", "마그네슘"]);
  assert.equal(C.missingRequired("상추", { ...C.CASES.A.values }), null);
  assert.deepEqual(C.missingRequired("벼", { om: 38 }).missing.map((x) => x.key), ["p", "k"]);
  assert.equal(C.missingRequired("벼", { om: 38 }).total, 3);
  assert.equal(C.missingRequired("벼", { om: 38, p: 151, k: 0.49 }), null); // 유효규산은 필수가 아니다
  assert.deepEqual(C.missingRequired("고구마", {}).missing.map((x) => x.key), ["p", "k"]);
  assert.equal(C.missingRequired("고구마", { p: 1, k: 1 }), null);
  assert.equal(C.missingRequired("상추", { rn: 10, rp: 5, rk: 8 }), null); // 추천량 3개가 다 있으면 표시 안 함
  assert.notEqual(C.missingRequired("상추", { rn: 10, rp: 5 }), null);
  assert.equal(C.missingRequired("마늘", {}), null);
});

test("N04 정수 배분(최대 잔여법)은 합계와 정확히 같다", () => {
  assert.deepEqual(C.allocateInts([1.4, 1.4, 1.4], 4), [2, 1, 1]);
  assert.equal(C.allocateInts([10.5, -3.2, 2.7], 10).reduce((a, b) => a + b, 0), 10);
  assert.deepEqual(C.allocateInts([0, 0, 0], 5).reduce((a, b) => a + b, 0), 5);
  assert.deepEqual(C.allocateInts([5, 5, 5], 0), [0, 0, 0]);
  assert.deepEqual(C.allocateInts([100, 200, 300], 600), [100, 200, 300]);
  // 비례 몫 1.4 · 3.5 · 2.1 → 내림 1·3·2, 남은 1은 소수부가 가장 큰(0.5) 둘째에게
  assert.deepEqual(C.allocateInts([0.2, 0.5, 0.3], 7), [1, 4, 2]);
  // 비례 몫 1.6·0.2·1.4·0.8 → 내림 1·0·1·0, 남은 2는 소수부 0.8(넷째)·0.6(첫째) 순
  assert.deepEqual(C.allocateInts([0.8, 0.1, 0.7, 0.4], 4), [2, 0, 1, 1]);
});

test("N04 정수 배분 속성: 합계가 맞고 각 몫은 비례 몫에서 1 이내", () => {
  fc.assert(
    fc.property(fc.array(fc.double({ min: -1e6, max: 1e6, noNaN: true }), { minLength: 1, maxLength: 5 }), fc.integer({ min: -2e6, max: 2e6 }), (values, total) => {
      const out = C.allocateInts(values, total);
      assert.equal(out.length, values.length);
      assert.ok(out.every(Number.isInteger));
      assert.equal(out.reduce((a, b) => a + b, 0), total);
      const sum = values.reduce((a, b) => a + b, 0);
      if (Math.abs(sum) > 1e-6) out.forEach((x, i) => assert.ok(Math.abs(x - (values[i] * total) / sum) <= 1 + 1e-6 || Math.abs(sum) < 1));
    }),
    { numRuns: 500 },
  );
});

test("N04 견적의 성분별 절감액을 정수로 나눠 합계(절감액)와 같게 한다", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const mk = (id, m2) => {
    const p = { area: m2 / C.M2_PER_PYEONG };
    const plan = C.seasonalPlan(p, C.CASES.A.values, "상추");
    return { id, name: id, area: p.area, crop: "상추", plan, kg: plan.kg };
  };
  const q = C.computeQuote([mk("A", 1000), mk("B", 1013)], prices);
  assert.equal(q.componentSaved.length, 3);
  assert.ok(q.componentSaved.every(Number.isInteger));
  assert.equal(q.componentSaved.reduce((a, b) => a + b, 0), q.saved);
});

test("N05 PDF·사진 예시는 사용자가 적은 면적·작물을 덮지 않는다", () => {
  const area = (m2) => m2 / C.M2_PER_PYEONG;
  const ex = (pc, i) => C.exampleFor(pc, i);
  // 아무것도 안 적었으면 지금의 데모 동작: 필지 순서대로 상추·벼·고구마 예시와 그 면적
  assert.deepEqual([0, 1, 2, 3].map((i) => ex({ area: 0, crop: "상추" }, i).crop), ["상추", "벼", "고구마", "상추"]);
  assert.equal(ex({ area: 0, crop: "상추" }, 1).m2, 2221);
  assert.deepEqual(ex({ area: 0, crop: "상추" }, 2).values, C.CASES.C.values);
  // 면적만 적었다: 작물은 순서대로, 면적은 그대로
  const a = ex({ area: area(700), crop: "상추" }, 1);
  assert.deepEqual([a.crop, Math.round(a.m2)], ["벼", 700]);
  // 작물을 골랐다: 그 작물의 예시값
  const b = ex({ area: 0, crop: "벼", cropSet: true }, 0);
  assert.deepEqual([b.crop, b.m2], ["벼", 2221]);
  assert.deepEqual(b.values, C.CASES.B.values);
  // 둘 다 적었다
  const c = ex({ area: area(500), crop: "고구마", cropSet: true }, 0);
  assert.deepEqual([c.crop, Math.round(c.m2)], ["고구마", 500]);
  assert.deepEqual(c.values, C.CASES.C.values);
  // 예시를 돌려줘도 원본 상수는 바뀌지 않는다
  b.values.ph = 99;
  assert.equal(C.CASES.B.values.ph, 5.8);
});

test("N05 정리 함수가 cropSet과 주문 항목별 demo를 보존한다", () => {
  const f = C.sanitizeParcels([{ id: "A", area: 1, crop: "벼", cropSet: true }, { id: "B", area: 1, cropSet: "yes" }, { id: "C", area: 1 }], { dropped: 0 });
  assert.deepEqual(f.map((p) => p.cropSet), [true, undefined, undefined]);
  const o = C.sanitizeOrder({ no: "EM-1", items: [{ id: "A", bags: 1, price: 1, demo: true }, { id: "B", bags: 1, price: 1 }, { id: "C", bags: 1, price: 1, demo: "x" }] }, { dropped: 0 });
  assert.deepEqual(o.items.map((i) => i.demo), [true, undefined, undefined]);
});

test("N06 기본 가격은 코어가 한 곳에서 준다", () => {
  assert.deepEqual(C.defaultPrices(), { urea: 26600, phos: 15700, potash: 16700, newKg: 10 });
  const p = C.defaultPrices();
  p.urea = 1;
  assert.equal(C.defaultPrices().urea, 26600);
});
