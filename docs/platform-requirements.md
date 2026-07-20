# Platform requirements (from Kevin, July 2026)

Captured decisions for the story-platform build. Source of truth for scope; update via PR.

## Product shape

- One platform, **two story modes**, chosen at creation time:
  1. **story-map** — cinematic map flyover (this repo's current engine)
  2. **story-scroll** — scrolling story (imported from the local `story-scroll` skill)
- Shared enhancements (editing, charts, media, deploy) must land once and serve both modes.

## Backdrop modes for story-scroll (added 2026-07-20, Kevin)

The scroll story's backdrop is one of, chosen per story (and mixable via portals, below):

1. **2D map camera** — the vendored reference engine (pan/zoom over real imagery).
2. **Scrubbed flyover video** — scroll drives `video.currentTime` over a pre-rendered
   (3D or filmed) flyover; the flight pauses at stops. Proven live at
   kevin-water…workers.dev/recharge-3d (all-intra encode + HTTP Range + blob-preload
   are hard requirements — see the story-scroll skill's video-scrub section).
3. **Live three.js scene** — scroll dollies a real 3D camera through the scene.
4. **Depth-scroll 3D timeline** (new): scroll travels the **z dimension** — a 3D
   timeline through space, chapters as stations in depth along a camera path.

## 3D interactions (added 2026-07-20, Kevin)

- **Scroll-spin objects**: selected scene objects rotate/spin (up to 360°+) driven by
  scroll progress — never wall-clock (story-clock rule applies to 3D).
- **Portal transitions**: a selectable object/image that, on click (or scroll-through),
  zooms the camera into it and crossfades into a **new scene** ("image portal") — e.g.
  map → interior, video act → live 3D, scene → sub-story. Must be reversible (back out).
- **Multi-story sites with branching timelines** (added 2026-07-20, Kevin): one site
  can hold **multiple scrolling stories and/or story maps**. The main 3D scroll
  timeline can expose **side branches** — detours demarked by a person, event, or
  object marker — that the reader takes mid-scroll, experiences (itself a scroll
  story or a story-map flyover), and is **returned to the main timeline exactly where
  they left off**. Timeline UI shows branch forks at their positions + visited state;
  the reader always knows which level they're on (breadcrumb), and browser Back works.
- **Tooling**: the Claude three.js devtools plugin (threejs-devtools MCP: scene tree,
  camera set, screenshots, perf) is the verification/authoring bridge for 3D work in
  both modes; the water worker already ships three.js in production (360° video sphere
  in timemachine.html) — patterns shared with the Landmap GIS surface.
- Device tiering, reduced-motion fallback, and a static-image fallback remain
  mandatory for every 3D/video backdrop.

## Basemap

- **Default: start with a hybrid aerial map** (real satellite/aerial imagery + labeled
  reference layer), per the local story-map skill's rule.
- **Edit mode must allow switching to a simpler map base** (e.g. the clean vector
  political style used by `stories/hormuz-pipelines`) after creation.
- Basemap remains real/georeferenced in all styles — never AI-generated imagery.

## Editing (after creation)

- Password-gated edit mode, per story:
  - card text **and numbers** (stats, chart rows)
  - camera/timing (Director: dwell, transition, zoom-out — already built)
  - basemap style switch (hybrid aerial ⇄ simpler base)
- Edits persist in-browser AND export as JSON so they can be committed back into
  the story source ("editing after created", not per-browser only).

## Content blocks per chapter

- Charts: built-in declarative types (bars, dumbbell, line/price, donut, KPI tiles)
  **plus animated d3.js charts** driven by the story clock (no wall-clock).
- **Photos**: single or multi-photo click-through gallery.
- **Video**: local video files; **YouTube embeds** (click-to-load so pages stay
  self-contained offline) — matching the story-scroll skill/repo patterns.

## Skills

- Repo `.claude/skills/` is canonical (see SKILLS.md); local copies sync via
  `tools/sync-skills.ps1|sh`.
- Unify `story-map` + `story-scroll` around a shared `story-common` core; mode
  entries stay thin. Import of the local skills is pending (they exist only on
  Kevin's PC; awaiting zip upload / Drive drop / local sync push).

## Sequencing (agreed)

1. Skill import + unification (blocked on local skill folders reaching the repo)
2. Structured review of the unified skills/platform plan
3. Story-as-data schema + engine story-kit (the "step 2" build), folding in the
   15 verified findings from the July 2026 code review
