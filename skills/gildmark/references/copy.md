# Copy

Generic copy makes a good layout look AI-made faster than anything else. Write copy before layout.

## Voice
- Use the brand's voice from config; otherwise plain, specific and warm. Write like the owner talking to
  one customer across a counter.
- Specific over impressive: "Sourdough from 7am, until it's gone" beats "Artisanal baked goods crafted
  with passion".
- Sentence case. Active verbs. Short sentences, but not staccato slogans.

## The hero
- Headline (≤ 7 words) says what it is or what you get, in the visitor's words. Not a riddle, not a
  slogan of three one-word sentences ("Plan. Track. Ship.").
- One supporting sentence (≤ 12 words): who it is for, or the concrete proof.
- Primary button: verb + object ("Book a table", "Start a free project", "See the menu"). Never
  "Submit", "Get started" alone when something more specific exists, never "Click here".
- At most two actions; the second is quieter (a text link or outline).

## Banned phrasing (slopscan checks these)
seamless, effortless, supercharge, unlock (your potential), unleash, revolutionise/revolutionize,
game-changer, cutting-edge, next-level, world-class, best-in-class, all-in-one, leverage, synergy,
elevate (your), empower, transform your, take it to the next level, in today's fast-paced world,
"Welcome back!", "Oops! Something went wrong", "Click the button below", "No credit card required"
under every button, exclamation marks in headings, em dashes joining fragments in short UI labels.

## Truth
- Never invent proof: numbers about the business (customers, years, ratings, growth), testimonials,
  reviews, customer names, client logos, awards, press quotes, team members. Leave them out entirely.
- Write the brief's facts verbatim to `.gildmark/brief.md` in Phase 1. A user-supplied fact on the page
  carries `data-source="user"`, and slopscan checks every figure in it against that file.
- Example data inside a product UI is labelled once as sample data, in the UI's own voice.

## Missing facts: comp mode (`copy.missing_facts: sample`, the default)
A page that says "coming soon", "placeholder" or "this demo" reads as unfinished and gives itself away
as AI-made. A studio shows a client a comp with believable content instead:
- **Operational content the brief lacks** (opening hours, a menu, event listings, plan details, product
  names) is written as believable sample content for this subject. Mark the element `data-sample` with
  `<!-- SAMPLE: replace with the real hours -->`, and list every sample item in `comp.md` next to the
  page. The page itself never says it is a sample, a demo or fictional.
- **Contact details** (phone, email, street address) are never made up. Show what is known (the town,
  "Bishopston and Redland") and route the action through something that works without them.
- **Every action reaches a designed end state.** A booking or signup is a short form that validates in
  place and ends on a real confirmation ("Thanks, Sam will call you back within a day"), with the
  endpoint wiring left as a `<!-- NEEDS: form endpoint -->` comment and listed in `comp.md`. Never a
  disabled button, `href="#"`, or a message saying nothing was sent.
- slopscan fails placeholder wording on the page (`placeholder-copy`) and dead actions (`dead-action`).
- `copy.missing_facts: slot` is for a live site waiting on facts: visible marked slots are allowed
  ("Hours to follow"), and `placeholder-copy` becomes a reflex. Use it only when the user asks.

## Microcopy
- Errors say what happened and what to do, without apologising: "That email is missing an @".
- Empty states invite the first action.
- Labels name the thing; buttons name the action; links say where they go.
- Alt text describes what the image shows for this page's purpose; decorative images get `alt=""`.
