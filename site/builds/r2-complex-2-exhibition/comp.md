# comp.md: sample content, wiring still needed, picture credits

## From the brief (real, marked `data-source="user"`)
- Title, subtitle and period 1830–1860; The Harbour Gallery, Plymouth; 14 March – 6 September.
- Prices: adults £12, concessions £8, under-18s free, members free.

## Sample content (replace before launch; marked `data-sample` in the HTML)
- Opening hours: Mon closed; Tue, Wed, Fri, Sat, Sun 10:00–17:00; Thu 10:00–20:00. The booking form
  also refuses Mondays, so change both together.
- Access: step-free entrance and lift, seats and folding stools to borrow, large-print labels,
  assistance dogs welcome.
- Year of the run: the date picker assumes 2027 (min 2027-03-14, max 2027-09-06). The year is not in
  the page copy, but the browser's native date field shows it once a visitor picks a day. Confirm it.
- "Members, please bring your card to the desk." (members policy assumed)

## Wiring still needed
- Ticketing endpoint (`<!-- NEEDS: ticketing endpoint -->` above `form#book`). The brief asked for a
  placeholder ticket link "clearly marked"; under the skill's floor the action is instead a working
  comp form: it validates quantities, date (in range, not a Monday) and email, shows a live total,
  and ends on a confirmation ("Your visit is booked … Your tickets are on their way to …"). Nothing is
  sent yet (a 600 ms "Reserving…" pending state stands in for the request). Swap the submit handler for the gallery's ticketing provider, or point the header and hero
  "Book tickets" links at it.
- No street address, phone or email were supplied, so none are shown. Add them to the footer.

## Pictures (all The Metropolitan Museum of Art, Open Access, public domain / CC0; checked via
## The Met API `isPublicDomain: true`; saved locally in assets/ as WebP)
1. Utagawa Hiroshige, Naruto Whirlpool, Awa Province, c. 1853. JP1198. https://www.metmuseum.org/art/collection/search/53783
   (hero and work; `naruto-aizuri-*` is a blue-only treatment made for this site, labelled on the page)
2. Katsushika Hokusai, Under the Wave off Kanagawa, c. 1830–32. JP1847. https://www.metmuseum.org/art/collection/search/45434
   (`pull-1` is a key-block separation and `pull-2` the key block plus the pale colours, both computed
   from the photograph for this site and labelled on the page as a simplified sequence)
3. Katsushika Hokusai, Noboto at Shimōsa, 1832–33. JP2920. https://www.metmuseum.org/art/collection/search/55739
4. Utagawa Hiroshige, Kuwana: Seven-Ri Ferry at the Port, c. 1833–34. JP1491. https://www.metmuseum.org/art/collection/search/55587
5. Utagawa Kuniyoshi, Calming the Stormy Sea at Tsunoda, 1835–36. JP2860. https://www.metmuseum.org/art/collection/search/45287
   (`nichiren-detail-*`, a crop of the waves, decorates the ticket stub)
6. Utagawa Hiroshige, The Sea at Miura in Sagami Province, 1858. JP1186. https://www.metmuseum.org/art/collection/search/55096
7. Utagawa Hiroshige, The Whirlpools of Awa, 1857 (triptych). JP2834a–c. https://www.metmuseum.org/art/collection/search/45025

## Third-party code
- Lenis 1.3.30 (MIT), pinned: unpkg.com/lenis@1.3.30/dist/lenis.min.js and lenis.css.
- Google Fonts: Shippori Mincho B1 600, Zen Kaku Gothic New 400/500 (SIL OFL).

## Dates
- Naruto Whirlpool is dated "c. 1853" as on The Met's record (JP1198). The series ran 1853–56 and
  some sources date this sheet 1855; the curator should confirm.
- The Sea at Miura is "dated 1858" (The Met: 1858, Ansei 5, 4th month, a censor-seal date). The series
  is usually said to have been published in 1859; the page avoids claiming either way.
