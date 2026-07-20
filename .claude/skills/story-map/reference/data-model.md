# Engine API & story structure

The engine (`engine/animations.jsx`) is a tiny React-based timeline. It attaches these
globals (your `story.jsx` destructures them on line 1):

```js
const { Stage, Sprite, useSprite, useTime, useTimeline, Easing, interpolate, animate, clamp } = window;
```

Also available on `window`: `TextSprite`, `ImageSprite`, `RectSprite`, `VideoSprite`,
`PlaybackBar`, `TimelineContext`, `SpriteContext`. React/ReactDOM are globals too
(`React`, `ReactDOM`). (`VideoSprite` is the piece a video-flyover backdrop builds on —
see `optional-features.md` → *3D / video flyover backdrop*.)

## Core primitives

- **`<Stage width height duration background persistKey autoplay loop>`** — the root. Renders a
  fixed `width×height` canvas (design in a stable coordinate space, e.g. `1920×1080`) and
  **auto-scales it to fit any viewport**, with a playback bar below. Provides the timeline to
  all children. `duration` is seconds; `persistKey` namespaces the saved playhead (the build's
  "start at beginning" clears `<persistKey>:t`).
- **`useTime()`** → the current global time in seconds (re-renders each frame while playing).
- **`useTimeline()`** → `{ time, duration, playing, setTime, setPlaying }` — drive/seek playback
  (used by the chapter rail and `StartControl`).
- **`<Sprite start={s} end={e}>`** — mounts children only within `[start,end]` seconds and
  provides a **local** clock. Use it to place a dashboard/label at its chapter's time window.
- **`useSprite()`** → `{ localTime, duration }` — time **relative to the enclosing Sprite**
  (0 at `start`). This is how you fade/slide a card in and out:
  ```js
  const { localTime, duration } = useSprite();
  const enter = Easing.easeOutCubic(clamp(localTime / 0.7, 0, 1));
  const exit  = Easing.easeInCubic(clamp((localTime - (duration - 0.6)) / 0.6, 0, 1));
  const opacity = enter * (1 - exit);
  ```
- **`Easing.*`** — `easeOutCubic`, `easeInCubic`, `easeInOutCubic`, `easeOutQuint`, `linear`, …
  Take/return 0..1.
- **`clamp(v, min, max)`**, **`interpolate(t, [inA,inB], [outA,outB])`**, **`animate(...)`** —
  math helpers for tweens and remapping.
- **`<TextSprite>` / `<ImageSprite>` / `<RectSprite>`** — declarative sprites (auto fade/scale
  in+out) if you prefer them to hand-rolled SVG. `ImageSprite` supports a Ken-Burns drift.

## Story structure (mirror the water-abundance example)

A `story.jsx` typically defines, in order:

1. **`const DUR = <seconds>`** — total runtime, passed to `<Stage duration={DUR}>`.
2. **`const CH = [...]`** — the chapter table (the single source of truth). Each entry:
   `{ key, n, short, title, arrive, camera: { x, y, scale } , ... }` where `arrive` is the
   second the camera lands and `camera` is the pan/zoom target. Add a `chapterAt(t)` helper.
3. **Geo / feature data** — coordinate registries for pins, routes, regions (in the Stage's
   coordinate space, or projected once at boot).
4. **`WorldLayer`** — the map. An `<svg>`/`<g id="world">` wrapping
   `<image href="ca-basemap.jpg" .../>` (the build rewrites the filename to your basemap) plus
   feature `<g>`s. Compute a per-frame transform from `useTime()` that eases between
   `CH[i].camera` and `CH[i+1].camera` (parabolic zoom = climb out, travel, dive in). Toggle
   feature-layer opacity/`stroke-dashoffset` by chapter to reveal routes and "flow".
5. **`OverlayLayer`** — screen-space (not zoomed). Holds the HUD and, per chapter, a
   **dashboard** wrapped in `<Sprite start end>` so it appears at that chapter. Dashboards are
   plain absolutely-positioned HTML/SVG: KPI tiles, charts (see `chart-recipes.md`), captions.
6. **`Narrator`** (optional) — copy verbatim from the example for voiceover. It reads a
   `NARRATION = [{ at: <sec>, id, file: 'audio/narration-<id>.wav' }]` array, plays via Web
   Audio (iOS-safe), renders the mute button, and exposes `window.__wsUnlock` for the start
   screen. One entry per chapter; `file` names map to `assets/audio/narration-<id>.mp3`.
7. **`ChapterRail`** — the clickable chapter chips (uses `useTimeline().setTime`).
8. **`StartControl`** — copy verbatim; exposes `window.__wsRestart` (jump to 0 + play) so the
   start screen begins from the top.
9. **`function <AppGlobal>(props){ return <Stage ...>{layers}</Stage> }`** then
   **`window.<AppGlobal> = <AppGlobal>`** — must match `config.json` `appGlobal`.

## What the build injects (don't rebuild these in story.jsx)

The build wraps your story with: the **start-gate** ("Begin with sound" → unlock audio +
fullscreen + restart), the **rotate hint** (mobile only), the optional **support ticket**,
inlined **fonts + React**, mobile control sizing, and the "**start from the beginning**"
playhead reset. Your `story.jsx` only needs the Stage + layers above. Hooks the build relies
on: `window.__wsUnlock` (from `Narrator`) and `window.__wsRestart` (from `StartControl`) — keep
both if you use the start screen.

## Asset conventions

- Basemap: referenced in `story.jsx` as the literal `"ca-basemap.jpg"`; the build maps it to
  `stories/<name>/assets/basemap.jpg` (inlined for single-file, streamed for multi-file).
- Audio: `NARRATION[].file` = `'audio/narration-<id>.wav'`; the build maps each to
  `stories/<name>/assets/audio/narration-<id>.mp3`.
- Keep the coordinate space stable (e.g. `1920×1080`); the Stage handles all screen scaling.
