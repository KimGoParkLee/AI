(function () {
  var C = EarthmatchCore; // earthmatch-core.js: 계산·검증·저장값 정리(DOM 없는 순수 함수)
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
  var DISTRICTS = C.DISTRICTS;
  // 적정 범위 자료가 있는 세 작물만 고를 수 있다. 작물마다 판정 기준이 다르다(measurements).
  var crops = C.crops;
  const CASE_MODE = C.CASE_MODE;
  const MIXED = C.MIXED;
  const M2_PER_PYEONG = C.M2_PER_PYEONG;
  const CASES = C.CASES;
  const LETTUCE = C.LETTUCE;
  const COMPONENTS = C.COMPONENTS;
  const STANDARD = C.STANDARD;
  const SOURCES = C.SOURCES;
  const priceFields = C.priceFields;
  const { present, sqm, measurements, seasonalPlan, packCount, status, word, fmt, formatKg, rangeText, sum, validPrice, parseTextReport, readCropArea } = C;
  var PARCEL_IDS = C.PARCEL_IDS; // 필지는 최대 6개
  const FIELD_MAX = C.FIELD_MAX; // 이름·연락처·주소·요청 사항 길이 한도(입력칸 maxlength와 검증 공용)

  // 작물은 필지마다 따로 정한다. FARM.crop은 '데모(CASE_MODE)'인지 '내 농가(MIXED)'인지만 나타낸다.
  function caseCrop(id, target = FARM.crop) {
    if (target === CASE_MODE) return CASES[id]?.crop || "상추";
    if (target === MIXED) return PARCELS.find((p) => p.id === id)?.crop || "상추";
    return target;
  }
  function cropsLabel() {
    return [...new Set(PARCELS.map((p) => caseCrop(p.id)))].join("·");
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
      c.date.replace(/-/g, ".")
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
  // 처방에 필요한 값이 모자라면 읽은 개수와 빠진 항목을 알려 주고 입력 칸으로 가는 버튼을 붙인다.
  function missingNote(pc) {
    const m = C.missingRequired(caseCrop(pc.id), state.values[pc.id]);
    if (!m) return "";
    return (
      '<p class="fine missing-note">' +
      m.total +
      "개 중 " +
      m.read +
      "개를 읽었습니다. 빠진 항목: " +
      m.missing.map((x) => x.name).join(", ") +
      '</p><button class="btn btn-ghost btn-sm" type="button" data-fill-missing="' +
      pc.id +
      '">빠진 수치 입력하기</button>'
    );
  }
  // 처방: 성분마다 '줄이세요 / 그대로 / 늘리세요'와 보낼 포대 수만 크게.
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
          (state.slots[pc.id] === "done" && missingNote(pc)
            ? '<p class="big-line">처방에 필요한 수치가 모자랍니다.</p>' + missingNote(pc)
            : '<p class="big-line">처방서를 올리면 처방이 나옵니다.</p>') +
          "</article>"
        );
      if (!(sqm(pc) > 0))
        return (
          '<article class="senior-card">' + head + '<p class="big-line">면적을 입력해 주세요</p></article>'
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
      const packOk = validPrice(PACK_FIELD, prices.newKg);
      return (
        '<article class="senior-card">' +
        head +
        '<div class="dos">' +
        rows +
        '</div><p class="bags-line">이 필지에 보낼 맞춤 비료 <b>' +
        (packOk ? formatKg(prices.newKg) + "kg " + packCount(plan.kg, prices.newKg) + "포대" : "포 무게를 확인해 주세요") +
        "</b></p></article>"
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

  var MY_KEY = "earthmatch-my-parcels";

  function validValues(o) {
    if (FARM.crop !== "마늘") return o && typeof o === "object" && !Array.isArray(o);
    return (
      o &&
      NUTRIENTS.every(function (n) {
        return typeof o[n.key] === "number" && isFinite(o[n.key]);
      })
    );
  }
  /* ---------- 저장소 (실패해도 앱은 계속 동작한다) ---------- */
  var storageBanner = null;
  // 저장하지 못했을 때 화면 맨 위에 한 번만 알린다.
  function notifySaveFail() {
    if (storageBanner || !document.body) return;
    storageBanner = document.createElement("p");
    storageBanner.className = "storage-banner";
    storageBanner.setAttribute("role", "alert");
    storageBanner.setAttribute("data-storage-banner", "");
    storageBanner.textContent =
      "저장하지 못했습니다. 브라우저 저장 공간이 가득 찼거나 쓸 수 없습니다. 지금 입력한 내용은 이 창을 닫으면 사라질 수 있습니다.";
    document.body.insertBefore(storageBanner, document.body.firstChild);
  }
  function loadRaw(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  // 저장에 성공하면 true. quiet이 아니면 실패를 배너로 알린다.
  function saveJSON(key, o, quiet) {
    try {
      localStorage.setItem(key, JSON.stringify(o));
      return true;
    } catch {
      if (!quiet) notifySaveFail();
      return false;
    }
  }
  function clearKey(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
  // 저장값을 읽어 정리한다. 깨진 원본이 버려질 때는 '<key>.bak'에 한 번만 백업한다.
  function loadClean(key, sanitize) {
    var raw = loadRaw(key);
    var rep = { dropped: 0 };
    if (raw === null) return sanitize(null, rep);
    var parsed = null;
    var broken = false;
    try {
      parsed = JSON.parse(raw);
    } catch {
      broken = true;
    }
    var out = sanitize(broken ? null : parsed, rep);
    if ((broken || rep.dropped) && loadRaw(key + ".bak") === null) {
      try {
        localStorage.setItem(key + ".bak", raw);
      } catch {}
    }
    return out;
  }
  function cleanFarm(x, rep) {
    return C.sanitizeFarm(x, rep, EXAMPLE_FARM.province);
  }
  function valuesKey() {
    return FARM.crop === "마늘" ? STORE_KEY : "earthmatch-report-v3-" + FARM.crop;
  }
  function saveValues() {
    if (staleFarm) return false; // 다른 탭이 바꾼 농가를 이 탭의 옛 값으로 덮지 않는다
    return saveJSON(valuesKey(), state.values);
  }
  function saveFarm() {
    if (staleFarm) return false;
    var ok = true;
    if (FARM.crop !== CASE_MODE)
      ok = saveJSON(MY_KEY, {
        crop: FARM.crop,
        parcels: PARCELS,
        province: FARM.province,
        place: FARM.place,
      });
    return saveJSON(FARM_KEY, {
      province: FARM.province,
      place: FARM.place,
      crop: FARM.crop,
      parcels: PARCELS,
    }) && ok;
  }

  function setParcels(list) {
    PARCELS.length = 0;
    list.forEach(function (p) {
      const item = { id: p.id, area: p.area, crop: crops.includes(p.crop) ? p.crop : "상추" };
      if (p.cropSet === true) item.cropSet = true; // 사용자가 직접 고른(또는 신청에서 온) 작물
      PARCELS.push(item);
    });
  }

  (function initFarm() {
    var f = loadClean(FARM_KEY, cleanFarm);
    loadClean(MY_KEY, cleanFarm); // 손상된 '내 농가' 원본도 미리 백업해 둔다
    if (f) {
      FARM.province = f.province;
      FARM.place = f.place;
      FARM.crop = f.crop;
      setParcels(f.parcels);
    } else setParcels([{ id: "A", area: 0, crop: "상추" }]);
  })();

  var state = { values: {}, slots: {}, files: {}, errors: {} };
  var staleFarm = false; // 다른 탭이 농가를 바꿨는데 이 탭이 입력 중이라 다시 불러오지 못한 상태
  function loadValuesState() {
    state.values = {};
    state.slots = {};
    state.files = {};
    var saved = loadClean(valuesKey(), C.sanitizeValues);
    PARCELS.forEach(function (pc) {
      state.values[pc.id] = saved[pc.id]
        ? saved[pc.id]
        : FARM.crop === CASE_MODE
          ? caseValues(pc.id, CASE_MODE)
          : {};
      const hasSaved = Boolean(saved[pc.id] && Object.keys(saved[pc.id]).length);
      state.slots[pc.id] = hasSaved ? "done" : "empty";
      if (hasSaved) state.files[pc.id] = { name: state.values[pc.id]._fileName || "저장한 검정값" };
    });
  }
  loadValuesState();
  // 예시 값(데모 버튼, PDF·사진의 예시 채움)이 하나라도 있으면 true
  function isDemo() {
    return (
      FARM.crop === CASE_MODE ||
      PARCELS.some(function (pc) {
        return state.values[pc.id] && state.values[pc.id]._demo;
      })
    );
  }
  // 예시 값으로 계산하는 필지 id(데모 버튼이면 전부, 아니면 PDF·사진 예시가 들어간 필지)
  function demoIds() {
    return PARCELS.filter((pc) => FARM.crop === CASE_MODE || (state.values[pc.id] && state.values[pc.id]._demo)).map((pc) => pc.id);
  }
  function readingsOf(vals) {
    var out = {};
    C.READING_KEYS.forEach(function (k) {
      if (vals && C.validReading(k, vals[k])) out[k] = vals[k];
    });
    return out;
  }
  function hasReadings(vals) {
    return Object.keys(readingsOf(vals)).length > 0;
  }

  function farmName() {
    return FARM.province + " " + (FARM.place || "우리") + " " + cropsLabel() + " 농가";
  }
  /* ---------- Helpers ---------- */
  /* ---------- Helpers ---------- */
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
  const PACK_FIELD = priceFields.find((f) => f.key === "newKg");
  const costPerKg = () => C.costPerKg(prices);
  const priceKey = "earthmatch-prices-v2";
  const prices = loadClean(priceKey, C.sanitizePrices);
  // 무료 대리검정 신청 기록. 신청 하나에 진행 단계 하나(stage 0~3).
  // 쓰기 직전에 저장소를 다시 읽어 그 변경만 적용한다(다른 탭의 변경을 덮거나 지운 것을 되살리지 않도록).
  const requestKey = "earthmatch-requests-v3";
  const requests = loadClean(requestKey, C.sanitizeRequests);
  const last = (xs) => xs[xs.length - 1]; // Array.prototype.at 대신(구형 브라우저)
  let request = last(requests);
  let editingNo = null; // 수정 중인 신청 번호
  let currentView = "landing";
  let pendingFocus = null; // '빠진 수치 입력하기'로 가는 필지
  let requestLock = false;
  let orderLock = false;
  function adoptRequests(list) {
    const keep = request && request.no;
    requests.length = 0;
    list.forEach((r) => requests.push(r));
    request = requests.find((r) => r.no === keep) || last(requests);
  }
  // change(list)가 false를 돌려주면 저장하지 않는다. 저장에 실패하면 메모리도 바꾸지 않는다.
  function mutateRequests(change) {
    const fresh = loadClean(requestKey, C.sanitizeRequests);
    if (change(fresh) === false) {
      adoptRequests(fresh);
      return { ok: true, changed: false };
    }
    if (!saveJSON(requestKey, fresh, true)) return { ok: false };
    adoptRequests(fresh);
    return { ok: true, changed: true };
  }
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
  // 같은 필지에 표준시비량대로 줄 때와 검정 처방대로 줄 때의 성분량·비료값(단비 기준)을 비교한다.
  // 면적이 0이거나 포가 0개인 필지는 주문에서 뺀다.
  function quote(scope) {
    // 첫 화면의 예시 숫자는 내가 바꾼 가격과 상관없이 기본 가격(농협 판매가) 기준이다.
    const fixed = scope === "hero" || scope === "example";
    return C.computeQuote(rowsFor(scope), fixed ? C.defaultPrices() : prices);
  }
  function difference(q) {
    const delta = q.saved; // 화면에 보이는 두 금액(표준시비량 값, 결제 금액)의 차
    return delta === 0
      ? "비료값 차이 없음"
      : money(Math.abs(delta)) + (delta > 0 ? " 절감" : " 더 듦");
  }
  function barChart(q) {
    const max = Math.max(q.oldTotal, q.orderTotal, 1);
    return [
      ["표준시비량대로", q.oldTotal],
      ["검정 처방대로", q.orderTotal],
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
      q.items.map((p) => esc(p.name)).join("·") +
      (q.skipped.length ? " · 검정값이나 면적이 없어 제외 " + q.skippedNames.map(esc).join("·") : "") +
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
  // 산정 근거: 이 견적에 쓴 식과 가격의 출처. 링크는 새 창으로 연다.
  function sourceList(q) {
    const items = (q.sources || [])
      .concat(["price"])
      .map((key) => SOURCES.find((s) => s.key === key))
      .filter(Boolean);
    return (
      '<h3>산정 근거</h3><ul class="source-list">' +
      items
        .map(
          (s) =>
            "<li>" +
            esc(s.text) +
            (s.href
              ? ' <a href="' + esc(s.href) + '" target="_blank" rel="noopener">원문 열기 (새 창)</a>'
              : "") +
            "</li>",
        )
        .join("") +
      "</ul>"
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
      line(n.html, q.std[i], q.rec[i], q.componentSaved[i]),
    ).join("");
    const total = line(
      "합계",
      sum(q.std),
      sum(q.rec),
      q.saved,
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
      "</div>" +
      sourceList(q)
    );
  }
  /* ---------- 처방 요약 · 주문서 · 결제 완료 ---------- */
  // 처방 요약: 숫자는 '아끼는 돈' 하나만 크게, 나머지는 막대 두 개로.
  function renderRxHero() {
    const q = quote("farm");
    if (!q) return '<p class="big-line">처방서를 올리면 필지별 처방이 나옵니다.</p>';
    const stdKg = sum(q.std);
    const recKg = sum(q.rec);
    const saved = q.saved;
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
      return C.pricesValid(prices)
        ? '<p class="pending">처방할 수 있는 필지가 없습니다. <a href="#upload">검정서 올리기</a>에서 검정값과 면적을 먼저 입력해 주세요.</p>'
        : '<p class="pending">비료 가격과 포 무게를 확인해 주세요. <a href="#prescription">처방 화면</a>의 ‘내 구매가로 다시 계산’에서 고칠 수 있습니다.</p>';
    const rows = q.items
      .map(
        (r) =>
          '<tr role="row"><th scope="row" role="rowheader">' +
          esc(r.name) +
          ' <span class="unit">' +
          esc(r.crop) +
          " · " +
          fmt(sqm(r), 0) +
          '㎡</span></th><td role="cell" data-label="들어가는 성분">' +
          mixList(
            r.plan.rates.map((x) => (x * sqm(r)) / 1000),
            STANDARD[r.crop].rates.map((x) => (x * sqm(r)) / 1000),
          ) +
          '</td><td role="cell" data-label="맞춤 비료 ' + formatKg(q.packKg) + 'kg">' +
          r.bags +
          '포 <span class="unit">(' +
          formatKg(r.kg) +
          'kg)</span></td><td role="cell" data-label="금액">' +
          money(r.price) +
          "</td></tr>",
      )
      .join("");
    return (
      '<div class="table-scroll" tabindex="0" role="region" aria-label="주문 상품 표"><table class="order-table" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader">필지</th><th role="columnheader">들어가는 성분</th><th role="columnheader">맞춤 비료 ' +
      formatKg(q.packKg) +
      'kg</th><th role="columnheader">금액</th></tr></thead><tbody role="rowgroup">' +
      rows +
      '</tbody><tfoot role="rowgroup"><tr role="row"><th scope="row" role="rowheader">합계</th><td role="cell" data-label="들어가는 성분">' +
      mixList(q.rec, q.std) +
      '</td><td role="cell" data-label="맞춤 비료 ' + formatKg(q.packKg) + 'kg">' +
      q.bags +
      '포</td><td role="cell" data-label="금액">' +
      money(q.orderTotal) +
      '</td></tr></tfoot></table></div><dl class="order-total"><div><dt>상품 금액</dt><dd>' +
      money(q.orderTotal) +
      '</dd></div><div><dt>배합비</dt><dd>0원</dd></div><div><dt>배송비</dt><dd>0원</dd></div><div class="grand"><dt>결제 금액</dt><dd>' +
      money(q.orderTotal) +
      "</dd></div></dl>" +
      (q.skipped.length
        ? '<p class="fine">검정값이나 면적이 없어 주문에서 빠진 필지: ' + esc(q.skippedNames.join("·")) + "</p>"
        : "")
    );
  }
  const ORDER_KEY = "earthmatch-order-v1";
  let orderStore = loadClean(ORDER_KEY, C.sanitizeOrderStore);
  // 예전 저장본은 마지막 주문 하나만 있다. 목록에 합치고 번호가 같은 것은 하나로 한다.
  function normalizeOrders(s) {
    const list = s.history.slice();
    if (s.last && !list.some((o) => o.no === s.last.no)) list.unshift(s.last);
    s.history = list;
    return s;
  }
  // 쓰기 직전에 저장소를 다시 읽어 그 변경만 적용한다. 저장에 실패하면 메모리를 바꾸지 않는다.
  function mutateOrders(change, quiet) {
    const fresh = loadClean(ORDER_KEY, C.sanitizeOrderStore);
    if (change(fresh) === false) {
      orderStore = fresh;
      return { ok: true, changed: false };
    }
    if (!saveJSON(ORDER_KEY, fresh, quiet)) return { ok: false };
    orderStore = fresh;
    return { ok: true, changed: true };
  }
  function pickLast(s) {
    const list = s.history;
    const cur = s.last && list.find((o) => o.no === s.last.no);
    if (cur && !cur.cancelled) return cur;
    return list.find((o) => !o.cancelled) || null;
  }
  function isoDay(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return C.isoDate(d);
  }
  // 희망 도착일의 마지막 날: 오늘부터 1년 뒤
  function maxArrival() {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return C.isoDate(d);
  }
  // 주문서: 입력값은 이 기기(localStorage)에만 저장한다. 결제는 실제로 일어나지 않는다.
  const DEMO_DRAFT_NAME = "데모 농가";
  const demoDraft = () => ({ name: DEMO_DRAFT_NAME, phone: "010-1234-5678", address: "경기도 수원시", date: isoDay(3), memo: "", method: "" });
  const ORDER_FIELDS = ["name", "phone", "address", "date", "memo"];
  const byId = (id) => document.getElementById(id);
  function readOrderForm() {
    const d = {};
    ORDER_FIELDS.forEach((k) => (d[k] = byId("ord-" + k).value.trim()));
    d.method = document.querySelector('#order-form input[name="method"]:checked')?.value || "";
    return d;
  }
  function fillOrderForm() {
    const demo = FARM.crop === CASE_MODE;
    // 예전에 초안으로 저장된 데모 기본값은 내 농가 모드에서 비운다.
    if (!demo && orderStore.draft && orderStore.draft.name === DEMO_DRAFT_NAME) {
      mutateOrders((s) => {
        s.draft = {};
      });
    }
    // 데모 기본값은 데모 중에만 보여 주고 저장하지 않는다.
    const d = demo && !orderStore.draft?.name ? demoDraft() : orderStore.draft || {};
    byId("ord-date").min = isoDay(1);
    byId("ord-date").max = maxArrival();
    ORDER_FIELDS.forEach((k) => {
      byId("ord-" + k).value = typeof d[k] === "string" ? d[k] : "";
    });
    each('#order-form input[name="method"]', (r) => (r.checked = r.value === d.method));
    checkOrder();
  }
  function orderProblems(d) {
    const p = [];
    if (!quote("farm")) p.push("주문할 처방");
    if (!d.name || d.name.length > FIELD_MAX.name) p.push("받는 분");
    if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(d.phone) || d.phone.length > FIELD_MAX.phone) p.push("연락처");
    if (!d.address || d.address.length > FIELD_MAX.address) p.push("배송지");
    if (d.memo.length > FIELD_MAX.memo) p.push("요청 사항");
    if (!C.isRealDate(d.date) || d.date < isoDay(1) || d.date > maxArrival()) p.push("희망 도착일");
    if (!d.method) p.push("결제 수단");
    if (!byId("ord-agree").checked) p.push("확인 체크");
    return p;
  }
  function checkOrder() {
    const p = orderProblems(readOrderForm());
    const button = byId("pay-button");
    button.disabled = p.length > 0;
    button.textContent = "결제하기";
    byId("order-status").textContent = p.length ? "남은 항목: " + p.join(", ") : "";
  }
  function onOrderInput() {
    if (FARM.crop !== CASE_MODE)
      mutateOrders((s) => {
        s.draft = readOrderForm();
      });
    checkOrder();
  }
  byId("order-form").addEventListener("input", onOrderInput);
  byId("order-form").addEventListener("change", onOrderInput);
  byId("order-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (orderLock) return;
    const d = readOrderForm();
    if (orderProblems(d).length) return;
    const q = quote("farm");
    if (!q) return;
    orderLock = true;
    const demo = isDemo();
    const demoSet = demoIds();
    let order = null;
    const result = mutateOrders((s) => {
      normalizeOrders(s);
      order = {
        no: C.makeNo("EM-" + isoDay(0).replace(/-/g, ""), s.history.map((o) => o.no)),
        total: q.orderTotal,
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
          price: r.price,
          packKg: r.packKg,
          ...(demoSet.indexOf(r.id) >= 0 ? { demo: true } : {}),
        })),
        paidAt: new Date().toISOString(),
      };
      if (demo) order.demo = true;
      s.last = order;
      s.history = [order, ...s.history];
      if (FARM.crop !== CASE_MODE) s.draft = d;
    }, true);
    if (!result.ok) {
      orderLock = false;
      byId("order-status").textContent =
        "저장하지 못했습니다. 브라우저 저장 공간을 확인한 뒤 다시 눌러 주세요. 결제는 되지 않았습니다.";
      return;
    }
    byId("ord-agree").checked = false;
    checkOrder();
    document.querySelector('[data-render="paid"]').innerHTML = renderPaid();
    location.hash = "paid";
  });
  // 이 기기에서 결제한 주문 목록(최근 것부터). 예전 저장본은 마지막 주문 하나만 있다.
  function orderHistory() {
    return normalizeOrders({ history: orderStore.history.slice(), last: orderStore.last }).history;
  }
  const DEMO_WARNING = "예시 값으로 계산했습니다. 내 밭의 검정값이 아닙니다.";
  // 일부 필지만 예시면 그 필지 이름을 밝히고, 전부 예시면 기존 문구를 쓴다. names는 이미 esc된 이름들이다.
  const demoText = (names, total) => (names.length && names.length < total ? names.join("·") + "는 " : "") + DEMO_WARNING;
  const demoNote = (o) => {
    const flagged = o && o.items ? o.items.filter((i) => i.demo) : [];
    const names = flagged.length && flagged.length < o.items.length ? flagged.map(itemName) : [];
    return '<p class="demo-warn" role="note">' + demoText(names, names.length + 1) + "</p>";
  };
  function renderOrders() {
    const list = orderHistory();
    if (!list.length)
      return '<p class="pending">아직 결제한 주문이 없습니다. <a href="#upload">검정서 올리기</a>부터 시작해 주세요.</p>';
    const today = isoDay(0);
    return (
      '<ul class="order-history">' +
      list
        .map((o, i) => {
          const dated = C.isRealDate(o.date);
          const arrived = dated && o.date <= today;
          const paid = o.paidAt ? new Date(o.paidAt) : null;
          const bags = o.items.reduce((s, r) => s + r.bags, 0);
          const stateText = o.cancelled ? "주문 취소" : arrived ? "배송 완료" : "배송 준비 중";
          const canCancel = !o.cancelled && dated && o.date > today;
          const canDelete = o.cancelled || arrived;
          return (
            "<li>" +
            (o.demo ? demoNote(o) : "") +
            '<details class="order-card"' +
            (i === 0 ? " open" : "") +
            '><summary><span class="order-no">' +
            esc(o.no) +
            '</span><span class="order-state ' +
            (o.cancelled ? "" : arrived ? "done" : "ready") +
            '">' +
            stateText +
            '</span><span class="order-sum">' +
            o.items.map((r) => itemName(r) + " " + esc(r.crop)).join(" · ") +
            " · " +
            bags +
            "포</span><b>" +
            money(o.total) +
            '</b></summary><dl class="paid-meta"><div><dt>결제일</dt><dd>' +
            (paid && !isNaN(paid) ? paid.getMonth() + 1 + "월 " + paid.getDate() + "일" : "–") +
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
                  "<small>" +
                  formatKg(r.packKg || 10) +
                  "kg × " +
                  r.bags +
                  "포</small></span><b>" +
                  money(r.price) +
                  "</b></li>",
              )
              .join("") +
            '</ul><p class="fine">배송지 · ' +
            esc(o.address) +
            (o.memo ? " · " + esc(o.memo) : "") +
            "</p>" +
            (canCancel || canDelete
              ? '<div class="req-actions">' +
                (canCancel
                  ? '<button class="btn btn-ghost btn-sm" type="button" data-cancel-order="' + esc(o.no) + '">주문 취소</button>'
                  : "") +
                (canDelete
                  ? '<button class="btn btn-text btn-sm" type="button" data-delete-order="' + esc(o.no) + '">기록 지우기</button>'
                  : "") +
                "</div>"
              : "") +
            "</details></li>"
          );
        })
        .join("") +
      '</ul><p class="demo-note">데모 화면입니다. 실제로 결제되거나 주문이 전송되지 않았습니다.</p>'
    );
  }
  // 주문에 저장한 필지 이름. 예전 주문은 A·B 글자만 있어 순서로 바꿔 보여 준다.
  function itemName(r) {
    return esc(r.name || "필지 " + (PARCEL_IDS.indexOf(r.id) + 1));
  }
  function koreanDate(iso) {
    if (!C.isRealDate(iso)) return "–";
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
      (o.demo ? demoNote(o) : "") +
      '<dl class="paid-meta"><div><dt>주문번호</dt><dd>' +
      esc(o.no) +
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
            "<small>" +
            formatKg(r.packKg || 10) +
            "kg × " +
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
    const demo = isDemo();
    const names = demoIds().map((id) => pname(id));
    each("[data-demo-warn]", (el) => {
      el.hidden = !demo;
      el.textContent = demoText(names, PARCELS.length);
    });
    document.getElementById("last-request").hidden = !request;
    document.querySelector('[data-view="prescription"] a[href="#order"]').hidden = !quote("farm");
    checkOrder();
  }
  function receiptPlan(p) {
    return seasonalPlan(p, p.report || {}, (p.crop || caseCrop(p.id, request.crop)));
  }
  function requestDate(r) {
    const d = new Date(r.createdAt);
    return isNaN(d) ? "신청일을 알 수 없음" : d.getMonth() + 1 + "월 " + d.getDate() + "일 신청";
  }
  function requestCard(r) {
    const st = stageOf(r);
    const cancelled = r.cancelled === true;
    const arrived = !cancelled && st === stages.length - 1;
    const no = esc(r.no);
    const editing = editingNo === r.no && !cancelled && !arrived;
    return (
      '<article class="req-card' +
      (arrived ? " arrived" : "") +
      '" data-no="' +
      no +
      '"><header class="req-head"><span class="req-date">' +
      requestDate(r) +
      '</span><span class="req-state' +
      (arrived ? " done" : "") +
      '">' +
      (cancelled ? "취소됨" : stages[st]) +
      '</span></header><p class="req-now">' +
      (cancelled ? "취소한 신청입니다. 필요하면 새로 신청해 주세요." : directions[st]) +
      "</p>" +
      (cancelled
        ? ""
        : '<ol class="timeline">' +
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
          "</ol>") +
      (arrived || cancelled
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
      no +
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
      (editing
        ? '<form class="farm-fields" data-edit-form novalidate><label class="field">신청인 이름<input data-edit-name autocomplete="name" maxlength="' + FIELD_MAX.name + '" value="' +
          esc(r.name) +
          '" aria-label="신청인 이름"></label><label class="field">연락처<input data-edit-phone type="tel" inputmode="tel" autocomplete="tel" maxlength="' + FIELD_MAX.phone + '" value="' +
          esc(r.phone) +
          '" aria-label="연락처"></label><p class="fine" data-edit-status role="status"></p><div class="req-actions"><button class="btn btn-primary btn-sm" type="submit" data-save-edit>저장</button><button class="btn btn-text btn-sm" type="button" data-cancel-edit>그만두기</button></div></form>'
        : "") +
      '<div class="req-actions">' +
      (arrived
        ? '<button class="btn btn-primary btn-lg" type="button" data-to-upload>처방서로 추천 받기 →</button>'
        : cancelled
          ? ""
          : '<button class="btn btn-ghost btn-sm" type="button" data-demo-next>데모: 다음 단계로</button>') +
      (!arrived && !cancelled
        ? '<button class="btn btn-ghost btn-sm" type="button" data-edit-req>신청 정보 고치기</button><button class="btn btn-text btn-sm" type="button" data-cancel-req>신청 취소</button>'
        : '<button class="btn btn-text btn-sm" type="button" data-delete-req>기록 지우기</button>') +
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
    const r = last(requests);
    if (!r || r.cancelled) {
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
      esc(r.no) +
      "</dd></div><div><dt>신청한 필지</dt><dd>" +
      r.parcels.map((p) => pname(p.id, r.parcels) + " " + esc(p.crop)).join(", ") +
      '</dd></div></dl><p class="demo-note">데모 화면입니다. 실제로 신청이 전송되거나 전화가 가지 않습니다.</p><div class="actions"><a class="btn btn-text" href="#top">← 처음으로</a><a class="btn btn-primary btn-lg" href="#progress">신청 내역 보기</a></div>';
  }
  function earthRoute(view) {
    if (view === "agency" && FARM.crop === CASE_MODE) leaveDemo();
    if (view === "agency") {
      requestLock = false;
      renderParcelEditor();
    }
    if (view === "order") {
      orderLock = false;
      fillOrderForm();
    }
    if (view === "orders") document.querySelector('[data-render="orders"]').innerHTML = renderOrders();
    if (view === "paid") document.querySelector('[data-render="paid"]').innerHTML = renderPaid();
    if (view === "progress") renderReceipt();
    if (view === "applied") renderApplied();
  }
  // 값이 범위를 벗어나면 입력칸에 aria-invalid와 안내 문구를 붙인다.
  function markInvalid(input, bad, message) {
    input.setAttribute("aria-invalid", String(bad));
    const host = input.closest("label") || input.parentElement;
    let note = host.querySelector(".field-msg");
    if (bad) {
      if (!note) {
        note = document.createElement("small");
        note.className = "field-msg";
        note.id = (input.id || "f" + Math.random().toString(36).slice(2, 8)) + "-msg";
        host.appendChild(note);
      }
      note.textContent = message;
      input.setAttribute("aria-describedby", note.id);
    } else if (note) {
      note.remove();
      input.removeAttribute("aria-describedby");
    }
  }
  // 다시 그려도 입력 중이던 칸의 포커스와 커서를 되돌린다.
  function keepFocus(fn) {
    const a = document.activeElement;
    const id = a && a.id;
    const start = a && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
    fn();
    const b = id && document.getElementById(id);
    if (b && b !== document.activeElement) {
      b.focus();
      if (start && typeof b.setSelectionRange === "function") {
        try {
          b.setSelectionRange(start[0], start[1]);
        } catch {}
      }
    }
  }
  function clearOrderForm() {
    ORDER_FIELDS.forEach((k) => (byId("ord-" + k).value = ""));
    each('#order-form input[name="method"]', (r) => (r.checked = false));
    byId("ord-agree").checked = false;
    checkOrder();
  }
  // 이 탭에서 사람이 입력 중이거나 파일을 읽는 중인가
  function tabBusy() {
    const a = document.activeElement;
    return (
      Object.keys(state.slots).some((id) => state.slots[id] === "reading") ||
      Boolean(a && a.matches && a.matches("input, select, textarea") && a.closest("#slots, #parcel-list, #inputs-card, #season-inputs"))
    );
  }
  function showStaleBanner() {
    staleFarm = true;
    const banner = document.createElement("p");
    banner.className = "storage-banner";
    banner.setAttribute("role", "alert");
    banner.setAttribute("data-stale-banner", "");
    banner.textContent = "다른 탭에서 농가 정보가 바뀌었습니다. 새로고침하기 전에는 이 탭의 입력이 저장되지 않습니다. ";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "새로고침";
    button.addEventListener("click", () => location.reload());
    banner.appendChild(button);
    document.body.insertBefore(banner, document.body.firstChild);
  }
  // 저장소의 농가·검정값으로 이 탭의 화면을 다시 맞춘다(저장은 하지 않는다).
  function reloadFarmFromStorage() {
    const f = loadClean(FARM_KEY, cleanFarm);
    if (f) {
      FARM.province = f.province;
      FARM.place = f.place;
      FARM.crop = f.crop;
      setParcels(f.parcels);
    } else {
      FARM.province = EXAMPLE_FARM.province;
      FARM.place = EXAMPLE_FARM.place;
      FARM.crop = MIXED;
      setParcels([{ id: "A", area: 0, crop: "상추" }]);
    }
    state.errors = {};
    loadValuesState();
    syncFarmFields();
    renderParcelEditor();
    buildInputs();
    renderAll();
  }
  function initEarth() {
    ["name", "phone", "address", "memo"].forEach((k) => byId("ord-" + k).setAttribute("maxlength", String(FIELD_MAX[k])));
    ["name", "phone"].forEach((k) => byId("req-" + k).setAttribute("maxlength", String(FIELD_MAX[k])));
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
      if (requestLock) return;
      const name = document.getElementById("req-name").value.trim();
      const phone = document.getElementById("req-phone").value.trim();
      const problems = [];
      if (PARCELS.some((p) => !(sqm(p) > 0))) problems.push("필지 면적");
      if (!name || name.length > FIELD_MAX.name) problems.push("신청인 이름");
      if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(phone) || phone.length > FIELD_MAX.phone) problems.push("연락처");
      const status = document.getElementById("request-status");
      status.textContent = problems.length ? "확인할 항목: " + problems.join(", ") : "";
      if (problems.length) return;
      requestLock = true;
      let created = null;
      const result = mutateRequests((list) => {
        created = {
          no: C.makeNo("EM-R-" + isoDay(0).replace(/-/g, ""), list.map((r) => r.no)),
          province: FARM.province,
          place: FARM.place,
          name,
          phone,
          stage: 0,
          createdAt: new Date().toISOString(),
          parcels: PARCELS.map((p) => ({ id: p.id, area: p.area, crop: caseCrop(p.id) })),
        };
        list.push(created);
      });
      if (!result.ok) {
        requestLock = false;
        status.textContent = "저장하지 못했습니다. 브라우저 저장 공간을 확인한 뒤 다시 눌러 주세요. 신청은 접수되지 않았습니다.";
        return;
      }
      request = requests.find((r) => r.no === created.no) || request;
      document.getElementById("last-request").hidden = false;
      location.hash = "applied";
    });
    const receipt = document.getElementById("receipt");
    // 신청 하나만 바꾸는 동작: 최신 저장본에서 그 신청만 찾아 바꾼다(없으면 이미 지워진 것).
    function changeRequest(no, change) {
      const result = mutateRequests((list) => {
        const r = list.find((x) => x.no === no);
        if (!r) return false;
        return change(r, list);
      });
      if (!result.ok) {
        notifySaveFail();
        return false;
      }
      return true;
    }
    receipt.addEventListener("submit", (e) => {
      const form = e.target.closest("[data-edit-form]");
      if (!form) return;
      e.preventDefault();
      const card = form.closest("[data-no]");
      const name = form.querySelector("[data-edit-name]").value.trim();
      const phone = form.querySelector("[data-edit-phone]").value.trim();
      const problems = [];
      if (!name || name.length > FIELD_MAX.name) problems.push("신청인 이름");
      if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(phone) || phone.length > FIELD_MAX.phone) problems.push("연락처");
      const out = form.querySelector("[data-edit-status]");
      if (problems.length) {
        out.textContent = "확인할 항목: " + problems.join(", ");
        return;
      }
      if (
        changeRequest(card.dataset.no, (r) => {
          if (r.cancelled || r.stage >= stages.length - 1) return false;
          r.name = name;
          r.phone = phone;
        })
      ) {
        editingNo = null;
        renderReceipt();
      } else out.textContent = "저장하지 못했습니다. 다시 눌러 주세요.";
    });
    receipt.addEventListener("click", (e) => {
      const card = e.target.closest("[data-no]");
      if (!card) return;
      const no = card.dataset.no;
      if (e.target.closest("[data-demo-next]")) {
        changeRequest(no, (r) => {
          if (r.cancelled) return false;
          r.stage = Math.min(stageOf(r) + 1, stages.length - 1);
        });
        renderReceipt();
        return;
      }
      if (e.target.closest("[data-edit-req]")) {
        editingNo = no;
        renderReceipt();
        const first = receipt.querySelector('[data-no="' + CSS.escape(no) + '"] [data-edit-name]');
        if (first) first.focus();
        return;
      }
      if (e.target.closest("[data-cancel-edit]")) {
        editingNo = null;
        renderReceipt();
        return;
      }
      if (e.target.closest("[data-cancel-req]")) {
        if (!confirm("이 신청을 취소할까요? 취소한 신청은 '취소됨'으로 남습니다.")) return;
        changeRequest(no, (r) => {
          if (r.cancelled || stageOf(r) >= stages.length - 1) return false;
          r.cancelled = true;
        });
        if (editingNo === no) editingNo = null;
        renderReceipt();
        return;
      }
      if (e.target.closest("[data-delete-req]")) {
        if (!confirm("이 신청 기록을 지울까요? 되돌릴 수 없습니다.")) return;
        const result = mutateRequests((list) => {
          const i = list.findIndex((x) => x.no === no);
          if (i < 0) return false;
          const r = list[i];
          if (!r.cancelled && stageOf(r) < stages.length - 1) return false;
          list.splice(i, 1);
        });
        if (!result.ok) notifySaveFail();
        updateEarth();
        renderReceipt();
        return;
      }
      // 처방서 올리기: 신청한 필지·작물을 업로드 카드에 그대로 옮긴다.
      if (e.target.closest("[data-to-upload]")) {
        const target = requests.find((r) => r.no === no);
        if (!target) return;
        if (hasUserValues() && !confirm("이미 올린 검정값이 있습니다. 계속하면 지금 올린 검정값이 지워지고 이 신청의 필지로 바뀝니다. 계속할까요?"))
          return;
        request = target;
        FARM.crop = MIXED;
        FARM.province = request.province;
        FARM.place = request.place;
        setParcels(request.parcels.map((p) => ({ ...p, cropSet: true }))); // 신청한 작물은 사용자가 적은 것
        state.values = {};
        state.slots = {};
        state.files = {};
        state.errors = {};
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
    byId("orders-list").addEventListener("click", (e) => {
      const cancel = e.target.closest("[data-cancel-order]");
      const del = e.target.closest("[data-delete-order]");
      if (!cancel && !del) return;
      const no = (cancel || del).dataset[cancel ? "cancelOrder" : "deleteOrder"];
      if (cancel && !confirm("이 주문을 취소할까요? 취소한 주문은 '주문 취소'로 남습니다.")) return;
      if (del && !confirm("이 주문 기록을 지울까요? 되돌릴 수 없습니다.")) return;
      const today = isoDay(0);
      const result = mutateOrders((s) => {
        normalizeOrders(s);
        const o = s.history.find((x) => x.no === no);
        if (!o) return false;
        if (cancel) {
          if (o.cancelled || !C.isRealDate(o.date) || o.date <= today) return false;
          o.cancelled = true;
        } else {
          if (!(o.cancelled || (C.isRealDate(o.date) && o.date <= today))) return false;
          s.history = s.history.filter((x) => x.no !== no);
        }
        s.last = pickLast(s);
      });
      if (!result.ok) notifySaveFail();
      document.querySelector('[data-render="orders"]').innerHTML = renderOrders();
    });
    byId("clear-all").addEventListener("click", () => {
      if (!confirm("이 기기에 저장된 어스매치 기록(신청·주문·검정값·입력한 정보)을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?")) return;
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith("pilji-") || k.startsWith("earthmatch-"))
          .forEach((k) => localStorage.removeItem(k));
      } catch {
        /* 지우지 못해도 화면은 처음으로 돌린다. */
      }
      history.replaceState(null, "", location.pathname + location.search);
      location.reload();
    });
    // 다른 탭에서 신청·주문이 바뀌면 이 탭의 화면도 따라간다.
    window.addEventListener("storage", (e) => {
      const removed = e.key !== null && e.newValue === null; // removeItem
      const cleared = e.key === null; // clear()
      const mine = e.key !== null && (e.key.indexOf("pilji-") === 0 || e.key.indexOf("earthmatch-") === 0);
      // 농가·검정값이 바뀌면 다시 불러온다. 입력 중이면 안내만 하고 그 상태로는 저장하지 않는다.
      if ((cleared || e.key === FARM_KEY || e.key === valuesKey()) && !staleFarm) {
        if (tabBusy()) showStaleBanner();
        else reloadFarmFromStorage();
      }
      if (!cleared && !mine) return;
      if (e.key !== null && e.key !== requestKey && e.key !== ORDER_KEY) return;
      adoptRequests(loadClean(requestKey, C.sanitizeRequests));
      orderStore = loadClean(ORDER_KEY, C.sanitizeOrderStore);
      // 다른 탭에서 기록을 지웠으면 이 탭의 주문서 초안과 폼도 비운다(다시 저장하지 않도록).
      if (cleared || (removed && e.key === ORDER_KEY)) clearOrderForm();
      if (currentView === "progress") renderReceipt();
      if (currentView === "applied") renderApplied();
      if (currentView === "orders") document.querySelector('[data-render="orders"]').innerHTML = renderOrders();
      if (currentView === "paid") document.querySelector('[data-render="paid"]').innerHTML = renderPaid();
      document.getElementById("last-request").hidden = !request;
    });
    document.addEventListener("click", (e) => {
      const button = e.target.closest("[data-fill-missing]");
      if (!button) return;
      pendingFocus = button.dataset.fillMissing;
      if (location.hash === "#result") route();
      else location.hash = "result";
    });
    // 카드 밖에 파일을 놓으면 브라우저가 그 파일을 열어 버린다. 막아 둔다.
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf("Files") >= 0;
    window.addEventListener("dragover", (e) => {
      if (hasFiles(e)) e.preventDefault();
    });
    window.addEventListener("drop", (e) => {
      if (hasFiles(e)) e.preventDefault();
    });
  }
  function renderAll() {
    each("[data-render]", function (el) {
      const name = el.getAttribute("data-render");
      // 주문 내역·결제 완료는 그 화면에 들어갈 때 그린다(입력마다 수백 건을 다시 그리지 않는다).
      if ((name === "orders" || name === "paid") && currentView !== name) return;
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
      el.innerHTML = RENDER[name]();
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
  // 작물과 면적: 처방서에서 읽은 것만 '처방서에서 읽음', 예시 값은 '예시 값', 직접 고친 것은 '직접 입력'.
  function readLine(pc) {
    const vals = state.values[pc.id] || {};
    const example = FARM.crop === CASE_MODE || vals._demo;
    const found = vals._found;
    const tag = (label, got, empty) => {
      const text = example
        ? "예시 값"
        : got === true
          ? "처방서에서 읽음"
          : got === false
            ? empty
              ? "직접 입력해 주세요"
              : label === "작물"
                ? "직접 선택"
                : "직접 입력"
            : "저장한 값";
      return "<span" + (!example && got === false && empty ? ' class="need"' : "") + ">" + label + " · " + text + "</span>";
    };
    return (
      '<p class="pcard-read">' +
      tag("작물", found ? found.crop : undefined, false) +
      tag("면적", found ? found.area : undefined, !(sqm(pc) > 0)) +
      "</p>"
    );
  }
  function refreshReadLine(id) {
    const pc = PARCELS.find((p) => p.id === id);
    const el = document.querySelector('.pcard[data-card="' + id + '"] .pcard-read');
    if (pc && el) el.outerHTML = readLine(pc);
  }
  // 사람이 직접 고친 작물·면적은 '처방서에서 읽음' 표시를 뗀다.
  function unmarkFound(id, key) {
    const vals = state.values[id];
    if (vals && vals._found) vals._found[key] = false;
  }
  // 필지 카드: 면적 · 작물 · 검정서 파일을 한 곳에서 정한다.
  function renderSlots() {
    const only = PARCELS.length <= 1;
    const demo = FARM.crop === CASE_MODE;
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
        const example = demo || vals._demo;
        const line = example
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
          (n || example ? "" : " warn") +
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
      // 작물과 면적: 처방서에서 읽은 것만 '처방서에서 읽음', 예시 값은 '예시 값', 못 읽은 것은 직접 입력.
      let read;
      if (s === "done") {
        read =
          '<div class="pcard-fields"><label class="field">작물<select id="card-crop-' +
          pc.id +
          '" data-crop-select="' +
          pc.id +
          '">' +
          crops
            .map((c) => "<option" + (c === crop ? " selected" : "") + ">" + c + "</option>")
            .join("") +
          '</select></label><label class="field">면적 (㎡)<input id="card-area-' +
          pc.id +
          '" type="number" inputmode="numeric" min="0" step="1" data-area="' +
          pc.id +
          '" value="' +
          (sqm(pc) > 0 ? sqm(pc) : "") +
          '"></label></div>' +
          readLine(pc);
      } else read = '<p class="pcard-read wait">처방서를 올리면 작물과 면적을 읽어 옵니다</p>';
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
        (state.errors[pc.id] ? '<p class="fine upload-error" role="alert">' + esc(state.errors[pc.id]) + "</p>" : "") +
        read +
        (s === "done" ? missingNote(pc) : "") +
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

  async function importFile(id, file) {
    if (state.slots[id] === "reading") return;
    // 형식·크기가 맞지 않으면 아무것도 바꾸지 않고 알려 준다.
    const check = C.checkUpload(file);
    if (!check.ok) {
      state.errors[id] = check.message;
      renderSlots();
      return;
    }
    // 파일에서 실제로 읽은 값이 있는 필지에 PDF·사진을 올리면 예시 값으로 바뀐다. 먼저 확인한다.
    const cur = state.values[id];
    if (
      check.kind !== "text" &&
      FARM.crop !== CASE_MODE &&
      cur &&
      !cur._demo &&
      hasReadings(cur) &&
      !confirm("이 필지에는 파일에서 읽은 검정값이 있습니다. PDF·사진은 읽지 못해 예시 값으로 바뀝니다. 계속할까요?")
    ) {
      renderSlots();
      return;
    }
    if (!adoptDemo()) {
      renderSlots();
      return;
    }
    delete state.errors[id];
    state.slots[id] = "reading";
    const pending = { name: file.name };
    state.files[id] = pending;
    renderSlots();
    let vals = {};
    let found = { crop: null, m2: null };
    let demo = false;
    if (check.kind === "text") {
      try {
        const text = C.decodeText(await file.arrayBuffer());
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
    // PDF·사진은 이 데모에서 글자를 읽지 못한다. 필지 순서대로 예시 처방서(상추·벼·고구마)를 읽은 것으로 하고 예시임을 표시한다.
    if (check.kind !== "text") {
      // 사용자가 적은 면적과 고른 작물은 덮지 않는다(안 적었으면 필지 순서대로 예시 작물·면적).
      const ex = C.exampleFor(pc, PARCELS.indexOf(pc));
      found = { crop: ex.crop, m2: ex.m2 };
      vals = ex.values;
      demo = true;
    }
    if (found.crop) pc.crop = found.crop;
    if (found.m2) pc.area = found.m2 / M2_PER_PYEONG;
    saveFarm();
    renderParcelEditor();
    vals._own = true;
    vals._fileName = file.name;
    vals._found = { crop: Boolean(found.crop), area: Boolean(found.m2) };
    vals._read = readingsOf(vals);
    if (demo) vals._demo = true;
    state.values[id] = vals;
    state.slots[id] = "done";
    saveValues();
    buildInputs();
    renderAll();
  }

  /* ---------- 필지 바꾸기(카드와 대리 신청 목록이 같이 쓴다) ---------- */
  // 내 저장 농가에 값이 있는가(면적을 넣은 필지, 여러 필지, 올린 검정값)
  function hasPersonalData() {
    const farm = loadClean(MY_KEY, cleanFarm);
    const vals = loadClean("earthmatch-report-v3-" + MIXED, C.sanitizeValues);
    return Boolean(
      (farm && (farm.parcels.length > 1 || farm.parcels.some((p) => p.area > 0))) ||
        Object.keys(vals).some((id) => Object.keys(vals[id]).length),
    );
  }
  // 지금 화면에 올라와 있는 내 검정값이 있는가
  function hasUserValues() {
    if (FARM.crop === CASE_MODE) return hasPersonalData();
    return PARCELS.some((pc) => hasReadings(state.values[pc.id]));
  }
  // 데모(세 농가)를 고치기 시작하면 그 자리에서 '내 농가'로 바꾼다. 저장해 둔 내 농가가 있으면 먼저 묻는다.
  // 취소하면 false를 돌려주고 아무것도 바꾸지 않는다.
  function adoptDemo() {
    if (FARM.crop !== CASE_MODE) return true;
    if (
      hasPersonalData() &&
      !confirm("지금 보는 것은 예시입니다. 계속하면 저장해 둔 내 농가가 예시 값으로 바뀝니다. 계속할까요?")
    )
      return false;
    FARM.crop = MIXED;
    // 예시 값은 내 농가가 된 뒤에도 예시로 표시한다.
    PARCELS.forEach((pc) => {
      const vals = state.values[pc.id] || {};
      state.values[pc.id] = { ...vals, _own: true, _demo: true, _read: readingsOf(vals) };
    });
    saveFarm();
    saveValues();
    return true;
  }
  function loadStateForParcels() {
    const stored = loadClean(valuesKey(), C.sanitizeValues);
    state.values = {};
    state.slots = {};
    state.files = {};
    state.errors = {};
    PARCELS.forEach((pc) => {
      state.values[pc.id] = stored[pc.id] || {};
      const ready = stored[pc.id] && Object.keys(stored[pc.id]).length;
      state.slots[pc.id] = ready ? "done" : "empty";
      if (ready) state.files[pc.id] = { name: stored[pc.id]._fileName || "저장한 검정값" };
    });
  }
  // 데모에서 저장해 둔 '내 농가'로 돌아간다.
  function leaveDemo() {
    const personal = loadClean(MY_KEY, cleanFarm);
    FARM.crop = MIXED;
    setParcels(personal ? personal.parcels : [{ id: "A", area: 0, crop: "상추" }]);
    if (personal) {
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
  const AREA_HINT = "면적은 1㎡ 이상 10,000,000㎡ 이하로 입력해 주세요.";
  // 면적 입력. 비우거나 잘못 넣으면 0㎡로 한다(이전 값이 몰래 남지 않도록).
  function setArea(id, raw) {
    const pc = PARCELS.find((p) => p.id === id);
    if (!pc) return { ok: true, valid: true };
    const text = String(raw).trim();
    const x = text === "" ? NaN : Math.round(parseFloat(text));
    const valid = C.validAreaM2(x);
    if (!adoptDemo()) return { ok: false };
    pc.area = valid ? x / M2_PER_PYEONG : 0;
    unmarkFound(id, "area");
    saveFarm();
    saveValues();
    renderAll();
    refreshReadLine(id);
    return { ok: true, valid, empty: text === "" };
  }
  function onAreaInput(input) {
    const id = input.dataset.area;
    const res = setArea(id, input.value);
    const pc = PARCELS.find((p) => p.id === id);
    if (!res.ok) {
      input.value = pc && sqm(pc) > 0 ? sqm(pc) : "";
      return false;
    }
    markInvalid(input, !res.valid, res.empty ? "면적을 입력해 주세요." : AREA_HINT);
    return true;
  }
  function setCrop(id, crop) {
    const pc = PARCELS.find((p) => p.id === id);
    if (!pc || !crops.includes(crop) || pc.crop === crop) return true;
    if (!adoptDemo()) {
      renderParcelEditor();
      renderSlots();
      return false;
    }
    pc.crop = crop;
    pc.cropSet = true;
    unmarkFound(id, "crop");
    // 작물별 추천량(rn·rp·rk)은 그 작물의 것이므로 비운다.
    const vals = state.values[id];
    if (vals) {
      ["rn", "rp", "rk"].forEach((k) => {
        delete vals[k];
        if (vals._read) delete vals._read[k];
      });
    }
    saveFarm();
    saveValues();
    keepFocus(() => {
      renderParcelEditor();
      renderSlots();
    });
    renderAll();
    return true;
  }
  function removeParcel(id) {
    if (PARCELS.length <= 1) return;
    if (!adoptDemo()) return;
    setParcels(PARCELS.filter((pc) => pc.id !== id));
    delete state.values[id];
    delete state.slots[id];
    delete state.files[id];
    delete state.errors[id];
    parcelsChanged();
  }
  function addParcel() {
    if (PARCELS.length >= PARCEL_IDS.length) return null;
    if (!adoptDemo()) return null;
    const used = ids();
    const next = PARCEL_IDS.split("").find((c) => !used.includes(c));
    const list = PARCELS.slice();
    list.push({ id: next, area: 0, crop: (PARCELS[PARCELS.length - 1] || {}).crop || "상추" });
    list.sort((a, b) => (a.id < b.id ? -1 : 1));
    setParcels(list);
    state.values[next] = {};
    state.slots[next] = "empty";
    parcelsChanged();
    return next;
  }
  function resetFarm() {
    // 데모 중에는 '처음부터 다시'가 내 저장값을 지우면 안 된다. 내 농가로 돌아간다.
    if (FARM.crop === CASE_MODE) {
      leaveDemo();
      return;
    }
    // 지울 것이 있으면 먼저 확인한다. 취소하면 아무것도 바꾸지 않는다.
    if (
      (PARCELS.length > 1 || PARCELS.some((p) => p.area > 0) || hasUserValues()) &&
      !confirm("처음부터 다시 하면 필지와 면적, 올린 검정값이 모두 지워집니다. 계속할까요?")
    )
      return;
    FARM.province = EXAMPLE_FARM.province;
    FARM.place = EXAMPLE_FARM.place;
    FARM.crop = MIXED;
    setParcels([{ id: "A", area: 0, crop: "상추" }]);
    state.values = { A: {} };
    state.slots = { A: "empty" };
    state.files = {};
    state.errors = {};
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
    if (t.matches("input[type=file]") && t.files && t.files[0]) {
      const file = t.files[0];
      t.value = "";
      importFile(t.dataset.parcel, file);
      return;
    }
    const id = t.dataset && t.dataset.cropSelect;
    if (id) setCrop(id, t.value);
  });
  // 카드의 면적 칸은 다시 그리지 않고 값만 반영한다(입력 중 포커스와 커서 유지).
  slotsEl.addEventListener("input", function (e) {
    if (e.target.dataset && e.target.dataset.area) onAreaInput(e.target);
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
    d.classList.remove("dragover");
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
    state.errors = {};
    PARCELS.forEach((pc) => {
      state.values[pc.id] = caseValues(pc.id, CASE_MODE);
      state.slots[pc.id] = "done";
      state.files[pc.id] = { name: pname(pc.id).replace(" ", "") + "_" + CASES[pc.id].crop + "_토양검정서.pdf" };
    });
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
    const key = t.dataset.k;
    const value = t.valueAsNumber;
    const ok = C.validReading(key, value);
    state.values[t.dataset.p][key] = ok ? value : null;
    const blank = t.value.trim() === "";
    markInvalid(
      t,
      !ok && !blank,
      (C.KEY_NAMES[key] || key) + " 값은 " + C.limitText(key) + " 범위로 입력해 주세요.",
    );
    saveValues();
    renderAll();
  });
  document.getElementById("reset-values").addEventListener("click", function () {
    // 파일에서 읽은 원본(_read)으로 되돌린다. 원본이 없는 옛 저장본은 확인한 뒤 비운다.
    if (FARM.crop === CASE_MODE) {
      PARCELS.forEach(function (pc) {
        state.values[pc.id] = caseValues(pc.id, FARM.crop);
      });
    } else {
      const lost = PARCELS.some((pc) => state.values[pc.id] && !state.values[pc.id]._read && hasReadings(state.values[pc.id]));
      if (lost && !confirm("이 값은 파일에서 읽은 원본이 남아 있지 않습니다. 입력값을 모두 비울까요?")) return;
      PARCELS.forEach(function (pc) {
        const cur = state.values[pc.id] || {};
        const next = {};
        ["_own", "_demo", "_fileName", "_found", "_read"].forEach((k) => {
          if (k in cur) next[k] = cur[k];
        });
        state.values[pc.id] = Object.assign(next, cur._read || {});
      });
    }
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
    // Element.replaceChildren 대신(구형 브라우저)
    const fill = (select, values) => {
      select.innerHTML = "";
      values.forEach((x) => select.appendChild(new Option(x, x)));
    };
    fill(provinceEl, Object.keys(DISTRICTS));
    provinceEl.value = FARM.province;
    const districts = DISTRICTS[FARM.province];
    fill(placeEl, Array.from(new Set([...districts, FARM.place])).filter(Boolean));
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
    if (!onAreaInput(e.target)) return;
    keepFocus(renderSlots);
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
    var h = "";
    try {
      h = decodeURIComponent(location.hash.slice(1));
    } catch {
      h = ""; // 잘못된 주소 조각(#%)은 처음 화면으로
    }
    var view = ROUTES.indexOf(h) >= 0 ? h : "landing";
    currentView = view;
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
    window.scrollTo(0, 0);
    if (view === "result" && pendingFocus) focusMissing();
  }
  // 분석 화면의 '검정 수치 확인·고치기'를 열고 그 필지의 첫 빈 칸에 포커스를 둔다.
  function focusMissing() {
    const id = pendingFocus;
    pendingFocus = null;
    const m = C.missingRequired(caseCrop(id), state.values[id]);
    document.getElementById("inputs-card").open = true;
    const input = document.querySelector('input[data-p="' + id + '"][data-k="' + (m ? m.missing[0].key : "ph") + '"]');
    if (input) input.focus();
  }
  window.addEventListener("hashchange", route);

  initEarth();
  syncFarmFields();
  renderParcelEditor();
  buildInputs();
  renderAll();
  route();
})();
