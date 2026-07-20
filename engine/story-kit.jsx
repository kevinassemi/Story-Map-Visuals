/* BEGIN USAGE */
// story-kit.jsx — reusable, story-agnostic chrome + Director machinery for
// story-map stories (HANDOFF finding 13: promote the duplicated story-local
// components to an engine kit). Loads AFTER engine/animations.jsx (it reads the
// timeline engine off window) and BEFORE any story.jsx. Everything is exposed
// both flat on window (like animations.jsx) and namespaced on window.StoryKit.
//
// Exports:
//   makeTheme(overrides) / StoryTheme        — shared dark palette + fonts
//   usePrefersReducedMotion()                — live media-query hook
//   boolProp(v, dflt)                        — parse bool-ish props ("false" strings)
//   makeDirectorSettings({key,defaults,limits})
//     → { defaults, limits, clampSettings, load, save }
//     clampSettings/load carry the Number.isFinite + clamp hardening from
//     HANDOFF findings 1 (corrupt localStorage JSON must never reach state).
//   buildChapterTimeline(chapters, settings, opts) → { CHT, DUR }
//   buildChapterCamera(CHT, settings, opts)  → { x(t), y(t), s(t) }
//   chapterAtTime(CHT, t, lookahead)         — rail-highlight lookup
//   DirectorProvider / useDirector / DirectorContext
//     <DirectorProvider config={{ key, chapters, defaults, limits, firstArrive,
//                                 outro, intro, minDip, buildCamera }}>
//       {({ CHT, DUR, cam }) => <Stage duration={DUR}>…</Stage>}
//     </DirectorProvider>
//     `config` must be a STABLE reference (a module-level const, not an inline
//     per-render object) — the timeline/camera memos key on its identity, so an
//     inline object recomputes them every render.
//   PlayheadClamp                            — re-clamps the playhead when the
//     Director shrinks Stage duration (HANDOFF finding 2). DirectorPanel always
//     renders it, even when the panel UI is hidden.
//   DirectorPanel({ show, sliders, theme })  — the EDIT panel. `show={false}`
//     removes the button from the exportable root (HANDOFF finding 5) while
//     keeping PlayheadClamp active.
//   ChapterRail({ chapters, chapterAt, onJump, maxWidth, theme }) — bottom rail;
//     maxWidth is in STAGE UNITS (default 1800), never vw (HANDOFF finding 4).
//   Narrator({ segments, storageKey, theme }) — Web-Audio narration with iOS
//     silent-switch handling; registers window.__wsUnlock for the start gate.
//   StartControl({ onRestart })              — registers window.__wsRestart.
//   ScreenLabel({ label, children })         — data-screen-label for review tools.
//   CameraRig({ worldWidth, worldHeight, viewportWidth, viewportHeight,
//               background, children })      — applies the Director camera.
//   Count / Stat / Bar / ChartLabel / Dash / TransitCaption — card primitives.
//
// Story-clock rule: every animation in here derives from useTime()/useSprite()
// (scrub-safe). The one sanctioned exception (chart-honesty rule 7) is a
// one-shot entrance tween, and even those here run on sprite localTime, not
// wall-clock. Count-ups respect prefers-reduced-motion (final value instantly).
/* END USAGE */

const {
  Easing, interpolate, clamp,
  useTime, useTimeline, Sprite, useSprite,
} = window;

// ── Theme ────────────────────────────────────────────────────────────────────
// One default look (the shared dark-blue system both shipped stories use);
// stories re-skin via makeTheme({ accent: '#…', … }).
const StoryTheme = {
  F: 'Archivo, system-ui, sans-serif',
  MO: '"JetBrains Mono", ui-monospace, monospace',
  INK: '#eef4fb',
  SUB: 'rgba(238,244,251,0.72)',
  DIM: 'rgba(238,244,251,0.5)',
  ACCENT: '#46c8ff',
  GOOD: '#37d39a',
  BAD: '#f0603f',
  WARN: '#f4b73d',
  CARD: 'rgba(9,17,28,0.92)',
  BRD: 'rgba(120,190,255,0.26)',
  CHIP_INK: '#05131f',            // text on accent-filled chips/buttons
  RAMP: ['#9fe7cf', '#63d6b2', '#f4c752', '#ef8a4a', '#f0603f'], // ordinal light→hot
};
const makeTheme = (o) => ({ ...StoryTheme, ...(o || {}) });

// ── Small helpers ────────────────────────────────────────────────────────────
// Props can arrive as strings ("false") when mounted via x-import / config.
const boolProp = (v, dflt = true) => (v == null ? dflt : !(v === false || v === 'false' || v === 0 || v === '0'));

