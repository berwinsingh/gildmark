/* Tallyline Overview: rendering, controls and the chart scrub. Data comes from data.js (sample). */
(() => {
  "use strict";
  const T = window.TallyData;
  const DAY = T.DAY;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 479px)");

  // ---------- formatting ----------
  const nf = new Intl.NumberFormat("en-GB");
  const nfc = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
  const fDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const fDayY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const fWk = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const fLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const fLongNoY = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const MINUS = "−";
  const NB = " ";
  const day = (ts) => fDay.format(ts).replace(" ", NB);
  const dayY = (ts) => fDayY.format(ts).replace(/ /g, NB);
  const iso = (ts) => new Date(ts).toISOString().slice(0, 10);
  const parseIso = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  const num = (n) => (narrow.matches && n >= 1000 ? nfc.format(n) : nf.format(n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function rangeLabel(s, e) {
    const sy = new Date(s).getUTCFullYear(), ey = new Date(e).getUTCFullYear();
    return sy === ey ? `${day(s)} – ${dayY(e)}` : `${dayY(s)} – ${dayY(e)}`;
  }
  const pct = (x, d = 1) => `${x > 0 ? "+" : x < 0 ? MINUS : ""}${Math.abs(x * 100).toFixed(d)}%`;
  const mmss = (s) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`.replace(/m 0(\d)s/, "m $1s");
  const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  function chg(dir, text, vs) {
    const id = dir === "up" ? "up" : dir === "down" ? "down" : "flat";
    const word = dir === "up" ? "Up" : dir === "down" ? "Down" : "No change,";
    return `<span class="chg ${dir}">${icon(id)}<span class="vh">${word} </span><span>${text}</span>${vs ? ` <span class="vs">${vs}</span>` : ""}</span>`;
  }
  const dirOf = (x, eps) => (x > eps ? "up" : x < -eps ? "down" : "flat");

  // ---------- state ----------
  const params = new URLSearchParams(location.search);
  const MAX_SPAN = 180;
  const MIN_START = T.earliest + MAX_SPAN * DAY;
  const state = {
    ws: T.WORKSPACES.some((w) => w.id === params.get("ws")) ? params.get("ws") : "web",
    range: ["7", "30", "90"].includes(params.get("range")) ? params.get("range") : "30",
    start: 0, end: T.END,
    compare: false,
    view: "overview",
    ui: ["loading", "empty", "error"].includes(params.get("state")) ? params.get("state") : "ready",
    sel: null, hover: null,
  };
  if (params.get("range") === "custom") {
    const f = parseIso(params.get("from")), t = parseIso(params.get("to"));
    if (validCustom(f, t) === "") { state.range = "custom"; state.start = f; state.end = t; }
  }
  if (state.range !== "custom") state.start = T.END - (+state.range - 1) * DAY;
  let data = null;

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.ws !== "web") p.set("ws", state.ws);
    if (state.range !== "30") p.set("range", state.range);
    if (state.range === "custom") { p.set("from", iso(state.start)); p.set("to", iso(state.end)); }
    if (state.ui !== "ready") p.set("state", state.ui);
    const q = p.toString();
    history.replaceState(null, "", `${location.pathname}${q ? `?${q}` : ""}${location.hash}`);
  }
  const wsObj = () => T.WORKSPACES.find((w) => w.id === state.ws);

  // ---------- toast ----------
  const toast = $("#toast");
  let toastTimer = 0;
  function say(msg) {
    toast.textContent = msg;
    toast.removeAttribute("data-hide");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.setAttribute("data-hide", ""), 4200);
  }

  // ---------- page head ----------
  const VIEWS = {
    overview: { title: "Overview", range: true, exp: true },
    funnels: { title: "Funnels", range: true, exp: false },
    retention: { title: "Retention", range: false, exp: false },
    events: { title: "Events", range: true, exp: true },
    settings: { title: "Settings", range: false, exp: false },
  };
  function renderHead() {
    const v = VIEWS[state.view];
    const ws = wsObj();
    $$("[data-ws-name]").forEach((el) => (el.textContent = ws.name));
    $$("[data-ws-plat]").forEach((el) => (el.textContent = ws.platform));
    $("#page-title").textContent = v.title;
    document.title = `${v.title}, ${ws.name} – Tallyline`;
    $("[data-range-tools]").hidden = !v.range;
    const r = state.range === "custom" ? "Custom range" : `Last ${state.range} days`;
    const span = rangeLabel(state.start, state.end);
    const n = Math.round((state.end - state.start) / DAY) + 1;
    const prev = rangeLabel(state.start - n * DAY, state.start - DAY);
    const sub = {
      overview: `${r}: ${span}, compared with ${prev}`,
      funnels: `People who signed up, ${r.toLowerCase()}: ${span}`,
      retention: `Last 8 weekly cohorts of ${ws.name}, weeks starting on ${settings.week}`,
      events: `Every tracked event, ${r.toLowerCase()}: ${span}, compared with ${prev}`,
      settings: `Workspace settings for ${ws.name}`,
    }[state.view];
    $("#page-sub").textContent = sub;
  }

  // ---------- KPIs ----------
  const kpiEl = (k) => $(`[data-kpi="${k}"] dd`);
  function renderKpis() {
    const box = $("#kpis");
    box.setAttribute("aria-busy", String(state.ui === "loading"));
    if (state.ui === "loading") {
      ["wau", "activation", "retention", "session"].forEach((k) => {
        kpiEl(k).innerHTML = `<span class="sk sk-val"></span><span class="sk sk-line"></span>`;
      });
      return;
    }
    const K = data.kpi;
    const vs = "";
    $("#ledger-sub").textContent = `Changes against ${rangeLabel(data.prevStart, data.prevEnd)}; weekly actives against the 7 days before`;
    const w = (K.wau.now - K.wau.prev) / K.wau.prev;
    kpiEl("wau").innerHTML = `<span class="val">${nf.format(K.wau.now)}</span>${chg(dirOf(w, 0.0005), pct(w), "")}<span class="def">Active in the 7 days to ${day(data.end)}, against the 7 before</span>`;
    const a = (K.activation.now - K.activation.prev) * 100;
    kpiEl("activation").innerHTML = `<span class="val">${(K.activation.now * 100).toFixed(1)}<span class="unit">%</span></span>${chg(dirOf(a, 0.05), pts(a), vs)}<span class="def">Signups who created a first report within 7 days</span>`;
    const r = (K.retention.now - K.retention.prev) * 100;
    kpiEl("retention").innerHTML = `<span class="val">${(K.retention.now * 100).toFixed(1)}<span class="unit">%</span></span>${chg(dirOf(r, 0.05), pts(r), vs)}<span class="def">Signups still active 4 weeks after signing up (week 4 in Retention)</span>`;
    const s = Math.round(K.session.now - K.session.prev);
    kpiEl("session").innerHTML = `<span class="val">${mmss(K.session.now)}</span>${chg(dirOf(s, 0.5), `${s > 0 ? "+" : s < 0 ? MINUS : ""}${Math.abs(s)}s`, vs)}<span class="def">Median of daily medians</span>`;
  }
  function pts(x) {
    const v = Math.abs(x) < 0.05 ? 0 : x;
    return `${v > 0 ? "+" : v < 0 ? MINUS : ""}${Math.abs(v).toFixed(1)} pts`;
  }

  // ---------- chart ----------
  const chart = $("#chart");
  chart.tabIndex = 0;
  chart.setAttribute("role", "slider");
  chart.setAttribute("aria-label", "Daily active users, by day");
  chart.setAttribute("aria-valuemin", "1");
  chart.setAttribute("aria-describedby", "chart-help");
  let geo = null;
  let lastShown = null;
  function niceStep(max, count) {
    const raw = max / count;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = [1, 2, 2.5, 5, 10].find((k) => k * p >= raw);
    return m * p;
  }
  function drawChart() {
    if (state.ui === "loading") {
      const ghost = Array.from({ length: 31 }, (_, i) => {
        const dow = (i + 1) % 7;
        const v = 120 - (dow === 5 || dow === 6 ? 70 : 0) - 12 * Math.sin(i / 3);
        return `${i ? "L" : "M"}${(i / 30 * 1000).toFixed(1)} ${(300 - v * 1.6).toFixed(1)}`;
      }).join("");
      chart.innerHTML = `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
        <line class="grid" x1="0" x2="1000" y1="75" y2="75" vector-effect="non-scaling-stroke"/><line class="grid" x1="0" x2="1000" y1="150" y2="150" vector-effect="non-scaling-stroke"/><line class="grid" x1="0" x2="1000" y1="225" y2="225" vector-effect="non-scaling-stroke"/>
        <line class="base" x1="0" x2="1000" y1="299" y2="299" vector-effect="non-scaling-stroke"/>
        <path class="ghost sk" d="${ghost}" vector-effect="non-scaling-stroke"/></svg>`;
      chart.setAttribute("aria-busy", "true");
      $("[data-tally-legend]").hidden = true;
      $("[data-wknd-legend]").hidden = true;
      geo = null;
      renderReadout(0, false);
      return;
    }
    chart.removeAttribute("aria-busy");
    const days = data.days, n = days.length;
    const w = Math.max(240, chart.clientWidth), h = Math.max(160, chart.clientHeight);
    const m = { l: 44, r: 14, t: 22, b: 40 };
    const pw = w - m.l - m.r, ph = h - m.t - m.b;
    let max = 0;
    for (const d of days) { max = Math.max(max, d.dau, state.compare ? d.prev : 0); }
    const step = niceStep(max, h < 260 ? 3 : 4);
    const top = Math.ceil(max / step) * step;
    const gap = n > 1 ? pw / (n - 1) : 0;
    const x = (i) => m.l + (n > 1 ? i * gap : pw / 2);
    const y = (v) => m.t + (1 - v / top) * ph;
    const y0 = y(0);
    const out = [];
    // weekends
    for (let i = 0; i < n; i++) {
      const dow = new Date(days[i].ts).getUTCDay();
      if (dow === 6 || dow === 0) {
        const a = Math.max(m.l, x(i) - gap / 2), b = Math.min(m.l + pw, x(i) + gap / 2);
        out.push(`<rect class="wknd" x="${a.toFixed(1)}" y="${m.t}" width="${Math.max(1, b - a).toFixed(1)}" height="${ph}"/>`);
      }
    }
    // grid and y labels
    for (let v = 0; v <= top + 0.5; v += step) {
      const yy = y(v).toFixed(1);
      if (v > 0) out.push(`<line class="grid" x1="${m.l}" x2="${m.l + pw}" y1="${yy}" y2="${yy}"/>`);
      out.push(`<text x="${m.l - 10}" y="${yy}" text-anchor="end" dominant-baseline="middle">${v === 0 ? "0" : nfc.format(v)}</text>`);
    }
    out.push(`<line class="base" x1="${m.l}" x2="${m.l + pw}" y1="${y0}" y2="${y0}"/>`);
    // Working weeks tallied under the axis: one gate per Monday-to-Friday (four strokes and the
    // fifth struck across them), centred under those five days, with the week's Monday as its label.
    // A week cut by the range edge gets only the strokes for its days. Weekends are the shaded bands.
    const weeks = [];
    for (let i = 0; i < n; i++) {
      const dow = new Date(days[i].ts).getUTCDay();
      if (dow === 0 || dow === 6) continue;
      const last = weeks[weeks.length - 1];
      if (last && dow !== 1 && i - last.idx[last.idx.length - 1] === 1) last.idx.push(i);
      else weeks.push({ idx: [i], mon: dow === 1 ? i : null });
    }
    const tally = gap * 4 >= 12;
    const every = Math.max(1, Math.ceil(56 / Math.max(1, gap * 7)));
    const sp = 3, gTop = y0 + 5, bot = y0 + 15;
    let full = 0;
    for (const wk of weeks) {
      const count = wk.idx.length;
      const cx = (x(wk.idx[0]) + x(wk.idx[count - 1])) / 2;
      if (tally) {
        const strokes = Math.min(count, 4);
        const x0 = cx - (strokes - 1) * sp / 2;
        for (let k = 0; k < strokes; k++) out.push(`<line class="gate${count < 5 ? " part" : ""}" x1="${(x0 + k * sp).toFixed(1)}" x2="${(x0 + k * sp).toFixed(1)}" y1="${gTop}" y2="${bot}"/>`);
        if (count === 5) out.push(`<line class="gate" x1="${(x0 - 2.5).toFixed(1)}" y1="${bot - 1}" x2="${(x0 + 3 * sp + 2.5).toFixed(1)}" y2="${gTop + 1}"/>`);
      } else if (wk.mon !== null) {
        out.push(`<line class="tick" x1="${x(wk.mon).toFixed(1)}" x2="${x(wk.mon).toFixed(1)}" y1="${y0 + 4}" y2="${y0 + 11}"/>`);
      }
      if (count === 5 && full++ % every === 0 && cx > m.l + 18 && cx < m.l + pw - 18) {
        out.push(`<text x="${cx.toFixed(1)}" y="${y0 + 31}" text-anchor="middle">${esc(fDay.format(days[wk.mon].ts))}</text>`);
      }
    }
    $("[data-tally-legend]").hidden = !tally;
    $("[data-wknd-legend]").hidden = false;
    // annotations: the release and the holidays that explain dips
    const shown = data.notes.map((nt) => ({ ...nt, i: Math.round((nt.ts - days[0].ts) / DAY) }))
      .filter((nt) => nt.i >= 0 && nt.i < n).sort((p, q) => p.i - q.i);
    shown.forEach((note, k) => {
      const ri = note.i;
      const xx = x(ri).toFixed(1);
      out.push(`<line class="annot" x1="${xx}" x2="${xx}" y1="${m.t - 6}" y2="${y0}"/>`);
      const next = shown[k + 1];
      const crowded = next && x(next.i) - x(ri) < note.label.length * 7.5 + 12;
      const anchor = crowded || x(ri) > m.l + pw - 90 ? "end" : "start";
      out.push(`<text class="annot-label" x="${(+xx + (anchor === "start" ? 6 : -6)).toFixed(1)}" y="${m.t - 8}" text-anchor="${anchor}">${esc(note.label)}</text>`);
    });
    const path = (key) => days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join("");
    if (state.compare) out.push(`<path class="prevline" d="${path("prev")}"/>`);
    out.push(`<path class="area" d="${path("dau")}L${x(n - 1).toFixed(1)} ${y0}L${x(0).toFixed(1)} ${y0}Z"/>`);
    out.push(`<path class="line" d="${path("dau")}"/>`);
    out.push(`<g class="crs" id="crs-x"><line class="cursor" x1="0" x2="0" y1="${m.t}" y2="${y0}"/></g>`);
    if (state.compare) out.push(`<g class="crs" id="crs-p"><circle class="pdot" r="3.5"/></g>`);
    out.push(`<g class="crs" id="crs-d"><circle class="dot" r="4.5"/></g>`);
    out.push(`<rect id="hit" x="${m.l - gap / 2}" y="0" width="${pw + gap}" height="${h}" fill="transparent"/>`);
    chart.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${out.join("")}</svg><div class="tip" id="tip" aria-hidden="true" style="opacity:0"></div>`;
    geo = { x, y, n, m, gap, pw };
    bindHit();
    const i = current();
    placeCursor(i, false);
    renderReadout(i, false);
    announce(i);
  }
  const current = () => (state.hover ?? state.sel ?? data.days.length - 1);

  function placeCursor(i, tip) {
    if (!geo) return;
    const d = data.days[i];
    const X = geo.x(i);
    $("#crs-x").style.transform = `translate(${X}px, 0)`;
    $("#crs-d").style.transform = `translate(${X}px, ${geo.y(d.dau)}px)`;
    const p = $("#crs-p");
    if (p) p.style.transform = `translate(${X}px, ${geo.y(d.prev)}px)`;
    const t = $("#tip");
    if (!tip) { t.style.opacity = "0"; return; }
    const dlt = (d.dau - d.weekAgo) / d.weekAgo;
    t.innerHTML = `<b>${esc(fWk.format(d.ts))}</b>
      <div class="row"><span>Active</span><span>${nf.format(d.dau)}</span></div>
      <div class="row"><span>vs ${esc(fWk.format(d.weekAgoTs))}</span><span>${pct(dlt)}</span></div>
      ${state.compare ? `<div class="row"><span>${esc(fWk.format(d.prevTs))}</span><span>${nf.format(d.prev)}</span></div>` : ""}`;
    t.style.opacity = "1";
    const tw = t.offsetWidth, th = t.offsetHeight, cw = chart.clientWidth;
    let left = X + 14;
    if (left + tw > cw) left = X - tw - 14;
    let top = geo.y(d.dau) - th - 14;
    if (top < 0) top = geo.y(d.dau) + 14;
    t.style.transform = `translate(${Math.max(0, left)}px, ${top}px)`;
  }

  const roNum = $("#ro-num"), roDate = $("#ro-date"), roDelta = $("#ro-delta");
  function renderReadout(i, animate) {
    if (state.ui === "loading") {
      roNum.innerHTML = `<span class="sk" style="width:5ch;height:0.8em;display:inline-block"></span>`;
      shownText = "";
      roDate.textContent = "Loading…"; roDelta.textContent = "";
      lastShown = null;
      return;
    }
    const d = data.days[i];
    const dlt = (d.dau - d.weekAgo) / d.weekAgo;
    setDigits(nf.format(d.dau), d.dau > (lastShown ?? d.dau) ? 1 : -1, animate && lastShown !== null && lastShown !== d.dau);
    roDate.textContent = fLong.format(d.ts);
    roDelta.innerHTML = `${chg(dirOf(dlt, 0.0005), pct(dlt), `vs ${esc(fLongNoY.format(d.weekAgoTs))}`)}`;
    lastShown = d.dau;
  }
  // The readout rolls only the digits that changed, from the old value to the new one:
  // up from below when the number rises, down from above when it falls. Reduced motion: a short fade.
  let shownText = "", lastSet = 0;
  function setDigits(text, dir, animate) {
    const old = shownText;
    shownText = text;
    const now = performance.now(), rapid = now - lastSet < 140;
    lastSet = now;
    roNum.innerHTML = `<span class="vh">${text}</span>` + [...text].map((c) => `<span class="dg" aria-hidden="true"><span>${c}</span></span>`).join("");
    if (!animate || !roNum.animate) return;
    const spans = $$(".dg > span", roNum);
    const pad = text.length - old.length;
    spans.forEach((el, k) => {
      const was = old[k - pad];
      if (was === text[k] || !/\d/.test(text[k])) return;
      if (reduce.matches) { el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 140, easing: "linear" }); return; }
      // while scrubbing fast, a shorter roll with no stagger keeps every digit legible
      el.animate([{ transform: `translateY(${dir * (rapid ? 40 : 90)}%)`, opacity: rapid ? 0.5 : 0 }, { transform: "none", opacity: 1 }],
        { duration: rapid ? 120 : 240, delay: rapid ? 0 : k * 16, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" });
    });
  }

  function announce(i) {
    const d = data.days[i];
    const dlt = (d.dau - d.weekAgo) / d.weekAgo;
    chart.setAttribute("aria-valuemax", String(data.days.length));
    chart.setAttribute("aria-valuenow", String(i + 1));
    chart.setAttribute("aria-valuetext", `${fLong.format(d.ts)}: ${nf.format(d.dau)} daily active, ${dlt >= 0 ? "up" : "down"} ${Math.abs(dlt * 100).toFixed(1)}% on ${fLongNoY.format(d.weekAgoTs)}`);
  }

  function show(i, { tip = false, animate = true } = {}) {
    placeCursor(i, tip);
    renderReadout(i, animate);
  }

  function bindHit() {
    const hit = $("#hit");
    const idx = (ev) => {
      const r = chart.getBoundingClientRect();
      const px = ev.clientX - r.left;
      return Math.max(0, Math.min(geo.n - 1, Math.round((px - geo.m.l) / (geo.gap || 1))));
    };
    let frame = 0;
    hit.addEventListener("pointermove", (ev) => {
      if (state.ui !== "ready") return;
      const i = idx(ev);
      if (i === state.hover) return;
      state.hover = i;
      chart.classList.add("dragging");
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => show(state.hover ?? i, { tip: true }));
    });
    hit.addEventListener("pointerleave", () => {
      state.hover = null;
      chart.classList.remove("dragging");
      show(current(), { tip: chart.matches(":focus-visible") });
    });
    hit.addEventListener("pointerdown", (ev) => { state.sel = idx(ev); });
  }

  chart.addEventListener("keydown", (ev) => {
    if (!geo || state.ui !== "ready") return;
    const n = geo.n;
    let i = state.sel ?? n - 1;
    const moves = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7 };
    if (ev.key in moves) i += moves[ev.key];
    else if (ev.key === "Home") i = 0;
    else if (ev.key === "End") i = n - 1;
    else return;
    ev.preventDefault();
    state.sel = Math.max(0, Math.min(n - 1, i));
    state.hover = null;
    show(state.sel, { tip: true });
    announce(state.sel);
  });
  chart.addEventListener("focus", () => { if (geo) show(current(), { tip: true, animate: false }); });
  chart.addEventListener("blur", () => { if (geo) placeCursor(current(), false); });
  new ResizeObserver(() => { if (data && state.view === "overview" && state.ui !== "empty" && state.ui !== "error") drawChart(); }).observe(chart);

  // compare toggle and legend
  const compareEl = $("#compare");
  compareEl.addEventListener("change", () => {
    state.compare = compareEl.checked;
    $("[data-prev-legend]").hidden = !state.compare;
    drawChart();
    renderDayTable();
  });

  // day table
  const dtBtn = $("#daytable-btn"), dt = $("#daytable");
  dtBtn.addEventListener("click", () => {
    const open = dt.hidden;
    dt.hidden = !open;
    dtBtn.setAttribute("aria-expanded", String(open));
    dtBtn.textContent = open ? "Hide table" : "Show as table";
    renderDayTable();
  });
  function renderDayTable() {
    if (dt.hidden || !data) return;
    const rows = data.days.slice().reverse().map((d) => {
      const dlt = (d.dau - d.weekAgo) / d.weekAgo;
      return `<tr><td>${esc(fWk.format(d.ts))}</td><td>${nf.format(d.dau)}</td><td>${pct(dlt)}</td>${state.compare ? `<td>${nf.format(d.prev)}</td>` : ""}</tr>`;
    }).join("");
    dt.innerHTML = `<table><caption class="vh">Daily active users, ${esc(rangeLabel(data.start, data.end))}</caption><thead><tr><th scope="col">Day</th><th scope="col">Active</th><th scope="col">vs same day last week</th>${state.compare ? `<th scope="col">Previous period</th>` : ""}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  // ---------- events table ----------
  function EventsTable(root, pageSize) {
    const st = { q: "", cat: "", key: "count", dir: "desc", page: 1 };
    const host = $("[data-table]", root), pager = $("[data-pager]", root), sum = $("[data-ev-sum]", root);
    const q = $("[data-q]", root), cat = $("[data-cat]", root);
    q.addEventListener("input", () => { st.q = q.value.trim().toLowerCase(); st.page = 1; render(); });
    cat.addEventListener("change", () => { st.cat = cat.value; st.page = 1; render(); });
    host.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-key]");
      if (b) {
        const k = b.dataset.key;
        if (st.key === k) st.dir = st.dir === "asc" ? "desc" : "asc";
        else { st.key = k; st.dir = k === "name" ? "asc" : "desc"; }
        st.page = 1;
        render();
        $(`[data-key="${k}"]`, host).focus();
        return;
      }
      if (ev.target.closest("[data-clear]")) { q.value = ""; cat.value = ""; st.q = ""; st.cat = ""; render(); q.focus(); }
    });
    pager.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-page]");
      if (!b || b.disabled) return;
      st.page += +b.dataset.page;
      render();
      const again = $(`[data-page="${b.dataset.page}"]`, pager);
      (again && !again.disabled ? again : $("[data-page]:not(:disabled)", pager))?.focus();
    });
    function rows() {
      const v = data.events.filter((e) => (!st.q || e.name.includes(st.q.replace(/\s+/g, "_"))) && (!st.cat || e.cat === st.cat));
      const val = (e) => (st.key === "change" ? (e.change ?? Infinity) : e[st.key]);
      v.sort((a, b) => {
        const A = val(a), B = val(b);
        const c = typeof A === "string" ? A.localeCompare(B) : A - B;
        return st.dir === "asc" ? c : -c;
      });
      return v;
    }
    const LABEL = { name: "event name", count: "count", uniques: "unique users", change: "change" };
    function th(key, label, cls = "") {
      const sorted = st.key === key;
      return `<th scope="col"${cls ? ` class="${cls}"` : ""}${sorted ? ` aria-sort="${st.dir === "asc" ? "ascending" : "descending"}"` : ""}><button class="sort" type="button" data-key="${key}">${label}${icon(sorted ? "sortarrow" : "sortboth")}</button></th>`;
    }
    function render() {
      const head = `<thead><tr>${th("name", "Event")}<th scope="col" class="cat-col">Category</th>${th("count", "Count")}${th("uniques", `<span class="lg">Unique users</span><span class="sm">Users</span>`)}${th("change", "Change")}</tr></thead>`;
      if (state.ui === "loading") {
        const sk = Array.from({ length: pageSize }, (_, i) => `<tr class="sk-row"><td><span class="sk" style="width:${4 + (i * 37) % 3}rem"></span></td><td class="cat-col"><span class="sk" style="width:5rem"></span></td><td><span class="sk" style="width:3rem;margin-left:auto"></span></td><td><span class="sk" style="width:2.5rem;margin-left:auto"></span></td><td><span class="sk" style="width:2.5rem;margin-left:auto"></span></td></tr>`).join("");
        host.innerHTML = `<table class="tbl" aria-busy="true"><caption class="vh">Loading events</caption>${head}<tbody>${sk}</tbody></table>`;
        pager.innerHTML = `<span class="muted">Loading events…</span>`;
        sum.textContent = "Loading…";
        return;
      }
      const all = rows();
      const pages = Math.max(1, Math.ceil(all.length / pageSize));
      st.page = Math.min(Math.max(1, st.page), pages);
      const from = (st.page - 1) * pageSize;
      const slice = all.slice(from, from + pageSize);
      const maxCount = Math.max(...data.events.map((e) => e.count));
      sum.textContent = `${all.length} of ${data.events.length} events, sorted by ${LABEL[st.key]}, ${st.dir === "asc" ? "lowest" : "highest"} first`.replace("event name, lowest first", "event name, A to Z").replace("event name, highest first", "event name, Z to A");
      let body;
      if (!slice.length) {
        const what = [st.q && `“${esc(st.q)}”`, st.cat && `in ${esc(st.cat)}`].filter(Boolean).join(" ");
        body = `<tr class="tbl-empty"><td colspan="5">No events match ${what} in this range. <button class="linkbtn" type="button" data-clear>Clear filters</button></td></tr>`;
      } else {
        body = slice.map((e) => {
          const c = e.change;
          const change = c === null ? `<span class="chg flat">first seen</span>` : chg(dirOf(c, 0.0005), pct(c), "");
          return `<tr><td><code>${e.name.replace(/_/g, "_<wbr>")}</code></td><td class="cat-col">${e.cat}</td>
            <td><span class="count-cell"><span class="bar" aria-hidden="true"><i style="transform:scaleX(${(e.count / maxCount).toFixed(3)})"></i></span><span class="n">${num(e.count)}</span></span></td>
            <td>${num(e.uniques)}</td><td>${change}</td></tr>`;
        }).join("");
      }
      host.innerHTML = `<table class="tbl"><caption class="vh">Events for ${esc(rangeLabel(data.start, data.end))}, page ${st.page} of ${pages}</caption>${head}<tbody>${body}</tbody></table>`;
      pager.innerHTML = `<span class="muted">${all.length ? `Showing ${from + 1}–${from + slice.length} of ${all.length}` : "Nothing to show"}</span>
        <span class="btns"><span class="muted" style="align-self:center">Page ${st.page} of ${pages}</span>
        <button class="button button--quiet" type="button" data-page="-1"${st.page <= 1 ? " disabled" : ""}>Previous</button>
        <button class="button button--quiet" type="button" data-page="1"${st.page >= pages ? " disabled" : ""}>Next</button></span>`;
    }
    return { render, rows, focus: () => q.focus() };
  }
  const tblOv = EventsTable($("[data-events-ov]"), 8);
  const tblAll = EventsTable($("[data-events-all]"), 12);
  narrow.addEventListener("change", () => { if (data) { tblOv.render(); tblAll.render(); } });

  // ---------- overview states ----------
  const ovBody = $("[data-ov-body]"), ovState = $("[data-ov-state]");
  const SNIPPETS = {
    web: `import { tallyline } from "@tallyline/browser";\n\ntallyline.init("tl_pub_quarry_web");\ntallyline.track("signup_completed", { plan: "team" });`,
    ios: `import Tallyline\n\nTallyline.configure(key: "tl_pub_quarry_ios")\nTallyline.track("signup_completed", ["plan": "team"])`,
    android: `import com.tallyline.Tallyline\n\nTallyline.init(context, "tl_pub_quarry_android")\nTallyline.track("signup_completed", mapOf("plan" to "team"))`,
  };
  function renderOverview() {
    $("[data-sample-note]").hidden = state.ui === "empty";
    const busy = state.ui === "loading";
    $("#range").disabled = busy;
    $("#compare").disabled = busy;
    $("#daytable-btn").disabled = busy;
    if (busy && !dt.hidden) { dt.hidden = true; dtBtn.setAttribute("aria-expanded", "false"); dtBtn.textContent = "Show as table"; }
    $$("[data-events-ov] .filters :is(input, select, button)").forEach((el) => (el.disabled = busy));
    if (state.ui === "empty" || state.ui === "error") {
      ovBody.hidden = true;
      ovState.hidden = false;
      const ws = wsObj();
      ovState.innerHTML = state.ui === "empty"
        ? `<div class="panel">${icon("plug")}
            <h2>${esc(ws.name)} hasn\u2019t sent any events yet</h2>
            <p>Overview fills in as soon as the ${esc(ws.platform.toLowerCase())} sends its first event. Add this where the app starts, after sign-in; events show here within a minute.</p>
            <div class="snippet"><pre tabindex="0" aria-label="Install snippet"><code>${esc(SNIPPETS[ws.id])}</code></pre></div>
            <p class="help">The key shown is the sample key of this generated workspace.</p>
            <div class="row-actions" style="justify-content:flex-start"><button class="button" type="button" data-recheck>Check for events</button>
              <button class="button button--quiet" type="button" data-copy>Copy snippet</button></div>
          </div>`
        : `<div class="panel panel--error" role="alert">${icon("alert")}
            <h2>Overview didn’t load</h2>
            <p>The query for ${esc(rangeLabel(state.start, state.end))} timed out after 30 seconds. Your data is safe; nothing was lost. Try again, or pick a shorter range.</p>
            <div class="row-actions" style="justify-content:flex-start">
              <button class="button" type="button" data-retry>Try again</button>
              <button class="button button--quiet" type="button" data-short>Show last 7 days</button>
            </div>
          </div>`;
      return;
    }
    ovBody.hidden = false;
    ovState.hidden = true;
    renderKpis();
    drawChart();
    renderDayTable();
    tblOv.render();
  }
  ovState.addEventListener("click", async (ev) => {
    if (ev.target.closest("[data-copy]")) {
      const code = $("pre code", ovState).textContent;
      try { await navigator.clipboard.writeText(code); say("Snippet copied. Paste it where your app starts."); }
      catch { const r = document.createRange(); r.selectNodeContents($("pre code", ovState)); getSelection().removeAllRanges(); getSelection().addRange(r); say("Snippet selected. Press Ctrl+C to copy it."); }
    }
    if (ev.target.closest("[data-recheck]")) reload("Events found. Overview is up to date.");
    if (ev.target.closest("[data-retry]")) reload("Overview loaded.");
    if (ev.target.closest("[data-short]")) { setRangeKind("7"); reload("Showing the last 7 days."); }
  });
  function reload(msg) {
    setUi("loading");
    setTimeout(() => { setUi("ready"); say(msg); $("#page-title").focus(); }, reduce.matches ? 300 : 700);
  }
  function setUi(ui) {
    state.ui = ui;
    const r = $(`input[name="uistate"][value="${ui}"]`);
    if (r) r.checked = true;
    syncUrl();
    renderOverview();
    tblAll.render();
  }
  $$('input[name="uistate"]').forEach((r) => r.addEventListener("change", () => setUi(r.value)));

  // ---------- other views ----------
  function renderFunnels() {
    const steps = T.funnel(state.ws, state.start, state.end);
    const first = steps[0].n || 1;
    $("#funnel").innerHTML = steps.map((s, i) => {
      const prev = i ? steps[i - 1].n : s.n;
      return `<li><span><span class="vh">Step ${i + 1}: </span>${esc(s.label)} <code class="muted">${s.event}</code></span>
        <span class="fbar" aria-hidden="true"><i style="width:${(s.n / first * 100).toFixed(1)}%"></i></span>
        <span class="fnum">${nf.format(s.n)}</span>
        ${i ? `<span class="fconv">${(s.n / prev * 100).toFixed(1)}% of the step before, ${(s.n / first * 100).toFixed(1)}% of signups</span>` : `<span class="fconv">Everyone who signed up in the range</span>`}</li>`;
    }).join("");
  }
  function renderRetention() {
    const rows = T.cohorts(state.ws, 8, settings.week === "Sunday" ? 0 : 1);
    const weeks = rows.length;
    const head = `<thead><tr><th scope="col">Signup week</th><th scope="col">People</th>${Array.from({ length: weeks }, (_, k) => `<th scope="col">Week ${k}</th>`).join("")}</tr></thead>`;
    const body = rows.map((r) => `<tr><th scope="row">${esc(day(r.start))}${r.days < 7 ? ` <span class="muted xsmall">${r.days} of 7 days so far</span>` : ""}</th><td>${nf.format(r.size)}</td>${Array.from({ length: weeks }, (_, k) => {
      const v = r.cells[k];
      if (v === undefined) return `<td class="c"></td>`;
      const mix = Math.round(v * 70);
      return `<td class="c" style="background:color-mix(in oklab, var(--accent) ${mix}%, var(--bg));color:var(${mix >= 60 ? "--accent-ink" : "--ink"})">${(v * 100).toFixed(0)}%</td>`;
    }).join("")}</tr>`).join("");
    $("#cohort").innerHTML = `<caption class="vh">Weekly retention by signup cohort</caption>${head}<tbody>${body}</tbody>`;
  }
  const settings = { week: "Monday", tz: "UTC", active: "Fire any event" };
  const sForm = $("#settings-form");
  function renderSettings() {
    $("#s-name").value = wsObj().name;
  }
  sForm.addEventListener("input", () => { $("#s-ok").textContent = ""; });
  sForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = $("#s-name"), err = $("#s-name-err");
    const v = name.value.trim();
    let msg = "";
    if (!v) msg = "Give the workspace a name, so teammates can find it in the switcher.";
    else if (v.length > 40) msg = `That name is ${v.length} characters; keep it to 40.`;
    name.setAttribute("aria-invalid", String(!!msg));
    err.hidden = !msg;
    err.textContent = msg;
    if (msg) { name.focus(); return; }
    wsObj().name = v;
    const tz = $("#s-tz").selectedOptions[0].textContent;
    const active = $("#s-active").value;
    settings.week = sForm.week.value;
    renderHead();
    buildMenu();
    const later = [tz !== settings.tz && `the ${tz} time zone`, active !== settings.active && "the new definition of active"].filter(Boolean);
    settings.tz = tz; settings.active = active;
    $("#s-ok").textContent = `Saved. Retention cohorts now start on ${settings.week}.` +
      (later.length ? ` ${later.join(" and ").replace(/^t/, "T")} apply from the next daily rebuild at 06:00 UTC; figures shown now stay as they are.` : "");
  });

  // ---------- data + render ----------
  function load() {
    data = T.overview(state.ws, state.start, state.end);
    state.sel = null; state.hover = null; lastShown = null;
    $("#prev-legend").textContent = `Previous period, ${rangeLabel(data.prevStart, data.prevEnd)}`;
    render();
    $("#sr-status").textContent = `${wsObj().name}, ${rangeLabel(state.start, state.end).replace(/\u00a0/g, " ")}: ${data.n} days loaded.`;
  }
  function render() {
    renderHead();
    if (state.view === "overview") renderOverview();
    if (state.view === "events") tblAll.render();
    if (state.view === "funnels") renderFunnels();
    if (state.view === "retention") renderRetention();
    if (state.view === "settings") renderSettings();
  }

  // ---------- range control ----------
  const rangeInputs = $$('input[name="range"]');
  const custom = $("#custom"), fromEl = $("#from"), toEl = $("#to"), customMsg = $("#custom-msg");
  const customRadio = rangeInputs.find((r) => r.value === "custom");
  fromEl.min = toEl.min = iso(MIN_START);
  fromEl.max = toEl.max = iso(T.END);
  function setRangeKind(kind) {
    state.range = kind;
    state.end = T.END;
    state.start = T.END - (+kind - 1) * DAY;
    rangeInputs.forEach((r) => (r.checked = r.value === kind));
    syncUrl();
    load();
  }
  function validCustom(f, t) {
    if (Number.isNaN(f) || Number.isNaN(t)) return "Pick both a start and an end date.";
    if (f > t) return "The start date is after the end date. Swap them, or pick a new start.";
    if (t > T.END) return `Data runs through 15 Dec 2026. Pick an end date on or before it.`;
    if (f < MIN_START) return `The earliest start with a full comparison period is ${dayY(MIN_START)}.`;
    const span = Math.round((t - f) / DAY) + 1;
    if (span > MAX_SPAN) return `That range is ${span} days. Keep it to ${MAX_SPAN} or fewer.`;
    if (span < 2) return "Pick at least two days, so there is a line to draw.";
    return "";
  }
  function openCustom() {
    fromEl.value = iso(state.start); toEl.value = iso(state.end);
    customMsg.className = "help";
    customMsg.textContent = `Up to ${MAX_SPAN} days, ending on or before 15 Dec 2026.`;
    [fromEl, toEl].forEach((el) => el.removeAttribute("aria-invalid"));
    custom.hidden = false;
    customRadio.setAttribute("aria-expanded", "true");
  }
  function closeCustom(revert) {
    if (custom.hidden) return;
    custom.hidden = true;
    customRadio.setAttribute("aria-expanded", "false");
    if (revert) {
      rangeInputs.forEach((r) => (r.checked = r.value === state.range));
      (rangeInputs.find((r) => r.checked) || customRadio).focus();
    }
  }
  rangeInputs.forEach((r) => r.addEventListener("change", () => {
    if (r.value === "custom") { openCustom(); return; }
    closeCustom(false);
    setRangeKind(r.value);
  }));
  customRadio.addEventListener("click", () => { if (custom.hidden) openCustom(); });
  custom.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = parseIso(fromEl.value), t = parseIso(toEl.value);
    const msg = validCustom(f, t);
    if (msg) {
      customMsg.className = "error";
      customMsg.textContent = msg;
      const bad = Number.isNaN(f) || f < MIN_START || f > t ? fromEl : toEl;
      [fromEl, toEl].forEach((el) => el.setAttribute("aria-invalid", String(el === bad)));
      bad.focus();
      return;
    }
    state.range = "custom"; state.start = f; state.end = t;
    closeCustom(false);
    customRadio.focus();
    syncUrl();
    load();
    say(`Showing ${rangeLabel(f, t).replace(/ /g, " ")}.`);
  });
  $("[data-custom-cancel]").addEventListener("click", () => closeCustom(true));
  custom.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); closeCustom(true); } });

  // ---------- workspace menu ----------
  const wsBtn = $("#ws-btn"), wsMenu = $("#ws-menu");
  function buildMenu() {
    wsMenu.innerHTML = T.WORKSPACES.map((w) => `<li role="none"><button type="button" role="menuitemradio" aria-checked="${w.id === state.ws}" data-ws="${w.id}"><span>${esc(w.name)}</span><span>${esc(w.platform)}</span></button></li>`).join("");
  }
  function openMenu() {
    buildMenu();
    wsMenu.hidden = false;
    wsBtn.setAttribute("aria-expanded", "true");
    ($('[aria-checked="true"]', wsMenu) || $("button", wsMenu)).focus();
  }
  function closeMenu(focusBtn) {
    if (wsMenu.hidden) return;
    wsMenu.hidden = true;
    wsBtn.setAttribute("aria-expanded", "false");
    if (focusBtn) wsBtn.focus();
  }
  wsBtn.addEventListener("click", () => (wsMenu.hidden ? openMenu() : closeMenu(true)));
  wsBtn.addEventListener("keydown", (ev) => { if (ev.key === "ArrowDown") { ev.preventDefault(); openMenu(); } });
  wsMenu.addEventListener("keydown", (ev) => {
    const items = $$("button", wsMenu);
    const i = items.indexOf(document.activeElement);
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      items[(i + (ev.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    } else if (ev.key === "Home") { ev.preventDefault(); items[0].focus(); }
    else if (ev.key === "End") { ev.preventDefault(); items[items.length - 1].focus(); }
    else if (ev.key === "Escape") { ev.preventDefault(); closeMenu(true); }
    else if (ev.key === "Tab") closeMenu(false);
  });
  wsMenu.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-ws]");
    if (!b) return;
    state.ws = b.dataset.ws;
    closeMenu(true);
    syncUrl();
    load();
    say(`Switched to ${wsObj().name}.`);
  });
  document.addEventListener("pointerdown", (ev) => {
    if (!wsMenu.hidden && !ev.target.closest(".ws")) closeMenu(false);
    if (!custom.hidden && !ev.target.closest(".range-wrap")) closeCustom(true);
  });

  // ---------- export ----------
  $$("[data-export]").forEach((btn) => btn.addEventListener("click", () => {
    if (state.ui !== "ready") return;
    const tbl = btn.closest("[data-events-all]") ? tblAll : tblOv;
    const rows = tbl.rows();
    const lines = [["event", "category", "count", "unique_users", "previous_count", "change_pct"].join(",")]
      .concat(rows.map((e) => [e.name, e.cat, e.count, e.uniques, e.prev, e.change === null ? "" : (e.change * 100).toFixed(2)].join(",")));
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tallyline-${wsObj().name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-events-${iso(state.start)}-to-${iso(state.end)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say(`Exported ${rows.length} events for ${rangeLabel(state.start, state.end).replace(/ /g, " ")}.`);
  }));

  // ---------- router + drawer ----------
  const drawer = $("#drawer");
  $("[data-open-drawer]").addEventListener("click", () => drawer.showModal());
  $("[data-close-drawer]").addEventListener("click", () => drawer.close());
  drawer.addEventListener("click", (ev) => { if (ev.target === drawer || ev.target.closest("a")) drawer.close(); });
  function route(first) {
    const v = location.hash.slice(1);
    state.view = v in VIEWS ? v : "overview";
    $$("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== state.view));
    $$("[data-nav] a").forEach((a) => {
      if (a.getAttribute("href") === `#${state.view}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    closeMenu(false); closeCustom(true);
    render();
    if (!first) { $("#page-title").focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  window.addEventListener("hashchange", () => route(false));

  // "/" focuses the event filter
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "/" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target.closest("input, select, textarea, [contenteditable]")) return;
    if (state.view !== "overview" && state.view !== "events") return;
    if (state.view === "overview" && state.ui !== "ready") return;
    ev.preventDefault();
    (state.view === "events" ? $("#q-all") : $("#q-ov")).focus();
  });

  // ---------- start ----------
  rangeInputs.forEach((r) => (r.checked = r.value === state.range));
  const uiRadio = $(`input[name="uistate"][value="${state.ui}"]`);
  if (uiRadio) uiRadio.checked = true;
  data = T.overview(state.ws, state.start, state.end);
  $("#prev-legend").textContent = `Previous period, ${rangeLabel(data.prevStart, data.prevEnd)}`;
  route(true);
})();
