(() => {
  window.fernhillReady = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Smooth scrolling (Lenis 1.3.30, pinned). Native scrolling if motion is reduced or the script failed.
  if (!reduce && window.Lenis) {
    window.lenis = new Lenis({ autoRaf: true, anchors: { offset: -80 } });
  }

  // The one moment: the plate is pulled like a print, once, on load.
  const plate = document.querySelector(".plate[data-moment]");
  if (plate) {
    const img = plate.querySelector("img");
    const reveal = () => requestAnimationFrame(() => plate.classList.add("is-revealed"));
    if (reduce) plate.classList.add("is-revealed");
    else if (img.complete) reveal();
    else { img.addEventListener("load", reveal, { once: true }); img.addEventListener("error", reveal, { once: true }); setTimeout(reveal, 1500); }
  }

  // Menu disclosure on small screens.
  const menuButton = document.querySelector(".menu-button");
  const nav = document.getElementById("site-nav");
  if (menuButton && nav) {
    const setOpen = (open) => { menuButton.setAttribute("aria-expanded", String(open)); nav.classList.toggle("is-open", open); };
    menuButton.addEventListener("click", () => setOpen(menuButton.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); menuButton.focus(); } });
  }

  // Start form: plan buttons preselect the plan, email check, honest stand-in success state
  // (NEEDS: the real checkout URL; until then the form stops here).
  const form = document.querySelector(".start-form");
  if (!form) return;
  form.noValidate = true; // JS gives the inline errors; without JS the browser's own validation runs.

  document.querySelectorAll("[data-plan]").forEach((link) => {
    link.addEventListener("click", () => {
      const radio = form.querySelector(`input[name="plan"][value="${link.dataset.plan}"]`);
      if (radio) radio.checked = true;
    });
  });

  const email = form.email;
  const error = document.getElementById("email-error");
  const success = form.querySelector(".success");
  const button = form.querySelector('button[type="submit"]');
  const showError = (msg) => { error.textContent = msg; error.hidden = !msg; email.setAttribute("aria-invalid", msg ? "true" : "false"); };
  email.addEventListener("input", () => { if (!error.hidden) showError(""); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = email.value.trim();
    if (!v) { showError("Add your email so we can send your receipt."); email.focus(); return; }
    if (!v.includes("@")) { showError("That email is missing an @."); email.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { showError("Check the part after the @, it needs a dot."); email.focus(); return; }
    showError("");
    button.disabled = true;
    button.textContent = "Opening checkout";
    const plan = form.plan.value[0].toUpperCase() + form.plan.value.slice(1);
    setTimeout(() => {
      success.textContent = `Your choices: ${plan}, ${form.grind.value}. Checkout opens here once it is connected.`;
      success.hidden = false;
      success.focus();
      button.disabled = false;
      button.textContent = "Continue to checkout";
    }, 400);
  });
})();
