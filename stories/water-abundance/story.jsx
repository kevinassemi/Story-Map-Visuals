// water-story.jsx — "Water Abundance in Our Time" cinematic story map.
// Reads the timeline engine (Stage, Sprite, Easing, …) from window; load
// animations.jsx first via <x-import from="./animations.jsx ./water-story.jsx">.

const { Stage, Sprite, useSprite, useTime, useTimeline, Easing, interpolate, animate, clamp } = window;

// ── World geometry ──────────────────────────────────────────────────────────
// Projection: x = (lon + 125) * 180, y = (42.2 - lat) * 220
const W = 2070, H = 2200;

const F  = 'Archivo, system-ui, sans-serif';
const MO = '"JetBrains Mono", ui-monospace, monospace';
const INK = '#e8f1f8', CY = '#4fd8ff', CY2 = '#9be9ff', GRN = '#5ce0a4',
      AMB = '#f2b04a', RED = '#ef6e5a',
      CARD = 'rgba(6,15,26,0.88)', BRD = 'rgba(110,200,255,0.28)';

// Sites (world coords)
const SITE = {
  yuba:    { x: 695,  y: 618,  name: 'New Bullards Bar' },
  fsc:     { x: 691,  y: 770,  name: 'Folsom / FSC' },
  delta:   { x: 603,  y: 911,  name: 'The Delta' },
  nm:      { x: 805,  y: 935,  name: 'New Melones' },
  dp:      { x: 824,  y: 990,  name: 'Don Pedro' },
  gw:      { x: 815,  y: 1190, name: 'Recharge Ponds' },
  fkc:     { x: 952,  y: 1144, name: 'Friant Dam' },
  dac:     { x: 1017, y: 1320, name: 'Tulare Basin' },
  mwd:     { x: 1240, y: 1800, name: 'MWD / So-Cal' },
  havasu:  { x: 1951, y: 1738, name: 'Lake Havasu' },
};

// Journey route (polyline through the infrastructure network)
const ROUTE = [
  [695,618],[612,673],[612,752],[632,796],[691,770],       // Yuba→Feather→Sac→American→Folsom (idx 4)
  [676,800],[672,860],[655,900],[603,911],                 // FSC south → Delta (idx 8)
  [700,930],[805,935],[824,990],                           // east to New Melones (10), Don Pedro (11)
  [812,1090],[815,1190],                                   // west valley → recharge ponds (idx 13)
  [884,1178],[952,1144],                                   // back east to Friant (idx 15)
  [990,1230],[1017,1320],                                  // FKC → Tulare (idx 17)
  [1076,1503],[1160,1640],[1217,1793],                     // Bakersfield (18), Tehachapi (19), LA (20)
  [1359,1837],[1560,1800],[1750,1760],[1951,1738],         // CRA → Lake Havasu (24)
];
const RL = (() => { const d=[0]; for (let i=1;i<ROUTE.length;i++) d.push(d[i-1]+Math.hypot(ROUTE[i][0]-ROUTE[i-1][0],ROUTE[i][1]-ROUTE[i-1][1])); return d; })();
const RTOT = RL[RL.length-1];
const nf = (i) => RL[i] / RTOT;
function pointAt(f) {
  const target = clamp(f,0,1) * RTOT;
  let i = 1; while (i < RL.length-1 && RL[i] < target) i++;
  const seg = (target - RL[i-1]) / ((RL[i]-RL[i-1]) || 1);
  return [ROUTE[i-1][0]+(ROUTE[i][0]-ROUTE[i-1][0])*seg, ROUTE[i-1][1]+(ROUTE[i][1]-ROUTE[i-1][1])*seg];
}
const ROUTE_D = 'M ' + ROUTE.map(p => p.join(' ')).join(' L ');

// ── Timing ──────────────────────────────────────────────────────────────────
const DUR = 171;
const CH = [
  { key:'yuba',    n:'01', short:'Yuba Exchange',   arrive:14.5, leave:27.5 },
  { key:'fsc',     n:'02', short:'Folsom South',    arrive:31.5, leave:44.5 },
  { key:'delta',   n:'03', short:'Delta',           arrive:48.5, leave:61.5 },
  { key:'storage', n:'04', short:'Storage',         arrive:65.5, leave:78.5 },
  { key:'gw',      n:'05', short:'Groundwater',     arrive:82.5, leave:95.5 },
  { key:'fkc',     n:'06', short:'Friant-Kern',     arrive:99.5, leave:112.5 },
  { key:'dac',     n:'07', short:'Communities',     arrive:115.5,leave:128.5 },
  { key:'colorado',n:'08', short:'Colorado',        arrive:134,  leave:150 },
  { key:'compact', n:'09', short:'The Compact',     arrive:154,  leave:171 },
];
const chapterAt = (t) => {
  for (let i = CH.length-1; i >= 0; i--) if (t >= CH[i].arrive - 2) return CH[i];
  return null;
};

// ── Camera ──────────────────────────────────────────────────────────────────
const eio = Easing.easeInOutSine, ei = Easing.easeInQuad, eo = Easing.easeOutCubic, lin = Easing.linear;
const CAM_T = [0,   9,    11.5, 13.2, 14.5, 27.5, 29,  30.3, 31.5, 44.5, 46.5, 48.5, 61.5, 63.5, 65.5, 78.5, 80.5, 82.5, 95.5, 97.5, 99.5, 112.5,114,  115.5,128.5,130,  131.8,133,  134,  140.5,143,  145,  150,  153.5,171];
const CAM_X = [1035,980,  820,  745,  865,  845,  612, 645,  870,  860,  800,  773,  758,  860,  985,  975,  900,  985,  975,  1050, 1122, 1112, 1145, 1187, 1180, 1076, 1160, 1205, 1460, 1470, 1600, 1585, 1600, 1035, 1010];
const CAM_Y = [1150,980,  830,  680,  618,  605,  700, 790,  800,  818,  880,  911,  903,  928,  962,  955,  1090, 1195, 1200, 1175, 1150, 1162, 1240, 1320, 1330, 1503, 1645, 1760, 1815, 1822, 1790, 1745, 1748, 1130, 1105];
const CAM_S = [0.44,0.54, 1.05, 1.6,  2.45, 2.7,  1.4, 1.5,  2.3,  2.55, 2.05, 2.4,  2.65, 2.0,  2.05, 2.25, 2.0,  2.3,  2.5,  2.05, 2.3,  2.5,  2.1,  2.4,  2.6,  1.4,  1.05, 1.4,  1.9,  2.0,  1.35, 2.0,  2.15, 0.46, 0.52];
const CAM_E = [eio, ei,   lin,  eo,   eio,  ei,   lin, eo,   eio,  ei,   eo,   eio,  ei,   eo,   eio,  ei,   eo,   eio,  ei,   eo,   eio,  ei,   eo,   eio,  ei,   lin,  lin,  eo,   eio,  ei,   eo,   eio,  Easing.easeInOutCubic, eio];
const camX = interpolate(CAM_T, CAM_X, CAM_E);
const camY = interpolate(CAM_T, CAM_Y, CAM_E);
const camS = interpolate(CAM_T, CAM_S, CAM_E);

// Route draw progress (grows along transits)
const drawnAt = interpolate(
  [0, 14.5, 27.5, 31.5, 44.5, 48.5, 61.5, 65.5, 70,     78.5,   82.5,   95.5,   99.5,   112.5,  115.5,  128.5,  133,    140.5,  145, DUR],
  [0, 0,    0,    nf(4), nf(4), nf(8), nf(8), nf(10), nf(11), nf(11), nf(13), nf(13), nf(15), nf(15), nf(17), nf(17), nf(20), nf(20), 1,  1]
);

// ── Map base (static, memoized) ─────────────────────────────────────────────
// Coastline + borders traced from real geography via the projection
// x = (lon + 125) * 180, y = (42.2 - lat) * 220
const CA_OUTLINE = `M 142,44 L 900,44 L 900,704 L 1867,1584 L 1868,1619
Q 1912,1662 1938,1706 Q 1958,1740 1948,1776 Q 1934,1818 1902,1856
Q 1886,1874 1885,1896 Q 1882,1940 1890,1980 Q 1894,2014 1878,2044
Q 1864,2070 1850,2086 L 1602,2108 L 1418,2127 L 1397,2097
Q 1388,2076 1391,2057 L 1368,1980 Q 1342,1950 1314,1923 L 1283,1894
Q 1260,1868 1242,1855 L 1196,1868 Q 1176,1846 1170,1810 Q 1144,1799 1116,1804
Q 1072,1768 1031,1745 Q 994,1720 954,1714 L 819,1705 Q 798,1692 783,1676
Q 772,1610 758,1560 Q 754,1528 747,1503 Q 706,1472 666,1439 Q 637,1403 612,1364
Q 580,1300 558,1232 Q 570,1208 578,1188 Q 558,1172 536,1155 Q 496,1099 459,1045
Q 454,1006 454,966 Q 438,955 425,946 L 356,924 Q 352,890 349,858 Q 290,787 234,715
Q 224,660 216,607 Q 190,542 166,479 Q 134,432 106,387 Q 128,348 151,308
Q 153,280 153,253 L 144,99 Z`;

// Everything east / south of the state line (Nevada, Arizona, Baja)
const NEIGHBOR = `M 900,44 L 2070,44 L 2070,2200 L 1440,2200 L 1418,2127 L 1602,2108 L 1850,2086
Q 1864,2070 1878,2044 Q 1894,2014 1890,1980 Q 1882,1940 1885,1896 Q 1886,1874 1902,1856
Q 1934,1818 1948,1776 Q 1958,1740 1938,1706 Q 1912,1662 1868,1619 L 1867,1584 L 900,704 Z`;

