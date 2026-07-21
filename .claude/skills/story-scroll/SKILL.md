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
and adapt** rather than rebuilding from scratch. `index.html` is the engine (~1,470
lines, zero deps, works from file://); `story-data.js` is all content (replace the dummy
chapters); `media/` holds exhibits. The **depth-scroll 3D reference** lives beside it at
`reference/engine-3d/` (needs any localhost server — ES modules don't load from
file://).

**Schema versions:** the vendored engine speaks the v1 schema (`cam{x,y,s}` map camera)
**plus the v2 upgrades ported into it**: `charts[]` with `type: bar|line|donut|bignum`
(legacy single `chart` still renders and is migrated by the editor), `gallery` and
`youtube` media kinds, and an optional `gate.editPass` soft gate. The **v2 lineage**
(Kevin's deployed recharge-3d build) additionally has the video-scrub backdrop (`vt`
stop seconds), free card `pos{x,y}%` + `w`, per-chapter + gate `links[]`, and a `hud`
corner title. Prefer v2 field shapes for new fields; full unification is specced in
`docs/story-schema.md` — don't invent a third shape.

## Architecture (from the reference implementation)

1. **Data/engine split.** ALL content lives in `story-data.js` as
   `window.STORY_DATA = { gate, pins, lines, chapters }`. The engine (`index.html`)
   renders it. The visual editor rewrites only the data file. Never bake content
   into the engine.
2. **Chapters array is the single source of truth.** Each chapter (v1):
   `{ key, short, kicker, when, tl, cam:{x,y,s}, align, accent, title, lede, paras[],
   quote, kpis[], events[], media[], chart, sources[], ctas[], pin }`. Scroll order =
   array order; the top timeline strip positions dots by `tl` (date fraction) so
   visual order and true chronology can differ honestly.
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
5. **Media exhibits with graceful fallback.** Seven kinds: `image`, `gallery`
   (multi-photo, ‹ › wrap-around cycling with per-photo captions + n/total counter),
   `video`, `youtube` (click-to-load: local poster/placeholder until the reader
   presses play, then a youtube-nocookie iframe), `audio`, `ba` (before/after
   clip-path slider), `chat` (typed message bubbles). A missing file renders a
   labeled dashed "EVIDENCE SLOT" placeholder naming the expected path — the site
   never looks broken. Shared kinds list, file prep, and consent/size cautions:
   `../story-common/reference/media-exhibits.md`.
6. **Charts are data, not markup.** `charts: [{type:'bar'|'line'|'donut'|'bignum',
   title, rows|value, note}]` rendered as data-driven inline SVG with direct value
   labels + a hidden `<table>` twin toggle for accessibility (legacy single
   `chart:{title,rows,note}` still renders as bars). Entrance tweens latch and never
   replay on scroll-back. Ranges stay ranges; never fabricate midpoints. Full shared
   rules: `../story-common/reference/chart-honesty.md`.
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
  events, media (all seven kinds), charts of every type, sources (URL → clickable
  chip), CTAs. The charts and CTAs lists are always present — a chapter born without
  either can gain them in the panel (the old v1 gap is fixed; opening a legacy
  single-`chart` chapter migrates it to `charts[]` on the next save).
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

## Backdrop modes — 2D map · scrubbed video · live 3D · depth-scroll

Four proven/agreed backdrop modes (per `docs/platform-requirements.md`). The vendored
engine at `reference/engine/` implements mode 1; modes 2–3 have working reference
implementations in Kevin's recharge-3d project (live:
`https://kevin-water.kevin-d72.workers.dev/recharge-3d` — a v2 evolution of this same
engine/editor lineage); mode 4 is the agreed extension of mode 3.

**1. 2D map camera** (default) — everything above.

**2. Scrubbed flyover video** — scroll drives `video.currentTime` over a pre-rendered
3D (or filmed) flyover; the flight **pauses at each stop** while that chapter's card
shows. Chapters carry `vt` (stop time in seconds) instead of `cam`. Hard-won rules
from the live build — violating any one silently breaks scrubbing:
- **All-intra encode** (`ffmpeg … -c:v libx264 -crf 22 -g 1 -pix_fmt yuv420p
  -movflags +faststart -an`) or seeks stutter.
