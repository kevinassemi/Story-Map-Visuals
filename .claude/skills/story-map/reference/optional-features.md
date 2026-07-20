# Optional features

All of these are opt-in — ask about them during brief-gathering (see `SKILL.md` § 1), don't
build them unasked, and don't skip asking either. Each is independent of the others.

## Voiceover

**Never generate a full narration set on a guessed voice.** Regenerating nine chapters because
the voice was wrong costs real credits and time. Always preview first:

1. List available preset voices (e.g. a `list_voices`-style tool). Pick 3–5 candidates that fit
   the requested tone (gender, register, energy) from name/metadata.
2. Fetch their **preview clips** — these are pre-existing samples, free to pull, not new
   generations — and send them to the user to choose from (or to compare against a voice they
   already have in mind from a prior piece).
3. Wait for the user's pick. Only then generate the actual per-chapter narration lines.
4. Before generating the full set, get a cost estimate if the tool supports one (a "preflight"
   / `get_cost` style option) so the user knows the order of magnitude before you spend credits.
   For reference: on one platform tested, ElevenLabs-backed generation for ~200 words of
   narration ran about 3.75 credits, versus 8.3 for that platform's own default model — cheaper
   *and* generally the better-regarded voice quality. Don't assume a "default" model is the
   best or cheapest option; check if a named premium engine (ElevenLabs and similar) is
   selectable and compare.
5. Segment ids in your `NARRATION` array must be `\w+` — **no hyphens** — see the note in
   `SKILL.md` § 3. `ca_growth` works, `ca-growth` silently breaks the build's substitution.
6. Each clip must fit inside its chapter's dashboard window (from when the card fades in to
   when the *next* chapter's narration starts) — check the actual returned duration against
   your chapter timing and adjust the script or the timing before finalizing, not after.
7. If no voice/TTS tool is available at all, say so plainly and offer text-only captions
   instead of silently skipping the feature.
8. **In the multi-file build, add a local-file fallback.** The Narrator's primary path does
   `fetch(seg.file).then(r => r.arrayBuffer())…` to decode into a Web Audio buffer. That `fetch()`
   is blocked by the browser when the page itself was opened via `file://` (a plain
   double-click) rather than served over http — a real failure mode a user hit in practice,
   silently producing no narration at all with no visible error. Fix it in the `.catch()` of
   that fetch chain by falling back to a plain `<audio>` element (`new Audio(); a.src = seg.file;
   a.play()`) — media elements *are* allowed to load local relative files even when `fetch()`
   isn't. The single-file build doesn't need this (its audio is inlined as `data:` URIs, which
   `fetch()` can always read), but always include the fallback anyway since you can't predict
   which build the user will open.

If a voice can't be identified from an existing story (no doc/metadata trail, and you have no
way to listen to audio yourself), don't guess — tell the user what you checked, then offer
preview samples the same way as above so *they* confirm the match.

## Music

Three options — ask which one, don't default silently:

**(a) Procedural ambient.** No external asset, no licensing question, no per-generation cost,
and it runs on the Web Audio hardware clock so it's unaffected by tab-visibility/rAF
throttling. **Important caveat, learned the hard way:** you cannot hear what you're building.
A first attempt at this exact snippet (sustained chord + slow filter LFO) shipped in a real
story and came back from the user as "remove the horrible horrible music" — it was technically
correct (no errors, faded in/out fine) and still bad. Treat this as a rough, unverified draft
every time, not a safe default:
- Only add it if the user explicitly opts in to *some* music with no strong preference of their
  own (don't offer it as *the* default when they haven't asked for music at all).
- Tell them plainly, before they hear it, that you can't audition audio yourself and this is a
  first pass they should expect to reject or ask you to remove.
- If they say to remove it, remove the component entirely — don't just mute it or leave a dead
  toggle button behind.
- If they have any existing audio (even a song they like the vibe of, or a link to a reference
  track), option (b) is safer than this one, precisely because a human chose it.

