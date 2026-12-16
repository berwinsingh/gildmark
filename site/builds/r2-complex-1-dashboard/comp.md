# Tallyline Overview: what is sample and what still needs wiring

The page is a comp: every number is generated sample data, labelled once in the UI ("Sample data.
Quarry is a generated workspace…"). Nothing here is a real customer figure.

## Sample content (replace with real data)
- `data.js`: the whole data layer. Daily active users, signups, activations, 4-week retention, session
  medians and 24 event series are generated from a fixed seed per workspace, 720 days ending 15 Dec 2026.
  Replace `TallyData.overview()`, `cohorts()` and `funnel()` with calls to the real query API; the UI
  only reads the shapes those functions return.
- Workspace names "Quarry web", "Quarry iOS", "Quarry Android" and their platforms.
- Event names (`session_started`, `report_shared`, …) and their categories.
- The chart annotations ("Release 4.2" on 2 Dec 2026, "US holiday" on 26 Nov 2026) and the product version "Tallyline 4.2" in the footer.
- The install snippets in the empty state (web `@tallyline/browser`, iOS `import Tallyline`, Android
  `com.tallyline.Tallyline`, keys `tl_pub_quarry_*`): use the real SDK names and each workspace's real
  public key. The page says the key shown is a sample.
- Error copy: "timed out after 30 seconds" should come from the real error.
- The tally mark in the logo spot is a stand-in mark drawn for the comp, not a supplied logo.

## Wiring still needed
- <!-- NEEDS: query API --> KPIs, chart, events, funnels and cohorts from the backend, with real
  loading, empty and error states driven by responses instead of `?state=`.
- <!-- NEEDS: settings endpoint --> Settings "Save changes" updates the page in memory (workspace
  name, week start for Retention cohorts) and confirms in place; time zone and the "active" definition
  are confirmed as applying from the next daily rebuild. Nothing persists across reloads.
- Workspace switching re-renders from the sample generator; wire to the real project list.
- "Check for events" in the empty state reloads into the sample data; wire to a real poll.
- Export CSV (in the Top events and All events headers) builds the file in the browser from the
  current table (filters and sort applied).
  It works as is; with real data it may need a server export for large ranges.
- The "Preview state" control and `?state=loading|empty|error` exist for reviewing the states; drop
  them (or hide them behind a staff flag) in production.

- `index.html` carries a no-JavaScript fallback (static line, first 8 events) written from `data.js`
  by a one-off script; regenerate it, or drop it, when the data layer is real.

## Picture credits
None: an operate page; the chart is the visual. No photos or third-party images are used.
Fonts: Hanken Grotesk and JetBrains Mono from Google Fonts (SIL Open Font License).