function usePrefersReducedMotion() {
  const get = () => {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  };
  const [reduced, setReduced] = React.useState(get);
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

// ── Director settings store ──────────────────────────────────────────────────
// makeDirectorSettings({ key:'mystory:director',
//                        defaults:{ dwell:13, travel:4.2, pullback:0.94 },
//                        limits:{ dwell:[5,26], travel:[1,9], pullback:[0.6,1] } })
// HANDOFF finding 1 hardening: clampSettings coerces every field with
// Number.isFinite (strings, NaN, Infinity, null from hand-edited or corrupt
// localStorage all fall back to the default), and load() clamps the PARSED
// object — bad JSON can never reach React state or string-concat into NaN.
function makeDirectorSettings({ key, defaults, limits }) {
  if (!key || !defaults) throw new Error('makeDirectorSettings needs { key, defaults }');
  const lims = limits || {};
  const num = (v, fallback) => {
    const n = typeof v === 'string' ? parseFloat(v) : v;
    return Number.isFinite(n) ? n : fallback;
  };
  const clampSettings = (s) => {
    const out = {};
    for (const k in defaults) {
      const lim = lims[k];
      const v = num(s && s[k], defaults[k]);
      out[k] = lim ? clamp(v, lim[0], lim[1]) : v;
    }
    return out;
  };
  const load = () => {
    let parsed = {};
    try { parsed = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { parsed = {}; }
    try { return clampSettings({ ...defaults, ...parsed }); } catch (e) { return { ...defaults }; }
  };
  const save = (s) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) {} };
  return { key, defaults, limits: lims, clampSettings, load, save };
}

// ── Timeline + camera builders ───────────────────────────────────────────────
// chapters: [{ key, n, short, camera:{x,y,scale}, … }] — arrive/leave computed
// from settings.dwell / settings.travel.
function buildChapterTimeline(chapters, settings, opts = {}) {
  const firstArrive = Number.isFinite(+opts.firstArrive) ? +opts.firstArrive : 12;
  const outro = Number.isFinite(+opts.outro) ? +opts.outro : 3.2;
  const dwell = Number.isFinite(+settings.dwell) ? +settings.dwell : 12;
  const travel = Number.isFinite(+settings.travel) ? +settings.travel : 4;
  const CHT = [];
  let t = firstArrive;
  for (const ch of chapters || []) {
    const arrive = t, leave = t + dwell;
    CHT.push({ ...ch, arrive, leave });
    t = leave + travel;
  }
  return { CHT, DUR: (CHT.length ? CHT[CHT.length - 1].leave : firstArrive) + outro };
}

// Hold on each chapter, ease out, gentle mid-transition pull-back. The dip is
// floored (minDip) so the map never shrinks past the viewport ("bounce at the
// edge"), and scaled by settings.pullback (1 = pure glide).
function buildChapterCamera(CHT, settings, opts = {}) {
  const minDip = Number.isFinite(+opts.minDip) ? +opts.minDip : 0.46;
  const intro = opts.intro || (CHT[0] && CHT[0].camera) || { x: 0, y: 0, scale: 1 };
  const pullback = Number.isFinite(+settings.pullback) ? +settings.pullback : 1;
  const eo = Easing.easeOutCubic, ei = Easing.easeInCubic, eio = Easing.easeInOutCubic, lin = Easing.linear;
  const T = [], X = [], Y = [], S = [], E = [];
  const push = (t, c, e) => { T.push(t); X.push(c.x); Y.push(c.y); S.push(c.scale); E.push(e); };
  push(0, intro, eio);
  for (let i = 0; i < CHT.length; i++) {
    const c = CHT[i];
    push(c.arrive, c.camera, lin);       // hold arrive→leave
    push(c.leave, c.camera, ei);         // ease out toward the transition
    if (i < CHT.length - 1) {
      const nx = CHT[i + 1], mt = (c.leave + nx.arrive) / 2;
      const base = Math.min(c.camera.scale, nx.camera.scale);
      const dip = Math.max(minDip, base * pullback);
      push(mt, { x: (c.camera.x + nx.camera.x) / 2, y: (c.camera.y + nx.camera.y) / 2, scale: dip }, eo);
    }
  }
  return { x: interpolate(T, X, E), y: interpolate(T, Y, E), s: interpolate(T, S, E) };
}

