# Motion

Motion is a budget. Expensive-looking sites spend it in one place and keep everything else still.

## The budget
- `motion.moments` authored moments per page (default 1): the signature. Pick the one place that
  should feel special (the hero product assembling, the menu flipping, a timeline drawing itself).
- Plus micro-feedback that is felt, not watched: press, hover, focus, open/close.
- Before coding, write one line: "Moves: X, because Y. Still: everything else."
- Frequency gate: something used 100+ times a day gets no animation; tens of times, near-invisible;
  occasional, standard; once (first visit), the delight budget.
- The hero picture revealing itself once on load (a clip, a rise, dim-to-lit) is not a signature:
  it is a fade-up on one element, and four of six test builds chose it. A signature is an interaction
  or a state change the subject owns: the tab you tear off, the lamps you switch on, the programme
  that rearranges when you filter it.

## Tokens
```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* default for UI: enter, exit, hover */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* things moving across the screen */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* sheets and drawers */
  --dur-press: 120ms;   /* :active */
  --dur-micro: 160ms;   /* hover, focus, toggles */
  --dur-ui: 240ms;      /* menus, popovers, accordions */
  --dur-panel: 320ms;   /* modals, drawers */
  --dur-moment: 600ms;  /* the one signature moment (up to ~900ms) */
}
```
- Never `ease-in` on UI (it feels slow to respond). Exit faster than enter (enter 240ms, exit 180ms).
- UI motion ≤ 300ms; modals, drawers and sheets up to ~400ms (`--dur-panel`); only the signature
  moment goes longer.

## Rules
- Animate only `transform`, `opacity`, `clip-path` (and `filter: blur()` under 8px to mask a crossfade).
  Never width, height, top, left, margin or padding (layout jank); accordions may use
  `grid-template-rows: 0fr → 1fr`.
- Never `transition: all`; name the properties.
- Enter from `scale(0.96)` + `opacity: 0`, never `scale(0)`. Popovers grow from their trigger
  (`transform-origin` at the trigger); modals stay centred.
- Press: `:active { transform: scale(0.97) }` on buttons, 120ms.
- Hover effects only under `@media (hover: hover) and (pointer: fine)`. Card hover: lift 2px or a
  border colour change; image hover zoom ≤ 1.03 inside an `overflow: clip` frame. No tilt by default;
  a 3D tilt (Atropos) only when it is the page's one moment (`references/effects.md`).
- Stagger lists 30-60ms per item, max ~6 items staggered; never block input while staggering.
- No fade-up on every section. No scroll-jacking, no parallax on text, no carousels or auto-rotating
  tabs, no count-up stats (animate from old to new value only), no infinite pulses on decoration.
- Content is visible with JavaScript off: hide-for-reveal classes are added by JS, never in the HTML.
  Reveals use IntersectionObserver once (unobserve after) or CSS `animation-timeline: view()` inside
  `@supports`.

## Reduced motion (ships with the animation)
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
Better still, design the reduced version: keep opacity and colour changes, remove movement. In JS:
`matchMedia('(prefers-reduced-motion: reduce)').matches` skips the moment and shows the end state.
Loops (marquees, video) get a visible pause control.

## Tool ladder (cheapest first)
1. CSS transitions (interruptible; best for hover/press/toggles).
2. `@starting-style` for entry of elements added to the page; `transition-behavior: allow-discrete`
   for `display`/`<dialog>`.
3. CSS `@keyframes`; scroll-driven `animation-timeline: view()/scroll()` inside `@supports`.
4. Web Animations API (`el.animate()`) for sequenced or JS-triggered moments.
5. GSAP (config `motion.library: gsap`): `gsap.matchMedia()` for reduced motion, `autoAlpha` for fades,
   `x/y` not `left/top`, one ScrollTrigger per moment, `ScrollTrigger.refresh()` after layout changes.
   Motion library (React): springs `{ type: "spring", duration: 0.5, bounce: 0.15 }`.
6. A ready-made effect from `references/effects.md` (Atropos, ShaderGradient, React Bits, Liquid Glass,
   Liquid Logo) as the one moment: README read this run, version pinned, still state for reduced
   motion, no scripts and small phones. Smooth scrolling (Lenis) per `motion.smooth_scroll`.
7. three.js only with `motion.allow_3d`: `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`,
   `renderer.setAnimationLoop`, dispose geometries/materials/textures, pause when off-screen, a static
   poster image as fallback and for reduced motion.

## Dial (config `dials.motion`)
1-3: feedback only, the moment is a simple reveal. 4-6: one composed moment (sequence of 2-4 parts).
7-10: one cinematic scroll-driven moment; still one, still reduced-motion safe.
