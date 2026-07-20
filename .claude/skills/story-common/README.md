# story-common

**Not a skill** — no SKILL.md here, nothing fires on it. This folder is the shared rule
set that both story skills point into via relative paths (`../story-common/reference/…`),
which work identically in this repo and in the synced local mirror because the whole
`skills/` tree syncs together (see `SKILLS.md` at the repo root).

| File | What it owns |
| --- | --- |
| `reference/basemap.md` | Real-imagery-only rule, exact-bbox Esri fetch recipe, **hybrid-aerial default** + simpler-base switch |
| `reference/chart-honesty.md` | Palette, contrast relief + table twins, ranges-stay-ranges, mono numbers, reduced motion, charts-as-data, story-clock animation |
| `reference/editing-contract.md` | What owners can edit, gating, draft→publish, JSON export, empty-payload guard + fail-soft rules |
| `reference/media-exhibits.md` | Media block kinds, graceful placeholders, file prep, consent/legal + host-size cautions |
| `reference/data-integrity.md` | Real numbers, verbatim quotes, on-panel citations, uncorroborated-claim labeling |
| `reference/deploy.md` | Self-contained rule, static hosting, iPhone fullscreen, ship-verification |

Rule of thumb (from `SKILLS.md`): anything true of **both modes** lives here; flyover
camera/timeline specifics stay in `story-map/`; scroll choreography + the `#edit` editor
specifics stay in `story-scroll/`. A new rule gets a deliberate common-vs-mode decision,
recorded where it lands.