// Which chapter "owns" time t (for rail highlight / screen labels). The
// lookahead pre-arms the highlight during the approach; callers should pass
// min(2, travel/2) so a short transition never highlights the next chapter
// early (HANDOFF finding 7) — DirectorProvider computes exactly that.
function chapterAtTime(CHT, t, lookahead = 2) {
  if (!CHT) return null;
  for (let i = CHT.length - 1; i >= 0; i--) if (t >= CHT[i].arrive - lookahead) return CHT[i];
  return null;
}

// ── Director context ─────────────────────────────────────────────────────────
const DirectorContext = React.createContext(null);
const useDirector = () => React.useContext(DirectorContext);

// One provider owns settings persistence, the derived timeline and the camera.
// config: { key, chapters, defaults, limits, firstArrive, outro, intro, minDip,
//           buildCamera?(CHT, settings) — override for hand-authored cameras }
// children may be a function receiving the director value (to feed Stage its
// duration) or plain nodes.
function DirectorProvider({ config, theme, children }) {
  const store = React.useMemo(() => makeDirectorSettings(config), []);   // config identity is per-mount
  const [settings, setSettingsRaw] = React.useState(() => store.load());
  const setSettings = React.useCallback((next) => {
    setSettingsRaw((s) => store.clampSettings(typeof next === 'function' ? next(s) : next));
  }, [store]);
  React.useEffect(() => { store.save(settings); }, [settings, store]);
  const { CHT, DUR } = React.useMemo(
    () => buildChapterTimeline(config.chapters, settings, config),
    [config, settings]
  );
  const cam = React.useMemo(
    () => (config.buildCamera ? config.buildCamera(CHT, settings) : buildChapterCamera(CHT, settings, config)),
    [config, CHT, settings]
  );
  const lookahead = Math.min(2, (Number.isFinite(+settings.travel) ? +settings.travel : 4) / 2);
  const th = theme || StoryTheme;
  const value = React.useMemo(
    () => ({ CHT, DUR, cam, settings, setSettings, lookahead, theme: th,
             defaults: store.defaults, limits: store.limits, clampSettings: store.clampSettings }),
    [CHT, DUR, cam, settings, setSettings, lookahead, th, store]
  );
  return (
    <DirectorContext.Provider value={value}>
      {typeof children === 'function' ? children(value) : children}
    </DirectorContext.Provider>
  );
}

// ── Playhead clamp (HANDOFF finding 2) ───────────────────────────────────────
// When the Director shrinks the Stage duration below the current playhead the
// stock Stage either modulo-teleports (playing) or strands the playhead past
// every overlay (paused). Mount this anywhere inside Stage; it snaps the
// playhead back into [0, duration] whenever duration changes.
// Layout effect (not passive): the clamp must commit in the same paint as the
// duration change, or a paused story flashes one frame with every overlay
// Sprite unmounted (time > DUR) before snapping back. This matches the
// original in-story fix, which clamped inside the same event handler.
function PlayheadClamp() {
  const { time, duration, setTime } = useTimeline();
  const tRef = React.useRef(time);
  tRef.current = time;
  const useClampEffect = React.useLayoutEffect || React.useEffect;
  useClampEffect(() => {
    if (tRef.current > duration) setTime(clamp(tRef.current, 0, duration));
  }, [duration, setTime]);
  return null;
}

// ── Director panel (the EDIT feature) ────────────────────────────────────────
// Default sliders cover the stock settings; pass `sliders` to extend. Each
// slider: { key, label, hint, min, max, step, get(settings)→number,
//           disp(settings)→string, set(number)→patch }.
function defaultDirectorSliders(limits) {
  const lim = (k, lo, hi) => (limits && limits[k]) || [lo, hi];
  return [
    { key: 'dwell', label: 'Time on each chapter', hint: 'how long the camera holds on each chapter',
      min: lim('dwell', 5, 26)[0], max: lim('dwell', 5, 26)[1], step: 0.5,
      get: (s) => s.dwell, disp: (s) => s.dwell.toFixed(1) + 's', set: (v) => ({ dwell: v }) },
    { key: 'travel', label: 'Transition time', hint: 'shorter = faster zoom between chapters',
      min: lim('travel', 1, 9)[0], max: lim('travel', 1, 9)[1], step: 0.1,
      get: (s) => s.travel, disp: (s) => s.travel.toFixed(1) + 's', set: (v) => ({ travel: v }) },
    { key: 'pullback', label: 'Zoom-out between chapters', hint: 'how far it pulls back · 0% = pure glide, no bounce',
      min: 0, max: 40, step: 2,
      get: (s) => Math.round((1 - s.pullback) * 100), disp: (s) => Math.round((1 - s.pullback) * 100) + '%',
      set: (v) => ({ pullback: 1 - v / 100 }) },
  ];
}

