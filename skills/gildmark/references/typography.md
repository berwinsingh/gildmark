# Typography

Type does most of the work of looking designed. Get it right before anything else.

## Families
- One or two families, clearly different in kind (a serif display over a grotesk body, or one family
  used at clearly different sizes and weights). A third (mono) only for code, keys and data tables,
  never as a "technical" costume on labels, prices, dates, step numbers or credits (slopscan
  `mono-costume`).
- Not a face a recent build used (`config.py history list`). Fraunces, Instrument Sans and IBM Plex
  Mono on cream are the new default look; reach past them.
- Never Inter, Roboto, Arial, Helvetica or system-ui as the *only* family on a marketing page: they say
  "default". They are fine for dense app UI when the display face carries the brand.
- Never a system display face (Impact, Arial Black) as the voice. Never script fonts unless the brand owns one.
- Load from Google Fonts with only the weights used, `&display=swap`, and
  `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`. Give a fallback stack with a
  similar x-height (`"Newsreader", Georgia, serif`; `"Geist", "Segoe UI", system-ui, sans-serif`).

## Scale
Use a modular scale with `clamp()` so it is fluid between 390 and 1440 px. A good default (ratio ~1.25
on mobile to ~1.333 on desktop):

```css
--step--1: clamp(0.83rem, 0.80rem + 0.15vw, 0.94rem);
--step-0:  clamp(1.00rem, 0.96rem + 0.20vw, 1.13rem);   /* body: 16-18px */
--step-1:  clamp(1.20rem, 1.12rem + 0.40vw, 1.50rem);
--step-2:  clamp(1.44rem, 1.29rem + 0.75vw, 2.00rem);
--step-3:  clamp(1.73rem, 1.45rem + 1.40vw, 2.66rem);
--step-4:  clamp(2.07rem, 1.60rem + 2.35vw, 3.55rem);
--step-5:  clamp(2.49rem, 1.70rem + 3.95vw, 4.74rem);   /* hero headline */
--step-6:  clamp(2.99rem, 1.70rem + 6.40vw, 6.00rem);   /* poster-scale, max 6rem */
```

- Hero headline at step 5-6; never more than 6rem. Section heads step 3-4. One step per role; do not
  invent in-between sizes.
- Weights: 2-3 total (e.g. 400, 600). Never 900 for headings unless the face is designed for it (Anton,
  Archivo condensed). No 550/650/750 one-offs.

## Setting
- Body: line-height 1.5-1.65; serif body a little more. Measure 60-75 characters (`max-width: 65ch`).
- Headings: line-height 1.0-1.15; tracking -0.01 to -0.03em on large sizes (never below -0.04em);
  `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs.
- More space above a heading than below it (the heading belongs to what follows).
- Sentence case for headings and buttons. Uppercase only for a condensed display face that is designed
  for it, never as small tracked labels above headings.
- Numbers: `font-variant-numeric: tabular-nums` in tables, prices and stats.
- No single word in a heading set in the accent colour, italic or highlighted. Emphasis comes from the
  whole line's size, weight or position.
- Links in body copy are underlined (`text-underline-offset: 0.15em; text-decoration-thickness: 1px`).

## Typesetting (check it in the screenshots at display size)
- Curly quotes and apostrophes in everything visible: ’ “ ” (slopscan `straight-quotes` checks
  headings and buttons). Real dashes: en dash for ranges (9–5, 1830–1860), never a hyphen.
- Word spaces survive tight tracking: at -0.02em or tighter on a large optical size, check that
  "roasted in" does not read "roastedin". Loosen the tracking, or add `word-spacing: 0.05em`.
- Optical sizes: a variable face with an `opsz` axis uses the display size for headings and the text
  size for body (`font-optical-sizing: auto` is on by default; don't pin a wrong `opsz`).
- No widows or orphans in display heads (`text-wrap: balance`) and no one-word last line in short
  paragraphs (`text-wrap: pretty`). Keep names, dates and prices together (`&nbsp;`, `white-space:
  nowrap` on short spans like "6 September").
- Numerals: old-style figures in running serif text when the face has them, lining tabular figures in
  tables and prices.
- Hyphenation off in headings; `hyphens: auto` only for narrow columns with `lang` set.

## Checks
- Headline wraps into 2-3 good lines at 1280 and 3-4 at 390, no single-word last line (widow).
- Body text ≥ 16px at 390 (≥ 17-18px for reading pages).
- The face actually loaded: `shoot.mjs` reports the rendered family of h1 and body.
