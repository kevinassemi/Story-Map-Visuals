# Hosting & shipping (both modes)

Mode-specific build commands live in each mode's own docs (story-map: `SKILL.md` § 6 —
`node build/build.mjs <story>`; story-scroll: no build — the folder *is* the site).
Everything below applies to whatever those produce: a static folder or a single `.html`.

## Self-contained rule

No external network calls at runtime — inline or co-locate every asset (fonts, scripts,
imagery, audio) so the page works offline, from `file://`, and on strict hosts. The one
sanctioned exception: **YouTube embeds are click-to-load** — a local poster/placeholder
until the reader clicks, so the page stays self-contained until an explicit action.

## Host it (any static host)

**Cloudflare Pages (no CLI):** dashboard → **Workers & Pages** → **Create** → **Pages** tab →
**Upload assets** → drag the story folder (or the single `.html`) → **Create project** →
**Deploy**. You get `https://<project>.pages.dev`. To update: same project → **Create
deployment** → re-upload. **File-size limit: 25 MB per file** — large video exhibits need
compressing or external hosting (see `media-exhibits.md`).

**GitHub Pages:** commit the output folder (or copy to `/docs`) and enable Pages on that
path, or publish `dist/` from an action.

**Netlify / S3 / any server:** publish the folder; no server-side code is needed.

## iPhone fullscreen note

Apple only allows true fullscreen for `<video>`, so an in-page "Begin" fullscreen request is
a no-op in iPhone Safari (it works on desktop, Android, and iPad). For a genuinely
chrome-free iPhone experience, use **Add to Home Screen** (Safari share sheet). To make that
launch polished, add `<meta name="apple-mobile-web-app-capable" content="yes">` and a
`<link rel="apple-touch-icon" ...>`.

## Verify before shipping (both modes)

Open the built page in a real browser and confirm: **zero console errors**; the start gate
works (audio actually starts after the tap — browsers block audio until one user gesture);
charts render with labels; every media exhibit loads (or shows its labeled placeholder,
never a broken element); and it behaves at a phone viewport (large controls; portrait
handled). Each mode's SKILL.md adds its own checks on top (story-map: camera flight,
restart-from-beginning; story-scroll: fast-flick scroll sync, editor round-trip,
empty-save guard).

Headless verification when no interactive browser is available: drive it with Playwright
(or `--headless=new --dump-dom` with an injected self-test writing results into
`document.title`) and assert zero `pageerror`/console-error — a good CI gate.
