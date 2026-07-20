/* story-data.js — TEMPLATE (dummy content, San Francisco Bay demo geography).
   ALL site content lives in this one file as window.STORY_DATA; index.html is the
   content-free engine that renders it. Edit visually via index.html#edit (the editor
   rewrites this file), or by hand here. Keep a story-data.backup.js beside it.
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
  "bgOpacity": 0.35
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
   "title": "A chapter built on KPis and a chart",
   "lede": "KPI tiles count up on first view; the chart renders from plain data rows with a table twin for accessibility. Real numbers only — ranges stay ranges (see the skill's chart-honesty rules).",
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
    "title": "Example horizontal bar chart",
    "rows": [
     { "l": "First item", "v": 42, "d": "42 units", "c": "#5aa2e8" },
     { "l": "Second item", "v": 118, "d": "118 units", "c": "#e8b64c" },
     { "l": "Third item", "v": 77, "d": "77 units", "c": "#ff5c5c" }
    ],
    "note": "v sets bar length · d is the printed label · the Table button reveals the accessible twin."
   },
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
   "lede": "None of these files exist yet, so each block renders its labeled EVIDENCE SLOT placeholder — the site never looks broken while media is pending. Drop real files in media/ (or use the editor's 📁 pick button, which copies them for you).",
   "paras": [],
   "quote": { "text": "", "by": "", "src": "" },
   "kpis": [],
   "events": [],
   "media": [
    { "kind": "image", "src": "media/example-photo.jpg", "caption": "A photo exhibit — caption text sits in the header bar.", "missing": "Describe what belongs here so the placeholder still tells the story." },
    { "kind": "video", "src": "media/example-clip.mp4", "poster": "media/example-poster.jpg", "caption": "A video exhibit with an optional poster frame.", "missing": "Short description of the missing clip." },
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
   "lede": "The finale zooms wide, centers the card, and offers the reader something to do next. CTAs take https://, mailto:, or tel: links.",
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
