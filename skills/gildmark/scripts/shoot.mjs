#!/usr/bin/env node
// shoot.mjs: render a page in headless Chrome/Edge at several widths, save screenshots, and check
// what a reviewer would otherwise miss. Node 18+ built-ins only (uses the global WebSocket of
// Node 22+, or falls back to a tiny built-in client).
//
// Usage:
//   node shoot.mjs <file-or-url> [--widths 320,390,768,1024,1280,1440,1920] [--project DIR]
//                  [--out DIR] [--no-full] [--no-js-check] [--reduced-motion] [--json] [--timeout 45]
//                  [--smooth lenis|native] [--mode persuade|operate|read|experience]
//
// For each width: <out>/w<width>-hero.png (first screen) and w<width>-full.png (whole page, after
// scrolling to trigger reveals). Report (stdout + <out>/report.json): horizontal overflow and the
// elements causing it, content still invisible after scrolling, broken images, console errors and
// exceptions, small tap targets (<44px, widths < 768), the rendered font of h1/body and whether it
// loaded, at the widest width the visible text with JavaScript disabled, hero pictures whose plain
// ground almost matches the page (a seam), and how the page scrolls (lenis, css or native).
// --smooth says what the Picks block resolved motion.smooth_scroll to; a different result is a problem.
// --mode persuade|experience: a page with no real picture (photo, painting, video; not an SVG drawing
// or a stand-in) is a problem, and Lenis on a page under five screens tall is noted.
// Exit: 0 clean, 1 problems found, 2 usage or browser error.

import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createConnection } from "node:net";
import { randomBytes } from "node:crypto";

const HEIGHTS = { 320: 568, 360: 740, 375: 812, 390: 844, 414: 896, 768: 1024, 820: 1180, 1024: 768, 1280: 800, 1366: 768, 1440: 900, 1536: 864, 1920: 1080 };
const DEFAULT_WIDTHS = [320, 390, 768, 1024, 1280, 1440, 1920];

function parseArgs(argv) {
  const a = { target: null, widths: null, project: null, out: null, full: true, jsCheck: true, reduced: false, json: false, timeout: 45, smooth: null, mode: null };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    const next = () => { if (i + 1 >= argv.length) fail(`${v} needs a value`); return argv[++i]; };
    if (v === "--widths") {
      const raw = next().split(",").map((x) => x.trim()).filter(Boolean);
      if (!raw.length || raw.some((x) => !/^\d+$/.test(x) || +x < 200 || +x > 4000)) fail(`--widths needs comma-separated widths between 200 and 4000, got "${raw.join(",")}"`);
      a.widths = raw.map(Number);
    }
    else if (v === "--project") a.project = next();
    else if (v === "--out") a.out = next();
    else if (v === "--no-full") a.full = false;
    else if (v === "--no-js-check") a.jsCheck = false;
    else if (v === "--reduced-motion") a.reduced = true;
    else if (v === "--json") a.json = true;
    else if (v === "--mode") { a.mode = next(); if (!/^(persuade|operate|read|experience)$/.test(a.mode)) fail(`--mode is persuade, operate, read or experience, got "${a.mode}"`); }
    else if (v === "--smooth") { a.smooth = next(); if (!/^(lenis|native)$/.test(a.smooth)) fail(`--smooth is lenis or native, got "${a.smooth}"`); }
    else if (v === "--timeout") a.timeout = parseInt(next(), 10) || 45;
    else if (v === "-h" || v === "--help") { console.log(readHelp()); process.exit(0); }
    else if (v.startsWith("--")) fail(`unknown option ${v}`);
    else a.target = v;
  }
  if (!a.target) fail("give a file path or URL to shoot");
  return a;
}

function readHelp() {
  return "node shoot.mjs <file-or-url> [--widths 320,390,...] [--project DIR] [--out DIR] [--no-full] [--no-js-check] [--reduced-motion] [--json] [--timeout 45] [--smooth lenis|native] [--mode persuade|operate|read|experience]";
}

function fail(msg) { console.error(`shoot: ${msg}`); process.exit(2); }

function widthsFromConfig(project) {
  const script = join(fileURLToPath(new URL(".", import.meta.url)), "config.py");
  for (const py of ["python3", "python", "py"]) {
    try {
      const out = execFileSync(py, [script, "get", "review.widths", "--project", project], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15000 });
      const w = JSON.parse(out);
      if (Array.isArray(w) && w.length) return w;
    } catch (e) {
      if (e.status === 2) fail((e.stderr || "").toString().trim().replace(/^config error: /, "config error: "));
    }
  }
  return null;
}

