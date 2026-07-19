# Platform requirements (from Kevin, July 2026)

Captured decisions for the story-platform build. Source of truth for scope; update via PR.

## Product shape

- One platform, **two story modes**, chosen at creation time:
  1. **story-map** — cinematic map flyover (this repo's current engine)
  2. **story-scroll** — scrolling story (imported from the local `story-scroll` skill)
- Shared enhancements (editing, charts, media, deploy) must land once and serve both modes.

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
