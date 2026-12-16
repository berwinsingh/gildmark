# Tells: what makes a page look AI-made

Two tiers. **Floor**: never ships (fix it, or waive it in config with a reason the user agreed to).
**Reflex**: a model default; fix it, or keep it with a one-line reason in the report. Rule ids in
brackets are what `slopscan.py` reports. A real brand rule always beats a tell: if the brand's colour is
violet, violet is not a tell (put the colour in `brand.colors` and it is waived automatically).

The test behind all of them: cover the logo and the name. Could this page belong equally to a bank, a
fitness app and a to-do app? Then it is a template.

## Truth (floor)
- Invented numbers: "10,000+ customers", "99.9% uptime", "4.9/5", "3x faster" without a source the user gave [invented-stat]
- Unverified social proof: "Trusted by", "As seen in", logo walls, star rows, testimonial cards with no real name [unverified-proof]
- Placeholder people and content: lorem ipsum, John/Jane Doe, Acme, 555 phone numbers, 123 Main St [placeholder-content]
- Fake product screenshots or dashboards presented as the real product (review only; scanner cannot see it)

## The old AI default (floor)
- Purple/indigo/violet gradients, especially to pink or blue [slop-gradient]
- Gradient-filled text [gradient-text]
- Tailwind's default indigo/violet as the accent (#4f46e5, #6366f1, #7c3aed, #8b5cf6, bg-indigo-600) [default-accent]
- Coloured glow shadows and neon halos [glow-shadow]
- Sparkle icons for "AI" features [sparkle-icon]
- Emoji used as icons or bullets [emoji-icon]

## Motion habits (floor)
- `transition: all` [transition-all]
- Animating width, height, top, left, margin or padding [animate-layout]
- Entrances from `scale(0)` [scale-zero]
- Any motion without a `prefers-reduced-motion` fallback [no-reduced-motion]

## Access (floor)
- `outline: none` with no `:focus-visible` replacement, or no focus style at all [no-focus-style]
- No `<meta name="viewport">` [no-viewport]
- `<img>` without `alt` [img-no-alt]
- Horizontal scroll at any width, content clipped at 320px, tap targets under 44px (shoot.mjs checks these)

## The new AI default (reflex)
- Decorative blurred blobs and orbs [decorative-blob]
- Glass (backdrop blur) on many surfaces [glass-everywhere]
- A small tracked-caps "eyebrow"/"kicker" label above every heading [eyebrow-label] [tracked-caps]
- "01 / 02 / 03" over things that are not steps [decorative-numbering]
- One word of the headline in the accent colour, italic or highlight [accent-word]
- Middle-dot meta strings and arrows glued to every link ("Read more →") [template-punctuation]
- A thick coloured stripe down one side of a rounded box [side-stripe]
- Hard offset shadows outside a brutalist direction [hard-offset-shadow]
- Inter/Roboto/system font as the only family [default-font]
- 900 weight headings [heavy-weight]
- Spacing off the 4px scale (13px, 7px, mt-[13px]) [off-grid-spacing]
- Raw hex colours scattered through components instead of tokens [hex-outside-tokens]
- Radii and weights picked one at a time (five radii, 550/650 weights) [token-sprawl]
- Static "New", "Beta", "Hot" pill badges [static-badge]
- Default feature icons: zap, rocket, shield, trending-up, sparkles in tinted squares [default-icons]
- Everything in rounded white cards with a 1px grey border and a soft shadow (review)
- The three-stat row and the icon+heading+two-lines feature grid as the page structure (review)
- Large empty margins presented as "calm"; grey secondary text repeating the title (review)
- Bento grids of mismatched rounded tiles as the feature section (review)
- An announcement pill above the hero headline ("New: v2 is here →") [announcement-pill]
- A "Most popular" ribbon on the middle pricing card when the user gave no such data (review)
- A fake dashboard or app mockup built from grey bars and sparklines as the hero visual (review)
- Many kept reflexes: keep at most three, each with a reason in the report

## Motion habits (reflex)
- Fade/slide-up on every section [entrance-everywhere]
- Stats that count up from zero on load [count-up]
- Pulsing or pinging decoration forever [decorative-pulse]
- Cards that grow on hover (scale ≥ 1.04) [hover-scale]
- `ease-in` on UI transitions [ease-in-ui]
- UI transitions longer than 500ms [long-ui-duration]
- Carousels, sliders, auto-rotating tabs [carousel]

## Layout guards (reflex)
- `overflow-x: hidden` on html/body hiding a real overflow [overflow-hidden-x]
- `100vw` widths (cause a scrollbar-width overflow) [vw-width]
- Images without width/height or aspect-ratio (layout shift) [img-no-size]

## Copy (reflex)
- Buzzwords: seamless, effortless, supercharge, unlock, unleash, revolutionize, game-changer, cutting-edge, next-level, world-class, all-in-one, elevate, empower [buzzword-copy]
- "Welcome back!", "Oops! Something went wrong", "Click the button below", "No credit card required" [generic-copy]
- "Submit", "Click here", many identical "Learn more" buttons [vague-button]
- Staccato slogans: "Plan. Track. Ship." [staccato-slogan]
- Exclamation marks in headings [exclaim-heading]

## The tasteful-AI look (the new default; the scanner sees only some of it)
Swapping the gradient-and-glow look for this one is not an escape: six builds landed here together.
- Fraunces or another soft serif on a cream ground (#F1EDE4 to #F4EFE4), a green or rust button.
- Mono as costume on labels, prices, dates and credits (`mono-costume`).
- The house hero: headline, one sentence, a filled button plus an underlined text link, a hairline,
  then a small muted note ("Plans from £9.50"), with the picture on the other side.
- The house section: heading in a left column, a hairline-ruled list on the right, repeated for
  prices, dates, hours, FAQ. Two in a row is a pattern; three is the template.
- The hero picture revealing itself once on load (clip, rise, dim-to-lit) as the "signature moment".
  It is a fade-up limited to one element. A moment is an interaction or a state change the subject
  owns (the tear-off tab, the lamps a visitor switches on, the filter that rearranges the programme).
- Lenis on a short page (noted by `shoot.mjs --mode`).
- Rotated "Sold out" stamps and pill chips on a square-cornered system (`rotated-stamp`,
  `pill-on-square`).
- Wry shopkeeper quips on every line ("Closed (we're reading)"). One is charm; six are a model.
- Placeholder chatter: "coming soon", "this demo", "to be confirmed", "fictional" (`placeholder-copy`,
  floor), and actions that go nowhere (`dead-action`, floor).

