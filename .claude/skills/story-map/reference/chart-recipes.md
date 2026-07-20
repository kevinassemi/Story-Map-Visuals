# Chart & data-viz recipes (story-map patterns)

Build charts as **inline SVG** inside your dashboards — crisp at any Stage scale, self-contained,
and easy to animate with the sprite clock.

**The honesty/legibility rules live in `../../story-common/reference/chart-honesty.md`** —
palette, contrast relief + table twins, ranges-stay-ranges, mono numbers
(JetBrains Mono is bundled in this repo), reduced motion, story-clock animation. Read them
first; everything below is flyover-mode patterns that must follow them.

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