const MapBase = React.memo(function MapBase() {
  const city = (x, y, name, s=1, anchor='start', dx=10) => (
    <g key={name}>
      <circle cx={x} cy={y} r={4.5*s} fill="#fff" opacity="0.95"/>
      <circle cx={x} cy={y} r={4.5*s} fill="none" stroke="rgba(10,22,32,0.65)" strokeWidth={1.2}/>
      <text x={x+dx*s} y={y+5*s} textAnchor={anchor} fontFamily={F} fontWeight="600" fontSize={17*s}
        fill="#ffffff" stroke="rgba(5,12,20,0.8)" strokeWidth={3.2} paintOrder="stroke" opacity="0.92">{name}</text>
    </g>
  );
  const region = (x, y, label, size=46, rot=0, op=0.3, color='#ffffff') => (
    <text key={label} x={x} y={y} transform={`rotate(${rot} ${x} ${y})`} textAnchor="middle" fontFamily={F}
      fontWeight="700" fontSize={size} letterSpacing="0.42em" fill={color} opacity={op}>{label}</text>
  );
  const river = (d, w=5, op=0.9) => <path d={d} fill="none" stroke="url(#rivergrad)" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op}/>;
  const road = (d, major) => <path d={d} fill="none" stroke={major ? 'rgba(233,219,164,0.62)' : 'rgba(255,255,255,0.36)'} strokeWidth={major ? 4 : 2.4} strokeLinecap="round"/>;
  const roadLbl = (x, y, txt) => (
    <g key={txt+x}>
      <rect x={x-23} y={y-14} width={46} height={27} rx={6} fill="#31502f" stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" opacity="0.92"/>
      <text x={x} y={y+5.5} textAnchor="middle" fontFamily={F} fontWeight="700" fontSize={16} fill="#fff">{txt}</text>
    </g>
  );
  const island = (cx, cy, rx, ry, rot, name) => (
    <ellipse key={name} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`}
      fill="#6d7450" stroke="rgba(215,238,252,0.4)" strokeWidth="1.2"/>
  );

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position:'absolute', left:0, top:0, display:'block' }}>
      <defs>
        <clipPath id="ca"><path d={CA_OUTLINE}/></clipPath>
        <linearGradient id="ocean" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b2a44"/><stop offset="0.55" stopColor="#092236"/><stop offset="1" stopColor="#071b2c"/>
        </linearGradient>
        <linearGradient id="rivergrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#63b9e2"/><stop offset="1" stopColor="#3f9fd0"/>
        </linearGradient>
        <linearGradient id="landgrad" x1="0.1" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor="#5d6b47"/><stop offset="0.48" stopColor="#79814f"/><stop offset="1" stopColor="#99916a"/>
        </linearGradient>
        <radialGradient id="vign" cx="0.5" cy="0.48" r="0.75">
          <stop offset="0.62" stopColor="rgba(0,0,0,0)"/><stop offset="1" stopColor="rgba(2,8,14,0.55)"/>
        </radialGradient>
        <pattern id="fields" width="42" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
          <rect width="42" height="30" fill="#87905a"/>
          <rect x="0" y="0" width="20" height="14" fill="#8f9860"/>
          <rect x="22" y="16" width="20" height="14" fill="#7e8853"/>
          <rect x="22" y="0" width="20" height="14" fill="#929a63"/>
          <rect x="0" y="16" width="20" height="14" fill="#838c57"/>
        </pattern>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0.6 0"/>
          <feComposite operator="in" in2="SourceGraphic"/></filter>
        <filter id="softblur"><feGaussianBlur stdDeviation="9"/></filter>
        <filter id="soft2"><feGaussianBlur stdDeviation="4"/></filter>
      </defs>

      {/* Satellite basemap (ESRI World Imagery, reprojected to plate carrée) */}
      <image href="ca-basemap.jpg" x="0" y="0" width={W} height={H} preserveAspectRatio="none"/>
      <rect width={W} height={H} fill="rgba(7,15,26,0.34)"/>
      <path d={CA_OUTLINE} fill="none" stroke="rgba(130,200,235,0.35)" strokeWidth="10" opacity="0.5" filter="url(#soft2)"/>

      {/* Neighboring land — Nevada / Arizona / Baja */}
      <path d={NEIGHBOR} fill="rgba(4,10,18,0.5)"/>
      {region(1445, 1092, 'NEVADA', 30, 42.3, 0.2, '#a8bdcc')}
      {region(1998, 1830, 'ARIZONA', 26, 90, 0.18, '#a8bdcc')}
      {region(1640, 2172, 'MEXICO', 24, 0, 0.18, '#a8bdcc')}

      {/* Hydrology + route context over imagery */}
      <g clipPath="url(#ca)">
        {/* Rivers */}
        {river('M 470,354 C 495,470 530,560 560,640 C 590,710 605,735 612,752 C 622,780 632,796 632,796 C 620,850 608,885 603,911')}
        {river('M 621,592 C 618,630 613,655 612,673 C 612,700 612,730 612,752', 4)}
        {river('M 695,618 C 668,640 635,660 614,672', 4)}
        {river('M 691,770 C 672,782 650,790 632,796', 4)}
        {river('M 952,1144 C 905,1170 860,1185 830,1180 C 780,1160 745,1090 715,1010 C 690,950 640,925 610,913', 4)}
        {river('M 805,935 C 770,955 730,965 700,963', 3.5)}
        {river('M 824,990 C 785,1010 750,1020 725,1012', 3.5)}
        {river('M 1150,1420 C 1120,1460 1095,1485 1076,1503', 3.5)}
        {river('M 603,911 C 560,940 530,960 505,990', 5)}
        {/* Colorado River along the border */}
        {river('M 1867,1584 L 1868,1619 Q 1912,1662 1938,1706 Q 1958,1740 1948,1776 Q 1934,1818 1902,1856 Q 1886,1874 1885,1896 Q 1882,1940 1890,1980 Q 1894,2014 1878,2044 Q 1864,2070 1850,2086', 7, 0.95)}

        {/* California Aqueduct */}
        <path d="M 632,942 L 700,1090 L 760,1230 L 830,1360 L 950,1500 L 1060,1590 L 1160,1640" fill="none" stroke="rgba(12,30,42,0.55)" strokeWidth="5.5" strokeLinejoin="round"/>
        <path d="M 632,942 L 700,1090 L 760,1230 L 830,1360 L 950,1500 L 1060,1590 L 1160,1640" fill="none" stroke="#54b2dc" strokeWidth="3" strokeLinejoin="round"/>

        {/* Highways */}
        {road('M 470,354 C 520,520 570,650 610,800 C 640,900 660,1000 700,1100 C 760,1250 880,1420 1000,1560 C 1060,1620 1100,1650 1120,1660 C 1160,1710 1190,1750 1217,1793 C 1260,1860 1330,1990 1418,2127', true)}
        {road('M 632,796 C 650,860 668,933 668,933 C 690,970 720,1010 720,1010 C 800,1090 880,1150 941,1199 C 970,1240 1000,1290 1017,1320 C 1040,1390 1060,1450 1076,1503', true)}
        {road('M 454,979 C 510,920 570,860 632,796 C 700,770 800,720 880,700', false)}
        {road('M 454,979 C 490,1010 530,1050 560,1069 C 620,1150 680,1250 700,1300 C 740,1450 790,1600 815,1705 C 900,1740 1050,1770 1050,1770 C 1110,1780 1170,1790 1217,1793', false)}
        {road('M 1217,1793 C 1300,1810 1400,1820 1450,1820 C 1600,1850 1750,1870 1872,1892', false)}
        {road('M 1230,1780 C 1290,1710 1360,1650 1436,1606 C 1520,1560 1610,1500 1683,1452', false)}
        {road('M 1436,1606 C 1580,1610 1720,1615 1868,1619', false)}
      </g>

      {/* Graticule */}
      <g stroke="#d8ecfa" strokeWidth="1" opacity="0.05">
        {[180,360,540,720,900,1080,1260,1440,1620,1800,1980].map(gx => <line key={'gv'+gx} x1={gx} y1="0" x2={gx} y2={H}/>)}
        {[44,264,484,704,924,1144,1364,1584,1804,2024].map(gy => <line key={'gh'+gy} x1="0" y1={gy} x2={W} y2={gy}/>)}
      </g>

      {/* Grain + state border + vignette */}
      <path d={CA_OUTLINE} fill="none" stroke="rgba(226,242,255,0.7)" strokeWidth="2"/>
      <rect width={W} height={H} fill="url(#vign)"/>

      {/* Labels */}
      {region(330, 1560, 'PACIFIC  OCEAN', 50, -52, 0.32)}
      {region(768, 952, 'CENTRAL VALLEY', 32, 55, 0.3)}
      {region(1002, 972, 'SIERRA NEVADA', 32, 63, 0.34)}
      {region(1520, 1580, 'MOJAVE DESERT', 36, 9, 0.3)}
      {city(631, 796, 'Sacramento', 1, 'end', -12)}
      {city(454, 979, 'San Francisco', 1, 'end', -12)}
      {city(668, 933, 'Stockton', 0.8)}
      {city(941, 1199, 'Fresno', 1)}
      {city(1017, 1320, 'Visalia', 0.75)}
      {city(1076, 1503, 'Bakersfield', 0.9)}
      {city(1217, 1793, 'Los Angeles', 1.1)}
      {city(1418, 2127, 'San Diego', 1, 'end', -12)}
      {city(470, 354, 'Redding', 0.8)}
      {roadLbl(700, 1180, 'I-5')}
      {roadLbl(830, 1120, '99')}
      {roadLbl(1600, 1852, 'I-10')}
    </svg>
  );
});


// ── Pseudo-3D model kit ─────────────────────────────────────────────────────
const isoP = (u, v, z) => [(u - v) * 0.866, (u + v) * 0.5 - z];
function IsoBox({ x=0, y=0, a=20, b=20, h=16, c='#9fb2c4', top=null }) {
  const pts = (arr) => arr.map(p => isoP(...p).join(',')).join(' ');
  const Lf = pts([[0,b,h],[0,b,0],[a,b,0],[a,b,h]]);
  const Rf = pts([[a,0,h],[a,0,0],[a,b,0],[a,b,h]]);
  const Tf = pts([[0,0,h],[a,0,h],[a,b,h],[0,b,h]]);
  return (
    <g transform={`translate(${x},${y})`}>
      <polygon points={Lf} fill={c}/><polygon points={Lf} fill="rgba(8,16,26,0.34)"/>
      <polygon points={Rf} fill={c}/><polygon points={Rf} fill="rgba(8,16,26,0.14)"/>
      <polygon points={Tf} fill={top || c}/><polygon points={Tf} fill="rgba(255,255,255,0.16)"/>
      <polygon points={Lf} fill="none" stroke="rgba(10,20,30,0.3)" strokeWidth="0.7"/>
      <polygon points={Rf} fill="none" stroke="rgba(10,20,30,0.3)" strokeWidth="0.7"/>
      <polygon points={Tf} fill="none" stroke="rgba(10,20,30,0.3)" strokeWidth="0.7"/>
    </g>
  );
}
function Pop({ x, y, t, delay=0.15, children, shadow=90 }) {
  const p = Easing.easeOutBack(clamp((t - delay) / 0.85, 0, 1));
  const op = clamp((t - delay) / 0.3, 0, 1);
  if (op <= 0) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={op}>
      <ellipse cx="3" cy="12" rx={shadow * p} ry={shadow * 0.26 * p} fill="rgba(3,9,16,0.28)"/>
      <g transform={`scale(${0.65 + 0.35 * p}) translate(0, ${(1 - p) * 26})`}>{children}</g>
    </g>
  );
}
function Tag({ x=0, y=0, text, sub, accent=CY, dim=false }) {
  const w = Math.max(text.length, (sub||'').length) * 8.6 + 26;
  return (
    <g transform={`translate(${x},${y})`} opacity={dim ? 0.15 : 1}>
      <rect x={-w/2} y={-16} width={w} height={sub ? 44 : 30} rx="7" fill="rgba(5,13,23,0.9)" stroke={accent} strokeWidth="1.6"/>
      <text x="0" y="5" textAnchor="middle" fontFamily={MO} fontWeight="600" fontSize="14" fill={INK}>{text}</text>
      {sub && <text x="0" y="23" textAnchor="middle" fontFamily={MO} fontSize="12" fill={accent}>{sub}</text>}
    </g>
  );
}
function Lake({ d }) {
  return (
    <g>
      <path d={d} fill="url(#lakedeep)"/>
      <path d={d} fill="none" stroke="rgba(8,26,40,0.5)" strokeWidth="2.6"/>
      <path d={d} fill="none" stroke="rgba(214,240,252,0.5)" strokeWidth="1.1"/>
    </g>
  );
}
function Ripples({ cx=0, cy=0, r=30 }) {
  const t = useTime();
  return (
    <g>
      {[0,1,2].map(i => {
        const p = ((t * 0.3 + i * 0.33) % 1);
        return <ellipse key={i} cx={cx} cy={cy} rx={r*0.3 + r*p} ry={(r*0.3 + r*p)*0.45} fill="none" stroke="rgba(205,235,250,0.9)" strokeWidth="1" opacity={0.25*(1-p)}/>;
      })}
    </g>
  );
}
function DamWall({ w=92, curve=20, h=30, tint=null, raise=false }) {
  const t = useTime();
  const pulse = raise ? 0.5 + 0.4 * Math.sin(t * 2.4) : 0;
  const face = `M ${-w/2} 0 Q 0 ${-curve} ${w/2} 0 L ${w/2} ${h*0.35} Q 0 ${h} ${-w/2} ${h*0.35} Z`;
  return (
    <g>
      <path d={`M ${-w*0.17} ${h*0.58} L ${w*0.17} ${h*0.58} L ${w*0.12} ${h*0.96} L ${-w*0.12} ${h*0.96} Z`} fill="#a9b4bb" opacity="0.8"/>
      <path d={face} fill="url(#damface)"/>
      {tint && <path d={face} fill={tint} opacity="0.22"/>}
      {[-0.36,-0.18,0,0.18,0.36].map((f,i) => (
        <line key={i} x1={f*w} y1={-curve*(1-Math.abs(f*2)*0.45)+4} x2={f*w*0.9} y2={h*0.6*(1-Math.abs(f)*0.75)} stroke="rgba(28,42,52,0.22)" strokeWidth="1.1"/>
      ))}
      <path d={`M ${-w/2} 0 Q 0 ${-curve} ${w/2} 0 L ${w/2} 4.5 Q 0 ${-curve+5} ${-w/2} 4.5 Z`} fill="#e7ebed"/>
      <path d={`M ${-w/2} 2.2 Q 0 ${-curve+2.6} ${w/2} 2.2`} fill="none" stroke="rgba(72,88,98,0.5)" strokeWidth="0.7" strokeDasharray="4 4"/>
      <rect x={-5.5} y={-curve-7.5} width={11} height={8} rx={1.5} fill="#c3ccd2" stroke="rgba(28,42,52,0.4)" strokeWidth="0.8"/>
      {raise && (
        <path d={`M ${-w/2} -2.6 Q 0 ${-curve-3.6} ${w/2} -2.6 L ${w/2} 0 Q 0 ${-curve} ${-w/2} 0 Z`} fill={GRN} opacity={0.45 + 0.5*pulse}/>
      )}
    </g>
  );
}
function FlowPath({ d, w=7, color='#3fa9d6', bank='rgba(52,64,46,0.6)', speed=34, dash='9 13' }) {
  const t = useTime();
  return (
    <g>
      <path d={d} fill="none" stroke={bank} strokeWidth={w + 4} strokeLinecap="round"/>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round"/>
      <path d={d} fill="none" stroke="rgba(228,247,255,0.85)" strokeWidth={1.7} strokeDasharray={dash} strokeDashoffset={-t * speed}/>
    </g>
  );
}


// ── Site models ─────────────────────────────────────────────────────────────
function YubaModel({ t, dim }) {
  return (
    <Pop x={SITE.yuba.x} y={SITE.yuba.y} t={t}>
      <Lake d="M -18,-14 C -50,-40 -46,-84 -14,-96 C 14,-106 36,-84 30,-52 C 40,-36 26,-16 4,-10 C -6,-8 -12,-9 -18,-14 Z"/>
      <Ripples cx={-6} cy={-52} r={26}/>
      <g transform="translate(0,-2) rotate(12)"><DamWall w={64} curve={16} h={24} tint="#cdd7dd"/></g>
      <FlowPath d="M 2,16 C -20,34 -55,46 -83,55" w={6}/>
      <Tag dim={dim} y={-124} text="NEW BULLARDS BAR" sub="966,000 AF · pre-1914 rights"/>
    </Pop>
  );
}
function FolsomModel({ t, dim }) {
  return (
    <Pop x={SITE.fsc.x} y={SITE.fsc.y} t={t}>
      <Lake d="M -6,-16 C -34,-34 -40,-72 -10,-88 C 22,-102 52,-80 46,-46 C 42,-24 26,-12 8,-10 C 2,-10 -2,-12 -6,-16 Z"/>
      <Ripples cx={4} cy={-48} r={26}/>
      <DamWall w={78} curve={18} h={26}/>
      <FlowPath d="M -12,18 C -16,44 -18,78 -17,116 C -17,146 -22,170 -34,196" w={8} speed={44}/>
      <g transform="translate(28,52)"><IsoBox a={18} b={14} h={12} c="#a8bccb"/><IsoBox x={20} y={8} a={12} b={10} h={8} c="#8fa6b8"/>
        <circle cx="8" cy="-16" r="7" fill="none" stroke="#7fd4f2" strokeWidth="2.5"/></g>
      <Tag dim={dim} y={-112} text="FOLSOM SOUTH CANAL" sub="Sierra snowmelt · 30-80 mg/L TDS"/>
      <Tag dim={dim} x={-56} y={220} text="FSC EXTENSION →" accent={GRN}/>
    </Pop>
  );
}
function DeltaModel({ t, dim }) {
  const time = useTime();
  return (
    <Pop x={SITE.delta.x} y={SITE.delta.y} t={t} shadow={120}>
      <path d="M -90,-60 C -20,-80 60,-70 96,-30 C 120,0 110,50 70,70 C 20,92 -50,86 -88,50 C -116,20 -122,-30 -90,-60 Z" fill="#0f3a54" opacity="0.9"/>
      {[
        'M -80,-40 C -40,-46 10,-40 50,-20 C 74,-8 88,10 92,28',
        'M -86,-8 C -46,-4 -6,6 30,24 C 52,36 66,50 72,62',
        'M -68,-56 C -30,-60 20,-56 58,-44 C 82,-34 96,-20 100,-8',
        'M -90,24 C -56,30 -20,40 8,54 C 26,64 38,74 44,80',
      ].map((d,i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#3fa9d9" strokeWidth="7" strokeLinecap="round" opacity="0.95"/>
          <path d={d} fill="none" stroke="#c9eefb" strokeWidth="1.8" strokeDasharray="7 15" strokeDashoffset={-time*26} opacity="0.8"/>
        </g>
      ))}
      {[[-30,-28],[24,-4],[-42,16],[30,44],[-6,-52]].map((p,i) => (
        <ellipse key={i} cx={p[0]} cy={p[1]} rx={20} ry={11} fill="#667444" stroke="rgba(35,48,28,0.55)" strokeWidth="1.2"/>
      ))}
      <g transform="translate(66,74)"><IsoBox a={20} b={14} h={14} c="#a8bccb"/><IsoBox x={-6} y={12} a={10} b={8} h={20} c="#8fa6b8"/></g>
      <Tag dim={dim} y={-96} text="SACRAMENTO-SAN JOAQUIN DELTA" sub="dredge · outflow · estuary recovery"/>
    </Pop>
  );
}
function StorageModel({ t, dim }) {
  const time = useTime();
  return (
    <g>
      <Pop x={SITE.nm.x} y={SITE.nm.y} t={t}>
        <Lake d="M -10,-12 C -40,-26 -48,-62 -20,-78 C 8,-92 34,-74 30,-44 C 28,-24 16,-12 2,-9 C -3,-9 -6,-10 -10,-12 Z"/>
        <DamWall w={58} curve={14} h={22}/>
        <Tag dim={dim} x={-42} y={-118} text="NEW MELONES" sub="CVP interconnect"/>
      </Pop>
      <Pop x={SITE.dp.x} y={SITE.dp.y} t={t} delay={0.5}>
        <Lake d="M -8,-14 C -42,-30 -52,-68 -18,-84 C 16,-98 44,-76 38,-42 C 34,-22 20,-12 4,-10 C -1,-10 -4,-11 -8,-14 Z"/>
        <DamWall w={66} curve={16} h={24} raise/>
        <Tag dim={dim} y={-106} text="DON PEDRO" sub="spillway raise · new dry-year yield" accent={GRN}/>
      </Pop>
      {t > 1.2 && (
        <g opacity={clamp((t-1.2)/0.6,0,1)}>
          <path d="M 805,935 C 818,955 822,970 824,990" fill="none" stroke="#47c9ee" strokeWidth="6" strokeDasharray="8 10" strokeDashoffset={-time*30}/>
          <path d="M 805,935 C 818,955 822,970 824,990" fill="none" stroke="rgba(52,64,46,0.55)" strokeWidth="10" opacity="0.5"/>
        </g>
      )}
    </g>
  );
}
function GwModel({ t, dim }) {
  const time = useTime();
  return (
    <Pop x={SITE.gw.x} y={SITE.gw.y} t={t} shadow={120}>
      {/* pump plant on the Aqueduct + lift pipe */}
      <g transform="translate(-84,-30)"><IsoBox a={18} b={13} h={12} c="#a8bccb"/><IsoBox x={20} y={9} a={10} b={8} h={7} c="#8fa6b8"/></g>
      <FlowPath d="M -66,-18 C -48,-14 -32,-12 -18,-10" w={5} speed={46} dash="5 9"/>
      {/* recharge basins */}
      {[0,1,2].map((ci) => [0,1].map((ri) => {
        const on = clamp((t - 0.55 - (ci + ri) * 0.35) / 0.9, 0, 1);
        return (
          <g key={ci + '-' + ri} transform={`translate(${ci * 54 - 18}, ${ri * 42 - 22})`}>
            <path d="M 0,0 L 44,-8 L 52,22 L 8,30 Z" fill="#b5a67c" stroke="rgba(58,48,28,0.45)" strokeWidth="1.1"/>
            <path d="M 4,2.5 L 41,-4 L 48,19.5 L 11,25.5 Z" fill="url(#lakedeep)" opacity={on * 0.95}/>
          </g>
        );
      }))}
      {/* percolation into the aquifer */}
      <g opacity={clamp((t - 1.7) / 0.7, 0, 1)}>
        {[[0,62],[54,54],[108,46]].map((p, i) => (
          <g key={i} transform={`translate(${p[0]},${p[1]})`}>
            <line x1="0" y1="0" x2="0" y2="15" stroke={GRN} strokeWidth="2.4" strokeDasharray="3 4" strokeDashoffset={-time * 9}/>
            <path d="M -4,13 L 0,20 L 4,13" fill="none" stroke={GRN} strokeWidth="2.4"/>
          </g>
        ))}
        <path d="M -26,86 Q 58,100 132,82" fill="none" stroke={GRN} strokeWidth="2" strokeDasharray="9 7" opacity="0.55"/>
      </g>
      <Tag dim={dim} y={-116} text="CENTRAL VALLEY RECHARGE PONDS" sub="wet-year MAR · 30-day approvals · credits" accent={GRN}/>
      <Tag dim={dim} x={-90} y={170} text="CALIFORNIA AQUEDUCT" accent={CY}/>
    </Pop>
  );
}
function FriantModel({ t, dim }) {
  return (
    <Pop x={SITE.fkc.x} y={SITE.fkc.y} t={t}>
      <Lake d="M 2,-14 C -26,-30 -32,-64 -4,-80 C 26,-94 52,-72 46,-40 C 42,-22 28,-12 12,-10 C 8,-10 5,-12 2,-14 Z"/>
      <Ripples cx={8} cy={-44} r={22}/>
      <DamWall w={72} curve={16} h={24}/>
      <FlowPath d="M 8,18 C 22,52 34,92 38,140 C 42,172 50,196 62,220" w={8} speed={44}/>
      <g transform="translate(-58,60)">
        {[0,1,2,3].map(r => [0,1,2,3,4].map(c => (
          <circle key={r+'-'+c} cx={c*14 + (r%2)*7} cy={r*12} r="3.8" fill="#567c3b" stroke="rgba(40,60,25,0.5)" strokeWidth="0.8"/>
        )))}
      </g>
      <Tag dim={dim} y={-104} text="FRIANT DAM · FKC" sub="southern Sierra connection"/>
      <Tag dim={dim} x={80} y={244} text="FRIANT-KERN CANAL →" accent={GRN}/>
    </Pop>
  );
}
function DacModel({ t, dim }) {
  return (
    <Pop x={SITE.dac.x} y={SITE.dac.y} t={t}>
      <g transform="translate(-30,-16)">
        {[0,1,2].map(r => [0,1,2].map(c => (
          <IsoBox key={r+'-'+c} x={c*26 - r*8} y={r*18} a={12} b={10} h={9 + ((r+c)%3)*3} c={['#b8a98a','#a89a7d','#c2b394'][(r+c)%3]}/>
        )))}
      </g>
      <g transform="translate(52,-38)">
        <line x1="-8" y1="26" x2="-3" y2="0" stroke="#8fa6b8" strokeWidth="3"/>
        <line x1="8" y1="26" x2="3" y2="0" stroke="#8fa6b8" strokeWidth="3"/>
        <ellipse cx="0" cy="-8" rx="13" ry="10" fill="#9fc7db" stroke="#5e8296" strokeWidth="2"/>
        <text x="0" y="-4" textAnchor="middle" fontFamily={MO} fontSize="9" fontWeight="700" fill="#0d2233">H₂O</text>
      </g>
      <FlowPath d="M -60,-86 C -40,-60 -20,-40 -4,-24" w={5} speed={40} dash="6 10"/>
      <Tag dim={dim} y={-104} text="TULARE BASIN COMMUNITIES" sub="first 100 DAC connections" accent={GRN}/>
    </Pop>
  );
}
function MwdModel({ t, dim }) {
  return (
    <Pop x={SITE.mwd.x} y={SITE.mwd.y} t={t} shadow={110}>
      <g transform="translate(-56,-30)">
        {[0,1,2,3].map(r => [0,1,2,3,4].map(c => (
          ((r*5+c) % 4 !== 3) && <IsoBox key={r+'-'+c} x={c*22 - r*8} y={r*16} a={10} b={8} h={7 + ((r*3+c*2)%5)*4} c={['#9aa7b5','#8b98a8','#a8b4c2'][(r+c)%3]}/>
        )))}
      </g>
      <g transform="translate(66,10)">
        <IsoBox a={22} b={16} h={12} c="#a8bccb"/>
        <circle cx="30" cy="-4" r="9" fill="none" stroke="#7fd4f2" strokeWidth="3"/>
        <circle cx="30" cy="-4" r="4" fill="#7fd4f2"/>
      </g>
      <Tag dim={dim} y={-84} text="MWD SERVICE AREA" sub="19M ratepayers · CRA + SWP blend"/>
    </Pop>
  );
}
function HavasuModel({ t, dim }) {
  const time = useTime();
  return (
    <Pop x={SITE.havasu.x} y={SITE.havasu.y} t={t}>
      <Lake d="M -4,-16 C -28,-36 -30,-78 -2,-92 C 24,-104 44,-82 40,-48 C 38,-28 26,-14 10,-11 C 4,-10 0,-12 -4,-16 Z"/>
      <Ripples cx={4} cy={-50} r={24}/>
      <g transform="rotate(-8)"><DamWall w={54} curve={12} h={20} tint="#c2ad8a"/></g>
      <g transform="translate(-44,10)"><IsoBox a={16} b={12} h={11} c="#c2ad8a"/></g>
      <g opacity={clamp((t-1)/0.5,0,1)}>
        <path d="M 4,-100 C -2,-130 -12,-155 -26,-176" fill="none" stroke={GRN} strokeWidth="4" strokeDasharray="6 9" strokeDashoffset={-time*22}/>
        <Tag x={-64} y={-200} text="↑ ICS CREDITS TO LAKE MEAD" accent={GRN}/>
      </g>
      <Tag dim={dim} x={-120} y={44} text="PARKER DAM · LAKE HAVASU" sub="Colorado intake · 700-950 mg/L TDS" accent={AMB}/>
    </Pop>
  );
}

// ── Route + markers overlay (world space) ───────────────────────────────────
function RouteLayer({ t }) {
  const drawn = drawnAt(t);
  const comet = pointAt(drawn);
  const moving = drawnAt(t + 0.08) - drawnAt(t - 0.08) > 0.0004;
  const { setTime, setPlaying } = useTimeline();
  const jump = (key) => {
    const ch = CH.find(c => c.key === key || (key === 'nm' && c.key === 'storage') || (key === 'dp' && c.key === 'storage')
      || (key === 'mwd' && c.key === 'colorado') || (key === 'havasu' && c.key === 'colorado'));
    if (ch) { setTime(ch.arrive + 0.15); setPlaying(true); }
  };
  const markerKeys = ['yuba','fsc','delta','nm','dp','gw','fkc','dac','mwd','havasu'];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position:'absolute', left:0, top:0, display:'block', overflow:'visible' }}>
      <defs>
        <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
        <radialGradient id="lakedeep" cx="0.38" cy="0.32" r="0.9">
          <stop offset="0" stopColor="#3e8cb8"/><stop offset="0.5" stopColor="#1d618c"/><stop offset="1" stopColor="#0d3c5a"/>
        </radialGradient>
        <linearGradient id="damface" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4e9eb"/><stop offset="0.45" stopColor="#b9c3c9"/><stop offset="1" stopColor="#8c98a0"/>
        </linearGradient>
      </defs>
      {/* Full route ghost */}
      <path d={ROUTE_D} fill="none" stroke="rgba(160,225,255,0.16)" strokeWidth="4" strokeDasharray="3 12" strokeLinecap="round"/>
      {/* Drawn route */}
      <path d={ROUTE_D} fill="none" stroke={CY} strokeWidth="12" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - drawn} opacity="0.35" filter="url(#glow)"/>
      <path d={ROUTE_D} fill="none" stroke={CY2} strokeWidth="4.5" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - drawn} strokeLinecap="round"/>
      {moving && (
        <g transform={`translate(${comet[0]},${comet[1]})`}>
          <circle r="22" fill={CY} opacity="0.25" filter="url(#glow)"/>
          <circle r="9" fill="#eafaff"/>
          <circle r="14" fill="none" stroke={CY2} strokeWidth="2" opacity="0.7"/>
        </g>
      )}
      {/* Site markers */}
      {markerKeys.map(k => {
        const s = SITE[k];
        const ch = CH.find(c => c.key === k || (['nm','dp'].includes(k) && c.key === 'storage') || (['mwd','havasu'].includes(k) && c.key === 'colorado'));
        const active = ch && t >= ch.arrive - 1 && t <= ch.leave + 1;
        const reached = ch && t >= ch.arrive - 1;
        const pulse = 0.5 + 0.5 * Math.sin(t * 3 + s.x);
        return (
          <g key={k} transform={`translate(${s.x},${s.y})`} onClick={() => jump(k)} style={{ cursor:'pointer' }}>
            <circle r="26" fill="transparent"/>
            <circle r={active ? 13 : 9} fill="none" stroke={reached ? CY : 'rgba(200,235,255,0.55)'} strokeWidth="2.5" opacity={0.5 + 0.4*pulse}/>
            <circle r={active ? 6 : 4.5} fill={reached ? CY2 : 'rgba(200,235,255,0.8)'}/>
          </g>
        );
      })}
      {/* Models — persist once built */}
      {t >= CH[0].arrive - 0.1 && <YubaModel t={t - CH[0].arrive} dim={t > CH[0].leave + 1}/>}
      {t >= CH[1].arrive - 0.1 && <FolsomModel t={t - CH[1].arrive} dim={t > CH[1].leave + 1}/>}
      {t >= CH[2].arrive - 0.1 && <DeltaModel t={t - CH[2].arrive} dim={t > CH[2].leave + 1}/>}
      {t >= CH[3].arrive - 0.1 && <StorageModel t={t - CH[3].arrive} dim={t > CH[3].leave + 1}/>}
      {t >= CH[4].arrive - 0.1 && <GwModel t={t - CH[4].arrive} dim={t > CH[4].leave + 1}/>}
      {t >= CH[5].arrive - 0.1 && <FriantModel t={t - CH[5].arrive} dim={t > CH[5].leave + 1}/>}
      {t >= CH[6].arrive - 0.1 && <DacModel t={t - CH[6].arrive} dim={t > CH[6].leave + 1}/>}
      {t >= CH[7].arrive - 0.1 && <MwdModel t={t - CH[7].arrive} dim={t > CH[7].leave + 1}/>}
      {t >= CH[7].arrive + 10.5 && <HavasuModel t={t - CH[7].arrive - 10.5} dim={t > CH[7].leave + 1}/>}
    </svg>
  );
}

function WorldLayer() {
  const t = useTime();
  const x = camX(t), y = camY(t), s = camS(t);
  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', background:'#050d16' }}>
      <div style={{ position:'absolute', left:0, top:0, width:W, height:H, transformOrigin:'0 0',
        transform:`translate(${960 - x*s}px, ${540 - y*s}px) scale(${s})` }}>
        <MapBase/>
        <RouteLayer t={t}/>
      </div>
    </div>
  );
}

// ── Dashboard building blocks (screen space) ────────────────────────────────
function Count({ to, delay=0.5, dur=1.1, fmt }) {
  const { localTime } = useSprite();
  const p = Easing.easeOutExpo(clamp((localTime - delay) / dur, 0, 1));
  const v = to * p;
  return <span>{fmt ? fmt(v) : Math.round(v).toLocaleString()}</span>;
}
function Stat({ v, u, l, i=0, color=CY2, count }) {
  const { localTime } = useSprite();
  const p = Easing.easeOutCubic(clamp((localTime - 0.55 - i*0.18) / 0.6, 0, 1));
  const len = String(v).length + (u ? u.length * 0.6 : 0);
  const fs = len >= 10 ? 30 : len >= 8 ? 36 : 44;
  return (
    <div style={{ opacity:p, transform:`translateY(${(1-p)*14}px)`, minWidth:0 }}>
      <div style={{ fontFamily:F, fontWeight:800, fontSize:fs, lineHeight:1, color, letterSpacing:'-0.02em', whiteSpace:'nowrap' }}>
        {count ? <Count to={count.to} fmt={count.fmt} delay={0.6 + i*0.18}/> : v}
        {u && <span style={{ fontSize:19, fontWeight:600, color:'rgba(232,241,248,0.6)', marginLeft:5 }}>{u}</span>}
      </div>
      <div style={{ fontFamily:F, fontSize:17, color:'rgba(232,241,248,0.72)', marginTop:6, lineHeight:1.25 }}>{l}</div>
    </div>
  );
}
function chartP(localTime, delay=1.0) { return Easing.easeInOutCubic(clamp((localTime - delay) / 1.3, 0, 1)); }

function TdsBars() {
  const { localTime } = useSprite();
  const p = chartP(localTime);
  const rows = [
    ['Sierra via FSC / FKC', '30–80', 55, GRN],
    ['Abundance blend', '120–200', 160, CY],
    ['Delta pumping, dry year', '400–700+', 550, AMB],
    ['Colorado at Lake Havasu', '700–950', 825, RED],
  ];
  return (
    <div style={{ display:'grid', gap:10 }}>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em' }}>SOURCE WATER TDS · mg/L</div>
      {rows.map(([l, r, v, c], i) => (
        <div key={l} style={{ display:'grid', gridTemplateColumns:'210px 1fr 86px', gap:12, alignItems:'center' }}>
          <div style={{ fontFamily:F, fontSize:16.5, color:INK, textAlign:'right' }}>{l}</div>
          <div style={{ height:16, background:'rgba(255,255,255,0.08)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${(v/950)*100*p}%`, background:c, borderRadius:8 }}/>
          </div>
          <div style={{ fontFamily:MO, fontSize:15, color:c }}>{r}</div>
        </div>
      ))}
    </div>
  );
}
function StepsFlow() {
  const { localTime } = useSprite();
  const steps = ['YCWA releases from Bullards Bar', 'Credited to Delta outflow (D-1641)', 'Pumps freed — equal volume', 'Delivered south via FSC', 'YCWA paid per AF'];
  return (
    <div>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em', marginBottom:10 }}>SUBSTITUTE FLOW EXCHANGE · WATER CODE §1745</div>
      <div style={{ display:'flex', gap:8, alignItems:'stretch' }}>
        {steps.map((s, i) => {
          const on = Easing.easeOutCubic(clamp((localTime - 1.0 - i*0.5) / 0.5, 0, 1));
          return (
            <React.Fragment key={i}>
              <div style={{ flex:1, padding:'10px 10px', borderRadius:9, border:`1.5px solid ${on > 0.5 ? CY : 'rgba(255,255,255,0.16)'}`,
                background: on > 0.5 ? 'rgba(79,216,255,0.10)' : 'rgba(255,255,255,0.03)', opacity:0.35 + 0.65*on }}>
                <div style={{ fontFamily:MO, fontSize:13, color:CY, marginBottom:4 }}>{i+1}</div>
                <div style={{ fontFamily:F, fontSize:14.5, lineHeight:1.25, color:INK }}>{s}</div>
              </div>
              {i < 4 && <div style={{ alignSelf:'center', color:CY2, fontSize:18, opacity:0.3+0.7*on }}>→</div>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
function ParamDrops() {
  const { localTime } = useSprite();
  const ps = [['Salinity','↓'],['Bromide','↓'],['Turbidity','↓'],['DOC','↓'],['Pathogen risk','↓'],['Reverse-flow events','→ 0']];
  return (
    <div>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em', marginBottom:10 }}>PARAMETERS AT THE PUMPS · POST-RESTORATION</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:10 }}>
        {ps.map(([l, a], i) => {
          const on = Easing.easeOutBack(clamp((localTime - 1.0 - i*0.28) / 0.5, 0, 1));
          return (
            <div key={l} style={{ transform:`scale(${0.6+0.4*on})`, opacity:on, display:'flex', gap:8, alignItems:'center',
              padding:'9px 16px', borderRadius:24, border:`1.5px solid rgba(92,224,164,0.5)`, background:'rgba(92,224,164,0.10)' }}>
              <span style={{ fontFamily:F, fontSize:17, color:INK }}>{l}</span>
              <span style={{ fontFamily:MO, fontSize:17, fontWeight:700, color:GRN }}>{a}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function TierChart() {
  const { localTime } = useSprite();
  const p = chartP(localTime);
  const tiers = [
    ['WET', 100, 100], ['NORMAL', 100, 100], ['DRY', 25, 72], ['CRITICAL', 0, 50],
  ];
  return (
    <div>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em', marginBottom:10 }}>JUNIOR RIGHTS + CONTRACTOR DELIVERY · % OF ENTITLEMENT</div>
      <div style={{ display:'flex', gap:22, alignItems:'flex-end', height:130 }}>
        {tiers.map(([l, oldV, newV], i) => (
          <div key={l} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6 }}>
            <div style={{ display:'flex', gap:6, alignItems:'flex-end', height:96 }}>
              <div style={{ width:26, height:Math.max(3, oldV*0.96*p), background:'rgba(242,176,74,0.45)', borderRadius:'4px 4px 0 0' }}/>
              <div style={{ width:26, height:Math.max(3, newV*0.96*p), background:CY, borderRadius:'4px 4px 0 0',
                boxShadow: (i>1 && p>0.8) ? `0 0 14px rgba(79,216,255,0.55)` : 'none' }}/>
            </div>
            <div style={{ fontFamily:MO, fontSize:13, color:'rgba(232,241,248,0.7)' }}>{l}</div>
            {i > 1 && <div style={{ fontFamily:MO, fontSize:12, color:GRN, opacity:p }}>{i===2 ? '70–75% floor' : '50% floor'} · NEW</div>}
          </div>
        ))}
      </div>
      <div style={{ display:'flex', gap:18, marginTop:10, fontFamily:F, fontSize:14, color:'rgba(232,241,248,0.65)' }}>
        <span><span style={{ display:'inline-block', width:11, height:11, background:'rgba(242,176,74,0.45)', borderRadius:3, marginRight:6 }}/>Today (floor: none)</span>
        <span><span style={{ display:'inline-block', width:11, height:11, background:CY, borderRadius:3, marginRight:6 }}/>Abundance compact</span>
      </div>
    </div>
  );
}
function SalinityCurve() {
  const { localTime } = useSprite();
  const p = chartP(localTime);
  const w = 560, h = 130;
  const cur = [], ab = [];
  for (let i = 0; i <= 30; i++) {
    const x = (i/30) * w;
    cur.push(`${x},${h - 8 - Math.pow(i/30, 1.4) * (h-30)}`);
    ab.push(`${x},${h - 8 - (i/30) * 6}`);
  }
  const dashLen = 900;
  return (
    <div>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em', marginBottom:8 }}>SOIL SALINITY ACCUMULATION · 30-YEAR TRAJECTORY</div>
      <svg width={w} height={h+26} style={{ display:'block' }}>
        <line x1="0" y1={h-8} x2={w} y2={h-8} stroke="rgba(255,255,255,0.2)"/>
        <polyline points={cur.join(' ')} fill="none" stroke={RED} strokeWidth="3.5" strokeDasharray={dashLen} strokeDashoffset={dashLen*(1-p)}/>
        <polyline points={ab.join(' ')} fill="none" stroke={GRN} strokeWidth="3.5" strokeDasharray={dashLen} strokeDashoffset={dashLen*(1-p)}/>
        <text x={w-4} y={26} textAnchor="end" fontFamily={F} fontSize="15" fill={RED}>300–600 mg/L irrigation — yield loss, fallowing</text>
        <text x={w-4} y={h-16} textAnchor="end" fontFamily={F} fontSize="15" fill={GRN}>30–120 mg/L FKC supply — trajectory broken</text>
        <text x={0} y={h+18} fontFamily={MO} fontSize="12" fill="rgba(232,241,248,0.5)">YEAR 0</text>
        <text x={w} y={h+18} textAnchor="end" fontFamily={MO} fontSize="12" fill="rgba(232,241,248,0.5)">YEAR 30</text>
      </svg>
    </div>
  );
}
function PermitBars() {
  const { localTime } = useSprite();
  const p = chartP(localTime);
  return (
    <div style={{ display:'grid', gap:12 }}>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em' }}>SMALL SYSTEM CONNECTION PERMITTING</div>
      {[['Today', '3–7 years', 100, AMB], ['Dedicated small-system pathway', '12–18 months', 24, GRN]].map(([l, r, v, c]) => (
        <div key={l} style={{ display:'grid', gridTemplateColumns:'250px 1fr 130px', gap:12, alignItems:'center' }}>
          <div style={{ fontFamily:F, fontSize:16.5, color:INK, textAlign:'right' }}>{l}</div>
          <div style={{ height:16, background:'rgba(255,255,255,0.08)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${v*p}%`, background:c, borderRadius:8 }}/>
          </div>
          <div style={{ fontFamily:MO, fontSize:15, color:c }}>{r}</div>
        </div>
      ))}
      <div style={{ fontFamily:F, fontSize:15.5, color:'rgba(232,241,248,0.72)' }}>
        Ministerial approval on pre-certified connection designs · programmatic EIR
      </div>
    </div>
  );
}
function RevenueBars() {
  const { localTime } = useSprite();
  const p = chartP(localTime);
  const rows = [
    ['Federal system conservation', '$225–660M/yr', 440, GRN],
    ['Treatment cost savings', '$200–400M/yr', 300, CY],
    ['ICS credit monetization', '$200–500/AF', 260, CY2],
  ];
  return (
    <div style={{ display:'grid', gap:10 }}>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em' }}>SELF-FUNDING STREAMS · NORMAL / WET YEARS</div>
      {rows.map(([l, r, v, c]) => (
        <div key={l} style={{ display:'grid', gridTemplateColumns:'250px 1fr 140px', gap:12, alignItems:'center' }}>
          <div style={{ fontFamily:F, fontSize:16.5, color:INK, textAlign:'right' }}>{l}</div>
          <div style={{ height:16, background:'rgba(255,255,255,0.08)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${(v/660)*100*p}%`, background:c, borderRadius:8 }}/>
          </div>
          <div style={{ fontFamily:MO, fontSize:15, color:c }}>{r}</div>
        </div>
      ))}
      <div style={{ fontFamily:F, fontWeight:700, fontSize:19, color:GRN, opacity:p }}>
        → $500M–$1B/yr bondable revenue for FSC / FKC debt service
      </div>
    </div>
  );
}

function CreditFlow() {
  const { localTime } = useSprite();
  const steps = ['Wet-year flows lifted from the California Aqueduct', 'Spread across valley recharge ponds', 'Every AF registered as a water credit', 'Owned privately · traded freely', 'Redeemed in dry years'];
  return (
    <div>
      <div style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.55)', letterSpacing:'0.08em', marginBottom:10 }}>RECHARGE-TO-CREDIT PIPELINE · 30-DAY MINISTERIAL APPROVAL</div>
      <div style={{ display:'flex', gap:8, alignItems:'stretch' }}>
        {steps.map((s, i) => {
          const on = Easing.easeOutCubic(clamp((localTime - 1.0 - i*0.5) / 0.5, 0, 1));
          return (
            <React.Fragment key={i}>
              <div style={{ flex:1, padding:'10px 10px', borderRadius:9, border:`1.5px solid ${on > 0.5 ? GRN : 'rgba(255,255,255,0.16)'}`,
                background: on > 0.5 ? 'rgba(92,224,164,0.10)' : 'rgba(255,255,255,0.03)', opacity:0.35 + 0.65*on }}>
                <div style={{ fontFamily:MO, fontSize:13, color:GRN, marginBottom:4 }}>{i+1}</div>
                <div style={{ fontFamily:F, fontSize:14.5, lineHeight:1.25, color:INK }}>{s}</div>
              </div>
              {i < 4 && <div style={{ alignSelf:'center', color:GRN, fontSize:18, opacity:0.3+0.7*on }}>→</div>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
// ── Detail modal ────────────────────────────────────────────────────────────
const DETAILS = {
  yuba: { ref:'White paper §X — The Yuba–Sacramento Wheeling Scheme', title:'Northern rights into the FSC network',
    paras:[
      'Yuba County Water Agency operates New Bullards Bar Reservoir — 966,000 acre-feet on the North Yuba River — and holds pre-1914 appropriative rights among the most senior in the Sacramento watershed. Yuba water is Sierra headwater quality at 30–60 mg/L TDS: from a quality standpoint, indistinguishable from the American River water the FSC was designed to carry.',
      'The substitute flow exchange (Water Code §1745): YCWA releases into the Yuba → Feather → Sacramento; the release is credited against Delta outflow obligations under D-1641; the CVP/SWP is freed to divert an equivalent volume, routed to the FSC intake; that volume is delivered south through the transfer market; YCWA is paid per acre-foot under a long-term §382 contract.',
      'Every step improves the Delta. Yuba inflows suppress salinity intrusion and dilute bromide loading — a quality dividend that qualifies exchanges for streamlined SWRCB approval under the no-injury presumption. No party is made worse off by cleaner Delta water.'],
    bullets:['966,000 AF New Bullards Bar storage acts as the operating buffer','ALICE forecasting times releases for maximum exchange value; dynamic pricing coordinates the market','Replicable template: South Yuba WD, Nevada ID, Placer County WA, El Dorado ID expand the seller network','Northern districts gain revenue; the Delta gains freshwater; no new appropriations required'] },
  fsc: { ref:'White paper §2.2 — Folsom South Canal Extension', title:'Every acre-foot displaces degraded Delta pumping',
    paras:[
      'The FSC extension delivers American River watershed water — Sierra snowmelt at 30–80 mg/L TDS, very low bromide, low DOC — directly to Central Valley and urban service areas that currently depend on Delta pumping. The quality impact is one-for-one: every acre-foot delivered displaces an acre-foot of Delta water that would otherwise require intensive treatment.',
      'At scale, consistent FSC supply transforms treatment plant operating parameters. Plants engineered for worst-case Delta chemistry shift to precision chemical dosing, reduce membrane backwash frequency, extend equipment life, and eliminate DBP exceedance events driven by source water spikes.',
      'These are auditable cost reductions — not estimates — that urban agencies can present to ratepayer boards: coagulant and flocculant costs down 20–40% on affected volumes.'],
    bullets:['Sierra snowmelt: 30–80 mg/L TDS vs 400–700+ dry-year Delta pumping','Consistent blends let plants run at design envelope, not emergency envelope','DBP exceedances driven by source spikes are eliminated at the source','Statewide urban treatment savings: $200–400M annually at full buildout'] },
  delta: { ref:'White paper §2.4 — Delta Restoration: Flow, Dredging, Estuary Recovery', title:'A water treatment investment, not charity',
    paras:[
      'Delta restoration serves quality through three mechanisms. Reduced reverse-flow pumping eliminates the primary driver of turbidity spikes, sediment disturbance, and pathogen loading at the pumps. Improved freshwater outflow suppresses seawater intrusion, cutting bromide by pushing back the saltwater wedge. And estuarine recovery restores the natural treatment services of a functioning Delta — nutrient assimilation, sediment filtration, organic matter processing.',
      'The reframe under abundance is straightforward: Delta restoration is a water treatment investment that saves ratepayers money by reducing the load on engineered systems downstream. It is infrastructure, not charity.',
      'This is also the foundation of the political coalition: environmental flows that restore Delta function are an investment in reduced treatment costs for every water agency downstream — environmental stewardship as water quality infrastructure, not supply sacrifice.'],
    bullets:['Reverse-flow pumping events → eliminated under steady abundance operations','Bromide at the pumps falls as outflow suppresses the saltwater wedge','Estuary recovers natural filtration and nutrient assimilation services','Urban exporters fund restoration as a condition of long-term transfer access'] },
  storage: { ref:'White paper §XI — Rights Standards Under Abundance', title:'Funding the dry-year floor',
    paras:[
      'The guaranteed dry-year floor is the central political innovation of the framework. Today, junior rights are curtailed first and furthest, and CVP allocations have reached zero for some contractor classes. Under the compact: 100% deliveries in wet and normal years for everyone (unchanged), a 70–75% floor for junior rights in dry years, and a 50% floor even in critical years — floors that have never existed.',
      'The floor is funded by abundance itself, not by taking from seniors: the Don Pedro spillway raise increment (surplus-year storage held for dry-year release), New Melones interconnect flexibility (dry-year reallocation from CVP storage), the ICS reserve accumulated on the Colorado, and ALICE-recovered supply.',
      'ALICE probabilistic forecasting alone — replacing deterministic over-curtailment — returns an estimated 300,000–500,000 acre-feet annually to rights holders. It requires no new infrastructure and is the lowest-cost water in the system.'],
    bullets:['Pre-1914 rights: 100% of face amount in every year type — inviolate','Dry-year floor 70–75% for junior rights (today: no floor)','Critical-year floor 50% (2014–15 saw 0% allocations)','Four funding sources: Don Pedro raise · New Melones interconnect · ICS reserve · ALICE recovery'] },
  gw: { ref:'White paper §IV-A — Strategic Groundwater Recharge (proposed insert)', redline:true, title:'Bank the wet years underground',
    paras:[
      'The abundance framework accelerates strategic groundwater recharge projects across the state. In wet years, high flows are lifted from the California Aqueduct and spread across dedicated recharge basins in the heart of the Central Valley, banking millions of acre-feet in the aquifers below — converting flood risk into drought supply at a fraction of the cost of new surface storage.',
      'Participation is broad, and everyone pays their way: agriculture, cities, industry, and environmental stewards all purchase capacity in recharge projects, and all hold the credits their investment creates. Building and operating basins together turns historically divergent stakeholders into project partners with a shared balance sheet — and brings construction jobs, operating revenue, and first-priority recharge benefits to the local communities that host the ponds.',
      'The movement of water is streamlined to match. Recharge diversions and transfers on pre-certified corridors receive ministerial approval within 30 days, replacing case-by-case review measured in years. Every acre-foot recharged is registered as a water credit in a transparent public ledger — privately owned, freely tradeable, and redeemable in dry years. A fair, market-based water system, grounded in private ownership and free enterprise.'],
    bullets:['Millions of acre-feet banked statewide in wet years — ag, cities, industry, and the environment all paying to participate','30-day ministerial approval for recharge diversions and transfers on pre-certified corridors','Water credits: transparent registry, private ownership, free-enterprise trading, dry-year redemption','Host communities gain jobs, revenue, and recharge priority — shared projects unify divergent stakeholders'] },
  fkc: { ref:'White paper §2.3, §7.2 — Friant-Kern Southern Sierra Connection', title:'Breaking the salinity accumulation trajectory',
    paras:[
      'The FKC southern Sierra linkage delivers San Joaquin headwater quality — clean, low-mineral mountain water — to Friant Division contractors who today choose between degraded river return flows and overdrafted groundwater of uncertain chemistry.',
      'For east-side agriculture, this eliminates the primary driver of soil salinity accumulation: irrigating with high-TDS water season after season. Salinity is a long-term productivity killer — expensive to remediate, impossible to fully reverse. Prevention through clean supply is orders of magnitude cheaper than gypsum, leaching, and eventual fallowing. Over a 30-year horizon, avoided productivity loss across Friant Division acreage represents tens of billions of dollars.',
      'On the west side, reliable FKC delivery reduces the economic necessity of drainage water reuse — the primary source of selenium loading into the San Joaquin system. A voluntary drainage-reduction compact addresses at the source what decades of enforcement have not solved.'],
    bullets:['30–120 mg/L TDS mountain water to lands now receiving degraded supply','Tens of billions in preserved agricultural land value over 30 years','Selenium loading addressed at the source via drainage-reduction compact','Surface delivery is the most effective SGMA compliance tool available to GSAs'] },
  dac: { ref:'White paper §V, §6.2 — Human Health and Environmental Justice', title:'Universal water security, not perpetual enforcement',
    paras:[
      'Water quality failures fall hardest on disadvantaged communities — small rural systems in the Tulare Basin, unincorporated communities on domestic wells, farmworker communities with the least political power and the most exposure. These communities rely on contaminated groundwater because no reliable surface alternative has ever existed for them.',
      'FSC and FKC connectivity changes the calculus entirely: a system that today requires expensive treatment to meet nitrate MCLs instead receives a surface allocation of mountain-quality supply. Treatment cost drops, compliance is assured, and the community exits the enforcement cycle. Connection capital is a fraction of lifetime treatment-and-compliance costs.',
      'Measurable health outcomes: reduced trihalomethane and haloacetic acid exposure for tens of millions on Delta-dependent systems; elimination of acute nitrate exceedances (methemoglobinemia risk for infants); reduced chromium-6 exposure in mineralized-groundwater communities; and tap water people actually drink instead of buying bottled.'],
    bullets:['First 100 disadvantaged-community connections in years 4–8, with documented MCL compliance','Permitting compressed from 3–7 years to 12–18 months via the small-system pathway','Nitrate MCL: 45 mg/L as NO₃ — acute exceedances eliminated on connected systems','Clean water for every Californian transforms the political geometry of infrastructure'] },
  colorado: { ref:'White paper §IX — Colorado River Demand Reduction', title:'Getting paid not to use it',
    paras:[
      'California holds the largest single-state Colorado entitlement: 4.4 million acre-feet. Colorado water arrives at Lake Havasu at 700–950 mg/L TDS — roughly ten times Sierra quality — and the aqueduct lifts it 1,617 feet over 242 miles. It is a quality liability and among the most expensive water in the state portfolio.',
      'Under abundance, most years California does not need most of its entitlement. That surplus is monetized: Bureau of Reclamation System Conservation payments ($150–330/AF for verified demand reduction), ICS credits banked in Lake Mead and tradeable to Nevada and Arizona ($200–500/AF), plus $200–400M/yr in avoided treatment costs at MWD scale.',
      'Combined: a recurring, bondable revenue base of $500M–$1B annually — a value-capture model that retires FSC/FKC infrastructure debt. The entitlement itself becomes a strategic reserve, deployed only in multi-year critical drought, and leverage in the post-2026 basin negotiations.'],
    bullets:['4.4 MAF entitlement · 1922 Compact — preserved, banked, and monetized','Federal conservation payments: $225–660M/yr at 1.5–2.0 MAF participation','ICS reserve = dry-year insurance deployed at maximum marginal value','Southern California ratepayers get better water at lower cost — $50–100/AF rate relief'] },
  compact: { ref:'White paper §XI–XII — The Cooperative Compact', title:'Abundance solves quality',
    paras:[
      'No existing right holder is made worse off in any year type. Normal and wet year entitlements are preserved exactly; dry and critical years gain floors that have never existed. In wet years, surplus is pre-allocated by rule: 15% to the Environmental Trust Account, a 20% pro-rata surplus dividend to existing holders, 10% to the Disadvantaged Community Water Security Fund, the remainder to the open transfer market.',
      'The operating logic is cooperation: northern watershed holders and urban exporters, agricultural districts and GSAs, drainage interests and municipal treatment, utilities and treatment innovators, environmental stewards and water users — aligned around a system that produces clean, consistent, predictable water rather than competing for shrinking allocations of degraded supply.',
      'Scarcity causes quality failure. Abundance, structured cooperatively, cures it. The infrastructure investments in this framework are, at their foundation, public health investments — and should be evaluated, financed, and governed as such.'],
    bullets:['120–200 mg/L consistent statewide blend — near-elimination of secondary MCL exceedances','$200–400M/yr treatment savings flowing directly to ratepayer bills','Surplus rule: 15% environment · 20% holder dividend · 10% DAC fund · rest to market','Achievable within a two-term administration — Year One actions are executive orders'] },
};

// ── Admin login + editable card content ─────────────────────────────────────
const ADMIN_PASS = 'Duarte';
const OV_KEY = 'waterstory-overrides';
const CARD_DESC = {
  yuba: 'Senior Yuba storage releases are exchanged through the Delta so an equal volume of clean Sierra water moves south.',
  fsc: 'The extended Folsom South Canal carries Sierra snowmelt directly to users who today depend on degraded Delta pumping.',
  delta: 'Steady pumping, restored outflow, and estuary recovery make the Delta itself function as treatment infrastructure.',
  storage: 'Surplus-year water banked behind a raised Don Pedro and the New Melones interconnect funds guaranteed dry-year floors.',
  gw: 'Wet-year Aqueduct flows spread across valley recharge ponds bank millions of acre-feet as privately owned water credits.',
  fkc: 'Low-mineral southern Sierra water via the Friant-Kern Canal breaks the soil salinity trajectory on east-side farmland.',
  dac: 'Surface connections bring mountain-quality supply to Tulare Basin communities now stuck on contaminated groundwater.',
  colorado: 'Abundant Sierra supply lets California idle its most expensive, lowest-quality source in normal years.',
  colorado2: 'Conserved Colorado entitlement becomes federal conservation payments and ICS credits that fund the build-out.',
  compact: 'Consistent, high-volume delivery of clean Sierra snowmelt — blended with improved Delta water and managed groundwater — reduces every major quality parameter while cutting treatment costs statewide.',
};
const AdminCtx = React.createContext({ admin:false, overrides:{}, setOverride:() => {}, openDescEdit:() => {}, openLogin:() => {}, logout:() => {} });

function AdminProvider({ children }) {
  const [admin, setAdmin] = React.useState(() => { try { return localStorage.getItem('waterstory-admin') === '1'; } catch (e) { return false; } });
  const [overrides, setOverrides] = React.useState(() => { try { return JSON.parse(localStorage.getItem(OV_KEY) || '{}'); } catch (e) { return {}; } });
  const [loginOpen, setLoginOpen] = React.useState(false);
  const [pw, setPw] = React.useState('');
  const [err, setErr] = React.useState(false);
  const [descEdit, setDescEdit] = React.useState(null);
  const { setPlaying } = useTimeline();

  const setOverride = React.useCallback((k, v) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (v == null) delete next[k]; else next[k] = v;
      try { localStorage.setItem(OV_KEY, JSON.stringify(next)); } catch (e) {}
      return next;
    });
  }, []);
  const openLogin = React.useCallback(() => { setPlaying(false); setPw(''); setErr(false); setLoginOpen(true); }, [setPlaying]);
  const closeLogin = () => { setLoginOpen(false); setPlaying(true); };
  const tryLogin = () => {
    if (pw === ADMIN_PASS) {
      setAdmin(true);
      try { localStorage.setItem('waterstory-admin', '1'); } catch (e) {}
      closeLogin();
    } else setErr(true);
  };
  const logout = React.useCallback(() => { setAdmin(false); try { localStorage.setItem('waterstory-admin', '0'); } catch (e) {} }, []);
  const openDescEdit = React.useCallback((k, value) => { setPlaying(false); setDescEdit({ k, value: value || '' }); }, [setPlaying]);
  const closeDescEdit = () => { setDescEdit(null); setPlaying(true); };

  const btn = (primary) => ({ fontFamily:F, fontWeight:primary ? 700 : 600, fontSize:15.5, color: primary ? '#05131f' : INK,
    background: primary ? CY2 : 'rgba(255,255,255,0.07)', border: primary ? 'none' : `1px solid ${BRD}`, borderRadius:8, padding:'10px 18px', cursor:'pointer' });

  return (
    <AdminCtx.Provider value={{ admin, overrides, setOverride, openDescEdit, openLogin, logout }}>
      {children}
      <div style={{ position:'absolute', top:20, right:28, zIndex:45, display:'flex', gap:10, alignItems:'center' }}>
        {admin && <span style={{ fontFamily:MO, fontSize:12.5, letterSpacing:'0.08em', color:GRN, background:'rgba(92,224,164,0.12)', border:'1px solid rgba(92,224,164,0.4)', borderRadius:7, padding:'6px 12px' }}>ADMIN · EDITING ON</span>}
        <button onClick={admin ? logout : openLogin} style={{ fontFamily:MO, fontSize:12.5, fontWeight:700, letterSpacing:'0.08em',
          color: admin ? '#05131f' : 'rgba(232,241,248,0.75)', background: admin ? GRN : 'rgba(5,13,23,0.8)',
          border: admin ? 'none' : '1px solid rgba(120,200,255,0.3)', borderRadius:7, padding:'8px 14px', cursor:'pointer' }}>
          {admin ? 'LOG OUT' : 'ADMIN'}
        </button>
      </div>
      {loginOpen && (
        <div style={{ position:'absolute', inset:0, background:'rgba(3,9,16,0.72)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:60 }} onClick={closeLogin}>
          <div onClick={(e) => e.stopPropagation()} style={{ width:420, background:CARD, border:`1.5px solid ${BRD}`, borderRadius:16, padding:'34px 38px', boxShadow:'0 30px 90px rgba(0,0,0,0.6)' }}>
            <div style={{ fontFamily:MO, fontSize:14, color:CY, letterSpacing:'0.1em', marginBottom:8 }}>ADMIN LOGIN</div>
            <div style={{ fontFamily:F, fontWeight:800, fontSize:26, color:INK, marginBottom:18 }}>Edit title page &amp; knowledge cards</div>
            <input type="password" value={pw} autoFocus placeholder="Password"
              onChange={(e) => { setPw(e.target.value); setErr(false); }}
              onKeyDown={(e) => { if (e.key === 'Enter') tryLogin(); }}
              style={{ width:'100%', boxSizing:'border-box', fontFamily:MO, fontSize:16, color:INK, background:'rgba(255,255,255,0.06)', border:`1.5px solid ${err ? RED : BRD}`, borderRadius:9, padding:'12px 14px', outline:'none' }}/>
            {err && <div style={{ fontFamily:F, fontSize:14.5, color:RED, marginTop:8 }}>Incorrect password.</div>}
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:20 }}>
              <button onClick={closeLogin} style={btn(false)}>Cancel</button>
              <button onClick={tryLogin} style={btn(true)}>Log in</button>
            </div>
            <div style={{ fontFamily:MO, fontSize:12, color:'rgba(232,241,248,0.45)', marginTop:16 }}>authorized editors only · edits save to this browser</div>
          </div>
        </div>
      )}
      {descEdit && (
        <div style={{ position:'absolute', inset:0, background:'rgba(3,9,16,0.72)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:60 }} onClick={closeDescEdit}>
          <div onClick={(e) => e.stopPropagation()} style={{ width:620, background:CARD, border:`1.5px solid ${BRD}`, borderRadius:16, padding:'34px 38px', boxShadow:'0 30px 90px rgba(0,0,0,0.6)' }}>
            <div style={{ fontFamily:MO, fontSize:14, color:GRN, letterSpacing:'0.1em', marginBottom:14 }}>EDIT TEXT</div>
            <textarea value={descEdit.value} rows={4} autoFocus
              onChange={(e) => setDescEdit({ ...descEdit, value: e.target.value })}
              style={{ width:'100%', boxSizing:'border-box', fontFamily:F, fontSize:17, lineHeight:1.5, color:INK, background:'rgba(255,255,255,0.06)', border:`1.5px solid ${BRD}`, borderRadius:9, padding:'12px 14px', outline:'none', resize:'vertical' }}/>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:18, alignItems:'center' }}>
              {overrides['desc:' + descEdit.k] != null && (
                <button onClick={() => { setOverride('desc:' + descEdit.k, null); closeDescEdit(); }}
                  style={{ marginRight:'auto', fontFamily:F, fontWeight:600, fontSize:15, color:AMB, background:'transparent', border:'1px solid rgba(242,176,74,0.5)', borderRadius:8, padding:'10px 16px', cursor:'pointer' }}>Reset to original</button>
              )}
              <button onClick={closeDescEdit} style={btn(false)}>Cancel</button>
              <button onClick={() => { setOverride('desc:' + descEdit.k, descEdit.value); closeDescEdit(); }} style={btn(true)}>Save</button>
            </div>
          </div>
        </div>
      )}
    </AdminCtx.Provider>
  );
}

const TITLE_COPY = {
  'title-kicker': 'HILTON-ROMERO 2026 · WATER POLICY SERIES',
  'title-heading': 'Water Abundance\nin Our Time',
  'title-sub': 'One connected system from the Yuba headwaters to the Colorado — seven projects, nine stops, one operating logic: cooperation.',
  'title-footer': 'COOPERATION · QUALITY · UNIVERSAL WATER SECURITY — SEC. DESIGNATE JOHN DUARTE',
  'title-credits': 'Brought to you by your future Governor Hilton and Secretary of Natural Resources John Duarte',
};


const DetailCtx = React.createContext({ open: () => {} });

function DetailProvider({ children }) {
  const [key, setKey] = React.useState(null);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(null);
  const { setPlaying } = useTimeline();
  const { admin, overrides, setOverride } = React.useContext(AdminCtx);
  const open = React.useCallback((k) => { setPlaying(false); setEditing(false); setKey(k); }, [setPlaying]);
  const close = () => { setKey(null); setEditing(false); setPlaying(true); };
  const base = key ? DETAILS[key] : null;
  const ov = (key && overrides['detail:' + key]) || null;
  const d = base ? { ...base, ...(ov || {}) } : null;
  const startEdit = () => {
    setDraft({ ref: d.ref, title: d.title, paras: d.paras.join('\n\n'), bullets: d.bullets.join('\n') });
    setEditing(true);
  };
  const saveEdit = () => {
    setOverride('detail:' + key, {
      ref: draft.ref, title: draft.title,
      paras: draft.paras.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
      bullets: draft.bullets.split('\n').map((s) => s.trim()).filter(Boolean),
    });
    setEditing(false);
  };
  const resetEdit = () => { setOverride('detail:' + key, null); setEditing(false); };
  const inp = { width:'100%', boxSizing:'border-box', fontFamily:F, fontSize:16.5, color:INK, background:'rgba(255,255,255,0.06)', border:`1.5px solid ${BRD}`, borderRadius:9, padding:'10px 12px', outline:'none', lineHeight:1.45 };
  const lbl = { fontFamily:MO, fontSize:12.5, letterSpacing:'0.08em', color:'rgba(232,241,248,0.55)' };
  return (
    <DetailCtx.Provider value={{ open }}>
      {children}
      {d && (
        <div style={{ position:'absolute', inset:0, background:'rgba(3,9,16,0.72)', display:'flex',
          alignItems:'center', justifyContent:'center', zIndex:40 }} onClick={close}>
          <div onClick={(e) => e.stopPropagation()} style={{ width:980, maxHeight:880, overflow:'auto', background:CARD,
            border:`1.5px solid ${BRD}`, borderRadius:18, padding:'44px 52px', boxShadow:'0 30px 90px rgba(0,0,0,0.6)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:20 }}>
              <div style={{ minWidth:0 }}>
                <div style={{ display:'flex', gap:10, alignItems:'center', marginBottom:10, flexWrap:'wrap' }}>
                  <span style={{ fontFamily:MO, fontSize:15, color:CY, letterSpacing:'0.06em' }}>{d.ref}</span>
                  {d.redline && <span style={{ fontFamily:MO, fontSize:12, fontWeight:700, color:'#05131f', background:GRN, borderRadius:5, padding:'3px 9px', letterSpacing:'0.08em' }}>NEW SECTION · REDLINE</span>}
                  {ov && <span style={{ fontFamily:MO, fontSize:12, fontWeight:700, color:'#05131f', background:AMB, borderRadius:5, padding:'3px 9px', letterSpacing:'0.08em' }}>EDITED</span>}
                </div>
                <div style={{ fontFamily:F, fontWeight:800, fontSize:38, color:INK, letterSpacing:'-0.02em', lineHeight:1.08 }}>{d.title}</div>
              </div>
              <div style={{ display:'flex', gap:10, flexShrink:0 }}>
                {admin && !editing && (
                  <button onClick={startEdit} style={{ height:44, borderRadius:10, border:'1.5px solid rgba(92,224,164,0.5)',
                    background:'rgba(92,224,164,0.12)', color:GRN, fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:F, padding:'0 16px' }}>✎ Edit</button>
                )}
                <button onClick={close} style={{ width:44, height:44, borderRadius:10, border:`1.5px solid ${BRD}`,
                  background:'rgba(255,255,255,0.06)', color:INK, fontSize:20, cursor:'pointer', fontFamily:F }}>✕</button>
              </div>
            </div>
            {editing ? (
              <div style={{ display:'grid', gap:18, marginTop:26 }}>
                <div style={{ display:'grid', gap:6 }}><div style={lbl}>SECTION REFERENCE</div>
                  <input value={draft.ref} onChange={(e) => setDraft({ ...draft, ref:e.target.value })} style={inp}/></div>
                <div style={{ display:'grid', gap:6 }}><div style={lbl}>TITLE</div>
                  <input value={draft.title} onChange={(e) => setDraft({ ...draft, title:e.target.value })} style={{ ...inp, fontWeight:700, fontSize:20 }}/></div>
                <div style={{ display:'grid', gap:6 }}><div style={lbl}>PARAGRAPHS — SEPARATE WITH A BLANK LINE</div>
                  <textarea value={draft.paras} rows={12} onChange={(e) => setDraft({ ...draft, paras:e.target.value })} style={{ ...inp, resize:'vertical' }}/></div>
                <div style={{ display:'grid', gap:6 }}><div style={lbl}>BULLETS — ONE PER LINE</div>
                  <textarea value={draft.bullets} rows={5} onChange={(e) => setDraft({ ...draft, bullets:e.target.value })} style={{ ...inp, resize:'vertical' }}/></div>
                <div style={{ display:'flex', gap:10, justifyContent:'flex-end', alignItems:'center' }}>
                  {ov && <button onClick={resetEdit} style={{ marginRight:'auto', fontFamily:F, fontWeight:600, fontSize:15, color:AMB, background:'transparent', border:'1px solid rgba(242,176,74,0.5)', borderRadius:8, padding:'10px 16px', cursor:'pointer' }}>Reset to original</button>}
                  <button onClick={() => setEditing(false)} style={{ fontFamily:F, fontWeight:600, fontSize:15.5, color:INK, background:'rgba(255,255,255,0.07)', border:`1px solid ${BRD}`, borderRadius:8, padding:'10px 18px', cursor:'pointer' }}>Cancel</button>
                  <button onClick={saveEdit} style={{ fontFamily:F, fontWeight:700, fontSize:15.5, color:'#05131f', background:GRN, border:'none', borderRadius:8, padding:'10px 18px', cursor:'pointer' }}>Save changes</button>
                </div>
              </div>
            ) : (
              <React.Fragment>
                <div style={{ display:'grid', gap:16, marginTop:24 }}>
                  {d.paras.map((p, i) => (
                    <p key={i} style={{ margin:0, fontFamily:F, fontSize:19, lineHeight:1.55, color: d.redline ? '#c4f0da' : 'rgba(232,241,248,0.88)', borderLeft: d.redline ? '3px solid rgba(92,224,164,0.55)' : 'none', paddingLeft: d.redline ? 16 : 0, textDecoration: d.redline ? 'underline' : 'none', textDecorationColor: 'rgba(92,224,164,0.35)', textUnderlineOffset: 5 }}>{p}</p>
                  ))}
                </div>
                <div style={{ marginTop:26, paddingTop:22, borderTop:'1px solid rgba(255,255,255,0.12)' }}>
                  {d.bullets.map((b, i) => (
                    <div key={i} style={{ position:'relative', paddingLeft:28, marginTop: i ? 12 : 0 }}>
                      <span style={{ position:'absolute', left:0, top:1, color:GRN, fontFamily:MO, fontSize:16, lineHeight:1.45 }}>▸</span>
                      <span style={{ fontFamily:F, fontSize:17.5, lineHeight:1.45, color:'rgba(232,241,248,0.82)', display:'block' }}>{b}</span>
                    </div>
                  ))}
                </div>
              </React.Fragment>
            )}
            <div style={{ marginTop:26, fontFamily:MO, fontSize:13.5, color:'rgba(232,241,248,0.45)' }}>
              WATER ABUNDANCE IN OUR TIME · POLICY WHITE PAPER · HILTON-ROMERO 2026 · WATER POLICY SERIES
            </div>
          </div>
        </div>
      )}
    </DetailCtx.Provider>
  );
}

// ── Dashboard card ──────────────────────────────────────────────────────────
function Dash({ side='right', n, kicker, title, stats, chart, detailKey, descId, width=680 }) {
  const { localTime, duration } = useSprite();
  const { open } = React.useContext(DetailCtx);
  const { admin, overrides, openDescEdit } = React.useContext(AdminCtx);
  const dk = descId || detailKey;
  const desc = overrides['desc:' + dk] != null ? overrides['desc:' + dk] : CARD_DESC[dk];
  const enter = Easing.easeOutCubic(clamp((localTime - 0.1) / 0.7, 0, 1));
  const exit = Easing.easeInCubic(clamp((localTime - (duration - 0.6)) / 0.6, 0, 1));
  const op = enter * (1 - exit);
  const tx = (1 - enter) * (side === 'right' ? 46 : -46) + exit * (side === 'right' ? 30 : -30);
  return (
    <div style={{ position:'absolute', top:88, [side]:56, width, opacity:op, transform:`translateX(${tx}px)`,
      background:CARD, border:`1.5px solid ${BRD}`, borderRadius:16, padding:'30px 34px 26px',
      boxShadow:'0 24px 70px rgba(0,0,0,0.55)', pointerEvents:'auto' }}>
      <div style={{ display:'flex', alignItems:'baseline', gap:14 }}>
        <span style={{ fontFamily:MO, fontWeight:700, fontSize:16, color:'#05131f', background:CY, borderRadius:6, padding:'3px 9px' }}>CH {n}</span>
        <span style={{ fontFamily:MO, fontSize:15, color:CY, letterSpacing:'0.07em' }}>{kicker}</span>
      </div>
      <div style={{ fontFamily:F, fontWeight:800, fontSize:37, lineHeight:1.08, color:INK, letterSpacing:'-0.02em', margin:'14px 0 10px' }}>{title}</div>
      {desc && (
        <div style={{ fontFamily:F, fontSize:17.5, lineHeight:1.45, color:'rgba(232,241,248,0.7)', marginBottom:20 }}>
          {desc}
          {admin && <button onClick={(e) => { e.stopPropagation(); openDescEdit(dk, desc); }} title="Edit description" style={{ marginLeft:8, fontFamily:MO, fontSize:13, color:GRN, background:'transparent', border:'1px solid rgba(92,224,164,0.45)', borderRadius:5, padding:'1px 7px', cursor:'pointer' }}>✎</button>}
        </div>
      )}
      <div style={{ display:'grid', gridTemplateColumns:`repeat(${stats.length},1fr)`, gap:22, marginBottom:24 }}>
        {stats.map((s, i) => <Stat key={i} i={i} {...s}/>)}
      </div>
      <div style={{ borderTop:'1px solid rgba(255,255,255,0.1)', paddingTop:20 }}>{chart}</div>
      <div style={{ display:'flex', justifyContent:'flex-end', marginTop:20 }}>
        <button onClick={() => open(detailKey)} style={{ fontFamily:F, fontWeight:700, fontSize:17, color:'#05131f',
          background:CY2, border:'none', borderRadius:9, padding:'11px 20px', cursor:'pointer' }}>
          Water Abundance Plan detail →
        </button>
      </div>
    </div>
  );
}

function TransitCaption({ text }) {
  const { localTime, duration } = useSprite();
  const enter = Easing.easeOutCubic(clamp(localTime / 0.5, 0, 1));
  const exit = Easing.easeInCubic(clamp((localTime - (duration - 0.5)) / 0.5, 0, 1));
  return (
    <div style={{ position:'absolute', bottom:110, left:'50%', transform:`translateX(-50%) translateY(${(1-enter)*16}px)`,
      opacity:enter*(1-exit), background:'rgba(5,13,23,0.82)', border:'1px solid rgba(120,200,255,0.22)', borderRadius:30,
      padding:'12px 28px', fontFamily:F, fontSize:21, color:'rgba(232,241,248,0.92)', whiteSpace:'nowrap' }}>
      {text}
    </div>
  );
}

// ── Screen-space overlay (titles, dashboards, captions) ─────────────────────
function OverlayLayer() {
  return (
    <div style={{ position:'absolute', inset:0, pointerEvents:'none' }}>
      {/* HUD */}
      <Sprite start={0} end={DUR}>
        <div style={{ position:'absolute', top:26, left:34, display:'flex', gap:12, alignItems:'center' }}>
          <div style={{ width:10, height:10, borderRadius:5, background:CY, boxShadow:`0 0 12px ${CY}` }}/>
          <span style={{ fontFamily:MO, fontSize:15, letterSpacing:'0.14em', color:'rgba(232,241,248,0.75)' }}>
            WATER ABUNDANCE IN OUR TIME · INFRASTRUCTURE STORY MAP
          </span>
        </div>
      </Sprite>

      {/* Opening title */}
      <Sprite start={0.3} end={8.8}>
        <div style={{ position:'absolute', left:110, top:250, maxWidth:900 }}>
          <TitleBlock/>
        </div>
      </Sprite>

      {/* Chapter dashboards */}
      <Sprite start={15.2} end={27.5}>
        <Dash n="01" kicker="§X · YUBA–SACRAMENTO WHEELING" title="New Bullards Bar — northern rights enter the network"
          detailKey="yuba"
          stats={[
            { v:'966K', u:'AF', l:'New Bullards Bar storage', count:{ to:966, fmt:(v)=>Math.round(v)+'K' } },
            { v:'30–60', u:'mg/L', l:'Yuba TDS — Sierra headwater quality', color:GRN },
            { v:'pre-1914', l:'seniority of YCWA rights', color:CY2 },
          ]}
          chart={<StepsFlow/>}/>
      </Sprite>
      <Sprite start={32.2} end={44.5}>
        <Dash n="02" kicker="§2.2 · FOLSOM SOUTH CANAL EXTENSION" title="Sierra snowmelt, delivered where Delta pumping was"
          detailKey="fsc"
          stats={[
            { v:'30–80', u:'mg/L', l:'American River TDS via FSC', color:GRN },
            { v:'−20–40%', l:'treatment chemical costs on affected volumes' },
            { v:'1 : 1', l:'each FSC acre-foot displaces Delta pumping', color:CY2 },
          ]}
          chart={<TdsBars/>}/>
      </Sprite>
      <Sprite start={49.2} end={61.5}>
        <Dash n="03" kicker="§2.4 · DELTA RESTORATION" title="Treatment infrastructure, not charity"
          detailKey="delta"
          stats={[
            { v:'3', l:'mechanisms: steady pumping · outflow · estuary recovery', count:{ to:3, fmt:(v)=>Math.round(v) } },
            { v:'Bromide ↓', l:'outflow suppresses the saltwater wedge', color:GRN },
            { v:'0', l:'reverse-flow pumping events under abundance', count:{ to:0, fmt:()=>'0' }, color:CY2 },
          ]}
          chart={<ParamDrops/>}/>
      </Sprite>
      <Sprite start={66.2} end={78.5}>
        <Dash n="04" kicker="§XI · DON PEDRO RAISE + NEW MELONES INTERCONNECT" title="Storage that funds the dry-year floor"
          detailKey="storage"
          stats={[
            { v:'300–500K', u:'AF/yr', l:'recovered by ALICE forecasting alone', color:GRN },
            { v:'50%', l:'critical-year floor — today it is zero', color:CY2 },
            { v:'100%', l:'pre-1914 rights in every year type — inviolate' },
          ]}
          chart={<TierChart/>}/>
      </Sprite>
      <Sprite start={83.2} end={95.5}>
        <Dash n="05" kicker="§IV-A · STRATEGIC GROUNDWATER RECHARGE — NEW" title="Bank the wet years — millions of acre-feet underground"
          detailKey="gw"
          stats={[
            { v:'Millions', u:'AF', l:'banked underground in wet years', color:GRN },
            { v:'30', u:'days', l:'approval on pre-certified corridors', count:{ to:30, fmt:(v)=>Math.round(v) }, color:CY2 },
            { v:'4', l:'sectors paying in: ag · cities · industry · environment', count:{ to:4, fmt:(v)=>Math.round(v) } },
          ]}
          chart={<CreditFlow/>}/>
      </Sprite>
      <Sprite start={100.2} end={112.5}>
        <Dash n="06" kicker="§2.3 · FRIANT-KERN SOUTHERN SIERRA CONNECTION" title="Breaking the soil salinity trajectory"
          detailKey="fkc"
          stats={[
            { v:'30–120', u:'mg/L', l:'mountain water to Friant Division lands', color:GRN },
            { v:'$10s B', l:'productivity preserved over 30 years' },
            { v:'Se ↓', l:'selenium loading addressed at the source', color:CY2 },
          ]}
          chart={<SalinityCurve/>}/>
      </Sprite>
      <Sprite start={116.2} end={128.5}>
        <Dash n="07" kicker="§V · HUMAN HEALTH + ENVIRONMENTAL JUSTICE" title="Universal water security for the Tulare Basin"
          detailKey="dac"
          stats={[
            { v:'100', l:'first disadvantaged-community connections', count:{ to:100, fmt:(v)=>Math.round(v) }, color:GRN },
            { v:'45', u:'mg/L', l:'nitrate MCL — acute exceedances eliminated' },
            { v:'0', l:'communities left on the enforcement treadmill', count:{ to:0, fmt:()=>'0' }, color:CY2 },
          ]}
          chart={<PermitBars/>}/>
      </Sprite>
      <Sprite start={134.7} end={140.7}>
        <Dash n="08" kicker="§IX · THE COLORADO SUBSTITUTION" title="The most expensive, lowest-quality water in the portfolio"
          detailKey="colorado"
          stats={[
            { v:'4.4M', u:'AF', l:'California Colorado entitlement' },
            { v:'700–950', u:'mg/L', l:'TDS at Lake Havasu — 10× Sierra', color:AMB },
            { v:'1,617', u:'ft', l:'of pumped lift over 242 miles', color:CY2 },
          ]}
          chart={<TdsBars/>}/>
      </Sprite>
      <Sprite start={145.2} end={150.2}>
        <Dash side="left" n="08" descId="colorado2" kicker="§9.3–9.4 · GETTING PAID NOT TO USE IT" title="The self-funding architecture"
          detailKey="colorado"
          stats={[
            { v:'$225–660M', u:'/yr', l:'federal conservation payments', color:GRN },
            { v:'$200–500', u:'/AF', l:'ICS credits banked in Lake Mead' },
            { v:'$0.5–1B', u:'/yr', l:'bondable revenue base', color:CY2 },
          ]}
          chart={<RevenueBars/>}/>
      </Sprite>

      {/* Finale */}
      <Sprite start={155} end={DUR - 0.2}>
        <FinaleCard/>
      </Sprite>
    </div>
  );
}

function TitleBlock() {
  const { localTime } = useSprite();
  const { admin, overrides, openDescEdit } = React.useContext(AdminCtx);
  const line = (i) => {
    const p = Easing.easeOutCubic(clamp((localTime - 0.25 - i * 0.35) / 0.8, 0, 1));
    return { opacity:p, transform:`translateY(${(1-p)*22}px)` };
  };
  const txt = (k) => overrides['desc:' + k] != null ? overrides['desc:' + k] : TITLE_COPY[k];
  const pencil = (k) => admin ? (
    <button onClick={(e) => { e.stopPropagation(); openDescEdit(k, txt(k)); }} title="Edit"
      style={{ marginLeft:10, fontFamily:MO, fontSize:13, color:GRN, background:'transparent', border:'1px solid rgba(92,224,164,0.45)', borderRadius:5, padding:'1px 7px', cursor:'pointer', verticalAlign:'middle' }}>✎</button>
  ) : null;
  return (
    <div style={{ pointerEvents:'auto' }}>
      <div style={{ ...line(0), fontFamily:MO, fontSize:19, letterSpacing:'0.22em', color:CY, marginBottom:22 }}>
        {txt('title-kicker')}{pencil('title-kicker')}
      </div>
      <div style={{ ...line(1), fontFamily:F, fontWeight:900, fontSize:92, lineHeight:0.98, letterSpacing:'-0.03em', color:INK, textTransform:'uppercase', whiteSpace:'pre-line' }}>
        {txt('title-heading')}{pencil('title-heading')}
      </div>
      <div style={{ ...line(2), fontFamily:F, fontWeight:500, fontSize:29, lineHeight:1.35, color:'rgba(232,241,248,0.85)', marginTop:26, maxWidth:780 }}>
        {txt('title-sub')}{pencil('title-sub')}
      </div>
      <div style={{ ...line(3), fontFamily:MO, fontSize:16, color:'rgba(232,241,248,0.55)', marginTop:26 }}>
        {txt('title-footer')}{pencil('title-footer')}
      </div>
      <div style={{ ...line(4), fontFamily:F, fontWeight:700, fontSize:23, color:CY2, marginTop:30, maxWidth:820, lineHeight:1.35 }}>
        {txt('title-credits')}{pencil('title-credits')}
      </div>
    </div>
  );
}

function FinaleCard() {
  const { localTime } = useSprite();
  const { open } = React.useContext(DetailCtx);
  const { admin, overrides, openDescEdit } = React.useContext(AdminCtx);
  const finaleDesc = overrides['desc:compact'] != null ? overrides['desc:compact'] : CARD_DESC.compact;
  const enter = Easing.easeOutCubic(clamp((localTime - 0.2) / 0.8, 0, 1));
  const row = (i) => {
    const p = Easing.easeOutCubic(clamp((localTime - 0.8 - i*0.25) / 0.6, 0, 1));
    return { opacity:p, transform:`translateY(${(1-p)*12}px)` };
  };
  const tiers = [
    ['WET', '100% + 20% surplus dividend'],
    ['NORMAL', '100% — unchanged, inviolate'],
    ['DRY', 'NEW 70–75% junior floor'],
    ['CRITICAL', 'NEW 50% floor (was 0%)'],
  ];
  return (
    <div style={{ position:'absolute', right:70, top:100, width:760, opacity:enter, transform:`translateX(${(1-enter)*40}px)`,
      background:CARD, border:`1.5px solid ${BRD}`, borderRadius:18, padding:'36px 42px', pointerEvents:'auto',
      boxShadow:'0 24px 70px rgba(0,0,0,0.55)' }}>
      <div style={{ fontFamily:MO, fontSize:15, color:CY, letterSpacing:'0.08em' }}>§XI–XII · THE COOPERATIVE COMPACT</div>
      <div style={{ fontFamily:F, fontWeight:900, fontSize:52, letterSpacing:'-0.025em', color:INK, margin:'12px 0 8px' }}>
        Abundance solves quality.
      </div>
      <div style={{ fontFamily:F, fontSize:21, lineHeight:1.45, color:'rgba(232,241,248,0.82)', marginBottom:26 }}>
        {finaleDesc}
        {admin && <button onClick={(e) => { e.stopPropagation(); openDescEdit('compact', finaleDesc); }} title="Edit description" style={{ marginLeft:8, fontFamily:MO, fontSize:13, color:GRN, background:'transparent', border:'1px solid rgba(92,224,164,0.45)', borderRadius:5, padding:'1px 7px', cursor:'pointer' }}>✎</button>}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:22, marginBottom:26 }}>
        <Stat i={0} v="120–200" u="mg/L" l="consistent statewide blend TDS" color={GRN}/>
        <Stat i={1} v="$200–400M" u="/yr" l="urban treatment savings to ratepayers"/>
        <Stat i={2} v="$0.5–1B" u="/yr" l="self-funding from Colorado restraint" color={CY2}/>
      </div>
      <div style={{ borderTop:'1px solid rgba(255,255,255,0.1)', paddingTop:20, display:'grid', gap:9 }}>
        {tiers.map(([tier, val], i) => (
          <div key={tier} style={{ ...row(i), display:'grid', gridTemplateColumns:'120px 1fr', gap:16, alignItems:'center' }}>
            <span style={{ fontFamily:MO, fontSize:14.5, color:'rgba(232,241,248,0.6)' }}>{tier}</span>
            <span style={{ fontFamily:F, fontWeight:600, fontSize:18.5, color: val.startsWith('NEW') ? GRN : INK }}>{val}</span>
          </div>
        ))}
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:26 }}>
        <span style={{ fontFamily:MO, fontSize:14, color:'rgba(232,241,248,0.5)' }}>CLICK ANY SITE OR CHAPTER TO REVISIT</span>
        <button onClick={() => open('compact')} style={{ fontFamily:F, fontWeight:700, fontSize:17, color:'#05131f',
          background:CY2, border:'none', borderRadius:9, padding:'11px 20px', cursor:'pointer' }}>
          Water Abundance Plan detail →
        </button>
      </div>
    </div>
  );
}

// ── Narrator (generated voiceover, toggleable) ──────────────────────────────
const NARRATION = [
  { at: 0.8,   id: 'intro',     file: 'audio/narration-intro.wav' },
  { at: 14.7,  id: 'yuba',      file: 'audio/narration-yuba.wav' },
  { at: 31.7,  id: 'fsc',       file: 'audio/narration-fsc.wav' },
  { at: 48.7,  id: 'delta',     file: 'audio/narration-delta.wav' },
  { at: 65.7,  id: 'storage',   file: 'audio/narration-storage.wav' },
  { at: 82.7,  id: 'gw',        file: 'audio/narration-gw.wav' },
  { at: 99.7,  id: 'fkc',       file: 'audio/narration-fkc.wav' },
  { at: 115.7, id: 'dac',       file: 'audio/narration-dac.wav' },
  { at: 134.2, id: 'colorado',  file: 'audio/narration-colorado.wav' },
  { at: 145.4, id: 'colorado2', file: 'audio/narration-colorado2.wav' },
  { at: 155.3, id: 'compact',   file: 'audio/narration-compact.wav' },
];

function Narrator() {
  const t = useTime();
  const [on, setOn] = React.useState(() => { try { return localStorage.getItem('waterstory-narration') !== '0'; } catch (e) { return true; } });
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
    for (let i = NARRATION.length - 1; i >= 0; i--) { if (t >= NARRATION[i].at) { seg = NARRATION[i]; break; } }
    const jumpedBack = t < last.current.t - 1.5;
    if (seg && (seg.id !== last.current.id || jumpedBack)) {
      last.current = { id: seg.id, t: t };
      playSeg(seg, t - seg.at);
    } else {
      last.current.t = t;
    }
  }, [t, on, armed, playSeg]);

  // unlock audio on the first user gesture (required by every browser; Web Audio also plays through iOS silent mode)
  React.useEffect(() => {
    if (!on || armed) return;
    const unlock = () => { armNow(); remove(); };
    const remove = () => { ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.removeEventListener(ev, unlock, true)); };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.addEventListener(ev, unlock, true));
    return remove;
  }, [on, armed, armNow]);

  // expose begin() for the start-gate splash so the first tap guarantees sound-on within the gesture
  React.useEffect(() => {
    window.__wsUnlock = () => { try { localStorage.setItem('waterstory-narration', '1'); } catch (e) {} setOn(true); armNow(); };
    return () => { try { delete window.__wsUnlock; } catch (e) { window.__wsUnlock = undefined; } };
  }, [armNow]);

  React.useEffect(() => () => { stopSrc(); if (ctxRef.current) { try { ctxRef.current.close(); } catch (e) {} } }, [stopSrc]);

  const toggle = () => {
    setOn((v) => {
      const next = !v;
      try { localStorage.setItem('waterstory-narration', next ? '1' : '0'); } catch (e) {}
      if (!next) { stopSrc(); }
      else { const ctx = ensureCtx(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); last.current.id = null; setArmed(true); }
      return next;
    });
  };

  const showHint = on && !armed;
  const speaker = (sz) => (
    <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H2v6h4l5 4z"/>
      {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7 M19 5a9 9 0 0 1 0 14"/> : <path d="M16 9l6 6 M22 9l-6 6"/>}
    </svg>
  );
  return (
    <React.Fragment>
      <div className="ws-incanvas-audio" style={{ position:'absolute', bottom:24, left:30, zIndex:35, display:'flex', gap:10, alignItems:'center' }}>
        <button onClick={toggle} title={on ? 'Mute narration' : 'Unmute narration'} aria-label={on ? 'Mute narration' : 'Unmute narration'}
          style={{ display:'flex', gap:9, alignItems:'center', fontFamily:MO, fontSize:12.5, fontWeight:700, letterSpacing:'0.08em',
            color: on ? '#05131f' : 'rgba(232,241,248,0.75)', background: on ? CY : 'rgba(5,13,23,0.8)',
            border: on ? 'none' : '1px solid rgba(120,200,255,0.3)', borderRadius:8, padding:'11px 15px', cursor:'pointer' }}>
          {speaker(15)}
          {on ? 'SOUND ON' : 'MUTED'}
        </button>
        {showHint && <span style={{ fontFamily:MO, fontSize:11.5, fontWeight:700, letterSpacing:'0.06em', color:'#05131f', background:CY2, borderRadius:20, padding:'8px 13px', whiteSpace:'nowrap' }}>▸ TAP FOR SOUND</span>}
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

// ── Chapter rail ────────────────────────────────────────────────────────────
function ChapterRail() {
  const { time, setTime, setPlaying } = useTimeline();
  const cur = chapterAt(time);
  return (
    <div style={{ position:'absolute', bottom:18, left:'50%', transform:'translateX(-50%)', display:'flex', gap:7,
      padding:'9px 12px', background:'rgba(5,13,23,0.85)', border:'1px solid rgba(120,200,255,0.2)', borderRadius:14, zIndex:30 }}>
      {CH.map((c) => {
        const active = cur && cur.key === c.key;
        return (
          <button key={c.key} onClick={() => { setTime(c.arrive + 0.15); setPlaying(true); }}
            style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 13px', borderRadius:9, cursor:'pointer',
              border:`1.5px solid ${active ? CY : 'rgba(255,255,255,0.12)'}`,
              background: active ? 'rgba(79,216,255,0.16)' : 'rgba(255,255,255,0.03)' }}>
            <span style={{ fontFamily:MO, fontSize:13, fontWeight:700, color: active ? CY : 'rgba(232,241,248,0.5)' }}>{c.n}</span>
            <span style={{ fontFamily:F, fontSize:15.5, fontWeight:600, color: active ? INK : 'rgba(232,241,248,0.7)', whiteSpace:'nowrap' }}>{c.short}</span>
          </button>
        );
      })}
    </div>
  );
}

// Update data-screen-label with timestamp + chapter for review comments
function ScreenLabel({ children }) {
  const t = useTime();
  const ch = chapterAt(t);
  const label = `t=${Math.floor(t)}s${ch ? ' · CH ' + ch.n + ' ' + ch.short : ' · intro'}`;
  return <div data-screen-label={label} style={{ position:'absolute', inset:0 }}>{children}</div>;
}

// Exposes window.__wsRestart so the start-gate "Begin" can jump the story to the top.
function StartControl() {
  const { setTime, setPlaying } = useTimeline();
  React.useEffect(() => {
    window.__wsRestart = () => { try { setTime(0); } catch (e) {} try { setPlaying(true); } catch (e) {} };
    return () => { try { delete window.__wsRestart; } catch (e) { window.__wsRestart = undefined; } };
  }, [setTime, setPlaying]);
  return null;
}

// ── App ─────────────────────────────────────────────────────────────────────
function WaterStoryApp(props) {
  const autoplay = !(props.autoplay === false || props.autoplay === 'false');
  const showRail = !(props.showRail === false || props.showRail === 'false');
  return (
    <Stage width={1920} height={1080} duration={DUR} background="#050d16" persistKey="waterstory" autoplay={autoplay} loop>
      <ScreenLabel>
        <AdminProvider>
          <DetailProvider>
            <WorldLayer/>
            <OverlayLayer/>
            {showRail && <ChapterRail/>}
            <Narrator/>
            <StartControl/>
          </DetailProvider>
        </AdminProvider>
      </ScreenLabel>
    </Stage>
  );
}
window.WaterStoryApp = WaterStoryApp;
