/* 어스매치 계산·검증 핵심. DOM·저장소에 닿지 않는 순수 함수와 상수만 둔다.
   클래식 스크립트이므로 file://에서도 동작하고, Node에서는 require로 불러 단위 테스트한다. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EarthmatchCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var DISTRICTS = {
    서울특별시: [
      "종로구",
      "중구",
      "용산구",
      "성동구",
      "광진구",
      "동대문구",
      "중랑구",
      "성북구",
      "강북구",
      "도봉구",
      "노원구",
      "은평구",
      "서대문구",
      "마포구",
      "양천구",
      "강서구",
      "구로구",
      "금천구",
      "영등포구",
      "동작구",
      "관악구",
      "서초구",
      "강남구",
      "송파구",
      "강동구",
    ],
    전남광주통합특별시: [
      "목포시",
      "여수시",
      "순천시",
      "나주시",
      "광양시",
      "동구",
      "서구",
      "남구",
      "북구",
      "광산구",
      "담양군",
      "곡성군",
      "구례군",
      "고흥군",
      "보성군",
      "화순군",
      "장흥군",
      "강진군",
      "해남군",
      "영암군",
      "무안군",
      "함평군",
      "영광군",
      "장성군",
      "완도군",
      "진도군",
      "신안군",
    ],
    부산광역시: [
      "중구",
      "서구",
      "동구",
      "영도구",
      "부산진구",
      "동래구",
      "남구",
      "북구",
      "해운대구",
      "사하구",
      "금정구",
      "강서구",
      "연제구",
      "수영구",
      "사상구",
      "기장군",
    ],
    대구광역시: ["중구", "동구", "서구", "남구", "북구", "수성구", "달서구", "달성군", "군위군"],
    인천광역시: [
      "제물포구",
      "영종구",
      "미추홀구",
      "연수구",
      "남동구",
      "부평구",
      "계양구",
      "서해구",
      "검단구",
      "강화군",
      "옹진군",
    ],
    대전광역시: ["동구", "중구", "서구", "유성구", "대덕구"],
    울산광역시: ["중구", "남구", "동구", "북구", "울주군"],
    세종특별자치시: ["세종특별자치시"],
    경기도: [
      "수원시",
      "수원시 장안구",
      "수원시 권선구",
      "수원시 팔달구",
      "수원시 영통구",
      "성남시",
      "성남시 수정구",
      "성남시 중원구",
      "성남시 분당구",
      "의정부시",
      "안양시",
      "안양시 만안구",
      "안양시 동안구",
      "부천시",
      "부천시 원미구",
      "부천시 소사구",
      "부천시 오정구",
      "광명시",
      "평택시",
      "동두천시",
      "안산시",
      "안산시 상록구",
      "안산시 단원구",
      "고양시",
      "고양시 덕양구",
      "고양시 일산동구",
      "고양시 일산서구",
      "과천시",
      "구리시",
      "남양주시",
      "오산시",
      "시흥시",
      "군포시",
      "의왕시",
      "하남시",
      "용인시",
      "용인시 처인구",
      "용인시 기흥구",
      "용인시 수지구",
      "파주시",
      "이천시",
      "안성시",
      "김포시",
      "화성시",
      "화성시 만세구",
      "화성시 효행구",
      "화성시 병점구",
      "화성시 동탄구",
      "광주시",
      "양주시",
      "포천시",
      "여주시",
      "연천군",
      "가평군",
      "양평군",
    ],
    충청북도: [
      "청주시",
      "청주시 상당구",
      "청주시 서원구",
      "청주시 흥덕구",
      "청주시 청원구",
      "충주시",
      "제천시",
      "보은군",
      "옥천군",
      "영동군",
      "증평군",
      "진천군",
      "괴산군",
      "음성군",
      "단양군",
    ],
    충청남도: [
      "천안시",
      "천안시 동남구",
      "천안시 서북구",
      "공주시",
      "보령시",
      "아산시",
      "서산시",
      "논산시",
      "계룡시",
      "당진시",
      "금산군",
      "부여군",
      "서천군",
      "청양군",
      "홍성군",
      "예산군",
      "태안군",
    ],
    경상북도: [
      "포항시",
      "포항시 남구",
      "포항시 북구",
      "경주시",
      "김천시",
      "안동시",
      "구미시",
      "영주시",
      "영천시",
      "상주시",
      "문경시",
      "경산시",
      "의성군",
      "청송군",
      "영양군",
      "영덕군",
      "청도군",
      "고령군",
      "성주군",
      "칠곡군",
      "예천군",
      "봉화군",
      "울진군",
      "울릉군",
    ],
    경상남도: [
      "창원시",
      "창원시 의창구",
      "창원시 성산구",
      "창원시 마산합포구",
      "창원시 마산회원구",
      "창원시 진해구",
      "진주시",
      "통영시",
      "사천시",
      "김해시",
      "밀양시",
      "거제시",
      "양산시",
      "의령군",
      "함안군",
      "창녕군",
      "고성군",
      "남해군",
      "하동군",
      "산청군",
      "함양군",
      "거창군",
      "합천군",
    ],
    제주특별자치도: ["제주시", "서귀포시"],
    강원특별자치도: [
      "춘천시",
      "원주시",
      "강릉시",
      "동해시",
      "태백시",
      "속초시",
      "삼척시",
      "홍천군",
      "횡성군",
      "영월군",
      "평창군",
      "정선군",
      "철원군",
      "화천군",
      "양구군",
      "인제군",
      "고성군",
      "양양군",
    ],
    전북특별자치도: [
      "전주시",
      "전주시 완산구",
      "전주시 덕진구",
      "군산시",
      "익산시",
      "정읍시",
      "남원시",
      "김제시",
      "완주군",
      "진안군",
      "무주군",
      "장수군",
      "임실군",
      "순창군",
      "고창군",
      "부안군",
    ],
  };

  var crops = ["고구마", "상추", "벼"];
  var CASE_MODE = "수원 농가 사례";
  var MIXED = "필지별";
  var M2_PER_PYEONG = 400 / 121;
  var PARCEL_IDS = "ABCDEF"; // 필지는 최대 6개
  var MAX_AREA_M2 = 10000000;
  var CASES = {
    A: {
      crop: "상추",
      m2: 21848,
      place: "수원시 장안구 영화동",
      kind: "노지",
      date: "2024-11-11",
      values: { ph: 6.1, ec: 1.51, om: 53, p: 1217, k: 2.87, ca: 5.7, mg: 3.1 },
    },
    B: {
      crop: "벼",
      m2: 2221,
      place: "수원시 권선구 고색동",
      kind: "일반답",
      date: "2025-05-08",
      values: { ph: 5.8, ec: 0.78, om: 38, p: 151, k: 0.49, ca: 6.5, mg: 1.8 },
    },
    C: {
      crop: "고구마",
      m2: 3306,
      place: "수원시 권선구 고색동",
      kind: "밭",
      date: "2024-08-12",
      values: { ph: 7.3, ec: 0.24, om: 10, p: 167, k: 0.24, ca: 7.0, mg: 1.6 },
    },
  };
  var LETTUCE = [
    { key: "ph", name: "pH", unit: "", min: 6.5, max: 7, lo: 4, hi: 9, d: 1, words: { low: "낮음", over: "높음" } },
    { key: "ec", name: "EC", unit: "dS/m", min: 0, max: 2, lo: 0, hi: 4, d: 2, rangeText: "2.0 이하" },
    { key: "om", name: "유기물", unit: "g/kg", min: 20, max: 30, lo: 0, hi: 65, d: 0 },
    { key: "p", name: "유효인산", unit: "mg/kg", min: 250, max: 400, lo: 0, hi: 1400, d: 0 },
    { key: "k", name: "칼륨", unit: "cmolc/kg", min: 0.4, max: 0.6, lo: 0, hi: 3.5, d: 2 },
    { key: "ca", name: "칼슘", unit: "cmolc/kg", min: 6, max: 7, lo: 0, hi: 10, d: 1 },
    { key: "mg", name: "마그네슘", unit: "cmolc/kg", min: 2, max: 2.5, lo: 0, hi: 4, d: 1 },
  ];
  var cropRanges = {
    벼: { ph: [5.5, 6.5], p: [80, 120], k: [0.2, 0.3], ca: [5, 6], mg: [1.5, 2] },
    고구마: { ph: [6, 6.5], p: [250, 350], k: [0.55, 0.65], ca: [5, 6], mg: [1.5, 2] },
  };
  var COMPONENTS = [
    { key: "rn", name: "질소 N", html: "질소 N" },
    { key: "rp", name: "인산 P₂O₅", html: "인산 P<sub>2</sub>O<sub>5</sub>" },
    { key: "rk", name: "칼리 K₂O", html: "칼리 K<sub>2</sub>O" },
  ];
  var blendFraction = 0.4; // 견적 가정: 맞춤 배합비 = 질소+인산+칼리 합계 40%.
  // 표준시비량, 작기당 성분량 kg/10a (N, P₂O₅, K₂O).
  var STANDARD = {
    상추: { rates: [20, 5.9, 12.8], source: "노지 상추 표준시비량(농사로)" },
    벼: { rates: [9, 4.5, 5.7], source: "벼 보통답 표준시비량(농촌진흥청)" },
    고구마: { rates: [5.5, 6.3, 15.6], source: "고구마 표준시비량(국립식량과학원 시험 기준)" },
  };
  var MIN_RATE = 3; // 인산·칼리 계산값이 0 이하이거나 매우 낮으면 최소 3kg/10a(강원도농업기술원 검정시비량 표 13).
  var RICE_SIO2_ASSUMED = 157; // 유효규산 미측정 시 적정 하한(157mg/kg)을 넣는다. 흙토람은 최대 180까지만 반영.
  var SOURCES = [
    {
      key: "lettuce",
      text: "노지상추 검정식: 질소 유기물 20 이하 24·21~30 20·31 이상 16kg/10a, 인산 74.893−26.377·log(유효인산), 칼리 27.476−77.646·K/√(Ca+Mg) — 강원도농업기술원 시험연구보고서 표 13",
      href: "https://www.ares.gangwon.kr/egf/bp/common/front/19650/download#page=21",
    },
    {
      key: "rice",
      text: "벼 검정식: 질소 11.17−0.133·유기물+0.025·유효규산, 인산 (100−유효인산)×0.1 — 농촌진흥청 작물별 시비처방기준(장병춘, 2010), 한국농촌경제연구원 R665(2012) p.2 인용",
      href: "https://repository.krei.re.kr/handle/2018.oak/21185",
    },
    {
      key: "range",
      text: "검정식을 확보하지 못한 항목(벼 칼리, 고구마 질소·인산·칼리)은 작물별 적정 범위와 비교해 표준시비량을 조정: 범위 초과는 최소량 3kg, 범위 안은 표준량, 부족은 부족한 비율만큼 늘리되 최대 1.5배 — 어스매치 임시 규칙",
    },
    {
      key: "price",
      text: "비료값: 요소(N 46%) 20kg 26,600원, 용성인비(P₂O₅ 20%) 20kg 15,700원, 염화칼륨(K₂O 60%) 20kg 16,700원 — 남인천농협 비료 가격표 영세가, 기준일 2026.09.21",
      href: "https://nicac.nonghyup.com/nicac/61652/subview.do",
    },
  ];
  // 값 범위(F12). ph는 0 초과, 나머지는 0 이상 상한 이하. 벗어난 값은 읽지 않는다.
  var LIMITS = { ph: 14, ec: 50, om: 1000, p: 10000, k: 100, ca: 200, mg: 100, n: 10000, rn: 100, rp: 100, rk: 100, si: 5000 };
  var READING_KEYS = Object.keys(LIMITS);
  // 주문·신청 입력 길이 한도. 입력칸 maxlength, 검증, 저장값 정리가 모두 이 값을 쓴다.
  var FIELD_MAX = { name: 60, phone: 30, address: 200, memo: 200 };
  var KEY_NAMES = {
    ph: "산도(pH)", ec: "염류(EC)", om: "유기물", p: "인산", k: "칼륨", ca: "칼슘", mg: "마그네슘",
    n: "질소", rn: "질소 추천량", rp: "인산 추천량", rk: "칼리 추천량", si: "유효규산",
  };
  function validReading(key, x) {
    if (typeof x !== "number" || !Number.isFinite(x) || !Object.prototype.hasOwnProperty.call(LIMITS, key)) return false;
    if (key === "ph") return x > 0 && x <= LIMITS.ph;
    return x >= 0 && x <= LIMITS[key];
  }
  function limitText(key) {
    if (key === "ph") return "0보다 크고 14 이하";
    return "0 이상 " + LIMITS[key].toLocaleString("ko-KR") + " 이하";
  }
  function validAreaM2(x) {
    return typeof x === "number" && Number.isFinite(x) && x > 0 && x <= MAX_AREA_M2;
  }

  /* ---------- 표시 보조 ---------- */
  var LABEL = { over: "과잉", ok: "적정", low: "부족" };
  function status(n, x) {
    return x > n.max ? "over" : x < n.min ? "low" : "ok";
  }
  function word(n, s) {
    return (n.words && n.words[s]) || LABEL[s];
  }
  function fmt(x, d) {
    return Number(x).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function formatKg(x) {
    return x.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  }
  function rangeText(n) {
    return n.rangeText || fmt(n.min, n.d) + "–" + fmt(n.max, n.d);
  }
  var present = function (x) {
    return Number.isFinite(x) && x >= 0;
  };
  var sqm = function (pc) {
    return Math.round(pc.area * M2_PER_PYEONG);
  };
  function measurements(crop) {
    if (crop === "상추") return LETTUCE;
    if (!Object.prototype.hasOwnProperty.call(cropRanges, crop)) return [];
    return LETTUCE.map(function (item) {
      var bounds = cropRanges[crop][item.key];
      return bounds ? Object.assign({}, item, { min: bounds[0], max: bounds[1] }) : item;
    });
  }

  /* ---------- 처방 계산 ---------- */
  // 적정 범위 비교 규칙: 초과 → 최소량, 적정 → 표준, 부족 → 부족 비율만큼 증량(최대 1.5배).
  // why 문구는 '흙에 든 양'을 주어로 쓴다. 처방량이 모자란다는 뜻으로 읽히지 않게.
  function rangeRule(std, x, n) {
    var soil = "흙 속 " + n.name + " " + fmt(x, n.d) + " (적정 " + rangeText(n) + ")";
    if (x > n.max) return { rate: Math.min(std, MIN_RATE), why: soil + " 많음 → 최소량만" };
    if (x >= n.min) return { rate: std, why: soil + " 알맞음 → 표준량" };
    var up = Math.min(1.5, 1 + (n.min - x) / n.min);
    return { rate: std * up, why: soil + " 모자람 → 표준의 " + fmt(up, 2) + "배로 늘림" };
  }
  // 토양 검정값으로 작기당 추천 성분량(kg/10a)을 계산한다.
  function soilRecommendation(crop, v) {
    var std = STANDARD[crop] && STANDARD[crop].rates;
    var metrics = measurements(crop);
    if (!std || !metrics.length || !v) return null;
    var m = {};
    metrics.forEach(function (n) {
      m[n.key] = n;
    });
    var floor = function (x) {
      return Math.max(MIN_RATE, x);
    };
    if (crop === "상추") {
      if (!LETTUCE.every(function (n) { return present(v[n.key]); }) || v.p <= 0 || v.ca + v.mg <= 0) return null;
      var p = 74.893 - 26.377 * Math.log10(v.p);
      var k = 27.476 - (77.646 * v.k) / Math.sqrt(v.ca + v.mg);
      return {
        rates: [v.om <= 20 ? 24 : v.om <= 30 ? 20 : 16, floor(p), floor(k)],
        why: [
          "흙 속 유기물 " + fmt(v.om, 0) + "g/kg → 유기물 구간 기준량",
          "흙 속 유효인산 " + fmt(v.p, 0) + " → 검정식 " + fmt(p, 1) + (p < MIN_RATE ? ", 최소량만" : ""),
          "흙 속 칼륨 " + fmt(v.k, 2) + " → 검정식 " + fmt(k, 1) + (k < MIN_RATE ? ", 최소량만" : ""),
        ],
        method: "노지상추 검정식",
        sources: ["lettuce"],
      };
    }
    if (crop === "벼") {
      if (!["om", "p", "k"].every(function (key) { return present(v[key]); })) return null;
      var si = present(v.si) ? Math.min(180, v.si) : RICE_SIO2_ASSUMED;
      var n = 11.17 - 0.133 * v.om + 0.025 * si;
      var pr = (100 - v.p) * 0.1;
      var kr = rangeRule(std[2], v.k, m.k);
      return {
        rates: [Math.max(0, n), floor(pr), kr.rate],
        why: [
          "흙 속 유기물 " + fmt(v.om, 0) + " → 검정식" + (present(v.si) ? "" : " (유효규산 미측정, " + RICE_SIO2_ASSUMED + "으로 계산)"),
          "흙 속 유효인산 " + fmt(v.p, 0) + " → 검정식 " + fmt(pr, 1) + (pr < MIN_RATE ? ", 최소량만" : ""),
          kr.why,
        ],
        method: "벼 검정식 + 적정 범위 비교",
        sources: ["rice", "range"],
      };
    }
    if (crop === "고구마") {
      if (!["p", "k"].every(function (key) { return present(v[key]); })) return null;
      var sp = rangeRule(std[1], v.p, m.p);
      var sk = rangeRule(std[2], v.k, m.k);
      return {
        rates: [std[0], sp.rate, sk.rate],
        why: ["질소는 검정 항목이 아니어서 표준량", sp.why, sk.why],
        method: "적정 범위 비교",
        sources: ["range"],
      };
    }
    return null;
  }
  function seasonalPlan(pc, values, crop) {
    values = values || {};
    var rates, method, why = null, sources = [];
    if (COMPONENTS.every(function (n) { return present(values[n.key]); })) {
      rates = COMPONENTS.map(function (n) { return values[n.key]; });
      method = "검정서의 작기당 추천 성분량";
    } else {
      var rec = soilRecommendation(crop, values);
      if (!rec) return null;
      rates = rec.rates; method = rec.method; why = rec.why; sources = rec.sources;
    }
    var nutrients = (rates.reduce(function (a, b) { return a + b; }, 0) * sqm(pc)) / 1000;
    return Number.isFinite(nutrients / blendFraction)
      ? { rates: rates, nutrients: nutrients, kg: nutrients / blendFraction, method: method, why: why, sources: sources, crop: crop }
      : null;
  }
  function packCount(kg, pack) {
    return Math.ceil(Math.round(kg * 100) / 100 / pack - 1e-10) || 0;
  }
  var sum = function (xs) {
    return xs.reduce(function (a, b) { return a + b; }, 0);
  };

  /* ---------- 가격 · 견적 ---------- */
  // 성분 1kg 값은 단비 한 포 가격 ÷ (포 무게 × 성분 함량)으로 구한다. 기본값은 SOURCES의 농협 판매가.
  var priceFields = [
    { key: "urea", label: "요소 20kg 한 포 (N 46%)", unit: "원", value: 26600, min: 1 },
    { key: "phos", label: "용성인비 20kg 한 포 (P₂O₅ 20%)", unit: "원", value: 15700, min: 1 },
    { key: "potash", label: "염화칼륨 20kg 한 포 (K₂O 60%)", unit: "원", value: 16700, min: 1 },
    { key: "newKg", label: "맞춤 비료 한 포 무게", unit: "kg", value: 10, min: 0.1, step: 0.1 },
  ];
  var GRADES = [
    { key: "urea", pct: 0.46 },
    { key: "phos", pct: 0.2 },
    { key: "potash", pct: 0.6 },
  ];
  function validPrice(field, value) {
    return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= field.min &&
      value <= 10000000 &&
      Math.abs(value / (field.step || 1) - Math.round(value / (field.step || 1))) < 0.000001
    );
  }
  function pricesValid(prices) {
    return priceFields.every(function (f) { return validPrice(f, prices[f.key]); });
  }
  function costPerKg(prices) {
    return GRADES.map(function (g) { return prices[g.key] / (20 * g.pct); });
  }
  // 필지 하나의 판매가 = 처방 성분량 × 성분 1kg 값(농협 단비 가격). 배합비·배송비는 0원.
  function itemPrice(r, unit) {
    return sum(r.plan.rates.map(function (x, i) { return ((x * sqm(r)) / 1000) * unit[i]; }));
  }
  // 같은 필지에 표준시비량대로 줄 때와 검정 처방대로 줄 때의 성분량·비료값(단비 기준)을 비교한다.
  // 면적이 0이거나 포가 0개인 필지는 주문에서 뺀다(skipped).
  function computeQuote(available, prices) {
    if (!pricesValid(prices)) return null;
    var rows = available.filter(function (r) {
      return r.plan && STANDARD[r.crop] && sqm(r) > 0 && packCount(r.kg, prices.newKg) > 0;
    });
    if (!rows.length) return null;
    var unit = costPerKg(prices);
    var std = [0, 0, 0];
    var rec = [0, 0, 0];
    rows.forEach(function (r) {
      var m2 = sqm(r);
      STANDARD[r.crop].rates.forEach(function (x, i) { std[i] += (x * m2) / 1000; });
      r.plan.rates.forEach(function (x, i) { rec[i] += (x * m2) / 1000; });
    });
    var cost = function (kg) {
      return kg.reduce(function (s, x, i) { return s + x * unit[i]; }, 0);
    };
    var items = rows.map(function (r) {
      return Object.assign({}, r, {
        bags: packCount(r.kg, prices.newKg),
        packKg: prices.newKg,
        price: Math.round(itemPrice(r, unit)),
      });
    });
    var skippedRows = available.filter(function (r) { return rows.indexOf(r) < 0; });
    var result = {
      items: items,
      seasonal: true,
      skipped: skippedRows.map(function (r) { return r.id; }),
      skippedNames: skippedRows.map(function (r) { return r.name || r.id; }),
      area: rows.reduce(function (s, r) { return s + sqm(r); }, 0),
      std: std,
      rec: rec,
      unit: unit,
      sources: Array.from(new Set(rows.reduce(function (a, r) { return a.concat(r.plan.sources || []); }, []))),
      crops: Array.from(new Set(rows.map(function (r) { return r.crop; }))),
      bags: items.reduce(function (s, r) { return s + r.bags; }, 0),
      packKg: prices.newKg,
      oldTotal: cost(std),
      newTotal: cost(rec),
      // 주문 금액은 반올림한 행 금액의 합이다(표의 행 합계와 항상 같다).
      orderTotal: items.reduce(function (s, r) { return s + r.price; }, 0),
    };
    // 화면에 보이는 두 금액(표준시비량 값, 결제 금액)과 그 차이. 절감액은 표시된 금액의 차다.
    result.oldShown = Math.round(result.oldTotal);
    result.saved = result.oldShown - result.orderTotal;
    // 성분별 절감액은 정수로 나눠(최대 잔여법) 합이 절감액과 정확히 같다.
    result.componentSaved = allocateInts(
      [0, 1, 2].map(function (i) { return (std[i] - rec[i]) * unit[i]; }),
      result.saved,
    );
    return result;
  }

  // 합계(total)를 정수로 나눠 values의 비율대로 배분한다(최대 잔여법). 합은 항상 total과 정확히 같다.
  function allocateInts(values, total) {
    var n = values.length;
    var sumValues = values.reduce(function (a, b) { return a + b; }, 0);
    var quotas = values.map(function (v) {
      return Math.abs(sumValues) < 1 ? total / n : (v * total) / sumValues;
    });
    var out = quotas.map(Math.floor);
    var rest = total - out.reduce(function (a, b) { return a + b; }, 0);
    var order = quotas
      .map(function (q, i) { return { i: i, frac: q - Math.floor(q) }; })
      .sort(function (a, b) { return b.frac - a.frac || a.i - b.i; });
    for (var k = 0; k < order.length && rest > 0; k++, rest--) out[order[k].i] += 1;
    if (rest !== 0) out[0] += rest; // 부동소수점 오차 보정(합을 맞춘다)
    return out;
  }
  function defaultPrices() {
    var out = {};
    priceFields.forEach(function (f) { out[f.key] = f.value; });
    return out;
  }
  // 처방에 꼭 필요한 값. 추천량 3개가 다 있으면 필요 없다.
  var REQUIRED = { 상추: ["ph", "ec", "om", "p", "k", "ca", "mg"], 벼: ["om", "p", "k"], 고구마: ["p", "k"] };
  function missingRequired(crop, vals) {
    var keys = REQUIRED[crop];
    vals = vals || {};
    if (!keys || COMPONENTS.every(function (n) { return present(vals[n.key]); })) return null;
    var names = {};
    LETTUCE.forEach(function (n) { names[n.key] = n.name; });
    var missing = keys.filter(function (k) { return !present(vals[k]); }).map(function (k) { return { key: k, name: names[k] }; });
    return missing.length ? { total: keys.length, read: keys.length - missing.length, missing: missing } : null;
  }
  // PDF·사진을 읽지 못하는 데모의 예시. 사용자가 적은 면적과 고른 작물(cropSet)은 덮지 않는다.
  function exampleFor(pc, index) {
    var cases = Object.keys(CASES).map(function (k) { return CASES[k]; });
    var byIndex = cases[index % cases.length];
    var chosen = pc.cropSet === true && crops.indexOf(pc.crop) >= 0 ? pc.crop : null;
    var base = chosen ? cases.find(function (c) { return c.crop === chosen; }) : byIndex;
    return { crop: base.crop, m2: pc.area > 0 ? sqm(pc) : base.m2, values: Object.assign({}, base.values) };
  }

  /* ---------- 숫자 · 글 읽기 ---------- */
  // 숫자 해석을 한 곳에서 한다. 천 단위 쉼표(1,217)는 받고 '1,2' 같은 쉼표는 거부한다.
  function parseNumber(s) {
    if (typeof s !== "string") return null;
    s = s.trim();
    if (s.length > 40) return null;
    if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ""));
    if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) return Number(s);
    return null;
  }
  var TEXT_LINE_MAX = 300;
  // 단위는 공백을 없애고 소문자로 맞춘 뒤 비교한다(ppm = mg/kg, cmol 표기는 여러 가지).
  var CMOL = ["cmolc/kg", "cmol⁺/kg", "cmol+/kg", "cmol/kg", "cmol(+)/kg"];
  var UNIT_OK = {
    ph: ["1:5"],
    ec: ["ds/m"],
    om: ["g/kg"],
    n: ["mg/kg", "ppm"],
    si: ["mg/kg", "ppm"],
    p: ["mg/kg", "ppm"],
    k: CMOL,
    ca: CMOL,
    mg: CMOL,
  };
  var LABEL_NAMES = {
    pH: "ph", EC: "ec", 유기물: "om", 유효인산: "p", 칼륨: "k", 칼리: "k", 칼슘: "ca", 마그네슘: "mg",
    질산태질소: "n", "질소 추천량": "rn", "인산 추천량": "rp", "칼리 추천량": "rk", 유효규산: "si",
  };
  function parseTextReport(text, crop) {
    var values = { _own: true };
    function put(key, x) {
      if (x !== null && validReading(key, x)) values[key] = x;
    }
    text = String(text == null ? "" : text);
    var lines = text.split(/\r?\n/);
    // 첨부 원자료의 첫 줄 배치. 뒤의 해설과 시나리오는 읽지 않는다.
    var first = text.trim().split(/\r?\n/)[0] || "";
    var signature = first.length <= 400 ? /pH,\s*OM,\s*P,\s*K,\s*Ca,\s*Mg\s+(.+)$/i.exec(first) : null;
    if (crop === "상추" && signature) {
      var data = signature[1]
        .replace(/(\d),(?=\d{3}\b)/g, "$1")
        .trim()
        .match(
          /^(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+2(?:\.0)?\s*이하\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s*$/,
        );
      if (data) LETTUCE.forEach(function (n, i) { put(n.key, Number(data[i + 1])); });
    }
    // 마크다운 표: | 검사항목 | 현재 | ...
    var tableLabels = [
      [/pH/i, "ph"],
      [/EC/i, "ec"],
      [/유기물/, "om"],
      [/유효인산/, "p"],
      [/칼륨/, "k"],
      [/칼슘/, "ca"],
      [/마그네슘/, "mg"],
    ];
    var head = -1;
    for (var h = 0; h < lines.length; h++) {
      if (lines[h].length <= TEXT_LINE_MAX && /^\|\s*(?:검사항목|항목)\s*\|\s*현재(?: 수치)?\s*\|/.test(lines[h])) {
        head = h;
        break;
      }
    }
    if (head >= 0) {
      for (var r = head + 1; r < lines.length && lines[r].charAt(0) === "|"; r++) {
        if (lines[r].length > TEXT_LINE_MAX) continue;
        var cells = lines[r].split("|").map(function (c) { return c.trim(); });
        var hit = tableLabels.find(function (pair) { return pair[0].test(cells[1] || ""); });
        if (hit) put(hit[1], parseNumber(cells[2] || ""));
      }
    }
    // 한 줄에 항목 하나: 이름: 값 단위
    lines.forEach(function (raw) {
      if (raw.length > TEXT_LINE_MAX) return;
      var pair = raw.trim().match(/^([^:：=\t]+?)\s*[:：=\t]\s*(\d[\d,]*(?:\.\d+)?|\.\d+)\s*(.*?)$/);
      if (!pair || !Object.prototype.hasOwnProperty.call(LABEL_NAMES, pair[1])) return;
      var key = LABEL_NAMES[pair[1]];
      var unit = pair[3].trim();
      var canonical = unit.replace(/\s/g, "").toLowerCase().replace("1,000", "1000");
      if (COMPONENTS.some(function (n) { return n.key === key; })) {
        if (["kg/10a", "kg/1000㎡", "kg/1000m²"].indexOf(canonical) < 0) return;
      } else if (unit) {
        if (!(UNIT_OK[key] && UNIT_OK[key].indexOf(canonical) >= 0)) return;
      }
      put(key, parseNumber(pair[2]));
    });
    return values;
  }
  // 글 속에서 지원하는 작물을 찾는다. 한 글자 '벼'는 앞뒤가 한글이 아닌 낱말일 때만 인정한다.
  var isHangul = function (ch) {
    return ch !== undefined && ch !== "" && /[가-힣]/.test(ch);
  };
  function findCrop(s) {
    var hit = null;
    crops.some(function (c) {
      for (var i = s.indexOf(c); i >= 0; i = s.indexOf(c, i + 1)) {
        var prev = s.charAt(i - 1);
        var next = s.charAt(i + c.length);
        if (c === "벼" ? !isHangul(prev) && !isHangul(next) : next === "" || /[(\s,]/.test(next)) {
          hit = c;
          return true;
        }
      }
      return false;
    });
    if (hit) return hit;
    return crops.find(function (c) { return c !== "벼" && s.indexOf(c) >= 0; }) || null;
  }
  // 라벨이 붙지 않은 ㎡ 값 중 면적으로 읽을 첫 값. 'kg/1,000㎡', '10a(1,000㎡)', '1,000㎡당·기준'은 면적이 아니다.
  // (정규식 lookbehind는 구형 Safari에서 스크립트를 죽이므로 쓰지 않고, 단위에서 거꾸로 걸어 읽는다.)
  function bareArea(text) {
    var re = /㎡|m²|m2/g;
    var m;
    var blank = function (ch) {
      return ch === " " || ch === "\t";
    };
    while ((m = re.exec(text))) {
      var j = m.index - 1;
      while (j >= 0 && blank(text.charAt(j)) && m.index - j <= 4) j--;
      var numEnd = j + 1;
      var k = j;
      while (k >= 0 && /[\d,.]/.test(text.charAt(k)) && numEnd - k <= 41) k--;
      var numStr = text.slice(k + 1, numEnd);
      var x = parseNumber(numStr);
      if (x === null) continue;
      var p = k;
      while (p >= 0 && blank(text.charAt(p)) && k - p <= 3) p--;
      if (text.charAt(p) === "/") continue;
      if (text.charAt(p) === "(") {
        var q = p - 1;
        while (q >= 0 && blank(text.charAt(q))) q--;
        if (text.charAt(q) === "a" || text.charAt(q) === "A") continue;
      }
      var after = text.slice(m.index + m[0].length, m.index + m[0].length + 8).replace(/^\s+/, "");
      if (/^(?:당|기준|마다)/.test(after)) continue;
      return x;
    }
    return null;
  }
  // 흙토람 처방서 글에서 작물과 면적(㎡)을 찾는다. 못 찾으면 null.
  // 작물: '작물·작목·재배작물' 라벨이 있으면 그 값만 본다(지원하지 않는 작물이면 null, 다른 곳에서 대신 찾지 않는다).
  // 면적 우선순위: 라벨이 붙은 면적 > 라벨 없는 ㎡.
  function readCropArea(text) {
    text = String(text == null ? "" : text);
    var crop;
    var labelled = null;
    text.split(/\r?\n/).some(function (line) {
      if (line.length > TEXT_LINE_MAX) return false;
      var m = /^\s*(?:작물|작목|재배작물)\s*[:：=\t]\s*(.*)$/.exec(line);
      if (m) labelled = m[1];
      return Boolean(m);
    });
    crop = labelled !== null ? findCrop(labelled) : findCrop(text);
    var NUM = "(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)";
    var candidates = [];
    var field = text.match(new RegExp("\\((?:밭|논)\\)\\s+" + NUM));
    if (field) candidates.push(parseNumber(field[1]));
    var m2 = text.match(new RegExp("(?:면적|필지\\s*면적)[ \\t]*[:：=\\t ][ \\t]*" + NUM + "[ \\t]*(?:㎡|m²|m2)"));
    if (m2) candidates.push(parseNumber(m2[1]));
    var py = text.match(new RegExp("(?:면적|필지\\s*면적)[ \\t]*[:：=\\t ][ \\t]*" + NUM + "[ \\t]*평"));
    if (py) {
      var pv = parseNumber(py[1]);
      candidates.push(pv === null ? null : pv * M2_PER_PYEONG);
    }
    candidates.push(bareArea(text));
    var area = candidates.find(function (x) { return x !== null && x !== undefined; });
    if (area === undefined) area = null;
    return { crop: crop, m2: validAreaM2(area) ? area : null };
  }

  /* ---------- 파일 확인 · 글자 풀기 ---------- */
  var TEXT_MAX = 1024 * 1024;
  var FILE_MAX = 10 * 1024 * 1024;
  var IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "heic", "heif", "gif"];
  var IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/gif"];
  function checkUpload(file) {
    var name = String((file && file.name) || "");
    var type = String((file && file.type) || "").toLowerCase();
    var size = Number(file && file.size);
    var dot = name.lastIndexOf(".");
    var ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
    var kind = null;
    if (ext) {
      if (ext === "txt") kind = "text";
      else if (ext === "pdf") kind = "pdf";
      else if (IMAGE_EXT.indexOf(ext) >= 0) kind = "image";
    } else if (type === "text/plain") kind = "text";
    else if (type === "application/pdf") kind = "pdf";
    else if (IMAGE_MIME.indexOf(type) >= 0) kind = "image";
    if (!kind) return { ok: false, message: "이 파일은 올릴 수 없습니다. PDF, 사진(jpg·png·webp·heic·gif), 텍스트(.txt) 파일만 올려 주세요." };
    if (!(size > 0)) return { ok: false, message: "빈 파일입니다. 내용이 있는 파일을 올려 주세요." };
    if (kind === "text" && size > TEXT_MAX) return { ok: false, message: "텍스트 파일이 너무 큽니다. 1MB 이하 파일을 올려 주세요." };
    if (size > FILE_MAX) return { ok: false, message: "파일이 너무 큽니다. 10MB 이하 파일을 올려 주세요." };
    return { ok: true, kind: kind };
  }
  // 바이트를 글자로 푼다. UTF-8을 먼저 엄격하게 시도하고, 안 되면 CP949(EUC-KR). UTF-16 BOM도 처리한다.
  function decodeText(bytes) {
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
    if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
    if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) b = b.subarray(3);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch {
      return new TextDecoder("euc-kr").decode(b);
    }
  }

  /* ---------- 날짜 · 번호 ---------- */
  function isRealDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) return false;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]);
  }
  function isoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  // 주문·신청 번호. 이미 있는 번호와 겹치지 않게 만든다.
  function makeNo(prefix, existing, rand) {
    rand = rand || Math.random;
    var taken = new Set(existing || []);
    for (var i = 0; i < 100; i++) {
      var n = prefix + "-" + String(1000 + Math.floor(rand() * 9000));
      if (!taken.has(n)) return n;
    }
    for (var s = 1000; s < 10000; s++) if (!taken.has(prefix + "-" + s)) return prefix + "-" + s;
    for (var t = 1; ; t++) if (!taken.has(prefix + "-" + 10000 + "-" + t)) return prefix + "-" + 10000 + "-" + t;
  }

  /* ---------- 저장값 정리 (손상된 localStorage에서 정상 항목만 살린다) ---------- */
  var isObj = function (x) {
    return x !== null && typeof x === "object" && !Array.isArray(x);
  };
  var text = function (x, max) {
    return typeof x === "string" ? x.slice(0, max || 300) : "";
  };
  function drop(rep) {
    if (rep) rep.dropped = (rep.dropped || 0) + 1;
  }
  function sanitizeReadings(o) {
    var out = {};
    READING_KEYS.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(o, k) && validReading(k, o[k])) out[k] = o[k];
    });
    return out;
  }
  function sanitizeValueSet(o, rep) {
    if (!isObj(o)) {
      drop(rep);
      return null;
    }
    var out = sanitizeReadings(o);
    READING_KEYS.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(o, k) && o[k] !== null && !validReading(k, o[k])) drop(rep);
    });
    if (o._own === true) out._own = true;
    if (o._demo === true) out._demo = true;
    if (typeof o._fileName === "string") out._fileName = o._fileName.slice(0, 120);
    if (isObj(o._read)) out._read = sanitizeReadings(o._read);
    if (isObj(o._found)) out._found = { crop: o._found.crop === true, area: o._found.area === true };
    return out;
  }
  function sanitizeValues(map, rep) {
    var out = {};
    if (!isObj(map)) {
      if (map != null) drop(rep);
      return out;
    }
    Object.keys(map).forEach(function (id) {
      if (id.length !== 1 || PARCEL_IDS.indexOf(id) < 0) return drop(rep);
      var set = sanitizeValueSet(map[id], rep);
      if (set) out[id] = set;
    });
    return out;
  }
  function sanitizeParcels(list, rep, legacyCrop) {
    var out = [];
    if (!Array.isArray(list)) {
      if (list != null) drop(rep);
      return out;
    }
    list.forEach(function (p) {
      if (
        !isObj(p) ||
        typeof p.id !== "string" ||
        p.id.length !== 1 ||
        PARCEL_IDS.indexOf(p.id) < 0 ||
        out.some(function (q) { return q.id === p.id; }) ||
        typeof p.area !== "number" ||
        !Number.isFinite(p.area) ||
        p.area < 0 ||
        Math.round(p.area * M2_PER_PYEONG) > MAX_AREA_M2 ||
        out.length >= PARCEL_IDS.length
      )
        return drop(rep);
      var crop = crops.indexOf(p.crop) >= 0 ? p.crop : crops.indexOf(legacyCrop) >= 0 ? legacyCrop : "상추";
      var item = { id: p.id, area: p.area, crop: crop };
      if (p.cropSet === true) item.cropSet = true;
      if (p.stage !== undefined) item.stage = Number.isInteger(p.stage) && p.stage >= 0 && p.stage <= 3 ? p.stage : 0;
      if (isObj(p.report)) item.report = sanitizeReadings(p.report);
      out.push(item);
    });
    return out;
  }
  // 농가(지역 + 필지). 쓸 수 없으면 null.
  function sanitizeFarm(f, rep, defaultProvince) {
    if (!isObj(f) || typeof f.place !== "string" || !f.place || f.place.length > 60) {
      if (f != null) drop(rep);
      return null;
    }
    var legacy = crops.indexOf(f.crop) >= 0 ? f.crop : null;
    var parcels = sanitizeParcels(f.parcels, rep, legacy);
    if (!parcels.length) {
      drop(rep);
      return null;
    }
    var place = f.place === "서산" ? "서산시" : f.place;
    var province = Object.prototype.hasOwnProperty.call(DISTRICTS, f.province) ? f.province : null;
    if (!province) {
      drop(rep);
      province =
        Object.keys(DISTRICTS).find(function (p) { return DISTRICTS[p].indexOf(place) >= 0; }) || defaultProvince || "경기도";
    }
    return { province: province, place: place, crop: f.crop === CASE_MODE ? CASE_MODE : MIXED, parcels: parcels };
  }
  function sanitizePrices(o, rep) {
    var out = {};
    if (!isObj(o)) {
      if (o != null) drop(rep);
      o = {};
    }
    priceFields.forEach(function (f) {
      var ok = validPrice(f, o[f.key]);
      if (!ok && o[f.key] !== undefined) drop(rep);
      out[f.key] = ok ? o[f.key] : f.value;
    });
    return out;
  }
  function validNo(no) {
    return typeof no === "string" && /^[A-Za-z0-9._-]{1,40}$/.test(no);
  }
  function sanitizeRequests(list, rep) {
    var out = [];
    if (!Array.isArray(list)) {
      if (list != null) drop(rep);
      return out;
    }
    list.forEach(function (r) {
      if (!isObj(r) || !validNo(r.no) || out.some(function (q) { return q.no === r.no; })) return drop(rep);
      var parcels = sanitizeParcels(r.parcels, rep);
      if (!parcels.length) return drop(rep);
      var stage = Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= 3 ? r.stage : 0;
      if (stage !== r.stage) drop(rep);
      var item = {
        no: r.no,
        province: text(r.province, 60),
        place: text(r.place, 60),
        name: text(r.name, FIELD_MAX.name),
        phone: text(r.phone, FIELD_MAX.phone),
        stage: stage,
        createdAt: text(r.createdAt, 40),
        parcels: parcels,
      };
      if (r.cancelled === true) item.cancelled = true;
      if (crops.indexOf(r.crop) >= 0 || r.crop === CASE_MODE || r.crop === MIXED) item.crop = r.crop;
      out.push(item);
    });
    return out;
  }
  function sanitizeOrder(o, rep) {
    if (!isObj(o) || !validNo(o.no) || !Array.isArray(o.items)) {
      drop(rep);
      return null;
    }
    var items = [];
    o.items.forEach(function (r) {
      if (!isObj(r) || !Number.isFinite(r.bags) || r.bags < 0 || !Number.isFinite(r.price) || r.price < 0) return drop(rep);
      var entry = {
        id: text(r.id, 4),
        name: text(r.name, 40),
        crop: text(r.crop, 20),
        bags: Math.round(r.bags),
        price: r.price,
        packKg: Number.isFinite(r.packKg) && r.packKg > 0 ? r.packKg : 10,
      };
      if (r.demo === true) entry.demo = true;
      items.push(entry);
    });
    var out = {
      no: o.no,
      total: Number.isFinite(o.total) && o.total >= 0 ? o.total : sum(items.map(function (r) { return r.price; })),
      method: text(o.method, 40),
      date: text(o.date, 20),
      name: text(o.name, FIELD_MAX.name),
      phone: text(o.phone, FIELD_MAX.phone),
      address: text(o.address, FIELD_MAX.address),
      memo: text(o.memo, FIELD_MAX.memo),
      items: items,
      paidAt: text(o.paidAt, 40),
    };
    if (o.demo === true) out.demo = true;
    if (o.cancelled === true) out.cancelled = true;
    return out;
  }
  function sanitizeOrderStore(o, rep) {
    var out = { draft: {}, last: null, history: [] };
    if (!isObj(o)) {
      if (o != null) drop(rep);
      return out;
    }
    if (isObj(o.draft)) ["name", "phone", "address", "date", "memo", "method"].forEach(function (k) {
      if (typeof o.draft[k] === "string") out.draft[k] = o.draft[k].slice(0, 300);
    });
    if (o.last != null) out.last = sanitizeOrder(o.last, rep);
    if (Array.isArray(o.history)) {
      o.history.forEach(function (h) {
        var order = sanitizeOrder(h, rep);
        if (order && !out.history.some(function (x) { return x.no === order.no; })) out.history.push(order);
      });
    } else if (o.history != null) drop(rep);
    return out;
  }

  var api = {
    CASE_MODE: CASE_MODE, MIXED: MIXED, M2_PER_PYEONG: M2_PER_PYEONG, PARCEL_IDS: PARCEL_IDS, MAX_AREA_M2: MAX_AREA_M2,
    DISTRICTS: DISTRICTS, crops: crops, CASES: CASES, LETTUCE: LETTUCE, cropRanges: cropRanges, COMPONENTS: COMPONENTS,
    STANDARD: STANDARD, SOURCES: SOURCES, MIN_RATE: MIN_RATE, RICE_SIO2_ASSUMED: RICE_SIO2_ASSUMED, LIMITS: LIMITS,
    READING_KEYS: READING_KEYS, KEY_NAMES: KEY_NAMES, priceFields: priceFields, GRADES: GRADES, blendFraction: blendFraction,
    FIELD_MAX: FIELD_MAX, TEXT_MAX: TEXT_MAX, FILE_MAX: FILE_MAX,
    present: present, sqm: sqm, status: status, word: word, fmt: fmt, formatKg: formatKg, rangeText: rangeText, sum: sum,
    measurements: measurements, rangeRule: rangeRule, soilRecommendation: soilRecommendation, seasonalPlan: seasonalPlan,
    packCount: packCount, validPrice: validPrice, pricesValid: pricesValid, costPerKg: costPerKg, itemPrice: itemPrice,
    computeQuote: computeQuote, allocateInts: allocateInts, defaultPrices: defaultPrices, missingRequired: missingRequired, exampleFor: exampleFor, parseNumber: parseNumber, parseTextReport: parseTextReport, readCropArea: readCropArea,
    validReading: validReading, limitText: limitText, validAreaM2: validAreaM2, checkUpload: checkUpload, decodeText: decodeText,
    isRealDate: isRealDate, isoDate: isoDate, makeNo: makeNo, validNo: validNo,
    sanitizeValues: sanitizeValues, sanitizeValueSet: sanitizeValueSet, sanitizeParcels: sanitizeParcels,
    sanitizeFarm: sanitizeFarm, sanitizePrices: sanitizePrices, sanitizeRequests: sanitizeRequests,
    sanitizeOrder: sanitizeOrder, sanitizeOrderStore: sanitizeOrderStore,
  };
  return api;
});
