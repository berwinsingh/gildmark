# The art-directed hero

Look at sites that get this right:
- Heliotrope: an engraved bust with live data labels.
- Pear: a classical painting of a giant golden pear.
- Hallmark's looks: a real photo picked for each brand.
- A personal site: an isometric diorama of the owner's own workshop, with the
  nav set into the objects in the room.

None of them is a type-only page. Their "wow" is **one picture made for this subject, with the page
designed around it**. Type and layout frame the picture, and the picture carries the idea.

Use this file in Phase 2 (signature), Phase 3 (each direction names its hero art) and Phase 4.

## When
- `imagery.hero_art`:
  - `auto` gives persuade and experience pages an art-directed hero. Operate and read pages keep a
    product or content hero.
  - `on` and `off` force it.
- With brand photos the user supplied (`brand.assets_dir`), the art direction is choosing, cropping and
  setting one of them. Their own picture always comes first.

## Where the picture comes from (honest sources only)
1. **The user's own**: photos, renders, illustrations.
2. **Public-domain and open fine art.** This is how Pear and Heliotrope look as they do:
   - Classical paintings, engravings, botanical plates, old maps, scientific drawings.
   - Sources: Wikimedia Commons, or museum open-access collections (the Met, Rijksmuseum, National
     Gallery of Art, Smithsonian). Use only items marked public domain or CC0/CC BY.
   - Crop, tint or duotone the picture to the palette.
   - Credit it in the footer (title, artist, collection, licence).
   - It needs `imagery.source: commons` (or `generate`, which allows this too).
3. **Generated** (`imagery.source: generate`): a picture made with an image tool.
   - Write the art brief below to `<output>/art-brief.md`.
   - If an image-generation tool is connected in this session, say what it costs, how many pictures
     you'll make, and get the user's yes before the first call. Make one picture per brief, then the
     matching pair.
   - If no tool is connected, or the user says no, hand them the brief. Build with a stand-in at the
     exact size and position until their file lands in `brand.assets_dir`.
   - Generated pictures show scenes, objects, places and invented worlds, never people presented as
     the business's real customers, staff or founders. Label it `data-source="generated"` and say so in
     the report.
4. **A designed stand-in**, until 1-3 arrive (`references/imagery.md`).

## The art brief (one per direction picked)
```
Picture: <the scene in one sentence, specific to this subject: the owner's real workshop objects,
         the bakery's counter at 7am, the API as a brass machine>
Style: <isometric diorama | engraving | oil painting, old-master light | risograph | cut paper |
        studio product shot | architectural photograph> - one style, named exactly
Camera: <angle and lens: 30° isometric | eye level, 50mm | top-down>
Light: <time of day and source: warm desk lamp at night, cool rain light through the window>
Ground: <the page's --bg hex>, flat and plain at the edges, exactly that hex, so the picture melts into the page
Room for words: <which part stays plain for the headline, e.g. "left 40% empty ground">
Details that make it theirs: <3-5 real objects or facts from the brief, never invented brands or text>
Palette: <the direction's ink, accent and surface hexes>
Size: <width x height px, at least 2x the largest display size>, WebP or AVIF
Pair (theme: both): the same scene, same camera, at <day | night> light
Never: text or letters in the picture, logos, watermarks, people presented as real staff or customers
```

## Setting it on the page
- **It melts in.** The picture's ground equals `--bg` exactly, so no box edge shows. "Close" is not
  enough: a #1a1a1a plate on a #141416 page shows a faint rectangle, and a feathered mask only softens it.
  - Sample the ground once the picture is set: the colour of its plain area after every filter
    (`brightness`, `contrast`, a duotone). shoot.mjs reports it as "ground #xxxxxx vs page #xxxxxx".
  - Then make them equal. Either set `--bg` (and `theme-color`) to the picture's ground, re-running the
    contrast check, or recolour the picture's ground to `--bg` (a duotone mapped to the tokens, or an
    edited file). Don't tune `filter: brightness()` by eye until it looks close.
  - shoot.mjs fails a near-miss (4 to 24 apart on a channel, running along an edge). A frame you meant
    (a print with a border, a card) is marked `data-frame`.
  - It sits at real size, not shrunk into a card.
- **The words sit on the plain part.**
  - The headline goes on the "room for words" area, never on busy detail.
  - shoot.mjs reads the pixels under text and flags text over busy detail as a collision. An overlap you
    meant goes on a plain area, or is marked `data-overlap` with a reason.
- **One moment.** It is usually the picture coming alive because of something the visitor does or
  the subject owns, not the picture fading in once on load (that is the old fade-up on one element):
  - A light that turns on when the visitor presses it, or the day/night swap.
  - Rain on the window (a canvas overlay) or a slow parallax of its layers as they scroll.
  - Labels or hotspots that draw in when the visitor reaches them.
  - Reduced motion shows it still.
- **Hotspots (optional, experience pages).**
  - 2-4 objects in the picture link to sections (notebook to Writing, monitor to Projects).
  - Each is a real `<a>` placed in % of the picture box, with a visible label, a 44px target and a
    focus style.
  - The same links also exist in the plain nav.
  - Hotspots never carry the only route to a page.
- **Day and night (theme: both).**
  - The two pictures are stacked and crossfaded on the theme switch.
  - The switch is a real `<button>` with `aria-pressed`, remembered in localStorage, and it follows
    `prefers-color-scheme` on the first visit.
- **On a phone.** The picture moves below the headline and the action, or is cropped to its focal area
  with `object-position`. It is never shrunk to a thumbnail.
- **Performance.**
  - `fetchpriority="high"` on the hero picture.
  - `srcset` with a 1x and a 2x file.
  - The night picture can load second.
