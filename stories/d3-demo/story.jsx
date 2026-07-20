// d3-demo — minimal story proving the d3 chart adapter runs on the STORY clock.
// Purpose (platform requirement "d3 charts on the story clock"):
//   1. charts animate with the timeline (reveal derives from Sprite localTime),
//   2. scrubbing/seeking rewinds them exactly (pure function of t),
//   3. time-proportional x for dated series (unequal gaps render unequal),
//   4. the whole page is built from engine/story-kit.jsx — no story-local
//      copies of ChapterRail / Director / Dash / Stat.
// Chapter 04 additionally demos the two newest engine kits:
//   • engine/edit-kit.jsx — owner edit mode (#edit or Ctrl+Shift+E, soft
//     password "demo"): card text, a KPI NUMBER and chart-row values are
//     editable, drafts persist per-browser, JSON export/import round-trips.
//   • engine/media-kit.jsx — YouTubeCard click-to-load (nothing loads from
//     YouTube until the reader presses play).
// No basemap binary: the "world" is a synthetic vector backdrop. Every number
// here is ILLUSTRATIVE DEMO DATA and labeled as such (chart-honesty rules).
const { Stage, Sprite, useSprite, useTime, Easing, clamp } = window;
const {
  StoryTheme, boolProp, DirectorProvider, DirectorPanel, ChapterRail,
  StartControl, ScreenLabel, CameraRig, Dash, TransitCaption,
  Bar, ChartLabel, chartProgress,
} = window.StoryKit;
const { D3LineChart, D3AreaChart } = window.StoryD3;
const { EditProvider, useEditable, useEditActive, EditPencil, Editable } = window.EditKit;
const { YouTubeCard } = window.MediaKit;

const th = StoryTheme;
const WW = 2400, WH = 1600;                      // world (backdrop) size in stage units

