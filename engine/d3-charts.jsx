/* BEGIN USAGE */
// d3-charts.jsx — d3-powered chart components on the STORY CLOCK.
// Platform requirement: "animated d3.js charts driven by the story clock (no
// wall-clock)". Loads after engine/animations.jsx + engine/story-kit.jsx and
// after the d3 UMD bundle (the build inlines node_modules/d3/dist/d3.min.js
// when a story's config.json sets "d3": true — no CDN, pages stay offline-safe).
//
// Exports (window.StoryD3 + flat on window):
//   useStoryProgress(delay, dur, ease) → 0..1 — eased reveal progress derived
//     from the enclosing Sprite's localTime. Pure function of the story clock:
//     scrubbing back rewinds it; prefers-reduced-motion pins it to 1.
//   D3LineChart({ data, area, width, height, … })  — animated line/area chart.
//   D3AreaChart(props)                             — D3LineChart with area.
//
// D3LineChart contract (chart-honesty rules baked in):
//   data: { title, unit, note, series: [{ label, color, points: [{x, y}] }] }
//     — a declarative data object, not markup (rule 6), so edit mode can own it.
//   • x is time-PROPORTIONAL: Date x-values use d3.scaleUtc, numbers use
//     d3.scaleLinear — unequal gaps between points render unequal (the
//     PriceChart equal-spacing bug from HANDOFF finding 8 cannot recur).
//   • Values render in mono + tabular-nums (rule 4); the reveal's leading dot
//     carries a direct value label (rule 2 relief).
//   • A "TABLE" toggle renders the hidden <table> twin (rule 2).
//   • Animation derives ONLY from the story clock via useStoryProgress (rule 7);
//     prefers-reduced-motion renders the chart complete (rule 5).
//   Other props: markers: [{ x, label, color }] — point events (e.g. an intraday
//     spike) drawn as a labeled reference line, never posed as data points;
//     xFormat(v), yFormat(v), yDomain:[lo,hi], progress (0..1 override when
//     driving from something other than the enclosing Sprite), delay, dur,
//     showTable, theme.
/* END USAGE */

const { Easing, clamp, useSprite } = window;
const SK = window.StoryKit || {};
const FALLBACK_THEME = {
  F: 'Archivo, system-ui, sans-serif',
  MO: '"JetBrains Mono", ui-monospace, monospace',
  INK: '#eef4fb', SUB: 'rgba(238,244,251,0.72)', DIM: 'rgba(238,244,251,0.5)',
  ACCENT: '#46c8ff', GOOD: '#37d39a', WARN: '#f4b73d', BAD: '#f0603f',
  CARD: 'rgba(9,17,28,0.92)', BRD: 'rgba(120,190,255,0.26)', CHIP_INK: '#05131f',
};
const themeOf = (theme) => theme || SK.StoryTheme || FALLBACK_THEME;
const reducedMotionNow = () => {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  catch (e) { return false; }
};
// Local reduced-motion hook (kept self-contained so load order never creates a
// conditional hook call; StoryKit ships an equivalent for kit components).
function useReducedMotion() {
  const [reduced, setReduced] = React.useState(reducedMotionNow);
  React.useEffect(() => {
    let mq;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return; }
    if (!mq) return;
    const on = () => setReduced(!!mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', on);
    else if (mq.addListener) mq.addListener(on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', on);
      else if (mq.removeListener) mq.removeListener(on);
    };
  }, []);
  return reduced;
}

// Story-clock reveal progress: eased localTime of the enclosing Sprite.
// Scrub-safe by construction (no Date.now, no setInterval, no rAF of its own).
function useStoryProgress(delay = 0.85, dur = 1.6, ease) {
  const { localTime } = useSprite();
  const reduced = useReducedMotion();
  if (reduced) return 1;
  const e = ease || Easing.easeInOutCubic;
  return e(clamp((localTime - delay) / dur, 0, 1));
}

