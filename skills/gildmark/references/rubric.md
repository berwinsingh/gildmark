# Rubric: 24 points

Six dimensions, each 0-4. Score each from its **worst** finding, not its best moment. Every score
needs evidence: a screenshot name (`review/w390-full.png`), a file:line, or a scan id. A dimension you
could not check (no screenshots, no running page) is marked `~` and scored at most 2.

| score | meaning |
| --- | --- |
| 4 | Nothing to fix; a senior designer would sign it. |
| 3 | Small polish only; nothing a visitor would notice. |
| 2 | Visible weaknesses a careful visitor notices; nothing broken. |
| 1 | Clearly generic or clearly flawed; needs rework. |
| 0 | Broken, misleading or unusable. |

## 1. Task (does the page do its job?)
- 4: within 5 seconds at 1280x800 and 390x844 a first-time visitor knows what this is, for whom, and the
  one thing to do; the primary action is visible without scrolling and does what it says.
- 2: the action is there but competes with others, or the hero needs scrolling on mobile.
- 1 at most: the primary action is dead or says it does not work yet (disabled, `href="#"`, "not
  connected", "nothing was sent", "coming soon"). Comp mode means it ends in a designed confirmation.
- 0: the core action is missing, hidden, broken or blocked by a popup.

## 2. Truth (is everything on it real?)
- 4: every number, quote, name, logo and claim was supplied by the user or is clearly marked as a
  stand-in; example data is labelled; no fake screenshots.
- 2: one soft unsupported claim ("loved by teams") or an unmarked stand-in.
- 0: any invented metric, testimonial, logo wall or review stars.

## 3. Craft (type, colour, space, alignment)
- 4: a clear type scale (no in-between sizes), good measure and rag, balanced headings without widows;
  seven colour tokens used consistently; one accent; spacing on the scale; edges align; nothing
  crowded or floating; images cropped with intent.
- 2: mostly consistent with a few off-scale sizes, a cramped section, a weak crop or a widow.
- 0: chaotic: several fonts or sizes per role, contrast failures, collisions, overflow.

## 4. Motion and states
- 4: one authored moment that suits the subject; feedback on press/hover/focus; reduced-motion
  version designed; content visible without JS; every interactive element has hover, focus-visible,
  active and (where relevant) disabled, loading, error and success states.
- 2: motion is generic (fade-ups) or a few states are missing.
- 0: motion blocks or hides content, no reduced-motion fallback, no focus styles.

## 5. Access and resilience
- 4: contrast passes everywhere (text ≥ 4.5:1, ink ≥ 7:1 on bg), keyboard reaches everything in a
  sensible order, labels and alt text are right, tap targets ≥ 44px, no overflow from 320 to 1920,
  text scales to 200% without clipping, semantic HTML (header/nav/main/footer, real buttons and links).
- 2: one or two failures that a fix in a shared style would solve.
- 0: unusable by keyboard or screen reader, or broken at a configured width.

## 6. Specificity (does it look like *this* product?)
- 4: the cover-the-logo test fails: it could only be this subject. The signature is built from the
  subject's own material (its menu, its output, its place, its people). No reflex tells left unexplained.
- 2: competent but could be a template with the name swapped; two or more reflex tells.
- 2 at most when any of these holds:
  - a persuade or experience page whose only pictures are stand-ins or drawings standing in for photos;
  - it shares two or more of these with a recent build (`config.py history list`, the shots you were
    given): display face, ground colour, hero shape, the section pattern (heading left, ruled list
    right), the moment type;
  - the house hero: headline, sentence, a filled button plus a text link, then a hairline and a small
    muted note, with the picture beside it.
- 0: generic AI landing page: gradient hero, icon grid, three stats, testimonial cards.

## Pass rule
A page passes only when the total ≥ `review.min_score` (default 20), every dimension ≥
`review.min_dimension` (default 3), Truth is 4 and the floor scan is 0. A 21 with Specificity 2 does not
pass: "could be a template" is the failure this skill exists to prevent.

## Bands
21-24 ship (if the pass rule holds). 17-20 fix the weakest dimension first. 11-16 rework the direction or
structure. 0-10 start again from Phase 2.

## Report format
```
Score: 21/24  (Task 4 · Truth 4 · Craft 3 · Motion 3 · Access 4 · Specificity 3)
- Craft 3: h2 widow at 390 (review/w390-full.png, "Our story"); fixed by text-wrap: balance -> 4 next round
- Motion 3: ...
Floor: 0  Reflex kept: 1 (hard-offset-shadow: Notice board direction)
```
