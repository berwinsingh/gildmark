# Layout

## Modes (pick one per page)
| mode | pages | priorities |
| --- | --- | --- |
| persuade | landing, pricing, product, launch | one action, a clear promise, proof that is real, few words |
| operate | app screens, dashboards, settings | scan speed, consistency, density, states |
| read | docs, articles, help | measure, hierarchy, navigation, calm |
| experience | portfolio, gallery, venue, event | the work or place leads; the frame disappears |

## Hierarchy
Decide the reading order before styling: 1 thing first (the headline or the work), 2-3 things second
(sentence, action, visual), everything else third. Size, weight, contrast, position and space carry the
order; colour is the last tool. Squint at the screenshot: the first blur you see must be the first thing.

Composition beyond the split and the list, with what to do instead of the house layout:
`references/composition.md`.

## Hero archetypes (directions should not share one, and a build should not share one with recent builds)
- **Statement**: a very large headline over generous space, the action below; the type is the image.
- **Split**: text in 5 columns, the real product/photo in 7 (or the reverse); not always text-left.
- **Full-bleed image**: one photo edge to edge, headline set on a calm area of it, scrim only if needed.
- **Product-as-hero**: the product's real output working (a terminal run, a calculator, a menu).
- **Index**: the content itself as the hero: a list of works, dates, bakes, services, set as typography.
- **Poster**: a composed type-and-shape arrangement on a coloured ground (events, music, campaigns).
- **Editorial**: a lead image with a headline and a deck in columns, like a magazine opener.
- **Map/place**: the location as the visual (drawn from real street names the user gave).

## Responsive strategy
- Design at 390 and 1280 first, then check 320, 768, 1024, 1440, 1920. Content-first breakpoints: break
  where the layout fails, not at device names. Container queries for components that live in different
  column widths.
- Type and space are fluid (`clamp`), so few breakpoints are needed. Splits stack below ~800px with a
  chosen order (image first for places and products, text first for tools).
- Navigation collapses to a menu button below the width where the links stop fitting on one line.
- Touch: targets ≥ 44px, nothing depends on hover, sticky elements never cover inputs.

## Page shape (persuade/experience)
- 6-9 sections including hero and footer. Each section is one idea, one or two screens tall at 1440x900.
- The hero is alone on the first screen: headline (≤ 7 words), one sentence (≤ 12 words), 1-2 actions,
  the main visual. All of it visible at 1280x800 without scrolling.
- Vary structure section to section. Useful shapes (mix, never three of one kind in a row):
  - split (text one side, real image/product the other), asymmetric (7/5 or 8/4, not 6/6 every time)
  - full-bleed image with a short caption block
  - a single large statement or one real number with its source
  - an index/list (names, dates, menu items, specs) set as typography, not cards
  - a comparison table (real data only)
  - steps (only when the order matters; then numbers are allowed)
  - a working sample of the product (calculator, search, demo request)
  - FAQ as plain question/answer pairs, open by default for the top 2-3
- Cards only when the content is a set of comparable items (plans, products, people). One card style.
  Never cards inside cards. Never the icon-in-a-tinted-square + heading + two lines grid as the page.

## Grid and spacing
- A 12-column grid with `--gutter: clamp(1rem, 0.5rem + 2vw, 2.5rem)`; content max width ~1200-1320px,
  reading max 65ch; container capped at 1920 with growing side margins.
- Spacing scale on a 4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (tokens `--space-1..10`, as in the starter).
  Section padding: `clamp(4rem, 3rem + 5vw, 9rem)` block. Nothing off the scale.
- Group tightly, separate generously: related items 8-16px apart, unrelated blocks 64px+.
- Equal left and right content edges; align text to a shared left edge; centre only short statements.
- `minmax(0, 1fr)` in grid tracks that hold images or long words; `overflow-wrap: anywhere` on long URLs.
- `html, body { overflow-x: clip }` only as a guard, never to hide a real overflow; never `100vw` widths.

## Density dial (config `dials.density`)
1-3 gallery: few elements, big images, 128px+ section gaps. 4-6 standard. 7-10 operate: compact
rows, 8-12px gaps, more information per screen, smaller type steps.

## Variance dial (config `dials.variance`)
1-3: centred, symmetric, conventional order. 4-6: asymmetric splits, one surprising section.
7-10: editorial: overlapping image/type, broken grid on one or two sections, unusual reading order
(still keyboard and screen-reader order correct).

## Operate mode (apps, dashboards, settings)
- A shell: a compact header or sidebar (240-280px, collapsible), the page title with its primary action
  on the right, content in a max-width that suits the data, not full-bleed text.
- Tables: left-aligned text, right-aligned numbers with tabular figures, 40-48px rows, sticky header,
  sortable headers as buttons, no zebra stripes and borders together; empty, loading (skeleton rows)
  and error states designed.
- Forms: one column, labels above fields, helper text below, errors in place with the fix; the primary
  button at the end of the form, named for the result ("Save changes").
- Density from `dials.density` (default 6-7 in operate mode); one accent for the primary action and the
  selected state; status colours from the semantic tokens with an icon or word, never colour alone.

## Navigation
Header: logo left, 3-5 links, one primary action right. On small screens a menu button that opens a
real `<dialog>` or disclosure, with focus trapped and Escape closing it. Sticky header only if it is
under 64px and does not cover focused inputs. Footer: address, hours or contact, legal links, credits.
