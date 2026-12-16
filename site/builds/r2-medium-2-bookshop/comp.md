# comp.md: sample content and wiring still needed

The page is a comp: everything below is believable sample content written for this subject because the
brief did not supply it. Because the brief asks for placeholders to be marked clearly, the project runs
with `copy.missing_facts: slot`: the programme and the hours carry a visible "Sample …" note on the page. Each item is marked `data-sample` (or with a `SAMPLE` / `NEEDS` comment) in
`index.html`. Replace before the page goes live.

## Sample content (replace with the real thing)
- **The whole programme** (`ol#events`, the hero's "First up" line): eight events, their dates, times,
  prices, age ranges, descriptions and sold-out flags. The brief asked for invented events.
  - Sat 19 Dec, 10:30–11:15am, Stories for the longest night (kids, free)
  - Tue 12 Jan, 7–8:30pm, The Far Shelf: January (club, £3 with tea), book "The Salt Orchard" (invented)
  - Thu 14 Jan, 7:30–9pm, Mapping the Moor (talk, £6, **sold out**), speaker "Hester Bairstow" (invented)
  - Sat 23 Jan, 2–4:30pm, Cut, fold, staple: a zine workshop (workshop, £12 materials included)
  - Fri 29 Jan, 7:30–9:30pm, The Open Lectern: poetry open mic (talks and readings, free)
  - Sat 6 Feb, 10:30–11:15am, Story time: the bear who borrowed a book (kids, free, **sold out**)
  - Tue 9 Feb, 7–8:30pm, The Far Shelf: February (club, £3 with tea), book "The Year of the Quiet Ferry" (invented)
  - Thu 11 Feb, 7:30–9pm, Weft: a weaving-shed novel (talks and readings, £6), author "Agnes Thorp" and novel "Weft" (invented)
  - The filter counts (8 / 3 / 2 / 2 / 1) and the reservation `<select>` mirror this list; update all three together.
- **Opening hours** (`ol.week`): Mon closed; Tue–Fri 10am–5:30pm; Sat 9:30am–6pm; Sun 11am–4pm.
- **Visit intro line**: "Evening events start after the shop closes; the door opens fifteen minutes before."
- **Newsletter specimen** (`aside.specimen`): the three bullet points of the next letter.
- **Newsletter promise**: "Once a month, on the first Sunday: new events before they go up in the window…"
  (confirmation names Sunday 3 January).
- **Booking note** in the dialog ("Sample booking form: requests reach the shop once its booking system is linked") and the confirmations ("Noted under Sam …") stay until the
  endpoints below are wired.

## Facts from the brief (kept as given)
- The Lantern Bookshop, an independent bookshop in Hebden Bridge.
- Filters: talks, clubs, kids, workshops. Sold-out events visible. "Reserve a place" on each event.
- Step-free entrance. Hearing loop in the event room.

## Not supplied, never invented (NEEDS)
- **Street address and postcode**: the page shows "Hebden Bridge, West Yorkshire" and links to the town on
  OpenStreetMap. `<!-- NEEDS: street address and postcode -->`.
- **Reservation endpoint**: the dialog form validates in place and ends on a confirmation (or a waiting-list
  confirmation for sold-out events); nothing is sent yet. Wire it at
  `/* NEEDS: send { event, name, email, places, notes } to the reservation endpoint here */`
  (an email to the shop, or a booking service). Until then this is the clearly marked stand-in form the
  brief allowed, marked in code, not on the page.
- **Newsletter endpoint**: same pattern, `/* NEEDS: POST le.value to the mailing-list endpoint here */`.
- **Phone and email**: none shown.
- **Logo**: none supplied; the name is set as a type wordmark in Rozha One.

## Picture credits
- Hero: "Calder valley hebden bridge" (View of the Calder Valley looking South West from Heptonstall, above
  Hebden Bridge), Scott L. Cockroft, **public domain**,
  https://commons.wikimedia.org/wiki/File:Calder_valley_hebden_bridge.jpg. Cropped and reprinted as a
  two-colour halftone (navy #1B2550 on #F3E2A0) so the sky is exactly the page ground. Files:
  `assets/calder-valley-{800,1200,2400}.webp`. Credited in the caption and footer.

## Third-party code
- Lenis 1.3.31 (MIT), pinned: `https://unpkg.com/lenis@1.3.31/dist/lenis.min.js` and `lenis.css`.
- Google Fonts: Rozha One, Lexend (OFL).
