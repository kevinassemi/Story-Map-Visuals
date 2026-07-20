# story-scroll reference engine (template)

A complete, working scroll-driven story site with dummy demo content (San Francisco Bay
geography). Vendored from a production story site with all story content replaced by
self-describing template text. Zero dependencies, one engine file, works from `file://`.
The page makes **no runtime network requests** — with one sanctioned exception: a
`youtube` media block injects its YouTube iframe **only after the reader clicks play**
(until then it shows a local poster or a built-in placeholder).

To start a new story:

1. **Copy this folder** to the story's home and create an empty `media/` beside
   `index.html`.
2. **Fetch the basemap(s)** — real imagery at the exact bbox in `index.html`'s
   GEO/PROJECTION section. Two-file convention, both fetched at the **same bbox/size**
   (recipes for each style: `../../../story-common/reference/basemap.md`):
   - `basemap.jpg` — the **hybrid aerial** style (real imagery + labeled reference
     layer; the platform default).
   - `basemap-simple.jpg` — an optional **simpler base** (e.g. a clean vector/political
     style) for stories where aerial texture fights the overlay.
   `gate.basemapStyle` in `story-data.js` (`"hybrid"`, the default, or `"simple"`)
   picks which file loads; the editor's **Cover page** carries the toggle and swaps
   the map live, no reload. Changing the region = change the bbox constants AND
   fetch imagery to match. Either file may be absent — the engine hides a missing
   basemap gracefully (so you can ship hybrid-only and add the simple base later).
3. **Replace `story-data.js`** — every content field lives there
   (`window.STORY_DATA = { gate, pins, lines, chapters }`); the dummy chapters
   demonstrate every block type (KPIs; charts of every type; the seven media kinds;
   events; quote; CTAs; per-chapter pins). Edit by hand or open `index.html#edit`
   (from `file://` or localhost a floating ✏️ pencil offers the same).
4. **Keep a `story-data.backup.js`** copy beside the data file once real content
   exists — the engine fails soft and points at it if the data file is missing.

## Blocks the engine renders

- **Media kinds** (`chapters[].media[]`):
  - `image` — single photo.
  - `gallery` — `{kind:'gallery', items:[{src,caption}…]}`; readers cycle the photos
    with ‹ › arrows (wrap-around), each photo carrying its own caption and a
    "n / total" counter. A missing file shows its labeled slot inside the frame
    without breaking the arrows.
  - `video` — local video file, optional poster.
  - `youtube` — `{kind:'youtube', id, caption, poster?}`; renders a play affordance
    over a **local** poster (or a built-in placeholder). Nothing is requested from
    YouTube until the reader presses play; only then is the iframe
    (youtube-nocookie.com) injected. Keep `poster` a local `media/` file or the
    offline guarantee breaks.
  - `audio`, `ba` (before/after slider), `chat` (typed bubbles).
  - Any missing file renders a labeled EVIDENCE SLOT placeholder — the site never
    looks broken while media is pending.
- **Charts** (`chapters[].charts[]`): an array of
  `{type:'bar'|'dumbbell'|'line'|'donut'|'bignum', title, rows|value, note}` — each
  renders as data-driven inline SVG with **direct value labels** and a hidden
  `<table>` twin behind the "Table" button (chart-honesty rules). Entrance tweens —
  line draw, dumbbell slide, donut sweep, big-number count-up — fire once on first
  view, **latch, and never replay on scroll-back**; `prefers-reduced-motion` readers
  (and panes without animation frames) get the finished chart immediately.
  `dumbbell` rows are before → after pairs `{l, a, b, da?, db?, ca?, cb?}` (label,
  before/after values, printed end labels, dot colors): each row draws a track, two
  dots + a connector, and a direct label on the outer side of each dot; the entrance
  tween slides the after-dot from a to b. `bignum` takes
  `value` (the number, drives the count-up) plus optional `d` (display text, e.g.
  `"$5.65M"`) and `suffix`. The **legacy single `chart:{title,rows,note}` field
  still renders** (as bars, ahead of `charts[]`); opening that chapter in the
  editor migrates it into `charts[]` for the next save.
- Everything else: kicker/when/title/lede/paras (HTML allowed), pull quote,
  KPI tiles (one-time count-ups), dated event rows, source chips, CTA buttons,
  per-chapter map pin.

## The editor (`#edit`)

Every field above is editable in the side panel — **including adding charts and CTAs
to chapters that never had one** (both ＋ add lists are always present) and editing
every `charts[]` type (switching a chart's type converts its rows so nothing renders
broken — e.g. bar → dumbbell seeds each bar's value as the after value). The **Cover
page** panel also holds the basemap style toggle (hybrid aerial ⇄ simpler base, the
`gate.basemapStyle` field). ✚ adds chapters, 🗑 deletes, ↑/↓ reorder (pin/line chapter
indices remap automatically). 💾 Save rewrites `story-data.js` (File System Access
API, download fallback), guarded so an empty story is never written.

### Soft edit password (`gate.editPass`) — NOT security

Empty (the template default) = the editor opens freely. Set a word and opening
`#edit` prompts for it once per browser session (sessionStorage remembers a correct
entry; a wrong or cancelled prompt drops back to the reader view). **This is a
plain-text courtesy gate, not security**: the password sits readable inside
`story-data.js`, so anyone who views source can find it. It only keeps casual
visitors from wandering into the editor on a shared link. For real protection,
access-control the hosting itself (`../../../story-common/reference/deploy.md`).

## Engine clocks (for maintainers)

Scroll position drives the story clock (camera, reveals, timeline fill). A second
tiny clock — **ambient-t** (`ambientT` in `index.html`) — drives ambient motion: the
marching flow-line dashes. It advances by real elapsed time only when frames actually
render (the rAF loop, or direct `step()` calls in rAF-frozen panes — no timers), so
ambience keeps moving while the reader idles, never rewinds or jumps when they scrub
the story back, and freezes under `prefers-reduced-motion`.

Rules that govern what goes in a story: `../../../story-common/reference/`
(data-integrity, chart-honesty, media-exhibits, editing-contract, deploy) and the
story-scroll `SKILL.md` two levels up.
