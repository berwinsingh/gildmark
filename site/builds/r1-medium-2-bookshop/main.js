// The Lantern Bookshop: events page behaviour. Everything here is an enhancement: with scripts off,
// every event is listed, every "Reserve" link jumps to the form, and the forms simply do nothing.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Smooth scrolling (Lenis 1.3.30), only when motion is allowed.
  if (!reduce && window.Lenis) {
    window.lenis = new Lenis({ autoRaf: true, anchors: { offset: -72 } });
  }
  const scrollToEl = (el, done) => {
    if (window.lenis) window.lenis.scrollTo(el, { offset: -72, onComplete: done });
    else { el.scrollIntoView({ block: "start" }); done && done(); }
  };

  // Header: hairline once the page moves; mobile menu as a disclosure.
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = document.querySelector(".menu-button");
  const nav = document.getElementById("site-nav");
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    menuBtn.textContent = open ? "Close" : "Menu";
  };
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });

  // The one moment: the lamps come up once the painting has decoded.
  const art = document.querySelector(".hero__art");
  const lit = art && art.querySelector(".hero__img--lit");
  if (lit) {
    const light = () => requestAnimationFrame(() => art.classList.add("is-lit"));
    if (lit.complete) light();
    else { lit.addEventListener("load", light, { once: true }); lit.addEventListener("error", light, { once: true }); }
  }

  // Filters by type, plus "hide sold out".
  const filters = document.querySelector("[data-filters]");
  const chips = [...document.querySelectorAll(".chip")];
  const hideSold = document.querySelector("[data-hide-soldout]");
  const events = [...document.querySelectorAll(".event")];
  const months = [...document.querySelectorAll("[data-month]")];
  const count = document.querySelector("[data-shown]");
  const empty = document.querySelector("[data-empty]");
  let type = "all";
  filters.hidden = false;

  const apply = () => {
    let shown = 0;
    for (const ev of events) {
      const ok = (type === "all" || ev.dataset.type === type) && !(hideSold.checked && ev.hasAttribute("data-soldout"));
      ev.hidden = !ok;
      if (ok) shown++;
    }
    for (const m of months) m.hidden = !m.querySelector(".event:not([hidden])");
    empty.hidden = shown !== 0;
    count.textContent = shown === events.length ? `Showing all ${shown} events`
      : shown === 0 ? "No events match" : `Showing ${shown} of ${events.length} events`;
  };
  chips.forEach((chip) => chip.addEventListener("click", () => {
    type = chip.dataset.type;
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    apply();
  }));
  hideSold.addEventListener("change", apply);
  document.querySelector("[data-reset]").addEventListener("click", () => {
    type = "all"; hideSold.checked = false;
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.type === "all")));
    apply();
    chips[0].focus();
  });

  // Reserve links pick the event in the form, then move there.
  const form = document.querySelector("[data-reserve-form]");
  const select = form.querySelector("#r-event");
  const submit = form.querySelector("[data-submit]");
  const nameInput = form.querySelector("#r-name");
  const emailInput = form.querySelector("#r-email");
  const success = form.querySelector("[data-success]");

  const syncSubmit = () => {
    const sold = select.selectedOptions[0].hasAttribute("data-soldout");
    submit.textContent = sold ? "Join the waiting list" : "Reserve my place";
  };
  select.addEventListener("change", syncSubmit);
  syncSubmit();

  document.querySelectorAll("[data-reserve]").forEach((link) => link.addEventListener("click", (e) => {
    e.preventDefault();
    select.value = link.dataset.reserve;
    syncSubmit();
    success.hidden = true;
    scrollToEl(document.getElementById("reserve"), () => nameInput.focus({ preventScroll: true }));
    if (!window.lenis) nameInput.focus({ preventScroll: true });
  }));

  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
  const setError = (input, errEl, bad) => {
    input.setAttribute("aria-invalid", String(bad));
    errEl.hidden = !bad;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameBad = nameInput.value.trim() === "";
    const emailBad = !emailOk(emailInput.value);
    setError(nameInput, form.querySelector("#r-name-error"), nameBad);
    setError(emailInput, form.querySelector("#r-email-error"), emailBad);
    if (nameBad) { nameInput.focus(); return; }
    if (emailBad) { emailInput.focus(); return; }
    const opt = select.selectedOptions[0];
    const sold = opt.hasAttribute("data-soldout");
    const places = form.querySelector("#r-places").value;
    const what = opt.textContent.replace(/ \(sold out, waiting list\)$/, "");
    form.querySelector("[data-success-title]").textContent = sold ? "You're on the waiting list." : "You're on the list.";
    form.querySelector("[data-success-body]").textContent =
      `${what}, ${places} ${places === "1" ? "place" : "places"}. Placeholder: nothing was sent. In the live shop this would email you a confirmation.`;
    success.hidden = false;
    success.focus();
  });
  [nameInput, emailInput].forEach((input) => input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") {
      const bad = input === emailInput ? !emailOk(input.value) : input.value.trim() === "";
      setError(input, form.querySelector(`#${input.id}-error`), bad);
    }
  }));

  // Newsletter (placeholder).
  const letter = document.querySelector("[data-letter-form]");
  const lEmail = letter.querySelector("#l-email");
  const lError = letter.querySelector("#l-error");
  const lDone = letter.querySelector("[data-letter-success]");
  letter.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = !emailOk(lEmail.value);
    setError(lEmail, lError, bad);
    if (bad) { lEmail.focus(); return; }
    lDone.hidden = false;
    lDone.focus();
  });
  lEmail.addEventListener("input", () => {
    if (lEmail.getAttribute("aria-invalid") === "true") setError(lEmail, lError, !emailOk(lEmail.value));
  });
})();
