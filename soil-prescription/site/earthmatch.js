(function () {
  /* ---------- 마늘 검정 수치의 비교 범위 ---------- */
  var NUTRIENTS = [
    {
      key: "ph",
      name: "pH",
      short: "pH",
      unit: "1:5",
      min: 6.0,
      max: 6.5,
      lo: 5.0,
      hi: 8.0,
      d: 1,
      words: { over: "높음", low: "낮음" },
    },
    {
      key: "ec",
      name: "EC",
      short: "EC",
      unit: "dS/m",
      min: 0,
      max: 2.0,
      lo: 0,
      hi: 4.0,
      d: 1,
      words: { over: "높음", low: "낮음" },
      rangeText: "2.0 이하",
    },
    {
      key: "n",
      name: "질소 (NO₃-N)",
      short: "질소",
      unit: "mg/kg",
      min: 30,
      max: 60,
      lo: 0,
      hi: 120,
      d: 0,
    },
    {
      key: "p",
      name: "유효인산",
      short: "인산",
      unit: "mg/kg",
      min: 300,
      max: 550,
      lo: 0,
      hi: 1000,
      d: 0,
    },
    {
      key: "k",
      name: "칼리 (K)",
      short: "칼리",
      unit: "cmol⁺/kg",
      min: 0.7,
      max: 0.8,
      lo: 0,
      hi: 1.6,
      d: 2,
    },
    {
      key: "mg",
      name: "마그네슘 (Mg)",
      short: "마그네슘",
      unit: "cmol⁺/kg",
      min: 1.5,
      max: 2.0,
      lo: 0,
      hi: 4.0,
      d: 1,
    },
  ];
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
  // 적정 범위 자료가 있는 세 작물만 고를 수 있다. 작물마다 판정 기준이 다르다(measurements).
  var crops = ["고구마", "상추", "벼"];
  // The attachment contains two summaries and one full open-field lettuce report.
  const CASE_MODE = "수원 농가 사례";
  const MIXED = "필지별";
  const M2_PER_PYEONG = 400 / 121;
  const CASES = {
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
  const LETTUCE = [
    {
      key: "ph",
      name: "pH",
      unit: "",
      min: 6.5,
      max: 7,
      lo: 4,
      hi: 9,
      d: 1,
      words: { low: "낮음", over: "높음" },
    },
    {
      key: "ec",
      name: "EC",
      unit: "dS/m",
      min: 0,
      max: 2,
      lo: 0,
      hi: 4,
      d: 2,
      rangeText: "2.0 이하",
    },
    { key: "om", name: "유기물", unit: "g/kg", min: 20, max: 30, lo: 0, hi: 65, d: 0 },
    { key: "p", name: "유효인산", unit: "mg/kg", min: 250, max: 400, lo: 0, hi: 1400, d: 0 },
    { key: "k", name: "칼륨", unit: "cmolc/kg", min: 0.4, max: 0.6, lo: 0, hi: 3.5, d: 2 },
    { key: "ca", name: "칼슘", unit: "cmolc/kg", min: 6, max: 7, lo: 0, hi: 10, d: 1 },
    { key: "mg", name: "마그네슘", unit: "cmolc/kg", min: 2, max: 2.5, lo: 0, hi: 4, d: 1 },
  ];
  const cropRanges = {
    벼: { ph: [5.5, 6.5], p: [80, 120], k: [0.2, 0.3], ca: [5, 6], mg: [1.5, 2] },
    고구마: { ph: [6, 6.5], p: [250, 350], k: [0.55, 0.65], ca: [5, 6], mg: [1.5, 2] },
  };
  function measurements(crop) {
    if (crop === "상추") return LETTUCE;
    if (!Object.hasOwn(cropRanges, crop)) return [];
    return LETTUCE.map((item) => {
      const bounds = cropRanges[crop][item.key];
      return bounds ? { ...item, min: bounds[0], max: bounds[1] } : item;
    });
  }
  const COMPONENTS = [
    { key: "rn", name: "질소 N", html: "질소 N" },
    { key: "rp", name: "인산 P₂O₅", html: "인산 P<sub>2</sub>O<sub>5</sub>" },
    { key: "rk", name: "칼리 K₂O", html: "칼리 K<sub>2</sub>O" },
  ];
  const blendFraction = 0.4; // Quote assumption: made-to-order ratio, 40% total N + P₂O₅ + K₂O.
  const present = (x) => Number.isFinite(x) && x >= 0;
  const sqm = (pc) => Math.round(pc.area * M2_PER_PYEONG);
  // 작물은 필지마다 따로 정한다. FARM.crop은 '데모(CASE_MODE)'인지 '내 농가(MIXED)'인지만 나타낸다.
  function caseCrop(id, target = FARM.crop) {
    if (target === CASE_MODE) return CASES[id]?.crop || "상추";
    if (target === MIXED) return PARCELS.find((p) => p.id === id)?.crop || "상추";
    return target;
  }
  function cropsLabel() {
    return [...new Set(PARCELS.map((p) => caseCrop(p.id)))].join("·");
  }

  /* ---------- 근거 자료 (화면의 '산정 근거'에 그대로 나온다) ---------- */
  // 표준시비량, 작기당 성분량 kg/10a (N, P₂O₅, K₂O).
  const STANDARD = {
    상추: { rates: [20, 5.9, 12.8], source: "노지 상추 표준시비량(농사로)" },
    벼: { rates: [9, 4.5, 5.7], source: "벼 보통답 표준시비량(농촌진흥청)" },
    고구마: { rates: [5.5, 6.3, 15.6], source: "고구마 표준시비량(국립식량과학원 시험 기준)" },
  };
  const MIN_RATE = 3; // 인산·칼리 계산값이 0 이하이거나 매우 낮으면 최소 3kg/10a(강원도농업기술원 검정시비량 표 13).
  const RICE_SIO2_ASSUMED = 157; // 유효규산 미측정 시 적정 하한(157mg/kg)을 넣는다. 흙토람은 최대 180까지만 반영.
  const SOURCES = [
    {
      key: "lettuce",
      text: "노지상추 검정식: 질소 유기물 20 이하 24·21~30 20·31 이상 16kg/10a, 인산 74.893−26.377·log(유효인산), 칼리 27.476−77.646·K/√(Ca+Mg) — 강원도농업기술원 시험연구보고서 표 13",
      href: "https://www.ares.gangwon.kr/egf/bp/common/front/19650/download#page=21",
    },
    {
      key: "rice",
      text: "벼 검정식: 질소 11.17−0.133·유기물+0.025·유효규산, 인산 (100−유효인산)×0.1 — 농촌진흥청 작물별 시비처방기준(장병춘, 2010), 한국농촌경제연구원 R665(2012) p.2 인용",
      href: "https://repository.krei.re.kr/bitstream/2018.oak/21185/1/",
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
  // 적정 범위 비교 규칙: 초과 → 최소량, 적정 → 표준, 부족 → 부족 비율만큼 증량(최대 1.5배).
  // why 문구는 '흙에 든 양'을 주어로 쓴다. 처방량이 모자란다는 뜻으로 읽히지 않게.
  function rangeRule(std, x, n) {
    const soil = "흙 속 " + n.name + " " + fmt(x, n.d) + " (적정 " + rangeText(n) + ")";
    if (x > n.max)
      return { rate: Math.min(std, MIN_RATE), why: soil + " 많음 → 최소량만" };
    if (x >= n.min) return { rate: std, why: soil + " 알맞음 → 표준량" };
    const up = Math.min(1.5, 1 + (n.min - x) / n.min);
    return { rate: std * up, why: soil + " 모자람 → 표준의 " + fmt(up, 2) + "배로 늘림" };
  }
  // 토양 검정값으로 작기당 추천 성분량(kg/10a)을 계산한다.
  function soilRecommendation(crop, v) {
    const std = STANDARD[crop]?.rates;
    const metrics = measurements(crop);
    if (!std || !metrics.length) return null;
    const m = Object.fromEntries(metrics.map((n) => [n.key, n]));
    const floor = (x) => Math.max(MIN_RATE, x);
    if (crop === "상추") {
      if (!LETTUCE.every((n) => present(v[n.key])) || v.p <= 0 || v.ca + v.mg <= 0) return null;
      const p = 74.893 - 26.377 * Math.log10(v.p);
      const k = 27.476 - (77.646 * v.k) / Math.sqrt(v.ca + v.mg);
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
      if (!["om", "p", "k"].every((key) => present(v[key]))) return null;
      const si = present(v.si) ? Math.min(180, v.si) : RICE_SIO2_ASSUMED;
      const n = 11.17 - 0.133 * v.om + 0.025 * si;
      const p = (100 - v.p) * 0.1;
      const k = rangeRule(std[2], v.k, m.k);
      return {
        rates: [Math.max(0, n), floor(p), k.rate],
        why: [
          "흙 속 유기물 " +
            fmt(v.om, 0) +
            " → 검정식" +
            (present(v.si) ? "" : " (유효규산 미측정, " + RICE_SIO2_ASSUMED + "으로 계산)"),
          "흙 속 유효인산 " + fmt(v.p, 0) + " → 검정식 " + fmt(p, 1) + (p < MIN_RATE ? ", 최소량만" : ""),
          k.why,
        ],
        method: "벼 검정식 + 적정 범위 비교",
        sources: ["rice", "range"],
      };
    }
    if (crop === "고구마") {
      if (!["p", "k"].every((key) => present(v[key]))) return null;
      const p = rangeRule(std[1], v.p, m.p);
      const k = rangeRule(std[2], v.k, m.k);
      return {
        rates: [std[0], p.rate, k.rate],
        why: ["질소는 검정 항목이 아니어서 표준량", p.why, k.why],
        method: "적정 범위 비교",
        sources: ["range"],
      };
    }
    return null;
  }
  function seasonalPlan(pc, values, crop) {
    let rates;
    let method;
    let why = null;
    let sources = [];
    if (COMPONENTS.every((n) => present(values[n.key]))) {
      rates = COMPONENTS.map((n) => values[n.key]);
      method = "검정서의 작기당 추천 성분량";
    } else {
      const rec = soilRecommendation(crop, values);
      if (!rec) return null;
      ({ rates, method, why, sources } = rec);
    }
    const nutrients = (rates.reduce((a, b) => a + b, 0) * sqm(pc)) / 1000;
    return Number.isFinite(nutrients / blendFraction)
      ? { rates, nutrients, kg: nutrients / blendFraction, method, why, sources, crop }
      : null;
  }
  function caseValues(id, crop) {
    return crop === CASE_MODE && CASES[id]?.values ? { ...CASES[id].values } : {};
  }
  function sampleRows() {
    return EXAMPLE_FARM.parcels.map((pc) => ({
      ...pc,
      kg: seasonalPlan(pc, caseValues(pc.id, CASE_MODE), caseCrop(pc.id, CASE_MODE))?.kg,
    }));
  }
  function recordCaption(id) {
    const c = CASES[id];
    return (
      c.place +
      " · " +
      c.kind +
      " · " +
      c.m2.toLocaleString("ko-KR") +
      "㎡ · " +
      c.date.replaceAll("-", ".")
    );
  }
  function rangeRow(n, x) {
    const hi = Math.max(n.hi, x);
    const pct = (y) => Math.max(0, Math.min(100, ((y - n.lo) / (hi - n.lo)) * 100));
    const s = status(n, x);
    return (
      '<div class="track-row"><div class="track-top"><h3>' +
      n.name +
      "</h3><strong>" +
      fmt(x, n.d) +
      ' <span class="unit">' +
      n.unit +
      '</span> <span class="judge ' +
      s +
      '">' +
      word(n, s) +
      '</span></strong></div><p class="track-range">적정 ' +
      rangeText(n) +
      " " +
      n.unit +
      '</p><div class="measure"><div class="track" aria-hidden="true"><div class="rail"></div><div class="optband" style="left:' +
      pct(n.min) +
      "%;width:" +
      (pct(n.max) - pct(n.min)) +
      '%"></div><i class="reading-dot ' +
      s +
      '" style="left:' +
      pct(x) +
      '%"></i></div></div></div>'
    );
  }
  // 화면에 보이는 필지 이름: 목록 안 순서대로 '필지 1, 필지 2 …' (안쪽 키 A·B·C는 그대로 둔다).
  function pname(id, list = PARCELS) {
    const i = list.findIndex((p) => p.id === id);
    return "필지 " + (i >= 0 ? i + 1 : PARCEL_IDS.indexOf(id) + 1);
  }
  function fieldLabel(pc) {
    return pname(pc.id) + " · " + caseCrop(pc.id);
  }
  const pyeongText = (pc) => fmt(pc.area, 0) + "평";
  // 어르신이 읽기 쉬운 이름과 말
  const EASY_NAME = {
    ph: "산도(pH)",
    ec: "염류(EC)",
    om: "유기물",
    p: "인산",
    k: "칼륨",
    ca: "칼슘",
    mg: "마그네슘",
  };
  function easyWord(n, s) {
    if (n.key === "ph") return s === "over" ? "높아요" : s === "low" ? "낮아요" : "알맞아요";
    return s === "over" ? "많아요" : s === "low" ? "부족해요" : "알맞아요";
  }
  // 막대 하나를 '부족 | 알맞음 | 많음' 세 칸으로 나누고 내 밭 값 위치에 핀을 꽂는다.
  function gaugePos(n, x) {
    if (x < n.min) return Math.max(3, (x / (n.min || 1)) * 33.3);
    if (x <= n.max) return 33.3 + ((x - n.min) / (n.max - n.min || 1)) * 33.3;
    return Math.min(97, 66.7 + Math.min(1, (x - n.max) / (n.max * 2 || 1)) * 33.3);
  }
  function fieldResults() {
    return PARCELS.map((pc) => {
      const vals = state.values[pc.id] || {};
      const crop = caseCrop(pc.id);
      const known = measurements(crop).filter((n) => present(vals[n.key]));
      const head =
        '<h2 class="big-title">' +
        pname(pc.id) +
        " · " +
        crop +
        " <small>" +
        pyeongText(pc) +
        "</small></h2>";
      if (!known.length)
        return (
          '<section class="senior-card">' +
          head +
          '<p class="big-line">검정 수치가 없습니다. 처방서를 다시 올려 주세요.</p></section>'
        );
      const group = (s) => known.filter((n) => status(n, vals[n.key]) === s).map((n) => EASY_NAME[n.key]);
      const line = (cls, label, names) =>
        names.length
          ? '<p class="say ' + cls + '"><b>' + label + "</b> " + names.join(", ") + "</p>"
          : "";
      const gauges = known
        .map((n) => {
          const x = vals[n.key];
          const s = status(n, x);
          return (
            '<div class="gauge ' +
            s +
            '"><div class="g-name">' +
            EASY_NAME[n.key] +
            '<small>내 밭 ' +
            fmt(x, n.d) +
            " · 알맞은 범위 " +
            rangeText(n) +
            '</small></div><div class="g-bar" aria-hidden="true"><span class="z low">부족</span><span class="z ok">알맞음</span><span class="z over">많음</span><i class="g-pin" style="left:' +
            gaugePos(n, x) +
            '%"></i></div><div class="g-word">' +
            easyWord(n, s) +
            "</div></div>"
          );
        })
        .join("");
      return (
        '<section class="senior-card">' +
        head +
        '<div class="says">' +
        line("over", "많은 것", group("over")) +
        line("low", "부족한 것", group("low")) +
        line("ok", "알맞은 것", group("ok")) +
        '</div><div class="gauges">' +
        gauges +
        "</div></section>"
      );
    }).join("");
  }
  // 처방: 성분마다 '줄이세요 / 그대로 / 늘리세요'와 보낼 포대 수만 크게.
  function planCards() {
    return PARCELS.map((pc) => {
      const crop = caseCrop(pc.id);
      const plan = seasonalPlan(pc, state.values[pc.id], crop);
      const std = STANDARD[crop]?.rates;
      const head =
        '<h2 class="big-title">' +
        pname(pc.id) +
        " · " +
        crop +
        " <small>" +
        pyeongText(pc) +
        "</small></h2>";
      if (!plan || !std)
        return (
          '<article class="senior-card">' +
          head +
          '<p class="big-line">처방서를 올리면 처방이 나옵니다.</p></article>'
        );
      const names = ["질소", "인산", "칼리"];
      const rows = names
        .map((name, i) => {
          const r = plan.rates[i] / std[i];
          const dir = r < 0.95 ? "down" : r > 1.05 ? "up" : "same";
          const say = dir === "down" ? "줄이세요" : dir === "up" ? "늘리세요" : "그대로 주세요";
          const arrow = dir === "down" ? "▼" : dir === "up" ? "▲" : "●";
          return (
            '<div class="do ' +
            dir +
            '"><span class="do-name">' +
            name +
            '</span><span class="do-say"><b>' +
            arrow +
            "</b> " +
            say +
            "</span><small>보통 주는 양의 " +
            fmt(r * 100, 0) +
            "%</small></div>"
          );
        })
        .join("");
      return (
        '<article class="senior-card">' +
        head +
        '<div class="dos">' +
        rows +
        '</div><p class="bags-line">이 필지에 보낼 맞춤 비료 <b>10kg ' +
        packCount(plan.kg, prices.newKg) +
        "포대</b></p></article>"
      );
    }).join("");
  }
  function caseInput(pc, n, unit) {
    const value = state.values[pc.id][n.key];
    return (
      "<label>" +
      n.name +
      (unit ? " (" + unit + ")" : "") +
      '<input type="number" inputmode="decimal" step="any" min="0" data-p="' +
      pc.id +
      '" data-k="' +
      n.key +
      '" aria-label="' +
      pname(pc.id) +
      " " +
      n.name +
      '" value="' +
      (present(value) ? value : "") +
      '"></label>'
    );
  }
  function seasonalInputs() {
    return PARCELS.filter((pc) => state.slots[pc.id] === "done")
      .map((pc) => {
        const metrics = measurements(caseCrop(pc.id));
        const fieldData = state.values[pc.id];
        return (
          '<section class="field-entry"><h3>' +
          fieldLabel(pc) +
          "</h3>" +
          (FARM.crop === CASE_MODE && CASES[pc.id] && !fieldData._own
            ? '<p class="fine">' + recordCaption(pc.id) + "</p>"
            : "") +
          (metrics.length || fieldData._own
            ? '<div class="reading-inputs">' +
              LETTUCE.map((n) => caseInput(pc, n, n.unit)).join("") +
              "</div>"
            : "") +
          '<details><summary>검정서의 추천 성분량 입력 (kg/1,000㎡)</summary><p class="fine">세 성분을 모두 입력하면 검정서의 추천량을 우선 적용합니다.</p><div class="reading-inputs">' +
          COMPONENTS.map((n) => caseInput(pc, n, "kg/1,000㎡")).join("") +
          "</div></details></section>"
        );
      })
      .join("");
  }
  // 최적 상태 대비 시나리오. 최적 = 100, 보수적·중간·낙관적은 토양 개선 효과의 크기.
  // 선행연구를 참고한 가정값이며 해당 농지의 실측 예측이 아니다.
  const ANALYSIS = {
    A: {
      basis:
        "A 농가 · 노지 상추 · 21,848㎡ · 2024.11.11 검정 · 적정 범위 이탈 6개(pH·유기물·인산·칼륨·칼슘·마그네슘)",
      issue: "심한 양분 불균형",
      value: "비료비 절감 · 상품성 개선",
      quality: "상품률 · 팔 수 있는 상추의 비율",
      now: [
        { label: "수확량", mid: 95, low: 85, high: 100 },
        { label: "품질", mid: 95, low: 90, high: 100 },
      ],
      gain: [
        { label: "수확량", mid: 5.3, low: 0, high: 17.6 },
        { label: "품질", mid: 5.3, low: 0, high: 11.1 },
      ],
      why: "칼륨이 적정 상한의 4.8배이고 마그네슘도 많은데 칼슘은 부족합니다. 칼슘 흡수가 막히면 잎끝마름(팁번)으로 상품성이 떨어질 수 있습니다.",
    },
    B: {
      basis:
        "B 농가 · 벼(일반답) · 2,221㎡ · 2025.05.08 검정 · 적정 범위 이탈 4개(유기물·인산·칼륨·칼슘) · 유효규산 미측정",
      issue: "양분 과잉",
      value: "비료비 절감 · 밥맛 관리",
      quality: "식미치 · 밥맛 점수",
      now: [
        { label: "수확량", mid: 97, low: 92, high: 100 },
        { label: "품질", mid: 97, low: 95, high: 100 },
      ],
      gain: [
        { label: "수확량", mid: 3.1, low: 0, high: 8.7 },
        { label: "품질", mid: 3.1, low: 0, high: 5.3 },
      ],
      why: "유기물이 많아 질소가 겹쳐 들어가면 벼가 쓰러지기 쉽고, 쌀 단백질이 늘어 밥맛이 떨어질 수 있습니다.",
    },
    C: {
      basis:
        "C 농가 · 고구마 · 3,306㎡ · 2024.08.12 검정 · 적정 범위 이탈 5개(pH·유기물·인산·칼륨·칼슘)",
      issue: "양분 부족",
      value: "수확량 · 상품성 향상",
      quality: "외관 상품성 · 팔기 좋은 크기의 비율",
      now: [
        { label: "수확량", mid: 85, low: 75, high: 95 },
        { label: "품질", mid: 85, low: 75, high: 95 },
      ],
      gain: [
        { label: "수확량", mid: 17.6, low: 5.3, high: 33.3 },
        { label: "품질", mid: 17.6, low: 5.3, high: 33.3 },
      ],
      why: "칼륨이 적정 하한의 44%라 고구마가 덜 굵어질 수 있고, pH 7.3에서는 질긴 섬유질이 늘 수 있습니다.",
    },
  };
  let analysisCase = "A";
  function landingAnalysis() {
    const a = ANALYSIS[analysisCase];
    const pct = (x) => Number(x.toFixed(2)).toLocaleString("ko-KR", { maximumFractionDigits: 2 }) + "%";
    // 시나리오에서 수확량과 품질의 중간값이 같아 하나(수확량)로 보여 주고, 품질은 한 줄로 적는다.
    const r = a.now[0];
    const g = a.gain[0];
    const yieldBlock =
      '<div class="yield-block"><div class="optimal-row"><div class="optimal-head"><span>지금 수확량</span><strong>' +
      pct(r.mid) +
      '</strong></div><div class="optimal-rail" aria-hidden="true"><i class="optimal-mid" style="width:' +
      r.mid +
      '%"></i><b class="optimal-full"></b></div><p>최적 100 기준 · 보수적~낙관적 ' +
      pct(r.high) +
      "~" +
      pct(r.low) +
      '</p></div><div class="yield-gain"><span>토양을 맞추면</span><strong>+' +
      pct(g.mid) +
      "</strong><small>보수적~낙관적 " +
      pct(g.low) +
      "~" +
      pct(g.high) +
      '</small></div></div><p class="fine">품질(' +
      a.quality +
      ")도 수확량과 같은 폭으로 달라진다고 가정했습니다.</p>";
    // 비료 사용량은 처방 화면과 같은 계산(soilRecommendation · quote)으로 구한다.
    const c = CASES[analysisCase];
    const plan = seasonalPlan({ area: c.m2 / M2_PER_PYEONG }, c.values, c.crop);
    const stdRates = STANDARD[c.crop].rates;
    const from = stdRates.reduce((s, x) => s + x, 0);
    const to = plan ? plan.rates.reduce((s, x) => s + x, 0) : from;
    const change = ((to - from) / from) * 100;
    const unit = costPerKg();
    const won = (stdRates.reduce((s, x, i) => s + (x - plan.rates[i]) * unit[i], 0) * c.m2) / 1000;
    const max = Math.max(from, to);
    const fert =
      '<div class="cost-line"><div><span>표준시비량</span><strong>' +
      fmt(from, 1) +
      'kg</strong></div><div class="cost-rail" aria-hidden="true"><i style="--portion:' +
      from / max +
      '"></i></div></div><div class="cost-line"><div><span>검정 처방</span><strong>' +
      fmt(to, 1) +
      'kg</strong></div><div class="cost-rail" aria-hidden="true"><i class="tone-1" style="--portion:' +
      to / max +
      '"></i></div></div><p class="analysis-big">' +
      (change <= 0 ? "-" : "+") +
      fmt(Math.abs(change), 1) +
      "% <small>질소·인산·칼리 성분량 · kg/1,000㎡</small></p><p>" +
      fmt(c.m2, 0) +
      "㎡ 전체 " +
      formatKg((from * c.m2) / 1000) +
      "kg → " +
      formatKg((to * c.m2) / 1000) +
      "kg · 비료값 " +
      (won >= 0 ? "약 " + money(won) + " 절감" : "약 " + money(-won) + " 더 듦") +
      (won < 0 ? " (부족한 성분을 채우는 데 드는 값)" : "") +
      "</p>";
    return (
      '<p class="analysis-basis">산정 기준 · ' +
      a.basis +
      '</p><div class="analysis-tags"><span>주요 문제 <b>' +
      a.issue +
      "</b></span><span>핵심 가치 <b>" +
      a.value +
      "</b></span></div><h3>최적 상태 대비 수확량</h3>" +
      yieldBlock +
      "<h3>비료 사용량</h3>" +
      fert +
      '<p class="analysis-why">' +
      a.why +
      '</p><p class="fine">큰 숫자는 중간 시나리오, 작은 숫자는 보수적~낙관적 범위입니다. 선행연구를 참고한 가정이며 이 밭에서 잰 예측값이 아닙니다.</p>'
    );
  }
  const caseNotes = {
    A: "유효인산은 1,217mg/kg입니다. 밭 적정 범위의 상한은 400mg/kg입니다.",
    B: "유기물·인산·칼륨·칼슘이 논의 적정 범위를 웃돕니다. 유효규산은 자료에 측정값이 없습니다.",
    C: "고구마밭의 유기물은 적정 하한의 절반이고, 칼륨은 절반에도 못 미칩니다. 인산도 부족합니다.",
  };
  let landingCase = "A";
  function landingReport() {
    const c = CASES[landingCase];
    document.getElementById("vision-report-caption").textContent =
      landingCase + " 농가 · " + recordCaption(landingCase);
    document.getElementById("vision-case-note").textContent = caseNotes[landingCase];
    return measurements(c.crop)
      .map((n) => {
        const val = c.values[n.key];
        return (
          "<tr><td>" +
          n.name +
          ' <span class="unit">' +
          n.unit +
          "</span></td><td>" +
          fmt(val, n.d) +
          '</td><td><span class="judge ' +
          status(n, val) +
          '">' +
          word(n, status(n, val)) +
          "</span></td><td>" +
          rangeText(n) +
          "</td></tr>"
        );
      })
      .join("");
  }

  var EXAMPLE_FARM = {
    province: "경기도",
    place: "수원시 장안구",
    crop: CASE_MODE,
    parcels: Object.entries(CASES).map(([id, c]) => ({
      id,
      area: c.m2 / M2_PER_PYEONG,
      crop: c.crop,
    })),
  };
  var PARCEL_IDS = "ABCDEF"; // 필지는 최대 6개
  var FARM = {
    province: EXAMPLE_FARM.province,
    place: EXAMPLE_FARM.place,
    crop: MIXED,
  };
  var PARCELS = []; // 화면 전체가 이 배열을 그대로 참조하므로 내용만 바꾼다
  var FARMER_RATE = 13; // 예시 농가의 웃거름 사용량(kg/100평)
  var STANDARD_RATE = 11; // 표준 웃거름: 100평당 11kg
  var STORE_KEY = "pilji-values-v1";
  // 진행 단계: ① 대리검정 신청(신청·진행) ② 처방서 올리기 ③ 분석 결과 ④ 필지별 처방 ⑤ 주문(주문서·결제 완료)
  var STEPS = ["agency", "upload", "result", "prescription", "order"];
  var STEP_OF = { agency: 0, applied: 0, progress: 0, upload: 1, result: 2, prescription: 3, order: 4, paid: 4 };
  var ROUTES = Object.keys(STEP_OF).concat(["orders"]);
  var BY = {};
  NUTRIENTS.forEach(function (n) {
    BY[n.key] = n;
  });
  var FARM_KEY = "pilji-farm-v1";

  function validValues(o) {
    if (FARM.crop !== "마늘") return o && typeof o === "object" && !Array.isArray(o);
    return (
      o &&
      NUTRIENTS.every(function (n) {
        return typeof o[n.key] === "number" && isFinite(o[n.key]);
      })
    );
  }
  function loadJSON(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch (e) {
      return null;
    }
  }
  function saveJSON(key, o) {
    try {
      localStorage.setItem(key, JSON.stringify(o));
    } catch (e) {}
  }
  function clearKey(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }
  function valuesKey() {
    return FARM.crop === "마늘" ? STORE_KEY : "earthmatch-report-v3-" + FARM.crop;
  }
  function saveValues() {
    saveJSON(valuesKey(), state.values);
  }
  function saveFarm() {
    if (FARM.crop !== CASE_MODE)
      saveJSON("earthmatch-my-parcels", {
        crop: FARM.crop,
        parcels: PARCELS,
        province: FARM.province,
        place: FARM.place,
      });
    saveJSON(FARM_KEY, {
      province: FARM.province,
      place: FARM.place,
      crop: FARM.crop,
      parcels: PARCELS,
    });
  }

  function setParcels(list) {
    PARCELS.length = 0;
    list.forEach(function (p) {
      PARCELS.push({ id: p.id, area: p.area, crop: crops.includes(p.crop) ? p.crop : "상추" });
    });
  }

  (function initFarm() {
    var f = loadJSON(FARM_KEY);
    var ok =
      f &&
      typeof f.place === "string" &&
      (f.crop === CASE_MODE || f.crop === MIXED || crops.includes(f.crop)) &&
      Array.isArray(f.parcels) &&
      f.parcels.length >= 1 &&
      f.parcels.length <= PARCEL_IDS.length &&
      f.parcels.every(function (p) {
        return (
          PARCEL_IDS.indexOf(p.id) >= 0 &&
          p.id.length === 1 &&
          typeof p.area === "number" &&
          p.area >= 0
        );
      });
    if (ok) {
      const known = Object.keys(DISTRICTS).find((prov) => DISTRICTS[prov].includes(f.place));
      FARM.province = Object.hasOwn(DISTRICTS, f.province)
        ? f.province
        : known || EXAMPLE_FARM.province;
      FARM.place = f.place === "서산" ? "서산시" : f.place;
      // 예전 저장본(농가 전체에 작물 하나)은 그 작물을 모든 필지에 나눠 준다.
      const legacy = crops.includes(f.crop) ? f.crop : null;
      FARM.crop = f.crop === CASE_MODE ? CASE_MODE : MIXED;
      setParcels(f.parcels.map((p) => ({ ...p, crop: p.crop || legacy })));
    } else setParcels([{ id: "A", area: 0, crop: "상추" }]);
  })();

  var state = { values: {}, slots: {}, files: {} };
  (function initValues() {
    var saved = loadJSON(valuesKey()) || {};
    PARCELS.forEach(function (pc) {
      state.values[pc.id] =
        saved[pc.id] && typeof saved[pc.id] === "object"
          ? saved[pc.id]
          : FARM.crop === CASE_MODE
            ? caseValues(pc.id, CASE_MODE)
            : {};
      const hasSaved = Boolean(saved[pc.id] && Object.keys(saved[pc.id]).length);
      state.slots[pc.id] = hasSaved ? "done" : "empty";
      if (hasSaved) state.files[pc.id] = { name: state.values[pc.id]._fileName || "저장한 검정값" };
    });
  })();

  function farmName() {
    return FARM.province + " " + (FARM.place || "우리") + " " + cropsLabel() + " 농가";
  }
  /* ---------- Helpers ---------- */
  var LABEL = { over: "과잉", ok: "적정", low: "부족" };
  function status(n, x) {
    return x > n.max ? "over" : x < n.min ? "low" : "ok";
  }
  function word(n, s) {
    return (n.words && n.words[s]) || LABEL[s];
  }
  function fmt(x, d) {
    return Number(x).toLocaleString("ko-KR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }
  function formatKg(x) {
    return x.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  }
  function rangeText(n) {
    return n.rangeText || fmt(n.min, n.d) + "–" + fmt(n.max, n.d);
  }
  function pct(n, x) {
    return Math.max(0, Math.min(100, ((x - n.lo) / (n.hi - n.lo)) * 100));
  }
  function clamp(x, a, b) {
    return Math.max(a, Math.min(b, x));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function v(p, k) {
    return state.values[p][k];
  }
  function st(p, k) {
    return status(BY[k], v(p, k));
  }
  function chip(n, s) {
    return '<span class="chip ' + s + '">' + n.short + " " + word(n, s) + "</span>";
  }
  function each(sel, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(sel), fn);
  }

  /* ---------- 마늘 웃거름 예상량 계산 ---------- */
  function prescribe(parcel, values = state.values[parcel.id]) {
    const rating = (key) => status(BY[key], values[key]);
    var p = parcel.id,
      area = parcel.area,
      top = [],
      basal = [];
    var N = BY.n,
      nv = values.n,
      ns = rating("n"),
      ecOver = rating("ec") === "over";
    var factor =
      ns === "over" ? clamp(N.max / nv, 0.4, 1) : ns === "low" ? clamp(N.min / nv, 1, 1.4) : 1;
    if (ecOver) factor *= 0.85;
    var nkRate = Math.max(1, Math.round(STANDARD_RATE * factor));
    var nkNote =
      ns === "over"
        ? "질소 과잉 → 표준량보다 줄임"
        : ns === "low"
          ? "질소 부족 → 표준량보다 늘림"
          : "질소 적정 → 표준량";
    if (ecOver) nkNote += " · EC 높아 더 줄임";
    top.push({
      name: "NK 복합비료",
      rate: nkRate,
      note: nkNote + " (100평당 " + nkRate + "kg)",
    });

    if (rating("k") === "low") {
      var K = BY.k,
        kRate = clamp(Math.round((6 * (K.min - values.k)) / K.min), 1, 6);
      top.push({
        name: "황산가리",
        rate: kRate,
        note: "칼리 부족 보충 (100평당 " + kRate + "kg)",
      });
    }
    top.forEach(function (it) {
      it.kg = (it.rate * area) / 100;
    });

    var phS = rating("ph"),
      mgS = rating("mg");
    if (phS === "low") {
      var lRate = clamp(Math.round(40 * (BY.ph.min - values.ph)), 10, 40);
      basal.push({
        name: "고토석회",
        kg: (lRate * area) / 100,
        note: "pH" + (mgS === "low" ? "·마그네슘" : "") + " 보정 (100평당 " + lRate + "kg)",
      });
    } else if (mgS === "low") {
      basal.push({
        name: "황산마그네슘",
        kg: (5 * area) / 100,
        note: "마그네슘 보충 (100평당 5kg)",
      });
    }
    if (phS === "over") basal.push({ name: "석회 주지 않기", note: "pH 높음" });
    if (rating("p") === "over")
      basal.push({ name: "인산 적은 밑거름으로 바꾸기", note: "유효인산 과잉" });
    if (rating("k") === "over") basal.push({ name: "칼리 비료 줄이기", note: "칼리 과잉" });
    if (ecOver)
      basal.push({ name: "밑거름 화학비료 30% 줄이기", note: "염류가 쌓여 있음 (EC 높음)" });
    var review = needsReview(values);
    if (review.length) basal.push({ name: "보정량 전문가 확인", note: review.join(" · ") });
    if (!basal.length)
      basal.push({
        name: allInRange(values) ? "지금 밑거름 유지" : "별도 밑거름 보정 제시 없음",
        note: allInRange(values)
          ? "전 항목 적정"
          : "해당 성분의 밑거름 보정량은 검정서 추천량을 확인하세요.",
      });

    var after = top.reduce(function (s, it) {
      return s + it.kg;
    }, 0);
    return {
      p: p,
      area: area,
      top: top,
      basal: basal,
      before: (FARMER_RATE * area) / 100,
      after: after,
    };
  }

  function allInRange(values) {
    return NUTRIENTS.every(function (n) {
      return status(n, values[n.key]) === "ok";
    });
  }

  function needsReview(values) {
    var items = [];
    if (status(BY.p, values.p) === "low") items.push("인산 부족");
    if (status(BY.mg, values.mg) === "over") items.push("마그네슘 과잉");
    return items;
  }

  function findings(p) {
    var out = NUTRIENTS.filter(function (n) {
      return st(p, n.key) !== "ok";
    });
    return out.length
      ? out
          .map(function (n) {
            return chip(n, st(p, n.key));
          })
          .join("")
      : '<span class="chip ok">전 항목 적정</span>';
  }

  function explain(p) {
    const guidance = {
      n: { over: "질소 웃거름 양을 줄여 계산했습니다.", low: "질소 보충을 검토합니다." },
      ec: { over: "염류가 많아 추가 시비에 주의합니다." },
      k: {
        over: "칼리 비료를 줄이는 방안을 검토합니다.",
        low: "칼리를 단비로 보충하는 양을 계산했습니다.",
      },
      ph: { over: "석회 사용을 피합니다.", low: "다음 작기 전에 석회 보정을 검토합니다." },
      mg: { over: "보정량은 전문가 확인이 필요합니다.", low: "마그네슘 보충을 검토합니다." },
      p: {
        over: "인산 비료를 줄이는 방안을 검토합니다.",
        low: "보정량은 전문가 확인이 필요합니다.",
      },
    };
    const notes = [];
    for (const key of ["n", "ec", "k", "ph", "mg", "p"]) {
      const nutrient = BY[key];
      const rating = st(p, key);
      if (rating === "ok") continue;
      const unit = key === "ph" ? "" : " " + nutrient.unit;
      notes.push(
        "<li><p>" +
          nutrient.short +
          " " +
          word(nutrient, rating) +
          " · <strong>" +
          fmt(v(p, key), nutrient.d) +
          unit +
          "</strong></p><p>" +
          (guidance[key][rating] || "보정량은 전문가 확인이 필요합니다.") +
          "</p></li>",
      );
    }
    if (st(p, "ec") === "over" && NUTRIENTS.some((n) => n.key !== "ec" && st(p, n.key) === "low"))
      notes.push("<li><p>높은 염류 농도가 양분 흡수를 방해하는지 확인합니다.</p></li>");
    if (!notes.length)
      notes.push("<li><p><strong>6개 항목</strong>이 비교 기준에 있습니다.</p></li>");
    return '<ul class="analysis-notes">' + notes.join("") + "</ul>";
  }

  /* ---------- Renderers ---------- */
  function renderReport() {
    return NUTRIENTS.map(function (n) {
      return (
        "<tr><td>" +
        n.name +
        ' <span class="unit">' +
        n.unit +
        "</span></td>" +
        '<td class="range data">' +
        rangeText(n) +
        "</td>" +
        PARCELS.map(function (pc) {
          var x = v(pc.id, n.key),
            s = status(n, x);
          return (
            '<td><span class="cell"><span class="data">' +
            fmt(x, n.d) +
            "</span>" +
            (s === "ok" ? "" : '<span class="chip ' + s + '">' + word(n, s) + "</span>") +
            "</span></td>"
          );
        }).join("") +
        "</tr>"
      );
    }).join("");
  }

  // 필지 수만큼 줄(lane)을 16px 간격으로 쌓고, 트랙 높이도 그만큼 늘린다
  function renderTracks() {
    var height = 38 + PARCELS.length * 16;
    return NUTRIENTS.map(function (n) {
      var bandL = pct(n, n.min),
        bandR = pct(n, n.max);
      var marks = PARCELS.map(function (pc, i) {
        var x = v(pc.id, n.key),
          s = status(n, x);
        return (
          '<span class="mk ' +
          s +
          '" style="left:' +
          pct(n, x) +
          "%;top:" +
          (18 + i * 16) +
          'px" title="' +
          pname(pc.id) +
          " " +
          fmt(x, n.d) +
          " · " +
          word(n, s) +
          '">' +
          (i + 1) +
          "</span>"
        );
      }).join("");
      var summary = PARCELS.map(function (pc) {
        var x = v(pc.id, n.key);
        return pname(pc.id) + " " + fmt(x, n.d) + " " + word(n, status(n, x));
      }).join(", ");
      return (
        '<div class="track-row">' +
        '<div class="track-label"><h3>' +
        n.name +
        '</h3><p class="data">' +
        n.unit +
        " · 적정 " +
        rangeText(n) +
        "</p></div>" +
        '<div class="track" style="height:' +
        height +
        'px" role="img" aria-label="' +
        n.name +
        ": " +
        summary +
        '">' +
        '<div class="rail"></div>' +
        '<div class="optband" style="left:' +
        bandL +
        "%;width:" +
        (bandR - bandL) +
        '%"></div>' +
        marks +
        '<div class="axis"><span>' +
        fmt(n.lo, n.d) +
        "</span><span>" +
        fmt(n.hi, n.d) +
        "</span></div>" +
        "</div></div>"
      );
    }).join("");
  }

  function itemLi(it) {
    return (
      "<li><span>" +
      it.name +
      "<small>" +
      it.note +
      "</small></span>" +
      (it.kg != null ? "<b>" + formatKg(it.kg) + "kg</b>" : "") +
      "</li>"
    );
  }
  function renderRx(withBasal) {
    return PARCELS.map(function (pc) {
      var r = prescribe(pc);
      return (
        '<article class="rx">' +
        '<div class="rx-top"><h3>' +
        r.p +
        ' 필지</h3><span class="data">' +
        fmt(r.area, 0) +
        "평</span></div>" +
        '<div class="finding">' +
        findings(r.p) +
        "</div>" +
        (withBasal ? "<h4>웃거름 · 지금</h4>" : "") +
        "<ul>" +
        r.top.map(itemLi).join("") +
        "</ul>" +
        '<p class="delta">웃거름 기존 <span class="data">' +
        formatKg(r.before) +
        "kg</span> → 처방 <b>" +
        formatKg(r.after) +
        "kg</b></p>" +
        (withBasal
          ? "<h4>밑거름 보정 · 다음 작기</h4><ul>" + r.basal.map(itemLi).join("") + "</ul>"
          : "") +
        "</article>"
      );
    }).join("");
  }

  function totals() {
    var b = 0,
      a = 0;
    PARCELS.forEach(function (pc) {
      var r = prescribe(pc);
      b += r.before;
      a += r.after;
    });
    return { before: b, after: a };
  }
  function renderTotal() {
    var t = totals(),
      d = Math.round((t.before - t.after) * 100) / 100,
      ratio = Math.min(1, t.after / t.before);
    var whole = "비교한 필지의 웃거름이 ";
    var line =
      d === 0
        ? whole + "기존과 같습니다."
        : d > 0
          ? whole +
            "<b>" +
            formatKg(d) +
            "kg(" +
            Math.round((d / t.before) * 100) +
            "%)</b> 줄어듭니다."
          : whole +
            "<b>" +
            formatKg(-d) +
            "kg</b> 늘어납니다. 부족한 성분을 채우느라 늘어난 양입니다.";
    return (
      '<div class="total-row"><span>기존 일괄 시비</span><div class="bar before" style="width:' +
      (t.after > t.before ? (t.before / t.after) * 100 : 100) +
      '%"></div><b>' +
      formatKg(t.before) +
      "kg</b></div>" +
      '<div class="total-row"><span>필지별 처방</span><div class="bar after" style="width:' +
      (t.after > t.before ? 100 : ratio * 100) +
      '%"></div><b>' +
      formatKg(t.after) +
      "kg</b></div>" +
      '<p class="total-sum">' +
      line +
      "</p>"
    );
  }

  function renderSummary() {
    return PARCELS.map(function (pc) {
      var c = { over: 0, ok: 0, low: 0 };
      NUTRIENTS.forEach(function (n) {
        c[st(pc.id, n.key)]++;
      });
      return (
        '<article class="sum">' +
        '<div class="rx-top"><h3 style="font-family:var(--f-display);font-size:1.35rem">' +
        pname(pc.id) +
        '</h3><span class="data">' +
        (FARM.crop === "마늘"
          ? fmt(pc.area, 0) + "평"
          : caseCrop(pc.id) + " · " + fmt(sqm(pc), 0) + "㎡") +
        "</span></div>" +
        '<div class="counts"><span>과잉·높음 <b>' +
        c.over +
        "</b></span><span>적정 <b>" +
        c.ok +
        "</b></span><span>부족·낮음 <b>" +
        c.low +
        "</b></span></div>" +
        explain(pc.id) +
        "</article>"
      );
    }).join("");
  }

  function ids() {
    return PARCELS.map(function (p) {
      return p.id;
    });
  }
  // 랜딩 '예시' 숫자: A 농가(상추)의 검정 처방을 표준시비량과 비교한 결과.
  function renderLandingExample() {
    const q = quote("hero");
    if (!q) return "";
    const c = CASES.A;
    const metrics = measurements(c.crop);
    const off = metrics.filter((n) => status(n, c.values[n.key]) !== "ok").length;
    const stdKg = sum(q.std);
    const recKg = sum(q.rec);
    const fig = (big, label) =>
      '<div class="fig"><strong>' + big + "</strong><span>" + label + "</span></div>";
    return (
      fig(money(q.oldTotal - q.newTotal), "한 작기 비료값 절감") +
      fig("−" + fmt(((stdKg - recKg) / stdKg) * 100, 0) + "%", "비료량 감소 (표준시비량 대비)") +
      fig(metrics.length + "개 중 " + off + "개", "적정 범위를 벗어난 흙 속 양분")
    );
  }
  var RENDER = {
    thead: function () {
      return (
        "<tr><th>항목</th><th>적정 범위</th>" +
        PARCELS.map(function (p) {
          return "<th>" + pname(p.id) + "</th>";
        }).join("") +
        "</tr>"
      );
    },
    "landing-report": landingReport,
    "landing-analysis": landingAnalysis,
    "farm-title": function () {
      if (FARM.crop === CASE_MODE) return "수원 농가 사례 · " + PARCELS.map((p) => pname(p.id)).join(" · ");
      return esc(cropsLabel()) + " · " + PARCELS.map((p) => pname(p.id)).join(" · ");
    },
    "agency-review": function () {
      return (
        "<strong>" +
        esc(farmName()) +
        "</strong> · " +
        PARCELS.map((pc) => pname(pc.id) + " " + fmt(sqm(pc), 0) + "㎡").join(" / ")
      );
    },
    "lane-order": function () {
      return "각 줄 위에서부터 " + PARCELS.map((p) => pname(p.id)).join(" · ");
    },
    report: renderReport,
    tracks: renderTracks,
    "rx-top": function () {
      return renderRx(false);
    },
    "rx-full": function () {
      return renderRx(true);
    },
    total: renderTotal,
    summary: renderSummary,
    "rx-hero": renderRxHero,
    "landing-example": renderLandingExample,
    "order-items": renderOrderItems,
    paid: renderPaid,
    orders: renderOrders,
  };
  // 성분 1kg 값은 단비 한 포 가격 ÷ (포 무게 × 성분 함량)으로 구한다. 기본값은 SOURCES의 농협 판매가.
  const priceFields = [
    { key: "urea", label: "요소 20kg 한 포 (N 46%)", unit: "원", value: 26600, min: 1 },
    { key: "phos", label: "용성인비 20kg 한 포 (P₂O₅ 20%)", unit: "원", value: 15700, min: 1 },
    { key: "potash", label: "염화칼륨 20kg 한 포 (K₂O 60%)", unit: "원", value: 16700, min: 1 },
    {
      key: "newKg",
      label: "맞춤 비료 한 포 무게",
      unit: "kg",
      value: 10,
      min: 0.1,
      step: 0.1,
    },
  ];
  const GRADES = [
    { key: "urea", pct: 0.46 },
    { key: "phos", pct: 0.2 },
    { key: "potash", pct: 0.6 },
  ];
  const costPerKg = () => GRADES.map((g) => prices[g.key] / (20 * g.pct));
  const priceKey = "earthmatch-prices-v2";
  const savedPrices = loadJSON(priceKey) || {};
  const prices = {};
  function validPrice(field, value) {
    return (
      Number.isFinite(value) &&
      value >= field.min &&
      value <= 10000000 &&
      Math.abs(value / (field.step || 1) - Math.round(value / (field.step || 1))) < 0.000001
    );
  }
  priceFields.forEach((f) => {
    prices[f.key] = validPrice(f, savedPrices[f.key]) ? savedPrices[f.key] : f.value;
  });
  // 무료 대리검정 신청 기록. 신청 하나에 진행 단계 하나(stage 0~3).
  const requestKey = "earthmatch-requests-v3";
  const requests = (loadJSON(requestKey) || []).filter((r) => r && Array.isArray(r.parcels) && r.no);
  let request = requests.at(-1);
  // 저희가 직접 흙을 뜨러 가므로 농가는 전화만 받으면 된다.
  const stages = ["신청 완료", "흙 뜨러 방문", "농업기술센터 검정", "처방서 도착"];
  const directions = [
    "2~3일 안에 전화 드려 흙 뜨러 갈 날을 정합니다.",
    "약속한 날 저희가 밭에 가서 필지마다 흙을 떠 옵니다. 가기 전날 한 번 더 전화 드립니다.",
    "농업기술센터에서 흙을 검정하고 있습니다. 보통 1~2주 걸립니다.",
    "처방서가 나왔습니다. 아래 버튼을 누르면 바로 비료 추천을 받을 수 있습니다.",
  ];
  // 단계별로 저희가 언제 연락드리는지.
  const contacts = [
    ["신청 후 2~3일 안에", "전화로 흙 뜨러 갈 날을 정합니다"],
    ["흙 뜨러 가기 전날", "전화로 한 번 더 알려 드립니다"],
    ["검정 결과가 나오면", "문자로 알려 드립니다"],
  ];
  const stageOf = (r) => Math.min(r.stage || 0, stages.length - 1);
  const money = (n) => Math.round(n).toLocaleString("ko-KR") + "원";

  function rowsFor(scope) {
    if (scope === "example" || scope === "hero") {
      const rows = EXAMPLE_FARM.parcels.map((pc) => {
        const crop = caseCrop(pc.id, CASE_MODE);
        const plan = seasonalPlan(pc, caseValues(pc.id, CASE_MODE), crop);
        return { ...pc, name: pname(pc.id, EXAMPLE_FARM.parcels), crop, plan, kg: plan?.kg };
      });
      return scope === "hero" ? rows.filter((r) => r.id === "A") : rows;
    }
    if (scope === "agency")
      return (request?.parcels || [])
        .filter((p) => p.stage === 3)
        .map((p) => {
          const plan = receiptPlan(p);
          return { ...p, name: pname(p.id, request.parcels), crop: p.crop || caseCrop(p.id, request.crop), plan, kg: plan?.kg };
        });
    return PARCELS.map((pc) => {
      const crop = caseCrop(pc.id);
      const plan = seasonalPlan(pc, state.values[pc.id], crop);
      return { ...pc, name: pname(pc.id), crop, plan, kg: plan?.kg };
    });
  }
  function packCount(kg, pack) {
    return Math.ceil(Math.round(kg * 100) / 100 / pack - 1e-10);
  }
  // 같은 필지에 표준시비량대로 줄 때와 검정 처방대로 줄 때의 성분량·비료값(단비 기준)을 비교한다.
  function quote(scope) {
    const available = rowsFor(scope);
    const rows = available.filter((r) => r.plan && STANDARD[r.crop]);
    if (!rows.length || priceFields.some((f) => !validPrice(f, prices[f.key]))) return null;
    const unit = costPerKg();
    const std = [0, 0, 0];
    const rec = [0, 0, 0];
    rows.forEach((r) => {
      const m2 = sqm(r);
      STANDARD[r.crop].rates.forEach((x, i) => (std[i] += (x * m2) / 1000));
      r.plan.rates.forEach((x, i) => (rec[i] += (x * m2) / 1000));
    });
    const cost = (kg) => kg.reduce((s, x, i) => s + x * unit[i], 0);
    const items = rows.map((r) => ({ ...r, bags: packCount(r.kg, prices.newKg) }));
    const sources = [...new Set(rows.flatMap((r) => r.plan.sources || []))];
    return {
      items,
      seasonal: true,
      skipped: available.filter((r) => !rows.includes(r)).map((r) => r.id),
      area: rows.reduce((s, r) => s + sqm(r), 0),
      std,
      rec,
      unit,
      sources,
      crops: [...new Set(rows.map((r) => r.crop))],
      bags: items.reduce((s, r) => s + r.bags, 0),
      oldTotal: cost(std),
      newTotal: cost(rec),
    };
  }
  function difference(q) {
    const delta = Math.round(q.oldTotal - q.newTotal);
    return delta === 0
      ? "비료값 차이 없음"
      : money(Math.abs(delta)) + (delta > 0 ? " 절감" : " 더 듦");
  }
  function barChart(q) {
    const max = Math.max(q.oldTotal, q.newTotal, 1);
    return [
      ["표준시비량대로", q.oldTotal],
      ["검정 처방대로", q.newTotal],
    ]
      .map(
        ([label, val], i) =>
          '<div class="cost-line"><div><span>' +
          label +
          "</span><strong>" +
          money(val) +
          '</strong></div><div class="cost-rail" aria-hidden="true"><i class="tone-' +
          i +
          '" style="--portion:' +
          val / max +
          '"></i></div></div>',
      )
      .join("");
  }
  function summary(q) {
    if (!q)
      return '<p class="pending">검정서의 수치와 구매 조건을 확인해 주세요. 산정 가능한 필지가 있어야 견적을 표시합니다.</p>';
    return (
      '<div class="delta-title">' +
      difference(q) +
      "</div>" +
      barChart(q) +
      '<p class="fine">한 작기 · 비교 필지 ' +
      q.items.map((p) => p.id).join("·") +
      (q.skipped.length ? " · 검정값 대기 " + q.skipped.join("·") + " 제외" : "") +
      " · 성분량 " +
      formatKg(q.std.reduce((a, b) => a + b, 0)) +
      "kg → " +
      formatKg(q.rec.reduce((a, b) => a + b, 0)) +
      "kg · 질소·인산·칼리를 단비로 살 때 값. " +
      priceLabel() +
      "</p>"
    );
  }
  function priceLabel() {
    return priceFields.some((f) => prices[f.key] !== f.value)
      ? "입력한 가격 기준입니다."
      : "남인천농협 판매가(영세, 2026.09.21) 기준입니다.";
  }
  function priceInputs() {
    return (
      '<div class="price-grid">' +
      priceFields
        .map(
          (f) =>
            '<label data-price-field="' +
            f.key +
            '">' +
            f.label +
            " (" +
            f.unit +
            ')<input data-price="' +
            f.key +
            '" aria-label="' +
            f.label +
            '" type="number" inputmode="decimal" min="' +
            f.min +
            '" max="10000000" step="' +
            (f.step || 1) +
            '" value="' +
            (prices[f.key] ?? "") +
            '"></label>',
        )
        .join("") +
      '</div><p class="fine">성분 1kg 값 = 한 포 가격 ÷ (20kg × 성분 함량). 사는 곳의 가격으로 바꿔 보세요. 맞춤 비료 한 포 무게는 포장 명세에만 쓰입니다.</p>'
    );
  }
  function quoteDetails(q) {
    if (!q) return "";
    // 비교값이 먼저 보이게: 표준 → 처방 막대, 줄어든 양(%), 아낀 돈을 크게.
    const max = Math.max(...q.std, ...q.rec, 1);
    const line = (label, kgStd, kgRec, won, cls, scale = max) => {
      const d = kgRec - kgStd;
      const pct = kgStd ? (d / kgStd) * 100 : 0;
      const dir = d <= 0 ? "down" : "up";
      return (
        '<div class="cmp-row ' +
        (cls || "") +
        '"><div class="cmp-name">' +
        label +
        '</div><div class="cmp-bars" aria-hidden="true"><i class="std" style="width:' +
        (kgStd / scale) * 100 +
        '%"></i><i class="rec" style="width:' +
        (kgRec / scale) * 100 +
        '%"></i></div><div class="cmp-kg">' +
        formatKg(kgStd) +
        "kg → <b>" +
        formatKg(kgRec) +
        'kg</b></div><div class="cmp-diff ' +
        dir +
        '">' +
        (dir === "down" ? "▼ " : "▲ ") +
        formatKg(Math.abs(d)) +
        "kg <small>(" +
        (dir === "down" ? "−" : "+") +
        fmt(Math.abs(pct), 1) +
        '%)</small></div><div class="cmp-won ' +
        (won >= 0 ? "down" : "up") +
        '">' +
        money(Math.abs(won)) +
        "<small>" +
        (won >= 0 ? " 절감" : " 더 듦") +
        "</small></div></div>"
      );
    };
    const rows = COMPONENTS.map((n, i) =>
      line(n.html, q.std[i], q.rec[i], (q.std[i] - q.rec[i]) * q.unit[i]),
    ).join("");
    const total = line(
      "합계",
      sum(q.std),
      sum(q.rec),
      q.oldTotal - q.newTotal,
      "total",
      Math.max(sum(q.std), sum(q.rec), 1),
    );
    return (
      '<h3>성분별 비교</h3><p class="fine">같은 필지에 표준시비량대로 줄 때(회색)와 검정 처방대로 줄 때(초록)를 비교했습니다. 성분 1kg 값은 질소 ' +
      money(q.unit[0]) +
      " · 인산 " +
      money(q.unit[1]) +
      " · 칼리 " +
      money(q.unit[2]) +
      '입니다.</p><div class="cmp">' +
      rows +
      total +
      "</div>"
    );
  }
  /* ---------- 처방 요약 · 주문서 · 결제 완료 ---------- */
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  // 필지 하나의 판매가 = 처방 성분량 × 성분 1kg 값(농협 단비 가격). 배합비·배송비는 0원.
  function itemPrice(r, unit) {
    return sum(r.plan.rates.map((x, i) => ((x * sqm(r)) / 1000) * unit[i]));
  }
  // 처방 요약: 숫자는 '아끼는 돈' 하나만 크게, 나머지는 막대 두 개로.
  function renderRxHero() {
    const q = quote("farm");
    if (!q) return '<p class="big-line">처방서를 올리면 필지별 처방이 나옵니다.</p>';
    const stdKg = sum(q.std);
    const recKg = sum(q.rec);
    const saved = q.oldTotal - q.newTotal;
    const man = (won) => {
      const m = Math.round(Math.abs(won) / 10000);
      return m >= 1 ? "약 " + m.toLocaleString("ko-KR") + "만 원" : money(Math.abs(won));
    };
    const less = recKg <= stdKg;
    const pct = stdKg ? Math.round((Math.abs(stdKg - recKg) / stdKg) * 100) : 0;
    const scale = Math.max(stdKg, recKg, 1);
    return (
      '<div class="save-big ' +
      (saved >= 0 ? "down" : "up") +
      '"><p>이 처방대로 주면 한 작기 비료값</p><strong>' +
      man(saved) +
      (saved >= 0 ? " 아낍니다" : " 더 듭니다") +
      '</strong></div><div class="two-bars" role="img" aria-label="보통 주는 비료량 대비 ' +
      pct +
      (less ? "% 적게" : "% 많이") +
      '"><div class="tb-row"><span class="tb-name">보통 주는 양</span><span class="tb-bar"><i class="std" style="width:' +
      (stdKg / scale) * 100 +
      '%"></i></span></div><div class="tb-row"><span class="tb-name">처방대로</span><span class="tb-bar"><i class="rec ' +
      (less ? "down" : "up") +
      '" style="width:' +
      (recKg / scale) * 100 +
      '%"></i></span></div><p class="tb-say ' +
      (less ? "down" : "up") +
      '">비료를 <b>' +
      pct +
      "% " +
      (less ? "덜" : "더") +
      "</b> 씁니다</p></div>"
    );
  }
  // 주문 표: 성분마다 몇 kg이 들어가는지, 보통 주는 양보다 줄었는지 늘었는지.
  const MIX_NAMES = ["질소", "인산", "칼리"];
  function mixList(rec, std) {
    return (
      '<ul class="mix">' +
      MIX_NAMES.map((name, i) => {
        const r = std[i] ? rec[i] / std[i] : 1;
        const dir = r < 0.95 ? "down" : r > 1.05 ? "up" : "same";
        const tag = dir === "down" ? "▼ 줄임" : dir === "up" ? "▲ 늘림" : "● 그대로";
        return (
          "<li><span class=\"mix-name\">" +
          name +
          "</span> <b>" +
          formatKg(rec[i]) +
          'kg</b> <span class="mix-tag ' +
          dir +
          '">' +
          tag +
          "</span></li>"
        );
      }).join("") +
      "</ul>"
    );
  }
  function renderOrderItems() {
    const q = quote("farm");
    if (!q)
      return '<p class="pending">처방할 수 있는 필지가 없습니다. <a href="#upload">검정서 올리기</a>에서 검정값을 먼저 입력해 주세요.</p>';
    const rows = q.items
      .map(
        (r) =>
          '<tr><th scope="row">' +
          r.name +
          ' <span class="unit">' +
          esc(r.crop) +
          " · " +
          fmt(sqm(r), 0) +
          "㎡</span></th><td>" +
          mixList(
            r.plan.rates.map((x) => (x * sqm(r)) / 1000),
            STANDARD[r.crop].rates.map((x) => (x * sqm(r)) / 1000),
          ) +
          "</td><td>" +
          r.bags +
          '포 <span class="unit">(' +
          formatKg(r.kg) +
          "kg)</span></td><td>" +
          money(itemPrice(r, q.unit)) +
          "</td></tr>",
      )
      .join("");
    return (
      '<div class="table-scroll"><table class="order-table"><thead><tr><th>필지</th><th>들어가는 성분</th><th>맞춤 비료 10kg</th><th>금액</th></tr></thead><tbody>' +
      rows +
      '</tbody><tfoot><tr><th scope="row">합계</th><td>' +
      mixList(q.rec, q.std) +
      "</td><td>" +
      q.bags +
      "포</td><td>" +
      money(q.newTotal) +
      '</td></tr></tfoot></table></div><dl class="order-total"><div><dt>상품 금액</dt><dd>' +
      money(q.newTotal) +
      '</dd></div><div><dt>배합비</dt><dd>0원</dd></div><div><dt>배송비</dt><dd>0원</dd></div><div class="grand"><dt>결제 금액</dt><dd>' +
      money(q.newTotal) +
      "</dd></div></dl>" +
      (q.skipped.length
        ? '<p class="fine">검정값이 없는 ' + q.skipped.join("·") + " 필지는 주문에서 빠졌습니다.</p>"
        : "")
    );
  }
  const ORDER_KEY = "earthmatch-order-v1";
  const orderStore = loadJSON(ORDER_KEY) || {};
  function saveOrderStore() {
    saveJSON(ORDER_KEY, orderStore);
  }
  function isoDay(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }
  // 주문서: 입력값은 이 기기(localStorage)에만 저장한다. 결제는 실제로 일어나지 않는다.
  const ORDER_FIELDS = ["name", "phone", "address", "date", "memo"];
  const byId = (id) => document.getElementById(id);
  function readOrderForm() {
    const d = {};
    ORDER_FIELDS.forEach((k) => (d[k] = byId("ord-" + k).value.trim()));
    d.method = document.querySelector('#order-form input[name="method"]:checked')?.value || "";
    return d;
  }
  function fillOrderForm() {
    const d = orderStore.draft || {};
    byId("ord-date").min = isoDay(1);
    ORDER_FIELDS.forEach((k) => {
      if (typeof d[k] === "string") byId("ord-" + k).value = d[k];
    });
    each('#order-form input[name="method"]', (r) => (r.checked = r.value === d.method));
    checkOrder();
  }
  function orderProblems(d) {
    const p = [];
    if (!quote("farm")) p.push("주문할 처방");
    if (!d.name) p.push("받는 분");
    if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(d.phone)) p.push("연락처");
    if (!d.address) p.push("배송지");
    if (!d.date || d.date < isoDay(1)) p.push("희망 도착일");
    if (!d.method) p.push("결제 수단");
    if (!byId("ord-agree").checked) p.push("확인 체크");
    return p;
  }
  function checkOrder() {
    const q = quote("farm");
    const p = orderProblems(readOrderForm());
    const button = byId("pay-button");
    button.disabled = p.length > 0;
    button.textContent = "결제하기";
    byId("order-status").textContent = p.length ? "남은 항목: " + p.join(", ") : "";
  }
  function onOrderInput() {
    orderStore.draft = readOrderForm();
    saveOrderStore();
    checkOrder();
  }
  byId("order-form").addEventListener("input", onOrderInput);
  byId("order-form").addEventListener("change", onOrderInput);
  byId("order-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = readOrderForm();
    if (orderProblems(d).length) return;
    const q = quote("farm");
    orderStore.last = {
      no: "EM-" + isoDay(0).replaceAll("-", "") + "-" + String(1000 + Math.floor(Math.random() * 9000)),
      total: q.newTotal,
      method: d.method,
      date: d.date,
      name: d.name,
      phone: d.phone,
      address: d.address,
      memo: d.memo,
      items: q.items.map((r) => ({
        id: r.id,
        name: r.name,
        crop: r.crop,
        bags: r.bags,
        price: itemPrice(r, q.unit),
      })),
      paidAt: new Date().toISOString(),
    };
    const prev = Array.isArray(orderStore.history) ? orderStore.history : [];
    orderStore.history = [orderStore.last, ...prev.filter((o) => o.no !== orderStore.last.no)];
    saveOrderStore();
    document.querySelector('[data-render="paid"]').innerHTML = renderPaid();
    location.hash = "paid";
  });
  // 이 기기에서 결제한 주문 목록(최근 것부터). 예전 저장본은 마지막 주문 하나만 있다.
  function orderHistory() {
    const list = Array.isArray(orderStore.history) ? orderStore.history.slice() : [];
    if (orderStore.last && !list.some((o) => o.no === orderStore.last.no)) list.unshift(orderStore.last);
    const seen = new Set();
    return list.filter((o) => !seen.has(o.no) && seen.add(o.no));
  }
  function renderOrders() {
    const list = orderHistory();
    if (!list.length)
      return '<p class="pending">아직 결제한 주문이 없습니다. <a href="#upload">검정서 올리기</a>부터 시작해 주세요.</p>';
    const today = isoDay(0);
    return (
      '<ul class="order-history">' +
      list
        .map((o, i) => {
          const arrived = o.date <= today;
          const paid = o.paidAt ? new Date(o.paidAt) : null;
          const bags = o.items.reduce((s, r) => s + r.bags, 0);
          return (
            '<li><details class="order-card"' +
            (i === 0 ? " open" : "") +
            '><summary><span class="order-no">' +
            o.no +
            '</span><span class="order-state ' +
            (arrived ? "done" : "ready") +
            '">' +
            (arrived ? "배송 완료" : "배송 준비 중") +
            '</span><span class="order-sum">' +
            o.items.map((r) => itemName(r) + " " + esc(r.crop)).join(" · ") +
            " · " +
            bags +
            "포</span><b>" +
            money(o.total) +
            '</b></summary><dl class="paid-meta"><div><dt>결제일</dt><dd>' +
            (paid ? paid.getMonth() + 1 + "월 " + paid.getDate() + "일" : "–") +
            "</dd></div><div><dt>결제 수단</dt><dd>" +
            esc(o.method) +
            "</dd></div><div><dt>도착 예정</dt><dd>" +
            koreanDate(o.date) +
            "</dd></div><div><dt>받는 분</dt><dd>" +
            esc(o.name) +
            "</dd></div></dl>" +
            '<ul class="order-list">' +
            o.items
              .map(
                (r) =>
                  "<li><span>" +
                  itemName(r) +
                  " 맞춤 비료 · " +
                  esc(r.crop) +
                  "<small>10kg × " +
                  r.bags +
                  "포</small></span><b>" +
                  money(r.price) +
                  "</b></li>",
              )
              .join("") +
            '</ul><p class="fine">배송지 · ' +
            esc(o.address) +
            (o.memo ? " · " + esc(o.memo) : "") +
            "</p></details></li>"
          );
        })
        .join("") +
      '</ul><p class="demo-note">데모 화면입니다. 실제로 결제되거나 주문이 전송되지 않았습니다.</p>'
    );
  }
  // 주문에 저장한 필지 이름. 예전 주문은 A·B 글자만 있어 순서로 바꿔 보여 준다.
  function itemName(r) {
    return r.name || "필지 " + (PARCEL_IDS.indexOf(r.id) + 1);
  }
  function koreanDate(iso) {
    const d = new Date(iso + "T00:00:00");
    return d.getMonth() + 1 + "월 " + d.getDate() + "일 (" + "일월화수목금토".charAt(d.getDay()) + ")";
  }
  function renderPaid() {
    const o = orderStore.last;
    if (!o)
      return '<div class="view-head"><h1>결제한 주문이 없습니다</h1><p class="lead">주문서에서 받는 곳과 결제 수단을 입력한 뒤 결제해 주세요.</p></div><a class="btn btn-primary" href="#order">주문서로 가기</a>';
    return (
      '<div class="paid-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<div class="view-head"><h1>결제가 완료되었습니다</h1><p class="lead">처방대로 배합한 맞춤 비료를 필지 이름을 붙인 포대로 보내 드립니다. 포대에 적힌 필지에 그대로 뿌리면 됩니다.</p></div>' +
      '<dl class="paid-meta"><div><dt>주문번호</dt><dd>' +
      o.no +
      "</dd></div><div><dt>결제 금액</dt><dd>" +
      money(o.total) +
      "</dd></div><div><dt>결제 수단</dt><dd>" +
      esc(o.method) +
      "</dd></div><div><dt>도착 예정</dt><dd>" +
      koreanDate(o.date) +
      '</dd></div></dl><h2>보내 드릴 포대</h2><ul class="order-list">' +
      o.items
        .map(
          (r) =>
            "<li><span>" +
            itemName(r) +
            " 맞춤 비료 · " +
            esc(r.crop) +
            "<small>10kg × " +
            r.bags +
            '포 · 포대에 "' +
            itemName(r) +
            '" 표기</small></span><b>' +
            money(r.price) +
            "</b></li>",
        )
        .join("") +
      '</ul><dl class="paid-meta ship"><div><dt>받는 분</dt><dd>' +
      esc(o.name) +
      " · " +
      esc(o.phone) +
      "</dd></div><div><dt>배송지</dt><dd>" +
      esc(o.address) +
      (o.memo ? "<small>" + esc(o.memo) + "</small>" : "") +
      '</dd></div></dl><p class="demo-note">데모 화면입니다. 실제로 결제되거나 주문이 전송되지 않았습니다.</p><div class="actions"><a class="btn btn-text" href="#prescription">← 처방 다시 보기</a><div class="right"><a class="btn btn-ghost" href="#orders">주문 내역 보기</a><a class="btn btn-primary" href="#top">처음으로</a></div></div>'
    );
  }
  function renderPrices() {
    each("[data-quote]", (el) => {
      const scope = el.dataset.quote;
      const q = quote(scope);
      el.querySelector("[data-cost-summary]").innerHTML = summary(q);
      el.querySelector("[data-ledger]").innerHTML = quoteDetails(q);
    });
    // 첫 화면: A 농가(상추)만, 표준시비량 대비 검정 처방의 비료값 차이.
    const q = quote("hero");
    const delta = q ? q.oldTotal - q.newTotal : 0;
    const man = Math.round(Math.abs(delta) / 10000);
    const amount = man >= 1 ? "약 " + fmt(man, 0) + "만 원" : money(Math.abs(delta));
    const title = document.getElementById("vision-hero-title");
    title.innerHTML =
      q && delta > 0
        ? "한 작기 비료값, <span><mark>" + amount + "</mark> 절감</span>"
        : q && delta < 0
          ? "검정 처방대로면 비료값이 <span><mark>" + amount + "</mark> 더 듭니다</span>"
          : "같은 밭, 비료값은 <span>얼마나 다를까요?</span>";
  }
  function updateEarth() {
    const seasonal = FARM.crop !== "마늘";
    document.body.classList.toggle("seasonal", seasonal);
    if (seasonal) {
      document.getElementById("season-results").innerHTML = fieldResults();
      document.getElementById("season-plans").innerHTML = planCards();
    }
    renderPrices();
    document.getElementById("last-request").hidden = !request;
    document.querySelector('[data-view="prescription"] a[href="#order"]').hidden = !quote("farm");
    checkOrder();
  }
  function receiptPlan(p) {
    return seasonalPlan(p, p.report || {}, (p.crop || caseCrop(p.id, request.crop)));
  }
  function requestCard(r) {
    const st = stageOf(r);
    const arrived = st === stages.length - 1;
    const d = new Date(r.createdAt);
    return (
      '<article class="req-card' +
      (arrived ? " arrived" : "") +
      '" data-no="' +
      r.no +
      '"><header class="req-head"><span class="req-date">' +
      (d.getMonth() + 1) +
      "월 " +
      d.getDate() +
      "일 신청</span><span class=\"req-state" +
      (arrived ? " done" : "") +
      '">' +
      stages[st] +
      '</span></header><p class="req-now">' +
      directions[st] +
      '</p><ol class="timeline">' +
      stages
        .map(
          (n, i) =>
            '<li class="' +
            (i < st || (arrived && i === st) ? "done" : i === st ? "now" : "") +
            '"' +
            (i === st ? ' aria-current="step"' : "") +
            "><b>" +
            (i < st || (arrived && i === st) ? "✓" : i + 1) +
            "</b><span>" +
            n +
            "</span></li>",
        )
        .join("") +
      "</ol>" +
      (arrived
        ? ""
        : '<div class="contact-box"><h3>이럴 때 전화·문자 드립니다</h3><ul>' +
          contacts
            .map(
              (c, i) =>
                '<li class="' +
                (i < st ? "past" : i === st ? "next" : "") +
                '"><b>' +
                c[0] +
                "</b> " +
                c[1] +
                "</li>",
            )
            .join("") +
          '</ul><p>연락받을 번호 <b>' +
          esc(r.phone) +
          "</b></p></div>") +
      '<details class="req-more"><summary>신청 내용 보기</summary>' +
      '<dl class="paid-meta"><div><dt>신청 번호</dt><dd>' +
      r.no +
      "</dd></div><div><dt>신청인</dt><dd>" +
      esc(r.name) +
      "</dd></div><div><dt>지역</dt><dd>" +
      esc(r.province + " " + r.place) +
      '</dd></div><div><dt>비용</dt><dd>무료</dd></div></dl><ul class="order-list">' +
      r.parcels
        .map(
          (p) =>
            "<li><span>" +
            pname(p.id, r.parcels) +
            " · " +
            esc(p.crop) +
            "</span><b>" +
            fmt(p.area, 0) +
            "평</b></li>",
        )
        .join("") +
      "</ul></details>" +
      '<div class="req-actions">' +
      (arrived
        ? '<button class="btn btn-primary btn-lg" type="button" data-to-upload>처방서로 추천 받기 →</button>'
        : '<button class="btn btn-ghost btn-sm" type="button" data-demo-next>데모: 다음 단계로</button>') +
      "</div></article>"
    );
  }
  function renderReceipt() {
    const holder = document.getElementById("receipt");
    if (!requests.length) {
      holder.innerHTML =
        '<p class="big-line">아직 신청한 대리검정이 없습니다.</p><div class="actions"><a class="btn btn-text" href="#top">← 처음으로</a><a class="btn btn-primary btn-lg" href="#agency">무료 대리검정 신청</a></div>';
      return;
    }
    holder.innerHTML =
      '<div class="req-list">' +
      requests
        .slice()
        .reverse()
        .map((r) => requestCard(r))
        .join("") +
      '</div><p class="demo-note">데모 화면입니다. 실제로 신청이 전송되거나 전화가 가지 않습니다.</p><div class="actions"><a class="btn btn-text" href="#top">← 처음으로</a><a class="btn btn-ghost" href="#agency">새로 신청하기</a></div>';
  }
  function renderApplied() {
    const holder = document.getElementById("applied");
    const r = requests.at(-1);
    if (!r) {
      holder.innerHTML =
        '<div class="view-head"><h1>신청한 내역이 없습니다</h1></div><a class="btn btn-primary btn-lg" href="#agency">무료 대리검정 신청</a>';
      return;
    }
    holder.innerHTML =
      '<div class="paid-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<div class="view-head"><h1>신청이 완료되었습니다</h1><p class="lead">비용은 들지 않습니다. 이제 전화만 기다리시면 됩니다.</p></div>' +
      '<div class="contact-box big"><h3>이렇게 연락드립니다</h3><ol>' +
      contacts.map((c) => "<li><b>" + c[0] + "</b> " + c[1] + "</li>").join("") +
      '</ol><p>연락받을 번호 <b>' +
      esc(r.phone) +
      '</b></p></div><dl class="paid-meta"><div><dt>신청 번호</dt><dd>' +
      r.no +
      "</dd></div><div><dt>신청한 필지</dt><dd>" +
      r.parcels.map((p) => pname(p.id, r.parcels) + " " + esc(p.crop)).join(", ") +
      '</dd></div></dl><p class="demo-note">데모 화면입니다. 실제로 신청이 전송되거나 전화가 가지 않습니다.</p><div class="actions"><a class="btn btn-text" href="#top">← 처음으로</a><a class="btn btn-primary btn-lg" href="#progress">신청 내역 보기</a></div>';
  }
  function earthRoute(view) {
    if (view === "agency" && FARM.crop === CASE_MODE) leaveDemo();
    if (view === "agency") renderParcelEditor();
    if (view === "order") fillOrderForm();
    if (view === "orders") document.querySelector('[data-render="orders"]').innerHTML = renderOrders();
    if (view === "paid") document.querySelector('[data-render="paid"]').innerHTML = renderPaid();
    if (view === "progress") renderReceipt();
    if (view === "applied") renderApplied();
  }
  function initEarth() {
    each("[data-print]", (button) => button.addEventListener("click", () => window.print()));
    each("[data-case]", (button) =>
      button.addEventListener("click", () => {
        landingCase = button.dataset.case;
        each("[data-case]", (tab) => tab.setAttribute("aria-pressed", String(tab === button)));
        document.querySelector('[data-render="landing-report"]').innerHTML = landingReport();
      }),
    );
    each("[data-analysis]", (button) =>
      button.addEventListener("click", () => {
        analysisCase = button.dataset.analysis;
        each("[data-analysis]", (tab) =>
          tab.setAttribute("aria-pressed", String(tab === button)),
        );
        document.querySelector('[data-render="landing-analysis"]').innerHTML = landingAnalysis();
      }),
    );
    each("[data-quote]", (el) => {
      const scope = el.dataset.quote;
      el.innerHTML =
        '<details class="quote-sheet more"><summary>자세한 계산 보기</summary><div aria-live="polite" data-cost-summary="' +
        scope +
        '"></div><details class="price-edit"><summary>내 구매가로 다시 계산</summary><div data-prices></div></details><div data-ledger="' +
        scope +
        '"></div></details>';
    });
    each("[data-prices]", (el) => (el.innerHTML = priceInputs()));
    document.addEventListener("input", (e) => {
      const input = e.target;
      if (input.dataset.receiptField && request) {
        const pc = request.parcels.find(
          (p) => p.stage === 3 && p.id === input.dataset.receiptField,
        );
        if (!pc || !COMPONENTS.some((n) => n.key === input.dataset.component)) return;
        pc.report[input.dataset.component] =
          input.validity.valid && present(input.valueAsNumber) ? input.valueAsNumber : null;
        saveJSON(requestKey, requests);
        renderPrices();
        return;
      }
      if (input.dataset.price) {
        const f = priceFields.find((field) => field.key === input.dataset.price);
        const ok = validPrice(f, input.valueAsNumber);
        prices[f.key] = ok ? input.valueAsNumber : null;
        each('[data-price="' + f.key + '"]', (el) => {
          if (el !== input) el.value = input.value;
          el.setAttribute("aria-invalid", String(!ok));
        });
        if (priceFields.every((x) => validPrice(x, prices[x.key]))) saveJSON(priceKey, prices);
      } else return;
      renderAll();
    });
    document.getElementById("submit-request").addEventListener("click", () => {
      const name = document.getElementById("req-name").value.trim();
      const phone = document.getElementById("req-phone").value.trim();
      const problems = [];
      if (PARCELS.some((p) => !(sqm(p) > 0))) problems.push("필지 면적");
      if (!name) problems.push("신청인 이름");
      if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(phone)) problems.push("연락처");
      document.getElementById("request-status").textContent = problems.length
        ? "확인할 항목: " + problems.join(", ")
        : "";
      if (problems.length) return;
      request = {
        no: "EM-R-" + isoDay(0).replaceAll("-", "") + "-" + String(1000 + Math.floor(Math.random() * 9000)),
        province: FARM.province,
        place: FARM.place,
        name,
        phone,
        stage: 0,
        createdAt: new Date().toISOString(),
        parcels: PARCELS.map((p) => ({ id: p.id, area: p.area, crop: caseCrop(p.id) })),
      };
      requests.push(request);
      saveJSON(requestKey, requests);
      document.getElementById("last-request").hidden = false;
      location.hash = "applied";
    });
    document.getElementById("receipt").addEventListener("click", (e) => {
      const card = e.target.closest("[data-no]");
      if (!card) return;
      request = requests.find((r) => r.no === card.dataset.no);
      if (!request) return;
      if (e.target.closest("[data-demo-next]")) {
        request.stage = Math.min(stageOf(request) + 1, stages.length - 1);
        saveJSON(requestKey, requests);
        renderReceipt();
        return;
      }
      // 처방서 올리기: 신청한 필지·작물을 업로드 카드에 그대로 옮긴다.
      if (e.target.closest("[data-to-upload]")) {
        FARM.crop = MIXED;
        FARM.province = request.province;
        FARM.place = request.place;
        setParcels(request.parcels);
        state.values = {};
        state.slots = {};
        state.files = {};
        PARCELS.forEach((pc) => {
          state.values[pc.id] = {};
          state.slots[pc.id] = "empty";
        });
        saveFarm();
        saveValues();
        syncFarmFields();
        renderParcelEditor();
        buildInputs();
        renderAll();
        location.hash = "upload";
      }
    });
  }
  function renderAll() {
    each("[data-render]", function (el) {
      if (el.closest(".garlic-only")) {
        if (FARM.crop !== "마늘") return;
        if (
          !PARCELS.every((pc) => validValues(state.values[pc.id])) &&
          el.dataset.render !== "thead"
        ) {
          el.textContent = "검정값을 모두 입력해 주세요.";
          return;
        }
      }
      el.innerHTML = RENDER[el.getAttribute("data-render")]();
    });
    updateInputChips();
    updateEarth();
  }

  /* ---------- Upload screen ---------- */
  var ICON_UP =
    '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 17v-6"/><path d="M9.5 13.5L12 11l2.5 2.5"/></svg>';
  var ICON_DONE =
    '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 14.5l2 2 4-4"/></svg>';

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 그 작물의 예시 검정값. PDF·사진은 이 데모에서 글자를 읽지 못해 이 값으로 채운다.
  function exampleValues(crop) {
    const c = Object.values(CASES).find((x) => x.crop === crop);
    return c ? { ...c.values } : {};
  }
  function rangeGuide(crop) {
    return (
      "<dl>" +
      measurements(crop)
        .map(
          (n) =>
            "<div><dt>" +
            n.name +
            "</dt><dd>" +
            rangeText(n) +
            (n.unit ? ' <span class="unit">' + n.unit + "</span>" : "") +
            "</dd></div>",
        )
        .join("") +
      "</dl>"
    );
  }
  function readCount(id) {
    const vals = state.values[id] || {};
    return LETTUCE.filter((n) => present(vals[n.key])).length;
  }
  // 필지 카드: 면적 · 작물 · 검정서 파일을 한 곳에서 정한다.
  function renderSlots() {
    const only = PARCELS.length <= 1;
    document.getElementById("slots").innerHTML = PARCELS.map(function (pc) {
      const s = state.slots[pc.id];
      const crop = caseCrop(pc.id);
      const file = state.files[pc.id];
      const picker =
        '<input type="file" id="file-' +
        pc.id +
        '" data-parcel="' +
        pc.id +
        '" accept="image/*,.pdf,.txt,text/plain" aria-label="' +
        pname(pc.id) +
        ' 토양검정서 파일 올리기">';
      let drop;
      if (s === "reading") {
        drop =
          '<div class="drop reading" aria-live="polite"><div class="progress"><i></i></div><span class="big">검정서를 읽는 중입니다</span><small class="fname">' +
          esc(file?.name || "") +
          "</small></div>";
      } else if (s === "done") {
        const vals = state.values[pc.id] || {};
        const n = readCount(pc.id);
        const line = vals._demo
          ? "데모: 예시 검정서로 읽었습니다"
          : n
            ? "검정 수치 " + n + "개를 읽었습니다"
            : "수치를 찾지 못했습니다 · 분석 화면에서 직접 입력해 주세요";
        drop =
          '<label class="drop done" data-drop="' +
          pc.id +
          '">' +
          ICON_DONE +
          '<span class="fname">' +
          esc(file?.name || "검정서") +
          '</span><span class="ok-line' +
          (n || vals._demo ? "" : " warn") +
          '">' +
          line +
          '</span><small class="swap">다른 파일로 바꾸기</small>' +
          picker +
          "</label>";
      } else {
        drop =
          '<label class="drop" data-drop="' +
          pc.id +
          '">' +
          ICON_UP +
          '<span class="big">검정서 파일을 끌어다 놓거나 눌러서 올리세요</span><small>PDF · 사진 · 텍스트 파일</small>' +
          picker +
          "</label>";
      }
      // 작물과 면적은 처방서(흙토람)에 적혀 있으므로 올린 뒤 읽어 온 값을 보여 주기만 한다.
      const read =
        s === "done"
          ? '<p class="pcard-read"><b>' + esc(crop) + "</b> · " + pyeongText(pc) + " <small>(" + fmt(sqm(pc), 0) + "㎡)</small><span>처방서에서 읽음</span></p>"
          : '<p class="pcard-read wait">처방서를 올리면 작물과 면적을 읽어 옵니다</p>';
      return (
        '<article class="pcard" data-card="' +
        pc.id +
        '"><header class="pcard-head"><h3>' +
        pname(pc.id) +
        '</h3><button type="button" class="pcard-remove" data-remove="' +
        pc.id +
        '" aria-label="' +
        pname(pc.id) +
        ' 빼기"' +
        (only ? " disabled" : "") +
        ">×</button></header>" +
        drop +
        read +
        "</article>"
      );
    }).join("");
    const count = PARCELS.filter((pc) => state.slots[pc.id] === "done").length;
    const allDone = count === PARCELS.length;
    document.getElementById("season-inputs").innerHTML = seasonalInputs();
    document.getElementById("to-result").disabled = !allDone;
    document.getElementById("upload-status").textContent = allDone
      ? ""
      : count + " / " + PARCELS.length + "개 필지 올림";
    document.getElementById("inputs-card").hidden = count === 0;
    document.getElementById("load-sample").disabled = false;
    document.getElementById("add-parcel-card").hidden = PARCELS.length >= PARCEL_IDS.length;
    document.getElementById("sample-result").hidden = !allDone;
  }

  function buildInputs() {
    if (FARM.crop !== "마늘") {
      renderSlots();
      return;
    }
    document.getElementById("inputs-body").innerHTML = NUTRIENTS.map(function (n) {
      return (
        "<tr><td>" +
        n.name +
        ' <span class="unit">' +
        n.unit +
        '</span></td><td class="range data">' +
        rangeText(n) +
        "</td>" +
        PARCELS.map(function (pc) {
          var id = "in-" + pc.id + "-" + n.key;
          return (
            '<td data-col="' +
            pc.id +
            '"><span class="cell"><input id="' +
            id +
            '" type="number" inputmode="decimal" step="any" min="0" value="' +
            (v(pc.id, n.key) ?? "") +
            '" data-p="' +
            pc.id +
            '" data-k="' +
            n.key +
            '" aria-label="' +
            pc.id +
            " 필지 " +
            n.name +
            '">' +
            '<span class="chip" data-chip="' +
            pc.id +
            "-" +
            n.key +
            '"></span></span></td>'
          );
        }).join("") +
        "</tr>"
      );
    }).join("");
    renderSlots();
  }
  function updateInputChips() {
    each("[data-chip]", function (el) {
      if (FARM.crop !== "마늘") {
        el.textContent = "";
        el.className = "chip";
        return;
      }
      var parts = el.getAttribute("data-chip").split("-"),
        n = BY[parts[1]],
        s = status(n, v(parts[0], parts[1]));
      if (!present(v(parts[0], parts[1]))) {
        el.textContent = "미입력";
        el.className = "chip";
        return;
      }
      el.className = "chip " + (s === "ok" ? "" : s);
      el.textContent = s === "ok" ? "" : word(n, s);
    });
  }

  function parseTextReport(text, crop) {
    const values = { _own: true };
    // Raw record layout supplied in the attachment. Ignore all later narrative and scenarios.
    const first = text.trim().split(/\r?\n/)[0];
    const signature = /pH,\s*OM,\s*P,\s*K,\s*Ca,\s*Mg\s+(.+)$/i.exec(first);
    if (crop === "상추" && signature) {
      const data = signature[1]
        .replace(/(?<=\d),(?=\d{3}\b)/g, "")
        .trim()
        .match(
          /^(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+2(?:\.0)?\s*이하\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s+(\d+(?:\.\d+)?)\s+\S+\s*$/,
        );
      if (data) LETTUCE.forEach((n, i) => (values[n.key] = Number(data[i + 1])));
    }
    const table = text.match(
      /^\|\s*(?:검사항목|항목)\s*\|\s*현재(?: 수치)?\s*\|[^\n]*\n((?:\|[^\n]*(?:\n|$))+)/m,
    );
    if (table) {
      const rows = table[1].trim().split(/\r?\n/);
      const labels = [
        [/pH/i, "ph"],
        [/EC/i, "ec"],
        [/유기물/, "om"],
        [/유효인산/, "p"],
        [/칼륨/, "k"],
        [/칼슘/, "ca"],
        [/마그네슘/, "mg"],
      ];
      for (const row of rows) {
        const cells = row.split("|").map((c) => c.trim());
        const key = labels.find(([pattern]) => pattern.test(cells[1]))?.[1];
        if (key && /^\d+(?:\.\d+)?$/.test(cells[2])) values[key] = Number(cells[2]);
      }
    }
    const names = {
      pH: "ph",
      EC: "ec",
      유기물: "om",
      유효인산: "p",
      칼륨: "k",
      칼리: "k",
      칼슘: "ca",
      마그네슘: "mg",
      질산태질소: "n",
      "질소 추천량": "rn",
      "인산 추천량": "rp",
      "칼리 추천량": "rk",
    };
    // Additional supported form: one labelled measurement per line, and recommended kg/10a.
    for (const line of text.split(/\r?\n/)) {
      const pair = line.trim().match(/^([^:=\t]+?)\s*[:=\t]\s*([\d,]+(?:\.\d+)?)\s*(.*?)$/);
      if (!pair || !Object.hasOwn(names, pair[1])) continue;
      const key = names[pair[1]],
        unit = pair[3].trim();
      const canonical = unit.replace(/\s/g, "").replace("1,000", "1000");
      if (COMPONENTS.some((n) => n.key === key)) {
        if (!["kg/10a", "kg/1000㎡", "kg/1000m²"].includes(canonical)) continue;
      } else if (unit) {
        const expected = {
          ph: ["1:5"],
          ec: ["dS/m"],
          om: ["g/kg"],
          n: ["mg/kg"],
          p: ["mg/kg"],
          k: ["cmolc/kg", "cmol⁺/kg"],
          ca: ["cmolc/kg", "cmol⁺/kg"],
          mg: ["cmolc/kg", "cmol⁺/kg"],
        };
        if (!expected[key]?.includes(canonical)) continue;
      }
      const x = Number(pair[2].replaceAll(",", ""));
      if (present(x)) values[key] = x;
    }
    return values;
  }
  // 흙토람 처방서 글에서 작물과 면적(㎡)을 찾는다. 못 찾으면 null.
  function readCropArea(text) {
    const crop = crops.find((c) => new RegExp(c + "(?:\\(|\\s|$|,)").test(text)) || crops.find((c) => text.includes(c));
    const m =
      text.match(/\(밭\)\s+([\d,]+(?:\.\d+)?)/) ||
      text.match(/(?:면적|필지\s*면적)\s*[:=\t ]\s*([\d,]+(?:\.\d+)?)\s*(?:㎡|m²|m2)/) ||
      text.match(/([\d,]+(?:\.\d+)?)\s*(?:㎡|m²|m2)/);
    const p = text.match(/(?:면적|필지\s*면적)\s*[:=\t ]\s*([\d,]+(?:\.\d+)?)\s*평/);
    const area = m ? Number(m[1].replaceAll(",", "")) : p ? Number(p[1].replaceAll(",", "")) * M2_PER_PYEONG : null;
    return { crop: crop || null, m2: area > 0 ? area : null };
  }
  async function importFile(id, file) {
    if (state.slots[id] === "reading") return;
    adoptDemo();
    state.slots[id] = "reading";
    const pending = { name: file.name };
    state.files[id] = pending;
    renderSlots();
    let vals = null;
    let found = { crop: null, m2: null };
    if (file.name.toLowerCase().endsWith(".txt") || file.type === "text/plain") {
      try {
        const text = await file.text();
        found = readCropArea(text);
        vals = parseTextReport(text, found.crop || caseCrop(id));
      } catch {
        /* 읽지 못하면 분석 화면에서 직접 입력한다. */
      }
    } else {
      await new Promise((r) => setTimeout(r, reduceMotion ? 0 : 700));
    }
    const pc = PARCELS.find((p) => p.id === id);
    if (!pc || state.files[id] !== pending) return;
    // PDF·사진은 이 데모에서 글자를 읽지 못한다. 필지 순서대로 예시 처방서(상추·벼·고구마)를 읽은 것으로 한다.
    if (!vals) {
      const ex = EXAMPLE_FARM.parcels[PARCELS.indexOf(pc) % EXAMPLE_FARM.parcels.length];
      found = { crop: ex.crop, m2: sqm(ex) };
      vals = { ...exampleValues(ex.crop), _demo: true };
    }
    if (found.crop) pc.crop = found.crop;
    if (found.m2) pc.area = found.m2 / M2_PER_PYEONG;
    saveFarm();
    renderParcelEditor();
    vals._own = true;
    vals._fileName = file.name;
    state.values[id] = vals;
    state.slots[id] = "done";
    saveValues();
    buildInputs();
    renderAll();
  }

  /* ---------- 필지 바꾸기(카드와 대리 신청 목록이 같이 쓴다) ---------- */
  // 데모(세 농가)를 고치기 시작하면 그 자리에서 '내 농가'로 바꾼다.
  function adoptDemo() {
    if (FARM.crop !== CASE_MODE) return;
    FARM.crop = MIXED;
    saveFarm();
    saveValues();
  }
  function loadStateForParcels() {
    const stored = loadJSON(valuesKey()) || {};
    state.values = {};
    state.slots = {};
    state.files = {};
    PARCELS.forEach((pc) => {
      state.values[pc.id] = stored[pc.id] || {};
      const ready = stored[pc.id] && Object.keys(stored[pc.id]).length;
      state.slots[pc.id] = ready ? "done" : "empty";
      if (ready) state.files[pc.id] = { name: stored[pc.id]._fileName || "저장한 검정값" };
    });
  }
  // 데모에서 저장해 둔 '내 농가'로 돌아간다(대리 신청 화면).
  function leaveDemo() {
    const personal = loadJSON("earthmatch-my-parcels");
    FARM.crop = MIXED;
    setParcels(
      personal?.parcels?.length ? personal.parcels : [{ id: "A", area: 0, crop: "상추" }],
    );
    if (personal?.province) {
      FARM.province = personal.province;
      FARM.place = personal.place;
    }
    loadStateForParcels();
    syncFarmFields();
    saveFarm();
    renderParcelEditor();
    buildInputs();
    renderAll();
  }
  function setArea(id, raw) {
    const x = Math.round(parseFloat(raw));
    const pc = PARCELS.find((p) => p.id === id);
    if (!pc || !isFinite(x) || x < 0) return;
    adoptDemo();
    pc.area = x / M2_PER_PYEONG;
    saveFarm();
    renderAll();
  }
  function setCrop(id, crop) {
    const pc = PARCELS.find((p) => p.id === id);
    if (!pc || !crops.includes(crop) || pc.crop === crop) return;
    adoptDemo();
    pc.crop = crop;
    saveFarm();
    renderParcelEditor();
    renderSlots();
    renderAll();
  }
  function removeParcel(id) {
    if (PARCELS.length <= 1) return;
    adoptDemo();
    setParcels(PARCELS.filter((pc) => pc.id !== id));
    delete state.values[id];
    delete state.slots[id];
    delete state.files[id];
    parcelsChanged();
  }
  function addParcel() {
    if (PARCELS.length >= PARCEL_IDS.length) return null;
    adoptDemo();
    const used = ids();
    const next = PARCEL_IDS.split("").find((c) => !used.includes(c));
    const list = PARCELS.slice();
    list.push({ id: next, area: 0, crop: PARCELS.at(-1)?.crop || "상추" });
    list.sort((a, b) => (a.id < b.id ? -1 : 1));
    setParcels(list);
    state.values[next] = {};
    state.slots[next] = "empty";
    parcelsChanged();
    return next;
  }
  function resetFarm() {
    FARM.province = EXAMPLE_FARM.province;
    FARM.place = EXAMPLE_FARM.place;
    FARM.crop = MIXED;
    setParcels([{ id: "A", area: 0, crop: "상추" }]);
    state.values = { A: {} };
    state.slots = { A: "empty" };
    state.files = {};
    saveFarm();
    clearKey(valuesKey());
    syncFarmFields();
    renderParcelEditor();
    buildInputs();
    renderAll();
  }

  var slotsEl = document.getElementById("slots");
  slotsEl.addEventListener("change", function (e) {
    var t = e.target;
    if (t.matches("input[type=file]") && t.files && t.files[0])
      importFile(t.dataset.parcel, t.files[0]);
  });
  // 카드의 면적 칸은 다시 그리지 않고 값만 반영한다(입력 중 커서 유지).
  slotsEl.addEventListener("input", function (e) {
    const id = e.target.dataset && e.target.dataset.area;
    if (!id) return;
    setArea(id, e.target.value);
    const pc = PARCELS.find((p) => p.id === id);
    const note = slotsEl.querySelector('[data-pyeong="' + id + '"]');
    if (pc && note) note.textContent = "약 " + fmt(pc.area, 0) + "평";
  });
  slotsEl.addEventListener("click", function (e) {
    const chip = e.target.closest("[data-crop]");
    if (chip) {
      setCrop(chip.dataset.parcel, chip.dataset.crop);
      return;
    }
    const rm = e.target.closest("[data-remove]");
    if (rm) removeParcel(rm.dataset.remove);
  });
  slotsEl.addEventListener("dragover", function (e) {
    var d = e.target.closest("[data-drop]");
    if (!d) return;
    e.preventDefault();
    d.classList.add("dragover");
  });
  slotsEl.addEventListener("dragleave", function (e) {
    var d = e.target.closest("[data-drop]");
    if (d) d.classList.remove("dragover");
  });
  slotsEl.addEventListener("drop", function (e) {
    var d = e.target.closest("[data-drop]");
    if (!d) return;
    e.preventDefault();
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) importFile(d.dataset.drop, f);
  });
  document.getElementById("add-parcel-card").addEventListener("click", () => {
    const next = addParcel();
    const card = next && document.querySelector('[data-card="' + next + '"]');
    if (card) card.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
  });
  document.getElementById("reset-upload").addEventListener("click", resetFarm);
  document.getElementById("load-sample").addEventListener("click", () => {
    if (FARM.crop !== CASE_MODE) saveFarm();
    FARM.crop = CASE_MODE;
    setParcels(EXAMPLE_FARM.parcels);
    state.values = {};
    state.slots = {};
    state.files = {};
    PARCELS.forEach((pc) => {
      state.values[pc.id] = caseValues(pc.id, CASE_MODE);
      state.slots[pc.id] = "done";
      state.files[pc.id] = { name: pname(pc.id).replace(" ", "") + "_" + CASES[pc.id].crop + "_토양검정서.pdf" };
    });
    // 데모일 때만 주문서에 예시 받는 곳을 채운다(이미 입력한 값은 두고).
    if (!orderStore.draft?.name) {
      orderStore.draft = {
        name: "데모 농가",
        phone: "010-1234-5678",
        address: "경기도 수원시",
        date: isoDay(3),
        memo: "",
        method: "",
      };
      saveOrderStore();
    }
    saveFarm();
    saveValues();
    syncFarmFields();
    renderParcelEditor();
    buildInputs();
    renderAll();
  });
  document.getElementById("inputs-card").addEventListener("input", function (e) {
    var t = e.target;
    if (!t.matches("input[data-k]")) return;
    const value = t.valueAsNumber;
    state.values[t.dataset.p][t.dataset.k] = t.validity.valid && present(value) ? value : null;
    saveValues();
    renderAll();
  });
  document.getElementById("reset-values").addEventListener("click", function () {
    PARCELS.forEach(function (pc) {
      state.values[pc.id] = caseValues(pc.id, FARM.crop);
    });
    saveValues();
    buildInputs();
    renderAll();
  });

  /* ---------- 대리 신청 화면의 필지 목록 (지역 · 필지 · 면적 · 작물) ---------- */
  var placeEl = document.getElementById("farm-place");
  var provinceEl = document.getElementById("province");
  var listEl = document.getElementById("parcel-list");

  function renderParcelEditor() {
    var only = PARCELS.length <= 1;
    listEl.innerHTML =
      PARCELS.map(function (pc) {
        return (
          '<div class="parcel"><b>' +
          pname(pc.id) +
          '</b><input id="area-' +
          pc.id +
          '" type="number" inputmode="numeric" min="0" step="1" value="' +
          sqm(pc) +
          '" data-area="' +
          pc.id +
          '" aria-label="' +
          pname(pc.id) +
          ' 면적(㎡)"><span class="pyeong">㎡</span><select data-crop-select="' +
          pc.id +
          '" aria-label="' +
          pname(pc.id) +
          ' 작물">' +
          crops
            .map(
              (c) => "<option" + (c === caseCrop(pc.id) ? " selected" : "") + ">" + c + "</option>",
            )
            .join("") +
          '</select><button type="button" data-remove="' +
          pc.id +
          '" aria-label="' +
          pname(pc.id) +
          ' 빼기"' +
          (only ? " disabled" : "") +
          ">×</button></div>"
        );
      }).join("") +
      (PARCELS.length < PARCEL_IDS.length
        ? '<button class="btn btn-ghost btn-sm" type="button" id="add-parcel">+ 필지 추가</button>'
        : "");
  }
  function syncFarmFields() {
    provinceEl.replaceChildren(...Object.keys(DISTRICTS).map((x) => new Option(x, x)));
    provinceEl.value = FARM.province;
    const districts = DISTRICTS[FARM.province];
    placeEl.replaceChildren(
      ...Array.from(new Set([...districts, FARM.place]))
        .filter(Boolean)
        .map((x) => new Option(x, x)),
    );
    placeEl.value = FARM.place;
  }
  function parcelsChanged() {
    saveFarm();
    saveValues();
    renderParcelEditor();
    buildInputs();
    renderAll();
  }

  provinceEl.addEventListener("change", function () {
    FARM.province = provinceEl.value;
    FARM.place = DISTRICTS[FARM.province][0];
    syncFarmFields();
    saveFarm();
    renderAll();
  });
  placeEl.addEventListener("change", function () {
    FARM.place = placeEl.value;
    saveFarm();
    renderAll();
  });
  listEl.addEventListener("input", function (e) {
    var id = e.target.getAttribute("data-area");
    if (!id) return;
    setArea(id, e.target.value);
    renderSlots();
  });
  listEl.addEventListener("change", function (e) {
    const id = e.target.getAttribute("data-crop-select");
    if (id) setCrop(id, e.target.value);
  });
  listEl.addEventListener("click", function (e) {
    var rm = e.target.closest("[data-remove]");
    if (rm) {
      removeParcel(rm.getAttribute("data-remove"));
      return;
    }
    if (e.target.closest("#add-parcel")) {
      const next = addParcel();
      var input = next && document.getElementById("area-" + next);
      if (input) input.focus();
    }
  });
  document.getElementById("reset-farm").addEventListener("click", resetFarm);
  document.getElementById("to-result").addEventListener("click", function () {
    location.hash = "result";
  });

  /* ---------- Routing ---------- */
  function route(event) {
    var h = decodeURIComponent(location.hash.slice(1));
    var view = ROUTES.indexOf(h) >= 0 ? h : "landing";
    each("[data-view]", function (el) {
      el.hidden = el.getAttribute("data-view") !== view;
    });
    document.getElementById("stepper-bar").hidden = !(view in STEP_OF);
    earthRoute(view);
    var idx = view in STEP_OF ? STEP_OF[view] : -1;
    each("#stepper li", function (li) {
      var i = STEPS.indexOf(li.getAttribute("data-step"));
      li.classList.toggle("current", i === idx);
      li.classList.toggle("done", i < idx);
      if (i === idx) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    if (view === "landing" && h) {
      var target = document.getElementById(h);
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    if (event && view !== "landing") {
      var heading = document.querySelector('[data-view="' + view + '"] h1');
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  window.addEventListener("hashchange", route);

  initEarth();
  syncFarmFields();
  renderParcelEditor();
  buildInputs();
  renderAll();
  route();
})();
