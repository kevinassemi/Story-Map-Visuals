# Session handoff — remote (claude.ai) → local Claude Code

Written 2026-07-19 by the remote session that built the Hormuz story map, the Director
panel, the skills-parity tooling, and ran the platform code review. Local sessions:
read this first; chat context does NOT transfer.

## Where things stand

- **`stories/hormuz-pipelines/`** — "Pipelines, Not Chokepoints" story (9 chapters,
  vector Natural Earth basemap, June-2025 price-shock chart) + **Director EDIT panel**
  (dwell / transition / zoom-out sliders, persisted per-browser).
  Build: `node build/build.mjs hormuz-pipelines` → `dist/`.
- **Skills**: `.claude/skills/story-map/` (repo original) and `.claude/skills/story-scroll/`
  (imported from Kevin's PC, sanitized — no personal paths). Repo is **canonical**;
  see `SKILLS.md` + `tools/sync-skills.ps1|sh` (status / pull / push).
- **Docs**: `docs/platform-requirements.md` = agreed product decisions (dual-mode
  create flow, hybrid-aerial default basemap with edit-mode switch to simpler base,
  content editing incl. numbers, d3 animated charts, photo galleries, video/YouTube).
- **Branch state**: PR #1 merged into `main` (04c5127); stale branches
  `claude/oil-pipeline-story-map-f03j6l` and `claude/story-platform-clean` deleted
  from origin (2026-07-20, local session).

## Open work, in agreed order

1. ~~**Finish skills unification**~~ **DONE 2026-07-20 (local session)**:
   `.claude/skills/story-common/reference/` now holds the shared rules (basemap +
   hybrid-aerial default, chart-honesty, editing-contract, media-exhibits,
   data-integrity, deploy); both SKILL.md files point at it and carry the mode-picker
   rule; the scroll engine is vendored at `.claude/skills/story-scroll/reference/engine/`
   (sanitized `index.html` + dummy-content `story-data.js` template, SF-Bay demo
   geography, verified in-browser: gate, camera math, editor round-trip, empty-save
   guard). `tools/sync-skills.ps1` fixed for Windows PowerShell 5.1 (was killed by a
   UTF-8/em-dash mojibake parse error).
2. ~~**Structured review**~~ **DONE 2026-07-20**: `docs/skills-review-2026-07-20.md`
   (drift findings, contradictions, coverage matrix) + 3D/multi-story capability
   design folded into platform-requirements + story-scroll SKILL.md (recharge-3d
   lineage, depth-scroll z-timeline, scroll-spin, portals, branching detours).
3. **Platform build ("step 2")** — **first slice DONE 2026-07-20** via a 10-agent
   coordinated workflow (5 builders + 5 adversarial verifiers) + integrator fixes:
   - `engine/story-kit.jsx` (finding 13's extraction: Director machinery hardened
     per findings 1/2/5/7/11, ChapterRail, Narrator, StartControl, card primitives)
     + `docs/story-kit-adoption.md` (stories NOT yet migrated — next slice).
   - `engine/d3-charts.jsx` + `stories/d3-demo/` — d3 line/area charts on the story
     clock (opt-in per story via config `"d3": true`; build inlines d3).
   - Vendored scroll engine v2: `gallery` + `youtube` (click-to-load) media kinds,
     `charts[]` bar/line/donut/bignum (legacy `chart` still renders + editor
     migration), editor can add charts/CTAs to any chapter, `gate.editPass` soft
     gate, ambient-t second clock (finding 15 direction).
   - `reference/engine-3d/` — depth-scroll 3D reference (dual-CatmullRom z-dolly,
     spin unwind, click portal, branch detour with exact-position return, vendored
     three r160; needs localhost — ES modules don't load from file://).
   - `docs/story-schema.md` — the unified v3 story-as-data spec + 16 divergences.
   - Findings 1–12 fixed in `stories/hormuz-pipelines/` (CH2 camera re-verified
     in-browser: 25.8px clearance).
   **Slice 2 (2026-07-20)** — a second 5-agent workflow was launched but **all five
   agents died mid-run on the monthly spend limit**, leaving partial work in the
   tree. It was triaged by hand: the half-done water-abundance migration was
   reverted (it only added kit imports without removing the story-local
   components, so the story no longer parsed), and everything else was finished
   and verified in-browser before commit:
   - **hormuz migrated onto story-kit** — 247 lines of duplicated machinery gone;
     findings 1/2/3/4/11 re-verified live through the kit path (corrupt settings
     load clean, duration recompute keeps the playhead in range, CH2 clearance
     still 25.8px, stage-unit rail, no "2:60").
   - **scroll engine**: `dumbbell` chart type (5 chart types now, all with table
     twins) + `gate.basemapStyle` hybrid⇄simple switch (live swap verified).
   - **engine-3d**: `portal.object` name-lookup verified against an arbitrary
     named object (hit target lands on it, rim affordance built, three-tier
     fallback intact) and — **written by hand after the agent died with only CSS
     and a false "editor exists" header comment** — the `#edit` "where the camera
     flies" editor: station x/y/z, cam dx/dy/dz + zoom, aim override, live camera
     preview, namespaced draft, guarded Save. Corrupt-draft boot ignored.
   - **map-side owner editing**: `engine/edit-kit.jsx` (field overrides incl.
     NUMBERS, soft gate, draft, JSON export/import) + `engine/media-kit.jsx`
     (YouTube click-to-load). Both were unwired — chapter 04 of `stories/d3-demo`
     was written by hand to exercise them; the number edit, live re-render,
     export round-trip, story-mismatch refusal, empty-payload guard and
     0-iframes-until-click were all verified.
   - **docs/story-schema.md** ground-truthed against the LIVE recharge data
     (39 cells now marked "verified against live"); spin-unit divergence decided
     (chapter-index units) and aligned across schema, SKILL.md and engine.

   **water-abundance chrome migration (2026-07-20)**: adoption steps 1–4 + 7 done
   (−182 lines; kit rail/label/narrator/start-control/caption, water-themed via
   local aliases; verified in-browser). Steps 5–6 (Count/Stat, Dash) stay pending
   **by design** — Dash carries the admin-override text and detail buttons, so it
   migrates together with the editing contract, not ahead of it; step 8 (Director)
   waits until its hand-authored timeline is chapter-derived.

   **Remaining step-2 work**: finish water's Stat/Dash under edit-kit (adoption
   steps 5–6) and adopt edit-kit in both real stories; build the unified v3 engine
   per story-schema.md (multi-story container, chapter `detail`, story `camTrack`);
   dumbbell + basemap switch for the map mode; a v3 3D editor covering content,
   not just camera. NOTE: the coordinated-workflow route is unavailable until the
   monthly spend limit resets — slice 2's five agents all died on it.

## Code-review findings (15, verified CONFIRMED — status 2026-07-20: 1–12 FIXED in
## hormuz; 13 extracted (adoption pending); 14 specced (story-schema.md); 15 landed
## in the scroll engine (ambient-t + latching reveals) — map engine still single-clock)

Correctness, most severe first (all in `stories/hormuz-pipelines/story.jsx` unless noted):

1. `loadSettings` (~161) doesn't clamp localStorage JSON → string-concat NaN cascade,
   sticky corruption, EDIT click crashes React (`.toFixed` on string). Fix:
   `return clampSettings({...DEFAULTS, ...parsed})` + `Number.isFinite` in clampSettings.
2. Director shrinking Stage duration (~892) never re-clamps playhead → overlays vanish
   (paused) or modulo-teleport (playing). Fix: `setTime(clamp(t,0,newDUR))` in `upd()`.
3. Chapter cameras (~144) hide key map features behind the Dash card in CH2/3/6
   (Hormuz mark, Abqaiq/Petroline, Basra trunk). Fix: `side='left'` or shift cam x.
4. ChapterRail `maxWidth:'94vw'` (~873) inside the scaled 1920px stage double-applies
   the viewport → rail collapses on phones. Fix: stage-unit cap (e.g. 1800).
5. DirectorPanel (~977) renders inside the exportable video root with no opt-out prop
   → EDIT button baked into exports/embeds. Fix: `showDirector` prop like `showRail`.
6. Marching-dash modulos (~267, ~318) don't match dasharray periods (24 vs 19, 30 vs 18)
   → dashes visibly jump ~1/s. Fix: modulo by the real period or drop `%`.
7. `chapterAtIn` 2s lookahead (~173) vs travel-slider floor 1s → rail highlights next
   chapter early. Fix: lookahead = min(2, travel/2).
8. PriceChart (~638) equal x-spacing for unequal date gaps + duplicate "Jun 23" columns
   + intraday peak plotted as a close. Fix: time-proportional x + intraday marker.
9. PriceChart peak callout (~674) clipped by svg top edge. Fix: raise padT.
10. Title block (~778) hard-unmounts at 9.4s with no exit fade. Fix: Dash-style exit.
11. Director runtime readout (~893) can show "2:60". Fix: round total, then split.
12. `.gitignore:7` lists tracked `package-lock.json` (dead entry). Untrack or drop line.
13. (altitude) Director machinery + shared components are story-local/duplicated —
    promote to an engine story-kit (this IS step 2's first move).
14. (altitude) Chapter content is JSX, not data — no editable surface (step 2's core).
15. (altitude) Single clock: ambient motion + reveals all derive from timeline-t —
    scroll mode needs engine-level ambient-t and latching reveals first.

## Working agreement going forward

- **Local-primary.** Kevin's PC + local Claude Code is the main workbench; this repo
  is history/backup/deploy. Push at the end of every working session.
- Local skills live at `C:\Users\KevinAssemi\.claude\skills`; keep them in lock-step
  with the repo via `tools\sync-skills.ps1` (`pull` after repo changes, `push` +
  commit after local skill edits) — or use the junction option in SKILLS.md.
- Never have a remote session and a local session editing the same branch at once.
- Story media and personal reference material (e.g. the Farid site) stay local; only
  sanitized, generic engine/template code gets committed to this public repo.
