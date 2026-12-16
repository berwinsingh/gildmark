# Build: stacks, performance, metadata

## Stacks (config `stack`)
- `html` / empty folder: `index.html`, `styles.css`, optional `main.js` in `output_dir`. No build step.
- `tailwind`: put the seven colour tokens, fonts, radii and spacing in the theme (`@theme` in Tailwind 4,
  or `theme.extend` in a v3 config) as CSS variables; components use the token utilities
  (`bg-bg`, `text-ink`, `bg-accent`), never raw palette classes (`bg-indigo-600`) or arbitrary values
  (`mt-[13px]`). Reduced motion with `motion-reduce:` / `motion-safe:` variants.
- `react` / `next`: tokens in a global CSS file (`:root`), components in the project's existing pattern
  (CSS modules, Tailwind or styled). `next/font` to self-host Google fonts. Real `<button>`/`<a>`/`<Link>`.
  Motion: CSS first; the Motion library for springs/layout only (`useReducedMotion`).
- `vue` / `svelte` / `astro`: tokens in a global stylesheet; scoped styles use only `var(--token)`;
  Astro pages ship zero JS unless the moment needs it (`client:visible`).
- Existing project: follow its components, naming and lint rules; add tokens next to the existing ones.

Run slopscan on the source folder (it reads .jsx/.tsx/.vue/.svelte/.astro) and shoot on the running dev
server URL (`node shoot.mjs http://localhost:5173/ ...`) or the built `index.html`.

## Fonts
- Google Fonts css2 URLs list axes alphabetically and values ascending:
  `family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600` (wrong order returns a 400).
- Only the weights used; `display=swap`; preconnect to fonts.gstatic.com.
- Self-host (woff2 + `@font-face` + `font-display: swap`) when the project is offline, privacy-sensitive,
  or a framework offers it (`next/font`, `@fontsource/*` if already installed). Preload the display face.

## Performance
- Hero image: `fetchpriority="high"`, explicit size, no lazy-loading; everything below: `loading="lazy"`.
- No layout shift: sizes on media, `font-display: swap` with a metric-similar fallback.
- JS only for the moment and real interactions; no animation library for what CSS can do.
- Keep the first screen's CSS small; no unused framework CSS shipped to a static page.

## Metadata and finish
- Specific `<title>` (what + where/who) and `<meta name="description">`.
- Open Graph: `og:title`, `og:description`, `og:image` (1200x630, made from the hero, not a stock image).
- Favicon (SVG from the logo or a mark from the direction), `theme-color` meta from `--bg`.
- `<html lang>` from `copy.language`; `color-scheme` meta/CSS matching `theme`.
- Landmarks: `header`, `nav`, `main`, `footer`; one `h1`; headings in order; skip link.
