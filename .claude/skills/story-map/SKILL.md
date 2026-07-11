---
name: story-map
description: >-
  Build a cinematic, narrated STORY MAP with data visualizations — a scrollytelling /
  flyover experience over a map, revealing chapter-by-chapter dashboards, charts,
  infographics, and optional voiceover, compiled to self-contained HTML you can host
  anywhere. Use this when someone wants to turn a report, white paper, dataset, campaign,
  itinerary, or narrative into an animated map-based story with metrics — e.g. "make a
  story map about X with these numbers over this map", "turn this document into an
  interactive map story", "a flyover with charts at each stop". Produces one .html file
  (and a fast multi-file folder) ready for Cloudflare Pages / GitHub Pages / any static host.
---

# Story Map

A guide to building a new story map in **this repo**. You (Claude) will gather a brief,
scaffold a story folder, author the chapters + charts against the engine, add a basemap
(and optional narration), then build, preview, and deploy.

Read `reference/data-model.md` (the engine API + story structure) and
`reference/chart-recipes.md` (data-viz patterns) **before writing `story.jsx`**. The
example at `stories/water-abundance/` is the canonical, working template — copy it and adapt.

## 1. Gather the brief (ask only what's missing)

Pin down, in one short exchange:

- **Subject & audience** — what story, for whom, and the single takeaway.
- **The map** — what geography/space, and a **basemap image** (satellite, terrain, stylized, floor plan, board — anything). If none is supplied, propose one and note it must be provided or generated as `assets/basemap.jpg`.
- **Stops / chapters** — the ordered places or beats the camera visits (5–12 works well). Each stop has a location on the map and a point to make.
- **The data** — the specific metrics/numbers per chapter. Get real figures; note ranges as ranges. This is what the dashboards visualize — do not invent precise values.
- **Voiceover?** — optional. If yes, one short narration line per chapter (audio is generated/recorded separately as `assets/audio/narration-<id>.mp3`).
- **Branding** — title, the start-screen copy, and an optional call-to-action "ticket" (label + URL).

If the request is vague, ask 2–3 sharp questions, then proceed.

## 2. Scaffold the story

```bash
cp -r stories/water-abundance stories/<name>
# then replace assets/basemap.jpg, edit config.json, and rewrite story.jsx
```

Edit `stories/<name>/config.json`: `title`, `appGlobal` (the global your `story.jsx`
attaches, e.g. `MyStoryApp`), `persistKey` (must match the `<Stage persistKey>` you set),
`background`, the `gate` copy, and an optional `ticket` (omit the whole key for no CTA).

## 3. Author `story.jsx`

`story.jsx` renders one `<Stage>` (from the engine) containing your layers. It must end
with `window.<appGlobal> = <YourApp>`. The **first line** of the example destructures the
engine globals — keep it:

```js
const { Stage, Sprite, useSprite, useTime, useTimeline, Easing, interpolate, animate, clamp } = window;
```

Structure a story as (see `reference/data-model.md` for full API):

- **A `chapters`/`CH` array** — the single source of truth: `{ key, title, arrive (seconds), camera {x,y,scale}, ... }`. Everything (camera, rail, narration timing) keys off it.
- **A `WorldLayer`** — the map: an `<image href="ca-basemap.jpg">` (the build rewrites this to your basemap) inside a `<g>` you pan/zoom via a per-time transform (the "flyover"). Add feature layers (routes, pins, regions) as SVG that fade/animate in by chapter.
- **An `OverlayLayer`** — screen-space HUD + the per-chapter **dashboards** (KPI tiles, charts, infographics). Time-slice them with `<Sprite start={} end={}>` so each appears at its chapter.
- **A `Narrator`** (optional voiceover) — copy the example's Narrator verbatim if you want audio; it already handles iOS unlock, the mute button, and Web-Audio playback. Provide one `NARRATION` entry per chapter pointing at `audio/narration-<id>.wav` (the build maps it to your `.mp3`).
- **A `ChapterRail`** and the **`StartControl`** (copy from the example — `StartControl` exposes the "start from the beginning" hook the start screen uses).

Keep the animation vocabulary: fade/scale sprites in with `Easing.easeOutCubic(clamp(localTime/dur,0,1))`, drive the camera with a parabolic zoom between `chapters[i].camera`, and animate flows with SVG `stroke-dashoffset`.

## 4. Charts & data viz

Build charts as **inline SVG** (crisp, self-contained, animatable) following
`reference/chart-recipes.md`. Honor the data-viz rules there: a small validated palette,
direct value labels, a hidden `<table>` twin for accessibility, ordinal ramps for magnitude,
and **present ranges honestly** (count-up the low bound, keep the high bound as static text;
never fabricate a midpoint). KPI count-ups run on first view via `requestAnimationFrame`.

## 5. Assets

- `assets/basemap.jpg` — the map image (any resolution; it streams separately in the multi-file build).
- `assets/audio/narration-<id>.mp3` — optional, one per chapter id in `NARRATION`. Generate TTS or record; encode to mono ~64 kbps MP3.

## 6. Build, preview, deploy

```bash
npm install
node build/build.mjs <name>     # -> dist/<name>.html (single) and dist/<name>/ (folder)
npm run serve                   # preview at http://localhost:8080/<name>.html
```

Then **verify** before shipping: open it, confirm no console errors, that "Begin with sound"
starts narration, charts render, the camera flies between chapters, and it works at a phone
viewport (portrait shows the rotate hint; controls are big). Deploy the `dist/<name>/` folder
or the single `.html` to any static host (see `reference/deploy.md`).

## Guardrails

- **Data integrity** — use the source's real numbers; ranges stay ranges; label any editorial index as such. Never invent precise figures.
- **Accessibility & contrast** — every chart gets direct labels + a table twin; respect `prefers-reduced-motion`.
- **Mobile first-tap** — browsers block audio until one user gesture; that's what the start screen is. Don't promise "auto sound" without a tap.
- **Self-contained** — no external network calls at runtime; inline or co-locate every asset so the page works offline and on strict hosts.
- **Reuse the engine** — don't fork `engine/animations.jsx` per story; it's generic. Put everything story-specific in `stories/<name>/`.
