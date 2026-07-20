# Chart honesty & legibility (both modes)

Load-bearing rules for every chart in either mode. Mode-specific *patterns* live
elsewhere (story-map: `../../story-map/reference/chart-recipes.md`; story-scroll:
the `chart` block in its data schema) — these rules apply to all of them.

1. **Small, fixed palette.** Pick ~3 categorical hues for series identity and use them in
   a fixed order; use a **de-emphasis gray** for "the rest" rather than inventing a 4th
   hue. For a single ordinal dimension (magnitude/tiers), use **one hue light→dark**, not
   the categorical set. Reserve one saturated "alert" color for a genuine crisis state only.
2. **Contrast relief is mandatory.** Any fill that is low-contrast on the background must
   carry a relief channel: **direct value labels on the marks**, a **2px gap** between
   adjacent fills, and a **hidden `<table>` twin** (toggled by a small "Table" button) for
   accessibility.
3. **Ranges stay ranges.** If the source gives a range, animate/count-up the **low bound**
   and keep the high bound as static text ("$500M–**$1B**"). Use range/dumbbell bars —
   **never a fabricated midpoint**. Only label something a point value if the source is
   truly numeric; otherwise mark it an explicit "editorial index".
4. **Numbers in mono.** Render metric values in a monospace face for stable digit width
   during count-ups. Use `font-variant-numeric: tabular-nums`.
5. **Respect reduced motion.** Gate count-ups/flow animation on
   `prefers-reduced-motion`; render the final state immediately when set.
6. **Charts are data, not markup.** Declare a chart as a data object (title, rows, note)
   rendered by a shared component — that's what makes charts editable in edit mode and
   consistent across a story. Don't hand-roll a one-off chart when a declarative type
   (bars, dumbbell, line, donut, KPI tiles) fits.
7. **Animate on the story clock, never the wall clock.** Chart animation (including d3
   charts) must be driven by the story's own clock — timeline time in story-map, scroll
   progress in story-scroll — so scrubbing, seeking, and replays stay correct. A chart
   that animates itself on `Date.now()`/`setInterval` drifts out of sync with the story.
   One sanctioned exception: a **one-shot entrance tween** (e.g. a KPI count-up fired
   the first time a card enters view) may run on real time and then **latch** — the
   *data state* it lands on must still be the story-clock-correct value, and it must
   not replay on scrub-back.