A minimal sustained pad with slow filter/gain LFOs, if you do build it:

```jsx
function AmbientScore() {
  const [on, setOn] = React.useState(true);
  const ctxRef = React.useRef(null), nodesRef = React.useRef(null);
  const onRef = React.useRef(on); onRef.current = on;

  const build = React.useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = 0.5;
    filter.connect(master);
    const freqs = [73.42, 110, 110.06, 146.83, 174.61, 220, 220.08]; // a simple sustained chord
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.55 / freqs.length;
      o.connect(g); g.connect(filter); o.start();
    });
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1 / 24;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 420;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
    ctxRef.current = ctx; nodesRef.current = { master };
    return ctx;
  }, []);

  const fadeTo = React.useCallback((target, dur = 1.2) => {
    const ctx = ctxRef.current, nodes = nodesRef.current;
    if (!ctx || !nodes) return;
    const now = ctx.currentTime;
    nodes.master.gain.cancelScheduledValues(now);
    nodes.master.gain.setValueAtTime(nodes.master.gain.value, now);
    nodes.master.gain.linearRampToValueAtTime(target, now + dur);
  }, []);

  // Hook into the same start-gate unlock as the Narrator (see SKILL.md's window.__wsUnlock).
  React.useEffect(() => {
    const prev = window.__wsUnlock;
    window.__wsUnlock = () => {
      try { if (prev) prev(); } catch (e) {}
      const ctx = build(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (onRef.current) fadeTo(0.16, 2.5);
    };
    return () => { window.__wsUnlock = prev; };
  }, [build, fadeTo]);

  // Optional: let a Narrator duck this under narration — see window.__duckMusic below.
  const duck = React.useCallback((active) => { if (onRef.current) fadeTo(active ? 0.045 : 0.16, 1.0); }, [fadeTo]);
  React.useEffect(() => { window.__duckMusic = duck; return () => { try { delete window.__duckMusic; } catch (e) {} }; }, [duck]);

  const toggle = () => setOn((v) => { const n = !v; if (ctxRef.current) fadeTo(n ? 0.16 : 0, 0.6); return n; });
  return (
    <button onClick={toggle} style={{ position: 'absolute', bottom: 24, left: 30, zIndex: 35, pointerEvents: 'auto' /* + your styling */ }}>
      ♪ {on ? 'MUSIC ON' : 'MUTED'}
    </button>
  );
}
```

If a `Narrator` (voiceover) is also present, have it call `window.__duckMusic(true)` when a
clip starts (right after `src.start(...)`) and `window.__duckMusic(false)` in the source's
`onended` handler, so the music dips under speech automatically.

