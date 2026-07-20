# Story-as-data schema — v3 (the step-2 unified schema)

Normative spec for the platform's single story format. One JSON-shaped object drives
both pacing modes (scroll site, autoplay flyover) and all four backdrops. **Docs only —
no engine implements v3 in full yet**; every field row below says who implements it
today. Written 2026-07-20 against these sources, reconciled:

- **v1** — the vendored scroll engine: `.claude/skills/story-scroll/reference/engine/`
  (`story-data.js` template + `index.html` renderers).
- **v2** — the deployed recharge-3d build (video-scrub lineage of the same engine,
  public at https://kevin-water.kevin-d72.workers.dev/recharge-3d). Its source is not in
  this repo; every v2 claim below was **verified against the live deployment on
  2026-07-20** (read-only GET of the public page and the `story-data.js` it loads via
  `<script src>` — the URL the page actually consumes; any KV-published override is
  served server-side at that same URL). Cells corrected by that diff are marked
  "(verified against live 2026-07-20)".
- **map** — the story-map JSX stories: `stories/water-abundance/story.jsx`,
  `stories/hormuz-pipelines/story.jsx` chapter tables + `engine/animations.jsx`.
- New capability specs: `story-scroll/SKILL.md` (backdrop modes, `spin[]`, `portal`,
  `branches[]`, multi-story `{start, stories{}}`) and `docs/platform-requirements.md`.
- Shared contracts: `story-common/reference/` (`editing-contract.md`,
  `chart-honesty.md`, `media-exhibits.md`).

**Precedence rule** (from the structured review): where v1 and v2 shapes conflict,
**v2 field shapes win**. The v2 details this spec originally had to guess (marked ⚠)
were checked against the live recharge deployment on 2026-07-20 and corrected — the
deployed shape won every conflict (§9.11 lists the deltas). Do not invent a third
shape.

**Scope boundary**: the schema owns narrative content, camera targets, timing, and the
generic overlay (pins/lines). Bespoke scene art — coastlines, LAND paths, the water
story's ROUTE polyline and draw-on choreography, three.js scene code — stays code. A
story = engine (code) + scene (code, optional) + `STORY_DATA` (this schema).

---

## 1. Legend

**Consumed by** (pacing mode · backdrop):

| Token | Meaning |
| --- | --- |
| `S/2d` | scroll pacing, 2D map-camera backdrop (backdrop kind `map2d`) |
| `S/vid` | scroll pacing, scrubbed flyover video (`video`) |
| `S/3d` | scroll pacing, live three.js scene (`three`) |
| `S/z` | scroll pacing, depth-scroll 3D timeline (`depth`) |
| `M` | map pacing (autoplay flyover / timeline player) |
| `S/*` | all scroll backdrops · `all` = everything |

**Implemented today**:

| Token | Meaning |
| --- | --- |
| `v1` | vendored scroll engine renders/edits it |
| `v2` | deployed recharge-3d build (verified against live 2026-07-20) |
| `map` | story-map JSX stories (as code, not data — see §8.4 port map) |
| `step-2` | no engine yet; this spec + SKILL.md design only |

---

## 2. Top-level container

```js
window.STORY_DATA = {
  "version": 3,
  "start": "main",
  "stories": {
    "main":   { /* Story object, §3 */ },
    "detour": { /* Story object — a branch/portal target */ }
  }
};
```

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `version` | number (`3`) | yes in new files | all | step-2 (v1 files have none; the live v2 file carries a top-level `"v": 2` marker instead — see §8.1 detection) (verified against live 2026-07-20) |
| `start` | string — key into `stories` | no (default: `"main"`, else first key) | all | step-2 |
| `stories` | object — storyKey → Story | yes | all | step-2 |

**Degenerate case (mandatory):** a legacy single-story file — top-level
`{gate, pins, lines, chapters}` (v1) or `{v: 2, gate, hud, chapters}` (v2, verified
against live 2026-07-20) with no `version`/`stories` — MUST load as
`{version:3, start:"main", stories:{main: <that object>}}`. Both v1 and v2 files are
single-story shapes; neither may require rewriting on disk (§8).

Story keys are the identifiers `portal.target` and `branches[].target` point at.
Deleting a story that other stories target must warn, never silently orphan
(SKILL.md multi-story rules).

---

## 3. Story object

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `label` | string — breadcrumb / fork-node name | no (default: gate title or key) | all (multi-story UI) | step-2 |
| `mode` | `"scroll"` \| `"map"` | no (default `"scroll"`) | all — selects the pacing engine | step-2 (today the mode is which engine you built with) |
| `backdrop` | Backdrop object (§3.1) | no (default `{kind:"map2d"}`) | all | step-2 as a selector; each kind individually: see §3.1 |
| `director` | Director object (§3.2) | `mode:"map"` only | M | map (hormuz: `{dwell, travel, pullback}` in code + localStorage) |
| `camTrack` | keyframe table (§3.2) | no — expert escape hatch | M | map (water: `CAM_T/X/Y/S/E` arrays in code) |
| `gate` | Gate object (§5) | no | all (cover/start gate) | v1 (full editor) · v2 |
| `hud` | object `{kicker, title, sub}` — persistent corner block, shown once the story starts (HTML ok; NOT a bare string — a legacy string loads as `{title}`) | no | all | v2 (object with all three fields) (verified against live 2026-07-20) · map (hard-coded HUD line in JSX) |
| `pins` | Pin[] (§6) | no | `S/2d`, M | v1 · map (as code: SITE/PORT/CITY tables) |
| `lines` | Line[] (§6) | no | `S/2d`, M | v1 |
| `chapters` | Chapter[] (§4) | **yes** | all | v1 · v2 · map (as `CH`/`BASECH` + JSX) |

### 3.1 `backdrop` — mode selector + per-kind config

Discriminated union on `kind`. The chapter camera field the engine reads depends on
this kind (§4.2). Device tiering, `prefers-reduced-motion`, and a static-image
fallback are mandatory for `video`/`three`/`depth` (platform-requirements).

**`kind: "map2d"`** — pan/zoom over a real georeferenced image (the v1 engine).

| Field | Type | Req | Today |
| --- | --- | --- | --- |
| `width`, `height` | number — world px | yes | v1 (constants `W`,`H` in engine) |
| `bbox` | `[lonMin, latMin, lonMax, latMax]` — must match the fetched imagery exactly | yes | v1 (constants in the GEO/PROJECTION block) |
| `style` | `"hybrid"` \| `"simple"` — active base style | no (default `"hybrid"`, per basemap.md) | step-2 (the edit-mode switch; requirement) |
| `styles` | `{hybrid: src, simple: src}` — one image per style | yes | step-2 (v1 has a single hard-coded `basemap.jpg`) |

**`kind: "video"`** — scroll scrubs `video.currentTime`; flight pauses at stops.

| Field | Type | Req | Today |
| --- | --- | --- | --- |
| `src` | string — all-intra-encoded MP4 | yes | step-2 as data; the live v2 build keeps it as an engine constant (`VIDEO_URL = 'assets/flyover.mp4?v=24'`), not a STORY_DATA field (verified against live 2026-07-20) |
| `poster` | string | recommended | step-2 as data (live v2: gate `bg` doubles as the poster image; engine constant otherwise) (verified against live 2026-07-20) |
| `duration` | number s — for sanity checks vs chapter `vt` | recommended | step-2 (live v2: engine `FALLBACK_DURATION = 36.1` until video metadata loads) (verified against live 2026-07-20) |
| `rev` | string/number — appended as `?v=` cache-buster; bump on every re-encode | yes on live sites | v2 (hard-won rule; live today as the `?v=24` suffix baked into the engine's `VIDEO_URL`, not data) (verified against live 2026-07-20) |

**`kind: "three"`** — scroll dollies a live three.js camera (two CatmullRom curves:
position + lookAt, sampled by eased scroll progress — SKILL.md mode 3).

| Field | Type | Req | Today |
| --- | --- | --- | --- |
| `scene` | string — module/registry id of the scene code | yes | step-2 (procedural predecessor of recharge-3d proves the camera pattern) |
| `fallback` | string — static rendered frame for low-tier/reduced-motion | yes | step-2 |

**`kind: "depth"`** — depth-scroll 3D timeline: chapters are stations along the z
axis; a `three` variant where the position curve runs station-to-station in depth.
Same fields as `three`; additionally the engine derives the station path from the
chapters' `cam` points and `tl` doubles as position along the path so the timeline
strip stays honest (SKILL.md mode 4). Fog/DoF depth cues are engine concerns, not data.

### 3.2 `director` and `camTrack` (map pacing only)

`director` generates the timeline + camera keyframes from per-chapter cameras — the
hormuz pattern (`buildTimeline`/`buildCam`):

| Field | Type | Req | Today |
| --- | --- | --- | --- |
| `dwell` | number s a chapter holds (hormuz clamp 5–26, default 13) | no | map (hormuz, localStorage-persisted via EDIT panel) |
| `travel` | number s between chapters (clamp 1–9, default 4.2) | no | map (hormuz) |
| `pullback` | number 0.6–1 — mid-transit zoom-out factor | no | map (hormuz) |
| `firstArrive` | number s — intro length before chapter 1 (hormuz 13.5) | no | map (constant today) |
| `intro` | camera object — pre-chapter-1 framing (hormuz `INTRO`) | no | map (constant today) |

Chapters may override the generated timing with explicit `timing:{arrive, leave}`
(§4.3) — the water story's fixed `arrive/leave` table is exactly this. Director
edits that shrink the duration must re-clamp the playhead (HANDOFF finding 2).

`camTrack` (optional, expert): a raw keyframe table
`{t:[…], x:[…], y:[…], s:[…], ease:[…easing names]}` overriding the generated
camera entirely — the water story's hand-tuned `CAM_T/X/Y/S/E` arrays don't reduce
losslessly to per-chapter cam + global dwell/travel. Step-2 may defer implementing
this, but the port map (§8.4) needs the field to exist so the water story ports
honestly rather than being silently flattened.

---

## 4. Chapter object

The single source of truth for cards, camera, charts, media, and interactions.
Scroll order = array order; the timeline strip places dots by `tl` so telling order
and chronology can differ honestly (v1 rule). One verified v2 exception: the live v2
engine **sorts chapters by `vt` ascending on load** (video backdrops can't fly
backwards), so a v2 file's array order need not match (verified against live
2026-07-20) — the v3 loader normalizes a v2 file by sorting it once on import, then
array order rules.

### 4.1 Identity & navigation

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `key` | string — unique within the story (section ids, rail anchors, portal/branch targets) | **yes** | all | v1 · v2 · map |
| `short` | string — rail / timeline-node / marker label | no (fallback: `key`) | all | v1 · v2 (rail-dot tooltip, `short \|\| title`) (verified against live 2026-07-20) · map (`short`) |
| `n` | string — display chapter number ("01") | no (default: derived from index) | all | map (CH badge); v1 and v2 have no `n` (v1's "Chapter i" fallback and v2's authored "01 · …" both live on the `kicker` slot) (verified against live 2026-07-20) |
| `kicker` | string — small caps label above the title | no | all | v1 · v2 (carries the display number, e.g. "01 · The Bank") (verified against live 2026-07-20) · map |
| `when` | string — date range shown top-right | no | all | v1 · map (via kicker/`when`) |
| `tl` | number 0–1 — position on the timeline strip (date fraction); in `depth` also position along the station path | no (fallback: `i/(N-1)`) | `S/*`; M uses real time instead | v1 |

### 4.2 Camera (one field per backdrop kind)

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `cam` | `{x, y, s}` — world px + scale | yes for `map2d` | `S/2d`, M | v1 (`cam{x,y,s}`) · map (`camera{x,y,scale}` — **rename to `s` at port**, §9.1) |
| `vt` | number s — video stop time; engine clamps to `[0, duration − 0.08]` and sorts chapters by it | yes for `video` | `S/vid` | v2 (live values 3–34 s) (verified against live 2026-07-20) |
| `cam` (3D) | `{x, y, z, lookAt?: {x, y, z}}` — station + aim point (feeds the two CatmullRom curves) | yes for `three`/`depth` | `S/3d`, `S/z` | step-2 (SKILL.md: "chapter `cam` gains `z` and optional `lookAt`") |

The camera field is required per backdrop but engines fail soft (v1 seeds a default
cam) — the editor must always write one.

### 4.3 Timing (map pacing only)

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `timing` | `{arrive, leave}` seconds — overrides director-generated times | no | M | map (water: literal `arrive/leave` per chapter; hormuz: generated) |

Scroll pacing has no authored timing — anchors derive from layout (section
midpoints), and card enter/exit ride scroll + IntersectionObserver (v1).

### 4.4 Layout & accent

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `pos` | `{x, y}` — card anchor in **viewport percent**: applied as `left: x vw; top: y vh`, clamped x 0–94 / y 0–92, default `{x:4, y:50}` | no | `S/*` (preferred placement) | v2 (free card position; drag-to-place writes the same percents) (verified against live 2026-07-20) |
| `w` | number — card width in **px**, clamped 260–640, default 410 (never vw-units inside a scaled stage — HANDOFF finding 4) | no | all | v2 (verified against live 2026-07-20) · map (`width` px prop) |
| `align` | `""`(=right) \| `"left"` \| `"center"` — legacy sugar when `pos` absent | no | `S/*`, M (map `side` maps to it) | v1 (section class) · map (`side`) |
| `accent` | v1/map: CSS color — card border/accent. v2: named accent, `"cyan"` (default) \| `"amber"` — any other value renders as cyan | no | all | v1 · v2 (two-name enum, editor offers exactly those two) (verified against live 2026-07-20) · map (`accent` prop). v3: accept both; engines map names to theme colors |

Precedence: `pos` wins over `align`; absent both → right (v1 default flex-end, map
default `side:'right'`).

### 4.5 Narrative content

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `title` | string (HTML ok) | **yes** | all | v1 · v2 · map |
| `lede` | string (HTML ok) — bold-reading lead paragraph | no | all | v1 · v2 (verified against live 2026-07-20) · map (`desc`) |
| `paras` | string[] (HTML ok) | no | all | v1 · v2 (field present + editor-seeded; live story leaves them empty) (verified against live 2026-07-20) |
| `quote` | `{text, by, src}` — empty `text` = hidden; serializer should omit all-empty | no | all | v1 |
| `events` | `{d, t}[]` — mono date + rich text rows | no | all | v1 · map (CrisisTimeline as JSX) |
| `kpis` | KPI[] (below) | no | all | v1 · v2 (first-class `{value, label}` pairs — HTML allowed in `value`, which is how units are styled via `<em>`; `label` plain text; no unit/tone/count fields) (verified against live 2026-07-20) · map (`stats`) |
| `note` | string — short plain-text footer line at the card bottom (v2 renders it text-only) | no | all | v2 (verified against live 2026-07-20); v3 adopts it — v1/map have no equivalent |
| `sources` | `{label, url?, hot?}[]` — citation chips; `url` → clickable, `hot` → gold | no | all | v1 (`hot`) · map (`{label,url}` via `SRC` dict) |
| `links` | `{label, href}[]` — related-link chips, distinct from citations; items without `href` are skipped, rendered as "label ↗" | no | all | v2 (per-chapter `links[]`; same shape on the gate) (verified against live 2026-07-20) |
| `ctas` | `{big, small, href}[]` — big action buttons (https/mailto/tel) | no | all | v1 |
| `detail` | `{ref, title, paras[], bullets[], redline?}` — click-through long-form overlay | no | all | step-2 (exists only as the water story's DETAILS JSX; needs a schema home to port — §9.13) |

**KPI item** (unified; see §9.2 for the shapes it merges):

| Field | Type | Notes |
| --- | --- | --- |
| `value` | string | display value, may be a range ("$3.5M–$5M") — ranges stay ranges (chart-honesty 3) |
| `label` | string | caption under the number |
| `unit` | string? | small unit suffix (map `u`) |
| `tone` | `"red"`(default) \| `"gold"` \| `"blue"` \| CSS color | v1 tone names; map passes raw colors |
| `count` | `{to, prefix?, suffix?, decimals?}`? | declarative count-up; one-shot entrance tween on real time is the sanctioned exception, must latch (chart-honesty 7) and respect reduced-motion (chart-honesty 5) |

### 4.6 Media

`media: MediaItem[]` — discriminated on `kind`. Missing files render the labeled
"EVIDENCE SLOT" placeholder, never a broken element (media-exhibits.md). Every kind
takes `caption?` and (file kinds) `missing?` placeholder text.

**Verified v2 ground truth (live 2026-07-20):** the deployed v2 engine implements
exactly TWO kinds — `image` and `video`, items `{kind, src, caption?}` — and gets
multi-photo behavior by **cycling the whole `media[]` array** with ‹ › arrows + an
"n / total" counter (one item shown at a time; `_mi` is the runtime cycle index,
underscore-stripped on save). There is **no `gallery` kind in v2**; the seven-kind
union below is v1 + v3. A missing file renders "◆ MEDIA SLOT — file not found" +
the expected path.

| `kind` | Fields | Consumed by | Today |
| --- | --- | --- | --- |
| `image` | `src` | all | v1 · v2 (`{kind:'image', src, caption?}`) (verified against live 2026-07-20) |
| `gallery` | `items: [{src, caption?}]` — ‹ › wrap-around cycling, per-photo captions, n/total counter | all | v1 (vendored engine; field name is `items`, not `images`). v2 has NO gallery kind — several `image` items cycled by the card is its equivalent (verified against live 2026-07-20) |
| `video` | `src`, `poster?` (H.264/AAC; `preload="none"`-safe) | all | v1 · v2 (appends `#t=0.5` when `src` has no fragment so a real frame shows instead of black) (verified against live 2026-07-20) |
| `youtube` | `id`, `poster?` — **click-to-load**: local poster until click, then inject the iframe (the one sanctioned runtime network call) | all | v1 (vendored engine, ported 2026-07-20; contract in media-exhibits.md). Not in v2 |
| `audio` | `src` (`preload="metadata"`) | all | v1 |
| `ba` | `before`, `after`, `beforeTag?`, `afterTag?` — clip-path slider | all | v1 |
| `chat` | `msgs: [{who, when?, text, me}]` — typed bubbles, structured not screenshots | all | v1 |

### 4.7 Charts — `charts: Chart[]`

Array (v2 shape). v1's singular `chart` loads as `charts:[{type:"bar", …}]` (§8.2).
Every chart: declarative data + shared renderer + hidden `<table>` twin + direct value
labels (chart-honesty). All animation on the story clock (timeline time / scroll
progress) — never wall clock; entrance tweens may latch once (the live v2 `bignum`
count-up — a 900 ms one-shot on load — is exactly that sanctioned exception, verified
against live 2026-07-20).

**Verified v2 ground truth (live 2026-07-20):** the deployed v2 renderer consumes ONE
uniform payload for all four types — `{type, title?, rows: [{l, v, c?}], color?,
suffix?, sub?, note?}` — a data table of label/value rows, per-row color `c` (donut),
chart-level `color` (bar/line), `suffix`/`sub` (bignum). The multi-series
`points[]`/`segments[]` shapes this spec previously listed for `line`/`donut` were
reconstructions and are WRONG — do not implement them.

| `type` | Data fields | Consumed by | Today |
| --- | --- | --- | --- |
| `bar` | `title`, `rows: [{l, v, d?, c?}]`, `color?`, `note?` — label, numeric value (bar length), optional display string (v1; table twin falls back to `v`), optional per-row color; v2 uses chart-level `color` + direct `v` labels | all | v1 (`hbar`, rows `{l,v,d?}`) · v2 (rows `{l,v}`, chart `color`) (verified against live 2026-07-20) |
| `dumbbell` | `title`, `min`, `max`, `unit?`, `rows: [{l, lo, hi, c?}]`, `note?` — range/low-high pairs; **never a fabricated midpoint** | all | step-2 declarative (exists only as hormuz `Dumbbell()` JSX) |
| `line` | `title`, `rows: [{l, v, c?}]`, `color?`, `note?` — single-series polyline over the same row table (v2 shape wins). Both engines render **equal-spaced x today**; the v3 renderer must add time-proportional x (optional per-row `t` time value, step-2) + intraday markers so the ported PriceChart doesn't re-import HANDOFF finding 8 | all | v2 (single series, equal-spaced, chart `color`) (verified against live 2026-07-20) · v1 (same shape) · map (PriceChart JSX, equal-spaced — the finding) |
| `donut` | `title`, `rows: [{l, v, c?}]`, `note?` — field is `rows`, NOT `segments`; missing `c` falls back to the engine's 6-color palette; legend renders "l — v" | all | v2 (verified against live 2026-07-20) · v1 (same shape) |
| `bignum` | v2 (canonical): value = `rows[0].v`, plus `suffix?` (small unit), `sub?` (caption), `note?`. v1-vendored wrote `{value, d?, suffix?, color?}` instead — a real divergence found by the live diff; the v3 loader normalizes `value` → `rows:[{v}]` (§9.11) | all | v2 (`rows[0].v` + count-up) (verified against live 2026-07-20) · v1 (vendored engine, `value`-based shape) |
| `d3` | `renderer` (registered name), `data` (renderer-defined), `title`, `note?` — d3 adapter called with `(el, data, p)` where `p` is story-clock progress | all | step-2 (requirement: "animated d3.js charts driven by the story clock") |
| `custom` | `renderer`, `data` — escape hatch for ported JSX charts (HormuzShare, CrisisTimeline, …) registered in code | all | step-2 (port aid; prefer declarative types) |

### 4.8 Map marker owned by the chapter

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `pin` | `{label, sub?, color?}` — labeled marker dropped at this chapter's `cam` target | no | `S/2d`, M | v1 (drawn at `cam.x/y`, visible near its chapter) |

### 4.9 3D interactions & story graph (new capabilities)

| Field | Type | Req | Consumed by | Today |
| --- | --- | --- | --- | --- |
| `spin` | `[{object, axis: "x"\|"y"\|"z", turns, from?, to?}]` — scene objects rotate with scroll progress. `from`/`to` are in **chapter-index units** (the continuous chapter index p that drives the camera: 0 = first chapter, N−1 = last — decision MADE, §9.12); default: the owning chapter's span (reference engine seeds `i−0.55 … i+0.55`). Story-clock rule unchanged — pure function of progress, scrubbing back unwinds; reduced-motion → final rotation, no tween | no | `S/3d`, `S/z` (object ids are scene-code names) | engine-3d reference (chapter-index units) |
| `portal` | `{object, trigger: "click"\|"scroll", target: storyKey}` — dolly-into + crossfade to another story; always reversible (back affordance + pushState); scroll-trigger must announce itself | no | `S/*` (target may be any mode — e.g. map flyover inside a scroll site) | step-2 (SKILL.md spec) |
| `branches` | `[{target: storyKey, label, marker: {kind: "person"\|"event"\|"place", name, img?}}]` — marked detours; fork node on the timeline strip at this chapter's `tl`, visited state, exact-position save/restore on return, breadcrumb mandatory | no | `S/*` | step-2 (SKILL.md spec) |

---

## 5. Gate object (cover / start gate)

All fields optional; engine falls back to its built-in defaults (v1
`readGateDefaults`).

| Field | Type | Consumed by | Today |
| --- | --- | --- | --- |
| `kicker`, `title`, `sub`, `prov` | string (HTML ok; `<em>` in title = accent italics; empty `prov` = hidden) | all | v1 · v2 (all four) (verified against live 2026-07-20) |
| `button` | string — begin-button text | all | v1 · v2 (verified against live 2026-07-20) |
| `tlStart`, `tlEnd` | string — timeline strip end labels | `S/*` | v1 |
| `bg` | string — background photo/video path (empty = none) | all | v1 · v2 (verified against live 2026-07-20) |
| `bgKind` | `"auto"` \| `"image"` \| `"video"` | all | v1. v2 has no field — it auto-detects video by extension (`mp4\|mov\|webm\|m4v`) (verified against live 2026-07-20) |
| `bgOpacity` | number 0–1 (default: v1 0.35, v2 0.45) | all | v1 · v2 (verified against live 2026-07-20) |
| `bgFit` | `"cover"` \| `"contain"` (default cover) | all | v1 (editor-added) |
| `bgPosX`, `bgPosY` | number 0–100 % (default 50) | all | v1 (editor-added) |
| `bgZoom` | number ≥1 (default 1) | all | v1 (editor-added) |
| `links` | `{label, href}[]` — links on the gate; in v2 the same list also renders as the persistent top-nav for the whole flight (one list drives both) | all | v2 (gate `links[]`) (verified against live 2026-07-20) |

---

## 6. Pins & lines (global map overlay — `map2d` backdrops)

**Pin**: `{lon, lat, name, sub?, ch, color?, anchor?, dx?, dy?}` — real place, one pin
per place; `anchor:"end"` + negative `dx` flips the label left. Today: v1.

**Line**: `{from: [lon,lat], to: [lon,lat], ch, label?}` — animated flow line, labeled
at midpoint. Today: v1.

`ch` is a comma-separated list of **chapter indexes** (`"0,4"`); a pin/line fades in
when scroll/timeline progress is within ±0.85 of a listed chapter. Index-based refs
are the standing corruption hazard — the editor must remap them on every
insert/delete/swap (`shiftPinCh`/`edSwapPinCh`), and §9.6 proposes key-based refs.

---

## 7. Edit mode — persistence & JSON export

Implements `story-common/reference/editing-contract.md`; this section fixes the
concrete shapes.

### 7.1 What persists where (localStorage registry)

All keys MUST be namespaced `story:<siteId>` (+ `:<storyKey>` where per-story) —
today's flat keys collide across stories on one origin (§9.8).

| Purpose | Canonical key (step-2) | Value | Today |
| --- | --- | --- | --- |
| Draft (whole story data, auto-saved ~350 ms after each edit; read only in `#edit`) | `story:<siteId>:draft` | the full §2 container **+ `pubFp`** — a fingerprint of the published story the draft was based on; on load, a draft whose `pubFp` no longer matches is set aside (`…:draft-stale`), never silently shadowing newer published edits (v2 mechanism, adopt in v3) | v1 `story-draft` = `{chapters, gate, pins, lines}` · v2 `rb-draft` = `{v:2, pubFp, gate, hud, chapters}` + `rb-draft-stale` (verified against live 2026-07-20) |
| Editor panel dock/position | `story:<siteId>:panel` | `{mode:"auto"\|"left"\|"right"\|"free", x?, y?}` | v1 `story-panel` · v2 `rb-panel` (verified against live 2026-07-20) |
| Director settings | `story:<siteId>:<storyKey>:director` | `{dwell, travel, pullback}` — **clamped + `Number.isFinite`-validated on load** (HANDOFF finding 1) | map: `hormuzstory:director` (unclamped — the finding) |
| Playhead (map pacing) | `story:<siteId>:<storyKey>:t` | number s, clamped to duration | map: Stage `persistKey` (`hormuzstory:t`) |
| Edit-gate flag (soft) | `story:<siteId>:admin` | `"1"`/`"0"` | map: `waterstory-admin` |
| ~~Field-level overrides~~ | — deprecated by v3 | — | map: `waterstory-overrides` (`desc:<id>` / `detail:<key>` keyed) — migrate per §8.4, then retire |

Rule: localStorage is **draft-only** per-browser state. Publishing must exit the
browser (file/JSON/KV below) — edits are never trapped in localStorage
(platform-requirements: "not per-browser only").

### 7.2 Gating

- Soft gate for local editing: `#edit` + pencil FAB rendered only on
  `file://`/`localhost` (v1 today). Requirements say **password-gated**: step-2 adds a
  password check in front of `#edit` (convenience gate, never claimed as security).
- Live deployed sites: the recharge-3d admin pattern is the reference — sign-in at
  `./admin` sets a session cookie; the page checks `GET api/me` and shows the pencil
  only to a signed-in admin (unauthenticated `#edit` visitors are bounced to the
  login page; anonymous visitors never see an edit affordance) (verified against
  live 2026-07-20).
- Edit chrome (pencil, Director panel, ed-bar) must never render into the
  exportable/published root — `showDirector` prop parallel to `showRail`
  (HANDOFF finding 5).

### 7.3 Publish / export shapes

**Data file** (primary; what a Save writes via File System Access API, download
fallback). A `.js` wrapper, not `.json`, so `file://` pages load it with a plain
`<script>` tag:

```js
/* story-data.js — edited <local datetime> via index.html#edit */
window.STORY_DATA = {
 "version": 3,
 "start": "main",
 "stories": { "main": { /* … */ } }
};
```

(v1's exact serializer: header comment + `JSON.stringify(data, null, 1)`. v2's:
header comment + `JSON.stringify(data, (k,v) => k[0]==='_' ? undefined : v, 1)` —
**underscore-prefixed runtime keys never persist** (e.g. the media cycle index
`_mi`); the v3 serializer must keep that filter — verified against live 2026-07-20.)

**JSON export/import** (v2 has import/export; step-2 standardizes): the identical
container object as `story-export.json` — no wrapper, no functions. Import accepts
all three generations and runs the §8 loader (precedent: the live v2 importer already
accepts both `story-data.js` and its older `flyover-cards.json` generation — verified
against live 2026-07-20).

**Live publish** (deployed sites): write the container to KV keeping the previous
version for one-step revert; media uploads to object storage; deployed data file is
the fallback, KV wins (editing-contract.md). (Live v2: `POST api/save` re-checks the
payload server-side and keeps the previous version for `POST api/revert`; media via
`POST api/upload` — all session-gated — verified against live 2026-07-20.)

**Guards (mandatory, all targets):**
- Empty-payload guard: refuse to write if serialized text is implausibly short
  (v1: >1500 chars; live v2: >600 chars — verified against live 2026-07-20), lacks
  the `window.STORY_DATA` marker (file target), or total chapters across all
  stories is 0.
- Keep `story-data.backup.js` beside the file; engine fails soft (console + visible
  hint) if the data file is missing/corrupt.
- Serializer/editor must **round-trip unknown fields untouched** — forward
  compatibility for fields this spec adds later.
- Editors must seed every list field (`paras/kpis/events/media/charts/sources/links/
  ctas`) on new chapters so panel editors always render (v1 gap, review item 3).

---

## 8. Migration rules

### 8.1 Detection (on load, in order)

1. `version >= 3` → canonical container.
2. No `version`, top-level `stories` object → early multi-story; treat as v3.
3. Top-level `"v": 2` → **v2** (the live recharge file carries this marker — verified
   against live 2026-07-20): wrap as `{version:3, start:"main", stories:{main: file}}`,
   backdrop `{kind:"video"}`; sort chapters by `vt` once (§4).
4. No version marker at all, top-level `chapters` array → **legacy single story**:
   wrap as in step 3, then classify:
   - any chapter has `vt` → **v2** (backdrop `{kind:"video"}`),
   - else chapters have `cam{x,y,s}` → **v1** (backdrop `{kind:"map2d"}` with the
     engine's built-in geometry until `backdrop` is authored).
5. Anything else → fail soft (console message + visible hint, never a white screen).

### 8.2 v1 files load unchanged

No on-disk rewrite. In-memory normalizations only:

| v1 | v3 |
| --- | --- |
| `chart: {title, rows, note}` (singular) | `charts: [{type:"bar", title, rows, note}]` |
| `kpis[].count` (number) + `kpis[].suffix` | `count: {to: count, suffix}` |
| `align` | kept (sugar; `pos` absent) |
| `quote: {text:"",by:"",src:""}` | treated as absent; serializer may omit |
| everything else (`gate`, `pins`, `lines`, chapter fields) | unchanged — v3 is a superset |

Saving from a v3 editor rewrites the file in canonical v3 form (that is the upgrade
path; the backup file covers regret).

### 8.3 v2 (recharge) files load unchanged

v2 shapes **are** the canonical shapes — verified against the live deployment
2026-07-20:

- container `{v: 2, gate, hud, chapters}`; `hud` is an object `{kicker, title, sub}`
- chapter `{key, short, kicker, title, lede, paras[], note, kpis[], links[],
  media[], charts[], vt, pos{x,y}, w, accent}`
- `kpis[]` `{value, label}` (HTML in `value`) · `links[]` `{label, href}` ·
  `media[]` `{kind:'image'|'video', src, caption?}` (array itself cycles ‹ ›) ·
  `charts[]` uniform `{type, title?, rows:[{l,v,c?}], color?, suffix?, sub?, note?}`
  · `pos` viewport-% (vw/vh) · `w` px · `accent` `"cyan"|"amber"`

The upgraded engine must keep accepting the deployed file byte-for-byte; only the
container wrap (§8.1.3) + the one-time `vt` sort (§4) happen in memory. In-memory
normalizations for fields where the two lineages diverge: v1-vendored bignum
`{value, d?, suffix?, color?}` → `rows:[{v: value}]`; a legacy string `hud` →
`{title}`. Serializing back out must preserve v2's underscore-key filter (§7.3).

### 8.4 story-map CH arrays map onto v3 (a port, not a runtime migration)

The map stories are JSX; porting is done by hand/tooling at step-2, per this table:

| story-map (code) | v3 (data) |
| --- | --- |
| `BASECH[i] = {key, n, short, camera:{x,y,scale}}` (hormuz) | chapter `{key, n, short, cam:{x,y,s}}` — `scale`→`s` |
| `CH[i] = {key, n, short, arrive, leave}` (water) | chapter `{key, n, short, timing:{arrive, leave}}` |
| `DEFAULTS {dwell, travel, pullback}` + `FIRST_ARRIVE` + `INTRO` (hormuz) | story `director {dwell, travel, pullback, firstArrive, intro}` |
| `CAM_T/X/Y/S/E` free keyframes (water) | story `camTrack` (lossless) or per-chapter `cam` + `timing` (lossy flatten — decide per story) |
| `Dash` props: `kicker`, `title`, `desc`, `accent`, `side`, `width` | chapter `kicker`, `title`, `lede`, `accent`, `align` (side) or `pos`, `w` |
| `stats: [{v, u, l, color, count:{to, fmt}}]` | `kpis: [{value:v, unit:u, label:l, tone/color, count:{to, prefix?, suffix?, decimals?}}]` — `fmt` closures become declarative (§9.2) |
| chart JSX (`HormuzShare`, `ChokeBars`, `Dumbbell`, `DormantList`, `ProposedBars`, `CrisisTimeline`, `PriceChart`, `ThesisBody`, water's `StepsFlow` etc.) | `charts[]` declarative types where one fits (`bar`, `dumbbell`, `line`); otherwise `{type:"custom", renderer:"<name>"}` with the component registered in engine code |
| `SRC` dictionary + `sources={[SRC.eia]}` | inline `sources: [{label, url}]` per chapter (dictionary flattened) |
| `TitleBlock` / intro sprite | story `gate` (map pacing renders it as the timed intro instead of a click gate) |
| hard-coded HUD line | story `hud` |
| `CrisisTimeline` step rows | chapter `events` (+ its stat boxes → `kpis` or a `bar` chart) |
| water `DETAILS[key] = {ref, title, paras, bullets, redline}` + `CARD_DESC`/`TITLE_COPY` | chapter `detail` block (step-2 field, §4.5) / `lede` / gate copy |
| water `AdminCtx` overrides (`desc:<id>`, `detail:<key>` in `waterstory-overrides`) | apply overrides into the ported data once, export, then delete the key (§7.1) |
| `chapterAtIn` 2 s lookahead | engine concern; fold in HANDOFF finding 7 (`min(2, travel/2)`) |
| App props `autoplay`, `showRail` | embed/runtime props, not story data (add `showDirector`, finding 5) |

Scene art (LAND paths, ROUTE polyline + `drawnAt`, sea/region label tables) stays
code, registered as the story's scene per §3.1 — pins/lines migrate only where they
are generic labeled markers.

---

## 9. Divergences that must be resolved in code

Each is a real conflict between sources; the schema takes a position above, but the
step-2 build must land the code decision.

1. **`camera.scale` vs `cam.s`** — map stories say `scale`, v1 says `s` (v2 has no
   2D cam at all — its camera field is `vt`). Canonical: `s`. Rename at port; loader
   may alias `scale`→`s` for tolerance.
2. **Three KPI shapes** (v1 `{value,count,suffix,label,tone}`, map
   `{v,u,l,color,count:{to,fmt}}`, v2 `{value,label}` with HTML in `value` — verified
   against live 2026-07-20) — one KPI component. Map's `fmt`
   **closures are not serializable**: replace with declarative
   `{prefix, suffix, decimals}`; decide whether `tone` accepts raw CSS colors (map
   passes hexes) or only named tones (v2's card `accent` is already a two-name enum,
   §4.4).
3. **`chart` singular vs `charts[]` vs JSX components** — engine renders `charts[]`
   via a type registry; v1 singular is load-normalized; a declarative `dumbbell`
   renderer must be built (today it exists only as hormuz JSX); the shared `line`
   renderer must be time-proportional with intraday markers (finding 8) so the ported
   PriceChart doesn't re-import its bug.
4. **Card placement triple** (`align` vs `pos{x,y}+w` vs `side+width+top`) — one
   layout resolver, `pos` preferred. Unit clash: confirm v2's `pos`/`w` units against
   the live file; cap widths in stage units, never vw inside a scaled stage
   (finding 4).
5. **Timing model split** — scroll derives anchors from layout; map needs
   `arrive/leave` (director-generated or explicit `timing`). The engine story-kit
   must serve both from one chapter array, re-clamping the playhead when Director
   edits shrink the duration (finding 2) and shrinking the chapter-highlight
   lookahead to `min(2, travel/2)` (finding 7).
6. **Index-based `ch` refs on pins/lines** (`"0,4"`) — remap-on-edit machinery works
   but is the standing bug class; decide index→**chapter-key refs** (`"intro,finale"`)
   with a loader shim for numeric legacy, especially before multi-story multiplies
   index spaces.
7. **Map-mode editing is below contract** — localStorage field-overrides, text-only,
   no numbers, no export (review item 8; findings 13/14). Map engines must adopt the
   whole-story draft + file/JSON export of §7, then retire `desc:`-keyed overrides.
8. **localStorage key collisions** — `story-draft`, `hormuzstory:*`, `waterstory-*`
   are unscoped; adopt the `story:<siteId>[:<storyKey>]:…` scheme (§7.1) with a
   one-time read of legacy keys.
9. **Editor completeness gap** — v1 chart/CTA panels render only when the field
   already exists; seed all list fields on chapter creation + add "add chart/CTA"
   affordances (review item 3).
10. **Settings validation on load** — `loadSettings` must clamp + `Number.isFinite`
    every numeric (finding 1); generalize: every numeric schema field is validated
    on load, strings never concatenate into math.
11. **v2 shapes taken on description, not source** — gallery item shape, `pos`/`w`
    units, exact chart-type payloads (`line`, `donut`, `bignum` row shapes) and the
    gate/chapter `links[]` field names were reconstructed from
    `skills-review-2026-07-20.md` + SKILL.md, not read from the deployed file.
    First step-2 task: diff this spec against the live recharge `STORY_DATA` and
    amend — the deployed shape wins.
12. **`spin[].from/to` units — DECIDED 2026-07-20: chapter-index units.** The
    ambiguity was which progress space: whole-story chapter-index `p` (0 = first
    chapter, N−1 = last) vs chapter-local 0–1. The engine-3d reference implements
    chapter-index `p` — the same value that drives the camera — so that is the
    canonical unit; default span is the owning chapter's (`i−0.55 … i+0.55`).
    SKILL.md's spin bullet and §4.9 now state it. The unified engine must keep
    all three in agreement (story-clock rule holds either way).
13. **Water's `detail` overlay has no v1/v2 home** — this spec adds `chapter.detail`
    (step-2). Build it (or consciously drop the water story's click-through overlays
    at port and fold their copy into `paras`).
14. **Multi-story container is implemented nowhere** — `{start, stories}` acceptance,
    per-story backdrop switching, branch save/return-exact-position, breadcrumb, and
    per-story `pushState` all land together; `portal`/`branches` fields are dead data
    until then. Deleting a targeted story must warn (editor rule).
15. **Chart-type naming** — v2 says `bar|line|donut|bignum`; requirements say "bars,
    dumbbell, line/price, donut, KPI tiles". Canonical enum here follows v2 (`bar`,
    `line`, `donut`, `bignum`) + `dumbbell`, `d3`, `custom`; KPI tiles are the
    chapter's `kpis[]`, not a chart type. Update prose that says "bars" when code
    lands.
16. **Edit chrome in the exportable root** — DirectorPanel bakes into video exports
    (finding 5); add `showDirector` and keep every edit affordance outside the
    export/publish tree in both modes (v1's pencil gating is the parallel).
