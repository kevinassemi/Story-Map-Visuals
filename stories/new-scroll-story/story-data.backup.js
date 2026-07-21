/* story-data.js — TEMPLATE (dummy content, San Francisco Bay demo geography).
   ALL site content lives in this one file as window.STORY_DATA; index.html is the
   content-free engine that renders it. Edit visually via index.html#edit (the editor
   rewrites this file), or by hand here. Keep a story-data.backup.js beside it.
   gate.editPass: "" = the editor opens freely; set a word to soft-lock #edit behind
   a prompt (PLAIN TEXT — a courtesy gate, not security; see README.md).
   gate.basemapStyle: 'hybrid' (default → basemap.jpg) or 'simple' (→ basemap-simple.jpg)
   picks which basemap file loads; toggle it on the editor's Cover page (see README.md).
   Charts: chapters[].charts is an array of {type:'bar'|'dumbbell'|'line'|'donut'|'bignum', …};
   the legacy single chapters[].chart {title,rows,note} still renders (as bars).
   Camera coords are world pixels under the projection in index.html:
   bbox -123.6,36.98,-121.2,38.6 · 3000x2560 · x=(lon+123.6)*1250 · y=(38.6-lat)*1580.25 */
window.STORY_DATA = {
 "gate": {
  "kicker": "A story template &nbsp;·&nbsp; Somewhere, 2019–2025",
  "title": "Your Story <em>Title Here</em>",
  "sub": "One or two sentences that set the story up. Edit everything on this cover — including a background photo or video — from the visual editor's \"Cover page\" button.",
  "prov": "DRAWN FROM: name your source types here (documents · records · interviews). Sources are cited on every panel.",
  "button": "Begin the story",
  "tlStart": "2019",
  "tlEnd": "2025",
  "bg": "",
  "bgKind": "auto",
  "bgOpacity": 0.35,
  "basemapStyle": "hybrid",
  "editPass": ""
 },
 "pins": [
  { "lon": -122.478, "lat": 37.819, "name": "GOLDEN GATE", "sub": "a pin visible during chapters 0 and 4", "ch": "0,4", "color": "#e8b64c" },
  { "lon": -122.423, "lat": 37.827, "name": "ALCATRAZ", "sub": "pins fade in near their chapter", "ch": "1", "color": "#ff5c5c" },
  { "lon": -122.32, "lat": 37.796, "name": "OAKLAND", "sub": "anchor/dx flip a label to the left", "ch": "2", "color": "#5aa2e8", "anchor": "end", "dx": -38 },
  { "lon": -121.89, "lat": 37.335, "name": "SAN JOSE", "sub": "one pin per real place", "ch": "3", "color": "#57b98a" }
 ],
 "lines": [
  { "from": [-122.32, 37.796], "to": [-121.69, 38.16], "ch": "4", "label": "an animated flow line, labeled at its midpoint" }
 ],
 "chapters": [
  {
   "key": "intro",
   "short": "The opening",
   "kicker": "Part one",
   "when": "Spring 2019",
   "tl": 0,
   "cam": { "x": 1403, "y": 1234, "s": 0.85 },
   "align": "",
   "title": "An opening chapter that states the story's premise",
   "lede": "This is the lede — one bold-reading paragraph. HTML works: <strong>bold</strong>, <em class=\"hl\">gold highlights</em>, and <a href=\"https://example.com\" target=\"_blank\">links</a>.",
   "paras": [
    "Regular paragraphs follow the lede. Replace all of this with your story. Scroll order is the order of this array; the timeline strip up top places each chapter's dot by its <strong>tl</strong> value (0–1), so telling order and true chronology can differ honestly.",
    "The camera flies to this chapter's <strong>cam</strong> target as the card scrolls in — set it in the editor under “where the map flies”."
   ],
   "quote": { "text": "", "by": "", "src": "" },
   "kpis": [],
   "events": [],
   "media": [],
   "sources": [
    { "label": "SOURCE TYPE · description", "hot": true },
    { "label": "a clickable source chip", "url": "https://example.com" }
   ]
  },
  {
   "key": "numbers",
   "short": "The numbers",
   "kicker": "Part two",
   "when": "2020–2021",
   "tl": 0.18,
   "cam": { "x": 1471, "y": 1222, "s": 1.15 },
   "align": "left",
   "title": "A chapter built on KPIs and charts of every type",
   "lede": "KPI tiles count up on first view. Below them, <strong>charts</strong> holds any number of charts — bar, dumbbell, line, donut, or one big number — each drawn from plain data rows with direct value labels and a Table button (the accessible twin). Entrance animations run once, then latch: scrolling away and back never replays them. Real numbers only — ranges stay ranges (see the skill's chart-honesty rules).",
   "paras": [],
   "quote": { "text": "", "by": "", "src": "" },
   "kpis": [
    { "value": "1,240", "count": 1240, "label": "a count-up KPI (red, the default tone)" },
    { "value": "$3.5M–$5M", "label": "a range shown AS a range — no fabricated midpoint", "tone": "gold" },
    { "value": "87%", "count": 87, "suffix": "%", "label": "count-up with a suffix", "tone": "blue" }
   ],
   "events": [],
   "media": [],
   "chart": {
    "title": "Example horizontal bar chart (the legacy single-chart field)",
    "rows": [
     { "l": "First item", "v": 42, "d": "42 units", "c": "#5aa2e8" },
     { "l": "Second item", "v": 118, "d": "118 units", "c": "#e8b64c" },
     { "l": "Third item", "v": 77, "d": "77 units", "c": "#ff5c5c" }
    ],
    "note": "v sets bar length · d is the printed label. This uses the older single chart:{} field, which still renders — new stories should use the charts:[] list below (the editor migrates this one automatically when you edit this chapter)."
   },
   "charts": [
    {
     "type": "line",
     "title": "A line chart (charts[] · type:line)",
     "color": "#5aa2e8",
     "rows": [
      { "l": "2020", "v": 12 },
      { "l": "2021", "v": 34 },
      { "l": "2022", "v": 29, "d": "29 units" },
      { "l": "2023", "v": 55 },
      { "l": "2024", "v": 71 }
     ],
     "note": "Every point carries a direct value label (set d to override the printed text). The line draws itself on first view, from a zero-based scale."
    },
    {
     "type": "dumbbell",
     "title": "A dumbbell chart (charts[] · type:dumbbell)",
     "rows": [
      { "l": "First measure — defaults: gray before-dot, red after-dot", "a": 12, "b": 44 },
      { "l": "Second measure — custom end labels and colors, a decrease", "a": 61, "b": 38, "da": "61 units", "db": "38 units", "ca": "#5aa2e8", "cb": "#e8b64c" },
      { "l": "Third measure — no change: the dots sit together", "a": 25, "b": 25 }
     ],
     "note": "Each row is a before → after pair on a shared zero-based track: a is the before value, b the after value. The after-dot slides from a to b once on first view, then latches. da/db override the printed end labels; ca/cb recolor the dots."
    },
    {
     "type": "donut",
     "title": "A donut chart (charts[] · type:donut)",
     "rows": [
      { "l": "First share", "v": 46, "c": "#5aa2e8" },
      { "l": "Second share", "v": 31, "c": "#e8b64c" },
      { "l": "Everything else", "v": 23, "c": "#6b7686", "d": "23 · 23% — gray for “the rest”" }
     ],
     "note": "Slices sweep in once; the legend prints every value and share; the center shows the total of the v values."
    },
    {
     "type": "bignum",
     "title": "One big number (charts[] · type:bignum)",
     "value": 5650000,
     "d": "$5.65M",
     "note": "value drives the one-time count-up; d is the text finally shown (leave it empty to show the number itself). Latches after first view."
    }
   ],
   "sources": [ { "label": "DATA · where these numbers come from", "hot": true } ]
  },
  {
   "key": "exhibits",
   "short": "The exhibits",
   "kicker": "Part three",
   "when": "2022",
   "tl": 0.42,
   "cam": { "x": 1600, "y": 1271, "s": 1.0 },
   "align": "",
   "title": "Every media exhibit type, in one chapter",
   "lede": "None of these files exist yet, so the file-based blocks render their labeled EVIDENCE SLOT placeholders — the site never looks broken while media is pending. Drop real files in media/ (or use the editor's 📁 pick button, which copies them for you). The gallery cycles with ‹ › arrows; the YouTube block needs no file at all and loads nothing from YouTube until the reader presses play.",
   "paras": [],
   "quote": { "text": "", "by": "", "src": "" },
   "kpis": [],
   "events": [],
   "media": [
    { "kind": "image", "src": "media/example-photo.jpg", "caption": "A photo exhibit — caption text sits in the header bar.", "missing": "Describe what belongs here so the placeholder still tells the story." },
    { "kind": "gallery", "caption": "A photo gallery — ‹ › arrows cycle the photos; each has its own caption.", "missing": "List what the gallery will show once its photos are added.", "items": [
      { "src": "media/example-gallery-1.jpg", "caption": "First photo of the set — the counter shows 1 / 3." },
      { "src": "media/example-gallery-2.jpg", "caption": "Second photo — this caption swaps in with it." },
      { "src": "media/example-gallery-3.jpg", "caption": "Third photo — the arrows wrap around at the ends." }
    ] },
    { "kind": "video", "src": "media/example-clip.mp4", "poster": "media/example-poster.jpg", "caption": "A video exhibit with an optional poster frame.", "missing": "Short description of the missing clip." },
    { "kind": "youtube", "id": "aqz-KE-bpKQ", "poster": "media/example-yt-poster.jpg", "caption": "A YouTube exhibit — the page stays offline until the reader presses play; only then is the YouTube player loaded. This id points at a public demo film (Big Buck Bunny) — replace it with your video's id, and keep the optional poster a LOCAL file.", "missing": "Name the video this block will hold." },
    { "kind": "audio", "src": "media/example-call.m4a", "caption": "An audio exhibit — preload=metadata keeps it gesture-safe.", "missing": "e.g. a recorded call, with date." },
    { "kind": "ba", "before": "media/example-before.jpg", "after": "media/example-after.jpg", "beforeTag": "BEFORE", "afterTag": "AFTER", "caption": "A before/after slider — drag the handle." },
    { "kind": "chat", "caption": "A typed chat exhibit — structured data, not a screenshot, so it stays editable and accessible.", "msgs": [
      { "who": "Them", "when": "Mar 3, 9:12 AM", "text": "Message bubbles from the other side sit left, in gray.", "me": false },
      { "who": "Me", "when": "Mar 3, 9:14 AM", "text": "Replies marked me:true sit right, in green.", "me": true }
    ] }
   ],
   "sources": [ { "label": "EXHIBITS · index of files and provenance" } ]
  },
  {
   "key": "turning",
   "short": "The turn",
   "kicker": "Part four",
   "when": "2023–2024",
   "tl": 0.66,
   "cam": { "x": 2138, "y": 1999, "s": 0.9 },
   "align": "",
   "accent": "#5aa2e8",
   "title": "A chapter with a dated timeline and a pull quote",
   "lede": "The evline rows pair a mono date with rich text; the accent field recolors this card's left border (blue here). This chapter also drops its own labeled map marker via the pin field.",
   "paras": [],
   "quote": { "text": "A short verbatim quote carries more weight than any paraphrase.", "by": "Who said it", "src": "where it's from, dated" },
   "kpis": [],
   "events": [
    { "d": "Jan 2023", "t": "First event — <b>bold the load-bearing phrase</b>, keep each row to a sentence." },
    { "d": "Aug 2023", "t": "Second event. Dates render in the gold mono column." },
    { "d": "Feb 2024", "t": "Third event — the dashed rule above separates the list from the prose." }
   ],
   "media": [],
   "sources": [ { "label": "RECORD · what documents these events" } ],
   "pin": { "label": "THE TURN", "sub": "a chapter-owned marker, placed at this cam target", "color": "#5aa2e8" }
  },
  {
   "key": "finale",
   "short": "What now",
   "kicker": "Finale",
   "when": "2025",
   "tl": 1,
   "cam": { "x": 2388, "y": 695, "s": 0.62 },
   "align": "center",
   "accent": "#e8b64c",
   "title": "A closing chapter with calls to action",
   "lede": "The finale zooms wide, centers the card, and offers the reader something to do next. CTAs take https://, mailto:, or tel: links. (Chapters born without CTAs or charts aren't stuck that way — the editor's ＋ add buttons can add either to any chapter.)",
   "paras": [
    "Wrap up the story here — what it means, and what the reader should take away."
   ],
   "quote": { "text": "", "by": "", "src": "" },
   "kpis": [],
   "events": [],
   "media": [],
   "ctas": [
    { "big": "Read the full record", "small": "LINK · a document or site with the complete sources", "href": "https://example.com" },
    { "big": "Contact the owner", "small": "MAILTO · goes to the site owner's inbox", "href": "mailto:contact@example.com" }
   ],
   "sources": [ { "label": "ABOUT · who made this site and why", "hot": true } ]
  }
 ]
};
