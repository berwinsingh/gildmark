/* Tallyline Overview: sample data generated in the browser, rendered into the static markup.
   Everything here is sample data. Nothing is fetched. */
(() => {
  "use strict";

  const DAY = 864e5;
  const END = Date.UTC(2026, 11, 14);          // last complete day of sample data
  const DATA_START = Date.UTC(2025, 7, 1);     // enough history for a 180-day previous period
  const CUSTOM_MIN = Date.UTC(2026, 2, 1);
  const CUSTOM_MAX_DAYS = 180;
  const N = Math.round((END - DATA_START) / DAY) + 1;
  const idx = (t) => Math.round((t - DATA_START) / DAY);
  const dateAt = (i) => new Date(DATA_START + i * DAY);
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- formatting ---------- */
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const fmtDay = (i) => { const d = dateAt(i); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
  const fmtDayLong = (i) => { const d = dateAt(i); return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const fmtYear = (i) => dateAt(i).getUTCFullYear();
  const iso = (i) => dateAt(i).toISOString().slice(0, 10);
  const nf = new Intl.NumberFormat("en-GB");
  const int = (n) => nf.format(Math.round(n));
  const pct1 = (n) => (n * 100).toFixed(1);
  const MINUS = "−";
  const isZero = (n, digits) => +Math.abs(n).toFixed(digits) === 0;
  const signed = (n, digits = 1) => (isZero(n, digits) ? "" : n > 0 ? "+" : MINUS) + Math.abs(n).toFixed(digits);
  const dirOf = (n, digits = 1) => (isZero(n, digits) ? "flat" : n > 0 ? "up" : "down");
  const duration = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`; };
  const compact = (n) => (n >= 10000 ? `${nf.format(Math.round(n / 1000))}K` : nf.format(n));

  /* ---------- deterministic sample data ---------- */
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gauss = (r) => (r() + r() + r() - 1.5) / 1.5; // roughly -1..1, centred

  const RELEASES = [
    { t: Date.UTC(2026, 9, 14), name: "Usage-based pricing" },
    { t: Date.UTC(2026, 10, 24), name: "Onboarding checklist" },
    { t: Date.UTC(2026, 11, 3), name: "New report builder" },
    { t: Date.UTC(2026, 10, 26), name: "US Thanksgiving", kind: "holiday" },
  ].sort((p, q) => p.t - q.t).map((r) => ({ ...r, i: idx(r.t) }));
  const REL = Object.fromEntries(RELEASES.map((r) => [r.name, r.i]));

  const PROJECTS = [
    { id: "web", name: "Web app", base: 2950, growth: 0.0009, weekend: [0.40, 0.44], noise: 0.035, seed: 11, mix: 1 },
    { id: "ios", name: "iOS app", base: 1180, growth: 0.0012, weekend: [0.74, 0.78], noise: 0.05, seed: 23, mix: 0.42 },
    { id: "android", name: "Android app", base: 610, growth: 0.0007, weekend: [0.76, 0.8], noise: 0.06, seed: 37, mix: 0.22 },
    { id: "marketing", name: "Marketing site", empty: true, note: "Created 2 days ago, no events yet", seed: 41 },
  ];

  // [name, type, events per active user per day, share of actives who send it, daily trend]
  const EVENTS = [
    ["session_started", "product", 2.6, 1, 0.0002],
    ["page_viewed", "product", 9.8, 0.99, 0.0001],
    ["dashboard_opened", "product", 3.1, 0.86, 0.0003],
    ["report_viewed", "product", 2.4, 0.71, 0.0009],
    ["filter_applied", "product", 2.2, 0.58, 0.0004],
    ["chart_created", "product", 0.41, 0.24, 0.0021],
    ["report_created", "product", 0.33, 0.21, 0.0026],
    ["query_run", "product", 1.7, 0.39, 0.0006],
    ["search_performed", "product", 0.94, 0.44, -0.0002],
    ["saved_view_created", "product", 0.12, 0.09, 0.0011],
    ["segment_created", "product", 0.09, 0.07, 0.0004],
    ["cohort_saved", "product", 0.05, 0.04, 0.0002],
    ["alert_created", "product", 0.04, 0.035, 0.0007],
    ["alert_triggered", "product", 0.31, 0.12, 0.0003],
    ["export_csv", "product", 0.18, 0.11, -0.0006],
    ["query_failed", "product", 0.07, 0.05, -0.0014],
    ["annotation_added", "collaboration", 0.06, 0.05, 0.0009],
    ["comment_added", "collaboration", 0.22, 0.12, 0.0005],
    ["share_link_copied", "collaboration", 0.16, 0.1, 0.0012],
    ["invite_sent", "collaboration", 0.05, 0.04, 0.0008],
    ["mention_received", "collaboration", 0.19, 0.11, 0.0004],
    ["notification_clicked", "collaboration", 0.27, 0.15, -0.0003],
    ["signup_completed", "onboarding", 0.011, 0.011, 0.0004],
    ["onboarding_step_completed", "onboarding", 0.04, 0.012, 0.0031],
    ["onboarding_checklist_dismissed", "onboarding", 0.004, 0.004, 0.0012],
    ["tour_completed", "onboarding", 0.005, 0.005, 0.0018],
    ["tour_skipped", "onboarding", 0.004, 0.004, -0.0011],
    ["data_source_connected", "onboarding", 0.006, 0.005, 0.0009],
    ["template_used", "onboarding", 0.03, 0.025, 0.0016],
    ["help_article_opened", "onboarding", 0.09, 0.06, -0.0008],
    ["workspace_created", "account", 0.003, 0.003, 0.0003],
    ["trial_started", "account", 0.004, 0.004, 0.0005],
    ["plan_upgraded", "account", 0.0011, 0.0011, 0.0006],
    ["billing_page_viewed", "account", 0.014, 0.012, 0.0013],
    ["seat_added", "account", 0.003, 0.0025, 0.0004],
    ["api_key_created", "account", 0.002, 0.002, 0.0002],
    ["sso_configured", "account", 0.0004, 0.0004, 0.0001],
    ["settings_updated", "account", 0.05, 0.04, 0.0001],
    ["password_reset_requested", "account", 0.006, 0.006, -0.0004],
    ["team_member_removed", "account", 0.001, 0.001, 0.0002],
    ["feedback_submitted", "account", 0.008, 0.007, 0.0006],
    ["logout", "account", 0.21, 0.19, -0.0001],
  ];
  const TYPE_NAMES = { product: "Product", onboarding: "Onboarding", collaboration: "Collaboration", account: "Account and billing" };

  const series = new Map();
  function seriesFor(p) {
    if (series.has(p.id)) return series.get(p.id);
    const r = mulberry32(p.seed * 7919);
    const dau = new Float64Array(N), signups = new Float64Array(N), activated = new Float64Array(N), retention = new Float64Array(N), session = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const d = dateAt(i), wd = d.getUTCDay(), m = d.getUTCMonth(), day = d.getUTCDate();
      let f = Math.pow(1 + p.growth, i);
      if (wd === 6) f *= p.weekend[0];
      if (wd === 0) f *= p.weekend[1];
      if ((m === 11 && day >= 24) || (m === 0 && day <= 1)) f *= 0.58;          // end-of-year lull
      if (i === idx(Date.UTC(2026, 10, 26))) f *= 0.64;                          // US holiday
      if (i === idx(Date.UTC(2026, 10, 27))) f *= 0.72;
      if (i >= REL["Onboarding checklist"]) f *= 1.025;
      if (i >= REL["New report builder"]) f *= 1.045;
      if (i >= REL["Usage-based pricing"]) f *= 0.985;
      dau[i] = Math.max(0, p.base * f * (1 + gauss(r) * p.noise));
      const weekday = wd !== 0 && wd !== 6;
      signups[i] = dau[i] * (weekday ? 0.011 : 0.008) * (1 + gauss(r) * 0.12);
      let a = 0.372 + 0.00004 * i + gauss(r) * 0.03;
      if (i >= REL["Onboarding checklist"]) a += 0.05;
      activated[i] = signups[i] * a;
      let ret = 0.353 + 0.000015 * i + gauss(r) * 0.018;
      if (i >= REL["Usage-based pricing"]) ret -= 0.012;
      retention[i] = ret * (p.id === "ios" ? 1.12 : p.id === "android" ? 0.94 : 1);
      let s = 372 + 0.05 * i + (weekday ? 0 : -24) + gauss(r) * 16;
      if (i >= REL["New report builder"]) s += 16;
      session[i] = s * (p.id === "ios" ? 0.71 : p.id === "android" ? 0.66 : 1);
    }
    const out = { dau, signups, activated, retention, session };
    series.set(p.id, out);
    return out;
  }

  const sum = (arr, a, b) => { let s = 0; for (let i = a; i <= b; i++) s += arr[i]; return s; };

  function kpisFor(p, a, b) {
    const s = seriesFor(p);
    let w = 0;
    for (let d = a; d <= b; d++) w += sum(s.dau, d - 6, d) * 0.46;
    const wau = w / (b - a + 1);
    const activation = sum(s.activated, a, b) / sum(s.signups, a, b);
    let rw = 0, rs = 0;
    for (let d = a; d <= b; d++) { rw += s.retention[d] * s.signups[d]; rs += s.signups[d]; }
    const retention = rw / rs;
    const session = sum(s.session, a, b) / (b - a + 1);
    return { wau, activation, retention, session };
  }

  function noiseAt(seed, d) { // cheap deterministic hash noise in -1..1
    let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(d + 1, 0xc2b2ae35);
    h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 16;
    return ((h >>> 0) / 4294967295) * 2 - 1;
  }

  function eventsFor(p, a, b) {
    const s = seriesFor(p);
    const len = b - a + 1;
    const ref = idx(END);
    const r = mulberry32(p.seed * 104729);
    return EVENTS.map(([name, type, rate, share, trend], k) => {
      const tweak = 0.85 + r() * 0.3;
      const t = trend * (p.id === "web" ? 1 : 0.6 + r());
      const countRange = (x, y) => {
        let c = 0;
        for (let d = x; d <= y; d++) {
          let boost = 1;
          if ((name === "onboarding_step_completed" || name === "tour_completed") && d >= REL["Onboarding checklist"]) boost = 1.6;
          if ((name === "report_created" || name === "chart_created") && d >= REL["New report builder"]) boost = 1.35;
          c += s.dau[d] * rate * tweak * boost * Math.max(0.2, 1 + t * (d - ref)) * (1 + noiseAt(k * 31 + p.seed, d) * 0.08);
        }
        return c;
      };
      const count = countRange(a, b);
      const [pa, pb] = prevOf(a, b);
      const prev = countRange(pa, pb);
      // one pool of actives for the range; every event reaches a share of it (session_started reaches all)
      const pool = (sum(s.dau, a, b) / len) * (1 + 1.25 * Math.log(len));
      const users = Math.min(count, pool * share);
      return { name, type, count: Math.round(count), users: Math.max(1, Math.round(users)), change: prev > 0 ? (count - prev) / prev : 0 };
    });
  }

  /* ---------- state ---------- */
  const params = new URLSearchParams(location.search);
  const state = {
    project: PROJECTS.find((p) => p.id === params.get("project")) || PROJECTS[0],
    range: { kind: "30", a: idx(END) - 29, b: idx(END) },
    demo: ["loading", "empty", "error"].includes(params.get("state")) ? params.get("state") : "ok",
    sort: { key: "count", dir: "desc" },
    filter: "", type: "all", page: 1, perPage: 10,
    shown: null,        // { cur: [], prev: [], max } currently drawn chart values (for the move)
    kpiShown: null,     // last KPI numbers drawn
    events: [],
    cursor: null,
  };
  const rangeDays = () => state.range.b - state.range.a + 1;
  // the previous period has the same length and starts on the same weekday (whole weeks back)
  const offset = (len) => Math.ceil(len / 7) * 7;
  const prevOf = (a, b) => { const o = offset(b - a + 1); return [a - o, b - o]; };
  const effective = () => (state.demo !== "ok" ? state.demo : state.project.empty ? "empty" : "ok");

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  /* ---------- header text ---------- */
  function rangeLabel(a, b) {
    const sameYear = fmtYear(a) === fmtYear(b);
    return `${fmtDay(a)}${sameYear ? "" : " " + fmtYear(a)} to ${fmtDay(b)} ${fmtYear(b)}`;
  }
  function renderHeader(k, kp) {
    const { a, b } = state.range, len = rangeDays();
    const [pa, pb] = prevOf(a, b);
    $("#period").textContent = `${rangeLabel(a, b)}, compared with ${rangeLabel(pa, pb)}, the same weekdays ${offset(len) / 7} week${offset(len) === 7 ? "" : "s"} earlier`;
    $("#legend-current").textContent = `${fmtDay(a)} to ${fmtDay(b)}`;
    $("#legend-previous").textContent = `${fmtDay(pa)} to ${fmtDay(pb)}`;
    $("#project-name").textContent = state.project.name;
    document.title = `Overview of ${state.project.name}, Tallyline (sample data)`;
    const eff = effective();
    const summary = $("#summary");
    if (eff === "loading") { summary.textContent = `Loading ${state.project.name} for ${rangeLabel(a, b)}.`; return; }
    if (eff === "error") { summary.textContent = `${state.project.name} didn't load, so there is nothing to compare yet.`; return; }
    if (eff === "empty") { summary.textContent = `${state.project.name} hasn't received any events in this range.`; return; }
    const s = seriesFor(state.project);
    const dauNow = sum(s.dau, a, b) / len, dauPrev = sum(s.dau, pa, pb) / len;
    const dauCh = (dauNow - dauPrev) / dauPrev;
    const verb = dauCh >= 0.005 ? "rose" : dauCh <= -0.005 ? "fell" : "held steady";
    const lead = verb === "held steady"
      ? `Daily active users held steady against the previous period.`
      : `Daily active users ${verb} ${Math.abs(dauCh * 100).toFixed(1)}% against the previous period.`;
    const movers = [
      { name: "Activation rate", score: Math.abs(k.activation - kp.activation) / 0.01, text: `${Math.abs((k.activation - kp.activation) * 100).toFixed(1)} points`, up: k.activation >= kp.activation },
      { name: "4-week retention", score: Math.abs(k.retention - kp.retention) / 0.01, text: `${Math.abs((k.retention - kp.retention) * 100).toFixed(1)} points`, up: k.retention >= kp.retention },
      { name: "Weekly active users", score: Math.abs(k.wau / kp.wau - 1) / 0.02, text: `${Math.abs((k.wau / kp.wau - 1) * 100).toFixed(1)}%`, up: k.wau >= kp.wau },
      { name: "Median session length", score: Math.abs(k.session - kp.session) / 12, text: `${Math.abs(Math.round(k.session - kp.session))} seconds`, up: k.session >= kp.session },
    ].sort((x, y) => y.score - x.score)[0];
    summary.textContent = `${lead} ${movers.name} moved most, ${movers.up ? "up" : "down"} ${movers.text}.`;
  }

  /* ---------- KPIs ---------- */
  const KPI_FORMAT = {
    wau: { value: (v) => int(v), delta: (v, p) => ({ text: `${signed(((v - p) / p) * 100)}%`, dir: dirOf(((v - p) / p) * 100) }) },
    activation: { value: (v) => `${pct1(v)}<span class="unit">%</span>`, delta: (v, p) => ({ text: `${signed((v - p) * 100)} pts`, dir: dirOf((v - p) * 100) }) },
    retention: { value: (v) => `${pct1(v)}<span class="unit">%</span>`, delta: (v, p) => ({ text: `${signed((v - p) * 100)} pts`, dir: dirOf((v - p) * 100) }) },
    session: { value: (v) => duration(v), delta: (v, p) => ({ text: `${signed(v - p, 0)}s`, dir: dirOf(v - p, 0) }) },
  };
  const KPI_PREV = {
    wau: (p) => int(p), activation: (p) => `${pct1(p)}%`, retention: (p) => `${pct1(p)}%`, session: (p) => duration(p),
  };

  function paintKpis(k, kp) {
    for (const key of Object.keys(KPI_FORMAT)) {
      const cell = $(`.kpi[data-kpi="${key}"]`);
      cell.querySelector("[data-value]").innerHTML = KPI_FORMAT[key].value(k[key]);
      const d = KPI_FORMAT[key].delta(k[key], kp[key]);
      const dir = d.dir;
      const delta = cell.querySelector("[data-delta]");
      delta.textContent = "";
      const chip = el("span", `delta delta--${dir}`, d.text);
      const word = el("span", "visually-hidden", dir === "up" ? " up" : dir === "down" ? " down" : " unchanged");
      chip.append(word);
      delta.append(chip, ` vs ${KPI_PREV[key](kp[key])}`);
    }
  }

  function renderKpis(animate) {
    const box = $("#kpis");
    const eff = effective();
    if (eff === "loading") box.setAttribute("aria-busy", "true"); else box.removeAttribute("aria-busy");
    if (eff !== "ok") {
      state.kpiShown = null;
      for (const cell of $$(".kpi", box)) {
        const v = cell.querySelector("[data-value]"), d = cell.querySelector("[data-delta]");
        if (eff === "loading") { v.innerHTML = '<span class="skel" aria-hidden="true"></span>'; d.innerHTML = '<span class="skel" aria-hidden="true"></span>'; }
        else { v.textContent = "–"; d.textContent = eff === "empty" ? "No data in this range" : "Not loaded"; }
      }
      return null;
    }
    const { a, b } = state.range, len = rangeDays();
    const [pa, pb] = prevOf(a, b);
    const k = kpisFor(state.project, a, b), kp = kpisFor(state.project, pa, pb);
    const from = state.kpiShown;
    state.kpiShown = k;
    if (!animate || !from || reduceMotion()) { paintKpis(k, kp); return { k, kp }; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 600), e = 1 - Math.pow(1 - t, 4);
      const mid = {}; for (const key in k) mid[key] = from[key] + (k[key] - from[key]) * e;
      paintKpis(t < 1 ? mid : k, kp);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return { k, kp };
  }

  /* ---------- chart ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  let geo = null; // last geometry for pointer maths

  function niceMax(v) { // the smallest clean axis top with 3-6 ticks
    let best = null;
    const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, v))) - 1);
    for (const m of [1, 2, 2.5, 5, 10, 20, 25, 50]) {
      const step = m * mag, ticks = Math.ceil(v / step);
      if (ticks < 3 || ticks > 6) continue;
      const max = ticks * step;
      if (!best || max < best.max || (max === best.max && step > best.step)) best = { max, step };
    }
    return best || { max: v, step: v / 4 };
  }

  function chartData() {
    const { a, b } = state.range, len = rangeDays();
    const s = seriesFor(state.project);
    const cur = [], prev = [];
    const o = offset(len);
    for (let i = 0; i < len; i++) { cur.push(Math.round(s.dau[a + i])); prev.push(Math.round(s.dau[a - o + i])); }
    return { cur, prev, a, len, o };
  }

  function resample(arr, n) {
    if (arr.length === n) return arr.slice();
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = (i / Math.max(1, n - 1)) * (arr.length - 1), lo = Math.floor(x), hi = Math.min(arr.length - 1, lo + 1);
      out.push(arr[lo] + (arr[hi] - arr[lo]) * (x - lo));
    }
    return out;
  }

  function drawChart(cur, prev, max, data, bare = false, tickStep = null) {
    const box = $("#chart"), svg = $("#chart-svg");
    const W = Math.max(280, box.clientWidth || 900), H = box.clientHeight || 300;
    const m = { l: 48, r: 8, t: 22, b: 28 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = cur.length;
    const x = (i) => m.l + (n === 1 ? pw / 2 : (i / (n - 1)) * pw);
    const y = (v) => m.t + ph - (v / max) * ph;
    geo = { m, pw, ph, n, x, y, W, H };
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.textContent = "";

    const step = tickStep || niceMax(max).step;
    if (!bare && n > 1 && n <= 120) { // weekend bands: B2B usage dips on Saturdays and Sundays
      const sx = pw / (n - 1);
      for (let i = 0; i < n; i++) {
        const wd = dateAt(data.a + i).getUTCDay();
        if (wd !== 6 && !(wd === 0 && i === 0)) continue;
        const x0 = Math.max(m.l, x(i) - sx / 2), x1 = Math.min(m.l + pw, x(i) + (wd === 6 ? sx * 1.5 : sx / 2));
        svg.append(svgEl("rect", { class: "weekend", x: x0.toFixed(1), y: m.t, width: Math.max(0, x1 - x0).toFixed(1), height: ph }));
      }
    }
    const g = svgEl("g", {});
    for (let v = 0; v <= max + 1; v += step) {
      const yy = Math.round(y(v)) + 0.5;
      if (!bare || v === 0) g.append(svgEl("line", { class: v === 0 ? "baseline" : "grid-line", x1: m.l, x2: W - m.r, y1: yy, y2: yy }));
      const t = svgEl("text", { x: m.l - 8, y: yy + 4, "text-anchor": "end" });
      t.textContent = compact(v);
      if (!bare) g.append(t);
    }
    // x ticks: about one per 110px
    // x ticks: whole-day steps (weekly when it fits), counted back from the last day
    const want = Math.max(3, Math.floor(pw / 90));
    const stepDays = [1, 2, 7, 14, 28, 56, 91].find((d) => Math.floor((n - 1) / d) + 1 <= want) || 91;
    const ticks = [];
    for (let i = n - 1; i >= 0; i -= stepDays) ticks.push(i);
    while (ticks.length > 1 && x(ticks[ticks.length - 1]) - m.l < 64) ticks.pop();
    if (ticks[ticks.length - 1] !== 0) ticks.push(0); // the range's first day is always labelled
    for (const i of ticks) {
      const t = svgEl("text", { x: x(i), y: H - 8, "text-anchor": i === n - 1 ? "end" : i === 0 ? "start" : "middle" });
      t.textContent = fmtDay(data.a + i);
      g.append(t);
    }
    svg.append(g);

    // releases inside the range; labels never overlap (a label with no room is left to the tooltip)
    const inRange = bare ? [] : RELEASES.filter((r) => r.i >= data.a && r.i < data.a + n);
    let lastEnd = -Infinity;
    const markerXs = inRange.map((r) => Math.round(x(r.i - data.a)) + 0.5);
    inRange.forEach((rel, k) => {
      const xx = markerXs[k];
      svg.append(svgEl("line", { class: "release-line", x1: xx, x2: xx, y1: m.t - 6, y2: m.t + ph }));
      const wEst = rel.name.length * 6.4;
      const next = inRange[k + 1] ? markerXs[k + 1] : Infinity;
      const tries = next - xx < wEst + 24 ? ["end", "start"] : ["start", "end"];
      for (const anchor of tries) {
        const x0 = anchor === "start" ? xx + 6 : xx - 6 - wEst, x1 = x0 + wEst;
        if (x0 < 0 || x1 > W || x0 < lastEnd + 12) continue;
        // no other marker's dashed line may run through the label
        if (markerXs.some((mx, j) => j !== k && mx > x0 - 6 && mx < x1 + 6)) continue;
        const t = svgEl("text", { class: "release-label", x: anchor === "start" ? xx + 6 : xx - 6, y: m.t - 8, "text-anchor": anchor });
        t.textContent = rel.name; svg.append(t); lastEnd = x1; break;
      }
    });

    const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    svg.append(svgEl("path", { class: "area-current", d: `${path(cur)}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` }));
    svg.append(svgEl("path", { class: "line-previous", d: path(prev) }));
    svg.append(svgEl("path", { class: "line-current", d: path(cur) }));
    // end marker on the current line
    svg.append(svgEl("circle", { class: "dot dot--current", cx: x(n - 1), cy: y(cur[n - 1]), r: 4 }));

    const cursor = svgEl("g", { id: "cursor", visibility: "hidden" });
    cursor.append(svgEl("line", { class: "cursor-line", x1: 0, x2: 0, y1: m.t, y2: m.t + ph }));
    cursor.append(svgEl("circle", { class: "dot dot--previous", r: 4, cx: 0, cy: 0 }));
    cursor.append(svgEl("circle", { class: "dot dot--current", r: 4, cx: 0, cy: 0 }));
    svg.append(cursor);
  }

  function renderChart(animate) {
    const box = $("#chart"), stateBox = $("#chart-state");
    const eff = effective();
    hideCursor();
    if (eff !== "ok") {
      state.shown = null;
      const zero = new Array(rangeDays()).fill(0);
      drawChart(zero, zero, 4000, { a: state.range.a, len: zero.length }, true);
      $("#chart-svg").querySelectorAll("path, circle").forEach((n) => n.remove());
      stateBox.hidden = false;
      stateBox.textContent = "";
      if (eff === "loading") {
        stateBox.append(el("strong", null, "Loading daily active users"), el("p", null, `Reading ${state.project.name} for ${rangeLabel(state.range.a, state.range.b)}.`));
        box.setAttribute("aria-busy", "true");
      } else if (eff === "empty") {
        stateBox.append(el("strong", null, `No events received for ${state.project.name} in this range`), el("p", null, "Events show up here within a minute of the first one arriving. Check the tracking setup if you expected data."));
        const a = el("a", "button button--quiet", "Open tracking settings"); a.href = "#settings"; stateBox.append(a);
      } else {
        stateBox.append(el("strong", null, "The chart couldn't load"), el("p", null, "The query timed out after 30 seconds. Your data is safe; try again."));
        const btn = el("button", "button button--quiet", "Retry"); btn.type = "button"; btn.addEventListener("click", retry); stateBox.append(btn);
      }
      $("#twin-body").textContent = "";
      return;
    }
    box.removeAttribute("aria-busy");
    stateBox.hidden = true;
    const data = chartData();
    const target = { cur: data.cur, prev: data.prev, max: niceMax(Math.max(...data.cur, ...data.prev)).max };
    const from = state.shown;
    state.shown = target;
    state.data = data;
    renderTwin(data);
    if (!animate || !from || reduceMotion()) { drawChart(target.cur, target.prev, target.max, data); return; }
    // the moment: the lines move from what was drawn to the new values
    const fc = resample(from.cur, data.len), fp = resample(from.prev, data.len);
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 600), e = 1 - Math.pow(1 - t, 4);
      const lerp = (p, q) => p.map((v, i) => v + (q[i] - v) * e);
      drawChart(t < 1 ? lerp(fc, target.cur) : target.cur, t < 1 ? lerp(fp, target.prev) : target.prev, from.max + (target.max - from.max) * e, data, false, niceMax(target.max).step);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderTwin(data) {
    const body = $("#twin-body");
    body.textContent = "";
    for (let i = data.len - 1; i >= 0; i--) {
      const tr = document.createElement("tr");
      const ch = data.prev[i] ? (data.cur[i] - data.prev[i]) / data.prev[i] : 0;
      tr.append(el("td", null, fmtDayLong(data.a + i)), el("td", "num", int(data.cur[i])), el("td", null, fmtDayLong(data.a - data.o + i)), el("td", "num", int(data.prev[i])), el("td", "num", `${signed(ch * 100)}%`));
      body.append(tr);
    }
  }

  function showCursor(i) {
    if (!geo || !state.shown || effective() !== "ok") return;
    i = Math.max(0, Math.min(geo.n - 1, i));
    state.cursor = i;
    const { cur, prev } = state.shown, d = state.data;
    const cx = geo.x(i);
    const g = $("#cursor");
    if (!g) return;
    g.setAttribute("visibility", "visible");
    const [line, dp, dc] = g.children;
    line.setAttribute("x1", cx); line.setAttribute("x2", cx);
    dp.setAttribute("cx", cx); dp.setAttribute("cy", geo.y(prev[i]));
    dc.setAttribute("cx", cx); dc.setAttribute("cy", geo.y(cur[i]));

    const tip = $("#tip");
    tip.textContent = "";
    const ch = prev[i] ? (cur[i] - prev[i]) / prev[i] : 0;
    const dir = dirOf(ch * 100);
    tip.append(el("p", "tip-date", fmtDayLong(d.a + i)));
    const row = (keyCls, value, name) => { const r = el("div", "tip-row"); const k = el("span", `key ${keyCls}`); k.setAttribute("aria-hidden", "true"); r.append(k, el("span", "tip-name", name), el("span", "tip-value", value)); return r; };
    tip.append(row("key--current", int(cur[i]), "Daily active users"));
    tip.append(row("key--previous", int(prev[i]), `${fmtDay(d.a - d.o + i)}, previous`));
    const c = el("div", "tip-change"); c.append(el("span", "tip-name", "Change"), el("span", `delta delta--${dir}`, `${signed(ch * 100)}%`)); tip.append(c);
    const rel = RELEASES.find((r) => r.i === d.a + i);
    if (rel) tip.append(el("p", "tip-release", `${rel.kind === "holiday" ? "Holiday" : "Release"}: ${rel.name}`));
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = cx + 14; if (left + tw > geo.W) left = cx - 14 - tw; if (left < 0) left = Math.max(0, Math.min(geo.W - tw, cx - tw / 2));
    const top = Math.max(0, Math.min(geo.H - th - geo.m.b, geo.y(Math.max(cur[i], prev[i])) - th - 12));
    tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top < 0 ? 0 : top)}px)`;
    $("#chart-readout").textContent = `${fmtDayLong(d.a + i)}: ${int(cur[i])} daily active users. Same weekday in the previous period, ${fmtDay(d.a - d.o + i)}: ${int(prev[i])}. Change ${signed(ch * 100)}%.${rel ? ` ${rel.kind === "holiday" ? "Holiday" : "Release"}: ${rel.name}.` : ""}`;
  }
  function hideCursor() {
    const g = $("#cursor"); if (g) g.setAttribute("visibility", "hidden");
    $("#tip").hidden = true; state.cursor = null;
  }

  function bindChart() {
    const box = $("#chart");
    const fromPointer = (ev) => {
      if (!geo) return;
      const rect = box.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * geo.W;
      showCursor(Math.round(((px - geo.m.l) / geo.pw) * (geo.n - 1)));
    };
    box.addEventListener("pointermove", fromPointer);
    box.addEventListener("pointerdown", fromPointer);
    box.addEventListener("pointerleave", () => { if (document.activeElement !== box) hideCursor(); });
    box.addEventListener("focus", () => showCursor(state.cursor ?? (geo ? geo.n - 1 : 0)));
    box.addEventListener("blur", hideCursor);
    box.addEventListener("keydown", (ev) => {
      if (!geo) return;
      const i = state.cursor ?? geo.n - 1;
      const big = Math.max(1, Math.round(geo.n / 10));
      const map = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: geo.n - 1, PageUp: i - big, PageDown: i + big };
      if (ev.key in map) { ev.preventDefault(); showCursor(map[ev.key]); }
      if (ev.key === "Escape") hideCursor();
    });
    let raf = 0;
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (state.shown) { drawChart(state.shown.cur, state.shown.prev, state.shown.max, state.data); if (state.cursor != null) showCursor(state.cursor); } else renderChart(false); }); }).observe(box);
  }

  /* ---------- events table ---------- */
  function visibleEvents() {
    const q = state.filter.trim().toLowerCase().replace(/\s+/g, "_");
    let rows = state.events.filter((e) => (state.type === "all" || e.type === state.type) && (!q || e.name.includes(q)));
    const { key, dir } = state.sort, s = dir === "asc" ? 1 : -1;
    rows.sort((x, y) => (key === "name" ? x.name.localeCompare(y.name) : x[key] - y[key]) * s || y.count - x.count);
    return rows;
  }

  function breakable(name) { // allow line breaks after underscores in long identifiers
    const f = document.createDocumentFragment();
    name.split("_").forEach((part, i, all) => { f.append(part + (i < all.length - 1 ? "_" : "")); if (i < all.length - 1) f.append(document.createElement("wbr")); });
    return f;
  }

  function stateRow(build) {
    const tr = el("tr", "row-state"), td = el("td"); td.colSpan = 4; build(td); tr.append(td); return tr;
  }

  function renderTable() {
    const body = $("#events-body");
    const eff = effective();
    body.textContent = "";
    const pager = [$("#prev"), $("#next"), $("#per-page")];
    if (eff !== "ok") {
      pager.forEach((b) => (b.disabled = true));
      $("#page-of").textContent = "";
      if (eff === "loading") {
        $("#events-table").setAttribute("aria-busy", "true");
        for (let i = 0; i < 6; i++) {
          const tr = document.createElement("tr");
          tr.innerHTML = '<td><span class="skel skel--name"></span></td><td class="num"><span class="skel skel--num"></span></td><td class="num"><span class="skel skel--num"></span></td><td class="num"><span class="skel skel--num"></span></td>';
          tr.setAttribute("aria-hidden", "true");
          body.append(tr);
        }
        $("#result-count").textContent = "Loading events";
      } else if (eff === "empty") {
        body.append(stateRow((td) => { td.append(el("strong", null, "No events yet"), el("span", null, `${state.project.name} hasn't sent any events from ${rangeLabel(state.range.a, state.range.b)}.`)); }));
        $("#result-count").textContent = "0 events";
      } else {
        body.append(stateRow((td) => {
          td.append(el("strong", null, "Events couldn't load"), el("span", null, "The query timed out after 30 seconds."));
          const btn = el("button", "button button--quiet", "Retry"); btn.type = "button"; btn.addEventListener("click", retry); td.append(el("br"), btn);
        }));
        $("#result-count").textContent = "Events not loaded";
      }
      return;
    }
    $("#events-table").removeAttribute("aria-busy");
    $("#per-page").disabled = false;
    const rows = visibleEvents();
    const pages = Math.max(1, Math.ceil(rows.length / state.perPage));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * state.perPage;
    const slice = rows.slice(start, start + state.perPage);
    if (!rows.length) {
      body.append(stateRow((td) => {
        td.append(el("strong", null, `No events match “${state.filter.trim() || TYPE_NAMES[state.type]}”`), el("span", null, "Try part of the name, such as report or invite."));
        const btn = el("button", "button button--quiet", "Clear filter"); btn.type = "button";
        btn.addEventListener("click", () => { state.filter = ""; state.type = "all"; $("#filter").value = ""; $("#category").value = "all"; state.page = 1; renderTable(); $("#filter").focus(); });
        td.append(el("br"), btn);
      }));
    }
    for (const e of slice) {
      const tr = document.createElement("tr");
      const name = el("td");
      const code = el("span", "event-name"); code.append(breakable(e.name));
      name.append(code, el("span", "event-type", TYPE_NAMES[e.type]));
      const dir = dirOf(e.change * 100);
      const ch = el("td", "num");
      const chip = el("span", `delta delta--${dir}`, `${signed(e.change * 100)}%`);
      chip.append(el("span", "visually-hidden", dir === "up" ? " up" : dir === "down" ? " down" : " unchanged"));
      ch.append(chip);
      tr.append(name, el("td", "num", int(e.count)), el("td", "num", int(e.users)), ch);
      body.append(tr);
    }
    const total = state.events.length;
    $("#result-count").textContent = !rows.length ? `No events match, ${total} in total` : rows.length === total
      ? `${total} events, ${rows.length ? start + 1 : 0}–${start + slice.length} shown`
      : `${rows.length} of ${total} events match, ${rows.length ? start + 1 : 0}–${start + slice.length} shown`;
    $("#page-of").textContent = `Page ${state.page} of ${pages}`;
    $("#prev").disabled = state.page <= 1;
    $("#next").disabled = state.page >= pages;
    for (const th of $$("#events-table thead th")) {
      th.setAttribute("aria-sort", th.dataset.key === state.sort.key ? (state.sort.dir === "asc" ? "ascending" : "descending") : "none");
    }
  }

  function bindTable() {
    for (const th of $$("#events-table thead th")) {
      th.querySelector("button").addEventListener("click", () => {
        const key = th.dataset.key;
        if (state.sort.key === key) state.sort.dir = state.sort.dir === "asc" ? "desc" : "asc";
        else state.sort = { key, dir: key === "name" ? "asc" : "desc" };
        state.page = 1; renderTable();
      });
    }
    $("#filter").addEventListener("input", (e) => { state.filter = e.target.value; state.page = 1; renderTable(); });
    $("#category").addEventListener("change", (e) => { state.type = e.target.value; state.page = 1; renderTable(); });
    $("#per-page").addEventListener("change", (e) => { state.perPage = +e.target.value; state.page = 1; renderTable(); });
    $("#prev").addEventListener("click", () => { state.page--; renderTable(); if ($("#prev").disabled) $("#next").focus(); });
    $("#next").addEventListener("click", () => { state.page++; renderTable(); if ($("#next").disabled) $("#prev").focus(); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest && t.closest("input, select, textarea, [contenteditable]")) return;
      if (effective() !== "ok" || $("#view-overview").hidden) return;
      e.preventDefault(); $("#filter").focus();
    });
  }

  // a scroll region is a tab stop only when it actually scrolls
  function syncScrollFocus() {
    for (const r of $$("[data-scroll-focus]")) { if (r.scrollWidth > r.clientWidth + 1) r.setAttribute("tabindex", "0"); else r.removeAttribute("tabindex"); }
  }
  window.addEventListener("resize", syncScrollFocus);

  /* ---------- everything ---------- */
  function renderAll(animate) {
    const eff = effective();
    if (eff === "ok") state.events = eventsFor(state.project, state.range.a, state.range.b);
    const kk = renderKpis(animate);
    renderHeader(kk ? kk.k : null, kk ? kk.kp : null);
    renderChart(animate);
    renderTable();
    $("#export").disabled = eff !== "ok";
    // outside the data state the chart has nothing to read and the table twin nothing to show
    $("#twin").hidden = eff !== "ok";
    if (eff === "ok") $("#chart").setAttribute("tabindex", "0"); else { $("#chart").removeAttribute("tabindex"); if (document.activeElement === $("#chart")) $("#chart").blur(); }
    syncScrollFocus();
    const alert = $("#alert");
    if (eff === "error") {
      alert.hidden = false; alert.textContent = "";
      const p = el("p"); p.append(el("strong", null, `Couldn't load ${state.project.name}. `), "The query timed out after 30 seconds. Nothing on this screen is up to date.");
      const btn = el("button", "button", "Retry"); btn.type = "button"; btn.addEventListener("click", retry);
      alert.append(p, btn);
    } else { alert.hidden = true; alert.textContent = ""; }
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.state === state.demo)));
  }

  // a short pause that stands in for a query; the frame stays, values move when it lands
  let pending = 0;
  function refresh() {
    const id = ++pending;
    const busy = [$("#chart"), $("#kpis"), $(".events")];
    busy.forEach((b) => b.classList.add("is-busy"));
    setTimeout(() => {
      if (id !== pending) return;
      busy.forEach((b) => b.classList.remove("is-busy"));
      renderAll(true);
    }, 220);
  }

  function retry() { setDemo("ok"); }

  function setDemo(s) {
    state.demo = s;
    const url = new URL(location.href);
    if (s === "ok") url.searchParams.delete("state"); else url.searchParams.set("state", s);
    history.replaceState(null, "", url);
    renderAll(false);
  }

  /* ---------- controls ---------- */
  function setRange(kind, a, b) {
    state.range = { kind, a, b };
    for (const btn of $$("#range button")) btn.setAttribute("aria-pressed", String(btn.dataset.range === kind));
    state.page = 1;
    refresh();
  }

  function bindToolbar() {
    const custom = $("#custom"), customBtn = $('#range [data-range="custom"]');
    for (const btn of $$("#range button")) {
      btn.addEventListener("click", () => {
        const r = btn.dataset.range;
        if (r === "custom") {
          const open = custom.hidden;
          custom.hidden = !open; customBtn.setAttribute("aria-expanded", String(open));
          if (open) { $("#from").value = iso(state.range.a); $("#to").value = iso(state.range.b); $("#from").focus(); }
          return;
        }
        custom.hidden = true; customBtn.setAttribute("aria-expanded", "false");
        setRange(r, idx(END) - (+r - 1), idx(END));
      });
    }
    $("#custom-cancel").addEventListener("click", () => { custom.hidden = true; customBtn.setAttribute("aria-expanded", "false"); clearErrors(); customBtn.focus(); });
    const clearErrors = () => { for (const f of ["from", "to"]) { $(`#${f}`).removeAttribute("aria-invalid"); $(`#${f}-error`).textContent = ""; } };
    const parse = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    custom.addEventListener("submit", (ev) => {
      ev.preventDefault(); clearErrors();
      const f = parse($("#from").value), t = parse($("#to").value);
      const bad = (field, msg) => { $(`#${field}`).setAttribute("aria-invalid", "true"); $(`#${field}-error`).textContent = msg; $(`#${field}`).focus(); };
      if (isNaN(f)) return bad("from", "Enter a start date.");
      if (isNaN(t)) return bad("to", "Enter an end date.");
      if (f < CUSTOM_MIN) return bad("from", "Sample data starts on 1 Mar 2026.");
      if (t > END) return bad("to", "Sample data ends on 14 Dec 2026.");
      if (t < f) return bad("to", "The end date is before the start date.");
      const days = Math.round((t - f) / DAY) + 1;
      if (days > CUSTOM_MAX_DAYS) return bad("to", `That is ${days} days. Pick ${CUSTOM_MAX_DAYS} or fewer.`);
      custom.hidden = true; customBtn.setAttribute("aria-expanded", "false");
      setRange("custom", idx(f), idx(t));
      customBtn.focus();
    });

    // project switcher
    const button = $("#project-button"), menu = $("#project-menu"), list = $("#project-list");
    const check = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>';
    list.textContent = "";
    list.setAttribute("role", "menu");
    list.setAttribute("aria-label", "Projects in Sample workspace");
    for (const p of PROJECTS) {
      const li = el("li"); li.setAttribute("role", "none");
      const b = el("button", "menu-item"); b.type = "button"; b.setAttribute("role", "menuitemradio"); b.dataset.project = p.id;
      b.innerHTML = check;
      const label = el("span"); label.append(el("span", "menu-name", p.name)); if (p.note) label.append(el("span", "menu-note", p.note));
      b.append(label);
      b.addEventListener("click", () => { state.project = p; close(true); syncMenu(); state.page = 1; const u = new URL(location.href); u.searchParams.set("project", p.id); history.replaceState(null, "", u); state.kpiShown = p.empty ? null : state.kpiShown; refresh(); });
      li.append(b); list.append(li);
    }
    const items = () => $$(".menu-item", list);
    const syncMenu = () => items().forEach((b) => b.setAttribute("aria-checked", String(b.dataset.project === state.project.id)));
    syncMenu();
    const open = () => { menu.hidden = false; button.setAttribute("aria-expanded", "true"); (items().find((b) => b.getAttribute("aria-checked") === "true") || items()[0]).focus(); };
    const close = (focus) => { menu.hidden = true; button.setAttribute("aria-expanded", "false"); if (focus) button.focus(); };
    button.addEventListener("click", () => (menu.hidden ? open() : close(false)));
    button.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); } });
    menu.addEventListener("keydown", (e) => {
      const all = items(), i = all.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); all[(i + 1) % all.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); all[(i - 1 + all.length) % all.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); all[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); all[all.length - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") close(false);
    });
    document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !e.target.closest(".switcher")) close(false); });

    for (const chip of $$(".chip")) chip.addEventListener("click", () => setDemo(chip.dataset.state));

    $("#export").addEventListener("click", () => {
      if (effective() !== "ok") return;
      const rows = visibleEvents();
      const lines = [["event", "type", "count", "unique_users", "change_vs_previous_pct"], ...rows.map((e) => [e.name, TYPE_NAMES[e.type], e.count, e.users, (e.change * 100).toFixed(1)])];
      const csv = "# Tallyline sample data, generated for a demo\n" + lines.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(",")).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = `tallyline-sample-${state.project.id}-${iso(state.range.a)}-to-${iso(state.range.b)}.csv`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }

  /* ---------- navigation: sidebar, drawer, routes ---------- */
  const ROUTES = { overview: "Overview", funnels: "Funnels", retention: "Retention", events: "Events", settings: "Settings" };
  function route() {
    const r = (location.hash.slice(1) || "overview");
    const name = ROUTES[r] ? r : "overview";
    for (const a of $$("[data-route]")) { if (a.dataset.route === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    const overview = name === "overview";
    $("#view-overview").hidden = !overview;
    $("#view-other").hidden = overview;
    if (!overview) $("#other-title").textContent = ROUTES[name];
    return overview;
  }
  function bindNav() {
    const drawer = $("#drawer");
    $("#menu-open").addEventListener("click", () => drawer.showModal());
    $("#menu-close").addEventListener("click", () => drawer.close());
    drawer.addEventListener("click", (e) => { if (e.target === drawer) drawer.close(); });
    for (const a of $$("a", drawer)) a.addEventListener("click", () => drawer.close());
    drawer.addEventListener("close", () => $("#menu-open").focus());
    window.addEventListener("hashchange", () => {
      const overview = route();
      const target = overview ? $("#view-overview h1") : $("#other-title");
      target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: false });
      if (overview && state.shown) drawChart(state.shown.cur, state.shown.prev, state.shown.max, state.data);
    });
  }

  /* ---------- start ---------- */
  route();
  bindNav();
  bindToolbar();
  bindTable();
  bindChart();
  renderAll(false);
})();
