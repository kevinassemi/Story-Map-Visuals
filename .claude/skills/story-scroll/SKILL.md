---
name: story-scroll
description: "Build a cinematic SCROLL-DRIVEN story website — chapters fly over a real map (or 3D scene) as the reader scrolls, with evidence dashboards, media exhibits (audio/video/photos/before-after sliders/chat bubbles), a built-in no-code visual editor (#edit), and optional Three.js/R3F 3D backdrops. Use when someone wants a scrollytelling site, advocacy/story site, evidence timeline site, 'story map I can edit myself', or scroll-driven 3D experience. Unlike /story-map (autoplay timeline player), this produces a scroll-paced website with a live visual editor the owner maintains without code. Triggers: story-scroll, scrollytelling site, scroll story, editable story site, advocacy site with timeline, scroll-driven 3D."
---

# Story Scroll

Build a scroll-driven cinematic story website: full-viewport backdrop (real satellite
map or 3D scene) that flies between chapters as the reader scrolls, with per-chapter
info cards carrying narrative, KPI tiles, timelines, charts, media exhibits, and source
citations — plus a **built-in visual editor** so the owner edits everything (text,
photos, video, links, order, map targets, cover page) with zero code.

Rules shared with the flyover mode live in `../story-common/reference/` — basemap
sourcing (`basemap.md`, incl. the **hybrid-aerial default**), chart honesty
(`chart-honesty.md`), the owner editing contract (`editing-contract.md`), media exhibits
(`media-exhibits.md`), data integrity (`data-integrity.md`), and hosting (`deploy.md`).
This file keeps only what is scroll-specific; when you add a new rule, decide
deliberately whether it's common or mode-specific and put it there (see `SKILLS.md` at
the repo root).

## Which mode? (offer the choice when ambiguous)

This platform has two story modes. If the request doesn't clearly pick one, ask — one
question, two options — before building anything:

- **story-scroll** (this skill) — a **scroll-paced website**: the reader's scroll drives
  the camera and reveals, and the owner maintains content through the built-in `#edit`
  visual editor.
- **story-map** — an autoplay cinematic **flyover**: a timeline player with
  narration/music support that tours the chapters itself (the viewer can seek via the
  rail, but the story drives the pace).

Rough tie-breakers: "website / reader controls the pace / I'll edit it myself later" →
story-scroll; "video-like / plays itself / narrated tour" → story-map.

**Canonical working reference:** the engine vendored at `reference/engine/` in this
skill — a complete, production-quality story site with dummy template content. **Copy it
and adapt** rather than rebuilding from scratch. `index.html` is the engine (~1,300
lines, zero deps, works from file://); `story-data.js` is all content (replace the dummy
chapters); `media/` holds exhibits.

## Architecture (from the reference implementation)

1. **Data/engine split.** ALL content lives in `story-data.js` as
   `window.STORY_DATA = { gate, pins, lines, chapters }`. The engine (`index.html`)
   renders it. The visual editor rewrites only the data file. Never bake content
   into the engine.
2. **Chapters array is the single source of truth.** Each chapter:
   `{ key, short, kicker, when, tl, cam:{x,y,s}, align, title, lede, paras[], quote,
   kpis[], events[], media[], chart, sources[], ctas[], pin }`. Scroll order = array
   order; the top timeline strip positions dots by `tl` (date fraction) so visual
   order and true chronology can differ honestly.
3. **Camera engine.** Each chapter has `cam {x,y,scale}` in backdrop coordinates.
   Scroll progress maps piecewise-linearly across per-section anchor points →
   continuous chapter index p → camera interpolation with parabolic zoom-out on long
   pans (`s = exp(lerp(log s0, log s1, t)) / (1 + dist·4t(1-t))`), smoothed each rAF
   frame (`cur += (target-cur)*0.09`), **cover-clamped** so the backdrop never shows
   edges (`s = max(s, vw/W, vh/H)`, translation clamped). Apply once synchronously at
   boot + a scroll-event fallback guarded by a rafAlive flag (environments without rAF).
4. **Real basemaps only** (when the backdrop is geography), **hybrid aerial by
   default**: Esri World_Imagery export at the EXACT bbox your linear lon/lat→px
   projection assumes — fetch recipe + the hybrid/simpler-base rule in
   `../story-common/reference/basemap.md`. Never AI-generate a map.
5. **Media exhibits with graceful fallback.** Kinds: `image`, `video`, `audio`,
   `ba` (before/after clip-path slider), `chat` (typed message bubbles). A missing
   file renders a labeled dashed "EVIDENCE SLOT" placeholder naming the expected
   path — the site never looks broken. Shared kinds list, file prep, and
   consent/size cautions: `../story-common/reference/media-exhibits.md`.
6. **Charts are data, not markup.** `chart: {title, rows:[{l,v,d,c}], note}` rendered
   to inline SVG horizontal bars with direct value labels + a hidden `<table>` twin
   toggle for accessibility. Ranges stay ranges; never fabricate midpoints. Full
   shared rules: `../story-common/reference/chart-honesty.md`.
