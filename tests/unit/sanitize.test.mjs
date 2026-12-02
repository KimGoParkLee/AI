import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const C = createRequire(import.meta.url)("../../soil-prescription/site/earthmatch-core.js");
const rep = () => ({ dropped: 0 });

test("F06 필지: null·중복 id·비정상 면적을 걸러 정상 항목만 남긴다", () => {
  const r = rep();
  const out = C.sanitizeParcels(
    [null, { id: "A", area: 5, crop: "상추" }, { id: "A", area: 6 }, { id: "B", area: -1 }, { id: "C", area: 1e99 }, { id: "Z", area: 1 }, { id: "AB", area: 1 }, { id: "D", area: NaN }, { id: "E", area: 3, crop: "마늘" }],
    r,
  );
  assert.deepEqual(out, [{ id: "A", area: 5, crop: "상추" }, { id: "E", area: 3, crop: "상추" }]);
  assert.equal(r.dropped, 7); // null, 중복 A, 음수, 1e99, Z, AB, NaN
  assert.deepEqual(C.sanitizeParcels("x", rep()), []);
  assert.equal(C.sanitizeParcels(Array.from({ length: 10 }, (_, i) => ({ id: "ABCDEFGHIJ"[i], area: 1 })), rep()).length, 6);
});

test("F06 농가: province 이상·place 이상", () => {
  const f = C.sanitizeFarm({ province: 5, place: "수원시", crop: "필지별", parcels: [{ id: "A", area: 1 }] }, rep());
  assert.equal(f.province, "경기도");
  assert.equal(f.crop, "필지별");
  assert.equal(C.sanitizeFarm({ place: 3, parcels: [{ id: "A", area: 1 }] }, rep()), null);
  assert.equal(C.sanitizeFarm({ place: "x", parcels: [null] }, rep()), null);
  assert.equal(C.sanitizeFarm("junk", rep()), null);
  assert.equal(C.sanitizeFarm(null, rep()), null);
  assert.equal(C.sanitizeFarm({ province: "서울특별시", place: "서산", crop: "벼", parcels: [{ id: "A", area: 1 }] }, rep()).place, "서산시");
  assert.equal(C.sanitizeFarm({ province: "경기도", place: "수원시", crop: C.CASE_MODE, parcels: [{ id: "A", area: 1 }] }, rep()).crop, C.CASE_MODE);
  const legacy = C.sanitizeFarm({ province: "경기도", place: "수원시", crop: "벼", parcels: [{ id: "A", area: 1 }] }, rep());
  assert.equal(legacy.parcels[0].crop, "벼");
});

test("F06 값: 이상한 항목은 버리고 플래그·읽은 원본은 정리해 남긴다", () => {
  const r = rep();
  const out = C.sanitizeValues(
    { A: { ph: 6.1, om: "x", p: -4, k: null, _own: true, _demo: true, _fileName: "a.txt", _read: { ph: 6.1, ec: 999 }, _found: { crop: true, area: 1 }, evil: 1 }, B: [1], C: "str", Z: {}, D: null },
    r,
  );
  assert.deepEqual(out, { A: { ph: 6.1, _own: true, _demo: true, _fileName: "a.txt", _read: { ph: 6.1 }, _found: { crop: true, area: false } } });
  assert.deepEqual(C.sanitizeValues("x", rep()), {});
  assert.deepEqual(C.sanitizeValues(null, rep()), {});
  assert.deepEqual(C.sanitizeValues([1], rep()), {});
});

test("F06 신청: 배열이 아니면 빈 목록, 비정상 항목 제거, stage 비숫자는 0", () => {
  assert.deepEqual(C.sanitizeRequests({ a: 1 }, rep()), []);
  assert.deepEqual(C.sanitizeRequests(null, rep()), []);
  const good = { no: "EM-R-1", stage: 2, name: "a", phone: "b", createdAt: "z", province: "경기도", place: "수원시", parcels: [{ id: "A", area: 10, crop: "상추" }] };
  const out = C.sanitizeRequests([null, 3, { no: "x" }, { ...good, no: "<b>" }, good, { ...good }, { ...good, no: "EM-R-2", stage: "x" }, { ...good, no: "EM-R-3", stage: 9, cancelled: true }, { ...good, no: "EM-R-4", parcels: [] }], rep());
  assert.deepEqual(out.map((r) => [r.no, r.stage]), [["EM-R-1", 2], ["EM-R-2", 0], ["EM-R-3", 0]]);
  assert.equal(out[2].cancelled, true);
});

test("F06 주문: items 없는 항목 제거, 중복 번호 하나로", () => {
  const order = { no: "EM-1", total: 100, method: "m", date: "2026-12-10", name: "n", phone: "p", address: "a", memo: "", paidAt: "x", items: [{ id: "A", name: "필지 1", crop: "상추", bags: 2, price: 100 }, null, { bags: "x" }] };
  const out = C.sanitizeOrderStore({ draft: { name: "n", phone: 5 }, last: { no: "EM-2" }, history: [order, { no: "EM-3" }, null, order, { ...order, no: "EM-5", demo: true, cancelled: true }] }, rep());
  assert.deepEqual(out.history.map((o) => o.no), ["EM-1", "EM-5"]);
  assert.equal(out.last, null);
  assert.deepEqual(out.draft, { name: "n" });
  assert.equal(out.history[0].items.length, 1);
  assert.equal(out.history[0].items[0].packKg, 10); // 옛 주문은 10kg
  assert.equal(out.history[1].demo, true);
  assert.equal(out.history[1].cancelled, true);
  assert.deepEqual(C.sanitizeOrderStore("x", rep()), { draft: {}, last: null, history: [] });
  assert.deepEqual(C.sanitizeOrderStore([], rep()), { draft: {}, last: null, history: [] });
});

test("F06 가격: 무효한 값은 기본값으로, F14 포 무게", () => {
  assert.deepEqual(C.sanitizePrices({ urea: "x", phos: 100, newKg: 0, potash: -1 }, rep()), { urea: 26600, phos: 100, potash: 16700, newKg: 10 });
  assert.deepEqual(C.sanitizePrices(null, rep()), { urea: 26600, phos: 15700, potash: 16700, newKg: 10 });
  assert.equal(C.sanitizePrices({ newKg: 20.5 }, rep()).newKg, 20.5);
  assert.equal(C.sanitizePrices({ newKg: 0.05 }, rep()).newKg, 10);
  assert.equal(C.sanitizePrices({ newKg: Infinity }, rep()).newKg, 10);
});

test("정리 함수는 정상 입력에서 dropped를 올리지 않는다", () => {
  const r = rep();
  C.sanitizeValues({ A: { ph: 6.1, _own: true } }, r);
  C.sanitizeParcels([{ id: "A", area: 10, crop: "벼" }], r);
  C.sanitizePrices({ urea: 1000 }, r);
  assert.equal(r.dropped, 0);
});
