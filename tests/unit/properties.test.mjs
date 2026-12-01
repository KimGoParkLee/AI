import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fc from "fast-check";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const RUNS = { numRuns: 300 };
const num = (max) => fc.double({ min: 0, max, noNaN: true });
// 상추 식은 유효인산 > 0 이고 칼슘+마그네슘 > 0 일 때만 계산한다. 생성기가 그 조건을 보장한다.
const lettuce = fc.record({ ph: fc.double({ min: 0.01, max: 14, noNaN: true }), ec: num(50), om: num(1000), p: fc.double({ min: 0.01, max: 10000, noNaN: true }), k: num(100), ca: fc.double({ min: 0.01, max: 200, noNaN: true }), mg: num(100) });
const rice = fc.record({ om: num(1000), p: num(10000), k: num(100), ph: fc.double({ min: 0.01, max: 14, noNaN: true }) });

test("속성: 임의 텍스트를 파싱해도 예외가 없고 값은 범위 안", () => {
  fc.assert(
    fc.property(fc.string({ maxLength: 400 }), fc.constantFrom("상추", "벼", "고구마"), (text, crop) => {
      const v = C.parseTextReport(text, crop);
      for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) assert.ok(C.validReading(k, x), k);
      const a = C.readCropArea(text);
      assert.ok(a.m2 === null || C.validAreaM2(a.m2));
    }),
    { numRuns: 800 },
  );
  const parts = ["pH", "EC", "유기물", "유효인산", "칼륨", ":", "=", "\t", "|", "\n", "1,217", "1,2", "㎡", "kg/1,000", "면적", "평", " ", "99999", ".5", "상추"];
  fc.assert(
    fc.property(fc.array(fc.constantFrom(...parts), { maxLength: 60 }), (xs) => {
      const text = xs.join("");
      C.parseTextReport(text, "상추");
      C.readCropArea(text);
    }),
    { numRuns: 1000 },
  );
});

test("속성: 임의 JSON을 정리해도 예외가 없고 결과가 정상 형태", () => {
  fc.assert(
    fc.property(fc.json().map((s) => JSON.parse(s)), (x) => {
      const rep = { dropped: 0 };
      for (const p of C.sanitizeParcels(x, rep)) assert.ok(C.PARCEL_IDS.includes(p.id) && p.area >= 0 && C.crops.includes(p.crop));
      assert.ok(Array.isArray(C.sanitizeRequests(x, rep)));
      const store = C.sanitizeOrderStore(x, rep);
      assert.ok(Array.isArray(store.history));
      const f = C.sanitizeFarm(x, rep);
      assert.ok(f === null || f.parcels.length >= 1);
      C.sanitizeValues(x, rep);
      const prices = C.sanitizePrices(x, rep);
      assert.ok(C.pricesValid(prices));
    }),
    { numRuns: 1500 },
  );
});

test("속성: 임의 구조의 저장값(객체 트리)에도 예외가 없다", () => {
  const leaf = fc.oneof(fc.constant(null), fc.boolean(), fc.double(), fc.string({ maxLength: 12 }), fc.constantFrom("A", "B", "no", "items", "parcels", "history"));
  const tree = fc.letrec((t) => ({ node: fc.oneof({ depthSize: "small" }, leaf, fc.array(t("node"), { maxLength: 4 }), fc.dictionary(fc.constantFrom("no", "id", "area", "crop", "items", "parcels", "history", "last", "draft", "stage", "bags", "price", "A", "ph", "_read"), t("node"), { maxKeys: 6 })) })).node;
  fc.assert(
    fc.property(tree, (x) => {
      const rep = { dropped: 0 };
      C.sanitizeOrderStore(x, rep);
      C.sanitizeRequests(x, rep);
      C.sanitizeValues(x, rep);
      C.sanitizeFarm(x, rep);
    }),
    { numRuns: 1500 },
  );
});