- **Serve with HTTP Range support** — without it Chrome reports readyState 4 but every
  `currentTime` seek clamps to 0.
- **Blob-preload the whole video** then play from memory (zero mid-flight network
  ranges); fall back to streaming; warm the decoder inside the Begin click's gesture
  (some mobile Safaris otherwise hold the poster forever).
- **Chase loop with a seek guard**: rAF eases `chaseTime += (target-chase)*min(1,dt*7)`;
  assign `currentTime` only when `!video.seeking` and the delta exceeds ~0.02s; on
  `'seeked'`, immediately re-chase.
- **Bump a `?v=` cache-buster** on the `<video>` src whenever the file is re-encoded,
  or stale caches splice old/new bytes and stall.
- Hosting: big video goes to object storage (e.g. R2) behind a Range-supporting proxy —
  static-asset hosts cap file size (25 MB on CF Pages/Workers assets).

**3. Live three.js scene** — scroll dollies a real 3D camera. For this skill's
single-file philosophy default to **Three.js vanilla** (module import from a local
vendored copy; no CDN at runtime on strict hosts); R3F/drei (`ScrollControls`/
`useScroll`) when the project is already React; Spline embeds only for decorative
elements. The proven camera pattern (recharge-3d's procedural predecessor): **two
CatmullRom curves — one for camera position, one for lookAt target — both sampled by
eased scroll progress**:

```js
const posCurve = new THREE.CatmullRomCurve3([...stations]);   // where the camera rides
const tgtCurve = new THREE.CatmullRomCurve3([...aimPoints]);  // what it looks at
// inside step(): p = chapterProgress() / (chapters.length - 1)  (0..1, eased per leg)
camera.position.copy(posCurve.getPointAt(smoothP));
camera.lookAt(tgtCurve.getPointAt(smoothP));
renderer.render(scene, camera);        // same rAF loop, same smoothed p as the cards
```

Chapter `cam` gains `z` (and optional `lookAt`); the editor's "where the map flies"
becomes "where the camera flies" with the same live preview.

**4. Depth-scroll 3D timeline** (the z-dimension mode) — a story that travels
**through depth** rather than across a surface: chapters are **stations laid out along
the z axis** (a literal 3D timeline), and scrolling dollies the camera along the
station path. Design rules:
- Build it as mode 3 with the position curve running station-to-station in depth;
  chapter `tl` doubles as position along the path, so the top timeline strip stays
  honest (progress = path progress).
- Depth cues carry the effect: fog (`scene.fog`) or DoF so upcoming stations resolve
  as you approach; passed stations dim behind. Scale/parallax > lateral slides
  ("travel through depth, not across layers" — see the scroll-feel section).
- Cards either stay screen-space at stops (default, most legible) or anchor to their
  station in 3D (project the station to screen each frame and position the card there;
  clamp to viewport, fade by distance).
- Reduced-motion: snap between stations (no dolly), full-opacity cards.

## 3D interactions — scroll-spin objects & image portals

**Scroll-spin**: selected objects rotate as the reader scrolls — on the story clock,
never wall-clock, so scrubbing back unwinds the spin. Give chapters an optional
`spin: [{ object, axis:'y', turns:1, from:<p>, to:<p> }]` list; each frame:
`obj.rotation[axis] = turns*2*Math.PI * ease(clamp((p-from)/(to-from),0,1))`. A full
360 inspection of a product/exhibit = `turns:1` across its chapter's span. Under
`prefers-reduced-motion`, set the final rotation and skip the tween.

**`from`/`to` are in chapter-index units** — the same continuous chapter index `p`
that drives the camera (0 = first chapter, N−1 = last), *not* a normalized 0–1.
Default is the owning chapter's span (the reference engine seeds `i−0.55 … i+0.55`).
Decision recorded in `docs/story-schema.md` §9.12; keep engine, skill and schema
on this one unit.

**Image portals**: a selectable object or framed image that the reader clicks (or
scrolls through) to **zoom into a new scene** — map → interior, video act → live 3D,
scene → sub-story. Zero-dep recipe that holds up on mobile:
1. Raycast clicks (`THREE.Raycaster` on pointerup; enlarge the hit target for touch);
   hovered/portal objects get an affordance (rim glow, cursor, label).
2. On trigger, **dolly the camera to fill the frame with the portal surface** (ease
   ~0.8s), then **crossfade** (opacity on a full-viewport quad or canvas) into the new
   scene/backdrop and swap the active chapter set. A render-target portal (the new
   scene visible *inside* the frame pre-click) is the deluxe version — only where perf
   budget allows; the dolly+crossfade reads nearly as well at a fraction of the cost.
3. **Always reversible**: a fixed "← back" affordance (and scroll-up past the portal
   chapter) reverses the transition; browser Back should work too (pushState per scene).
4. Schema: `portal: { object, trigger:'click'|'scroll', target:'<storyKey>' }` on the
   chapter; stories as named members of one collection (below) — fold into the
   step-2 story-as-data schema.
5. Scroll-through portals (no click) must announce themselves ("keep scrolling to
   enter…") — an unannounced scene swap mid-scroll reads as a glitch.

**Multi-story sites & branching timelines.** One site can hold **several stories** —
scroll stories and/or story-map flyovers — with one designated main timeline:

- Schema shape: `window.STORY_DATA = { start:'main', stories: { main:{…}, <key>:{…} } }`
  where each story keeps its own `chapters` (and its own backdrop mode — a branch
  target can be a story-map flyover inside a scroll site). v1 single-story files are
  the degenerate case; the engine should accept both.
- **Branches are marked detours off the main timeline**: a main chapter carries
  `branches: [{ target:'<storyKey>', label, marker:{ kind:'person'|'event'|'place',
  name, img? } }]`. In the scene, the marker is a demarked person/event/object (same
  affordance language as portals: rim glow, label chip); on the timeline strip it
  renders as a **fork node** hanging off the main rail at that chapter's `tl`, with a
  visited state once taken.
- **Detour semantics — the contract**: entering a branch SAVES the reader's exact
  main-timeline position; finishing the branch (or hitting the always-visible
  "← back to the main story" affordance) restores it exactly — the reader resumes
  where they left off, never at the top. Ending a branch story auto-returns (with a
  brief "returning to the main timeline…" beat, reversing the portal transition).
- **Orientation is mandatory**: a breadcrumb/level chip ("Main story → The 1994
  detour") whenever the reader is off the main line; `pushState` per story so browser
  Back exits the branch before it exits the site.
- Editor: adding a branch = pick target story (or create new), set marker kind/name,
  done — the fork node and scene marker render from data. Deleting a story that other
  branches target must warn, not orphan.

**Verifying 3D work**: the Claude three.js devtools plugin (`threejs-devtools` MCP)
bridges into the live page — `scene_tree`/`find_objects` to assert the scene graph,
`set_camera` + `take_screenshot`/`annotated_screenshot` to check framing,
`perf_monitor`/`memory_stats` for budget, `gltf_to_r3f` for model conversion. In
embedded panes where rAF is frozen, drive the engine's step function directly and use
the canvas-shot pattern (seek/step → draw to canvas → POST to the dev server → read
the image).

**Model pipeline**: author → decimate (<100K polys) → bake textures → export GLB →
`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`
→ target <5MB. Load with a progress indicator, behind the start gate so the "Begin"
click covers the load.

**3D anti-patterns (enforce):**
- ❌ 3D for 3D's sake — if a photo tells it better, use the photo. The map mode IS
  the default; 3D must earn its place.
- ❌ Desktop-only 3D — test mobile; reduce pixel ratio (`renderer.setPixelRatio(
  Math.min(devicePixelRatio, 2))`), lower quality tiers, and provide a static-image
  fallback (render one frame offline) for low-end devices and `prefers-reduced-motion`.
- ❌ No loading state — a black canvas reads as broken; always progress + skeleton.
- ❌ Portals without a way back, or scroll-triggered swaps with no warning.

## Award-tier scroll feel (studied from Lusion's Oryzo AI, July 2026)

Patterns distilled from [oryzo.ai](https://oryzo.ai) (Lusion, Awwwards Site of the
Month Apr 2026 — note the apex domain only; `www.` does not resolve) and Lusion's
own engineering note
[WebGL-Scroll-Sync](https://github.com/lusionltd/WebGL-Scroll-Sync). Adopt these
inside this skill's zero-dep, single-file philosophy:

> **Sourcing (re-checked 2026-07-20).** Pattern 1 is quoted from Lusion's own
> repo and is verbatim-accurate. Pattern 5 is confirmed by Lusion's project page
> (a self-initiated satirical launch for a cork coaster, carried across site +
> GitHub + Product Hunt + socials). Patterns 2–4 are **our reading of the site,
> not Lusion-documented** — treat them as house recommendations, not citations.
> Lusion's BTS series is 7 parts but **only parts 1–3 are published**; parts 4–7
> (the WebGL/Three.js internals) are not up yet, so nobody outside the studio has
> the implementation detail. Their published craft notes are summarised below.

**1. Scroll↔rAF desync is THE core problem to design around.** Native scrolling runs
off the rAF thread; a `position:fixed` canvas that reads `window.scrollY` each frame
drifts behind the DOM during fast scrolls (worst on mobile). Three fixes, in order of
preference for this engine:
- **(a) Virtual scroll.** A spacer div sets page height; one smoothed scroll value
  drives EVERYTHING (backdrop camera AND card positions). The iron rule: never mix
  native `scrollY` reads into a smoothed pipeline — one element on raw scroll + one
  on smoothed scroll = visible seam. **Note: the vendored engine does NOT do this** —
  it uses (c)+smoothing: cards ride native scroll, only the backdrop camera is
  smoothed. That's a legitimate combination *because the backdrop is a lagging
  camera, not position-locked content*; if you ever smooth card positions too, go
  full (a) — half-smoothed cards are the seam the iron rule forbids.
- **(b) Lusion's no-scroll-jack alternative** (use when cards must stay native-scroll
  for accessibility): make the canvas `position:absolute`, offset it to `scrollY`
  every rAF so between-frame scrolls carry the canvas *with* the page — drift becomes
  edge-clipping, then mask the clipping with **~25% vertical overscan** (render extra
  pixels top/bottom) or a framebuffer edge-fade. Their tradeoff rule: "drifting is
  visually disturbing but clipping isn't."
- **(c) Bare minimum:** read `scrollY` exactly once per rAF tick and derive every
  reveal/camera value from that single read — never inside scroll handlers.

**2. Weight beats motion.** Oryzo's hero reads as physical inertia rather than lerp.
*(Our inference from watching it — Lusion has not published their easing; the
constants below are ours.)* **Not implemented in either reference engine** — both
still use `cur += (target-cur)*0.09`; `grep -E "stiffness|damping" reference/engine*`
returns nothing. Treat this as an available upgrade, not a description of the
shipped code. For premium feel, upgrade key motions (hero object, camera dolly)
from that lerp to a critically-damped spring:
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
product launch — spec tables, benchmarks, a "model card". Lusion carried the same
bit across the site, a GitHub repo, a Product Hunt listing and social — the
transferable lesson: pick one presentation grammar (product launch, evidence file,
field report) and execute every section in it, *including the channels around it*;
the coherence itself reads as production value.

### What Lusion actually published (BTS parts 2–3) — sourced craft notes

Their own write-ups, worth more than reverse-engineering guesses:

- **Design serves content.** ≤4 colours (cream, near-black, muted olive, orange)
  and as few typefaces as possible, explicitly so the UI does not compete with the
  renders: *"design cannot constantly ask for attention. Its job is to support the
  content, not compete with it."* Their words for the rule this skill already
  enforces on charts and cards.
- **Believable environment beats abstraction.** They embedded the product in a
  furnished desk scene rather than a minimal void — the "hero scene as workspace"
  is what makes a launch page feel narrative instead of templated.
- **Offline-render fidelity via Gaussian splats, on a budget.** They preserved
  Houdini + Redshift renders in WebGL as splats — **78,233 on desktop, 44,683 on
  mobile**, and *only for props and reflections*, not the whole scene. A hybrid
  scene, not a splat scene. That budget is a useful order-of-magnitude anchor if a
  story ever wants baked photoreal 3D.
- **Do not capture along your camera spline.** Rendering the splat source along the
  exact website camera path produced too many near-identical frames under eased
  motion; standard hemispherical/spherical camera placement worked better. Directly
  relevant to `reference/engine-3d/`, which drives a CatmullRom camera spline: the
  capture rig and the playback rig are different problems.
- **Warp texture density toward the focus.** On the desk surface the centre ~50% of
  the area carries ~90% of the texture detail — spend resolution where the camera
  actually dwells.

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