// ── Synthetic backdrop (no basemap needed) ───────────────────────────────────
const STATION = [
  { x: 760,  y: 700,  label: 'STATION 01' },
  { x: 1640, y: 900,  label: 'STATION 02' },
  { x: 1200, y: 420,  label: 'STATION 03' },
  { x: 1980, y: 1180, label: 'STATION 04' },
];
const Backdrop = React.memo(function Backdrop() {
  return (
    <svg width={WW} height={WH} viewBox={`0 0 ${WW} ${WH}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
      <defs>
        <radialGradient id="dd-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(70,200,255,0.16)"/><stop offset="1" stopColor="rgba(70,200,255,0)"/>
        </radialGradient>
      </defs>
      <rect width={WW} height={WH} fill="#08131f"/>
      <g stroke="#bfe0ff" strokeWidth="1" opacity="0.06">
        {Array.from({ length: Math.floor(WH / 100) + 1 }, (_, i) => <line key={'h' + i} x1="0" y1={i * 100} x2={WW} y2={i * 100}/>)}
        {Array.from({ length: Math.floor(WW / 100) + 1 }, (_, i) => <line key={'v' + i} x1={i * 100} y1="0" x2={i * 100} y2={WH}/>)}
      </g>
      {STATION.map((s) => (
        <g key={s.label}>
          <circle cx={s.x} cy={s.y} r="180" fill="url(#dd-glow)"/>
          <circle cx={s.x} cy={s.y} r="34" fill="none" stroke={th.ACCENT} strokeWidth="2" opacity="0.55"/>
          <circle cx={s.x} cy={s.y} r="7" fill={th.ACCENT}/>
          <text x={s.x} y={s.y + 66} textAnchor="middle" fontFamily={th.MO} fontSize="17" letterSpacing="0.22em" fill={th.DIM}>{s.label}</text>
        </g>
      ))}
    </svg>
  );
});

// ── Illustrative demo data (clearly labeled, never real-world claims) ────────
const mkPts = (n, f) => Array.from({ length: n }, (_, i) => ({ x: i, y: +f(i).toFixed(1) }));
const SERIES_A = mkPts(25, (i) => 40 + i * 2.2 + 12 * Math.sin(i * 0.55));
const SERIES_B = mkPts(25, (i) => 34 + i * 1.4 + 9 * Math.cos(i * 0.4));
// Dated series with UNEQUAL gaps (1-day steps, then 3-day, then a 9-day jump)
// — proves the x axis is time-proportional, not index-spaced.
const DAY_OFFSETS = [0, 1, 2, 3, 4, 7, 10, 13, 16, 25];
const DATED = DAY_OFFSETS.map((d, i) => ({
  x: new Date(Date.UTC(2026, 0, 2 + d)),
  y: +(52 + i * 3.1 + 10 * Math.sin(i * 0.9)).toFixed(1),
}));

// ── Chapters + Director config ───────────────────────────────────────────────
const CONFIG = {
  key: 'd3demo:director',
  chapters: [
    { key: 'lines',  n: '01', short: 'Line Chart',   camera: { x: 760,  y: 700,  scale: 1.5 } },
    { key: 'area',   n: '02', short: 'Dated Area',   camera: { x: 1640, y: 900,  scale: 1.6 } },
    { key: 'scrub',  n: '03', short: 'Scrub Test',   camera: { x: 1200, y: 420,  scale: 1.15 } },
    { key: 'extras', n: '04', short: 'Edit + Media', camera: { x: 1980, y: 1180, scale: 1.45 } },
  ],
  defaults: { dwell: 12, travel: 3.5, pullback: 0.94 },
  limits: { dwell: [5, 26], travel: [1, 9], pullback: [0.6, 1] },
  firstArrive: 8,
  outro: 3,
  intro: { x: 1200, y: 800, scale: 0.55 },
  minDip: 0.5,
};

// ── Title (with an exit fade — no hard unmount) ──────────────────────────────
function Title() {
  const { localTime, duration } = useSprite();
  const line = (i) => {
    const on = Easing.easeOutCubic(clamp((localTime - 0.25 - i * 0.3) / 0.8, 0, 1));
    const off = Easing.easeInCubic(clamp((localTime - (duration - 0.7)) / 0.7, 0, 1));
    return { opacity: on * (1 - off), transform: `translateY(${(1 - on) * 22 - off * 10}px)` };
  };
  return (
    <div style={{ position: 'absolute', left: 104, top: 250, maxWidth: 900, pointerEvents: 'auto' }}>
      <div style={{ ...line(0), fontFamily: th.MO, fontSize: 16, letterSpacing: '0.2em', color: th.ACCENT, marginBottom: 18 }}>ENGINE DEMO · STORY-KIT + D3</div>
      <div style={{ ...line(1), fontFamily: th.F, fontWeight: 900, fontSize: 74, lineHeight: 0.98, letterSpacing: '-0.03em', color: th.INK, textTransform: 'uppercase' }}>d3 on the<br/>story clock</div>
      <div style={{ ...line(2), fontFamily: th.F, fontWeight: 500, fontSize: 24, lineHeight: 1.35, color: th.SUB, marginTop: 22, maxWidth: 720 }}>
        Every chart below animates from timeline time — drag the scrubber and watch them rewind. All series are illustrative demo data.
      </div>
    </div>
  );
}

// Live playhead readout + a chart whose reveal spans the WHOLE chapter dwell:
// progress = localTime / (duration − 1). Scrub anywhere inside the chapter and
// the reveal tracks the playhead one-for-one.
function ScrubProof() {
  const { localTime, duration } = useSprite();
  const t = useTime();
  const p = clamp(localTime / Math.max(0.001, duration - 1), 0, 1);
  return (
    <div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'baseline', marginBottom: 10 }}>
        <span style={{ fontFamily: th.MO, fontSize: 12.5, color: th.DIM, letterSpacing: '0.09em' }}>REVEAL = CHAPTER PROGRESS</span>
        <span style={{ fontFamily: th.MO, fontWeight: 700, fontSize: 14, color: th.ACCENT, fontVariantNumeric: 'tabular-nums' }}>
          t={t.toFixed(1)}s · {Math.round(p * 100)}%
        </span>
      </div>
      <D3LineChart
        progress={p}
        width={560} height={200}
        data={{
          title: 'Scrub test (demo series)',
          unit: 'u',
          note: 'Reveal is a pure function of the playhead — scrub back and it rewinds.',
          series: [{ label: 'DEMO SERIES C', points: SERIES_A }],
        }}
      />
    </div>
  );
}

// ── Overlay (cards per chapter) ──────────────────────────────────────────────
// ── Chapter 04 card — owner edit mode + click-to-load media ─────────────────
// Proves both kits end-to-end: the title, the blurb and the KPI NUMBER are
// override-backed (pencil → field editor → JSON export), and the video loads
// nothing from YouTube until the reader presses play.
function ExtrasCard() {
  const editing = useEditActive();
  const title = useEditable('extras', 'title', 'Owner-editable, click-to-load');
  const desc = useEditable('extras', 'desc',
    'Enter edit mode (#edit or Ctrl+Shift+E, password "demo") and every pencil opens a field editor — including the number beside it. Drafts stay in this browser; JSON export hands them back to the story source.');
  const reach = useEditable('extras', 'kpi.reach', 1240);
  return (
    <Dash n="04" side="left" accent={th.WARN}
      kicker="EDIT KIT · MEDIA KIT"
      title={title}
      desc={desc}
      stats={[
        { v: String(reach), l: 'demo KPI — editable number' },
        { v: editing ? 'ON' : 'OFF', l: 'edit session' },
      ]}
      chart={
        <div>
          <EditPencil ch="extras" field="kpi.reach" fallback={1240} label="demo KPI" kind="number"/>
          <YouTubeCard id="aqz-KE-bpKQ" width={520}
            title="Big Buck Bunny (Blender Foundation)"
            caption="Click-to-load: nothing is requested from YouTube until you press play."/>
        </div>
      }
    />
  );
}

function Overlay({ CHT, DUR }) {
  const A = (k) => CHT.find((c) => c.key === k).arrive;
  const L = (k) => CHT.find((c) => c.key === k).leave;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <Sprite start={0} end={DUR}>
        <div style={{ position: 'absolute', top: 24, left: 32, display: 'flex', gap: 11, alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: 5, background: th.ACCENT, boxShadow: `0 0 12px ${th.ACCENT}` }}/>
          <span style={{ fontFamily: th.MO, fontSize: 14, letterSpacing: '0.13em', color: th.SUB }}>STORY-KIT ENGINE DEMO · ILLUSTRATIVE DATA ONLY</span>
        </div>
      </Sprite>

      <Sprite start={0.3} end={CONFIG.firstArrive - 0.2}>
        <Title/>
      </Sprite>

      <Sprite start={A('lines') + 0.4} end={L('lines')}>
        <Dash n="01" kicker="LINE CHART · STORY-CLOCK REVEAL" title="Two series, one clock"
          desc="The reveal eases in on the chapter's local time. Seek backward and the lines un-draw; the leading dots carry direct value labels."
          stats={[
            { v: '25', l: 'points per series' },
            { v: '2', l: 'demo series' },
            { count: { to: 100 }, v: '100', u: '%', l: 'clock-driven' },
          ]}
          chart={
            <D3LineChart
              width={560} height={210}
              data={{
                title: 'Demo line chart',
                unit: 'u',
                note: 'Illustrative demo data — generated series, no real-world referent.',
                series: [
                  { label: 'DEMO SERIES A', points: SERIES_A },
                  { label: 'DEMO SERIES B', color: th.GOOD, points: SERIES_B },
                ],
              }}
            />
          }/>
      </Sprite>

      <Sprite start={L('lines') + 0.4} end={A('area') - 0.4}>
        <TransitCaption text="Dated axis next — gaps stay proportional"/>
      </Sprite>

      <Sprite start={A('area') + 0.4} end={L('area')}>
        <Dash n="02" side="left" accent={th.GOOD} kicker="AREA CHART · TIME-PROPORTIONAL X" title="Unequal gaps render unequal"
          desc="Daily points, then 3-day steps, then a 9-day jump — the x axis is a real time scale, so the spacing tells the truth. The flagged point event is a marker, not a fake close."
          chart={
            <D3AreaChart
              width={560} height={220}
              markers={[{ x: new Date(Date.UTC(2026, 0, 9)), label: 'point event' }]}
              data={{
                title: 'Demo area chart',
                unit: 'u',
                note: 'Illustrative demo data · x = calendar days, Jan 2026.',
                series: [{ label: 'DEMO SERIES D', color: th.GOOD, points: DATED }],
              }}
            />
          }/>
      </Sprite>

      <Sprite start={A('scrub') + 0.4} end={L('scrub')}>
        <Dash n="03" kicker="SCRUB TEST · PROGRESS OVERRIDE" title="Drag the playhead"
          desc="This chart's reveal is bound to chapter progress instead of an entrance tween — proof the adapter is a pure function of story time."
          chart={<ScrubProof/>}/>
      </Sprite>

      <Sprite start={A('extras') + 0.4} end={L('extras')}>
        <ExtrasCard/>
      </Sprite>
    </div>
  );
}

// ── App ──────────────────────────────────────────────────────────────────────
function D3DemoApp(props) {
  const autoplay = boolProp(props.autoplay);
  const showRail = boolProp(props.showRail);
  const showDirector = boolProp(props.showDirector);   // HANDOFF finding 5: exports pass false
  return (
    <DirectorProvider config={CONFIG}>
      {({ DUR, CHT }) => (
        <Stage width={1920} height={1080} duration={DUR} background="#060b14" persistKey="d3demo" autoplay={autoplay} loop>
          {/* Edit chrome portals to document.body, so it stays out of the
              exportable root (HANDOFF finding 5); the pass is a soft gate. */}
          <EditProvider config={{ storyKey: 'd3demo', editPass: 'demo', theme: th }}>
          <ScreenLabel>
            <CameraRig worldWidth={WW} worldHeight={WH} background="#060b14">
              <Backdrop/>
            </CameraRig>
            <Overlay CHT={CHT} DUR={DUR}/>
            {showRail && <ChapterRail/>}
            <DirectorPanel show={showDirector}/>
            <StartControl/>
          </ScreenLabel>
          </EditProvider>
        </Stage>
      )}
    </DirectorProvider>
  );
}
window.D3DemoApp = D3DemoApp;