test("속성: 처방은 유한하고 음수가 아니다", () => {
  const check = (crop, v) => {
    const plan = C.seasonalPlan({ area: 100 }, v, crop);
    assert.notEqual(plan, null, crop + " 입력이 모두 있고 유효하면 처방이 나온다: " + JSON.stringify(v));
    plan.rates.forEach((r) => assert.ok(Number.isFinite(r) && r >= 0, crop + " " + JSON.stringify(v)));
    assert.ok(Number.isFinite(plan.kg) && plan.kg >= 0);
  };
  fc.assert(fc.property(lettuce, (v) => check("상추", v)), RUNS);
  fc.assert(fc.property(rice, (v) => check("벼", v)), RUNS);
  fc.assert(fc.property(rice, (v) => check("고구마", v)), RUNS);
});

test("속성: 인산이 늘면 처방 인산은 줄거나 같다(단조성)", () => {
  fc.assert(
    fc.property(lettuce, fc.double({ min: 0.01, max: 5000, noNaN: true }), fc.double({ min: 0, max: 5000, noNaN: true }), (v, p, d) => {
      const a = C.soilRecommendation("상추", { ...v, p });
      const b = C.soilRecommendation("상추", { ...v, p: p + d });
      assert.ok(b.rates[1] <= a.rates[1] + 1e-9);
    }),
    RUNS,
  );
  fc.assert(
    fc.property(rice, fc.double({ min: 0, max: 5000, noNaN: true }), fc.double({ min: 0, max: 5000, noNaN: true }), (v, p, d) => {
      const a = C.soilRecommendation("벼", { ...v, p });
      const b = C.soilRecommendation("벼", { ...v, p: p + d });
      assert.ok(b.rates[1] <= a.rates[1] + 1e-9);
    }),
    RUNS,
  );
  fc.assert(
    fc.property(rice, fc.double({ min: 0, max: 5000, noNaN: true }), fc.double({ min: 0, max: 5000, noNaN: true }), (v, p, d) => {
      const a = C.soilRecommendation("고구마", { ...v, p });
      const b = C.soilRecommendation("고구마", { ...v, p: p + d });
      assert.ok(b.rates[1] <= a.rates[1] + 1e-9, "고구마 인산은 늘어도 처방이 늘지 않는다");
    }),
    RUNS,
  );
});

test("속성: 포 수 × 포 무게 ≥ kg", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1e6, noNaN: true }), fc.double({ min: 0.1, max: 1000, noNaN: true }), (kg, pack) => {
      const n = C.packCount(kg, pack);
      assert.ok(Number.isInteger(n) && n >= 0);
      assert.ok(n * pack >= Math.round(kg * 100) / 100 - 1e-6);
    }),
    { numRuns: 1000 },
  );
});

test("속성: 견적의 주문 금액은 행 금액의 합이고 포는 무게를 채운다", () => {
  fc.assert(
    fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 200000 }), lettuce), { minLength: 1, maxLength: 6 }), fc.double({ min: 0.1, max: 50, noNaN: true }).map((x) => Math.round(x * 10) / 10), (parcels, newKg) => {
      if (newKg < 0.1) return;
      const rows = parcels.map(([m2, v], i) => {
        const p = { area: m2 / C.M2_PER_PYEONG };
        const plan = C.seasonalPlan(p, v, "상추");
        return { id: "ABCDEF"[i], name: "필지 " + (i + 1), area: p.area, crop: "상추", plan, kg: plan ? plan.kg : undefined };
      });
      const q = C.computeQuote(rows, { urea: 26600, phos: 15700, potash: 16700, newKg });
      if (!q) return;
      assert.equal(q.orderTotal, q.items.reduce((s, r) => s + r.price, 0));
      q.items.forEach((r) => assert.ok(r.bags * r.packKg >= r.kg - 0.006 && r.bags >= 1 && C.sqm(r) > 0));
      assert.equal(q.items.length + q.skipped.length, rows.length);
    }),
    RUNS,
  );
});

