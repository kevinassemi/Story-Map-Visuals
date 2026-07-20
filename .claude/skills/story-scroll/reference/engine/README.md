# story-scroll reference engine (template)

A complete, working scroll-driven story site with dummy demo content (San Francisco Bay
geography). Vendored from a production story site with all story content replaced by
self-describing template text.

To start a new story:

1. **Copy this folder** to the story's home and create an empty `media/` beside
   `index.html`.
2. **Fetch `basemap.jpg`** — real imagery at the exact bbox in `index.html`'s
   GEO/PROJECTION section (recipe: `../../../story-common/reference/basemap.md`).
   Changing the region = change the bbox constants AND fetch imagery to match.
   Until the file exists the engine hides the missing basemap gracefully.
3. **Replace `story-data.js`** — every content field lives there
   (`window.STORY_DATA = { gate, pins, lines, chapters }`); the dummy chapters
   demonstrate every block type (KPIs, chart, all five media kinds, events, quote,
   CTAs, per-chapter pins). Edit by hand or open `index.html#edit` (from `file://` or
   localhost a floating ✏️ pencil offers the same).
4. **Keep a `story-data.backup.js`** copy beside the data file once real content
   exists — the engine fails soft and points at it if the data file is missing.

Rules that govern what goes in a story: `../../../story-common/reference/`
(data-integrity, chart-honesty, media-exhibits, editing-contract, deploy) and the
story-scroll `SKILL.md` two levels up.
