# Chart & data-viz recipes

Build charts as **inline SVG** inside your dashboards — crisp at any Stage scale, self-contained,
and easy to animate with the sprite clock. A few load-bearing rules, then patterns.

## Rules (keep the visuals honest and legible)

1. **Small, fixed palette.** Pick ~3 categorical hues for series identity and use them in a fixed
   order; use a **de-emphasis gray** for "the rest" rather than inventing a 4th hue. For a single
   ordinal dimension (magnitude/tiers), use **one hue light→dark**, not the categorical set.
   Reserve one saturated "alert" color for a genuine crisis state only.
2. **Contrast relief is mandatory.** Any fill that is low-contrast on the background must carry a
   relief channel: **direct value labels on the marks**, a **2px gap** between adjacent fills, and
   a **hidden `<table>` twin** (toggled by a small "Table" button) for accessibility.
3. **Ranges stay ranges.** If the source gives a range, **count-up the low bound** and keep the
   high bound as static text ("$500M–**$1B**"). Use range/dumbbell bars — never a fabricated
   midpoint. Only label something a point value if the source is truly numeric; otherwise mark it
   an explicit "editorial index".
4. **Numbers in mono.** Render metric values in a monospace face (JetBrains Mono is bundled) for
   stable digit width during count-ups. Use `font-variant-numeric: tabular-nums`.
5. **Respect reduced motion.** Gate count-ups/flow on `prefers-reduced-motion`; render final state
   immediately when set.

## Count-up KPI tile

```jsx
function Stat({ i, value, unit, label, color }) {
  const { localTime } = useSprite();
  const p = Easing.easeOutCubic(clamp((localTime - 0.2 - i * 0.08) / 0.9, 0, 1)); // stagger by index
  const shown = Math.round(value * p);
  return (
    <div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, color }}>
        {shown.toLocaleString()}<span style={{ fontSize: 18 }}>{unit}</span>
      </div>
      <div style={{ fontSize: 14, opacity: .7 }}>{label}</div>
    </div>
  );
}
```

## Dumbbell / before→after (great for "current vs target")

For each row draw a track, two circles (before/after) in two categorical hues, a connector, and
**direct labels** at each end. Reveal by animating the "after" dot along the track with
`useSprite` localTime. Add the `<table>` twin listing before/after per row.

## Tier ladder (ordinal ranges)

Horizontal bars whose **length encodes a range** and whose **fill is a one-hue ramp** (light =
low, dark = high). Put the numeric range as a right-aligned mono label on each bar and a risk
chip if relevant. Good for "source A: 30–80, source B: 120–250, …".

## Waterfall / stacked-to-total (revenue, budgets)

Stack contributions left→right to a total; label each segment's value and the running total.
Keep segments in the fixed categorical order; a 2px background-colored gap between them.

## Donut / split

Only for a few parts that sum to a whole (e.g. an allocation rule). Label each arc with its % and
name; keep to the categorical hues + gray remainder. Provide the table twin.

## Bespoke infographics

Circular feedback loops, node-link "cooperation webs", numbered flow steps, timelines, matrices —
all just SVG + the sprite clock. Animate connectors with `stroke-dasharray`/`stroke-dashoffset`,
reveal nodes with staggered `useSprite` easing. See the water-abundance `OverlayLayer`/`Dash`
components for worked examples of each.

## Flowing water / routes on the map

Two stacked `<path>`s: a static glow underlay and a crisp top path carrying the animation via
`stroke-dasharray` + an animated `stroke-dashoffset` (drive offset from `useTime()`), colored to
mean "clean/active".
