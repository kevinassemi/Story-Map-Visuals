/* story-data.js — TEMPLATE (dummy content) for the depth-scroll 3D engine.
   ALL site content lives in this one file as window.STORY_DATA; index.html is the
   content-free engine that renders it.

   MULTI-STORY SHAPE (see story-scroll SKILL.md, "Multi-story sites & branching
   timelines"): one site holds several stories; `start` names the main timeline.
   A v1 single-story file ({ gate, chapters, ... } with no `stories`) still loads —
   the engine wraps it as { start:'main', stories:{ main: <the file> } }.

   PER-STORY FIELDS
     label    breadcrumb / back-chip name of the story
     mode     backdrop mode — this engine implements 'depth' (mode 4)
     tlStart / tlEnd   strings shown at the two ends of the timeline strip
     theme    { bg, fog, accent, dust, interior? } — scene palette; interior:true
              adds the enclosed-room dressing (used by the portal target story)
     gate     cover page (only the `start` story's gate is shown)
     chapters array — scroll order = array order; `tl` (0..1) places the strip dot

   PER-CHAPTER FIELDS (3D additions over the 2D engine's v1 schema)
     station  { x,y,z, kind, name? }  where this chapter's stop sits in the scene.
              kind: 'monolith' | 'rotor' | 'beacon' | 'stack' | 'portal'
              name: required when a spin[] entry must find this object
     cam      { dx,dy,dz } optional camera offset from the aim point (default 0,1.6,8.3)
     aim      { x,y,z } optional lookAt override (default: the station, y+1.1)
     spin     [{ object, axis:'x'|'y'|'z', turns, from, to }] — object rotates with
              scroll progress p (chapter-index units), NEVER wall-clock: scrubbing
              back unwinds it. Under prefers-reduced-motion the final rotation is set.
     portal   { trigger:'click', target:'<storyKey>', label } — the in-scene click
              target is the chapter's OWN station hero and exists only when
              station.kind==='portal' (other kinds warn and rely on the card's
              portal chip, which swaps stories without the dolly). A portal.object
              name-lookup is a step-2 feature.
     branches [{ target:'<storyKey>', label, marker:{ kind:'person'|'event'|'place',
              name } }] — a demarked detour: a labeled marker in the scene + a fork
              node on the timeline strip. Entering saves the exact main-line scroll
              position; finishing (or the back affordance / browser Back) restores it.
     endReturn true on a sub-story's last chapter — renders the return button.
*/
window.STORY_DATA = {
 "start": "main",
 "stories": {

  "main": {
   "label": "Main story",
   "mode": "depth",
   "tlStart": "2019",
   "tlEnd": "2025",
   "theme": { "bg": "#07090d", "fog": "#0a0f16", "accent": "#ff5c5c", "dust": "#3d4a63" },
   "gate": {
    "kicker": "A depth-scroll template · backdrop mode 4",
    "title": "A Story Told <em>in Depth</em>",
    "sub": "Chapters are stations laid out along the z axis — a literal 3D timeline. Scrolling dollies the camera station to station; every pattern on this page is driven by scroll progress, and every word of content is dummy template text living in story-data.js.",
    "prov": "PATTERNS DEMONSTRATED: dual-curve camera path · fog depth cues · story-clock spin · a branch detour with exact-return · a click portal into a second scene.",
    "button": "Enter the timeline"
   },
   "chapters": [
    {
     "key": "arrival",
     "short": "The premise",
     "kicker": "Station 00",
     "when": "Spring 2019",
     "tl": 0,
     "station": { "x": 0, "y": 0, "z": 0, "kind": "monolith" },
     "align": "",
     "title": "A timeline you travel through",
     "lede": "This story runs <strong>through depth, not across a surface</strong>: each chapter is a station along the z axis, and your scroll dollies the camera down the line on two CatmullRom curves — one for where the camera rides, one for what it looks at.",
     "paras": [
      "The haze ahead is <em class=\"hl\">fog doing narrative work</em> — upcoming stations resolve as you approach, passed ones fall away behind you. The engine reads <strong>scrollY exactly once per animation frame</strong> and smooths a single progress value; the camera, this card's fade, the strip up top, and every effect below derive from that one number.",
      "This card is <strong>screen-space</strong>: it fades in as the camera nears station 00 and out as you leave — scroll on and watch it go."
     ],
     "sources": [
      { "label": "ENGINE · engine-3d/index.html", "hot": true },
      { "label": "three.js · CatmullRomCurve3", "url": "https://threejs.org/docs/#api/en/extras/curves/CatmullRomCurve3" }
     ]
    },
    {
     "key": "spin",
     "short": "The story clock",
     "kicker": "Station 01",
     "when": "2020–2021",
     "tl": 0.22,
     "station": { "x": 5, "y": 0, "z": -26, "kind": "rotor", "name": "rotor-1" },
     "align": "left",
     "accent": "#5aa2e8",
     "title": "An object that turns on the story clock",
     "lede": "The knot beside this card completes <strong>one full turn</strong> across this chapter's span — driven by scroll progress, never by wall-clock time.",
     "paras": [
      "Scrub back up and the rotation <em class=\"hl\">unwinds</em>; park the page and it holds still. That is the story-clock rule made visible: state belongs to the reader's position in the story, not to elapsed seconds.",
      "Under <strong>prefers-reduced-motion</strong> the engine sets the final rotation instead of tweening it — same information, no motion."
     ],
     "spin": [ { "object": "rotor-1", "axis": "y", "turns": 1, "from": 0.5, "to": 1.5 } ],
     "sources": [
      { "label": "DATA · spin:[{object:'rotor-1', turns:1}]", "hot": true },
      { "label": "SKILL.md · 3D interactions — scroll-spin" }
     ]
    },
    {
     "key": "fork",
     "short": "The fork",
     "kicker": "Station 02",
     "when": "1994, revisited",
     "tl": 0.45,
     "station": { "x": -6, "y": 0, "z": -52, "kind": "beacon" },
     "align": "",
     "accent": "#e8b64c",
     "title": "A marked detour off the main line",
     "lede": "The glowing marker beside this station is a <strong>branch</strong> — a person demarks it here. Click the marker (or the chip below) to take the detour.",
     "paras": [
      "The contract: entering a branch <em class=\"hl\">saves your exact place</em> on this timeline; finishing the detour — or its always-visible back affordance, or your browser's Back button — returns you to this precise spot, never to the top.",
      "Look at the timeline strip: the gold <strong>fork node</strong> hanging off the rail at this chapter's position is the same branch, and it takes a visited state once you have been."
     ],
     "branches": [
      { "target": "the-1994-detour", "label": "The 1994 detour",
        "marker": { "kind": "person", "name": "A. Witness" } }
     ],
     "sources": [
      { "label": "DATA · branches:[{target, label, marker}]", "hot": true },
      { "label": "SKILL.md · Multi-story sites & branching timelines" }
     ]
    },
    {
     "key": "portal",
     "short": "The portal",
     "kicker": "Station 03",
     "when": "2023",
     "tl": 0.7,
     "station": { "x": 4.5, "y": 0, "z": -78, "kind": "portal", "name": "portal-main" },
     "align": "left",
     "title": "A portal into a different scene",
     "lede": "The rim-lit frame ahead is a <strong>click portal</strong>. Click it and the camera dollies in until the frame fills the view, then crossfades into a second story — different scene, different palette, its own chapters and timeline.",
     "paras": [
      "Portals are <em class=\"hl\">always reversible</em>: a fixed back chip sits at the top of the sub-story, and the engine pushes a history entry per story so your browser's Back button exits the portal before it exits the site.",
      "The same affordance language marks every interactive object: rim glow, a hover cursor, a label."
     ],
     "portal": { "object": "portal-main", "trigger": "click", "target": "inside-the-relay", "label": "Enter the relay" },
     "sources": [
      { "label": "DATA · portal:{object, trigger:'click', target}", "hot": true },
      { "label": "SKILL.md · 3D interactions — image portals" }
     ]
    },
    {
     "key": "end",
     "short": "End of line",
     "kicker": "Station 04",
     "when": "2025",
     "tl": 1,
     "station": { "x": -1, "y": 0, "z": -104, "kind": "stack" },
     "aim": { "x": -1, "y": 2.4, "z": -104 },
     "align": "",
     "accent": "#57b98a",
     "title": "End of the main line",
     "lede": "Five stations back, this page demonstrated the whole depth-scroll pattern library: the dual-curve dolly, fog as a depth cue, a story-clock spin, a branch detour with exact return, and a portal into a second scene.",
     "paras": [
      "Housekeeping the template also carries: pixel ratio capped at 2, a loading state behind the start gate, station snapping (no dolly, no tweens) under <strong>prefers-reduced-motion</strong>, and a fail-soft notice if the 3D engine cannot start. This chapter's <em class=\"hl\">aim</em> field tilts the camera up at the stack — the lookAt override in one line of data.",
      "Replace everything in story-data.js with a real story. The README beside this file covers serving, editing, and the static-image fallback for low-end devices."
     ],
     "sources": [
      { "label": "README · engine-3d/README.md", "hot": true },
      { "label": "DOCS · platform-requirements.md — backdrop mode 4" }
     ]
    }
   ]
  },

  "the-1994-detour": {
   "label": "The 1994 detour",
   "mode": "depth",
   "tlStart": "1994",
   "tlEnd": "1995",
   "theme": { "bg": "#0c0a06", "fog": "#151005", "accent": "#e8b64c", "dust": "#5a4c2e" },
   "chapters": [
    {
     "key": "detour-in",
     "short": "On the branch",
     "kicker": "Detour · 01",
     "when": "1994",
     "tl": 0,
     "station": { "x": 0, "y": 0, "z": 0, "kind": "monolith" },
     "align": "",
     "title": "You are on a branch",
     "lede": "This is a separate story with its own stations, palette, and timeline strip — note the breadcrumb chip up top telling you which level you are on.",
     "paras": [
      "Your exact position on the main line was saved the moment you entered. Nothing you do here loses it: the back chip, the return button at the end, and the browser's Back button all restore it <em class=\"hl\">precisely</em>.",
      "A branch target can be any story in the collection — another scroll story like this one, or (on the full platform) a story-map flyover."
     ],
     "sources": [ { "label": "CONTRACT · detour semantics — SKILL.md", "hot": true } ]
    },
    {
     "key": "detour-evidence",
     "short": "The detail",
     "kicker": "Detour · 02",
     "when": "1994–95",
     "tl": 0.5,
     "station": { "x": 4, "y": 0, "z": -24, "kind": "beacon" },
     "align": "left",
     "title": "Room for the side story",
     "lede": "A detour earns its place by holding detail the main line could not carry — the witness's own account, the document close-up, the year that explains the decade.",
     "paras": [
      "Dummy template text: put the branch's actual substance here. Chapters on a branch use the identical schema as the main story, so every card block, source chip, and interaction works here too."
     ],
     "sources": [ { "label": "TEMPLATE · replace with the detour's evidence" } ]
    },
    {
     "key": "detour-return",
     "short": "The return",
     "kicker": "Detour · end",
     "when": "back to 2019–2025",
     "tl": 1,
     "station": { "x": -3, "y": 0, "z": -48, "kind": "stack" },
     "align": "",
     "endReturn": true,
     "title": "Returning to the main timeline",
     "lede": "Scrolling past the end of a branch auto-returns you after a brief beat — or use the button below, the back chip, or browser Back. All four restore the exact spot you left.",
     "paras": [
      "The fork node on the main story's timeline strip is now marked <em class=\"hl\">visited</em>."
     ],
     "sources": [ { "label": "CONTRACT · exact-return + visited fork", "hot": true } ]
    }
   ]
  },

  "inside-the-relay": {
   "label": "Inside the relay",
   "mode": "depth",
   "tlStart": "ENTRY",
   "tlEnd": "CORE",
   "theme": { "bg": "#05090f", "fog": "#07131f", "accent": "#5aa2e8", "dust": "#2e4258", "interior": true },
   "chapters": [
    {
     "key": "relay-hall",
     "short": "The hall",
     "kicker": "Inside · 01",
     "when": "through the portal",
     "tl": 0,
     "station": { "x": 0, "y": 0, "z": 0, "kind": "beacon" },
     "align": "",
     "title": "A different scene entirely",
     "lede": "The portal did not re-dress the old scene — it swapped in a new one: enclosed columns, a colder palette, different fog. This is the map-to-interior move from the skill, in miniature.",
     "paras": [
      "Every story keeps its own scene graph, camera curves, and chapter set; the crossfade is the only thing they share. Use a portal when the story steps into a genuinely different space — a building interior, a reconstruction, a sub-story."
     ],
     "sources": [ { "label": "SKILL.md · image portals — scene swap", "hot": true } ]
    },
    {
     "key": "relay-core",
     "short": "The core",
     "kicker": "Inside · 02",
     "when": "the mechanism",
     "tl": 0.5,
     "station": { "x": 4, "y": 0, "z": -24, "kind": "rotor", "name": "core-1" },
     "align": "left",
     "title": "Interactions carry across stories",
     "lede": "The core ahead spins <strong>two full turns</strong> across this chapter — the same data-driven, story-clock spin as the main line, defined entirely in this story's own chapters.",
     "paras": [
      "Dummy template text: a sub-story is a full citizen — spins, branches, even further portals nest, and the breadcrumb keeps the levels straight."
     ],
     "spin": [ { "object": "core-1", "axis": "y", "turns": 2, "from": 0.5, "to": 1.5 } ],
     "sources": [ { "label": "DATA · spin on a sub-story chapter", "hot": true } ]
    },
    {
     "key": "relay-out",
     "short": "The way back",
     "kicker": "Inside · end",
     "when": "exit",
     "tl": 1,
     "station": { "x": -4, "y": 0, "z": -48, "kind": "monolith" },
     "align": "",
     "endReturn": true,
     "title": "The way back",
     "lede": "Portals are reversible by contract: the button below, the fixed back chip, and your browser's Back button all reverse the transition and land you exactly where you clicked in.",
     "paras": [
      "If a portal is entered by scroll instead of click, it must announce itself first (\"keep scrolling to enter…\") — an unannounced scene swap reads as a glitch. This template uses the click trigger."
     ],
     "sources": [ { "label": "CONTRACT · always reversible — SKILL.md", "hot": true } ]
    }
   ]
  }

 }
};
