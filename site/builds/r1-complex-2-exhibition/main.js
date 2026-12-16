// Tides of Paper: theme toggle, small-screen menu, smooth scroll, the one hero moment, and the print viewer.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  /* Day and night. Follows prefers-color-scheme until the visitor chooses; the choice is remembered. */
  const toggle = document.querySelector("[data-theme-toggle]");
  const meta = document.querySelector('meta[name="theme-color"]');
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (dark.matches ? "night" : "day");
  const paint = () => {
    const night = current() === "night";
    if (toggle) toggle.setAttribute("aria-pressed", String(night));
    if (meta) meta.content = night ? "#0B1521" : "#F1EDE4";
  };
  paint();
  dark.addEventListener("change", () => { if (!localStorage.getItem("tides-theme")) paint(); });
  toggle?.addEventListener("click", () => {
    const next = current() === "night" ? "day" : "night";
    root.dataset.theme = next;
    try { localStorage.setItem("tides-theme", next); } catch (e) { /* private mode: not remembered */ }
    paint();
  });

  /* Small-screen menu: a disclosure; Escape closes it and returns focus. */
  const menuBtn = document.querySelector("[data-menu-button]");
  const panel = document.getElementById("menu-panel");
  const setMenu = (open) => {
    if (!menuBtn || !panel) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector("span").textContent = open ? "Close" : "Menu";
    if (open) panel.setAttribute("data-open", ""); else panel.removeAttribute("data-open");
  };
  menuBtn?.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  panel?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuBtn?.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });

  /* Smooth scrolling (Lenis 1.3.30), only when motion is allowed. Without it the page scrolls natively. */
  if (!reduce.matches && window.Lenis) {
    window.lenis = new window.Lenis({ autoRaf: true, anchors: { offset: -64 } });
  }

  /* The moment: the print rises in under a wave-edged line, once, on arrival. */
  const art = document.querySelector(".hero__art[data-moment]");
  const img = art?.querySelector("img");
  const show = () => art?.classList.add("is-in");
  const wave = (level, phase) => {
    // level: 0 = fully revealed (edge above the top), 1 = hidden (edge below the bottom)
    const pts = [];
    const n = 24, amp = 3.2, base = -amp * 1.6 + level * (100 + amp * 3.2);
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * 100;
      const y = base + Math.sin((i / n) * Math.PI * 3 + phase) * amp + Math.sin((i / n) * Math.PI * 7 + phase * 1.7) * amp * 0.35;
      pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
    pts.push("100% 100%", "0% 100%");
    return `polygon(${pts.join(", ")})`;
  };
  const run = () => {
    if (!art || !img) return;
    if (reduce.matches || !img.animate) { show(); return; }
    const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ clipPath: wave(1 - t, t * Math.PI * 1.4) }));
    show();
    img.animate(frames, { duration: 900, easing: "cubic-bezier(0.33, 1, 0.68, 1)", fill: "backwards" });
  };
  if (img) {
    if (img.complete && img.naturalWidth) run();
    else { img.addEventListener("load", run, { once: true }); img.addEventListener("error", show, { once: true }); }
    setTimeout(show, 2500); // never leave the print hidden
  }

  /* Viewer: every print opens larger in a dialog; arrows step through the set. */
  const dialog = document.getElementById("viewer");
  const items = [...document.querySelectorAll("[data-work]")];
  if (!dialog || !items.length) return;
  const vImg = dialog.querySelector("[data-v-img]");
  const vLabel = dialog.querySelector("[data-v-label]");
  const vCount = dialog.querySelector("[data-v-count]");
  const vTitle = dialog.querySelector("#viewer-title");
  let index = 0, opener = null;
  const load = (i) => {
    index = (i + items.length) % items.length;
    const btn = items[index];
    const label = document.getElementById(btn.getAttribute("aria-describedby").split(" ")[0]);
    const thumb = btn.querySelector("img");
    const box = vImg.parentElement, err = box.querySelector("[data-v-error]");
    err.hidden = true; vImg.hidden = false;
    box.querySelector("[data-v-file]").href = btn.dataset.file;
    // Show the wall image at once, then the large file when it arrives; say so while it loads.
    vImg.removeAttribute("srcset");
    vImg.src = thumb.currentSrc || thumb.src;
    vImg.width = Number(btn.dataset.w); vImg.height = Number(btn.dataset.h);
    vImg.alt = thumb.alt;
    box.setAttribute("data-loading", "");
    const big = new Image(); big.crossOrigin = "anonymous";
    big.onload = () => { if (items[index] === btn) { vImg.src = big.src; box.removeAttribute("data-loading"); } };
    big.onerror = () => { if (items[index] !== btn) return; box.removeAttribute("data-loading"); if (!vImg.naturalWidth) { vImg.hidden = true; err.hidden = false; } };
    big.src = btn.dataset.large;
    vLabel.innerHTML = label.innerHTML;
    vTitle.textContent = label.querySelector("h4")?.textContent || "Print";
    const h = vLabel.querySelector("h4");
    if (h) { const p = document.createElement("p"); p.className = "viewer__title"; p.textContent = h.textContent; h.replaceWith(p); }
    vCount.textContent = `${index + 1} of ${items.length}`;
  };
  items.forEach((btn, i) => btn.addEventListener("click", () => {
    opener = btn; load(i);
    dialog.showModal();
    window.lenis?.stop();
  }));
  dialog.querySelector("[data-v-prev]").addEventListener("click", () => load(index - 1));
  dialog.querySelector("[data-v-next]").addEventListener("click", () => load(index + 1));
  dialog.querySelector("[data-v-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); load(index - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); load(index + 1); }
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { window.lenis?.start(); opener?.focus(); });
})();
