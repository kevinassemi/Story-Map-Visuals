# story-scroll reference engine — depth-scroll 3D (backdrop mode 4)

A complete, working reference for the **depth-scroll 3D timeline**: chapters are
stations laid out along the z axis and scrolling dollies the camera station to
station. Implements the designs in `../../SKILL.md` — sections "Backdrop modes"
(mode 4), "3D interactions" (scroll-spin, image portals) and "Multi-story sites &
branching timelines" — with dummy, self-describing template content only.

```
index.html               the engine (content-free; ES module)
story-data.js            ALL content — multi-story shape {start, stories:{...}}
vendor/three.module.js   three.js r160 module build, vendored locally (MIT)
```

## What the template demonstrates (station by station)

| Station | Pattern |
| --- | --- |
| main 00 | Dual CatmullRom camera path (position + lookAt), fog depth cues, screen-space cards fading by station proximity |
| main 01 | `spin[]` — an object rotating on the **story clock** (scroll progress; scrubbing back unwinds it) |
| main 02 | `branches[]` — a labeled person marker + a gold **fork node** on the timeline strip; exact-return detour into `the-1994-detour` |
| main 03 | `portal` — click the rim-lit frame: camera dollies in, **crossfades** into `inside-the-relay` (a genuinely different scene) |
| main 04 | `aim` lookAt override; recap card |
| detour end / relay end | `endReturn` button; branch end **auto-returns** after a brief beat |

Navigation contract (per SKILL.md): entering a branch or portal saves the exact
scroll position of the story you left; the fixed "← Back to …" chip, the return
button, browser Back (one `pushState` per story level) and branch auto-return all
restore it exactly. A breadcrumb chip shows the level whenever you are off the
main line. Fork nodes take a visited state once traveled.

## Running it

Everything is local — **no runtime network calls, works fully offline**. But the
engine imports `./vendor/three.module.js` as an ES module, and Chromium/Firefox
block module imports from `file://` pages. So unlike the 2D engine (`../engine/`),
double-clicking `index.html` shows the fail-soft notice instead of the scene.
Serve the folder over localhost instead (offline is fine):

```
python -m http.server 8080        # or: npx serve .
# open http://localhost:8080/
```

This is the one deviation from the 2D engine's double-click property; the page
itself explains it if opened via `file://` (no white screen — the classic-script
watchdog shows the notice above).

## Editing content

Replace the dummy chapters in `story-data.js`. The schema is documented in that
file's header comment: per-story `label / mode / theme / tlStart / tlEnd / gate /
chapters`, per-chapter `station{x,y,z,kind,name} / cam / aim / spin[] / portal /
branches[] / endReturn` plus the familiar v1 card fields (`kicker, when, tl,
title, lede, paras, sources, align, accent`). A v1 single-story file (no
`stories` wrapper) still loads — the engine wraps it as `{start:'main',
stories:{main:…}}`. Keep a `story-data.backup.js` beside the data file; the
engine fails soft (console message + notice, not a white screen) if the data file
is missing or empty.

## Editing — "where the camera flies" (`#edit`)

Open `index.html#edit`. The editor covers **camera geometry only**: for the
station you are parked at it exposes `station` x/y/z, the camera offset
dx/dy/dz (with dz doubling as a zoom slider) and an optional `aim` override.
Every change flies the camera live — station meshes and both CatmullRom curves
derive from the same numbers, so the scene is rebuilt and the view updates as
you type. Scroll to another station and the panel follows you; the bar's
dropdown switches story (branch/portal targets are edited the same way).

Persistence matches the 2D engine's contract: edits autosave as a **draft** in
namespaced `localStorage` (read only in `#edit`, so visitors never see drafts,
and a draft with no chapters is ignored rather than bricking the boot),
**💾 Save** rewrites `story-data.js` through the File System Access API with a
download fallback, and both Save and Download refuse an **empty payload** so a
broken page can never blank the data file. An optional `gate.editPass` on the
start story is a plain-text courtesy lock, **not security**.

Text, media, chart and structural editing deliberately stay out of scope here —
that is the 2D engine's panel (`../engine/`).

## Accessibility and device tiering

- **prefers-reduced-motion**: the camera snaps between stations (no dolly), the
  active card shows at full opacity, portals swap instantly (no dolly tween, no
  crossfade), and `spin[]` objects are set to their final rotation.
- Every 3D interaction has a DOM twin: the branch/portal/return **chips on the
  cards** trigger the same actions as clicking scene objects, so keyboard and
  touch readers are never locked out of navigation.
- Pixel ratio is capped at 2 (`renderer.setPixelRatio(min(devicePixelRatio, 2))`).
- Loading state: the start gate's Begin button stays disabled ("Preparing
  scene…") until the engine and scenes are built.

## Static fallback (mandatory for production 3D — see SKILL.md anti-patterns)

If WebGL is unavailable (or on low-end devices), the engine shows the fail-soft
notice, but a shipped story should do better: **pre-render one frame per story**
(open the site on a desktop, screenshot each story's opening station, save as
`fallback-main.jpg` etc.), then show that image full-viewport with the same
scroll-driven cards when `new WebGLRenderer()` throws. The cards and timeline
strip are plain DOM and keep working without the canvas; only the backdrop needs
the substitute. The same image doubles as a share/OG poster.

## Verifying 3D work

The `threejs-devtools` MCP plugin bridges into the live page (scene tree, camera
set, screenshots, perf) — see SKILL.md "Verifying 3D work". The engine also
exposes `window.__ENGINE` `{renderer, camera, scene, p, story, depth,
enter(key, via), step()}` for headless self-tests: e.g.
`__ENGINE.enter('inside-the-relay','portal')` then assert `__ENGINE.depth === 2`
and `history.back()` returns you to the saved scroll position.

## Vendored three.js

`vendor/three.module.js` is the unmodified `three@0.160.0` module build
(MIT license, header retained in the file). To update:
`curl -L https://unpkg.com/three@<version>/build/three.module.js -o
vendor/three.module.js` — then re-test; this engine uses only stable core APIs
(CatmullRomCurve3, Fog, Raycaster, CanvasTexture, Sprite, standard
materials/geometries).

Related patterns in the wild: the scrubbed-video and live-3D backdrop lineage
referenced by SKILL.md runs publicly at
https://kevin-water.kevin-d72.workers.dev/recharge-3d.
