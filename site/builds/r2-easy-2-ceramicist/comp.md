# Comp: sample content and wiring still needed

The page shows believable sample content where the brief had no facts. Every item below is marked
`data-sample` (and a `<!-- SAMPLE -->` or `<!-- NEEDS -->` comment) in `index.html`.

## Sample content to replace
| where | sample | replace with |
| --- | --- | --- |
| Current work (hero index and captions, each labelled "Sample listing") | Tea bowl, flame side, 11 cm, £65 | Ines's real piece, size, price |
| | Wide tea bowl, 18 cm, £58 | |
| | Pouring jug, 19 cm, £72 | |
| | Ash-glazed jug, 31 cm, £120 | |
| | Large serving platter, 45 cm, £240 | |
| | Small square platter, 17 cm, £70 | |
| Intro ("Made in Margate, finished by fire") | three short paragraphs in the site's voice: she makes wood-fired stoneware in Margate; what ash and flame do in a wood kiln; the forms she makes | Ines's own words (the craft description is general, not a claim about her kiln) |
| Hero deck | "Join the kiln list to hear when the next firing comes out." | keep or adjust |

## Wiring needed
- **Online shop URL**: header ("Shop"), elsewhere section and footer link to `https://shop.inesokafor.example/`
  (reserved `.example` domain, so no real site is linked by mistake).
- **Instagram URL**: elsewhere section and footer link to `https://inesokafor.example/instagram`.
- **Kiln-list endpoint**: the form sits in the hero (`#kiln-list`, `method="post"`, so a no-JS submit never puts
  the email in the URL; point `action` at the provider). `main.js` validates the email and shows the confirmation after a short
  timeout. Replace the timeout with a POST to the mailing-list provider (Buttondown, Mailchimp,
  Kit...), keeping the same error and success states.
- **Studio address**: the open-studio section says only "The studio is in Margate." Add the street address
  (or how visitors get it) when Ines supplies it.
- **Open-day dates** are worked out in the browser from the rule she gave (first Saturday of each
  month, 11-4). If she skips a month, add an exceptions list in `main.js`. The no-JS fallback shows
  the date that was next at build time (Saturday 2 January).
- **The 10 cm rule** under each pot is computed from the museum's recorded width of the pictured object
  (`data-width-cm`) and the share of the picture the pot fills (`data-pot-frac`). When her photographs
  arrive, set both for each of her pots.
- **Add to calendar** downloads a real `.ics` for the next open day (11:00-16:00, Margate).

## Pictures (reference only, until her photographs arrive)
All six pots are historic pieces photographed by the Cleveland Museum of Art and released under CC0.
Each caption on the page says "A reference photograph, not Ines's pot", the index carries a note, and the footer credits
them. Backgrounds were removed and the darks lifted to the page ground (#25201B).
- Tea bowl, Shigaraki ware, 1600s. 1976.25. https://clevelandart.org/art/1976.25
- Tea bowl, Karatsu ware, about 1600. 1983.158. https://clevelandart.org/art/1983.158
- Spouted bowl with flower design, Karatsu ware, late 1500s. 1983.7. https://clevelandart.org/art/1983.7
- Jug with oblong body, Sueki ware, 700s. 1999.121. https://clevelandart.org/art/1999.121
- Plate with fire marks (hidasuki), Bizen ware, late 1500s. 1983.8. https://clevelandart.org/art/1983.8
- Dish with design of plum trees, Shino ware, late 1500s. 1967.38. https://clevelandart.org/art/1967.38

Margate band: J. M. W. Turner, *Margate*, about 1822, watercolour, Yale Center for British Art, Paul Mellon
Collection, public domain (via Wikimedia Commons:
https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Margate_-_Google_Art_Project.jpg), cropped.

To swap in her own photographs: shoot each pot on a plain dark or grey backdrop, cut it out (or ask
for a matching backdrop at #25201B), save as WebP at 600 and 1200 px wide (the hero piece at 900 and
about 1160), and replace the files in `assets/work/` and the caption text.
