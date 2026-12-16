<p align="center"><img src="assets/logo.png" width="96" alt="Gildmark"></p>

<h1 align="center">Gildmark</h1>

<p align="center">A Claude Code skill that designs and builds websites that look made by a good human studio, not by AI.</p>

<p align="center"><a href="https://berwinsingh.github.io/gildmark/">The register of pages it has built</a></p>

---

Ask an AI model for a landing page and you get the same page every time: a purple gradient, an icon
grid, three invented stats, testimonial cards. Ask it to avoid those and you get the newer default:
Fraunces on cream, a green button, a hairline list beside every heading, and "photos coming soon".

Gildmark makes the model work like a studio instead. It plans before it draws, builds around one real
picture, spends motion in one place, and then checks the result with scripts and a reviewer that
hasn't seen its reasoning.

A gildmark is a maker's mark, gilded: the stamp that says a thing was made by hand, and finished
with care.

## What it does

| Phase | What happens |
| --- | --- |
| Brief | Asks once for what it can't infer, including **a website you love**, which it studies before designing. Your facts go in `.gildmark/brief.md`. |
| Shape | Visitor's job, page mode, sections, real copy first, one big contrast, the hero picture and the signature moment. |
| Directions | Three directions that differ in type, palette, layout and motion. You pick; if nobody can, it builds the bolder one. |
| Hero | The hero alone, built around a real picture (yours, or open-licence art and photos of the subject, credited), then screenshotted and critiqued. |
| Build | The rest of the page, with composition moves that break the house layout. Every action reaches a real end state. |
| Motion | One authored moment the subject owns, with reduced-motion and no-script versions. Optional ready-made effects (Lenis, Atropos, ShaderGradient, Three.js), version-pinned. |
| Review | Scanner, screenshots at seven widths, a 24-point score from a fresh reviewer sub-agent that is shown your recent builds, fix rounds, and the build recorded in history. |

## The checks

Most of what makes a page look AI-made can be caught mechanically, so Gildmark doesn't leave it to taste.

- **`slopscan.py`**: about 50 rules in two tiers.
  - **Floor** (must be fixed):
    - invented stats and testimonials;
    - placeholder wording like "coming soon" or "this demo";
    - dead actions;
    - purple gradients, glows, `transition: all`;
    - missing focus styles;
    - a repeated recent build.
  - **Reflex** (fix, or keep with a reason): eyebrow labels, mono as costume, straight quotes in headings, pill chips on a square design, rotated stamps, and more.
- **`shoot.mjs`**: renders the page in headless Chrome at 320 to 1920 pixels wide and fails on any of these:
  - horizontal overflow;
  - content still hidden after scrolling;
  - text over busy picture detail;
  - a hero picture whose ground almost matches the page;
  - tap targets under 24px;
  - fonts that never loaded;
  - content that disappears with JavaScript off;
  - scrolling that differs from the plan;
  - a marketing page with no real picture.
- **`config.py`**: layered config, a WCAG contrast check, and a **build history** that rejects a new build reusing a recent build's display face or background colour. This keeps your sites from converging on one look.

## Install

Claude Code, as a plugin:

```
/plugin marketplace add berwinsingh/gildmark
/plugin install gildmark@gildmark
```

Or copy `skills/gildmark` to `~/.claude/skills/gildmark`.

Requirements: Python 3.9+, Node 18+, and Chrome, Edge or Chromium for screenshots (set `CHROME_PATH`
if it is not in the usual place). No packages to install.

## Use

```
/gildmark                         build or design a page (the default)
/gildmark review <page or URL>    score and diagnose, no edits
/gildmark treat <page>            keep the content, replace the look
/gildmark init                    write a project config
bolder / quieter / warmer ...   steer the current design
```

Or just ask: "design a landing page for my bakery", "make this not look AI-made".

## Configure

Settings merge in layers: the skill's defaults, then `~/.gildmark/config.json` (yours, for every project),
then `<project>/.gildmark/config.json`. `config.py show --project .` prints the result, and every knob is
documented in [`config/schema.json`](skills/gildmark/config/schema.json). The ones people change most:

| Key | What it does |
| --- | --- |
| `brand.*` | Fonts, colours, logo, voice, must-use and never-use. Treated as fixed truth. |
| `gates.*` | Stop for your approval at the brief, the direction pick and the hero. |
| `imagery.source` | `commons` (default: open-licence photos and art, credited), `user`, `generate`, `placeholder`. |
| `copy.missing_facts` | `sample` (default: believable sample content, listed in `comp.md`) or `slot` (visible marked gaps for a live site waiting on facts). |
| `motion.*` | Number of moments, effects allowed, 3D, smooth scrolling. |
| `dials.*` | Density, variance and motion, 1 to 10. |
| `review.*` | Pass score, widths, rounds, and how many recent builds to keep distinct from. |
| `waivers` | Keep a reflex finding on purpose, with a reason. |

## How well it works

Six test topics (two easy, two medium, two complex) were built by sub-agents using only the skill and
a short brief. A judge with no context then scored them out of 10, harshly:

- **5 to 7.** The floor held on every site.
- **The three best** used real public-domain art for the hero.
- **The failures** were sameness across builds, safe direction picks, and placeholder text on every page.

Version 1.0 is the response: the build history, the bolder default, comp mode, the real-picture rule, a
reviewer that sees past builds, and new scanner rules, each with a test that fails when its rule is
broken.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Design reports (a page Gildmark built that still looks AI-made,
with screenshots) are as valuable as code.

## Licence

MIT licensed.