function DirectorPanel({ show = true, sliders, theme }) {
  const dir = useDirector();
  const { setTime, setPlaying } = useTimeline();
  const [open, setOpen] = React.useState(false);
  if (!dir) return null;
  const th = theme || dir.theme || StoryTheme;
  const { settings, setSettings, defaults, limits, DUR } = dir;
  // Even with the panel hidden (exports/embeds — HANDOFF finding 5) the
  // duration clamp must stay active: settings persisted from an edit session
  // still shape DUR on a viewer's machine.
  if (!boolProp(show)) return <PlayheadClamp/>;
  const specs = (sliders || defaultDirectorSliders(limits)).filter((sp) => settings[sp.key] !== undefined || sliders);
  const upd = (patch) => setSettings((s) => ({ ...s, ...patch }));
  // Runtime readout — round the total first so 179.6s reads 3:00, never 2:60
  // (HANDOFF finding 11).
  const total = Math.round(DUR);
  const mins = Math.floor(total / 60), secs = total % 60;
  const tune = (sz) => (
    <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/>
      <circle cx="9" cy="8" r="2.6" fill="currentColor"/><circle cx="15" cy="16" r="2.6" fill="currentColor"/>
    </svg>
  );
  const btn = (primary) => ({ flex: 1, fontFamily: th.F, fontWeight: 700, fontSize: 13, color: primary ? th.CHIP_INK : th.INK,
    background: primary ? th.ACCENT : 'rgba(255,255,255,0.06)', border: primary ? 'none' : `1px solid ${th.BRD}`,
    borderRadius: 8, padding: '9px 10px', cursor: 'pointer' });
  return (
    <div style={{ position: 'absolute', left: 22, bottom: 74, zIndex: 40, pointerEvents: 'auto' }}>
      <PlayheadClamp/>
      {open && (
        <div style={{ position: 'absolute', left: 0, bottom: 52, width: 294, background: th.CARD, border: `1.5px solid ${th.BRD}`,
          borderRadius: 14, padding: '16px 18px', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontFamily: th.MO, fontSize: 12.5, letterSpacing: '0.08em', color: th.ACCENT }}>DIRECTOR · CAMERA</span>
            <span style={{ fontFamily: th.MO, fontSize: 11.5, color: th.DIM }}>run ~{mins}:{String(secs).padStart(2, '0')}</span>
          </div>
          {specs.map((sp) => (
            <div style={{ marginBottom: 13 }} key={sp.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: th.F, fontSize: 13, color: th.INK, marginBottom: 5 }}>
                <span>{sp.label}</span><span style={{ fontFamily: th.MO, color: th.ACCENT }}>{sp.disp(settings)}</span>
              </div>
              <input type="range" min={sp.min} max={sp.max} step={sp.step} value={sp.get(settings)}
                onChange={(e) => upd(sp.set(parseFloat(e.target.value)))}
                style={{ width: '100%', accentColor: th.ACCENT, cursor: 'pointer' }}/>
              {sp.hint && <div style={{ fontFamily: th.MO, fontSize: 10, color: th.DIM, marginTop: 2 }}>{sp.hint}</div>}
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button onClick={() => { setTime(0); setPlaying(true); }} style={btn(true)}>▶ From start</button>
            <button onClick={() => setSettings({ ...defaults })} style={btn(false)}>Reset</button>
          </div>
          <div style={{ fontFamily: th.MO, fontSize: 10, color: th.DIM, marginTop: 10 }}>Saved to this browser.</div>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} title="Edit — camera controls"
        style={{ display: 'flex', gap: 8, alignItems: 'center', fontFamily: th.MO, fontWeight: 700, fontSize: 12.5, letterSpacing: '0.06em',
          color: open ? th.CHIP_INK : th.SUB, background: open ? th.ACCENT : 'rgba(6,12,22,0.85)', border: open ? 'none' : `1px solid ${th.BRD}`,
          borderRadius: 10, padding: '10px 14px', cursor: 'pointer' }}>
        {tune(15)} EDIT
      </button>
    </div>
  );
}

// ── Chapter rail ─────────────────────────────────────────────────────────────
// chapters default to the Director timeline; stories with hand-authored
// timelines pass `chapters` (needing {key,n,short,arrive}) and optionally their
// own `chapterAt(t)`. maxWidth is in stage units (the stage is scaled as one
// canvas, so vw would double-apply the viewport — HANDOFF finding 4).
function ChapterRail({ chapters, chapterAt, onJump, maxWidth = 1800, theme }) {
  const { time, setTime, setPlaying } = useTimeline();
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  const CHT = chapters || (dir && dir.CHT) || [];
  const cur = chapterAt ? chapterAt(time) : chapterAtTime(CHT, time, dir ? dir.lookahead : 2);
  const jump = onJump || ((c) => { setTime(c.arrive + 0.15); setPlaying(true); });
  return (
    <div style={{ position: 'absolute', bottom: 18, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6,
      padding: '8px 11px', background: 'rgba(6,12,22,0.86)', border: `1px solid ${th.BRD}`, borderRadius: 14, zIndex: 30,
      maxWidth, flexWrap: 'wrap', justifyContent: 'center' }}>
      {CHT.map((c) => {
        const active = cur && cur.key === c.key;
        return (
          <button key={c.key} onClick={() => jump(c)}
            style={{ display: 'flex', gap: 7, alignItems: 'center', padding: '7px 12px', borderRadius: 9, cursor: 'pointer',
              border: `1.5px solid ${active ? th.ACCENT : 'rgba(255,255,255,0.12)'}`,
              background: active ? 'rgba(70,200,255,0.16)' : 'rgba(255,255,255,0.03)' }}>
            <span style={{ fontFamily: th.MO, fontSize: 12.5, fontWeight: 700, color: active ? th.ACCENT : th.DIM }}>{c.n}</span>
            <span style={{ fontFamily: th.F, fontSize: 14.5, fontWeight: 600, color: active ? th.INK : th.SUB, whiteSpace: 'nowrap' }}>{c.short}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Start control + screen label ─────────────────────────────────────────────
// The build's start gate calls window.__wsRestart() (jump to 0 + play) and
// window.__wsUnlock() (arm audio inside the tap gesture). StartControl owns
// __wsRestart; Narrator owns __wsUnlock when mounted, so StartControl only
// installs a no-op fallback for stories without narration.
function StartControl({ onRestart }) {
  const { setTime, setPlaying } = useTimeline();
  React.useEffect(() => {
    window.__wsRestart = () => {
      if (onRestart) { try { onRestart({ setTime, setPlaying }); } catch (e) {} return; }
      try { setTime(0); } catch (e) {}
      try { setPlaying(true); } catch (e) {}
    };
    if (!window.__wsUnlock) window.__wsUnlock = () => {};
    return () => { try { delete window.__wsRestart; } catch (e) { window.__wsRestart = undefined; } };
  }, [setTime, setPlaying, onRestart]);
  return null;
}

// data-screen-label carries "t=…s · CH …" so DOM-rerendering screenshot/review
// tools can caption captures. Default label uses the Director timeline.
function ScreenLabel({ label, children }) {
  const t = useTime();
  const dir = useDirector();
  let l;
  if (label) l = label(t);
  else {
    const ch = chapterAtTime(dir && dir.CHT, t, dir ? dir.lookahead : 2);
    l = `t=${Math.floor(t)}s${ch ? ' · CH ' + ch.n + ' ' + ch.short : ' · intro'}`;
  }
  return <div data-screen-label={l} style={{ position: 'absolute', inset: 0 }}>{children}</div>;
}

// ── Camera rig ───────────────────────────────────────────────────────────────
// The standard world→viewport transform (WorldLayer math, story-agnostic):
// centers the Director camera's (x, y) at scale s inside the stage viewport.
function CameraRig({ worldWidth, worldHeight, viewportWidth = 1920, viewportHeight = 1080, background, children }) {
  const t = useTime();
  const dir = useDirector();
  const C = dir && dir.cam;
  const x = C ? C.x(t) : worldWidth / 2;
  const y = C ? C.y(t) : worldHeight / 2;
  const s = C ? C.s(t) : 1;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: worldWidth, height: worldHeight, transformOrigin: '0 0',
        transform: `translate(${viewportWidth / 2 - x * s}px, ${viewportHeight / 2 - y * s}px) scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

// ── Narrator ─────────────────────────────────────────────────────────────────
// segments: [{ at:seconds, id, file }]. Plays the segment for the current
// story time via Web Audio (plays through the iOS silent switch), falls back
// to <audio>. Persists mute state under `storageKey`. Class names
// ws-incanvas-audio / ws-fixed-audio are load-bearing: the build CSS swaps the
// in-canvas button for a fixed one on small screens.
function Narrator({ segments = [], storageKey = 'story-narration', theme }) {
  const t = useTime();
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  const [on, setOn] = React.useState(() => { try { return localStorage.getItem(storageKey) !== '0'; } catch (e) { return true; } });
  const [armed, setArmed] = React.useState(false);   // audio unlocked by a user gesture
  const last = React.useRef({ id: null, t: 0 });
  const ctxRef = React.useRef(null);   // Web Audio context (beats the iOS silent switch)
  const gainRef = React.useRef(null);
  const srcRef = React.useRef(null);   // current AudioBufferSourceNode
  const bufRef = React.useRef({});     // id -> decoded AudioBuffer (cache)
  const htmlRef = React.useRef(null);  // fallback <audio> if Web Audio is unavailable
  const onRef = React.useRef(on); onRef.current = on;

  const ensureCtx = React.useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const g = ctx.createGain(); g.gain.value = 1; g.connect(ctx.destination);
    ctxRef.current = ctx; gainRef.current = g;
    return ctx;
  }, []);
  const stopSrc = React.useCallback(() => {
    if (srcRef.current) { try { srcRef.current.onended = null; srcRef.current.stop(); } catch (e) {} try { srcRef.current.disconnect(); } catch (e) {} srcRef.current = null; }
    if (htmlRef.current) { try { htmlRef.current.pause(); } catch (e) {} }
  }, []);
  const playSeg = React.useCallback((seg, offset) => {
    const ctx = ensureCtx();
    if (!ctx) {   // fallback path
      if (!htmlRef.current) { htmlRef.current = new Audio(); htmlRef.current.playsInline = true; htmlRef.current.setAttribute('playsinline', ''); }
      const a = htmlRef.current; a.src = seg.file; try { a.currentTime = Math.max(0, offset || 0); } catch (e) {}
      const p = a.play(); if (p && p.catch) p.catch(() => {}); return;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const wantId = seg.id;
    const startWith = (buf) => {
      if (onRef.current !== true || last.current.id !== wantId) return;
      stopSrc();
      const src = ctx.createBufferSource();
      src.buffer = buf; src.connect(gainRef.current);
      const off = Math.min(Math.max(0, offset || 0), Math.max(0, buf.duration - 0.05));
      try { src.start(0, off); } catch (e) { try { src.start(0); } catch (e2) {} }
      srcRef.current = src;
    };
    if (bufRef.current[wantId]) { startWith(bufRef.current[wantId]); return; }
    fetch(seg.file).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => {
      const d = ctx.decodeAudioData(ab, res, rej);   // support promise + callback forms
      if (d && d.then) d.then(res, rej);
    })).then((buf) => { bufRef.current[wantId] = buf; startWith(buf); }).catch(() => {});
  }, [ensureCtx, stopSrc]);

  const armNow = React.useCallback(() => {
    const ctx = ensureCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    last.current.id = null;   // force the scheduler to (re)start the current segment
    setArmed(true);
  }, [ensureCtx]);

  // scheduler: play the segment for the current time (only once audio is armed)
  React.useEffect(() => {
    if (!on || !armed) return;
    let seg = null;
    for (let i = segments.length - 1; i >= 0; i--) { if (t >= segments[i].at) { seg = segments[i]; break; } }
    const jumpedBack = t < last.current.t - 1.5;
    if (seg && (seg.id !== last.current.id || jumpedBack)) {
      last.current = { id: seg.id, t: t };
      playSeg(seg, t - seg.at);
    } else {
      last.current.t = t;
    }
  }, [t, on, armed, playSeg, segments]);

  // unlock audio on the first user gesture (required by every browser)
  React.useEffect(() => {
    if (!on || armed) return;
    const unlock = () => { armNow(); remove(); };
    const remove = () => { ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.removeEventListener(ev, unlock, true)); };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.addEventListener(ev, unlock, true));
    return remove;
  }, [on, armed, armNow]);

  // expose __wsUnlock for the start-gate splash so the first tap guarantees sound-on within the gesture
  React.useEffect(() => {
    window.__wsUnlock = () => { try { localStorage.setItem(storageKey, '1'); } catch (e) {} setOn(true); armNow(); };
    return () => { try { delete window.__wsUnlock; } catch (e) { window.__wsUnlock = undefined; } };
  }, [armNow, storageKey]);

  React.useEffect(() => () => { stopSrc(); if (ctxRef.current) { try { ctxRef.current.close(); } catch (e) {} } }, [stopSrc]);

  const toggle = () => {
    setOn((v) => {
      const next = !v;
      try { localStorage.setItem(storageKey, next ? '1' : '0'); } catch (e) {}
      if (!next) { stopSrc(); }
      else { const ctx = ensureCtx(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); last.current.id = null; setArmed(true); }
      return next;
    });
  };

  if (!segments.length) return null;
  const showHint = on && !armed;
  const speaker = (sz) => (
    <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H2v6h4l5 4z"/>
      {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7 M19 5a9 9 0 0 1 0 14"/> : <path d="M16 9l6 6 M22 9l-6 6"/>}
    </svg>
  );
  return (
    <React.Fragment>
      <div className="ws-incanvas-audio" style={{ position: 'absolute', bottom: 24, left: 30, zIndex: 35, display: 'flex', gap: 10, alignItems: 'center' }}>
        <button onClick={toggle} title={on ? 'Mute narration' : 'Unmute narration'} aria-label={on ? 'Mute narration' : 'Unmute narration'}
          style={{ display: 'flex', gap: 9, alignItems: 'center', fontFamily: th.MO, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.08em',
            color: on ? th.CHIP_INK : th.SUB, background: on ? th.ACCENT : 'rgba(5,13,23,0.8)',
            border: on ? 'none' : `1px solid ${th.BRD}`, borderRadius: 8, padding: '11px 15px', cursor: 'pointer' }}>
          {speaker(15)}
          {on ? 'SOUND ON' : 'MUTED'}
        </button>
        {showHint && <span style={{ fontFamily: th.MO, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', color: th.CHIP_INK, background: th.ACCENT, borderRadius: 20, padding: '8px 13px', whiteSpace: 'nowrap' }}>▸ TAP FOR SOUND</span>}
      </div>
      {typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(
        <button className={'ws-fixed-audio' + (on ? ' on' : '')} onClick={toggle} aria-label={on ? 'Mute narration' : 'Unmute narration'}>
          {speaker(24)}
          <span>{on ? 'SOUND ON' : 'MUTED'}</span>
        </button>,
        document.body
      )}
    </React.Fragment>
  );
}

// ── Card primitives ──────────────────────────────────────────────────────────
// Count-up. Runs on the sprite's local story time (scrub-safe) and renders the
// final value immediately under prefers-reduced-motion (chart-honesty rule 5).
function Count({ to, delay = 0.5, dur = 1.1, fmt }) {
  const { localTime } = useSprite();
  const reduced = usePrefersReducedMotion();
  const p = reduced ? 1 : Easing.easeOutExpo(clamp((localTime - delay) / dur, 0, 1));
  const v = to * p;
  return <span>{fmt ? fmt(v) : Math.round(v).toLocaleString()}</span>;
}

// KPI stat. Numbers render in mono + tabular-nums (chart-honesty rule 4).
function Stat({ v, u, l, i = 0, color, count, theme }) {
  const { localTime } = useSprite();
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  const p = Easing.easeOutCubic(clamp((localTime - 0.5 - i * 0.16) / 0.6, 0, 1));
  const len = String(v).length + (u ? u.length * 0.6 : 0);
  const fs = len >= 10 ? 27 : len >= 8 ? 32 : 40;
  return (
    <div style={{ opacity: p, transform: `translateY(${(1 - p) * 12}px)`, minWidth: 0 }}>
      <div style={{ fontFamily: th.MO, fontWeight: 700, fontSize: fs, lineHeight: 1, color: color || th.INK,
        letterSpacing: '-0.01em', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {count ? <Count to={count.to} fmt={count.fmt} delay={0.55 + i * 0.16}/> : v}
        {u && <span style={{ fontSize: 16, fontWeight: 600, color: th.DIM, marginLeft: 4 }}>{u}</span>}
      </div>
      <div style={{ fontFamily: th.F, fontSize: 14.5, color: th.SUB, marginTop: 6, lineHeight: 1.25 }}>{l}</div>
    </div>
  );
}

// Horizontal bar row (label | track | value). p is the chart's reveal progress.
function Bar({ l, val, max, unit, color, p, sub, theme }) {
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '176px 1fr 92px', gap: 12, alignItems: 'center' }}>
      <div style={{ fontFamily: th.F, fontSize: 14.5, color: th.INK, textAlign: 'right', lineHeight: 1.15 }}>
        {l}{sub && <div style={{ fontFamily: th.MO, fontSize: 11, color: th.DIM }}>{sub}</div>}
      </div>
      <div style={{ height: 17, background: 'rgba(255,255,255,0.07)', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${Math.max(2, (val / max) * 100 * p)}%`, background: color, borderRadius: 8 }}/>
      </div>
      <div style={{ fontFamily: th.MO, fontSize: 14, color, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        {typeof val === 'number' ? (val).toFixed(val < 10 ? 1 : 0) : val}{unit && <span style={{ color: th.DIM, fontSize: 11.5 }}> {unit}</span>}
      </div>
    </div>
  );
}

// Small mono kicker above a chart.
function ChartLabel({ children, theme }) {
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  return <div style={{ fontFamily: th.MO, fontSize: 12.5, color: th.DIM, letterSpacing: '0.09em', marginBottom: 10 }}>{children}</div>;
}

// Shared chart reveal-progress curve (story-clock driven).
const chartProgress = (localTime, delay = 0.85, dur = 1.25) => Easing.easeInOutCubic(clamp((localTime - delay) / dur, 0, 1));

// Dashboard card. Enter/exit derive from the sprite window, so mount it inside
// <Sprite start end>. `footer` is a free slot (detail buttons, edit affordances).
function Dash({ side = 'right', n, kicker, title, desc, stats, chart, sources, footer, accent, width = 690, top = 78, theme }) {
  const { localTime, duration } = useSprite();
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  const ac = accent || th.ACCENT;
  const enter = Easing.easeOutCubic(clamp((localTime - 0.1) / 0.7, 0, 1));
  const exit = Easing.easeInCubic(clamp((localTime - (duration - 0.6)) / 0.6, 0, 1));
  const op = enter * (1 - exit);
  const tx = (1 - enter) * (side === 'right' ? 46 : -46) + exit * (side === 'right' ? 30 : -30);
  return (
    <div style={{ position: 'absolute', top, [side]: 52, width, opacity: op, transform: `translateX(${tx}px)`,
      background: th.CARD, border: `1.5px solid ${th.BRD}`, borderRadius: 16, padding: '24px 30px 20px',
      boxShadow: '0 24px 70px rgba(0,0,0,0.6)', pointerEvents: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontFamily: th.MO, fontWeight: 700, fontSize: 14, color: th.CHIP_INK, background: ac, borderRadius: 6, padding: '3px 9px' }}>CH {n}</span>
        <span style={{ fontFamily: th.MO, fontSize: 13.5, color: ac, letterSpacing: '0.05em' }}>{kicker}</span>
      </div>
      <div style={{ fontFamily: th.F, fontWeight: 800, fontSize: 31, lineHeight: 1.08, color: th.INK, letterSpacing: '-0.02em', margin: '11px 0 8px' }}>{title}</div>
      {desc && <div style={{ fontFamily: th.F, fontSize: 16, lineHeight: 1.42, color: th.SUB, marginBottom: 16 }}>{desc}</div>}
      {stats && <div style={{ display: 'grid', gridTemplateColumns: `repeat(${stats.length},1fr)`, gap: 18, marginBottom: 18 }}>
        {stats.map((s, i) => <Stat key={i} i={i} theme={th} {...s}/>)}
      </div>}
      {chart && <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 16 }}>{chart}</div>}
      {sources && <div style={{ display: 'flex', gap: 7, marginTop: 14, flexWrap: 'wrap' }}>{sources.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer"
          style={{ fontFamily: th.MO, fontSize: 11, padding: '4px 9px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.18)', color: th.SUB, textDecoration: 'none' }}>{s.label} →</a>
      ))}</div>}
      {footer}
    </div>
  );
}

// Centered caption pill for transit moments between chapters.
function TransitCaption({ text, theme }) {
  const { localTime, duration } = useSprite();
  const dir = useDirector();
  const th = theme || (dir && dir.theme) || StoryTheme;
  const enter = Easing.easeOutCubic(clamp(localTime / 0.5, 0, 1));
  const exit = Easing.easeInCubic(clamp((localTime - (duration - 0.5)) / 0.5, 0, 1));
  return (
    <div style={{ position: 'absolute', bottom: 110, left: '50%', transform: `translateX(-50%) translateY(${(1 - enter) * 16}px)`,
      opacity: enter * (1 - exit), background: 'rgba(5,13,23,0.82)', border: `1px solid ${th.BRD}`, borderRadius: 30,
      padding: '12px 28px', fontFamily: th.F, fontSize: 21, color: th.INK, whiteSpace: 'nowrap' }}>
      {text}
    </div>
  );
}

// ── Expose ───────────────────────────────────────────────────────────────────
const StoryKit = {
  StoryTheme, makeTheme, boolProp, usePrefersReducedMotion,
  makeDirectorSettings, buildChapterTimeline, buildChapterCamera, chapterAtTime,
  DirectorContext, DirectorProvider, useDirector, defaultDirectorSliders,
  PlayheadClamp, DirectorPanel, ChapterRail, StartControl, ScreenLabel, CameraRig, Narrator,
  Count, Stat, Bar, ChartLabel, chartProgress, Dash, TransitCaption,
};
window.StoryKit = StoryKit;
Object.assign(window, StoryKit);
