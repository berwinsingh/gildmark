/* Tallyline sample data.
   Every figure here is generated, deterministically, from a seed per workspace, so the page shows the
   same numbers on every load. The UI labels it once as sample data. Replace this file with the real
   query layer (see comp.md). */
(function (root) {
  "use strict";

  const DAY = 86400000;
  const END = Date.UTC(2026, 11, 15); // data runs through 15 Dec 2026 (UTC)
  const SPAN = 720;                    // days of history generated per workspace

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const WORKSPACES = [
    { id: "web", name: "Quarry web", platform: "Web app", seed: 11, base: 4300, growth: 0.22, act: 0.0, ret: 0.0, sess: 0 },
    { id: "ios", name: "Quarry iOS", platform: "iOS app", seed: 23, base: 2150, growth: 0.34, act: 0.03, ret: -0.02, sess: -70 },
    { id: "android", name: "Quarry Android", platform: "Android app", seed: 37, base: 1380, growth: 0.06, act: -0.04, ret: -0.04, sess: -95 },
  ];

  // name, category, events per active user per day, reach (share of weekly actives who fire it), trend over two years
  const EVENTS = [
    ["session_started", "Engagement", 2.6, 0.99, 0.10],
    ["dashboard_viewed", "Engagement", 3.4, 0.93, 0.14],
    ["chart_hovered", "Engagement", 7.9, 0.71, 0.05],
    ["filter_applied", "Engagement", 4.1, 0.64, 0.22],
    ["search_performed", "Engagement", 1.3, 0.48, -0.08],
    ["notebook_opened", "Engagement", 0.62, 0.27, 0.41],
    ["query_run", "Engagement", 2.2, 0.34, 0.30],
    ["signup_completed", "Activation", 0.034, 0.09, 0.12],
    ["sdk_initialized", "Activation", 0.026, 0.07, 0.10],
    ["onboarding_step_completed", "Activation", 0.11, 0.08, 0.18],
    ["first_report_created", "Activation", 0.016, 0.05, 0.20],
    ["report_created", "Collaboration", 0.38, 0.31, 0.12],
    ["report_shared", "Collaboration", 0.21, 0.22, 0.38],
    ["comment_added", "Collaboration", 0.29, 0.19, 0.16],
    ["invite_sent", "Collaboration", 0.045, 0.06, -0.12],
    ["invite_accepted", "Collaboration", 0.031, 0.05, -0.10],
    ["funnel_created", "Collaboration", 0.08, 0.12, 0.09],
    ["cohort_exported", "Collaboration", 0.05, 0.08, -0.05],
    ["csv_exported", "Collaboration", 0.12, 0.13, -0.31],
    ["alert_created", "Collaboration", 0.04, 0.07, 0.0],
    ["plan_upgraded", "Revenue", 0.0021, 0.004, 0.15],
    ["billing_viewed", "Revenue", 0.017, 0.03, 0.02],
    ["api_key_created", "Developer", 0.006, 0.011, 0.25],
    ["integration_connected", "Developer", 0.009, 0.016, 0.33],
  ];
  const ONCE = ["signup_completed", "sdk_initialized", "first_report_created"];
  const ALERTS_LAUNCH = Date.UTC(2026, 9, 1); // alert_created first fires on 1 Oct 2026
  const RELEASE = Date.UTC(2026, 11, 2);      // "Release 4.2" annotation
  const NOTES = [{ ts: RELEASE, label: "Release 4.2" }, { ts: Date.UTC(2026, 10, 26), label: "US holiday" }, { ts: Date.UTC(2025, 11, 25), label: "Holiday" }];
  const HOLIDAYS = [Date.UTC(2024, 11, 25), Date.UTC(2024, 11, 26), Date.UTC(2025, 0, 1), Date.UTC(2025, 10, 27), Date.UTC(2025, 10, 28),
    Date.UTC(2025, 11, 24), Date.UTC(2025, 11, 25), Date.UTC(2025, 11, 26), Date.UTC(2026, 0, 1), Date.UTC(2026, 10, 26), Date.UTC(2026, 10, 27)];

  const WEEKDAY = [0.56, 1.0, 1.04, 1.05, 1.02, 0.93, 0.59]; // Sun..Sat

  const cache = new Map();

  function series(wsId) {
    if (cache.has(wsId)) return cache.get(wsId);
    const ws = WORKSPACES.find((w) => w.id === wsId) || WORKSPACES[0];
    const rng = mulberry32(ws.seed * 7919);
    const dates = [], dau = [], signups = [], activated = [], ret4 = [], sess = [];
    for (let i = 0; i < SPAN; i++) {
      const ts = END - (SPAN - 1 - i) * DAY;
      const t = i / (SPAN - 1);
      const dow = new Date(ts).getUTCDay();
      let f = 1 + ws.growth * t + 0.045 * Math.sin(i / 58 + ws.seed);
      f *= WEEKDAY[dow] * (1 + (rng() - 0.5) * 0.07);
      if (HOLIDAYS.includes(ts)) f *= 0.71;
      if (ts >= RELEASE) f *= 1 + 0.075 * Math.exp(-(ts - RELEASE) / DAY / 9);
      const d = Math.round(ws.base * f);
      const s = Math.max(1, Math.round(d * 0.034 * (0.88 + 0.24 * rng())));
      const ar = 0.39 + ws.act + 0.05 * t + (rng() - 0.5) * 0.05 + (ts >= RELEASE ? 0.012 : 0);
      dates.push(ts);
      dau.push(d);
      signups.push(s);
      activated.push(Math.round(s * ar));
      ret4.push(0.318 + ws.ret + 0.028 * t + (rng() - 0.5) * 0.018); // matches the week-4 column of the cohort table
      sess.push(Math.round(402 + ws.sess + 46 * t + (dow === 0 || dow === 6 ? -34 : 0) + (rng() - 0.5) * 44));
    }
    // per-event daily counts
    const events = EVENTS.map(([name, cat, rate, reach, trend], e) => {
      const r = mulberry32(ws.seed * 104729 + e * 31);
      const counts = new Array(SPAN);
      for (let i = 0; i < SPAN; i++) {
        const t = i / (SPAN - 1);
        let k = rate * (1 + trend * t) * (0.9 + 0.2 * r());
        if (name === "alert_created" && dates[i] < ALERTS_LAUNCH) k = 0;
        if (name === "alert_created" && dates[i] >= ALERTS_LAUNCH) k *= 1 + (dates[i] - ALERTS_LAUNCH) / DAY / 40;
        if (name === "report_shared" && dates[i] >= RELEASE) k *= 1.32;
        if (name === "csv_exported" && dates[i] >= RELEASE) k *= 0.74;
        counts[i] = Math.round(dau[i] * k);
      }
      return { name, cat, reach, counts };
    });
    const out = { ws, dates, dau, signups, activated, ret4, sess, events };
    cache.set(wsId, out);
    return out;
  }

  const sum = (a, s, e) => { let x = 0; for (let i = s; i <= e; i++) x += a[i]; return x; };
  const mean = (a, s, e) => sum(a, s, e) / (e - s + 1);
  function median(a, s, e) {
    const v = a.slice(s, e + 1).sort((p, q) => p - q);
    const m = v.length >> 1;
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  const wau = (d, i) => Math.round(sum(d.dau, Math.max(0, i - 6), i) * 0.41);

  function indexOf(d, ts) {
    return Math.round((ts - d.dates[0]) / DAY);
  }

  // A range is { start, end } as UTC timestamps (inclusive). Returns everything Overview needs.
  function overview(wsId, start, end) {
    const d = series(wsId);
    const s = indexOf(d, start), e = indexOf(d, end);
    const n = e - s + 1;
    const ps = s - n, pe = s - 1;
    const kpi = {
      wau: { now: wau(d, e), prev: wau(d, pe) },
      activation: { now: sum(d.activated, s, e) / sum(d.signups, s, e), prev: sum(d.activated, ps, pe) / sum(d.signups, ps, pe) },
      retention: { now: mean(d.ret4, s, e), prev: mean(d.ret4, ps, pe) },
      session: { now: median(d.sess, s, e), prev: median(d.sess, ps, pe) },
    };
    const days = [];
    for (let i = s; i <= e; i++) {
      days.push({ ts: d.dates[i], dau: d.dau[i], prev: d.dau[i - n], prevTs: d.dates[i - n], weekAgo: d.dau[i - 7], weekAgoTs: d.dates[i - 7] });
    }
    const avgWau = mean(d.dau, s, e) * 7 * 0.41;
    const spread = 1 + 0.25 * Math.log2(Math.max(1, n / 7));
    const events = d.events.map((ev) => {
      const count = sum(ev.counts, s, e);
      const prev = sum(ev.counts, ps, pe);
      const once = ONCE.includes(ev.name); // fired once per person
      const uniques = once ? Math.round(count * 0.97) : Math.min(count, Math.round(avgWau * spread * ev.reach));
      return { name: ev.name, cat: ev.cat, count, uniques, prev, change: prev > 0 ? (count - prev) / prev : null };
    });
    return { ws: d.ws, start, end, n, prevStart: d.dates[ps], prevEnd: d.dates[pe], kpi, days, events, release: RELEASE, notes: NOTES };
  }

  // Weekly cohorts for the Retention view: share of each signup week active in week k.
  // weekStart: 1 = Monday, 0 = Sunday. The newest cohort may be a part week (days < 7).
  function cohorts(wsId, weeks, weekStart = 1) {
    const d = series(wsId);
    const rng = mulberry32(d.ws.seed * 613);
    const rows = [];
    const lastStart = END - ((new Date(END).getUTCDay() - weekStart + 7) % 7) * DAY;
    for (let c = weeks - 1; c >= 0; c--) {
      const startTs = lastStart - c * 7 * DAY;
      const si = indexOf(d, startTs);
      const ei = Math.min(si + 6, SPAN - 1);
      const size = sum(d.signups, si, ei);
      const cells = [];
      for (let k = 0; k <= c; k++) {
        if (k === 0) { cells.push(1); continue; }
        const base = 0.62 * Math.pow(k, -0.42) + d.ws.ret + (rng() - 0.5) * 0.03;
        cells.push(Math.max(0.05, Math.min(0.99, base)));
      }
      rows.push({ start: startTs, size, cells, days: ei - si + 1 });
    }
    return rows;
  }

  // Signup-to-shared-report funnel for the Funnels view. Step 3 / step 1 is the activation rate.
  function funnel(wsId, start, end) {
    const d = series(wsId);
    const s = indexOf(d, start), e = indexOf(d, end);
    const signed = sum(d.signups, s, e);
    const activated = sum(d.activated, s, e);
    const ev = (name) => sum(d.events.find((x) => x.name === name).counts, s, e);
    // step 2 follows the SDK events in the range; step 4 follows how often reports get shared
    const installed = Math.max(activated, Math.min(Math.round(signed * 0.97), ev("sdk_initialized")));
    const shared = Math.round(activated * Math.min(0.9, 0.72 * ev("report_shared") / ev("report_created")));
    return [
      { label: "Signed up", event: "signup_completed", n: signed },
      { label: "Installed the SDK", event: "sdk_initialized", n: installed },
      { label: "Created a first report", event: "first_report_created", n: activated },
      { label: "Shared a report", event: "report_shared", n: shared },
    ];
  }

  root.TallyData = { DAY, END, SPAN, WORKSPACES, EVENTS, series, overview, cohorts, funnel, earliest: END - (SPAN - 1) * DAY };
})(typeof window !== "undefined" ? window : globalThis);
