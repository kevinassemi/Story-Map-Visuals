# Skills: source of truth & sync

This repo is the **canonical home** of the story skills. Your local
`%USERPROFILE%\.claude\skills` (Windows) / `~/.claude/skills` (macOS/Linux) copies are
**synced mirrors** of the folders here — never a second source of truth.

```
.claude/skills/
  story-map/       flyover story maps (this repo's engine builds these)
  story-scroll/    scrolling stories            ← imported from the local skill
  story-common/    shared rules both modes use  ← extracted during unification
```

Why this direction: the repo has history, review (PRs), and CI-ability; a folder on one
laptop has none of those. Local copies exist so the skills also fire in Claude sessions
*outside* this repo. Inside this repo, Claude reads `.claude/skills/` directly, so the
repo copy is always live here.

## One-time import (bringing your local skills into the repo) — ✅ DONE 2026-07-20

*(Kept for reference; the import + unification below are complete. Repo leads now —
use the Ongoing workflow.)*

Your local `story-scroll` and `story-map` may be **ahead** of the repo (e.g. the
"start with a hybrid aerial map" rule). Import them once, merge, and from then on the
repo leads. From a clone of this repo on your machine (PowerShell):

```powershell
# copies LOCAL skills → repo working tree (does not touch git)
.\tools\sync-skills.ps1 -Mode push
git checkout -b skills-import
git add .claude/skills
git commit -m "Import local story-scroll + story-map skills"
git push -u origin skills-import
```

Alternatively, just upload the two folders (zipped is fine) into a Claude session on
this repo and ask it to merge them — same result, no local git needed.

## Ongoing workflow (after import)

- **Edit in the repo** (directly or via Claude sessions) → PR → merge → run
  `.\tools\sync-skills.ps1 -Mode pull` locally to refresh your machine.
- **Edited locally in a pinch?** Run `-Mode push`, commit, open a PR. Don't let local
  edits sit unsynced — that's how the two copies drifted apart in the first place.
- `.\tools\sync-skills.ps1 -Mode status` shows which side is out of date, per skill.
- macOS/Linux: `./tools/sync-skills.sh pull|push|status` (same semantics).

### Zero-drift option (advanced)

Instead of syncing copies, make the local skill folders *junctions into your clone*, so
there is physically one copy:

```powershell
Remove-Item "$env:USERPROFILE\.claude\skills\story-map" -Recurse
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\skills\story-map" `
  -Target "C:\path\to\Story-Map-Visuals\.claude\skills\story-map"
```

Repeat per skill. Caveat: skills then live wherever the clone lives, and a `git checkout`
of an old branch changes what your global skills say — the sync-script approach is the
safer default.

## Unification rules (the "one platform" goal)

When merging the two skills:

1. Anything true of **both modes** (basemap sourcing, chart honesty rules, editing
   workflow, media blocks, voice/music guardrails, deploy) moves to
   `story-common/reference/` and both SKILL.md files point at it via relative path
   (`../story-common/reference/…` — works in-repo and locally because the whole
   `skills/` tree syncs together).
2. Mode-specific content (flyover camera/timeline vs scroll choreography) stays in the
   mode's own folder.
3. A rule added to one mode gets a deliberate decision: common or mode-specific —
   recorded in the SKILL.md it lands in.
4. Skill copy that describes *engine behavior* must cite the engine file it describes,
   so skill drift against the code is greppable.
