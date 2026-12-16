// Marlow Lane Dog Walks: menu, the walking strip (the one moment), today on the week, the request form.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // Menu (small screens)
  const nav = document.querySelector(".nav");
  const toggle = nav.querySelector(".menu-toggle");
  toggle.hidden = false;
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  };
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); } });
  nav.querySelectorAll("ul a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setMenu(false); });

  // The moment: take Dread for a walk. Every cell of the 1887 contact strip steps through the
  // six lateral frames of plate 704 together, one frame apart, so the whole strip walks like a zoetrope.
  // (The plate's second row, frames 7-12, was shot from a closer camera, so it is left out of the loop.)
  const FRAMES = [1, 2, 3, 4, 5, 6];
  const src = (n) => `assets/walk/f${String(n).padStart(2, "0")}.webp`;
  const imgs = [...document.querySelectorAll(".strip img")];
  const walkBtn = document.querySelector(".walk-toggle");
  const walkLabel = walkBtn.querySelector(".walk-label");
  let step = 0, timer = null, inView = true;
  const OFFSETS = [0, 1, 2, 3, 4, 5, 0];

  const paint = () => imgs.forEach((img, i) => { img.src = src(FRAMES[(step + OFFSETS[i]) % FRAMES.length]); });
  let preloaded = false;
  const preload = () => { if (preloaded) return; preloaded = true; FRAMES.forEach((n) => { const i = new Image(); i.src = src(n); }); };
  const stop = () => { clearInterval(timer); timer = null; walkBtn.setAttribute("aria-pressed", "false"); };
  const start = () => {
    walkBtn.setAttribute("aria-pressed", "true");
    timer = setInterval(() => { if (inView && !document.hidden) { step = (step + 1) % FRAMES.length; paint(); } }, 120);
  };

  walkBtn.hidden = false;
  if (reduce.matches) walkLabel.textContent = "Step Dread on";
  walkBtn.addEventListener("click", () => {
    preload();
    if (reduce.matches) { step = (step + 1) % FRAMES.length; paint(); return; } // still version: one step per press
    timer ? stop() : start();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) preload(); }).observe(document.querySelector(".strip"));
  }
  reduce.addEventListener?.("change", () => { if (reduce.matches) stop(); });

  // Today on the week strip
  const today = new Date().getDay();
  const cell = document.querySelector(`.day[data-day="${today}"]`);
  const note = document.querySelector(".today-note");
  if (cell) {
    cell.classList.add("is-today");
    cell.setAttribute("aria-current", "date");
    note.textContent = today >= 1 && today <= 5
      ? "Today’s a walking day."
      : "It’s the weekend: walks start again on Monday.";
  }

  // Meet-and-greet request: validate in place, end on a confirmation.
  const form = document.getElementById("meet-form");
  const done = document.querySelector(".done");
  const fields = {
    name: { el: form.elements.name, msg: (v) => v.trim() ? "" : "Add your name, so Sam knows who to ask for." },
    phone: { el: form.elements.phone, msg: (v) => {
      const digits = v.replace(/\D/g, "");
      if (!digits) return "Add a phone or WhatsApp number, so Sam can reply.";
      if (digits.length < 10) return "That number looks short. Add the full number, starting 0 or +44.";
      return "";
    } },
    dog: { el: form.elements.dog, msg: (v) => v.trim() ? "" : "What’s your dog called?" },
  };
  const check = (key) => {
    const f = fields[key], m = f.msg(f.el.value);
    const wrap = f.el.closest(".field");
    wrap.classList.toggle("has-error", !!m);
    f.el.setAttribute("aria-invalid", m ? "true" : "false");
    document.getElementById(`e-${key}`).textContent = m;
    return !m;
  };
  Object.keys(fields).forEach((k) => {
    fields[k].el.addEventListener("blur", () => { if (fields[k].el.value) check(k); });
    fields[k].el.addEventListener("input", () => { if (fields[k].el.closest(".field").classList.contains("has-error")) check(k); });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = Object.keys(fields).filter((k) => !check(k));
    if (bad.length) { fields[bad[0]].el.focus(); return; }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Sending…";
    // NEEDS: form endpoint. Replace this timeout with a fetch() to the real endpoint.
    setTimeout(() => {
      const name = form.elements.name.value.trim().split(/\s+/)[0];
      const dog = form.elements.dog.value.trim();
      const walk = form.elements.walk.value;
      const nw = (t) => { const span = document.createElement("span"); span.className = "nowrap"; span.textContent = t; return span; };
      done.querySelector(".done-title").textContent = `Thanks, ${name}. That’s with Sam.`;
      const p = done.querySelector(".done-text");
      p.replaceChildren(
        "Sam will be in touch on ", nw(form.elements.phone.value.trim()),
        " about a free ", nw("meet-and-greet"), ` with ${dog}`,
        ...(walk && walk !== "Not sure yet" ? [" (", nw(walk.toLowerCase()), ")."] : ["."])
      );
      form.hidden = true;
      done.closest(".tag").classList.add("is-done");
      done.hidden = false;
      done.focus();
      btn.disabled = false;
      btn.textContent = "Send to Sam";
    }, 700);
  });
  done.querySelector("button").addEventListener("click", () => {
    form.reset();
    done.hidden = true;
    done.closest(".tag").classList.remove("is-done");
    form.hidden = false;
    form.elements.name.focus();
  });
})();
