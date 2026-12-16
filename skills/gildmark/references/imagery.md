# Imagery

## Every persuade or experience page has a real picture
A page with no photograph or painting is the weakest kind of page this skill makes. Drawings standing
in for photos and grey "photo to come" boxes do not count. `shoot.mjs --mode persuade` (or
`experience`) fails a page with no real picture, and the rubric caps Specificity at 2.

## Order of preference
1. The user's own photos, screenshots, illustrations and logo (`brand.assets_dir`, `brand.logo`).
2. `imagery.source: commons` (the default): openly licensed photos or artworks (Wikimedia Commons, museum
   open access; public domain, CC0, CC BY) that honestly depict the *kind* of thing: a dog on a lead on
   the Downs, a wood-fired tea bowl, a roastery. Search for the subject, not for "stock". Check each
   file's licence on its page, save the file into the site (`assets/`) rather than hotlinking, and credit
   it (author, licence, link) in a caption or the footer. Never present it as the client's own place,
   people or product: caption it as what it is ("A walk on the Downs"), not as "Sam with Bella".
3. Art made for the hero: public-domain fine art (`commons`) or a generated scene (`generate`), set
   by `references/art-direction.md`, with an art brief and the user's yes before any paid generation.
4. Stand-ins, the last resort (`imagery.source: user` before assets arrive, or `placeholder`): designed blocks that hold
   the exact aspect ratio and say what goes there, e.g. a `--surface` panel with a small label
   "The counter at 7am". Mark them `data-standin` and list them in `comp.md` and the report. Their
   label names the picture; it never says "to come" or "placeholder".

Never: hotlinked stock-site images passed off as real, AI-generated people (generated art shows
scenes, objects and places, marked `data-source="generated"`), fake product UI, a logo you
drew for a real business, initials or emoji in place of a supplied logo.

## Treatment
- Pick one treatment per direction and keep it: natural colour, desaturated, duotone (ink + accent), or
  high-contrast black and white.
- Real aspect ratios; crop with intent (subject on a third, faces not cut at the chin). No uniform
  square thumbnails for work that is not square.
- `width`/`height` attributes or `aspect-ratio` on every image; `loading="lazy"` below the fold;
  `fetchpriority="high"` on the hero image; modern formats (AVIF/WebP) when you produce files.
- Captions only where they add information; credits collected in the footer.
- On persuade pages, photos at most one third of the page below the hero and never two photo-only
  sections in a row. On experience pages (galleries, places, venues, food) photography leads and
  this cap does not apply; vary scale and rhythm instead.

## Graphics without photos
Use typography, the palette and real content as the image: a big menu, a real code sample, a
schedule, a map drawn from real street names the user gave, a diagram of the real process. Simple
geometric SVG shapes from the palette are fine. Avoid sketchy hand-drawn SVG scenes, noise filters
(`feTurbulence`) as fake texture, grid-paper backgrounds with no reason, and abstract blobs.

## Icons
One consistent set (Lucide, Phosphor, Heroicons, or authored SVG) at one stroke width, used only where
an icon speeds up recognition. Inline SVG with `aria-hidden="true"` next to a text label. Never emoji.
