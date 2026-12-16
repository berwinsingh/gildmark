(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Menu disclosure on small screens
  const nav = document.querySelector(".site-nav");
  const menuBtn = nav && nav.querySelector(".menu-button");
  if (menuBtn) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", () => setOpen(menuBtn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest(".nav-list a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); menuBtn.focus(); }
    });
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setOpen(false); });
  }

  // The moment: pick a pot from the index. It changes on the plinth, and the 10 cm rule under it
  // stretches or shrinks to that pot's true scale, so a tea bowl and a 45 cm platter read at their sizes.
  const rows = [...document.querySelectorAll(".index-row")];
  const pieces = new Map([...document.querySelectorAll(".piece")].map((p) => [p.id, p]));
  const plinth = document.querySelector(".plinth");
  const rule = plinth && plinth.querySelector(".rule");
  const status = document.getElementById("piece-status");
  const ease = "cubic-bezier(0.23, 1, 0.32, 1)";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let token = 0;

  // 10 cm in screen pixels = the pot's drawn width / its real width in cm * 10
  const setRule = (piece) => {
    if (!rule || !piece) return;
    const img = piece.querySelector("img");
    const cm = parseFloat(piece.dataset.widthCm);
    const frac = parseFloat(piece.dataset.potFrac) || 1;
    const box = img.getBoundingClientRect();
    if (!box.width || !cm) return;
    const pot = box.width * frac;
    const left = box.left - plinth.getBoundingClientRect().left + (box.width - pot) / 2;
    const onecm = pot / cm;
    rule.style.setProperty("--rule-x", `${Math.round(left)}px`);
    rule.style.setProperty("--cm", `${onecm.toFixed(2)}px`);
    rule.style.setProperty("--len", `${Math.round(onecm * 10)}px`);
    rule.hidden = false;
  };
  const active = () => document.querySelector(".piece.is-active");
  const firstImg = active() && active().querySelector("img");
  if (firstImg) {
    if (firstImg.complete) setRule(active()); else firstImg.addEventListener("load", () => setRule(active()), { once: true });
  }
  let resizeRaf = 0;
  addEventListener("resize", () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(() => setRule(active())); });

  // the index becomes a set of toggle buttons (links to #piece without JS)
  rows.forEach((r) => {
    r.setAttribute("role", "button");
    r.setAttribute("aria-pressed", r.hasAttribute("aria-current") ? "true" : "false");
    r.setAttribute("aria-controls", r.getAttribute("href").slice(1));
    r.removeAttribute("aria-current");
  });

  const show = async (id, row) => {
    const next = pieces.get(id);
    const current = active();
    rows.forEach((r) => r.setAttribute("aria-pressed", String(r === row)));
    if (!next || next === current) return;
    const mine = ++token;
    if (status) status.textContent = `Showing ${next.querySelector(".piece-name").textContent}`;
    // on a phone the plinth can be above the fold: bring it back so the change is seen
    const picBox = (current || next).querySelector(".piece-pic").getBoundingClientRect();
    if (picBox.bottom < 80 || picBox.top > innerHeight - 80) {
      plinth.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    pieces.forEach((p) => p.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
    if (!reduce && current) {
      const out = current.querySelector(".piece-pic").animate(
        [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }],
        { duration: 180, easing: ease, fill: "forwards" }
      );
      // never let a throttled animation hold the swap back
      await Promise.race([out.finished.catch(() => {}), wait(220)]);
      if (mine !== token) return;
    }
    pieces.forEach((p) => p.classList.toggle("is-active", p === next));
    pieces.forEach((p) => p.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
    const img = next.querySelector("img");
    if (img.complete) setRule(next); else img.addEventListener("load", () => { if (active() === next) setRule(next); }, { once: true });
    if (reduce) return;
    next.querySelector(".piece-pic").animate(
      [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      { duration: 600, easing: ease }
    );
    next.querySelector("figcaption").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 120, easing: ease, fill: "backwards" });
  };
  rows.forEach((row, i) => {
    row.addEventListener("click", (e) => {
      e.preventDefault();
      show(row.getAttribute("href").slice(1), row);
    });
    row.addEventListener("keydown", (e) => {
      if (e.key === " ") { e.preventDefault(); show(row.getAttribute("href").slice(1), row); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const to = rows[(i + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length];
      to.focus();
      show(to.getAttribute("href").slice(1), to);
    });
  });

  // Open studio: the first Saturday of every month, 11 to 4 (the rule Ines gave), worked out from today.
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const firstSaturday = (y, m) => { const d = new Date(y, m, 1); d.setDate(1 + ((6 - d.getDay() + 7) % 7)); return d; };
  const now = new Date();
  const upcoming = [];
  let y = now.getFullYear(), m = now.getMonth();
  while (upcoming.length < 4) {
    const d = firstSaturday(y, m);
    const closes = new Date(d); closes.setHours(16, 0, 0, 0);
    if (closes > now) upcoming.push(d);
    m += 1; if (m > 11) { m = 0; y += 1; }
  }
  const label = (d) => `${d.getDate()} ${months[d.getMonth()]}`;
  const next = upcoming[0];
  const isToday = next.toDateString() === now.toDateString();
  const dateEl = document.getElementById("next-date");
  if (dateEl) {
    dateEl.querySelector(".studio-date-day").textContent = isToday ? "Today, Saturday" : "Saturday";
    dateEl.querySelector(".studio-date-num").textContent = `${next.getDate()} ${months[next.getMonth()]}`;
  }
  const thenEl = document.getElementById("then-dates");
  if (thenEl) {
    const [a, b, c] = upcoming.slice(1).map(label);
    thenEl.textContent = `Then ${a}, ${b} and ${c}.`;
  }
  document.querySelectorAll("[data-next-short]").forEach((el) => {
    el.textContent = isToday ? "today" : `Saturday ${label(next)}`;
  });

  // Add to calendar: a real .ics file for the next open day, made in the browser.
  const calBtn = document.getElementById("add-calendar");
  const calStatus = document.getElementById("calendar-status");
  if (calBtn) {
    calBtn.addEventListener("click", () => {
      const pad = (n) => String(n).padStart(2, "0");
      const day = `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`;
      const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
      const ics = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ines Okafor//Open studio//EN", "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:open-studio-${day}@inesokafor`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${day}T110000`,
        `DTEND:${day}T160000`,
        "SUMMARY:Open studio: Ines Okafor\\, wood-fired stoneware",
        "LOCATION:Margate",
        "DESCRIPTION:First Saturday of the month\\, 11 to 4.",
        "END:VEVENT", "END:VCALENDAR", ""
      ].join("\r\n");
      const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      const a = document.createElement("a");
      a.href = url; a.download = `open-studio-${day}.ics`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      calStatus.textContent = `Saved open-studio-${day}.ics. Open it to add ${label(next)}, 11–4, to your calendar.`;
    });
  }

  // Kiln list: validates in place and ends on a confirmation.
  // NEEDS: form endpoint. Replace the timeout below with a POST to the mailing-list provider.
  const form = document.getElementById("kiln-list");
  if (form) {
    form.noValidate = true; // the browser checks the field when JS is off; with JS, the messages below do
    const input = form.querySelector("#email");
    const error = form.querySelector("#email-error");
    const done = form.querySelector("#kiln-done");
    const check = () => {
      const v = input.value.trim();
      if (!v) return "Add your email so the kiln list can reach you.";
      if (!v.includes("@")) return "That email is missing an @.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "That email looks unfinished. Check the part after the @.";
      return "";
    };
    const showError = (msg) => {
      error.textContent = msg; error.hidden = !msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    input.addEventListener("input", () => { if (input.getAttribute("aria-invalid") === "true") showError(check()); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const msg = check();
      showError(msg);
      if (msg) { input.focus(); return; }
      const btn = form.querySelector("button[type=submit]");
      form.classList.add("is-sending"); btn.textContent = "Adding you…"; btn.setAttribute("aria-busy", "true"); btn.disabled = true;
      setTimeout(() => {
        form.classList.remove("is-sending");
        form.querySelectorAll("label, .kiln-row, .help").forEach((el) => { el.hidden = true; });
        done.hidden = false; done.focus();
      }, 700);
    });
  }
})();
