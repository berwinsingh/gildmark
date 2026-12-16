// Marlow Lane Dog Walks: menu, smooth scroll (Lenis 1.3.30) and the one moment, the tear-off tab.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // Smooth scrolling only when motion is allowed and the library loaded.
  if (!reduce.matches && window.Lenis) {
    window.lenis = new window.Lenis({ autoRaf: true, anchors: true });
  }

  // In-page links: whichever way the page scrolls, keyboard focus follows to the target.
  const focusTarget = (el) => {
    if (!el) return;
    const heading = el.matches("h1, h2") ? el : el.querySelector("h1, h2") || el;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains("tab")) return;
    const id = a.getAttribute("href").slice(1);
    const el = id === "top" ? document.getElementById("top") : document.getElementById(id);
    if (el) setTimeout(() => focusTarget(el), 0);
  });

  // Small-screen menu: a disclosure button.
  const button = document.querySelector(".menu-button");
  const nav = document.getElementById("site-nav");
  if (button && nav) {
    const close = () => { nav.classList.remove("is-open"); button.setAttribute("aria-expanded", "false"); };
    button.addEventListener("click", () => {
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      if (open) nav.querySelector("a")?.focus();
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { close(); button.focus(); }
    });
  }

  // The moment: tear a tab off the flyer, then go to the booking panel.
  const target = document.getElementById("book");
  const hint = document.querySelector(".hero__hint");
  const tabs = [...document.querySelectorAll(".tab")];
  const go = () => {
    if (window.lenis) window.lenis.scrollTo(target, { offset: -16 });
    else target.scrollIntoView({ behavior: "auto" });
    history.replaceState(null, "", "#book");
    focusTarget(target);
  };
  // Keep exactly one intact, visible tab reachable by keyboard and screen readers.
  const handOn = () => {
    const visible = tabs.filter((t) => !t.classList.contains("is-torn") && !t.classList.contains("is-tearing") && t.offsetParent);
    tabs.forEach((t) => { t.setAttribute("tabindex", "-1"); t.setAttribute("aria-hidden", "true"); });
    if (visible[0]) { visible[0].removeAttribute("tabindex"); visible[0].removeAttribute("aria-hidden"); }
    else if (hint) hint.textContent = "Every tab's gone. Sam's details are in the booking panel.";
  };
  tabs.forEach((tab) => {
    tab.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation(); // Lenis anchors would otherwise scroll before the tear is seen
      if (tab.classList.contains("is-torn") || tab.classList.contains("is-tearing")) return;
      if (reduce.matches) { tab.classList.add("is-torn"); handOn(); go(); return; }
      tab.classList.add("is-tearing");
      handOn();
      tab.addEventListener("animationend", () => tab.classList.replace("is-tearing", "is-torn"), { once: true });
      setTimeout(go, 450);
    });
  });
})();