test("속성: 파서 왕복 — 값을 줄 형식으로 쓰면 그대로 읽힌다", () => {
  const fixed = (d) => fc.double({ min: 0, max: 1000, noNaN: true }).map((x) => Number(x.toFixed(d)));
  fc.assert(
    fc.property(fc.record({ ec: fixed(2), om: fixed(1), k: fixed(2), ca: fixed(1), mg: fixed(1) }), fc.integer({ min: 1, max: 10000 }), (v, p) => {
      const ec = Math.min(v.ec, 50);
      const text = ["EC: " + ec, "유기물: " + v.om, "유효인산: " + p.toLocaleString("en-US"), "칼륨: " + Math.min(v.k, 100), "칼슘: " + Math.min(v.ca, 200), "마그네슘: " + Math.min(v.mg, 100)].join("\n");
      const out = C.parseTextReport(text, "상추");
      assert.equal(out.ec, ec);
      assert.equal(out.om, v.om);
      assert.equal(out.p, p);
      assert.equal(out.k, Math.min(v.k, 100));
    }),
    RUNS,
  );
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 9999999 }), (m2) => {
      assert.equal(C.readCropArea("면적: " + m2.toLocaleString("en-US") + "㎡").m2, m2);
      assert.equal(C.readCropArea("상추 " + m2 + " ㎡").m2, m2);
      assert.equal(C.readCropArea("질소 10 kg/" + m2.toLocaleString("en-US") + "㎡").m2, null);
    }),
    RUNS,
  );
});

test("속성: 한글 UTF-8·UTF-16 인코딩 왕복", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme", maxLength: 80 }).filter((s) => !s.includes("﻿") && !/[\ud800-\udfff]/.test(s)), (s) => {
      assert.equal(C.decodeText(Buffer.from(s, "utf8")), s);
      assert.equal(C.decodeText(Buffer.from("﻿" + s, "utf16le")), s);
    }),
    RUNS,
  );
});

test("ReDoS: 악의적 1MB 입력도 시간 안에 끝난다", () => {
  const MB = 1024 * 1024;
  const inputs = {
    공백: " ".repeat(MB),
    "공백+콜론없음": "a".repeat(MB),
    쉼표숫자: "1,".repeat(MB / 2),
    숫자: "1".repeat(MB),
    "줄바꿈": "\n".repeat(MB),
    "파이프줄": "|\n".repeat(MB / 2),
    "표 머리 반복": "| 항목 | 현재 |\n".repeat(MB / 20),
    "원자료 첫줄": "pH, OM, P, K, Ca, Mg " + "1 a ".repeat(MB / 4),
    "라벨 반복": "유기물:".repeat(MB / 4),
    "㎡ 반복": "1㎡".repeat(MB / 3),
    "kg 반복": "kg/1,000㎡ ".repeat(MB / 11),
    "공백 뒤 콜론": " ".repeat(MB / 2) + ":",
    "긴 숫자열 뒤 단위": "9".repeat(MB) + "㎡",
    "작물": "상추(".repeat(MB / 4),
  };
  for (const [name, text] of Object.entries(inputs)) {
    const t0 = performance.now();
    C.parseTextReport(text, "상추");
    C.readCropArea(text);
    const ms = performance.now() - t0;
    assert.ok(ms < 3000, name + " " + Math.round(ms) + "ms");
  }
});

test("속성: 필수 값이 하나라도 없으면 처방은 null이다", () => {
  const keys = ["ph", "ec", "om", "p", "k", "ca", "mg"];
  fc.assert(
    fc.property(lettuce, fc.constantFrom(...keys), (v, missing) => {
      const w = { ...v };
      delete w[missing];
      assert.equal(C.soilRecommendation("상추", w), null);
      assert.equal(C.seasonalPlan({ area: 100 }, w, "상추"), null);
    }),
    RUNS,
  );
  fc.assert(
    fc.property(rice, fc.constantFrom("om", "p", "k"), (v, missing) => {
      const w = { ...v };
      delete w[missing];
      assert.equal(C.soilRecommendation("벼", w), null);
    }),
    RUNS,
  );
  fc.assert(
    fc.property(lettuce, (v) => {
      assert.equal(C.soilRecommendation("상추", { ...v, ca: 0, mg: 0 }), null);
      assert.equal(C.soilRecommendation("상추", { ...v, p: 0 }), null);
    }),
    RUNS,
  );
});
