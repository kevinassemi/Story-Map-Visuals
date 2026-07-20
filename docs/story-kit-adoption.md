# Story-kit adoption guide

`engine/story-kit.jsx` is the extracted, story-agnostic version of the chrome and
Director machinery that was duplicated/story-local in `stories/*/story.jsx`
(HANDOFF finding 13 — the first move of step 2). This doc is the exact migration
recipe for each existing story. **No story has been migrated yet**; the demo
story `stories/d3-demo/` is built 100% on the kit and serves as the reference.

## How the kit loads

`build/build.mjs` bundles, in order: React → (d3, if opted in) →
`engine/animations.jsx` → `engine/story-kit.jsx` (whenever the file exists) →
`engine/d3-charts.jsx` (only when the story's `config.json` has `"d3": true`) →
`stories/<story>/story.jsx`. Each file is wrapped in an IIFE and communicates via
`window`. The kit exposes everything on **`window.StoryKit`** and also flat on
`window` — story files should destructure from `window.StoryKit` so it's obvious
what comes from the kit:

```js
const { DirectorProvider, DirectorPanel, ChapterRail, StartControl,
        ScreenLabel, CameraRig, Narrator, Dash, Stat, Bar, ChartLabel,
        chartProgress, StoryTheme, makeTheme, boolProp } = window.StoryKit;
const { D3LineChart, D3AreaChart, useStoryProgress } = window.StoryD3; // "d3": true only
```

A story-local definition (e.g. an existing `function ChapterRail()`) shadows the
kit inside that story's IIFE, so partial/incremental migration is safe.

## Fixes baked into the kit (behavior deltas on adoption)

Adopting a component **changes behavior** where the HANDOFF code review found
bugs — these are the point of the migration:

| # | HANDOFF finding | Kit behavior |
|---|---|---|
| 1 | `loadSettings` didn't clamp localStorage JSON | `makeDirectorSettings().load()` clamps the parsed object; every field goes through `Number.isFinite` coercion (strings/NaN/Infinity/null → default, then clamped to limits). Verified in-browser: `{dwell:"abc",travel:1e9,pullback:null,junk:42}` loads as `{dwell:12,travel:9,pullback:0.94}`. |
| 2 | Shrinking dwell never re-clamped the playhead | `PlayheadClamp` (auto-rendered by `DirectorPanel`, even when hidden) snaps time into `[0, DUR]` whenever DUR changes. Verified: t=60, DUR 65→44 ⇒ playhead 44.00. |
| 4 | Rail `maxWidth:'94vw'` inside the scaled stage | `ChapterRail` caps in **stage units** (`maxWidth={1800}` default). |
| 5 | Director button baked into exports/embeds | `DirectorPanel show={…}` — thread a `showDirector` prop through the app exactly like `showRail` (see d3-demo). Export/embed mounts pass `false`. |
| 7 | 2s rail lookahead vs 1s travel floor | `DirectorProvider` computes `lookahead = min(2, travel/2)`; `chapterAtTime` takes it as an argument. |
| 11 | Runtime readout could show "2:60" | Panel rounds the total seconds before splitting into m:ss. |
| — | chart-honesty rules 4/5 | `Stat`/`Count` values render mono + `tabular-nums`; count-ups render the final value under `prefers-reduced-motion`. |

Findings **3, 6, 8, 9, 10** are story-content bugs (hormuz cameras, dash
periods, PriceChart, title fade) and stay with the story owner; finding 8's
lesson (time-proportional x) is structurally enforced by `D3LineChart`.
Findings **14/15** (story-as-data, two-clock engine) are later step-2 work.

## Migrating `stories/hormuz-pipelines/story.jsx`

Owned by another agent — apply when that work lands. Everything maps 1:1 because
the kit's styling was lifted from this story.

**Delete** these story-local blocks and use the kit instead:

| Story-local (approx. current lines) | Replacement |
|---|---|
| `DEFAULTS`, `SET_KEY`, `loadSettings`, `clampSettings` (~159–166) | `DirectorProvider config` (below) |
| `buildTimeline` (~168–172) | `buildChapterTimeline` (via provider) |
| `chapterAtIn` (~173) | `chapterAtTime` + provider `lookahead` |
| `buildCam` (~179–197) | `buildChapterCamera` (via provider) |
| `DirCtx`, `useDir` (~200–201) | `DirectorContext` / `useDirector` |
| `Count`, `Stat` (~439–459) | kit `Count` / `Stat` (identical styling) |
| `label`, `chartP` (~460–461) | `ChartLabel`, `chartProgress` |
| `Bar` (~464–474) | kit `Bar` |
| `Dash` (~712–735) | kit `Dash` (same props; also gains `footer`, `top`) |
| `ChapterRail` (~867–885) | kit `ChapterRail` (drop `maxWidth:'94vw'`) |
| `DirectorPanel` (~888–944) | kit `DirectorPanel show={showDirector}` |
| `ScreenLabel`, `StartControl` (~946–959) | kit versions |
| `WorldLayer`'s outer transform div (~423–436) | `CameraRig worldWidth={2340} worldHeight={1820} background="#060b14"` wrapping `<MapBase/><Features/>` |

**Keep** story-local: `LAND`/geometry, `MapBase`, `Pipe`/`ChokeMark`/features,
all chart components, `SRC`, `OverlayLayer` content, `TitleBlock`.

New app shape (mirrors `stories/d3-demo/story.jsx`):

```jsx
const HORMUZ_CONFIG = {
  key: 'hormuzstory:director',
  chapters: BASECH,                          // unchanged {key,n,short,camera} list
  defaults: { dwell: 13, travel: 4.2, pullback: 0.94 },
  limits:   { dwell: [5, 26], travel: [1, 9], pullback: [0.6, 1] },
  firstArrive: 13.5, outro: 3.2,
  intro: { x: 1150, y: 900, scale: 0.46 },   // was INTRO
  minDip: 0.46,
};
function HormuzStoryApp(props) {
  const autoplay = boolProp(props.autoplay), showRail = boolProp(props.showRail);
  const showDirector = boolProp(props.showDirector);       // finding 5
  return (
    <DirectorProvider config={HORMUZ_CONFIG}>
      {({ DUR, CHT }) => (
        <Stage width={1920} height={1080} duration={DUR} background="#060b14"
               persistKey="hormuzstory" autoplay={autoplay} loop>
          <ScreenLabel>
            <CameraRig worldWidth={2340} worldHeight={1820} background="#060b14">
              <MapBase/><Features/>
            </CameraRig>
            <OverlayLayer/>
            {showRail && <ChapterRail/>}
            <DirectorPanel show={showDirector}/>
            <StartControl/>
          </ScreenLabel>
        </Stage>
      )}
    </DirectorProvider>
  );
}
```

Components that read `useDir()` (`OverlayLayer`, `Features`, `ShippingLayer`,
`ScreenLabel` replacements) switch to `useDirector()` — same `{ CHT, DUR, cam,
settings }` shape. `arriveOf`/`leaveOf` helpers can stay story-local or inline
(`CHT.find(c => c.key === k).arrive`).

Persistence keys (`hormuzstory:director`, `hormuzstory`) are unchanged, so
existing viewers' saved Director settings survive — and get clamped/sanitized on
first load by the finding-1 hardening.

## Migrating `stories/water-abundance/story.jsx`

> **Status 2026-07-20: steps 1–4 and 7 are DONE** (−182 lines). The story now
> renders the kit's `ChapterRail`, `ScreenLabel`, `Narrator`, `StartControl` and
> `TransitCaption`, themed to the water palette through local aliases
> (`KitChapterRail`, … + a `TH = makeTheme({…})`) so call sites and colours are
> unchanged. Verified in-browser: 9 rail chapters, screen label tracks chapters
> ("t=31s · CH 02 Folsom South"), `__wsRestart`/`__wsUnlock` registered, the
> narration audio portal mounts, zero console errors.
>
> **Steps 5 and 6 (Count/Stat and Dash) are deliberately still pending** — Dash
> carries this story's admin-override text and "Plan detail →" buttons, so it
> moves with the step-2 editing contract (edit-kit) rather than ahead of it.
> Step 8 (Director) likewise stays deferred: water's timeline is hand-authored,
> and dwell/travel sliders only mean something once it is chapter-derived.

Water has a hand-authored camera and timeline (no Director), so it adopts the
chrome + card primitives only:

1. **ChapterRail** — delete local (~1470–1490); render
   `<ChapterRail chapters={CH} chapterAt={chapterAt}/>` (its `CH` entries
   already carry `{key,n,short,arrive}`). Optional: keep its local `chapterAt`
   for the fixed 2s lookahead, or drop the prop and accept the kit default.
2. **StartControl** — delete local (~1501–1508); kit version is identical.
3. **ScreenLabel** — delete local (~1493–1498); render
   `<ScreenLabel label={(t) => { const ch = chapterAt(t); return \`t=\${Math.floor(t)}s\${ch ? ' · CH ' + ch.n + ' ' + ch.short : ' · intro'}\`; }}>`
   (or provide chapters via a DirectorProvider later).
4. **Narrator** — delete local (~1341–1467); render
   `<Narrator segments={NARRATION} storageKey="waterstory-narration"/>`.
   `NARRATION` stays story-local data. The kit version is byte-for-byte the same
   logic (Web Audio + `__wsUnlock` + `ws-fixed-audio` portal), parameterized.
5. **Count / Stat** — delete locals (~583–603). Water's `Stat` used Archivo-800
   values; the kit renders values in mono + `tabular-nums` per chart-honesty
   rule 4 — accept the restyle (recommended), or pass a `theme` via `makeTheme`
   and keep a story-local Stat until the step-2 restyle pass.
6. **Dash** — replace local (~1068–1105) with kit `Dash`, passing the
   story-specific bits through props: `desc={overrideOrDefault}` (admin override
   text), `footer={<DetailButton …/>}` (the "Plan detail →" button and the admin
   ✎ affordance move into `footer`/`desc` nodes). `AdminProvider`/`DetailProvider`
   machinery stays story-local until step-2's editing contract replaces it.
7. **TransitCaption** — delete local (~1107–1118); kit version is identical.
8. **Later (optional):** move the hand-authored `CAM_*` arrays behind
   `DirectorProvider config={{ …, buildCamera: () => ({ x: camX, y: camY, s: camS }) }}`
   to get the EDIT panel + PlayheadClamp without giving up the bespoke path —
   dwell/travel sliders only make sense once its timeline is chapter-derived,
   so this is a deliberate later step, not part of the mechanical migration.

`WorldLayer`'s transform can move to `CameraRig` only after step 8; until then
its interpolators are local functions, which `CameraRig` doesn't read.

## What the kit deliberately does NOT absorb

- Story content: titles, chart components, map/feature layers, copy, sources.
- Water's Admin/Detail providers (superseded by the step-2 editing contract:
  text AND numbers, JSON export — see `docs/platform-requirements.md`).
- Story-as-data schema (finding 14) and the two-clock scroll engine
  (finding 15) — the kit is the substrate they will land on.

## Post-migration verification checklist

1. `node build/build.mjs <story>` exits 0; open `dist/<story>/index.html`.
2. Gate → Begin restarts at t=0 with sound armed (`__wsRestart`/`__wsUnlock`).
3. Rail highlights follow playback; jumping chapters seeks + plays.
4. EDIT panel: sliders move camera timing live; **runtime readout** never shows
   `:60`; Reset restores defaults.
5. Corruption drill: `localStorage.setItem('<key>', '{"dwell":"abc","travel":1e9}')`,
   reload — story loads, settings read clamped defaults (finding 1).
6. Shrink drill: seek near the end, drag dwell to minimum — playhead snaps to
   the new duration, overlays stay coherent (finding 2).
7. Export/embed mount passes `showDirector:false` — no EDIT button in output
   (finding 5).
8. OS "reduce motion" on: count-ups and d3 reveals render final state instantly.
