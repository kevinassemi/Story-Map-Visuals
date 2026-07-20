// Story-Map-Visuals build — turns a story (engine + story.jsx + assets + config)
// into self-contained HTML. Outputs both a fast multi-file site and a single file.
//
//   node build/build.mjs <story> [--single] [--multi]
//   (defaults to the "water-abundance" story and builds both)
//
// Script layers, in load order: React → d3 (config "d3": true only) →
// engine/animations.jsx → engine/story-kit.jsx (when present) →
// engine/edit-kit.jsx (when present) → engine/media-kit.jsx (when present) →
// engine/d3-charts.jsx (d3 stories only) → stories/<story>/story.jsx.
// assets/basemap.jpg is optional (synthetic-backdrop stories build without it).
//
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const babel = require('@babel/core');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = path.join(ROOT, 'node_modules');
const args = process.argv.slice(2);
const STORY = args.find((a) => !a.startsWith('-')) || 'water-abundance';
const wantSingle = args.includes('--single') || !args.includes('--multi');
const wantMulti = args.includes('--multi') || !args.includes('--single');
const SDIR = path.join(ROOT, 'stories', STORY);
if (!fs.existsSync(SDIR)) { console.error(`No story at stories/${STORY}`); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(path.join(SDIR, 'config.json'), 'utf8'));
const BG = cfg.background || '#050d16';
const DIST = path.join(ROOT, 'dist');
fs.mkdirSync(DIST, { recursive: true });

