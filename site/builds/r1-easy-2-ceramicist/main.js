// Ines Okafor: menu, next open days, kiln-list form, the one moment, Lenis.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Smooth scrolling (Lenis 1.3.30, pinned, loaded async). Native scrolling when motion is reduced or
  // the script fails. In-page links move keyboard focus to their target after scrolling.
  window.startLenis = () => {
    if (reduce || !window.Lenis || window.lenis) return;
    window.lenis = new Lenis({ autoRaf: true });
  };
  window.startLenis();
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    const target = document.getElementById(a.getAttribute("href").slice(1));
    if (!target) return;
    e.preventDefault();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    history.pushState(null, "", a.getAttribute("href"));
    target.focus({ preventScroll: true });
    if (window.lenis) window.lenis.scrollTo(target);
    else target.scrollIntoView({ behavior: "auto" });
  });

  // Menu (small screens)
  const btn = document.querySelector(".menu-button");
  const nav = document.getElementById("site-nav");
  if (btn && nav) {
    const setOpen = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      btn.textContent = open ? "Close" : "Menu";
    };
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      setOpen(open);
      if (open) nav.querySelector("a")?.focus();
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { setOpen(false); btn.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (btn.getAttribute("aria-expanded") === "true" && !e.target.closest(".site-header")) setOpen(false);
    });
  }

  // Next three open days: the first Saturday of each month, 11am to 4pm, Margate (Europe/London) time.
  const list = document.querySelector("[data-dates]");
  if (list) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const today = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
    const hour = +parts.hour;
    const firstSaturday = (y, m) => { const d = new Date(Date.UTC(y, m, 1)); d.setUTCDate(1 + ((6 - d.getUTCDay() + 7) % 7)); return d; };
    const out = [];
    let y = +parts.year, m = +parts.month - 1;
    while (out.length < 3) {
      const d = firstSaturday(y, m);
      if (d.getTime() > today || (d.getTime() === today && hour < 16)) out.push(d);
      m += 1; if (m > 11) { m = 0; y += 1; }
    }
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
    list.replaceChildren(...out.map((d) => {
      const li = document.createElement("li");
      const t = document.createElement("time");
      t.dateTime = d.toISOString().slice(0, 10);
      t.textContent = fmt.format(d).replace(",", "");
      li.append(t);
      return li;
    }));
  }

  // Kiln list form: validation near the field, then a success state.
  const form = document.querySelector("[data-kiln-form]");
  if (form) {
    const input = form.querySelector("input[type=email]");
    const error = form.querySelector(".error");
    const success = form.querySelector(".success");
    const show = (msg) => {
      if (msg) success.textContent = "";
      error.textContent = msg; error.hidden = !msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      input.setAttribute("aria-describedby", msg ? "email-error email-hint" : "email-hint");
    };
    input.addEventListener("input", () => { if (!error.hidden) show(""); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) { show("Enter an email address to join the list."); input.focus(); return; }
      if (!v.includes("@")) { show("That email is missing an @."); input.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { show("That email looks incomplete. Check the part after the @."); input.focus(); return; }
      show("");
      // NEEDS: send to the mailing-list provider here, then show a real confirmation.
      // Until it is connected, say so plainly: nothing is saved or sent.
      success.textContent = "";
      setTimeout(() => { success.textContent = "Sign-up isn't open yet, so your email was not saved."; }, 60);
    });
  }

  // The one moment: the hero bowl rises from its foot once it is in view.
  const els = document.querySelectorAll("[data-moment]");
  window.__momentReady = true;
  if (reduce || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("is-revealed")); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      requestAnimationFrame(() => e.target.classList.add("is-revealed"));
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -5% 0px" });
  els.forEach((el) => io.observe(el));
})();
