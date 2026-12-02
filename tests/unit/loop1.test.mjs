import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const site = new URL("../../soil-prescription/site/", import.meta.url);

test("L03 유효규산에 mg/kg 단위가 붙어도 읽는다", () => {
  assert.equal(C.parseTextReport("유효규산: 157 mg/kg", "벼").si, 157);
  assert.equal(C.parseTextReport("유효규산: 157", "벼").si, 157);
  assert.equal(C.parseTextReport("유효규산: 157 g/kg", "벼").si, undefined);
});

test("L04 '당'·'기준'·10a(…㎡)의 1,000㎡는 면적이 아니다", () => {
  for (const t of ["질소 10kg, 1,000㎡당", "10a(1,000㎡)", "1,000㎡ 기준", "1000m² 기준 시비량", "비료는 1,000㎡마다 10kg"]) {
    assert.equal(C.readCropArea(t).m2, null, t);
  }
  assert.equal(C.readCropArea("토지 2,221㎡\n질소 추천량 10kg/10a(1,000㎡)").m2, 2221);
  assert.equal(C.readCropArea("1,000㎡당 10kg\n면적 800㎡").m2, 800);
});

test("L09 옛 신청의 요청 단위 crop을 잃지 않는다", () => {
  const base = { no: "EM-R-1", stage: 1, name: "a", phone: "010", parcels: [{ id: "A", area: 10, crop: "상추" }] };
  const out = C.sanitizeRequests([{ ...base, crop: "벼" }, { ...base, no: "EM-R-2", crop: C.CASE_MODE }, { ...base, no: "EM-R-3", crop: "마늘" }, { ...base, no: "EM-R-4", crop: 5 }], { dropped: 0 });
  assert.deepEqual(out.map((r) => r.crop), ["벼", C.CASE_MODE, undefined, undefined]);
});

test("L08 입력 길이 한도는 저장 한도와 같은 상수를 쓴다", () => {
  assert.deepEqual(Object.keys(C.FIELD_MAX).sort(), ["address", "memo", "name", "phone"]);
  const long = (n) => "가".repeat(n);
  const o = C.sanitizeOrder({ no: "EM-1", items: [], name: long(500), phone: long(500), address: long(500), memo: long(500) }, { dropped: 0 });
  for (const k of ["name", "phone", "address", "memo"]) assert.equal(o[k].length, C.FIELD_MAX[k], k);
  const r = C.sanitizeRequests([{ no: "EM-R-1", name: long(500), phone: long(500), parcels: [{ id: "A", area: 1 }] }], { dropped: 0 })[0];
  assert.equal(r.name.length, C.FIELD_MAX.name);
  assert.equal(r.phone.length, C.FIELD_MAX.phone);
});

test("L07 표시 금액의 차가 절감액이다(결제 금액과 같은 orderTotal 기준)", () => {
  const prices = { urea: 26600, phos: 15700, potash: 16700, newKg: 10 };
  const mk = (id, m2) => {
    const p = { area: m2 / C.M2_PER_PYEONG };
    const plan = C.seasonalPlan(p, C.CASES.A.values, "상추");
    return { id, name: id, area: p.area, crop: "상추", plan, kg: plan.kg };
  };
  const q = C.computeQuote([mk("A", 1000), mk("B", 1013)], prices);
  assert.equal(q.oldShown, Math.round(q.oldTotal));
  assert.equal(q.saved, q.oldShown - q.orderTotal);
  assert.equal(q.orderTotal, 125231);
});

test("L12 사이트 스크립트에 정규식 lookbehind가 없다(Safari 16.4 미만)", () => {
  for (const f of ["earthmatch-core.js", "earthmatch.js"]) {
    const src = fs.readFileSync(new URL(f, site), "utf8");
    assert.doesNotMatch(src, /\(\?<[=!]/, f);
  }
});

test("L13 작물은 '작물|작목|재배작물' 라벨을 먼저 본다", () => {
  const c = (t) => C.readCropArea(t).crop;
  assert.equal(c("이전 작물: 고구마\n작물: 상추"), "상추");
  assert.equal(c("작목: 벼"), "벼");
  assert.equal(c("재배작물 : 고구마"), "고구마");
  assert.equal(c("작물: 벼(일반답)"), "벼");
  assert.equal(c("작물: 마늘\n상추 밭에서 조사"), null);
  assert.equal(c("작물:\n상추"), null);
  assert.equal(c("상추 2,221㎡"), "상추");
});

test("L13 한 글자 '벼'는 낱말 경계로만 본다", () => {
  const c = (t) => C.readCropArea(t).crop;
  assert.equal(c("이 벼는 좋다"), null);
  assert.equal(c("논벼 재배"), null);
  assert.equal(c("조사 작물 벼 일반답"), "벼");
  assert.equal(c("벼(일반답) 2,221㎡"), "벼");
  assert.equal(c("고구마밭 조사"), "고구마");
});

test("L14 (논) 뒤 면적도 읽는다", () => {
  assert.equal(C.readCropArea("(논) 2,221").m2, 2221);
  assert.equal(C.readCropArea("(밭) 3,306").m2, 3306);
});
