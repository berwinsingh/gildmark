# Directions

A direction is a **material**, not a layout: type, palette, surface, image treatment and motion
character. Layout is drawn fresh from the visitor's job each time, so one direction gives many pages.
Offer the ones that fit the subject; adapt freely; invent one when nothing fits (same fields).

**These are theses, not presets.** Builds that copied a preset's face and hexes all looked alike, so
there are no hexes here and each type line names one example of a class, not the answer:
- Pick a face of that class that suits this subject. A face used by a recent build is out: run
  `config.py history list`, and `config.py history check --display <face> --bg <hex>` before coding.
- Derive the seven tokens from the subject's own material (the loaf's crust, the harbour's paint, the
  product's real UI) and check them with `config.py contrast`.
- Fonts on Google Fonts: load only the weights used, with `display=swap`, and preconnect to
  fonts.gstatic.com.

Fit tags: the kinds of subject a direction suits. They are a starting point, not a rule.

---

## Ink and paper
Editorial calm with a newspaper's authority. Fits: studios, consultancies, law, publishers, writers, non-profits with something to say.
- Type class, for example: **Newsreader** 500-600 (display, use the optical size axis, tight tracking -0.02em) over **Source Sans 3** 400/600. Mono: none.
- Surface: hairline rules (1px `line`), zero to 2px radius, generous margins, columns that align to a 12-col grid.
- Imagery: black-and-white or desaturated photos with a slight warm cast; one large lead image, never a grid of thumbnails.
- Motion character: almost still. Headline lines settle in once on load (clip reveal), nothing else.
- Signature ideas: a "front page" hero with a lead story and two deks; footnotes that open in the margin.
- Avoid: the cream-serif-terracotta cliché (this palette is cool white and oxblood on purpose).
- Palette idea: a cool white ground, dark ink, one deep oxblood accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Swiss signal
Grid discipline, one loud colour, big numbers only when they are real. Fits: architecture, events, agencies, transport, festivals, conferences.
- Type class, for example: **Schibsted Grotesk** 700 display (very large, tracking -0.03em) over **Schibsted Grotesk** 400. Mono: none (dates in the grotesk with tabular figures).
- Surface: flat colour fields, no shadows, no radius; the grid is visible through alignment, never drawn.
- Imagery: full-bleed photos cropped hard to the grid; duotone ink+red allowed for one image.
- Motion character: crisp; elements snap on a 120ms ease-out; one horizontal wipe for the signature.
- Signature ideas: a schedule that reads like a departure board; the headline set across the grid like a poster.
- Palette idea: a neutral white ground, dark ink, one bright red accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Cobalt engineering
Precise, light and fast, for products people use with their hands on a keyboard. Fits: developer tools, APIs, infrastructure, data products, B2B SaaS.
- Type class, for example: **Geist** 600 display (tracking -0.03em) over **Geist** 400; **Geist Mono** for code, keys and figures.
- Surface: 8px radius, 1px borders, no shadows except one elevation for menus; panels can cut one corner.
- Imagery: the product itself: a real terminal session, a real API response, a real diagram. Never a fake dashboard.
- Motion character: instant UI (≤ 150ms), one moment where the product's output types or assembles itself.
- Signature ideas: a hero that runs a real request and shows the real response; a keyboard-key primary button that presses.
- Avoid: Tailwind indigo, gradient meshes, glowing borders.
- Palette idea: a cool off-white ground, dark ink, one bright blue accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Night shift
A dark interface that feels like a well-lit cockpit, not a nightclub. Fits: dev tools used at night, security, monitoring, audio software, games tooling.
- Type class, for example: **Hanken Grotesk** 600 display over **Hanken Grotesk** 400; **JetBrains Mono** 400 for data.
- Surface: near-black with blue undertone, surfaces one step lighter, 6px radius, borders not shadows.
- Imagery: product UI and data visualisation; no stock "hacker" imagery, no matrix rain.
- Motion character: precise and quiet; one data moment (a live-looking but honestly labelled trace).
- Signature ideas: a status line footer; a hero that is a real log with the one line that matters lit amber.
- Avoid: near-black + acid green (cliché); neon glows.
- Palette idea: a cool near-black ground, light ink, one bright orange accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Bakehouse
Warm, tactile and local, with the smell of the place. Fits: bakeries, cafés, restaurants, delis, roasters, food markets.
- Type class, for example: **Young Serif** 400 display over **Work Sans** 400/500. Mono: none.
- Surface: flour-white paper, crust-brown ink, a sage accent; 4px radius; a paper grain only if it comes from a real photo of the paper menu.
- Imagery: the user's own food and room photos, warm, close, natural light; 12-20 photos on a place page. Stand-ins are marked until supplied.
- Motion character: unhurried; one moment (today's bake list that flips like a chalkboard update).
- Signature ideas: the menu as the hero; opening hours set large; a hand-drawn map only if the user supplies one.
- Avoid: terracotta accents, script fonts, emoji, "artisanal" buzzwords.
- Palette idea: a warm off-white ground, dark ink, one deep green accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Botanical clinic
Clean, calm, quietly expert; reassures without being clinical. Fits: clinics, therapists, dentists, wellness, pharmacies, care homes.
- Type class, for example: **Literata** 500 display over **DM Sans** 400/500. Mono: none.
- Surface: cool green-white, 12px radius, soft tints instead of shadows, lots of air.
- Imagery: real rooms and real practitioners (named); plants and daylight; never stock smiling-doctor photos.
- Motion character: slow and gentle (300ms ease-out), one moment: the booking step that slides in place.
- Signature ideas: the first available appointment shown in the hero; a "what happens at your first visit" timeline (real steps, so numbers are allowed).
- Palette idea: a neutral off-white ground, dark ink, one deep teal accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Luxe noir
Low light, high finish, restraint as the luxury. Fits: fragrance, fashion, jewellery, hotels, bars, high-end services.
- Type class, for example: **Cormorant Garamond** 500 display (large, tracking -0.01em) over **Jost** 400 (tracking 0.01em). Mono: none.
- Surface: warm black, brass hairlines, no radius, very few elements per screen.
- Imagery: dark, lit product shots with real shadows; one image per screen; slow crossfades only.
- Motion character: languid (500-700ms on the one moment), nothing else moves.
- Signature ideas: a product that rotates through three real angles as you scroll; a reservation form that feels like a card.
- Avoid: gold gradients, script logos you were not given, "exclusive" copy.
- Palette idea: a warm near-black ground, light ink, one bright orange accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Playground
Bright, bouncy and honest; joyful without being childish. Fits: kids, family products, consumer apps, games, education, community events.
- Type class, for example: **Bricolage Grotesque** 700 display (use the width axis) over **Nunito Sans** 400/700. Mono: none.
- Surface: warm white, chunky 16-20px radius, thick 2px ink borders, sticker-like shapes; three accents allowed but one is the action colour.
- Imagery: illustration only if the user has it; otherwise real photos of the thing in use; shapes cut from the palette.
- Motion character: springy (bounce 0.2), one moment: a character or shape reacting to the cursor/press.
- Signature ideas: a hero object you can poke; section shapes that stack like blocks.
- Avoid: rainbow gradients, emoji icons, comic fonts.
- Palette idea: a warm off-white ground, dark ink, one bright red accent. Take the exact hexes from the subject's own material, never from here or a recent build.
Extra accents: a sky blue and a sun yellow (the yellow is decoration only, never text).

## Notice board
Loud, raw and confident: the honesty of a printed flyer. Fits: music, zines, portfolios, activism, streetwear, creative events.
- Type class, for example: **Archivo** 800 display (use the width axis, condensed) over **Archivo** 400. Mono: none.
- Surface: newsprint grey, pure black, one hot orange; zero radius; hard offset shadows are allowed here (waive `hard-offset-shadow` with this reason).
- Imagery: high-contrast black-and-white photos, halftone treatment allowed, collage of the user's real material.
- Motion character: abrupt; cuts not fades; one moment (a marquee of real dates with a visible pause button; still under reduced motion).
- Signature ideas: the whole hero is the poster for the next event; posters as the grid.
- Palette idea: a warm off-white ground, dark ink, one bright orange accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Coastline
Sun, salt and space; a place you can almost hear. Fits: hotels, pools, surf schools, holiday rentals, outdoor venues, travel.
- Type class, for example: **DM Serif Display** 400 over **Karla** 400/600. Mono: none.
- Surface: sand white, deep sea ink, a sea-blue accent; 6px radius; big photographic sections.
- Imagery: the real place in real light; wide crops; one photo per section; never two photo sections in a row.
- Motion character: slow drift; one moment (the hero photo's horizon that settles as the page loads).
- Signature ideas: the booking bar as the horizon line; a "what the day looks like" by the hour.
- Palette idea: a warm off-white ground, dark ink, one deep cyan accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Ledger
Trust through clarity: numbers line up, nothing shouts. Fits: banking, fintech, accounting, insurance, pensions, legal tech.
- Type class, for example: **Manrope** 700 display over **Manrope** 400/500 (tabular figures on); **IBM Plex Mono** for account-like data.
- Surface: white with a mint-grey surface, 10px radius, one border style, no shadows.
- Imagery: real product screens with honest example data marked as example; no handshake photos.
- Motion character: calm; numbers change from old to new value (never count up from zero on load).
- Signature ideas: a real calculator in the hero (fees, interest) with the formula shown.
- Palette idea: a neutral white ground, dark ink, one deep teal accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Ember
Cinematic dark with a warm light source; expressive but grounded. Fits: AI and creative tools, film, music artists, studios, launches.
- Type class, for example: **Instrument Serif** 400 display (italic allowed for whole lines, never one word) over **Instrument Sans** 400/500.
- Surface: deep warm black, ember accent, film-grain only from real footage; 4px radius.
- Imagery: real footage or stills; video hero muted, with a pause control and a poster frame.
- Motion character: one cinematic scroll moment (scroll-driven CSS, `animation-timeline`), everything else still.
- Signature ideas: the product's real output as the hero, in sequence.
- Avoid: purple/blue aurora gradients, glowing orbs, sparkles.
- Palette idea: a warm near-black ground, light ink, one bright red accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Civic
Plain, readable and fair; designed for everyone, including the hurried and the tired. Fits: public services, councils, charities, schools, health information, documentation.
- Type class, for example: **Source Serif 4** 600 display over **Libre Franklin** 400/600. Mono: none.
- Surface: white, strong underlined links, 4px radius, generous 18px body text.
- Imagery: real people from the organisation, named; diagrams over photos where a process is explained.
- Motion character: none beyond feedback; focus states are the design.
- Signature ideas: the top three tasks as the hero; a "check if you can" tool.
- Palette idea: a neutral white ground, dark ink, one deep blue accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Workshop
Industrial honesty: tools, specs and the hands that use them. Fits: hardware, manufacturing, trades, bike shops, workshops, outdoor gear.
- Type class, for example: **Barlow Condensed** 700 display (uppercase allowed for display only, tracking 0.01em) over **Barlow** 400/500.
- Surface: concrete grey, safety orange, 2px radius, spec tables with real numbers from the user.
- Imagery: the product on a bench, in use, dirty; close-up details; exploded diagrams if supplied.
- Motion character: mechanical; one moment (an exploded view that assembles on scroll).
- Signature ideas: a spec sheet that reads like a stamped plate; a size/fit finder.
- Palette idea: a warm off-white ground, dark ink, one bright orange accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Quiet software
Soft, productive, human; a tool that respects your attention. Fits: productivity apps, note-taking, calendars, small-team SaaS, writing tools.
- Type class, for example: **Albert Sans** 600 display over **Albert Sans** 400 (distinct sizes and weights, not a second family); mono: none.
- Surface: warm off-white, rust accent, 12px radius, hairline borders, one elevation level.
- Imagery: real product screens at honest sizes, cropped to the part that matters, with a caption-free callout drawn in ink.
- Motion character: one moment showing the product's core action (dragging a task, the calendar settling).
- Signature ideas: a hero that is a working mini version of the product.
- Palette idea: a warm off-white ground, dark ink, one bright orange accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Gallery
The work is the design; the frame disappears. Fits: photographers, architects, artists, interior designers, galleries.
- Type class, for example: **Red Hat Display** 500 over **Red Hat Text** 400, small and quiet; the images carry the scale.
- Surface: light grey wall, ink as the only accent, no radius, no borders; captions as small metadata lines under the image index, not under each image.
- Imagery: full-bleed and large, with real aspect ratios (never cropped to equal squares).
- Motion character: none, or one: images that enter with a slow clip reveal; keyboard navigation between works.
- Signature ideas: an index you can scan in one screen; the project page as a printed catalogue spread.
- Palette idea: a warm off-white ground, dark ink, one deep black accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Heritage
Craft, age and provenance, told with restraint. Fits: distilleries, wineries, tailors, family firms, old shops, heritage brands.
- Type class, for example: **Fraunces** 600 display (soft optical size, low wonk) over **Libre Franklin** 400. Mono: none.
- Surface: aged paper, bottle green, brass detail lines, 0-2px radius, framed panels with real ornament only if the brand owns it.
- Imagery: the real place, the real people, archive photos the user owns (credited with year).
- Motion character: none, or a single slow reveal of the archive photo.
- Signature ideas: a timeline built from real dates the user supplied; the label as the hero.
- Palette idea: a warm off-white ground, dark ink, one deep teal accent. Take the exact hexes from the subject's own material, never from here or a recent build.
Extra detail colour: a brass (lines and ornaments only, never text on bg).

## Track day
Speed and effort; bold, condensed and kinetic. Fits: sports clubs, gyms, races, energy products, motorsport, team sites.
- Type class, for example: **Anton** 400 display (uppercase allowed, display only) over **Public Sans** 400/600.
- Surface: chalk white, ink black, a race red; zero radius; diagonal cuts allowed on one element.
- Imagery: real action photos with motion blur from the camera, not from CSS.
- Motion character: fast (≤ 200ms) and one big moment (fixture list or lap times that slide in as a ticker).
- Signature ideas: the next match or race as the hero with a real countdown to a real date.
- Palette idea: a warm off-white ground, dark ink, one bright red accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Riso
Saturated paper, two inks, the charm of a risograph print. Fits: bookshops, festivals, record shops, community projects, workshops for kids, small publishers.
- Type class, for example: **Syne** 700 display (large, tracking -0.02em) over **Atkinson Hyperlegible** 400/700.
- Surface: a mustard ground, navy ink, one cobalt accent; 0-4px radius; overprint effect only from real misregistration (offset a duplicate shape by 2px in the accent), never on text.
- Imagery: photos as two-colour duotone (navy + mustard) or the user's real illustrations.
- Motion character: playful but brief; one moment (a stack of printed "pages" that shuffles once).
- Signature ideas: the programme or catalogue as a printed zine spread; stamps for dates.
- Palette idea: a warm pale ground, dark ink, one bright blue accent. Take the exact hexes from the subject's own material, never from here or a recent build.

## Deep field
A dark, quiet green night; outdoors after sunset. Fits: nature reserves, outdoor brands, wine bars, observatories, cabins, architecture photographed at dusk.
- Type class, for example: **Gloock** 400 display over **Onest** 400/500.
- Surface: deep forest ground, surfaces one step lighter, sand-gold accent, 6px radius, hairlines not shadows.
- Imagery: low-light real photos with warm practical lights; never stock forests with lens flare.
- Motion character: slow; one moment (the hero image's light slowly coming up as it loads).
- Signature ideas: "tonight" information first (opening, weather, what's on); a star-chart-like index of places.
- Palette idea: a cool near-black ground, light ink, one pale amber accent. Take the exact hexes from the subject's own material, never from here or a recent build.

---

## Building a custom direction from a brand

When `brand` is set: keep the brand's fonts and colours exactly. Derive the missing tokens: `surface`
= bg moved 4-6% toward ink; `muted` = ink at about 65% toward bg, then darkened until it passes 4.5:1;
`line` = bg moved 12-15% toward ink; `accent_ink` = white or ink, whichever contrasts more. Then the
three directions differ in layout structure, surface, imagery and motion, not in brand.
