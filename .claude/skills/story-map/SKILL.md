---
name: story-map
description: >-
  Build a cinematic, narrated STORY MAP with data visualizations — an AUTOPLAY flyover
  experience over a map (a timeline player, not scroll-paced), revealing
  chapter-by-chapter dashboards, charts, infographics, and optional voiceover, compiled
  to self-contained HTML you can host anywhere. Use this when someone wants to turn a report, white paper, dataset, campaign,
  itinerary, or narrative into an animated map-based story with metrics — e.g. "make a
  story map about X with these numbers over this map", "turn this document into an
  interactive map story", "a flyover with charts at each stop". Produces one .html file
  (and a fast multi-file folder) ready for Cloudflare Pages / GitHub Pages / any static host.
---

# Story Map

A guide to building a new story map in **this repo**. You (Claude) will gather a brief,
scaffold a story folder, author the chapters + charts against the engine, add a **real**
basemap (never AI-generated — see Guardrails), and optionally wire up voiceover, background
music, source-linked cards, an admin edit mode, or extra interactivity, then build, preview,
and deploy. See `reference/process-diagram.svg` for a visual overview of this whole flow.

Read `reference/data-model.md` (the engine API + story structure) and
`reference/chart-recipes.md` (data-viz patterns) **before writing `story.jsx`**. The
example at `stories/water-abundance/` is the canonical, working template — copy it and adapt.

Rules shared with the scroll mode live in `../story-common/reference/` — basemap sourcing
(`basemap.md`, incl. the **hybrid-aerial default**), chart honesty (`chart-honesty.md`),
the owner editing contract (`editing-contract.md`), media exhibits (`media-exhibits.md`),
data integrity (`data-integrity.md`), and hosting (`deploy.md`). This file keeps only what
is flyover-specific; when you add a new rule, decide deliberately whether it's common or
mode-specific and put it there (see `SKILLS.md` at the repo root).

## 0. Which mode? (offer the choice when ambiguous)

This platform has two story modes. If the request doesn't clearly pick one, ask — one
question, two options — before building anything:

- **story-map** (this skill) — an autoplay cinematic **flyover**: a timeline player with
  narration/music support that tours the chapters itself (the viewer can seek via the
  rail, but the story drives the pace).
- **story-scroll** — a **scroll-paced website**: the reader's scroll drives the camera and
  reveals, and the owner maintains content through a built-in `#edit` visual editor.

Rough tie-breakers: "video-like / plays itself / narrated tour" → story-map;
"website / reader controls the pace / I'll edit it myself later" → story-scroll.

## 1. Gather the brief (ask only what's missing)

Pin down, in one short exchange — skip any question the user has already answered:

- **Subject & audience** — what story, for whom, and the single takeaway.
- **The map** — what geography/space. The basemap must be **real, georeferenced imagery** —
  never an AI-generated or stylized image. Default to the **hybrid aerial** look (imagery +
  labeled reference layer) unless the story draws its own dense labels;
  `../story-common/reference/basemap.md` has the free, no-API-key exact-bbox fetch recipe
  that lines up pixel-for-pixel with your vector overlays.
- **Stops / chapters** — the ordered places or beats the camera visits (5–12 works well). Each
  stop has a location on the map and a point to make.
- **The data** — the specific metrics/numbers per chapter, and what charts/diagrams should
  visualize them (bar comparison, trend line, before/after, head-to-head table, etc.). Get real
  figures; note ranges as ranges — this is what the dashboards visualize, never invent precise
  values. **Do they already have a spreadsheet** (`.xlsx`/`.csv`)? If so, read it directly (the
  `xlsx` skill can help) instead of asking them to retype numbers.
- **A narrative source?** — a document or website(s) of theirs the story should draw from? If
  so, plan to cite it: give each chapter's dashboard a "Source →" link/button to that
  document/site so every claim is one click from its origin. See
  `reference/optional-features.md` → *Source-linked cards*.
- **Interactive?** — the default (clickable chapter rail + clickable map pins that jump to a
  chapter) is already interactive. Ask if they want more: a toggle that swaps a chart's
  dataset, a scenario slider, expandable detail cards. See `reference/optional-features.md` →
  *Interactive elements*.
- **Voiceover?** — optional. If yes: **preview voices before generating anything.** Pull 3–5
  preset-voice samples (free — these are existing preview clips, not new generations) and send
  them to the user to pick from, *then* generate the real narration in that voice. Never
  generate a full narration set on a guessed voice — redoing it costs real credits. Full
  workflow and model choice in `reference/optional-features.md` → *Voiceover*.
- **Background music?** — ask which of three: (a) a light procedural ambient bed (no external
  asset, no licensing question, no generation cost — snippet in
  `reference/optional-features.md` → *Music*), (b) a track the user uploads themselves, or
  (c) none. Don't silently default to either silence or AI-generated music — see Guardrails.
- **Admin edit mode?** — a password-gated mode that lets the user tweak card text/details later
  without touching code, persisted to their browser. Optional — worth it for a story they'll
  iterate on after launch, skip for a one-off. Pattern in `reference/optional-features.md` →
  *Admin edit mode*.