function findBrowser() {
  const env = process.env.CHROME_PATH || process.env.GILDMARK_BROWSER;
  const cands = [env,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium"];
  for (const c of cands) if (c && existsSync(c)) return c;
  fail("no Chrome, Edge or Chromium found; set CHROME_PATH to the browser executable");
}

// ---- minimal WebSocket client (used only when globalThis.WebSocket is missing) ----
class MiniWS {
  constructor(url) {
    const u = new URL(url);
    this.listeners = {};
    this.buf = Buffer.alloc(0);
    this.sock = createConnection({ host: u.hostname, port: Number(u.port) }, () => {
      const key = randomBytes(16).toString("base64");
      this.sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    this.open = false;
    this.sock.on("data", (d) => this._data(d));
    this.sock.on("error", (e) => this._emit("error", e));
    this.sock.on("close", () => this._emit("close"));
  }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  _emit(t, e) { for (const f of this.listeners[t] || []) f(e); }
  _data(d) {
    this.buf = Buffer.concat([this.buf, d]);
    if (!this.open) {
      const i = this.buf.indexOf("\r\n\r\n");
      if (i < 0) return;
      this.buf = this.buf.subarray(i + 4);
      this.open = true;
      this._emit("open");
    }
    for (;;) {
      if (this.buf.length < 2) return;
      let len = this.buf[1] & 127, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const fin = (this.buf[0] & 0x80) !== 0, op = this.buf[0] & 15;
      const payload = Buffer.from(this.buf.subarray(off, off + len));
      this.buf = this.buf.subarray(off + len);
      if (op === 8) { this.close(); return; }
      if (op !== 0 && op !== 1) continue; // ignore ping/pong/binary
      this._parts = (this._parts || []);
      this._parts.push(payload);
      if (fin) { const data = Buffer.concat(this._parts).toString("utf8"); this._parts = []; this._emit("message", { data }); }
    }
  }
  send(str) {
    const payload = Buffer.from(str, "utf8"), mask = randomBytes(4);
    let header;
    if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
    else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(payload.length, 2); }
    else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(payload.length), 2); }
    const masked = Buffer.alloc(payload.length);
    for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
  }
  close() { try { this.sock.end(); } catch {} }
}

// ---- CDP ----
class CDP {
  constructor(wsUrl) {
    const WS = globalThis.WebSocket || MiniWS;
    this.ws = new WS(wsUrl);
    this.id = 0; this.pending = new Map(); this.handlers = [];
    this.ready = new Promise((res, rej) => { this.ws.addEventListener("open", res); this.ws.addEventListener("error", rej); });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id); this.pending.delete(msg.id);
        msg.error ? rej(new Error(`${msg.error.message}`)) : res(msg.result);
      } else if (msg.method) for (const h of this.handlers) h(msg);
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const p = new Promise((res, rej) => this.pending.set(id, { res, rej }));
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return p;
  }
  on(fn) { this.handlers.push(fn); }
  close() { try { this.ws.close(); } catch {} }
}

