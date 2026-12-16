# Visual checklist (what you check by looking at the screenshots)

Scripts catch mechanics; this list is for your eyes. Open the PNGs and go through it honestly.

## Hero (1280 and 390)
- [ ] I understand what this is and what to do in 5 seconds.
- [ ] Headline breaks into good lines; no single-word last line; not wider than ~14 words per line.
- [ ] Headline, sentence, action(s) and main visual all visible without scrolling at 1280x800 and the
      headline + action visible at 390x844.
- [ ] The primary action is the strongest colour on the screen; the secondary is clearly quieter.
- [ ] Clear hierarchy: one thing is biggest; nothing competes with the headline.
- [ ] The visual is specific to the subject (would fail the cover-the-logo test).
- [ ] Header is light: logo, 3-5 links, one action; nothing wraps or collides at 390.
- [ ] No text runs into an image, panel or other text (shoot reports collisions; an overlap you meant
      is marked `data-overlap`).
- [ ] The hero has a real picture: the user's photo, or an open-licence photo or artwork of the
      subject, credited (a stand-in only when there is truly nothing, and then Specificity is at most 2).
      It melts into the ground: its ground is the exact `--bg` hex (shoot.mjs reports no seam), and the
      headline sits on its plain part.
- [ ] It is not the house hero (headline, sentence, button plus text link, hairline, small note, picture
      beside it) and does not share a hero shape with the recent builds you were shown.
- [ ] The primary action reaches a real end state: a confirmation, a working link, a `tel:` or `mailto:`
      with a supplied address. Nothing on the page says "coming soon", "placeholder" or "demo".
- [ ] Scrolling is what the Picks say: `scroll: lenis` shows "scroll: lenis" in shoot.mjs, with no CSS
      `scroll-behavior: smooth` alongside, and native under reduced motion.
- [ ] No empty half: at 1280 the hero (and every split section) uses its width. With no photo, the visual
      is real content set large (the menu, the hours, the product's output, a big index), never a void.

## Every section
- [ ] Each section has one idea; its heading says it plainly.
- [ ] No more than two sections in the heading-left, ruled-list-right pattern (`references/composition.md`).
- [ ] Structures vary; no three identical grids in a row; no card-in-card.
- [ ] Left edges align across sections; equal side margins; nothing floats alone.
- [ ] Spacing: tight within groups, generous between; more space above a heading than below.
- [ ] Text measure comfortable (not full-width paragraphs at 1440).
- [ ] Images cropped with intent; no stretched, pixelated or broken images; stand-ins look designed.
- [ ] Colour: one accent, used sparingly; no muddy greys on tints.

## Mobile (390 and 320)
- [ ] Nothing cut off or overlapping; buttons full-width or comfortably tappable.
- [ ] Type steps down gracefully; headline still the hero; body ≥ 16px.
- [ ] Order makes sense when columns stack (image before or after text on purpose).
- [ ] Menu button works and is reachable with a thumb.

## Wide (1440 and 1920)
- [ ] Content does not stretch into long lines; the layout holds its proportions; no awkward empty halves.

## Typesetting (`references/typography.md`)
- [ ] Curly quotes and apostrophes everywhere; en dashes in ranges.
- [ ] Word spaces visible in tightly tracked display heads; no widows; names and dates kept together.

## Finish
- [ ] Footer has real, useful content (contact, hours, legal) and the image credits.
- [ ] Favicon and `<title>`/meta description are specific.
- [ ] Focus rings visible and on-brand when tabbing.
- [ ] Remove one accessory: is there an element that adds nothing? Remove it.

## Before you share it
- [ ] Score it; a low page gets treated, not shipped.
- [ ] Open it on a phone-sized screen with the CPU slowed: heavy 3D or a shader stays smooth or shows its
      still state.
- [ ] Turn on reduce motion and reload: the page still works and nothing important is missing.
- [ ] Every effect's version is pinned and its licence fits (React Bits not resold; Liquid Logo not in a
      Paper competitor; model and art credits in the footer).
