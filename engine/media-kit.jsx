/* BEGIN USAGE */
// media-kit.jsx — shared media-exhibit components for story-map stories,
// implementing the story-common media-exhibits.md rules. Loads after
// engine/story-kit.jsx (for the shared theme; falls back if absent) and before
// any story.jsx. Exposed on window.MediaKit and flat on window.
//
// YouTubeCard({ id, poster, title, caption, width, aspect, start, theme })
//   CLICK-TO-LOAD YouTube embed (media-exhibits rule): the card renders a
//   LOCAL poster image — or, with no poster, a labeled placeholder naming the
//   video — and loads NOTHING from the network until the reader clicks play.
//   Only then is the youtube-nocookie.com iframe injected. That click-time
//   fetch is the one sanctioned runtime network call (self-contained rule);
//   until it happens the page works fully offline.
//   • id      — YouTube video id, validated against [A-Za-z0-9_-]; a missing or
//               invalid id renders the labeled placeholder, never a broken
//               frame (media-exhibits graceful-fallback rule).
//   • poster  — LOCAL image path/data URI. Never point this at i.ytimg.com —
//               that would be a page-load network call, defeating the pattern.
//   • title   — accessible name for the play button + iframe title.
//   • caption — small caption line under the card.
//   • width / aspect — stage-unit width (default 560) and aspect (default 16/9).
//   • start   — optional start offset in seconds.
/* END USAGE */

const MK_FALLBACK_THEME = {
  F: 'Archivo, system-ui, sans-serif',
  MO: '"JetBrains Mono", ui-monospace, monospace',
  INK: '#eef4fb', SUB: 'rgba(238,244,251,0.72)', DIM: 'rgba(238,244,251,0.5)',
  ACCENT: '#46c8ff', BAD: '#f0603f',
  CARD: 'rgba(9,17,28,0.96)', BRD: 'rgba(120,190,255,0.26)', CHIP_INK: '#05131f',
};
const mkTheme = (t) => t || (window.StoryKit && window.StoryKit.StoryTheme) || MK_FALLBACK_THEME;

const YT_ID_OK = /^[A-Za-z0-9_-]{6,20}$/;   // real ids are 11 chars; stay lenient but strict on charset

function YouTubeCard({ id, poster, title, caption, width = 560, aspect = 16 / 9, start, theme }) {
  const th = mkTheme(theme);
  const [loaded, setLoaded] = React.useState(false);
  const safeId = typeof id === 'string' && YT_ID_OK.test(id) ? id : null;
  const height = Math.round(width / aspect);
  const vidTitle = title || 'YouTube video';

  const cap = caption && (
    <div style={{ fontFamily: th.F, fontSize: 12.5, lineHeight: 1.45, color: th.DIM, marginTop: 8, maxWidth: width }}>{caption}</div>
  );

  // Invalid / missing id → labeled placeholder (never a broken element).
  if (!safeId) {
    return (
      <div style={{ width, maxWidth: '100%' }}>
        <div style={{ width: '100%', height, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 8, border: '1.5px dashed ' + th.BRD, borderRadius: 12, background: 'rgba(255,255,255,0.03)' }}>
          <div style={{ fontFamily: th.MO, fontSize: 12, letterSpacing: '0.12em', color: th.DIM }}>YOUTUBE SLOT</div>
          <div style={{ fontFamily: th.F, fontSize: 13, color: th.SUB, padding: '0 24px', textAlign: 'center' }}>
            {vidTitle} — missing or invalid video id
          </div>
        </div>
        {cap}
      </div>
    );
  }

  if (loaded) {
    const src = 'https://www.youtube-nocookie.com/embed/' + safeId
      + '?autoplay=1&rel=0'
      + (Number.isFinite(+start) && +start > 0 ? '&start=' + Math.floor(+start) : '');
    return (
      <div style={{ width, maxWidth: '100%' }}>
        <iframe width={width} height={height} src={src} title={vidTitle}
          style={{ display: 'block', width: '100%', height, border: 0, borderRadius: 12, background: '#000' }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen/>
        {cap}
      </div>
    );
  }

  // Pre-click: local poster or labeled placeholder + play affordance. No
  // network activity of any kind happens in this state.
  return (
    <div style={{ width, maxWidth: '100%' }}>
      <button onClick={() => setLoaded(true)} aria-label={'Play video: ' + vidTitle}
        style={{ position: 'relative', display: 'block', width: '100%', height, padding: 0, overflow: 'hidden',
          border: poster ? '1.5px solid ' + th.BRD : '1.5px dashed ' + th.BRD, borderRadius: 12,
          background: '#0a1420', cursor: 'pointer', pointerEvents: 'auto' }}>
        {poster
          ? <img src={poster} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}/>
          : (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 9, padding: '0 24px' }}>
              <div style={{ fontFamily: th.MO, fontSize: 12, letterSpacing: '0.12em', color: th.DIM }}>YOUTUBE EXHIBIT</div>
              <div style={{ fontFamily: th.F, fontWeight: 700, fontSize: 17, lineHeight: 1.3, color: th.INK, textAlign: 'center', maxWidth: '80%' }}>{vidTitle}</div>
              <div style={{ fontFamily: th.MO, fontSize: 11, color: th.DIM }}>youtu.be/{safeId}</div>
            </div>
          )}
        {/* play badge */}
        <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 64, height: 64,
          borderRadius: '50%', background: th.ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.55)', opacity: poster ? 0.96 : 0.9 }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill={th.CHIP_INK} aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        </div>
        {/* honesty strip: nothing has loaded yet */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 12px', textAlign: 'center',
          fontFamily: th.MO, fontSize: 10.5, letterSpacing: '0.08em', color: th.SUB, background: 'rgba(5,10,18,0.82)' }}>
          ▶ TAP TO LOAD — fetches from YouTube (nocookie) only when you press play
        </div>
      </button>
      {cap}
    </div>
  );
}

// ── Expose ──────────────────────────────────────────────────────────────────
const MediaKit = { YouTubeCard };
window.MediaKit = MediaKit;
Object.assign(window, MediaKit);
