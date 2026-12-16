// Gildmark register: fit live pages into their plates, mark repeats, copy the install lines.
(() => {
  "use strict";

  // 1. Live pages. Wide plates show the build at 1280 x 800, scaled to fit; narrow ones show its phone layout.
  //    Each plate shows the page's first-screen picture until its live page has loaded.
  const fit = (plate) => {
    const w = plate.clientWidth;
    if (w >= 560) {
      plate.style.setProperty("--k", (w / 1280).toFixed(4));
      plate.classList.add("is-scaled");
    } else {
      plate.classList.remove("is-scaled");
    }
  };
  const plates = [...document.querySelectorAll("[data-plate]")];
  plates.forEach((p) => {
    const f = p.querySelector("iframe");
    const done = () => p.classList.add("is-loaded");
    f.addEventListener("load", done);
    try { if (f.contentDocument && f.contentDocument.readyState === "complete" && f.contentDocument.URL !== "about:blank") done(); } catch (e) { done(); }
  });
  // Live pages do not catch the wheel or a swipe until asked: "Use the page" hands them the pointer,
  // and leaving the plate, tapping outside it or pressing Escape hands it back.
  const release = (p) => {
    if (!p.classList.contains("is-using")) return;
    p.classList.remove("is-using");
    p.querySelector("iframe").setAttribute("tabindex", "-1");
  };
  plates.forEach((p) => {
    const f = p.querySelector("iframe");
    const use = p.querySelector("[data-use]");
    if (!use) return;
    use.hidden = false;
    use.addEventListener("click", () => {
      plates.forEach((o) => o !== p && release(o));
      p.classList.add("is-using");
      f.setAttribute("tabindex", "0");
      f.focus();
    });
    p.addEventListener("mouseleave", () => release(p));
    const onKey = (e) => { if (e.key === "Escape" && p.classList.contains("is-using")) { release(p); use.focus(); } };
    const hook = () => { try { f.contentWindow.addEventListener("keydown", onKey); } catch (e) { /* another origin */ } };
    f.addEventListener("load", hook);
    hook();
    document.addEventListener("keydown", onKey);
  });
  document.addEventListener("pointerdown", (e) => plates.forEach((p) => { if (!p.contains(e.target)) release(p); }));

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver((items) => items.forEach((it) => fit(it.target)));
    plates.forEach((p) => ro.observe(p));
  } else {
    const all = () => plates.forEach(fit);
    window.addEventListener("resize", all);
    all();
  }
  document.querySelectorAll("#register .entry details").forEach((d) => {
    d.addEventListener("toggle", () => {
      const plate = d.querySelector("[data-plate]");
      if (d.open && plate) fit(plate);
      if (!d.open && plate) release(plate);
    });
  });

  // 2. The moment: mark the entries that share a face, a ground (within delta E 5) or a hero shape.
  const register = document.getElementById("register");
  const note = document.querySelector("[data-repeat-note]");
  note.dataset.idle = note.textContent;
  const entries = [...document.querySelectorAll("#register .entry")];
  const mark = (key) => {
    register.classList.remove("marking-face", "marking-ground", "marking-hero");
    entries.forEach((e) => { e.classList.remove("is-repeat"); e.style.removeProperty("--i"); });
    if (!key) { note.textContent = note.dataset.idle; return; }
    const count = new Map();
    entries.forEach((e) => { const v = e.dataset[key]; if (v) count.set(v, (count.get(v) || 0) + 1); });
    let i = 0;
    entries.forEach((e) => {
      const v = e.dataset[key];
      if (v && count.get(v) > 1) { e.style.setProperty("--i", String(i++)); e.classList.add("is-repeat"); }
    });
    register.classList.add("marking-" + key);
  };
  document.querySelectorAll("[data-repeats] input").forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      mark(input.value);
      const tmp = document.createElement("div");
      tmp.innerHTML = input.dataset.note || "";
      note.textContent = tmp.textContent;
    });
  });

  // 3. Copy the install lines, and say so where the reader is looking.
  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return; } catch (e) { /* fall back to the selection copy below */ }
    }
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) throw new Error("copy refused");
  };
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const status = btn.closest(".imprint") ? document.querySelector("[data-copy-status-top]") : document.querySelector("[data-copy-status]");
    let timer;
    btn.addEventListener("click", async () => {
      const codes = btn.dataset.copy.split(" ").map((id) => document.getElementById(id));
      const code = codes[0];
      const text = codes.map((c) => c.textContent.trim()).join("\n");
      const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
      clearTimeout(timer);
      try {
        await copyText(text);
        btn.textContent = btn.dataset.done || "Copied";
        btn.classList.add("is-done");
        if (status) status.classList.remove("is-error");
        if (status) status.textContent = "Copied: " + text.replace("\n", " and ");
      } catch (err) {
        const range = document.createRange(); range.setStartBefore(code); range.setEndAfter(codes[codes.length - 1]);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        if (!status) return;
        status.classList.add("is-error");
        status.textContent = "Your browser would not copy it. The text is selected: press Ctrl+C, or Cmd+C on a Mac.";
      }
      timer = setTimeout(() => { btn.textContent = label; btn.classList.remove("is-done"); }, 2400);
    });
  });
})();