function launch(browser, profile, onSpawn) {
  const args = ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--mute-audio",
    "--disable-background-networking", "--disable-sync", "--force-color-profile=srgb",
    // lets the collision check read pixels of local images (file:// pages count as one origin)
    "--allow-file-access-from-files",
    // CI runners (Ubuntu 24.04) block Chrome's user-namespace sandbox; only there, run without it
    ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank"];
  const proc = spawn(browser, args, { stdio: ["ignore", "ignore", "pipe"] });
  onSpawn(proc);
  return new Promise((res, rej) => {
    let err = "";
    const t = setTimeout(() => rej(new Error(`browser did not start in 20s: ${err.slice(0, 300)}`)), 20000);
    proc.stderr.on("data", (d) => {
      err += d.toString();
      const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); res({ proc, ws: m[1] }); }
    });
    proc.on("exit", (code) => { clearTimeout(t); rej(new Error(`browser exited (${code}): ${err.slice(0, 300)}`)); });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = `(() => {
  const vw = document.documentElement.clientWidth;
  const sw = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
  const sel = (el) => {
    if (el.id) return el.tagName.toLowerCase() + "#" + el.id;
    const c = (el.getAttribute("class") || "").trim().split(/\\s+/).filter(Boolean).slice(0, 2).join(".");
    return el.tagName.toLowerCase() + (c ? "." + c : "");
  };
  const offenders = [];
  if (sw > vw + 1) {
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 1 || r.left < -1)) {
        let clipped = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= vw + 1) { clipped = true; break; } }
        }
        if (!clipped) offenders.push({ el: sel(el), right: Math.round(r.right), width: Math.round(r.width) });
      }
      if (offenders.length >= 8) break;
    }
  }
  // Content still invisible after scrolling: the top-most opacity-0 element of a piece of content.
  // Popovers, menus and tooltips (absolute/fixed, or role menu/tooltip) are hidden on purpose and skipped.
  const hiddenEls = [];
  for (const el of document.querySelectorAll("main *, body > section, body > header *, body > footer *, h1, h2, h3, p, img, video, picture, a, button")) {
    if (el.closest("[hidden], dialog:not([open]), [aria-hidden='true'], template, noscript, details:not([open]) > :not(summary), [role=menu], [role=tooltip], [popover]")) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const s = getComputedStyle(el);
    const media = /^(IMG|VIDEO|PICTURE|SVG)$/i.test(el.tagName);
    if (s.visibility === "hidden" || !(media || (el.textContent || "").trim().length > 2)) continue;
    // Opacity is not inherited: a child of an opacity-0 wrapper reads 1 itself, so multiply up the tree.
    let eff = parseFloat(s.opacity);
    for (let p = el.parentElement; p && p !== document.documentElement && eff >= 0.05; p = p.parentElement) eff *= parseFloat(getComputedStyle(p).opacity);
    if (eff >= 0.05) continue;
    let top = el;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (parseFloat(getComputedStyle(p).opacity) < 0.05) top = p;
    if (hiddenEls.includes(top)) continue;
    let overlay = false;
    for (let p = top; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === "absolute" || ps === "fixed") { overlay = true; break; } }
    if (!overlay) hiddenEls.push(top);
    if (hiddenEls.length >= 12) break;
  }
  window.__gildmarkHidden = hiddenEls;
  const hidden = hiddenEls.map(sel);
  const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc.slice(-80)).slice(0, 8);
  // Tap targets on small screens: under 44px is reported (best practice); under 24px is a problem (WCAG 2.2 AA).
  const small = [], tiny = [];
  if (vw < 768) {
    for (const el of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button]")) {
      let r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      if (!r.width || s.visibility === "hidden" || s.display === "none" || parseFloat(s.opacity) < 0.05) continue;
      if (r.width <= 2 || r.height <= 2) continue; // visually hidden (sr-only) controls
      if (/^(checkbox|radio)$/i.test(el.type || "") && (el.labels || []).length) {
        const lr = el.labels[0].getBoundingClientRect();
        r = { width: Math.max(r.width, lr.width), height: Math.max(r.height, lr.height) };
      }
      if (s.display === "inline" && el.closest("p, li, td, figcaption, blockquote, dd")) continue;
      const tag = sel(el) + " " + Math.round(r.width) + "x" + Math.round(r.height);
      if (r.width < 23.5 || r.height < 23.5) tiny.push(tag);
      else if (r.width < 43.5 || r.height < 43.5) small.push(tag);
      if (small.length + tiny.length >= 20) break;
    }
  }
  const fontOf = (el) => {
    if (!el) return null;
    const fam = getComputedStyle(el).fontFamily;
    const first = fam.split(",")[0].trim().replace(/^["']|["']$/g, "");
    const generic = /^(serif|sans-serif|monospace|system-ui|cursive|fantasy|ui-[a-z-]+|-apple-system|blinkmacsystemfont)$/i.test(first);
    const system = /^(georgia|times new roman|times|arial|helvetica|helvetica neue|segoe ui|verdana|tahoma|trebuchet ms|courier new|consolas|menlo|monaco|sf pro(?: display| text)?|roboto)$/i.test(first);
    const faces = [...document.fonts].filter((f) => f.family.replace(/^["']|["']$/g, "").toLowerCase() === first.toLowerCase());
    let loaded = null;
    if (!generic && faces.length) loaded = faces.some((f) => f.status === "loaded");
    else if (!generic && !system) {
      // not a web font: is it installed locally? Compare glyph widths against two fallbacks.
      const c = document.createElement("canvas").getContext("2d"), t = "mmmmmmmmmmlliWWWWWw0123";
      const width = (f) => { c.font = "72px " + f; return c.measureText(t).width; };
      loaded = ["monospace", "serif"].some((fb) => width(JSON.stringify(first) + ", " + fb) !== width(fb));
    }
    return { family: first, loaded, declared: faces.length };
  };
  // Collisions: text running into an image/stand-in, or two text blocks overlapping. Intentional
  // overlaps (type set over an image on purpose) opt out with data-overlap on the text or an ancestor.
  // The part of an element you can actually see: its box cut by every ancestor that clips overflow.
  const clipOf = (el) => {
    const b = el.getBoundingClientRect(); let L = b.left, T = b.top, R = b.right, B = b.bottom;
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX !== "visible" || ps.overflowY !== "visible" || (ps.clipPath && ps.clipPath !== "none")) {
        const q = p.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom);
      }
    }
    return { left: L, top: T, right: R, bottom: B, width: Math.max(0, R - L), height: Math.max(0, B - T) };
  };
  const vis = (el) => { const st = getComputedStyle(el); return st.visibility !== "hidden" && st.display !== "none" && parseFloat(st.opacity) >= 0.05; };
  const boxes = [...document.querySelectorAll("img, video, canvas, picture, iframe, [data-standin], figure > svg, main svg[width], .standin")]
    .filter((m) => vis(m)).map((m) => ({ m, r: m.getBoundingClientRect(), c: clipOf(m) })).filter((x) => x.c.width * x.c.height > 2500);
  const textEls = [...document.querySelectorAll("h1, h2, h3, h4, p, li, blockquote, figcaption, label, a.button, button")]
    .filter((t) => vis(t) && !t.closest("[data-overlap], [aria-hidden='true'], dialog:not([open]), nav ul, [role=menu], [role=tooltip]"));
  const textRects = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return [...rg.getClientRects()].filter((r) => r.width > 1 && r.height > 1); };
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  // Text over a picture is only a collision where the picture is busy. Art often carries its own
  // quiet ground (a room drawn on the page colour, a transparent overlay): text there reads fine.
  // Returns true (busy), false (quiet or transparent) or null (pixels unreadable: cross-origin).
  const scratch = document.createElement("canvas"); scratch.width = scratch.height = 24;
  const sctx = scratch.getContext("2d", { willReadFrequently: true });
  const busyUnder = (m, box, clip, tr) => {
    let src = m;
    if (m.tagName === "PICTURE") src = m.querySelector("img");
    if (!src || !/^(IMG|CANVAS|VIDEO)$/.test(src.tagName)) return true;
    const nw = src.naturalWidth || src.videoWidth || src.width, nh = src.naturalHeight || src.videoHeight || src.height;
    if (!nw || !nh) return true;
    const fit = getComputedStyle(src).objectFit;
    let dw = box.width, dh = box.height;
    if (fit === "contain" || fit === "cover" || fit === "scale-down" || fit === "none") {
      const sc = fit === "none" ? 1 : (fit === "cover" ? Math.max : Math.min)(box.width / nw, box.height / nh);
      dw = nw * Math.min(sc, fit === "scale-down" ? 1 : sc); dh = nh * Math.min(sc, fit === "scale-down" ? 1 : sc);
    }
    const dx = box.left + (box.width - dw) / 2, dy = box.top + (box.height - dh) / 2;
    const L = Math.max(tr.left, clip.left, dx), T = Math.max(tr.top, clip.top, dy);
    const R = Math.min(tr.right, clip.right, dx + dw), B = Math.min(tr.bottom, clip.bottom, dy + dh);
    if (R - L < 2 || B - T < 2) return false; // over the empty part of a letterboxed picture
    const kx = nw / dw, ky = nh / dh;
    try {
      sctx.clearRect(0, 0, 24, 24);
      sctx.drawImage(src, (L - dx) * kx, (T - dy) * ky, (R - L) * kx, (B - T) * ky, 0, 0, 24, 24);
      const d = sctx.getImageData(0, 0, 24, 24).data;
      // Busy = detail (neighbouring pixels differ), not just a smooth gradient or vignette.
      const lum = new Float32Array(576), op = new Uint8Array(576); let alpha = 0;
      for (let i = 0; i < 576; i++) { const k = i * 4; alpha += d[k + 3]; op[i] = d[k + 3] >= 32; lum[i] = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; }
      if (alpha / 576 < 26) return false; // mostly transparent
      let e = 0, n = 0;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
        const i = y * 24 + x; if (!op[i]) continue;
        if (x < 23 && op[i + 1]) { e += Math.abs(lum[i] - lum[i + 1]); n++; }
        if (y < 23 && op[i + 24]) { e += Math.abs(lum[i] - lum[i + 24]); n++; }
      }
      return n > 0 && e / n > 12;
    } catch (e) { return null; }
  };
  // A fixed or sticky element (a floating button, a sticky header) passes over content as you scroll;
  // that is by design, so pinned and scrolling elements are never compared.
  const pinned = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") return true; } return false; };
  const collisions = [], unchecked = [];
  for (const t of textEls) {
    const rs = textRects(t);
    const tp = pinned(t);
    for (const { m, r, c } of boxes) {
      if (m.contains(t) || t.contains(m) || m.closest("[data-overlap]") || pinned(m) !== tp) continue;
      const over = rs.filter((x) => hit(x, c));
      if (!over.length) continue;
      const verdicts = over.map((x) => busyUnder(m, r, c, x));
      if (verdicts.includes(true)) { collisions.push(sel(t) + " over " + sel(m)); break; }
      if (verdicts.includes(null) && unchecked.length < 4) unchecked.push(sel(t) + " over " + sel(m));
    }
    if (collisions.length >= 6) break;
  }
  const blocks = textEls.filter((t) => /^(H1|H2|H3|H4|P|BLOCKQUOTE)$/.test(t.tagName));
  outer: for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    const a = blocks[i], b = blocks[j];
    if (a.contains(b) || b.contains(a) || pinned(a) !== pinned(b)) continue;
    const ra = textRects(a), rb = textRects(b);
    if (ra.some((x) => rb.some((y) => hit(x, y)))) { collisions.push(sel(a) + " over " + sel(b)); if (collisions.length >= 8) break outer; }
  }
  const h1 = document.querySelector("h1");
  return {
    viewport: vw, scrollWidth: sw, overflow: sw > vw + 1, offenders, hidden, broken, small, tiny, collisions, unchecked,
    h1: h1 ? (h1.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 90) : null,
    h1Font: fontOf(h1), bodyFont: fontOf(document.querySelector("main p, p") || document.body),
    pageHeight: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0),
    textLength: (document.body ? document.body.innerText : "").replace(/\\s+/g, " ").trim().length,
    title: document.title,
    // Lenis puts the lenis class on <html> while it runs; CSS smooth scrolling is a different thing.
    smooth: (document.documentElement.classList.contains("lenis") || window.lenis) ? "lenis" : (getComputedStyle(document.documentElement).scrollBehavior === "smooth" ? "css" : "native"),
    // Real pictures: a raster image or video at a useful size, not an SVG drawing and not a stand-in.
    pictures: [...document.querySelectorAll("img, video")].filter((m) => {
      const r = m.getBoundingClientRect(), src = (m.currentSrc || m.src || m.poster || "").toLowerCase();
      return r.width * r.height >= 40000 && !m.closest("[data-standin], [aria-hidden='true']") && !/\\.svg(?:[?#]|$)|^data:image\\/svg/.test(src) && vis(m);
    }).length,
    smoothCssToo: document.documentElement.classList.contains("lenis") && getComputedStyle(document.documentElement).scrollBehavior === "smooth",
  };
})()`;

// Seams: an art-directed hero picture should melt into the page. When its plain ground is close to,
// but not the same as, the page colour, a faint box shows round it. This reads the rendered pixels
// (the viewport screenshot, so masks, filters and cross-origin pictures all count) just outside and
// just inside each edge of the big pictures in the first screen. Runs in the page; png is base64.
function seamProbe(png) {
  return new Promise((done) => {
    const im = new Image();
    im.onerror = () => done({ seams: [], debug: ["screenshot did not decode"] });
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight, vw = innerWidth, vh = innerHeight;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0);
      const px = cx.getImageData(0, 0, W, H).data;
      const at = (x, y) => { const k = (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4; return [px[k], px[k + 1], px[k + 2]]; };
      const line = (horiz, c, a, b) => {
        const n = 32, cols = [];
        for (let i = 0; i < n; i++) { const t = a + (b - a) * (i + 0.5) / n; cols.push(horiz ? at(t, c) : at(c, t)); }
        const mean = [0, 1, 2].map((j) => cols.reduce((s, p) => s + p[j], 0) / n);
        const lum = cols.map((p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]);
        const lm = lum.reduce((s, v) => s + v, 0) / n;
        return { mean, sd: Math.sqrt(lum.reduce((s, v) => s + (v - lm) ** 2, 0) / n) };
      };
      const hex = (m) => "#" + m.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
      const sel = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(" ")[0] : ""));
      const framed = (el) => { for (let p = el, i = 0; p && i < 4; p = p.parentElement, i++) { const s = getComputedStyle(p); if ((s.boxShadow && s.boxShadow !== "none") || parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderLeftWidth) > 0) return true; } return false; };
      const pinned = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") return true; } return false; };
      const seams = [], debug = [];
      const els = [...document.querySelectorAll("img, video, canvas")].filter((m) => !m.closest("[data-frame], [aria-hidden='true']") && !pinned(m) && !framed(m));
      for (const m of els) {
        const b = m.getBoundingClientRect(); let L = b.left, T = b.top, R = b.right, B = b.bottom;
        for (let p = m.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const ps = getComputedStyle(p);
          if (ps.overflowX !== "visible" || ps.overflowY !== "visible" || (ps.clipPath && ps.clipPath !== "none")) {
            const q = p.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom);
          }
        }
        L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, vw); B = Math.min(B, vh);
        const w = R - L, h = B - T;
        if (w <= 0 || h <= 0 || w * h < 0.12 * vw * vh) continue;
        // Each side is cut into 6 short segments, so a subject crossing part of the edge (a planet's
        // rings, a product) does not hide the plain ground beside it. Depths reach past a feathered mask.
        const fr = [0.03, 0.06, 0.1, 0.15];
        const sides = [
          ["top", T > 3, true, T - 4, [T + 2, ...fr.map((f) => T + f * h)], L + 0.08 * w, R - 0.08 * w],
          ["bottom", B < vh - 3, true, B + 4, [B - 3, ...fr.map((f) => B - f * h)], L + 0.08 * w, R - 0.08 * w],
          ["left", L > 3, false, L - 4, [L + 2, ...fr.map((f) => L + f * w)], T + 0.08 * h, B - 0.08 * h],
          ["right", R < vw - 3, false, R + 4, [R - 3, ...fr.map((f) => R - f * w)], T + 0.08 * h, B - 0.08 * h],
        ];
        // A seam is a band of near-page colour (4-24 apart on some channel) running along the edge at
        // one depth, the same colour in at least two segments. A flat subject deeper in (a wall, a
        // product) is a different colour and is not a seam. Points painted by another element (a rule
        // line, a caption over the picture) are skipped.
        const own = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === m || m.contains(e)); };
        const bad = [];
        for (const [name, ok, horiz, out, ins, a0, a1] of sides) {
          if (!ok) continue;
          const segs = [];
          for (let k = 0; k < 6; k++) {
            const s0 = a0 + (a1 - a0) * k / 6, s1 = a0 + (a1 - a0) * (k + 1) / 6, mid = (s0 + s1) / 2;
            const o = line(horiz, out, s0, s1);
            const outOk = o.sd <= 3 && !own(horiz ? mid : out, horiz ? out : mid); // page plain here, and really outside
            segs.push({ s0, s1, mid, o, outOk });
          }
          let found = null;
          for (const c of ins) {
            const hits = [];
            for (const g of segs) {
              if (!g.outOk || !own(horiz ? g.mid : c, horiz ? c : g.mid)) continue;
              const i = line(horiz, c, g.s0, g.s1);
              if (i.sd > 3) continue;
              const d = Math.max(...[0, 1, 2].map((j) => Math.abs(i.mean[j] - g.o.mean[j])));
              debug.push(sel(m) + " " + name + " depth " + Math.round(c) + " out " + hex(g.o.mean) + " in " + hex(i.mean) + " d " + d.toFixed(1));
              if (d >= 4 && d <= 24) hits.push({ d, mean: i.mean, page: g.o.mean });
            }
            const same = hits.filter((x) => hits.some((y) => y !== x && Math.max(...[0, 1, 2].map((j) => Math.abs(x.mean[j] - y.mean[j]))) <= 4));
            if (same.length >= 2) { const top = same.sort((x, y) => y.d - x.d)[0]; found = { side: name, d: top.d, ground: hex(top.mean), page: hex(top.page) }; break; }
          }
          if (found) bad.push(found);
        }
        if (bad.length) seams.push(sel(m) + " ground " + bad[0].ground + " vs page " + bad[0].page + " (" + bad.map((x) => x.side).join(", ") + ")");
        if (seams.length >= 4) break;
      }
      done({ seams, debug });
    };
    im.src = "data:image/png;base64," + png;
  });
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  const url = /^(https?|file):/i.test(a.target) ? a.target : pathToFileURL(resolve(a.target)).href;
  if (url.startsWith("file:") && !existsSync(fileURLToPath(url))) fail(`${a.target}: no such file`);
  const fromConfig = a.project ? widthsFromConfig(a.project) : null; // validates the config even when --widths is given
  const widths = a.widths || fromConfig || DEFAULT_WIDTHS;
  const out = resolve(a.out || join(tmpdir(), `gildmark-shoot-${Date.now()}`));
  mkdirSync(out, { recursive: true });

  const browser = findBrowser();
  const profile = mkdtempSync(join(tmpdir(), "gildmark-chrome-"));
  let proc, cdp;
  // Cleanup is awaited before every exit: kill the browser, wait for it to go, then delete the profile
  // (it holds the shot page's cookies and cache). Retries cover Windows releasing file locks late.
  async function cleanup() {
    try { cdp && cdp.close(); } catch {}
    if (proc && proc.exitCode === null) {
      const gone = new Promise((r) => proc.once("exit", r));
      try { proc.kill(); } catch {}
      await Promise.race([gone, sleep(3000)]);
      if (proc.exitCode === null) { try { proc.kill("SIGKILL"); } catch {} await sleep(300); }
    }
    for (let i = 0; i < 10; i++) {
      try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(200); }
    }
  }
  const bail = async (msg, code = 2) => { await cleanup(); console.error(`shoot: ${msg}`); process.exit(code); };
  const killer = setTimeout(() => bail(`timed out after ${a.timeout * widths.length}s`), a.timeout * 1000 * Math.max(1, widths.length));
  const report = { url, browser, out, widths: [], jsOff: null, problems: [], notes: [] };
  try {
    ({ ws: report.ws } = await launch(browser, profile, (p) => { proc = p; }));
    cdp = new CDP(report.ws);
    await cdp.ready;
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const s = (m, p) => cdp.send(m, p, sessionId);
    const errors = [];
    let loadResolve = null;
    cdp.on((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === "Page.loadEventFired" && loadResolve) { loadResolve(); loadResolve = null; }
      if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || "exception").split("\n")[0]);
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push(msg.params.args.map((x) => x.value ?? x.description ?? "").join(" ").slice(0, 200));
      if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") errors.push(`${msg.params.entry.text} ${msg.params.entry.url || ""}`.slice(0, 200));
    });
    await s("Page.enable"); await s("Runtime.enable"); await s("Log.enable");
    if (a.reduced) await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

    const navigate = async () => {
      const loaded = new Promise((r) => { loadResolve = r; });
      const nav = await s("Page.navigate", { url });
      if (nav.errorText) throw new Error(`cannot open ${url}: ${nav.errorText}`);
      await Promise.race([loaded, sleep(20000)]);
      await s("Runtime.evaluate", { expression: "document.fonts.ready.then(() => true)", awaitPromise: true, returnByValue: true });
      await sleep(400);
    };

    const sorted = [...widths].sort((x, y) => x - y);
    for (const w of sorted) {
      const h = HEIGHTS[w] || Math.round(w * (w < 768 ? 2.16 : 0.625));
      await s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
      await s("Emulation.setTouchEmulationEnabled", { enabled: w < 768 });
      errors.length = 0;
      await navigate();
      const hero = await s("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(out, `w${w}-hero.png`), Buffer.from(hero.data, "base64"));
      // scroll through the page to trigger reveal-on-scroll, then measure
      await s("Runtime.evaluate", { expression: `(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += Math.round(innerHeight * 0.6)) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); } scrollTo(0, H); await new Promise(r => setTimeout(r, 900)); })()`, awaitPromise: true });
      const probe = (await s("Runtime.evaluate", { expression: PROBE, returnByValue: true })).result.value;
      if (probe.hidden.length) {
        // reveal-on-scroll that toggles off when out of view is fine: scroll each one into view and look again
        probe.hidden = (await s("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async () => {
          const still = [];
          for (const el of window.__gildmarkHidden || []) {
            el.scrollIntoView({ block: "center" });
            await new Promise((r) => setTimeout(r, 900));
            if (parseFloat(getComputedStyle(el).opacity) < 0.05) still.push(el.tagName.toLowerCase() + (el.id ? "#" + el.id : (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\\s+/).slice(0, 2).join(".") : "")));
          }
          scrollTo(0, 0);
          return still;
        })()` })).result.value;
      }
      await s("Runtime.evaluate", { expression: "scrollTo(0, 0)" });
      await sleep(350);
      const top = await s("Page.captureScreenshot", { format: "png" });
      const seam = (await s("Runtime.evaluate", { expression: `(${seamProbe})(${JSON.stringify(top.data)})`, awaitPromise: true, returnByValue: true })).result.value || { seams: [], debug: [] };
      probe.seams = seam.seams;
      if (process.env.GILDMARK_SEAM_DEBUG) for (const d of seam.debug) console.error(`seam w${w} ${d}`);
      let full = null;
      if (a.full) {
        const height = Math.min(probe.pageHeight || h, 16000);
        await s("Runtime.evaluate", { expression: "scrollTo(0, 0)" });
        await sleep(300);
        const shot = await s("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height, scale: 1 }, captureBeyondViewport: true });
        full = join(out, `w${w}-full.png`);
        writeFileSync(full, Buffer.from(shot.data, "base64"));
      }
      const entry = { width: w, height: h, hero: join(out, `w${w}-hero.png`), full, ...probe, errors: [...new Set(errors)] };
      report.widths.push(entry);
      if (probe.overflow) report.problems.push(`w${w}: horizontal overflow (${probe.scrollWidth}px > ${probe.viewport}px) from ${probe.offenders.map((o) => o.el).join(", ") || "unknown"}`);
      if (probe.hidden.length) report.problems.push(`w${w}: ${probe.hidden.length} element(s) still invisible after scrolling: ${probe.hidden.join(", ")}`);
      if (probe.unchecked.length) report.notes.push(`w${w}: text sits on a cross-origin picture whose pixels can't be read; look at the shot: ${probe.unchecked.join("; ")}`);
      if (probe.collisions.length) report.problems.push(`w${w}: text collides with another element: ${probe.collisions.slice(0, 4).join("; ")} (mark intentional overlaps with data-overlap)`);
      if (a.reduced && probe.smooth === "lenis") report.problems.push(`w${w}: Lenis runs under reduced motion; don't construct it when prefers-reduced-motion is reduce`);
      else if (a.smooth === "lenis" && !a.reduced && probe.smooth !== "lenis") report.problems.push(`w${w}: the Picks say smooth scrolling is Lenis, but the page scrolls ${probe.smooth === "css" ? "with CSS scroll-behavior: smooth" : "natively"} (add Lenis per references/effects.md)`);
      else if (a.smooth === "native" && probe.smooth === "lenis") report.problems.push(`w${w}: the Picks say native scrolling, but the page runs Lenis`);
      if (probe.smoothCssToo) report.problems.push(`w${w}: Lenis and CSS scroll-behavior: smooth are both on; they fight (use Lenis's own CSS, drop scroll-behavior: smooth)`);
      if ((a.mode === "persuade" || a.mode === "experience") && w === Math.max(...widths) && probe.pictures === 0) report.problems.push(`w${w}: a ${a.mode} page with no real picture (only drawings, stand-ins or nothing): use the user's photo, an open-licence photo or artwork of the subject, credited (references/imagery.md)`);
      if ((a.mode === "persuade" || a.mode === "experience") && w >= 1024 && probe.smooth === "lenis" && probe.pageHeight < 5 * h && !report.notes.some((n) => n.includes("Lenis on a page"))) report.notes.push(`w${w}: Lenis on a page under five screens tall (${probe.pageHeight}px); native scrolling is enough here`);
      if (probe.seams.length) report.problems.push(`w${w}: a picture's plain ground almost matches the page but not quite, so a box edge shows: ${probe.seams.join("; ")} (sample the picture's ground and set --bg to it, or recolour the picture; mark a deliberate frame with data-frame)`);
      if (probe.broken.length) report.problems.push(`w${w}: broken images: ${probe.broken.join(", ")}`);
      if (probe.tiny.length) report.problems.push(`w${w}: tap targets under 24px: ${probe.tiny.slice(0, 5).join("; ")}${probe.tiny.length > 5 ? " ..." : ""}`);
      if (entry.errors.length) report.problems.push(`w${w}: console errors: ${entry.errors.slice(0, 3).join(" | ")}`);
      for (const [k, f] of [["h1", probe.h1Font], ["body", probe.bodyFont]]) {
        if (f && f.loaded === false) report.problems.push(`w${w}: ${k} font "${f.family}" did not load (falling back)`);
      }
    }
    if (a.jsCheck) {
      const w = sorted[sorted.length - 1] >= 1280 ? 1280 : sorted[sorted.length - 1];
      const withJs = report.widths.find((x) => x.width === w) || report.widths[report.widths.length - 1];
      await s("Emulation.setDeviceMetricsOverride", { width: w, height: HEIGHTS[w] || 800, deviceScaleFactor: 1, mobile: false });
      await s("Emulation.setScriptExecutionDisabled", { value: true });
      await navigate();
      const shot = await s("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(out, `w${w}-nojs.png`), Buffer.from(shot.data, "base64"));
      const r = (await s("Runtime.evaluate", { expression: `(() => { const t = (document.body ? document.body.innerText : "").replace(/\\s+/g, " ").trim().length; let hidden = 0; for (const el of document.querySelectorAll("h1, h2, h3, p, img, a, button")) { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); if (r.width && r.height && (parseFloat(s.opacity) < 0.05 || s.visibility === "hidden")) hidden++; } return { textLength: t, hiddenElements: hidden }; })()`, returnByValue: true })).result.value;
      await s("Emulation.setScriptExecutionDisabled", { value: false });
      report.jsOff = { width: w, ...r, withJsTextLength: withJs.textLength, screenshot: join(out, `w${w}-nojs.png`) };
      if (withJs.textLength > 0 && r.textLength < withJs.textLength * 0.6) report.problems.push(`no-js: only ${r.textLength} of ${withJs.textLength} characters of text render with JavaScript off`);
      if (r.hiddenElements > 2) report.problems.push(`no-js: ${r.hiddenElements} elements stay invisible with JavaScript off (reveal classes in the HTML?)`);
    }
  } catch (e) {
    clearTimeout(killer);
    await bail(e.message || String(e));
  }
  clearTimeout(killer);
  await cleanup();
  delete report.ws;
  report.verdict = report.problems.length ? "PROBLEMS" : "CLEAN";
  writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
  if (a.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`shoot ${report.verdict}: ${report.widths.length} widths -> ${out}`);
    for (const w of report.widths) {
      const font = w.h1Font ? `h1 ${w.h1Font.family}${w.h1Font.loaded === false ? " (NOT loaded)" : ""}` : "no h1";
      console.log(`  w${String(w.width).padEnd(5)} ${w.overflow ? "OVERFLOW" : "ok      "} height ${w.pageHeight}px  ${font}  tap<44: ${w.small.length + w.tiny.length} (<24: ${w.tiny.length})  scroll: ${w.smooth}  pictures: ${w.pictures}  errors: ${w.errors.length}`);
    }
    if (report.jsOff) console.log(`  no-js  text ${report.jsOff.textLength}/${report.jsOff.withJsTextLength} chars, hidden ${report.jsOff.hiddenElements}`);
    for (const p of report.problems) console.log(`  PROBLEM ${p}`);
    for (const n of report.notes) console.log(`  note ${n}`);
  }
  process.exit(report.problems.length ? 1 : 0);
}

main();