- **Branding** — title, the start-screen copy, and an optional call-to-action "ticket" (label + URL).

If the request is vague, ask 2–3 sharp questions covering the ones above that matter most, then proceed.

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
- **A `Narrator`** (optional voiceover) — copy the example's Narrator verbatim if you want audio; it already handles iOS unlock, the mute button, and Web-Audio playback. Provide one `NARRATION` entry per chapter pointing at `audio/narration-<id>.wav` (the build maps it to your `.mp3`). **Segment ids must match `\w+`** — letters, digits, underscore only, no hyphens — the build's substitution regex won't match a hyphenated id and will silently leave a broken path in the output. Generate the actual clips only after the user has picked a voice from previews (`reference/optional-features.md` → *Voiceover*).
- **An `AmbientScore`** (optional background music) and/or an **admin edit mode** — both fully optional; patterns and copy-paste code in `reference/optional-features.md`.
- **A `ChapterRail`** and the **`StartControl`** (copy from the example — `StartControl` exposes the "start from the beginning" hook the start screen uses).

Keep the animation vocabulary: fade/scale sprites in with `Easing.easeOutCubic(clamp(localTime/dur,0,1))`, drive the camera with a parabolic zoom between `chapters[i].camera`, and animate flows with SVG `stroke-dashoffset`.

## 4. Charts & data viz

Build charts as **inline SVG** (crisp, self-contained, animatable) following the patterns
in `reference/chart-recipes.md`, honoring the shared honesty/legibility rules in
`../story-common/reference/chart-honesty.md`: a small validated palette, direct value
labels, a hidden `<table>` twin for accessibility, ordinal ramps for magnitude, ranges
presented honestly (count-up the low bound, high bound as static text; never a fabricated
midpoint), and all animation on the story clock. KPI count-ups run on first view via
`requestAnimationFrame`.

## 5. Assets

- `assets/basemap.jpg` — **real, georeferenced imagery only** (see
  `../story-common/reference/basemap.md` for the exact-bbox fetch recipe and the
  hybrid-aerial default). Any resolution; it streams separately in the multi-file build.
- `assets/audio/narration-<id>.mp3` — optional, one per chapter id in `NARRATION`. Preview
  voices with the user before generating (`reference/optional-features.md`); encode to mono
  ~64 kbps MP3. Ids: letters/digits/underscore only, no hyphens.
- `assets/audio/<name>.mp3` — optional user-supplied background music, if they'd rather upload
  their own track than use the procedural score or go without.

## 6. Build, preview, deploy

```bash
npm install
node build/build.mjs <name>     # -> dist/<name>.html (single) and dist/<name>/ (folder)
npm run serve                   # preview at http://localhost:8080/<name>.html
```

Then **verify** before shipping: open it, confirm no console errors, that "Begin with sound"
starts narration, charts render, the camera flies between chapters, and it works at a phone
viewport (portrait shows the rotate hint; controls are big). Deploy the `dist/<name>/` folder
or the single `.html` to any static host (see `../story-common/reference/deploy.md`).

## Guardrails

- **Real basemap, always** — never generate a synthetic/AI basemap image. Source real
  satellite/aerial imagery (or a real scan/photo the user supplies) and fetch it at the *exact*
  bounding box your projection formula uses, so vector overlays (outlines, pins, routes) align
  pixel-for-pixel with real terrain. An AI-generated "map-like" image has no coordinate reality
  behind it, so overlays won't line up with it and it will read as fake. See
  `../story-common/reference/basemap.md`.
- **No AI music for standalone use, by default** — before using any music-generation tool,
  check whether it's restricted to a different pipeline (e.g. "game generation only"); several
  are. When in doubt, default to the procedural Web Audio approach in
  `reference/optional-features.md` — no licensing question, no per-generation cost, no
  dependency on an external asset. But treat that procedural score as an unverified rough draft,
  not a safe default — you cannot hear it, and a first attempt at exactly this pattern shipped
  fine (no errors) and still came back rejected as unpleasant to actually listen to. Say so to
  the user up front, and remove it cleanly (not just mute it) if asked.
- **Voice: preview before you generate** — never generate a full narration set on a voice you
  haven't confirmed with the user. Sampling existing preset previews is free; regenerating nine
  chapters of narration in the wrong voice is not. See `reference/optional-features.md`.
- **Data integrity** — use the source's real numbers; ranges stay ranges; label any editorial
  index as such; never invent precise figures. Full shared rules (verbatim quotes, on-panel
  citations, uncorroborated-claim labeling): `../story-common/reference/data-integrity.md`.
- **Accessibility & contrast** — every chart gets direct labels + a table twin; respect `prefers-reduced-motion`.
- **Mobile first-tap** — browsers block audio until one user gesture; that's what the start screen is. Don't promise "auto sound" without a tap.
- **Self-contained** — no external network calls at runtime; inline or co-locate every asset so
  the page works offline and on strict hosts (`../story-common/reference/deploy.md`).
- **Reuse the engine** — don't fork `engine/animations.jsx` per story; it's generic. Put everything story-specific in `stories/<name>/`.
