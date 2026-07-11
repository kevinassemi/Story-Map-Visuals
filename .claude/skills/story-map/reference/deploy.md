# Build & deploy

## Build

```bash
npm install
node build/build.mjs <story>          # both outputs
node build/build.mjs <story> --single # just dist/<story>.html
node build/build.mjs <story> --multi  # just dist/<story>/ (folder)
npm run serve                         # preview dist/ at http://localhost:8080
```

- **Single file** `dist/<story>.html` — everything inlined (fonts, React, basemap, audio). One
  file to upload; simplest to move around; a bit larger (~2–3 MB) so first load is a few seconds.
- **Multi-file** `dist/<story>/` — `index.html` (~0.5 MB) + `basemap.jpg` + `audio/`. The basemap
  streams and audio loads on demand, so first paint is much faster. Upload the whole folder.

## Host it (any static host)

**Cloudflare Pages (no CLI):** dashboard → **Workers & Pages** → **Create** → **Pages** tab →
**Upload assets** → drag the `dist/<story>/` folder (or the single `.html`) → **Create project** →
**Deploy**. You get `https://<project>.pages.dev`. To update: same project → **Create deployment**
→ re-upload.

**GitHub Pages:** commit `dist/<story>/` (or copy to `/docs`) and enable Pages on that path, or use
an action that runs `npm run build` and publishes `dist/`.

**Netlify / S3 / any server:** publish the folder; no server-side code is needed.

## iPhone fullscreen note

Apple only allows true fullscreen for `<video>`, so the in-page "Begin" fullscreen request is a
no-op in iPhone Safari (it works on desktop, Android, and iPad). For a genuinely chrome-free
iPhone experience, use **Add to Home Screen** (Safari share sheet). To make that launch polished,
add to the page `<meta name="apple-mobile-web-app-capable" content="yes">` and a
`<link rel="apple-touch-icon" ...>` — a good enhancement to fold into the build if you need it.

## Verify before shipping

Open the built page and confirm: no console errors; "Begin with sound" starts narration and the
story from the top; charts render with labels; the camera flies between chapters; at a phone
viewport the controls are large and the rotate hint shows in portrait; and every reload starts at
the beginning. Driving it headless (Playwright) and asserting zero `pageerror`/console-error is a
good CI gate.
