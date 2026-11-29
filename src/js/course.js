/* ================================================================ the ring
   The Cape ring, [lat, lon]: off the Cape from the board, south down the
   coast to Fort Pierce, inland over the farms to Lake Okeechobee, out at
   Jupiter Inlet, across the Gulf Stream to Grand Bahama, north to Walker's
   Cay and home over the open Atlantic — about 790 km, never more than
   300 km from the board. Named gates are real places. */
const RING = [
  [28.50, -80.45, 'THE BOARD'], [28.43, -80.53], [28.405, -80.585, 'PORT CANAVERAL'], [28.25, -80.585], [28.05, -80.535],
  [27.861, -80.446, 'SEBASTIAN INLET'], [27.66, -80.355], [27.472, -80.288, 'FORT PIERCE INLET'], [27.40, -80.42], [27.31, -80.66],
  [27.245, -80.830, 'OKEECHOBEE'], [27.08, -80.86], [26.93, -80.80, 'LAKE OKEECHOBEE'], [26.985, -80.62, 'PORT MAYACA'], [26.96, -80.35],
  [26.945, -80.068, 'JUPITER INLET'], [26.88, -79.60, 'GULF STREAM'], [26.70, -78.985, 'WEST END'], [26.51, -78.70, 'FREEPORT'],
  [26.62, -78.48], [26.86, -78.42], [27.262, -78.400, "WALKER'S CAY"], [27.62, -78.95], [27.95, -79.50, 'OPEN ATLANTIC'],
  [28.25, -80.00], [28.44, -80.33, 'HOME STRETCH'], [28.50, -80.45]
];

/* ================================================================== scale */
const KM = 1000 / 4.85;          // units per kilometre: one unit ≈ 4.85 m, as in every stage
const LAT0 = 28.50, LON0 = -80.45, COS0 = Math.cos(27.6 * Math.PI / 180);   // the board is the origin
const toXZ = (lat, lon) => new THREE.Vector3((lon - LON0) * 111.32 * COS0 * KM, 0, -(lat - LAT0) * 110.57 * KM);
const STEP = 40;                 // units between rows along the course (~190 m)
const RIVER_W = 1e9;             // (no banks out here: the water is wherever the map says)
const M_PER_UNIT = 4.85;
const BOARD_Y = 15240 / M_PER_UNIT;   // the chess board, 15.24 km up
const SQ = 150 / M_PER_UNIT;          // one square, 150 m

/* ------------------------------------------------------------- noise */
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/* ============================================================ the course
   The ring as a smooth curve, sampled every STEP units. Out here the land
   is flat and drawn as tiles, so the course needs no banks: it is simply
   the line the gates, the pathfinder and the rivals follow. */
const courseCurve = new THREE.CatmullRomCurve3(RING.map(([la, lo]) => toXZ(la, lo)), false, 'centripetal');
const LEN = courseCurve.getLength();
const ROWS = Math.floor(LEN / STEP);
const A = courseCurve.getSpacedPoints(ROWS - 1);
const T = [], N = [], TURN = new Float32Array(ROWS);
for (let i = 0; i < ROWS; i++) {
  const t = A[Math.min(ROWS - 1, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize();
  T.push(t); N.push(new THREE.Vector3(-t.z, 0, t.x));
}
for (let i = 0; i < ROWS; i++) {   // how hard the course turns here (radians per km), looked at over ~2 km
  const a = T[Math.max(0, i - 5)], b = T[Math.min(ROWS - 1, i + 5)];
  TURN[i] = Math.acos(Math.min(1, a.dot(b))) / (10 * STEP / KM);
}
const riverAt = (i) => A[Math.max(0, Math.min(ROWS - 1, i))].clone();
console.log('[moon-racer] the Cape ring: ' + (LEN / KM).toFixed(0) + ' km as ' + ROWS + ' rows');

/* ============================================================ the pack
   The stage pack, beside this page: Sentinel-2 cloudless imagery (EOX,
   Copenicus data 2016, CC BY 4.0) in tiles 51.2 km square, 50 m a pixel,
   packed four across into atlases; a water map (red: water, green: deep
   sea) over the whole ring at 150 m; and an 800 km picture for the far
   ground. Open water far from shore is drawn by the shader as one sea. */
const PACK = {
  TK: 51.2, atlases: [['cape-atlas-0.jpg', 4096, 4096], ['cape-atlas-1.jpg', 4096, 1024]],
  tiles: [[-2,2,0,0,0],[-2,3,0,1,0],[-1,-1,0,2,0],[-1,0,0,3,0],[-1,1,0,0,1],[-1,2,0,1,1],[-1,3,0,2,1],[0,-1,0,3,1],[0,0,0,0,2],[0,1,0,1,2],
          [0,2,0,2,2],[0,3,0,3,2],[2,3,0,0,3],[3,2,0,1,3],[3,3,0,2,3],[3,4,0,3,3],[4,2,1,0,0],[4,3,1,1,0],[4,4,1,2,0]],   // [i, j, atlas, column, row]: tile i,j covers km east i·TK…, south j·TK…
  mask: { file: 'cape-mask.png', e0: -66, s0: -25, e1: 230, s1: 246 },
  far: { file: 'cape-far.jpg', aux: 'cape-far-aux.png', span: 800 }
};
const loadingEl = document.getElementById('msg');
loadingEl.textContent = 'LOADING THE CAPE'; loadingEl.classList.add('on');
const LIVE = 'https://ianingram.github.io/moon-racer/';
function loadImg(src) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => {
      if (im.dataset.tried) { no(new Error('could not load ' + src + ' here or from the live site')); return; }
      im.dataset.tried = '1';
      console.log('[moon-racer] ' + src + ' not beside this page — using the live site\'s copy');
      im.crossOrigin = 'anonymous'; im.src = LIVE + src;
    };
    im.src = src;
  });
}
const [maskImg, farImg, farAuxImg, ...atlasImgs] = await Promise.all([loadImg(PACK.mask.file), loadImg(PACK.far.file), loadImg(PACK.far.aux), ...PACK.atlases.map(a => loadImg(a[0]))]);
/* the water map, read back for the craft: is there water under it? */
const MASK = (() => {
  const c = document.createElement('canvas'); c.width = maskImg.width; c.height = maskImg.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(maskImg, 0, 0);
  return { w: c.width, h: c.height, px: x.getImageData(0, 0, c.width, c.height).data };
})();
function waterAt(p) {              // 0..1, from the map; open ocean past its edge
  const e = p.x / KM, s = p.z / KM, m = PACK.mask;
  const gx = (e - m.e0) / (m.e1 - m.e0) * MASK.w, gy = (s - m.s0) / (m.s1 - m.s0) * MASK.h;
  if (gx < 0 || gy < 0 || gx >= MASK.w || gy >= MASK.h) return 1;
  return MASK.px[((gy | 0) * MASK.w + (gx | 0)) * 4] / 255;
}
console.log('[moon-racer] stage pack: ' + PACK.tiles.length + ' tiles, water map ' + MASK.w + '×' + MASK.h);

/* THE DECK: 500 ft over the water, as everywhere: the intakes draw at full rate up to ~600 ft, fading to nothing by 1,500 ft */
const DECK = 152 / 4.85;
function height() { return 0; }    // Florida is flat: the water and the land are both at the deck's floor
function locateRow(p) { let bi = 0, bd = 1e18; for (let i = 0; i < ROWS; i += 2) { const d = A[i].distanceToSquared(p); if (d < bd) { bd = d; bi = i; } } return bi; }