// ── D3LineChart ──────────────────────────────────────────────────────────────
let CLIP_SEQ = 0;
function D3LineChart({
  data,
  area = false,
  width = 560,
  height = 230,
  margin,
  delay = 0.85,
  dur = 1.6,
  ease,
  progress,            // 0..1 override; omit to derive from the enclosing Sprite
  markers = [],
  yDomain,
  xFormat,
  yFormat,
  showTable = true,
  theme,
}) {
  const th = themeOf(theme);
  const clockP = useStoryProgress(delay, dur, ease);
  const p = progress != null ? clamp(+progress || 0, 0, 1) : clockP;
  const [tableOpen, setTableOpen] = React.useState(false);
  const clipId = React.useMemo(() => 'skd3clip-' + (++CLIP_SEQ), []);
  const d3 = window.d3;

  if (!d3) {
    return (
      <div style={{ fontFamily: th.MO, fontSize: 12.5, color: th.BAD, border: `1px dashed ${th.BAD}`, borderRadius: 8, padding: '10px 14px' }}>
        d3 is not loaded — set {'"d3": true'} in this story's config.json so the build inlines it.
      </div>
    );
  }
  const series = (data && data.series || []).filter((s) => s && s.points && s.points.length);
  if (!series.length) return null;

  const M = { top: 26, right: 18, bottom: 28, left: 48, ...(margin || {}) };
  const iw = Math.max(10, width - M.left - M.right);
  const ih = Math.max(10, height - M.top - M.bottom);

  // Scales — time-proportional x (Date → scaleUtc, number → scaleLinear).
  const isTime = series[0].points[0].x instanceof Date;
  const allPts = series.flatMap((s) => s.points);
  const xExtent = d3.extent(allPts, (d) => d.x);
  const x = (isTime ? d3.scaleUtc() : d3.scaleLinear()).domain(xExtent).range([0, iw]);
  const yMax = d3.max(allPts, (d) => d.y);
  const yMin = d3.min(allPts, (d) => d.y);
  const y = d3.scaleLinear()
    .domain(yDomain || [area ? Math.min(0, yMin) : yMin, yMax])
    .nice(4)
    .range([ih, 0]);

  const fmtX = xFormat || (isTime ? d3.utcFormat('%b %e') : (v) => (+v).toLocaleString());
  // Default y format: whole numbers stay clean, interpolated leading values get
  // one decimal (never "82.567" mid-reveal).
  const fmtY = yFormat || ((v) => {
    const n = +v;
    return Number.isInteger(n) ? n.toLocaleString() : (Math.abs(n) >= 100 ? Math.round(n).toLocaleString() : n.toFixed(1));
  });
  const colors = [th.ACCENT, th.GOOD, th.WARN, th.BAD];

  const lineGen = d3.line().x((d) => x(d.x)).y((d) => y(d.y)).curve(d3.curveMonotoneX);
  // Area baseline: y=0 when the domain crosses zero, else the domain floor.
  const areaGen = d3.area().x((d) => x(d.x)).y0(y(Math.max(y.domain()[0], 0))).y1((d) => y(d.y)).curve(d3.curveMonotoneX);

  // Reveal: clip the drawn geometry at p·innerWidth; the leading dot rides the
  // clip edge with a direct value label (bisect the series at the clip x).
  const clipW = p * iw;
  const xAtClip = x.invert(clipW);
  const bis = d3.bisector((d) => d.x).left;
  const leadOf = (pts) => {
    if (p <= 0) return null;
    if (p >= 1) return pts[pts.length - 1];
    const i = clamp(bis(pts, xAtClip), 1, pts.length - 1);
    const a = pts[i - 1], b = pts[i];
    const ax = +a.x, bx = +b.x;
    const f = bx === ax ? 0 : (+xAtClip - ax) / (bx - ax);
    if (f <= 0) return a;
    if (f >= 1) return b;
    return { x: xAtClip, y: a.y + (b.y - a.y) * f };
  };

  const xTicks = (x.ticks ? x.ticks(5) : []).filter((v) => x(v) >= -1 && x(v) <= iw + 1);
  const yTicks = y.ticks(4);

  return (
    <div style={{ position: 'relative' }}>
      <svg width={width} height={height} role="img" aria-label={data.title || 'chart'} style={{ display: 'block', maxWidth: '100%' }}>
        <defs>
          <clipPath id={clipId}><rect x="0" y={-M.top} width={Math.max(0, clipW)} height={height} /></clipPath>
        </defs>
        <g transform={`translate(${M.left},${M.top})`}>
          {/* gridlines + y axis */}
          {yTicks.map((v) => (
            <g key={'y' + v}>
              <line x1="0" x2={iw} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <text x={-10} y={y(v)} textAnchor="end" dominantBaseline="central"
                fontFamily={th.MO} fontSize="11" fill={th.DIM} style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtY(v)}</text>
            </g>
          ))}
          {/* x axis */}
          <line x1="0" x2={iw} y1={ih} y2={ih} stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
          {xTicks.map((v, i) => (
            <text key={'x' + i} x={x(v)} y={ih + 18} textAnchor="middle"
              fontFamily={th.MO} fontSize="11" fill={th.DIM} style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtX(v)}</text>
          ))}
          {/* series (revealed by the story-clock clip) */}
          <g clipPath={`url(#${clipId})`}>
            {series.map((s, si) => {
              const c = s.color || colors[si % colors.length];
              return (
                <g key={s.label || si}>
                  {area && <path d={areaGen(s.points)} fill={c} opacity="0.16" />}
                  <path d={lineGen(s.points)} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                </g>
              );
            })}
          </g>
          {/* markers: labeled reference lines for point events (visible once the reveal reaches them) */}
          {markers.map((m, mi) => {
            const mx = x(m.x);
            const on = clipW >= mx;
            const c = m.color || th.WARN;
            return (
              <g key={'m' + mi} opacity={on ? 1 : 0}>
                <line x1={mx} x2={mx} y1={-8} y2={ih} stroke={c} strokeWidth="1.4" strokeDasharray="3 4" />
                <text x={mx} y={-12} textAnchor="middle" fontFamily={th.MO} fontSize="11" fill={c}>{m.label}</text>
              </g>
            );
          })}
          {/* leading dots + direct value labels */}
          {series.map((s, si) => {
            const lead = leadOf(s.points);
            if (!lead) return null;
            const c = s.color || colors[si % colors.length];
            const lx = x(lead.x), ly = y(lead.y);
            const flip = lx > iw - 86;
            return (
              <g key={'lead' + (s.label || si)}>
                <circle cx={lx} cy={ly} r="4.5" fill={c} stroke="rgba(5,13,23,0.9)" strokeWidth="1.5" />
                <text x={flip ? lx - 9 : lx + 9} y={ly - 9} textAnchor={flip ? 'end' : 'start'}
                  fontFamily={th.MO} fontWeight="700" fontSize="12.5" fill={c}
                  style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtY(lead.y)}{data.unit ? ' ' + data.unit : ''}</text>
              </g>
            );
          })}
        </g>
      </svg>
      {/* legend + table toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
        {series.map((s, si) => (
          <span key={'lg' + (s.label || si)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: th.F, fontSize: 12.5, color: th.SUB }}>
            <span style={{ width: 14, height: 3, borderRadius: 2, background: s.color || colors[si % colors.length], display: 'inline-block' }} />
            {s.label}
          </span>
        ))}
        {showTable && (
          <button onClick={() => setTableOpen((o) => !o)}
            style={{ marginLeft: 'auto', fontFamily: th.MO, fontSize: 10.5, letterSpacing: '0.07em',
              color: tableOpen ? th.CHIP_INK : th.DIM, background: tableOpen ? th.ACCENT : 'transparent',
              border: `1px solid ${tableOpen ? th.ACCENT : 'rgba(255,255,255,0.2)'}`, borderRadius: 6, padding: '3px 8px', cursor: 'pointer' }}>
            TABLE
          </button>
        )}
        {data.note && <div style={{ flexBasis: '100%', fontFamily: th.F, fontSize: 12.5, color: th.DIM }}>{data.note}</div>}
      </div>
      {/* the <table> twin (chart-honesty rule 2) */}
      {showTable && tableOpen && (
        <div style={{ maxHeight: 180, overflowY: 'auto', marginTop: 8, border: '1px solid rgba(255,255,255,0.14)', borderRadius: 8 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontFamily: th.MO, fontSize: 11.5, color: th.SUB }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '5px 10px', color: th.DIM, position: 'sticky', top: 0, background: '#0b1624' }}>x</th>
                {series.map((s, si) => (
                  <th key={'th' + si} style={{ textAlign: 'right', padding: '5px 10px', color: th.DIM, position: 'sticky', top: 0, background: '#0b1624' }}>
                    {s.label}{data.unit ? ` (${data.unit})` : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* rows keyed by the UNION of x values so series with different x
                  sampling still pair each value with its true x */}
              {(() => {
                const xs = [];
                const seen = new Set();
                series.forEach((s) => s.points.forEach((pt) => {
                  const k = pt.x instanceof Date ? pt.x.getTime() : pt.x;
                  if (!seen.has(k)) { seen.add(k); xs.push(pt.x); }
                }));
                xs.sort((a, b) => (a instanceof Date ? a.getTime() : a) - (b instanceof Date ? b.getTime() : b));
                const keyOf = (x) => (x instanceof Date ? x.getTime() : x);
                return xs.map((x, ri) => (
                  <tr key={'r' + ri}>
                    <td style={{ padding: '4px 10px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>{fmtX(x)}</td>
                    {series.map((s, si) => {
                      const own = s.points.find((pt) => keyOf(pt.x) === keyOf(x));
                      return <td key={'c' + si} style={{ padding: '4px 10px', textAlign: 'right', borderTop: '1px solid rgba(255,255,255,0.07)', fontVariantNumeric: 'tabular-nums' }}>
                        {own ? fmtY(own.y) : '—'}
                      </td>;
                    })}
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const D3AreaChart = (props) => <D3LineChart {...props} area />;

const StoryD3 = { useStoryProgress, D3LineChart, D3AreaChart };
window.StoryD3 = StoryD3;
Object.assign(window, StoryD3);
