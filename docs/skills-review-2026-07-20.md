# Structured review — unified story skills (2026-07-20)

Handoff item 2. Scope: contradictions between modes, doc-vs-engine drift, coverage vs
`platform-requirements.md`, plus the 3D/multi-story capability designs added this
session (recharge-3d lineage, three.js tooling, depth-scroll, portals, branches).
Fixes marked ✅ were applied directly to the docs in this same session.

## Doc-vs-engine drift (vendored story-scroll engine, v1)

1. ✅ **"Virtual scroll — what this engine already does" was false.** The engine uses
   native scroll + one `scrollY` read per rAF + a smoothed backdrop camera (pattern
   (c)+smoothing), not a spacer-div virtual scroll. SKILL.md now says so and states
   when full (a) becomes mandatory (the moment card positions are smoothed too).
2. ✅ **Chapter schema list omitted `accent`.** Added.
3. ✅ **Editor completeness gap documented:** chart/CTA panel editors render only when
   the chapter already has the field — the panel can't add a chart/CTA to a chapter
   born without one. Engine fix belongs to step 2 (seed new chapters with empty
   `chart`/`ctas`, or add "add chart" affordances).
4. ✅ **Line count** (~1,300 → ~1,200 after sanitization removed story-specific code).
5. **Parabolic-zoom formula in SKILL.md** simplifies the code (omits the 0.55 damping
   factor and the distance clamp). Harmless as prose; noted here so nobody "fixes" the
   code to match the doc. (No change.)
6. ✅ **3D section was purely theoretical.** Replaced with the four backdrop modes,
   citing the working implementations (vendored v1 map engine; recharge-3d video-scrub
   v2 + procedural three.js predecessor).

## Contradictions between modes / with the common contract

7. ✅ **story-map's description said "scrollytelling"** — the scroll mode's word; a
   routing hazard for skill selection. Now "AUTOPLAY flyover … timeline player, not
   scroll-paced".
8. **story-map admin edit mode vs the editing contract:** localStorage-only overrides,
   text-only (no numbers), no JSON export — below the contract (`editing-contract.md`)
   and `platform-requirements.md`. Known step-2 work (findings 13/14). Contract doc
   carries the status note; `optional-features.md` still describes the current
   implementation honestly.
9. ✅ **KPI count-up entrance tweens vs the story-clock rule** (chart-honesty rule 7):
   both engines run one-shot latching entrance tweens on real time. Sanctioned
   explicitly as the one exception (data state must still be story-clock-correct).
10. **Scroll editor has no password** (hash + local-only pencil); requirements say
    password-gated. The deployed recharge-3d admin-token flow IS the password-gated
    reference for live sites (✅ recorded in `editing-contract.md`).
    **RESOLVED 2026-07-20 (step-2 slice):** the vendored engine now supports an
    optional `gate.editPass` soft gate (sessionStorage-remembered, explicitly
    labeled not-security).

## Coverage vs platform-requirements (contract ⇄ implementation)

| Requirement | Docs | Engines today *(updated after the 2026-07-20 step-2 slice)* |
| --- | --- | --- |
| Two modes + mode picker | ✅ both SKILL.mds | n/a |
| Hybrid-aerial default + simpler-base switch | ✅ basemap.md | ✅ scroll engine (`gate.basemapStyle`, Cover toggle, live swap verified) |
| Edit text AND numbers | ✅ contract | scroll ✅ / map ✅ (engine/edit-kit.jsx — KPI number edit verified live in d3-demo) |
| Camera/timing editing (Director) | ✅ | map ✅ (story-kit; hormuz migrated onto it) / scroll ✅ (cam picker) / 3D ✅ (engine-3d `#edit`) |
| Persist in-browser AND export JSON | ✅ | scroll ✅ / map ✅ (edit-kit draft + `{storyKey, overrides}` export; round-trip, story-mismatch refusal and empty-guard verified) |
| Declarative charts: bars, dumbbell, line, donut, KPI | ✅ chart-honesty | ✅ scroll engine: bar/line/**dumbbell**/donut/bignum + KPI, each with a table twin |
| d3 charts on story clock | ✅ rule 7 | ✅ engine/d3-charts.jsx + stories/d3-demo |
| Photo galleries | ✅ media-exhibits | ✅ both lineages (v1 gallery kind; v2 ‹ › cycling) |
| Local video | ✅ | ✅ |
| YouTube click-to-load | ✅ | ✅ scroll (engine kind) + map (engine/media-kit.jsx — 0 iframes pre-click, nocookie embed on click, both verified) |
| Backdrop modes 2–4 (video-scrub, live 3D, depth-scroll) | ✅ (this session) | video-scrub ✅ live (recharge); live-3D ✅ predecessor; depth-scroll ✅ reference/engine-3d |
| Scroll-spin objects, portals | ✅ (this session) | ✅ reference/engine-3d (spin unwind + click portal verified) |
| Multi-story + branching timelines | ✅ (this session) | ✅ reference/engine-3d (exact-return verified); unified container specced in story-schema.md |
| Live no-code publish (admin/KV/R2) | ✅ contract | ✅ recharge-3d |

## Schema reconciliation (new, first-class step-2 concern)

Two proven schemas exist: **v1** (vendored engine: `cam{x,y,s}`, single `chart`,
`sources[]`, `align`) and **v2** (recharge: `vt`, free `pos{x,y}%`+`w`, `charts[]`
with `type`, `links[]`, `hud`, gate `links[]`, galleries). The step-2 story-as-data
schema must unify them (v2 field shapes preferred) and add: `spin[]`, `portal`,
`branches[]`, multi-story container (`{start, stories{}}`), backdrop-mode selector.
Migration: v1 single-story files load as the degenerate case.

## Inputs the build must also fold in

- The 15 verified code-review findings (docs/HANDOFF.md) — none fixed yet.
- recharge-3d hard-won video rules (all-intra, Range, blob-preload, seek guard,
  cache-buster) — now in story-scroll SKILL.md mode 2.
- Three.js verification via the `threejs-devtools` MCP plugin; 360° sphere pattern in
  production (water worker `timemachine.html`).
- Owner's standing rule on the recharge site: no "AI-generated/illustrative"
  disclaimer language there — site-specific rules override generic caution wording;
  never reintroduce it on that site.