// ---------- fonts (inlined for correct first paint) ----------
const FF = path.join(NM, '@fontsource');
const face = (fam, dir, file, wt) => {
  const b64 = fs.readFileSync(path.join(FF, dir, 'files', file)).toString('base64');
  return `@font-face{font-family:'${fam}';font-style:normal;font-weight:${wt};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
};
const fonts = [
  ...[400, 500, 600, 700, 800, 900].map((w) => face('Archivo', 'archivo', `archivo-latin-${w}-normal.woff2`, w)),
  ...[400, 600, 700].map((w) => face('JetBrains Mono', 'jetbrains-mono', `jetbrains-mono-latin-${w}-normal.woff2`, w)),
].join('\n');

// ---------- React UMD ----------
const react = fs.readFileSync(path.join(NM, 'react/umd/react.production.min.js'), 'utf8');
const reactDom = fs.readFileSync(path.join(NM, 'react-dom/umd/react-dom.production.min.js'), 'utf8');

// ---------- transpile JSX (classic runtime) ----------
const trans = (p) => babel.transformSync(fs.readFileSync(p, 'utf8'), {
  presets: [['@babel/preset-react', { runtime: 'classic', pragma: 'React.createElement', pragmaFrag: 'React.Fragment' }]],
  compact: false, comments: false, filename: p,
}).code;
const engine = trans(path.join(ROOT, 'engine', 'animations.jsx'));
// Optional engine layers: the story kit (shared chrome/Director machinery) is
// bundled whenever it exists; d3 + the chart adapter only when the story's
// config.json opts in with "d3": true (keeps non-chart stories lean).
const kitPath = path.join(ROOT, 'engine', 'story-kit.jsx');
const kit = fs.existsSync(kitPath) ? trans(kitPath) : '';
// edit-kit (owner content editing + JSON export) and media-kit (click-to-load
// exhibits) bundle whenever they exist, same rule as the story kit.
const editKitPath = path.join(ROOT, 'engine', 'edit-kit.jsx');
const editKit = fs.existsSync(editKitPath) ? trans(editKitPath) : '';
const mediaKitPath = path.join(ROOT, 'engine', 'media-kit.jsx');
const mediaKit = fs.existsSync(mediaKitPath) ? trans(mediaKitPath) : '';
const wantD3 = !!cfg.d3;
const d3lib = wantD3 ? fs.readFileSync(path.join(NM, 'd3/dist/d3.min.js'), 'utf8') : '';
const d3ChartsPath = path.join(ROOT, 'engine', 'd3-charts.jsx');
const d3Charts = wantD3 && fs.existsSync(d3ChartsPath) ? trans(d3ChartsPath) : '';
const storySrc = trans(path.join(SDIR, 'story.jsx'));

// ---------- assets ----------
// basemap.jpg is optional — vector/synthetic-backdrop stories build without one.
const basemapPath = path.join(SDIR, 'assets', 'basemap.jpg');
const basemap = fs.existsSync(basemapPath) ? fs.readFileSync(basemapPath) : null;
const audioDir = path.join(SDIR, 'assets', 'audio');
const audioIds = fs.existsSync(audioDir)
  ? fs.readdirSync(audioDir).filter((f) => /^narration-.*\.mp3$/.test(f)).map((f) => f.replace(/^narration-|\.mp3$/g, ''))
  : [];

// ---------- golden "support" ticket (optional, from config) ----------
const TK = { W: 200, H: 104, rc: 9, nr: 6.5, cys: [26, 45, 64, 83] };
function ticketPath({ W, H, rc, nr, cys }) {
  const p = [`M ${rc} 0`, `L ${W - rc} 0`, `A ${rc} ${rc} 0 0 1 ${W} ${rc}`];
  for (const cy of cys) p.push(`L ${W} ${(cy - nr).toFixed(2)}`, `A ${nr} ${nr} 0 0 0 ${W} ${(cy + nr).toFixed(2)}`);
  p.push(`L ${W} ${H - rc}`, `A ${rc} ${rc} 0 0 1 ${W - rc} ${H}`, `L ${rc} ${H}`, `A ${rc} ${rc} 0 0 1 0 ${H - rc}`);
  for (const cy of [...cys].reverse()) p.push(`L 0 ${(cy + nr).toFixed(2)}`, `A ${nr} ${nr} 0 0 0 0 ${(cy - nr).toFixed(2)}`);
  p.push(`L 0 ${rc}`, `A ${rc} ${rc} 0 0 1 ${rc} 0`, 'Z');
  return p.join(' ');
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TICKET = cfg.ticket ? `<a class="support-ticket" href="${esc(cfg.ticket.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(cfg.ticket.label)}">
<svg viewBox="0 0 ${TK.W} ${TK.H}" width="178" height="${(178 * TK.H / TK.W).toFixed(1)}" role="img" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="stg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cf9526"/><stop offset="0.28" stop-color="#e8bd4b"/><stop offset="0.5" stop-color="#fbeaad"/><stop offset="0.63" stop-color="#eecb61"/><stop offset="1" stop-color="#c8901f"/></linearGradient></defs>
<path d="${ticketPath(TK)}" fill="url(#stg)"/>
<rect x="8" y="8" width="${TK.W - 16}" height="${TK.H - 16}" rx="5" fill="none" stroke="#6b4a12" stroke-width="1.4" opacity="0.72"/>
<text x="${TK.W / 2}" y="${(TK.H * 0.455).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="Archivo, sans-serif" font-weight="900" font-size="27" fill="#3f2c08">${esc(cfg.ticket.label)}</text>
${cfg.ticket.sublabel ? `<text x="${TK.W / 2}" y="${(TK.H * 0.72).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="Archivo, sans-serif" font-weight="700" font-size="8.5" letter-spacing="1.7" fill="#6b4a12">${esc(cfg.ticket.sublabel)}</text>` : ''}
</svg></a>` : '';

// ---------- start gate (from config) ----------
const g = cfg.gate || {};
const GATE = `<div id="start-gate"><div class="sg-card"><div class="sg-kick">${esc(g.kicker)}</div><div class="sg-title">${esc(g.title || cfg.title)}</div><div class="sg-sub">${esc(g.sub)}</div><button id="sg-btn">▶&nbsp;&nbsp;${esc(g.button || 'Begin with sound')}</button><div class="sg-note">${esc(g.rotateNote || '↺ On a phone, turn it sideways for the full view')}</div></div></div>`;

// ---------- CSS (chrome, ticket, gate, mobile controls) ----------
const CSS = `${fonts}
html,body{margin:0;padding:0;height:100%;background:${BG};overflow:hidden;-webkit-text-size-adjust:100%}
#root{position:fixed;inset:0;background:${BG}}
a{color:#4fd8ff}a:hover{color:#9be9ff}
.support-ticket{position:fixed;right:22px;bottom:22px;z-index:9000;display:block;line-height:0;transform:rotate(-4deg);transition:transform .28s cubic-bezier(.2,.7,.3,1),filter .28s ease;filter:drop-shadow(0 10px 20px rgba(0,0,0,.5));-webkit-tap-highlight-color:transparent}
.support-ticket:hover{transform:rotate(0deg) translateY(-4px) scale(1.05);filter:drop-shadow(0 16px 30px rgba(212,160,40,.6))}
.support-ticket:focus-visible{outline:3px solid #ffe9a0;outline-offset:4px;border-radius:6px}
.support-ticket svg{display:block}
@media (prefers-reduced-motion:reduce){.support-ticket{transition:none}.support-ticket:hover{transform:rotate(-4deg)}}
@media (max-width:760px){.support-ticket{right:12px;bottom:92px}.support-ticket svg{width:120px;height:auto}}
#rotate-hint{display:none}
@media (hover:none) and (pointer:coarse) and (orientation:portrait){#rotate-hint{display:flex;align-items:center;gap:8px;position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9500;font-family:'Archivo',sans-serif;font-weight:700;font-size:13px;color:#05131f;background:#4fd8ff;border-radius:20px;padding:8px 15px;box-shadow:0 6px 20px rgba(0,0,0,.4);white-space:nowrap;animation:rh 2.4s ease-in-out infinite}}
@keyframes rh{0%,100%{opacity:.92}50%{opacity:.62}}
@media (prefers-reduced-motion:reduce){#rotate-hint{animation:none}}
#start-gate{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:26px;box-sizing:border-box;background:radial-gradient(130% 120% at 50% 28%,#0b2536 0%,${BG} 68%);transition:opacity .45s ease}
#start-gate .sg-card{max-width:560px;text-align:center;font-family:'Archivo',system-ui,sans-serif}
#start-gate .sg-kick{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:13px;letter-spacing:.2em;color:#4fd8ff;margin-bottom:18px}
#start-gate .sg-title{font-weight:900;font-size:clamp(30px,7vw,58px);line-height:1.02;color:#eaf3fb;letter-spacing:-.02em;text-transform:uppercase}
#start-gate .sg-sub{font-size:clamp(15px,3.4vw,20px);line-height:1.4;color:rgba(232,241,248,.72);margin:18px auto 0;max-width:34em}
#start-gate #sg-btn{margin-top:30px;font-family:'Archivo',system-ui,sans-serif;font-weight:800;font-size:clamp(17px,4.4vw,21px);color:#05131f;background:#4fd8ff;border:none;border-radius:15px;padding:18px 32px;cursor:pointer;box-shadow:0 12px 34px rgba(79,216,255,.35);-webkit-tap-highlight-color:transparent}
#start-gate #sg-btn:active{transform:scale(.98)}
#start-gate .sg-note{display:none;margin-top:24px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;letter-spacing:.05em;color:rgba(232,241,248,.45)}
@media (hover:none) and (pointer:coarse){#start-gate .sg-note{display:block}}
.ws-fixed-audio{display:none}
@media (max-width:820px){
[data-omelette-chrome]{padding:11px 14px !important;gap:12px !important;max-width:95vw !important;border-radius:16px !important}
[data-omelette-chrome] .om-btn{width:52px !important;height:52px !important;border-radius:13px !important}
[data-omelette-chrome] .om-btn svg{width:24px !important;height:24px !important}
[data-omelette-chrome] .om-time{font-size:16px !important;width:74px !important}
[data-omelette-chrome] .om-track{height:44px !important}
[data-omelette-chrome] .om-thumb{width:22px !important;height:22px !important;margin-left:-11px !important;margin-top:-11px !important}
.ws-incanvas-audio{display:none !important}
.ws-fixed-audio{display:flex;align-items:center;gap:10px;position:fixed;left:14px;top:calc(12px + env(safe-area-inset-top));z-index:9600;font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:700;font-size:15px;letter-spacing:.06em;color:rgba(232,241,248,.82);background:rgba(5,13,23,.9);border:1.5px solid rgba(120,200,255,.35);border-radius:12px;padding:12px 17px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ws-fixed-audio.on{color:#05131f;background:#4fd8ff;border-color:#4fd8ff}
.ws-fixed-audio:active{transform:scale(.97)}
}`;

const MOUNT = `(function(){
  try{localStorage.removeItem('${cfg.persistKey || 'animstage'}:t');}catch(e){}
  function mount(){var el=document.getElementById('root');if(!window.${cfg.appGlobal}||!window.ReactDOM||!window.React){return setTimeout(mount,30);}ReactDOM.createRoot(el).render(React.createElement(window.${cfg.appGlobal},{autoplay:true,showRail:true}));}
  mount();
})();`;
const GATEJS = `(function(){var g=document.getElementById('start-gate'),b=document.getElementById('sg-btn'),gone=false;if(!g)return;function fs(){var el=document.documentElement,r=el.requestFullscreen||el.webkitRequestFullscreen||el.webkitRequestFullScreen||el.msRequestFullscreen;if(r){try{var p=r.call(el);if(p&&p.catch)p.catch(function(){});}catch(_){}}}function begin(e){if(gone)return;gone=true;if(e){e.preventDefault();}try{if(window.__wsUnlock)window.__wsUnlock();}catch(_){}fs();var n=0;(function go(){try{if(window.__wsRestart){window.__wsRestart();return;}}catch(_){}if(n++<60)setTimeout(go,33);})();g.style.opacity='0';g.style.pointerEvents='none';setTimeout(function(){if(g&&g.parentNode)g.parentNode.removeChild(g);},480);}if(b)b.addEventListener('click',begin);g.addEventListener('click',begin);})();`;

function page(storyCode, basemapRef, extraGlobals) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(cfg.title)}</title>
${basemapRef.preload}
<style>${CSS}</style>
</head>
<body>
<div id="root"></div>
${GATE}
<div id="rotate-hint">${esc(g.rotateNote || 'Rotate your phone for the full view')}</div>
${TICKET}
<script>${react}</script>
<script>${reactDom}</script>
${extraGlobals}
${wantD3 ? `<script>${d3lib}</script>` : ''}
<script>;(function(){\n${engine}\n})();</script>
${kit ? `<script>;(function(){\n${kit}\n})();</script>` : ''}
${editKit ? `<script>;(function(){\n${editKit}\n})();</script>` : ''}
${mediaKit ? `<script>;(function(){\n${mediaKit}\n})();</script>` : ''}
${d3Charts ? `<script>;(function(){\n${d3Charts}\n})();</script>` : ''}
<script>;(function(){\n${storyCode}\n})();</script>
<script>${MOUNT}</script>
<script>${GATEJS}</script>
</body>
</html>`;
}

// ---------- SINGLE-FILE (everything inlined) ----------
if (wantSingle) {
  let s = storySrc
    .replace(/(["'])ca-basemap\.jpg\1/g, 'window.__BASEMAP')
    .replace(/(["'])audio\/narration-(\w+)\.wav\1/g, 'window.__AUDIO["$2"]');
  const BASEMAP = basemap ? 'data:image/jpeg;base64,' + basemap.toString('base64') : null;
  const AUDIO = {};
  for (const id of audioIds) AUDIO[id] = 'data:audio/mpeg;base64,' + fs.readFileSync(path.join(audioDir, `narration-${id}.mp3`)).toString('base64');
  const globals = `<script>${BASEMAP ? `window.__BASEMAP=${JSON.stringify(BASEMAP)};` : ''}window.__AUDIO=${JSON.stringify(AUDIO)};</script>`;
  const html = page(s, { preload: '' }, globals);
  fs.writeFileSync(path.join(DIST, `${STORY}.html`), html);
  console.log(`dist/${STORY}.html  (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB, single self-contained file)`);
}

// ---------- MULTI-FILE (assets as separate files — fast first load) ----------
if (wantMulti) {
  const out = path.join(DIST, STORY);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'audio'), { recursive: true });
  if (basemap) fs.writeFileSync(path.join(out, 'basemap.jpg'), basemap);
  for (const id of audioIds) fs.copyFileSync(path.join(audioDir, `narration-${id}.mp3`), path.join(out, 'audio', `narration-${id}.mp3`));
  let s = storySrc
    .replace(/(["'])ca-basemap\.jpg\1/g, '"basemap.jpg"')
    .replace(/(["'])audio\/narration-(\w+)\.wav\1/g, '"audio/narration-$2.mp3"');
  const html = page(s, { preload: basemap ? '<link rel="preload" as="image" href="basemap.jpg">' : '' }, '');
  fs.writeFileSync(path.join(out, 'index.html'), html);
  console.log(`dist/${STORY}/  (index.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB${basemap ? ' + basemap' : ''} + ${audioIds.length} audio files — upload this folder to any static host)`);
}