**(b) User-supplied track.** They upload/point you at an existing audio file. Drop it at
`assets/audio/<name>.mp3`, loop it via a plain `<audio loop>` or a Web Audio buffer source
gated behind the same start-gate unlock gesture, same mute-button treatment as above. Respect
whatever length/looping behavior sounds least jarring (crossfade the loop point if it's short
and doesn't loop cleanly).

**(c) None.** Skip both — don't build a silent stub component, just omit it.

**Do not** reach for an AI *music*-generation tool without checking its terms first — several
platforms restrict their music model to a specific internal pipeline (e.g. "game generation
only") and explicitly disallow standalone use. If that's the situation, (a) is the fallback,
not a workaround to justify using the restricted tool anyway.

## Source-linked cards

When the user has a document or website that the story's claims are drawn from, give each
chapter's dashboard a citation the reader can follow. Add a `sourceLinks` prop to your `Dash`
card component: an array of `{ label, url }`, rendered as small link chips near the existing
`source` citation line:

```jsx
{sourceLinks && (
  <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
    {sourceLinks.map((s) => (
      <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer"
        style={{ fontFamily: MO, fontSize: 12, padding: '4px 10px', borderRadius: 6,
          border: '1px solid rgba(255,255,255,0.18)', color: 'inherit', textDecoration: 'none' }}>
        {s.label} →
      </a>
    ))}
  </div>
)}
```

Plain `<a target="_blank" rel="noopener noreferrer">` — no need for a click handler or modal
unless the user specifically wants an in-page reader/citation view. If they *do* want a fuller
citation modal (excerpted quotes, section references, not just a link out), see the
`AdminProvider`/`DetailProvider` + `DETAILS` pattern in `stories/water-abundance/story.jsx` —
its detail modal already does most of that; add a `url` field to each `DETAILS` entry and
render a link inside the modal alongside the prose.

## Admin edit mode

A password-gated mode that lets the user edit card copy after the story ships, without
touching code — changes persist to that browser's `localStorage`. This is a real, working
pattern already implemented in `stories/water-abundance/story.jsx`: copy `AdminProvider` and
`DetailProvider` (and the small pencil-icon edit buttons wired into `Dash`/`TitleBlock`)
verbatim, then:

- Change `ADMIN_PASS` to something the user actually wants (or leave it and tell them where it
  is — it's a soft gate for casual editing, not real access control; never imply it's secure).
- Change the `localStorage` keys (`waterstory-admin`, `waterstory-overrides`) to something
  namespaced to the new story so multiple stories in the same browser don't collide.
- Point `CARD_DESC`/`DETAILS` at the new story's copy.

Skip this for a one-off story nobody will revisit. Include it when the user says they'll want
to tweak wording after launch and doesn't want to come back to Claude (or touch JSX) to do it.

## 3D / video flyover backdrop

A story-map's backdrop doesn't have to be a still basemap: a **pre-rendered 3D (or
drone-filmed) flyover video** is the same metaphor in motion, and suits story-map
especially well because both are time-driven (the timeline clock maps 1:1 to
`video.currentTime`). The proven scrub patterns — all-intra encode, HTTP Range
serving, blob-preload, seek-guarded chase loop, `?v=` cache-buster — live in the
story-scroll skill's "Backdrop modes" section (mode 2); they apply unchanged here,
with the timeline clock in place of scroll progress. Live three.js backdrops (mode 3
there) work the same way: feed the timeline clock into the camera-path sample instead
of scroll progress. Verify 3D work with the `threejs-devtools` MCP plugin (scene tree,
camera set, screenshots, perf). A story-map can also be a **branch target inside a
multi-story scroll site** (see story-scroll's multi-story/branching section) — build
it normally; the container handles entry/return.

## Data ingestion (.xlsx / .csv)

If the user has a spreadsheet, don't ask them to retype numbers into chat — read it directly
(the `xlsx` skill handles `.xlsx`/`.csv`/`.xlsm` parsing, formulas, and messy/malformed data).
Pull the exact figures you need per chapter from it, and keep a note of which sheet/column each
number came from so your `source` citations stay traceable back to their file, not just to your
memory of reading it.

## Interactive elements

The engine is interactive by default: the chapter rail (`ChapterRail`) and clickable map pins
(the `jump()` pattern in the example's `RouteLayer`) both seek the timeline on click. That
often satisfies "make it interactive" on its own — say so, and confirm before building more.

If the user wants more:
- **Dataset/scenario toggle** — a couple of buttons above a chart that swap which dataset it
  renders (e.g. "2024 forecast" vs "2025 forecast"); keep the chart component pure (data in as
  a prop) so swapping the prop is the whole implementation.
- **Scenario slider** — an `<input type="range">` feeding a value into a KPI/formula, re-rendered
  live. Good for "what if X changed" framings; keep the underlying formula simple and transparent
  (show the math, don't hide it behind a black-box slider).
- **Expandable detail cards** — a "Learn more" affordance per chapter that reveals more depth
  without leaving the current camera position (see the detail-modal pattern above).

Don't add interactivity that fights the cinematic flow (e.g. a control that requires the story
to be paused to use safely) without flagging that tradeoff to the user first.
