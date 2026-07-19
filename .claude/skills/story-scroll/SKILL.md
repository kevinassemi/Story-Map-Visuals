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

**Canonical working reference:** the reference implementation bundled with this skill
— a complete, production-quality story site. **Copy it and adapt** rather than
rebuilding from scratch. `index.html` is the engine (~1,300 lines, zero deps, works
from file://); `story-data.js` is all content; `media/` holds exhibits.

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
4. **Real basemaps only** (when the backdrop is geography). Esri World_Imagery export
   at the EXACT bbox your linear lon/lat→px projection assumes — see
   `~/.claude/skills/story-map/reference/basemap.md` for the fetch recipe. Never
   AI-generate a map.
5. **Media exhibits with graceful fallback.** Kinds: `image`, `video`, `audio`,
   `ba` (before/after clip-path slider), `chat` (typed message bubbles). A missing
   file renders a labeled dashed "EVIDENCE SLOT" placeholder naming the expected
   path — the site never looks broken.
6. **Charts are data, not markup.** `chart: {title, rows:[{l,v,d,c}], note}` rendered
   to inline SVG horizontal bars with direct value labels + a hidden `<table>` twin
   toggle for accessibility. Ranges stay ranges; never fabricate midpoints.
7. **Data integrity for serious/legal content.** Verbatim quotes over paraphrase;
   cite a source chip on every panel; label uncorroborated claims in the copy itself
   ("per X's account, not yet independently corroborated").

## The visual editor (#edit) — what makes this skill different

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

## Build checklist

1. Copy the reference folder; rename; clear `media/`; reset `story-data.js` chapters.
2. Fetch the real basemap at the exact projection bbox (or stand up the 3D scene).
3. Draft chapters from the user's material — real numbers, cited sources, verbatim
   quotes; mark unverified claims as such in the copy.
4. Wire real media into `media/` (web-size images ~1800px; H.264/AAC video; note any
   file that needs consent/legal review before publication).
5. Verify end-to-end in a real browser: camera math at several scroll positions,
   media loads, editor round-trip (edit → draft → save → reload), empty-save guard.
   Headless Chrome (`--headless=new --dump-dom`, injected self-test that writes
   results into `document.title`) verifies when no interactive browser is available.
6. Deliver with a README covering: how to view, how to edit (#edit), backup/restore,
   and any publication cautions (legal review for sensitive exhibits; large media
   vs. host file-size limits — e.g., Cloudflare Pages 25MB/file).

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