7. **Data integrity for serious/legal content.** Verbatim quotes over paraphrase;
   cite a source chip on every panel; label uncorroborated claims in the copy itself
   ("per X's account, not yet independently corroborated"). Full shared rules:
   `../story-common/reference/data-integrity.md`.

## The visual editor (#edit) — what makes this skill different

The owner-editing *contract* (what must be editable, gating, draft→publish, the
empty-payload guard) is shared across modes: `../story-common/reference/editing-contract.md`.
This section is the scroll-mode implementation of it.

Owner opens `index.html#edit` (or clicks the floating ✏️ pencil, which renders only on
file:// / localhost — auto-hidden on public deploys). Implement ALL of:

- **Per-chapter side panel**: every field editable, HTML allowed in text (links =
  `<a href target=_blank>`), list editors (add/remove/reorder) for paras, KPIs,
  events, media, chart bars, sources (URL → clickable chip), CTAs.
- **Add / delete / reorder info boxes**: ✚ inserts after current; 🗑 deletes; ↑/↓ on
  each card swap order — **remap any global pin/line chapter indices on every
  insert/delete/swap** (this is the classic bug; see `shiftPinCh`/`edSwapPinCh`).
- **"Where the map flies" control**: place dropdown (jump to named pins), exact
  lat/lon inputs, zoom slider, 🎯 preview — the backdrop flies live as the owner
  drags; optional labeled marker dropped at the chapter's cam target.
- **Cover/title editor**: kicker, title (`<em>` = accent italics), subtitle,
  provenance line, button text, and **background photo/video with opacity slider**
  (object-fit cover, muted+loop for video, vignette ::after for text legibility,
  reuse the element on opacity change so video doesn't restart).
- **Dockable/draggable panel**: dock left/right or free-drag by the header; default
  to the side opposite the card being edited; persist position.
- **Draft → publish flow**: every change re-renders live and auto-saves to
  localStorage (`#edit` mode only — visitors never see drafts). 💾 Save writes
  `story-data.js` via File System Access API (download fallback).
  **Empty-payload guard is mandatory**: refuse to write if the serialized story is
  empty/short — a page error must never wipe the data file. Keep a
  `story-data.backup.js` beside it, and make the engine fail soft (console message,
  not white screen) if the data file is missing.
- **Media picking that actually copies files**: file picker → sanitize name → copy
  into `media/` via `showDirectoryPicker({mode:'readwrite'})` (one-time folder link),
  set `src` automatically. Fallback: fill the name and tell the owner to copy the file.

## Optional 3D backdrop mode (merged from the 3d-web-experience skill)

When the story calls for a 3D scene instead of (or over) the map — a building
walkthrough, terrain flyover, product story, exploded machine:

**Stack selection**
| Tool | Best for | Curve |
|---|---|---|
| Spline embed | quick decorative 3D element | Low |
| React Three Fiber + drei | React app, complex scene | Medium |
| Three.js vanilla | this engine's zero-dep single-file style | High |
| Babylon.js | game-grade interaction | High |

For this skill's single-file, no-build philosophy, default to **Three.js vanilla**
(one `<script type="module">` import from a local vendored copy — keep the
self-contained rule; no CDN at runtime on strict hosts).

**Scroll-driven 3D pattern** — reuse the SAME chapter-progress math: feed the
continuous chapter index `p` into the 3D camera instead of (or alongside) the 2D
transform:

```js
// inside step(): p = chapterProgress(); cam = cameraAt(p)
threeCamera.position.lerp(new THREE.Vector3(cam.x, cam.y, cam.z), smooth?0.09:1);
threeCamera.lookAt(target);           // or rotate model: model.rotation.y = p * Math.PI/4
renderer.render(scene, threeCamera);  // render inside the same rAF loop
```

Chapter `cam` gains a `z` (and optional `lookAt`) when in 3D mode; the editor's
"where the map flies" section becomes "where the camera flies" with the same live
preview. (R3F equivalent: `ScrollControls`/`useScroll` from drei; GSAP ScrollTrigger
`scrub:true` onto `camera.position` also works if the project already uses GSAP.)

**Model pipeline**: author → decimate (<100K polys) → bake textures → export GLB →
`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`
→ target <5MB. Load with a progress indicator (three.js `LoadingManager`;
R3F `useProgress` + `<Html center>`), behind the start gate so the "Begin" click
covers the load.

**3D anti-patterns (enforce):**
- ❌ 3D for 3D's sake — if a photo tells it better, use the photo. The map mode IS
  the default; 3D must earn its place.
- ❌ Desktop-only 3D — test mobile; reduce pixel ratio (`renderer.setPixelRatio(
  Math.min(devicePixelRatio, 2))`), lower quality tiers, and provide a static-image
  fallback (render one frame server-side/offline) for low-end devices and
  `prefers-reduced-motion`.
- ❌ No loading state — a black canvas reads as broken; always progress + skeleton.

## Award-tier scroll feel (studied from Lusion's Oryzo AI, July 2026)

Patterns distilled from [oryzo.ai](https://oryzo.ai) (Lusion; Awwwards Site of the
Month Apr 2026 + Developer Award) and Lusion's own engineering note
[WebGL-Scroll-Sync](https://github.com/lusionltd/WebGL-Scroll-Sync). Adopt these
inside this skill's zero-dep, single-file philosophy:

**1. Scroll↔rAF desync is THE core problem to design around.** Native scrolling runs
off the rAF thread; a `position:fixed` canvas that reads `window.scrollY` each frame
drifts behind the DOM during fast scrolls (worst on mobile). Three fixes, in order of
preference for this engine:
- **(a) Virtual scroll — what this engine already does.** A spacer div sets page
  height; one smoothed scroll value drives EVERYTHING (backdrop camera AND card
  positions). The iron rule: never mix native `scrollY` reads into a smoothed
  pipeline — one element on raw scroll + one on smoothed scroll = visible seam.
- **(b) Lusion's no-scroll-jack alternative** (use when cards must stay native-scroll
  for accessibility): make the canvas `position:absolute`, offset it to `scrollY`
  every rAF so between-frame scrolls carry the canvas *with* the page — drift becomes
  edge-clipping, then mask the clipping with **~25% vertical overscan** (render extra
  pixels top/bottom) or a framebuffer edge-fade. Their tradeoff rule: "drifting is
  visually disturbing but clipping isn't."
- **(c) Bare minimum:** read `scrollY` exactly once per rAF tick and derive every
  reveal/camera value from that single read — never inside scroll handlers.

**2. Weight beats motion.** Oryzo's hero moves with physical inertia, not lerp. For
premium feel, upgrade key motions (hero object, camera dolly) from
`cur += (target-cur)*0.09` to a critically-damped spring:
```js
vel += (target - cur) * stiffness;   // ~0.08
vel *= damping;                      // ~0.82
cur += vel;                          // overshoots slightly, settles like mass
```
Keep plain lerp for UI chrome; springs are for things that should feel heavy. Under
`prefers-reduced-motion`, snap (`cur = target`) and skip inertia entirely.

**3. Travel through depth, not across layers.** Oryzo's scroll dollies the camera
through true Z-depth toward/around ONE persistent hero object — not sliding 2D
layers past each other. Map-mode equivalent: exaggerate the zoom component of
chapter-to-chapter camera moves relative to pan (zoom reads as depth); 3D-mode:
prefer dolly + slight FOV compression over lateral slides.

**4. One-hero continuity.** A single continuously-present subject (the map, one 3D
object) that every chapter re-frames, re-lights, and re-scales is the glue that makes
a scroll story feel like one cinematic shot instead of a slideshow. Resist adding a
second hero; add angles on the first.

**5. Commit to the bit.** Oryzo sells a cork coaster with the full grammar of an AI
product launch — spec tables, benchmarks, a "model card". The transferable lesson:
pick one presentation grammar (product launch, evidence file, field report) and
execute every section in it; the coherence itself reads as production value.

## Build checklist

1. Copy `reference/engine/`; rename; create an empty `media/`; replace the dummy
   `story-data.js` chapters with the real story.
2. Fetch the real basemap at the exact projection bbox (or stand up the 3D scene).
3. Draft chapters from the user's material — real numbers, cited sources, verbatim
   quotes; mark unverified claims as such in the copy.
4. Wire real media into `media/` (web-size images ~1800px; H.264/AAC video; note any
   file that needs consent/legal review before publication).
5. Verify end-to-end in a real browser: camera math at several scroll positions,
   **fast-flick scroll on a phone (watch for canvas/DOM drift or edge clipping —
   see the scroll-sync section)**,
   media loads, editor round-trip (edit → draft → save → reload), empty-save guard.
   Headless Chrome (`--headless=new --dump-dom`, injected self-test that writes
   results into `document.title`) verifies when no interactive browser is available.
6. Deliver with a README covering: how to view, how to edit (#edit), backup/restore,
   and any publication cautions (legal review for sensitive exhibits; large media
   vs. host file-size limits — e.g., Cloudflare Pages 25MB/file). Hosting options +
   ship-verification: `../story-common/reference/deploy.md`.

## Gotchas learned in production

- `scroll-behavior:smooth` + `scrollTo({behavior:'auto'})` still animates (auto defers
  to CSS); use `behavior:'instant'` in tests.
- Editor panel state (`edCur`) must be remapped on add/delete/reorder or the panel
  edits the wrong chapter.
- Media elements need user-gesture-safe design: `preload="metadata"` for audio,
  `preload="none"` for big video; test with a real click.
- A save can fire while the page is in an errored state → **always** gate writes on
  payload sanity (length + marker + chapters.length > 0).
- The floating ✏️ pencil must be gated to file://+localhost, or the public site
  exposes an edit affordance (harmless but unprofessional).
- Filename mismatches are the #1 owner error: the pick-and-copy flow exists so names
  always match; if the owner copies manually, names must match exactly.
