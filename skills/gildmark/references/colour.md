# Colour

## Seven tokens, nothing else
```css
:root {
  --bg: ...;        /* page */
  --surface: ...;   /* alternate sections, inputs, raised panels */
  --ink: ...;       /* text */
  --muted: ...;     /* secondary text (passes 4.5:1 on bg and surface) */
  --line: ...;      /* hairlines and borders */
  --accent: ...;    /* the one accent */
  --accent-ink: ...;/* text on the accent */
}
```
Components use only these (or `color-mix(in oklab, var(--ink) 8%, var(--bg))` for tints). No raw hex
outside `:root`. When the page has forms or states, add semantic tokens in `:root` too:
`--success`, `--warning`, `--danger` (each ≥ 4.5:1 on bg when used as text) plus `--focus` if it differs
from `--accent`.

## Dark theme (`theme: dark` or `both`)
A second set of the same tokens under `@media (prefers-color-scheme: dark)` (or `[data-theme="dark"]`),
designed, not inverted: bg is a deep tinted neutral (not #000), surfaces step lighter rather than
darker, ink is off-white (not #fff), the accent is often lighter and less saturated, shadows become
borders. Declare `color-scheme: light dark` (or `dark`) on `:root` so form controls and scrollbars
match. Re-check contrast for the dark set.

## Rules
- One accent, spent on the primary action and one or two details (a rule, an active state, a key
  number). If everything is accented, nothing is.
- Photos and content supply the rest of the colour. A page with good photos needs a quieter palette.
- Neutrals are tinted toward the accent's opposite or toward the subject's material (warm paper for a
  bakery, cool slate for infrastructure), never pure #000 on pure #fff for long reading.
- Secondary text on a coloured surface is a shade of that surface's hue, never flat grey.
- Contrast: ink on bg ≥ 7:1, muted ≥ 4.5:1, accent-ink on accent ≥ 4.5:1, accent on bg ≥ 4.5:1 when the
  accent is used for text or links (≥ 3:1 is enough for non-text marks). Check with `config.py contrast`.
- Long reading on pure #FFFFFF is fine only with a softened ink (not #000); a tinted bg is usually warmer.
- Meaning never by colour alone (add a word or an icon).
- Light or dark is chosen from where and when the page is used (a café menu at noon: light; a monitoring
  tool at 3am: dark), not from the category.

## Banned defaults (see tells.md)
Purple/indigo/violet-to-pink or -blue gradients; Tailwind indigo/violet as the accent (#4f46e5, #6366f1,
#7c3aed, #8b5cf6) unless it is the brand; gradient text; neon glows; aurora blobs; near-black with acid
green; cream + serif + terracotta as a reflex.

## Gradients that are allowed
A gradient is fine when it depicts something real: a sky at the subject's location, light falling on a
surface, a heat scale in a chart. Two stops, close in hue, low contrast, and never behind text that
must be read.
