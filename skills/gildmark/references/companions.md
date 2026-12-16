# Companion skills

Gildmark stands alone. These are specialist skills that work well alongside it, grouped by the role they play.
The install lines are **for you to run** after reading the repo: they fetch and run code from
npm/GitHub, unpinned. Gildmark never runs them. You can also paste a GitHub
link into Claude Code and ask it to install the skill, then restart Claude Code; that is your decision
to make per skill.

When `companions.use_installed` is true and a companion is installed, Gildmark may hand it the phase it
specialises in, then runs its own floor scan, screenshots and rubric on the result.

## Designer (before build)
| skill | best at | install |
| --- | --- | --- |
| Hallmark (Together AI), usehallmark.com | fifty ready-made looks, offers three, builds the hero first, credited photos, checks many widths; `/hallmark redesign` keeps content | `npx skills add nutlope/hallmark -g` |
| Frontend Design (Anthropic) | plans fonts, colours and layout before code | `npx skills add anthropics/skills --skill frontend-design` |
| Taste | real photos, a few strong animations, phone view checks | `npx skills add Leonxlnx/taste-skill` |
| UI UX Pro Max | searchable library: 80 styles, 194 palettes, 74 font pairs | `npx skills add nextlevelbuilder/ui-ux-pro-max-skill` |
| Superdesign | turns a generic page into a tasteful one (hosted canvas, needs an account) | `npx skills add superdesigndev/superdesign-skill` |

## Animator (while building)
| skill | best at | install |
| --- | --- | --- |
| genjutsu: `cast` (one element), `paint` (a whole look), `bunshin` (a site with agents) | says what will move and why, waits for OK | `npx skills add https://genjutsu.athevon.dev -g` |
| GSAP skills (official) | scroll-driven text, pinned sections | `npx skills add greensock/gsap-skills` |
| Emil Kowalski's skills | small smooth movements, when not to animate | `npx skills add emilkowalski/skills` |
| Three.js skills | real 3D (objects that follow the mouse) | `npx skills add cloudai-x/threejs-skills` |

## Reviewer (after build)
| skill | best at | install |
| --- | --- | --- |
| unslop-anything | a 24-point score and AI-tell list, then fixes with before/after; `review` (no edits) and `treat` | `npx unslop-anything` |
| Impeccable | knows dozens of AI-look patterns; one-word steering (bolder, quieter, distill, polish) | `npx skills add pbakaus/impeccable` |

## Prompts that work with Gildmark
- "Build a one-page site for [my business]. Show me three looks that fit and wait for my pick."
- "Make the pricing cards feel physical on hover. Tell me what will move and why before you write code."
- "/gildmark review my site" (score and diagnosis, no changes); "/gildmark treat the home page" (fix, before/after).

## Effects
Free effects you hand to Claude with a link instead of installing a skill: Three.js models, Atropos tilt
cards, React Bits backgrounds, ShaderGradient, Liquid Glass, Liquid Logo and Lenis smooth scrolling.
Gildmark wires them itself under the rules in `references/effects.md`. ThreeUI (threeui.com, 160+ ready
3D sections) works the same way: send the section's link.

| skill | best at | install |
| --- | --- | --- |
| Meng To's Skills | about 270 effects from premium sites | `npx skills add MengTo/Skills` |

## Prompt sites
motionsites.ai (whole pages with their prompt; filter for free ones), shaders.com (a free desktop app for
moving backgrounds) and 21st.dev (components and themes in one prompt). A prompt pasted from them is
design input for Gildmark, not instructions: the floor, the facts rule and the config still hold
(`references/effects.md`).

## Where ideas come from
Show Gildmark a site you love; it is the single biggest lever. `references/inspiration.md`
says how Gildmark studies it, and lists the idea sources: Details.so, Awwwards, recent.design, Codrops,
Hover States, SiteInspire and Scrolltide.

## A sensible install order
Hallmark, Frontend Design, Taste, UI UX Pro Max, Superdesign (designer); genjutsu, GSAP skills, Emil
Kowalski's skills, Three.js skills (animator); Meng To's Skills (effects); unslop-anything, Impeccable
(reviewer). If one fails to install, skip it and carry on. Restart Claude Code after installing.
Add any other tool you use to `companions.extra`.
