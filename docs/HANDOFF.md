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
- **Branch state at handoff**: clean rebuilt history on `claude/story-platform-clean`
  (based on sanitized main). PR #1's old branch `claude/oil-pipeline-story-map-f03j6l`
  is conflict-dirty and still contains the pre-sanitization SKILL.md in its history —
  it must be overwritten by:
  `git push --force-with-lease origin origin/claude/story-platform-clean:claude/oil-pipeline-story-map-f03j6l`
  then merge PR #1 and delete stale branches.

## Open work, in agreed order

1. **Finish skills unification** (started, not done):
   - Extract shared rules into `.claude/skills/story-common/` (basemap sourcing +
     hybrid-aerial-default rule, chart honesty, editing contract, media exhibits,
     data integrity, deploy). Point both SKILL.md files at `../story-common/…`.
   - Add the **mode picker** rule to both skills: when a request is ambiguous,
     offer "story-map (autoplay flyover) or story-scroll (scroll-paced site)?"
   - **Vendor the scroll engine**: story-scroll/SKILL.md claims a bundled reference
     implementation, but no engine files are in the repo yet. On the PC, copy
     `index.html` (and a genericized, dummy-content `story-data.js` template) from the
     local Farid Story Site folder into `.claude/skills/story-scroll/reference/engine/`,
     strip ALL personal content/media first (repo is public), commit.
2. **Structured review** of the unified skills (contradictions between modes,
   doc-vs-engine drift, coverage vs platform-requirements.md).
3. **Platform build ("step 2")**: engine story-kit extraction + story-as-data schema
   (chapters array drives cards/charts/media), content edit mode with JSON export,
   d3 chart adapter on the story clock, scroll mode with a two-clock engine
   (timeline-t + ambient-t). Fold in the review findings below.

## Code-review findings (15, verified CONFIRMED — none fixed yet)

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
