/* ==== THE TREASURE CHESS FLEET, for Moon Racer (16 Dec 2026).
   The ships of Amenti.live's Treasure Chess as the game builds them at sea (Amenti.live v15/fleet.html: the galleon,
   the five classes of CLASS_SPECS, the sails with their glyphs, the carved badges, the gunports, the king's and
   queen's glory, the foam), copied unchanged from the game between its own section banners so the two stay the same.
   Re-copy them from fleet.html when the game's ships change. No names: these are the board's ships, not anyone's yet.
   fleetKit(renderer) builds the kit once; ship(cls, side) gives a merged ship in ship units (about 10 long, bow at -X,
   waterline y = 0, beam along Z); FOAM is the broken white to lay round her waterline. */
import * as THREE from 'three';
export function fleetKit(renderer) {
const EMBED = true;   // as framed in game01 (V15): the royal glory over the king's and queen's mainmasts

// ---------------- TEXTURES (painted in code: planks, canvas) ----------------
function planksTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 32; r++) {               // 32 strakes, each with grain and butt joints
    const y = r * 16;
    x.fillStyle = 'rgba(60,40,20,' + (0.05 + Math.random() * 0.08) + ')'; x.fillRect(0, y, 512, 16);
    x.fillStyle = 'rgba(30,18,8,0.55)'; x.fillRect(0, y, 512, 1.4);
    for (let b = 0; b < 3; b++) { const bx = (Math.random() * 512) | 0; x.fillRect(bx, y, 1.2, 16); }
    for (let g = 0; g < 6; g++) { x.strokeStyle = 'rgba(50,30,15,0.12)'; x.beginPath(); const gy = y + 2 + Math.random() * 12; x.moveTo(0, gy); x.bezierCurveTo(170, gy + 2, 340, gy - 2, 512, gy + 1); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const SAIL_EDGE = '#d9ad4a';      // Black's gilt bolt-rope
// the cutters' mark: a small slim column with a ball over it, like a lower-case i (the pawn, simply)
function markI(x) {
  x.beginPath(); x.arc(0, -30, 13, 0, Math.PI * 2);
  const w = 9, t0 = -8, t1 = 46; x.moveTo(-w, t0 + w); x.arcTo(-w, t0, 0, t0, w); x.arcTo(w, t0, w, t0 + w, w);
  x.lineTo(w, t1); x.lineTo(-w, t1); x.closePath();
}
function canvasTex(base, seam, emblem, edge) {   // edge: a broad bolt-rope in this colour round the cloth (Black's gilt edge, so her sails show against a dark sea)
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { x.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.05 + ')'; x.fillRect(Math.random() * 256, Math.random() * 256, 1, 1); }
  x.fillStyle = seam;
  for (let i = 1; i < 8; i++) x.fillRect(i * 32, 0, 1.2, 256);           // vertical cloths
  for (const y of [0.18, 0.30, 0.42]) { x.fillRect(0, y * 256, 256, 2); for (let k = 6; k < 256; k += 12) x.fillRect(k, y * 256 + 2, 1, 5); }   // reef bands + points
  x.fillRect(0, 0, 256, 3); x.fillRect(0, 253, 256, 3); x.fillRect(0, 0, 3, 256); x.fillRect(253, 0, 3, 256);   // bolt-rope
  if (edge) { x.strokeStyle = edge; x.lineWidth = 14; x.strokeRect(7, 7, 242, 242); x.strokeStyle = 'rgba(255,236,180,0.55)'; x.lineWidth = 3; x.strokeRect(9, 9, 238, 238); }
  if (emblem) {   // the piece's own logo (the game's glyph), painted on the cloth; squeezed by the sail's width:height
    x.save(); x.translate(128, 136); x.scale(1 / emblem.aspect, 1);
    x.fillStyle = emblem.col; x.font = '500 250px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (emblem.mark === 'i') { markI(x); x.fill(); } else x.fillText(emblem.glyph, 0, 0); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (emblem) {   // the gilt: the logo's gold edge (and a gold logo's face), which catches the moon and the lanterns at night
    const g = document.createElement('canvas'); g.width = g.height = 256; const y = g.getContext('2d');
    y.translate(128, 136); y.scale(1 / emblem.aspect, 1); y.font = '500 250px serif'; y.textAlign = 'center'; y.textBaseline = 'middle';
    y.lineJoin = 'round'; y.strokeStyle = '#ffd77a'; y.lineWidth = 9;
    if (emblem.mark === 'i') { markI(y); y.lineWidth = 6; y.stroke(); if (emblem.gold) { y.fillStyle = 'rgba(255,214,120,0.6)'; y.fill(); } }
    else { y.strokeText(emblem.glyph, 0, 0); if (emblem.gold) { y.fillStyle = 'rgba(255,214,120,0.6)'; y.fillText(emblem.glyph, 0, 0); } }
    const gt = new THREE.CanvasTexture(g); gt.colorSpace = THREE.SRGBColorSpace; gt.userData.side = emblem.gold ? 'b' : 'w'; t.userData.gilt = gt;
  }
  return t;
}
// The gilt on the sails' logos: drawn over the cloth, brightening as night falls (stepSky sets GILT.k).
// The side to move gleams a little, day or night, slowly breathing; the side waiting dims (giltFrame, each frame).
const GILT = { k: 0, mats: { w: new Set(), b: new Set() }, turn: null, want: null, op: { w: 0, b: 0 } };
function giltOver(mesh) {
  const tx = mesh.material.map && mesh.material.map.userData.gilt; if (!tx) return;
  const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    opacity: GILT.k, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  const sd = tx.userData.side || 'w'; m.opacity = GILT.op[sd]; GILT.mats[sd].add(m);
  const o = new THREE.Mesh(mesh.geometry, m); o.userData.gilt = true; mesh.add(o);
}
function giltSet(k) { GILT.k = k; }
var sternName = null;     // set only while a named ship is built for the slip
function sternTex(trim, lit, rows, name) {
  rows = rows || 2;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#2a1c12'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = trim; x.lineWidth = 6; x.strokeRect(6, 6, 500, 244);
  const R = rows === 3 ? [[0, 22, 46], [1, 92, 46], [1, 166, 46]] : rows === 1 ? [[0, 70, 90]] : [[0, 34, 62], [1, 128, 58]];
  for (const [row, y0, h] of R) {
    const n = row ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const w = 54, gap = (500 - n * w) / (n + 1), wx = 6 + gap + i * (w + gap);
      const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, lit); g.addColorStop(1, '#7a4b1c');
      x.fillStyle = g; x.fillRect(wx, y0, w, h);
      x.strokeStyle = trim; x.lineWidth = 4; x.strokeRect(wx, y0, w, h);
      x.beginPath(); x.moveTo(wx + w / 2, y0); x.lineTo(wx + w / 2, y0 + h); x.moveTo(wx, y0 + h / 2); x.lineTo(wx + w, y0 + h / 2); x.lineWidth = 2; x.stroke();
    }
  }
  x.fillStyle = trim; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(20 + i * 18.8, 112, 4, 0, Math.PI * 2); x.fill(); }
  if (name) { x.fillStyle = '#1a120b'; x.fillRect(40, 214, 432, 34); x.fillStyle = trim; x.font = '600 26px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase().slice(0, 26), 256, 232); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const PLANKS = planksTex();
// ---------------- MUZZLES: the round mouth of each gun, seen in its port ----------------
const MUZ = { lip: new THREE.TorusGeometry(0.044, 0.0032, 5, 24), bore: new THREE.CircleGeometry(0.042, 16),
  lipMat: new THREE.MeshStandardMaterial({ color: 0x75757c, metalness: 0.75, roughness: 0.32 }),
  boreMat: new THREE.MeshBasicMaterial({ color: 0x030303, side: THREE.DoubleSide }) };
// Each class wears its own metal at the muzzle, polished to throw the light when the guns run out.
const RING_METAL = { king: 0xffc94a, queen: 0xeeece6, rook: 0xf4f6fa, bishop: 0x5f86c4, knight: 0xd08a52, pawn: 0xa9b0ba };
const METAL_ENV = (() => {     // a small painted studio of sky, horizon and sea, only for the polished rings
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#9fc3ea'); g.addColorStop(0.42, '#ffffff'); g.addColorStop(0.5, '#fff3d6'); g.addColorStop(0.53, '#5b7d93'); g.addColorStop(1, '#0c1820');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(70, 30, 16, 10, 0, 0, Math.PI * 2); x.fill();          // a sun to catch
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(t); pm.dispose(); return rt.texture;
})();
function ringMat(cls) {
  const col = RING_METAL[cls] || RING_METAL.rook;
  const m = new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.1, envMap: METAL_ENV, envMapIntensity: 1.8, emissive: col, emissiveIntensity: 0 });
  m.userData.role = 'gun'; m.userData.flash = true; return m;
}
function muzzle(ship, x, y, zEnd, sd, k, mat) {
  (ship.userData.muzzles || (ship.userData.muzzles = [])).push([x, y, zEnd, sd, k]);
  const lip = new THREE.Mesh(MUZ.lip, mat || MUZ.lipMat); lip.position.set(x, y, zEnd); lip.scale.setScalar(k); ship.add(lip);
  const bore = new THREE.Mesh(MUZ.bore, MUZ.boreMat); bore.position.set(x, y, zEnd + sd * 0.004); bore.scale.setScalar(k); if (sd < 0) bore.rotation.y = Math.PI; ship.add(bore);
}
// ---------------- GUNPORTS: shut at sea, opened only to take a piece ----------------
// Each part of a port carries a role on its material, so the merged ship still
// knows which mesh is the shut lid, which the open port and lid, which the guns.
function portRoles(port, lid, barrel, shut) { port.userData.role = 'open'; lid.userData.role = 'open'; barrel.userData.role = 'gun'; shut.userData.role = 'shut'; }
MUZ.lipMat.userData.role = 'gun'; MUZ.boreMat.userData.role = 'gun';
function portParts(ship) {
  const P = { open: [], gun: [], shut: [] };
  ship.traverse(o => { const r = o.isMesh && o.material && o.material.userData && o.material.userData.role; if (r) P[r].push(o); });
  return P;
}
const gunTweens = new Set();
function setGuns(ship, open, instant) {      // open: lids up, guns run out; closed: lids shut, guns housed
  const P = ship.userData.ports || (ship.userData.ports = portParts(ship));
  const merged = P.gun.length <= 3, rings = P.gun.filter(m => m.material.userData.flash);          // merged ships: one mesh per material, run out by stretching across the beam
  ship.userData.gunsOpen = open;
  if (!open) { P.open.concat(P.gun).forEach(m => m.visible = false); P.shut.forEach(m => m.visible = true); rings.forEach(m => m.material.emissiveIntensity = 0); return; }
  P.shut.forEach(m => m.visible = false); P.open.forEach(m => m.visible = true); P.gun.forEach(m => m.visible = true);
  if (instant || !merged) { P.gun.forEach(m => m.scale.z = 1); return; }
  const t0 = performance.now(); P.gun.forEach(m => m.scale.z = 0.78);
  gunTweens.add({ P, t0, rings });
}
// ---------------- THE NAME, CARVED ON THE QUARTER ----------------
// One panel each side, aft of the guns and low on the hull: about 25-30 ft of
// a first-rate's side. Same face for every ship. Dark ships: the letters burn
// white-hot gold out of a dark plank. Light ships: the letters are cut dark
// into a pale plank and shadow outward.
const NAME_FONT = fs => '600 ' + fs + 'px Georgia, "Times New Roman", serif', nameSpaced = n => n.toUpperCase().split('').join('\u200A');
function nameFrac(name) {            // the board is cut to the name: its share of the full 50 ft board
  const x = document.createElement('canvas').getContext('2d'); x.font = NAME_FONT(108);
  return Math.min(1, Math.max(0.3, (x.measureText(nameSpaced(name)).width + 96) / 1440));
}
function nameWindow(L, name) {       // a quarter-board under the rail, following the sheer, its after end fixed
  const full = Math.min(3.2, 0.4 * L), w = full * nameFrac(name || ''), t1 = 0.93, h = full / 9, off = 0.15;   // full ≈ 50 ft on a ship of the line
  return { t0: t1 - w / L, t1, h, off };
}
function nameInWindow(W, t, y, railY) { return W && t > W.t0 - 0.035 && t < W.t1 + 0.02 && y + 0.12 > railY(t) - W.off - W.h; }   // ports clear below the board stay
function nameTex(name, dark) {
  const cw = Math.round(1440 * nameFrac(name)), ch = 160, c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = cw; e.height = ch; const ex = e.getContext('2d');
  // the plank: soft-edged, with a little grain
  const g = x.createLinearGradient(0, 0, 0, ch);
  if (dark) { g.addColorStop(0, '#2a1d14'); g.addColorStop(0.5, '#1d140e'); g.addColorStop(1, '#130d09'); }
  else { g.addColorStop(0, '#e6d6b6'); g.addColorStop(0.5, '#d8c49e'); g.addColorStop(1, '#c4ab80'); }
  x.fillStyle = g; x.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 70; i++) { const yy = Math.random() * ch; x.strokeStyle = dark ? 'rgba(0,0,0,0.25)' : 'rgba(110,80,40,0.16)'; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(cw * 0.3, yy + 3, cw * 0.7, yy - 3, cw, yy + 1); x.stroke(); }
  x.strokeStyle = dark ? 'rgba(201,162,74,0.55)' : 'rgba(60,38,20,0.55)'; x.lineWidth = 3; x.strokeRect(10, 10, cw - 20, ch - 20);
  // the letters, fitted to the panel
  const txt = nameSpaced(name); let fs = 108;
  x.font = NAME_FONT(fs);
  const fit = (cw - 90) / x.measureText(txt).width; if (fit < 1) fs = Math.floor(fs * fit);
  const font = NAME_FONT(fs);
  for (const k of [x, ex]) { k.font = font; k.textAlign = 'left'; k.textBaseline = 'middle'; }
  const cx = 44, cy = ch / 2 + fs * 0.04;
  if (dark) {
    x.fillStyle = '#060403'; x.fillText(txt, cx, cy + 3);                       // the cut
    const lg = x.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2); lg.addColorStop(0, '#fff7dc'); lg.addColorStop(0.55, '#ffd27a'); lg.addColorStop(1, '#c98a2c');
    x.shadowColor = 'rgba(255,190,90,0.9)'; x.shadowBlur = 18; x.fillStyle = lg; x.fillText(txt, cx, cy); x.shadowBlur = 0;
    ex.fillStyle = '#000'; ex.fillRect(0, 0, cw, ch);
    ex.shadowColor = 'rgba(255,170,70,1)'; ex.shadowBlur = 22; ex.fillStyle = '#ffe9b0'; ex.fillText(txt, cx, cy);
    ex.shadowBlur = 0; ex.fillStyle = '#fffaf0'; ex.globalAlpha = 0.85; ex.fillText(txt, cx, cy - 1);
  } else {
    x.shadowColor = 'rgba(40,22,8,0.55)'; x.shadowBlur = 14; x.fillStyle = 'rgba(40,22,8,0.5)'; x.fillText(txt, cx, cy); x.shadowBlur = 0;   // the dark breathing out
    x.fillStyle = 'rgba(255,250,236,0.9)'; x.fillText(txt, cx, cy + 3);        // lower lip catches the light
    x.fillStyle = '#1e130b'; x.fillText(txt, cx, cy);                           // the cut
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillText(txt, cx, cy - 2);
  }
  // soft edges so the plank sinks into the hull
  x.globalCompositeOperation = 'destination-in';
  const fx = x.createLinearGradient(0, 0, cw, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.025, '#000'); fx.addColorStop(0.975, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = fx; x.fillRect(0, 0, cw, ch);
  x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  let et = null; if (dark) { et = new THREE.CanvasTexture(e); et.colorSpace = THREE.SRGBColorSpace; }
  return { map: t, emissiveMap: et };
}
// The piece carved on each quarter: a gilt cartouche on the hull aft of the last gunport, its emblem in raised relief
// (lit by the real light through a bump map), with a gilt overlay that gleams at night and on the side to move.
const BADGE = {};
function badgeTex(glyph, white) {
  const k = glyph + (white ? 'w' : 'b'); if (BADGE[k]) return BADGE[k];
  const Wd = 256, Ht = 300, mk = () => { const c = document.createElement('canvas'); c.width = Wd; c.height = Ht; return c; };
  const col = mk(), hgt = mk(), gl = mk(), x = col.getContext('2d'), h = hgt.getContext('2d'), g = gl.getContext('2d');
  const oval = (c, inset) => { c.beginPath(); c.ellipse(Wd / 2, Ht / 2, Wd / 2 - inset, Ht / 2 - inset, 0, 0, Math.PI * 2); };
  const field = white ? '#2b1d12' : '#3b0f0c', gold = '#d6a944', goldHi = '#ffe7a0', goldLo = '#7a5418';
  // colour: gilt rim with a rope of light and shade, sunk field, gilt emblem with shadow and highlight
  let gr = x.createLinearGradient(0, 0, Wd, Ht); gr.addColorStop(0, goldHi); gr.addColorStop(0.45, gold); gr.addColorStop(1, goldLo);
  oval(x, 2); x.fillStyle = gr; x.fill();
  oval(x, 24); x.fillStyle = field; x.fill();
  oval(x, 30); x.lineWidth = 3; x.strokeStyle = 'rgba(214,169,68,0.8)'; x.stroke();
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; x.beginPath(); x.arc(Wd / 2 + Math.cos(a) * (Wd / 2 - 13), Ht / 2 + Math.sin(a) * (Ht / 2 - 13), 4, 0, 7); x.fillStyle = i % 2 ? goldLo : goldHi; x.fill(); }
  x.font = '400 210px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillText(glyph, Wd / 2 + 7, Ht / 2 + 16);
  x.fillStyle = goldHi; x.fillText(glyph, Wd / 2 - 3, Ht / 2 + 6);
  x.fillStyle = gold; x.fillText(glyph, Wd / 2, Ht / 2 + 9);
  // height: rim raised, field sunk, emblem raised and softened at its edges
  h.fillStyle = '#000'; h.fillRect(0, 0, Wd, Ht);
  oval(h, 2); h.fillStyle = '#c8c8c8'; h.fill(); oval(h, 24); h.fillStyle = '#303030'; h.fill();
  h.filter = 'blur(3px)'; h.font = x.font; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = '#ffffff'; h.fillText(glyph, Wd / 2, Ht / 2 + 9); h.filter = 'none';
  // gilt: the parts that catch the light
  g.font = x.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,214,120,0.85)'; g.fillText(glyph, Wd / 2, Ht / 2 + 9);
  oval(g, 3); g.lineWidth = 14; g.strokeStyle = 'rgba(255,214,120,0.55)'; g.stroke();
  const T = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const map = T(col), bump = T(hgt), gilt = T(gl); map.colorSpace = gilt.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, transparent: true, alphaTest: 0.4, roughness: 0.42, metalness: 0.55,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
  const sd = white ? 'w' : 'b';
  const gm = new THREE.MeshBasicMaterial({ map: gilt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: GILT.op[sd], toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  GILT.mats[sd].add(gm);
  return BADGE[k] = { mat, gm };
}
function carveBadge(ship, glyph, white, L, surfaceZ, railY, tGuns, name, span) {   // span: [t0, t1] along her length, for a carving elsewhere than the quarter
  const T = badgeTex(glyph, white), t0 = span ? span[0] : tGuns + 0.035, t1 = span ? span[1] : 0.975, tc = (t0 + t1) / 2;
  let top = railY(tc) - 0.22;
  if (name) { const W = nameWindow(L, name); if (tc > W.t0 - 0.05) top = railY(tc) - W.off - W.h - 0.12; }   // under the quarter-board
  const H = Math.min(1.7, top - 0.08, (t1 - t0) * L * 1.15); if (H < 0.35) return;   // a low hull carries it down to the wale
  const Wd = H * 0.85, yc = top - H / 2, N = 10;
  for (const sd of [-1, 1]) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) for (let r = 0; r <= N; r++) {
      const t = tc + (i / N - 0.5) * Wd / L, y = yc + (r / N - 0.5) * H;
      pos.push(-L / 2 + t * L, y, sd * (surfaceZ(t, y) + 0.02)); uv.push(sd > 0 ? i / N : 1 - i / N, r / N);
    }
    for (let i = 0; i < N; i++) for (let r = 0; r < N; r++) { const a = i * (N + 1) + r, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, T.mat); m.renderOrder = 1; ship.add(m);
    const o = new THREE.Mesh(g, T.gm); o.renderOrder = 2; ship.add(o);
  }
}
function masthead(cls, side, top) {
  if (!top || !EMBED && !PIECES_ALWAYS) return null;
  if (!MAST_PIECES) {               // (Ian, 27 Nov 2026: the pieces on the trucks didn't work; the V12 royal glyphs read better)
    if (cls !== 'king' && cls !== 'queen') return null;
    const g = glory(cls); g.position.set(top[0], top[1] + 0.02, 0); g.userData.h = cls === 'king' ? 10 : 8.6; g.scale.setScalar(g.userData.h);   // V12's size for a square: the king's orb about a twenty-fifth of a square across the ring
    g.children.forEach(o => o.position.y = 0.3); return g;
  }
  const m = new THREE.Mesh(pieceGeo(cls), PIECE_MAT[side]);
  m.add(new THREE.Mesh(trimGeo(cls), TRIM_MAT));
  m.position.set(top[0], top[1] + 0.02, 0); m.userData.h = PIECE_H[cls] || 2.4; m.scale.setScalar(m.userData.h);
  return m;
}
// The royal glory, as V12 has it: a polished gold orb with a tilted Saturn ring, always over the king and the queen.
// Carried on the masthead piece, so it swells with it when the eye is far off.
const GLORY = {
  orb: new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1, roughness: 0.15, envMap: METAL_ENV, envMapIntensity: 2.5, emissive: 0x6a4a0c, emissiveIntensity: 0.25 }),
  ring: new THREE.MeshBasicMaterial({ color: 0xfff4cc, side: THREE.DoubleSide, transparent: true, opacity: 0.9, toneMapped: false }),
  geo: { king: [new THREE.SphereGeometry(0.13, 24, 16), new THREE.RingGeometry(0.19, 0.29, 48)], queen: [new THREE.SphereGeometry(0.11, 24, 16), new THREE.RingGeometry(0.16, 0.25, 48)] }
};
function glory(cls) {
  const g = new THREE.Group(), [og, rg] = GLORY.geo[cls];
  g.add(new THREE.Mesh(og, GLORY.orb));
  if (cls === 'king') { const r = new THREE.Mesh(rg, GLORY.ring); r.rotation.x = Math.PI / 2 - 0.18; g.add(r); }   // the ring is the king's alone (Ian, 27 Nov); tilted about 10 degrees off flat
  g.position.y = cls === 'king' ? 1.42 : 1.26; g.userData.glory = true;
  return g;
}
const PIECES_ALWAYS = true;
const MAST_PIECES = false;         // the carved chess pieces on the main trucks: retired; only the king and queen carry a glory
function carveName(ship, name, L, surfaceZ, railY, dark) {
  if (!name) return;
  const W = nameWindow(L, name), T = nameTex(name, dark), N = 40, R = 3;
  const mat = new THREE.MeshStandardMaterial({ map: T.map, transparent: true, alphaTest: 0.02, roughness: dark ? 0.45 : 0.7, metalness: dark ? 0.25 : 0,
    emissive: dark ? 0xffffff : 0x000000, emissiveMap: T.emissiveMap, emissiveIntensity: dark ? 1.25 : 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) for (let r = 0; r < R; r++) {
      const t = W.t0 + (W.t1 - W.t0) * i / N, v = r / (R - 1), y = railY(t) - W.off - W.h * (1 - v);
      pos.push(-L / 2 + t * L, y, sd * (surfaceZ(t, y) + 0.016)); uv.push(sd > 0 ? i / N : 1 - i / N, v);
    }
    for (let i = 0; i < N; i++) for (let r = 0; r < R - 1; r++) { const a = i * R + r, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; ship.add(m);
  }
}

// ---------------- THE GALLEON ----------------
// Ship units: length 10 along X with the BOW at -X (the game's convention),
// waterline at y = 0, beam along Z. Scaled onto a 40-unit square in the scene.
const L = 10, HB = 1.45;
const halfBeam = t => t < 0.35 ? HB * Math.pow(Math.sin(t / 0.35 * Math.PI / 2), 0.62)
                    : t < 0.74 ? HB : HB * (1 - 0.3 * Math.pow((t - 0.74) / 0.26, 1.5));
const railY = t => 1.15 + (t < 0.3 ? 0.62 * Math.pow(1 - t / 0.3, 2) : 0) + (t > 0.58 ? 1.25 * Math.pow((t - 0.58) / 0.42, 1.55) : 0);
const keelY = t => -1.05 + (t < 0.14 ? 1.25 * Math.pow(1 - t / 0.14, 2.2) : 0) + (t > 0.93 ? 0.3 * (t - 0.93) / 0.07 : 0);
const widthAt = s => s < 0.3 ? 0.86 + 0.14 * Math.sin(s / 0.3 * Math.PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((s - 0.3) / 0.7, 2.2)), 0.6);
function hullPoint(t, s, side) {            // s: 0 rail … 1 keel
  const top = railY(t), bot = keelY(t);
  const y = top + (bot - top) * Math.pow(s, 1.1);
  return new THREE.Vector3(-L / 2 + t * L, y, side * halfBeam(t) * widthAt(s));
}
function surfaceZ(t, y) {                 // hull half-breadth at height y (for fittings)
  const top = railY(t), bot = keelY(t); const sp = Math.min(1, Math.max(0, (top - y) / (top - bot)));
  return halfBeam(t) * widthAt(Math.pow(sp, 1 / 1.1));
}

function buildGalleon(side) {
  const white = side === 'w';
  const P = white
    ? { wood: 0x9b6b3d, band: 0xcfa648, wale: 0x1d1712, below: 0x5a3b28, trim: '#e2b84f', lit: '#ffd889', sail: '#efe5cf', seam: 'rgba(120,96,60,0.35)', flag: '#efe5cf', glyph: '#1d1712', rig: 0x2a2118 }
    : { wood: 0x523b2d, band: 0xb0362b, wale: 0x1a1410, below: 0x4a3122, trim: '#c9a24a', lit: '#ffc16b', sail: '#8c5639', seam: 'rgba(30,15,8,0.35)', flag: '#1c1814', glyph: '#c9a24a', rig: 0x16110d };
  const ship = new THREE.Group();

  // ---- hull: lofted from 48 stations × 25 points round each section ----
  const NS = 48, NP = 12, RING = NP * 2 + 1;
  const pos = [], col = [], uv = [], idx = [];
  const cW = new THREE.Color(P.wood), cB = new THREE.Color(P.band), cK = new THREE.Color(P.wale), cU = new THREE.Color(P.below);
  for (let i = 0; i <= NS; i++) {
    const t = i / NS;
    for (let j = 0; j < RING; j++) {
      const side_ = j < NP ? -1 : 1;
      const s = j < NP ? j / NP : (RING - 1 - j) / NP;
      const p = hullPoint(t, s, j === NP ? 0 : side_);
      pos.push(p.x, p.y, p.z);
      const fromRail = railY(t) - p.y;
      const c = p.y < 0.05 ? cU : fromRail < 0.12 ? cK : (fromRail > 0.38 && fromRail < 0.8) ? cB : (p.y < 0.38 ? cK : cW);
      col.push(c.r, c.g, c.b);
      uv.push(t * 3.2, j / (RING - 1) * 1.4);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < RING - 1; j++) {
    const a = i * RING + j, b = a + RING;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hg.setIndex(idx); hg.computeVertexNormals();
  const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: PLANKS, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide });
  ship.add(new THREE.Mesh(hg, hullMat));

  // ---- deck (a little below the rail; the hull shell above it is the bulwark) ----
  const dk = [], di = [];
  for (let i = 0; i <= NS; i++) { const t = i / NS, y = railY(t) - 0.24, z = halfBeam(t) * 0.86; dk.push(-L / 2 + t * L, y, -z, -L / 2 + t * L, y, z); }
  for (let i = 0; i < NS; i++) { const a = i * 2; di.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dk, 3)); dg.setIndex(di); dg.computeVertexNormals();
  const deckUV = []; for (let i = 0; i <= NS; i++) deckUV.push(i / NS * 6, 0, i / NS * 6, 1.2);
  dg.setAttribute('uv', new THREE.Float32BufferAttribute(deckUV, 2));
  ship.add(new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x7d5c3a, map: PLANKS, roughness: 0.92, side: THREE.DoubleSide })));

  // ---- transom + stern gallery ----
  const tz = halfBeam(1) * 0.86, ty0 = 0.35, ty1 = railY(1) - 0.08;
  const stern = new THREE.Mesh(new THREE.PlaneGeometry(tz * 2, ty1 - ty0), new THREE.MeshStandardMaterial({ map: sternTex(P.trim, P.lit, 2, sternName), roughness: 0.6, emissive: 0x3a2008, emissiveIntensity: 0.6 }));
  stern.position.set(L / 2 + 0.01, (ty0 + ty1) / 2, 0); stern.rotation.y = Math.PI / 2; ship.add(stern);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a93c, metalness: 0.85, roughness: 0.3 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  for (const z of [-tz * 0.75, 0, tz * 0.75]) {          // three stern lanterns
    const lan = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.32, 10), glowMat); lan.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 10), goldMat); cap.position.y = 0.25; lan.add(cap);
    lan.position.set(L / 2 - 0.05, railY(1) + 0.32, z); lan.scale.setScalar(z === 0 ? 1.4 : 1); ship.add(lan);
  }

  const NW = sternName ? nameWindow(L, sternName) : null;
  // ---- gunports: two tiers, lids open, dark mouths ----
  const portMat = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 1 });
  const lidMat = new THREE.MeshStandardMaterial({ color: P.band, roughness: 0.7 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0.6, roughness: 0.45 });
  const shutMat = new THREE.MeshStandardMaterial({ color: P.band, roughness: 0.7 }); portRoles(portMat, lidMat, barrelMat, shutMat); const ringM = ringMat('rook');
  const portGeo = new THREE.BoxGeometry(0.2, 0.18, 0.05), lidGeo = new THREE.BoxGeometry(0.22, 0.2, 0.03), barrelGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.34, 8);
  for (const [t0, t1, below] of [[0.24, 0.72, 0.58], [0.3, 0.66, 0.98]]) {
    for (let t = t0; t <= t1 + 1e-6; t += 0.055) {
      const y = railY(t) - below; if (y < 0.18 || nameInWindow(NW, t, y, railY)) continue;
      for (const sd of [-1, 1]) {
        const z = sd * (surfaceZ(t, y) + 0.012), x = -L / 2 + t * L;
        const port = new THREE.Mesh(portGeo, portMat); port.position.set(x, y, z); port.rotation.y = 0; ship.add(port);
        const shut = new THREE.Mesh(lidGeo, shutMat); shut.position.set(x, y, z + sd * 0.012); ship.add(shut);
        const lid = new THREE.Mesh(lidGeo, lidMat); lid.position.set(x, y + 0.18, z + sd * 0.06); lid.rotation.x = sd * -0.9; ship.add(lid);
        const gun = new THREE.Mesh(barrelGeo, barrelMat); gun.position.set(x, y, z + sd * 0.12); gun.rotation.x = Math.PI / 2; ship.add(gun); muzzle(ship, x, y, z + sd * 0.29, sd, 1, ringM);
      }
    }
  }
  // ---- bow: stem post, figurehead, bowsprit ----
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.8 });
  const bowX = -L / 2, bowTop = railY(0);
  const fig = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), goldMat); fig.position.set(bowX - 0.12, bowTop - 0.25, 0); ship.add(fig);
  const spritLen = 4.2, spritAng = 0.33;
  const sprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, spritLen, 10), woodDark);
  sprit.position.set(bowX - Math.cos(spritAng) * spritLen / 2 + 0.6, bowTop + Math.sin(spritAng) * spritLen / 2 - 0.25, 0);
  sprit.rotation.z = Math.PI / 2 - spritAng; ship.add(sprit);
  const spritTip = new THREE.Vector3(bowX - Math.cos(spritAng) * spritLen + 0.6, bowTop + Math.sin(spritAng) * spritLen - 0.25, 0);

  // ---- masts, tops, yards, sails ----
  // Canvas glows a little when lit from behind, so headsails never go black.
  const nightSail = m => { if (!white) (ship.userData.nightSails = ship.userData.nightSails || []).push(m); return m; };   // Black's tanned canvas glows up after dark (piecesFrame)
  const plainTx = canvasTex(P.sail, P.seam, null, white ? null : SAIL_EDGE);
  const sailMat = nightSail(new THREE.MeshStandardMaterial({ map: plainTx, roughness: 0.92, side: THREE.DoubleSide,
    emissive: white ? new THREE.Color(P.sail) : 0xffffff, emissiveIntensity: white ? 0.22 : 0.16, emissiveMap: white ? null : plainTx }));
  const emblemSail = aspect => { const tx = canvasTex(P.sail, P.seam, { glyph: '\u265C', col: P.glyph, aspect, gold: !white }, white ? null : SAIL_EDGE);   // the glow follows the paint, so the castle stays dark on white cloth
    return nightSail(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, roughness: 0.92, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: white ? 0.22 : 0.16 })); };
  const spars = new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 0.7 });
  const sails = [];   // for the wind animation
  function squareSail(x, yTop, yBot, wTop, wBot, belly, mat) {
    const g = new THREE.PlaneGeometry(1, 1, 12, 10); const a = g.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const u = a.getX(k) + 0.5, v = a.getY(k) + 0.5;           // v: 0 bottom … 1 top
      const w = wBot + (wTop - wBot) * v;
      const z = (u - 0.5) * w, y = yBot + (yTop - yBot) * v;
      const fill = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.08 + 0.84 * (1 - v * 0.85)));
      a.setXYZ(k, x - belly * fill, y, z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat || sailMat); m.userData.base = Float32Array.from(a.array); m.userData.belly = belly; ship.add(m); sails.push(m); if (mat) giltOver(m); return m;
  }
  const rigPts = [];
  const rig = (a, b) => rigPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const MASTS = [   // t along hull, height above deck, yard lengths (course, topsail, topgallant)
    { t: 0.22, H: 8.4, yards: [5.4, 4.0, 2.6] },
    { t: 0.47, H: 9.6, yards: [6.2, 4.6, 3.0], main: true },
    { t: 0.745, H: 6.8, yards: [0, 3.2, 2.1] }
  ];
  const mastTops = [];
  for (const M of MASTS) {
    const x = -L / 2 + M.t * L, deck = railY(M.t) - 0.24;
    const mast = new THREE.Group(); mast.position.set(x, deck, 0); mast.rotation.z = -0.045; ship.add(mast);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, M.H * 0.58, 10), spars); lower.position.y = M.H * 0.29; mast.add(lower);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 1.0), woodDark); top.position.y = M.H * 0.56; mast.add(top);
    const topm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, M.H * 0.32, 8), spars); topm.position.y = M.H * 0.71; mast.add(topm);
    const tg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, M.H * 0.18, 8), spars); tg.position.y = M.H * 0.92; mast.add(tg);
    const truck = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), goldMat); truck.position.y = M.H * 1.01; mast.add(truck);
    const yH = [M.H * 0.43, M.H * 0.69, M.H * 0.88];
    M.yards.forEach((len, k) => {
      if (!len) return;
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, len, 8), spars);
      yard.rotation.x = Math.PI / 2; yard.position.set(-0.12, yH[k], 0); mast.add(yard);
    });
    // Sails between yards (built in ship space; masts barely rake).
    const sx = x - 0.16;
    if (M.yards[0]) {
      const yTop = deck + yH[0] - 0.05, yBot = deck + M.H * 0.12, wTop = M.yards[0] * 0.92, wBot = M.yards[0] * 1.0;
      // The mainsail (main mast's course) carries the piece's logo: the rook's castle.
      const mat = M.main ? emblemSail((wTop + wBot) / 2 / (yTop - yBot)) : null;
      squareSail(sx, yTop, yBot, wTop, wBot, 0.55, mat);
    }
    squareSail(sx - 0.05, deck + yH[1] - 0.05, deck + yH[0] + 0.12, M.yards[1] * 0.92, (M.yards[0] || M.yards[1] * 1.25) * 0.9, 0.48);
    squareSail(sx - 0.1, deck + yH[2] - 0.05, deck + yH[1] + 0.1, M.yards[2] * 0.92, M.yards[1] * 0.88, 0.36);
    mastTops.push({ x, deck, H: M.H, t: M.t, topY: deck + M.H * 0.56, headY: deck + M.H });
    // shrouds: mast top → chain-plates on both rails
    for (const sd of [-1, 1]) for (let k = -2; k <= 1; k++) {
      const tt = M.t + k * 0.018; const xr = -L / 2 + tt * L, yr = railY(tt) - 0.05, zr = sd * halfBeam(tt) * 0.97;
      rig(new THREE.Vector3(x, deck + M.H * 0.56, sd * 0.45), new THREE.Vector3(xr, yr, zr));
    }
    // topmast shrouds to the top's edge
    for (const sd of [-1, 1]) rig(new THREE.Vector3(x, deck + M.H * 0.86, 0), new THREE.Vector3(x + 0.1, deck + M.H * 0.56, sd * 0.5));
  }
  // stays: each masthead forward to the next mast's foot / the bowsprit
  rig(new THREE.Vector3(mastTops[0].x, mastTops[0].headY, 0), spritTip);
  rig(new THREE.Vector3(mastTops[0].x, mastTops[0].topY, 0), new THREE.Vector3(bowX + 0.2, bowTop, 0));
  rig(new THREE.Vector3(mastTops[1].x, mastTops[1].headY, 0), new THREE.Vector3(mastTops[0].x, mastTops[0].topY + 0.6, 0));
  rig(new THREE.Vector3(mastTops[1].x, mastTops[1].topY, 0), new THREE.Vector3(mastTops[0].x + 0.3, mastTops[0].deck + 0.2, 0));
  rig(new THREE.Vector3(mastTops[2].x, mastTops[2].headY, 0), new THREE.Vector3(mastTops[1].x, mastTops[1].topY + 0.4, 0));
  // jibs: two triangles from the bowsprit to the foremast
  const jibs = [[0.62, 0.9], [0.45, 0.62]];
  for (const [hHead, at] of jibs) {
    const head = new THREE.Vector3(mastTops[0].x - 0.1, mastTops[0].deck + mastTops[0].H * hHead, 0);
    const tack = new THREE.Vector3().lerpVectors(new THREE.Vector3(bowX + 0.3, bowTop, 0), spritTip, at);
    const clew = new THREE.Vector3(mastTops[0].x - 1.0, mastTops[0].deck + 0.9, 0);
    const g = new THREE.BufferGeometry(); const N = 8, vv = [], ii = [];
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) {
      const wa = a / N, wb = b / N, wc = 1 - wa - wb;
      const p = new THREE.Vector3().addScaledVector(head, wa).addScaledVector(tack, wb).addScaledVector(clew, wc);
      p.z += 0.35 * Math.sin(Math.PI * Math.min(1, wa + wb)) * wc * 2.2;          // belly to leeward
      vv.push(p.x, p.y, p.z);
    }
    const id = (a, b) => { let k = 0; for (let q = 0; q < a; q++) k += N - q + 1; return k + b; };
    for (let a = 0; a < N; a++) for (let b = 0; b < N - a; b++) {
      ii.push(id(a, b), id(a + 1, b), id(a, b + 1));
      if (b < N - a - 1) ii.push(id(a + 1, b), id(a + 1, b + 1), id(a, b + 1));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3)); g.setIndex(ii); g.computeVertexNormals();
    ship.add(new THREE.Mesh(g, sailMat));
    rig(head, tack);
  }
  // spanker: fore-and-aft sail aft of the mizzen, on gaff and boom
  {
    const m = mastTops[2];
    const luffBot = new THREE.Vector3(m.x + 0.12, m.deck + 0.7, 0), luffTop = new THREE.Vector3(m.x + 0.12, m.deck + m.H * 0.55, 0);
    const peak = new THREE.Vector3(m.x + 2.5, m.deck + m.H * 0.66, 0), clew = new THREE.Vector3(m.x + 2.9, m.deck + 0.95, 0);
    const g = new THREE.PlaneGeometry(1, 1, 10, 10); const a = g.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const u = a.getX(k) + 0.5, v = a.getY(k) + 0.5;
      const bot = new THREE.Vector3().lerpVectors(luffBot, clew, u), top = new THREE.Vector3().lerpVectors(luffTop, peak, u);
      const p = new THREE.Vector3().lerpVectors(bot, top, v); p.z += 0.3 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      a.setXYZ(k, p.x, p.y, p.z);
    }
    g.computeVertexNormals(); ship.add(new THREE.Mesh(g, sailMat));
    const gaff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, luffTop.distanceTo(peak), 6), spars);
    gaff.position.copy(luffTop).lerp(peak, 0.5); gaff.lookAt(peak); gaff.rotateX(Math.PI / 2); ship.add(gaff);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, luffBot.distanceTo(clew), 6), spars);
    boom.position.copy(luffBot).lerp(clew, 0.5); boom.lookAt(clew); boom.rotateX(Math.PI / 2); ship.add(boom);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rigPts, 3));
  ship.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: P.rig })));
  carveName(ship, sternName, L, surfaceZ, railY, !white);
  carveBadge(ship, '\u265C', white, L, surfaceZ, railY, 0.735, sternName);
  carveBadge(ship, '\u265C', white, L, surfaceZ, railY, 0, null, [0.05, 0.21]);   // and on both bows, forward of the gunports, as a warship carried her emblem
  { const MM = MASTS.find(m => m.main), r = -0.045, h = MM.H * 1.01; ship.userData.top = [-L / 2 + MM.t * L - Math.sin(r) * h, railY(MM.t) - 0.24 + Math.cos(r) * h]; }
  ship.userData.sails = sails;
  return ship;
}

// ---------------- THE OTHER FIVE CLASSES ----------------
// Same construction as the galleon (lofted hull, masts, yards, canvas), driven by a spec per class.
// Bow at -X, waterline y = 0, beam along Z; L is the hull length in ship units (the galleon is 10).
// King: first-rate ship of the line · Queen: 74-gun ship of the line · Bishop: xebec (lateen, diagonal yards)
// Knight: bomb ketch (mortars that lob shells over other ships) · Pawn: armed cutter.
const CLASS_SPECS = {
  king:   { name: 'King · first-rate ship of the line', glyph: '♚', L: 13, HB: 1.85, free: 2.05, fc: [0.42, 0.26], qd: [1.45, 0.6, 1.45], draft: -1.3,
            guns: [[0.17, 0.8, 0.55], [0.15, 0.82, 1.08], [0.14, 0.84, 1.6]], galleries: 3, sprit: [5.6, 0.3], jibs: 2, spanker: true, standard: true, rail: 'gold',
            masts: [{ t: 0.2, H: 11.6, rig: 'square', yards: [7.2, 5.4, 3.6] }, { t: 0.46, H: 13.0, rig: 'square', yards: [8.3, 6.2, 4.1], main: true }, { t: 0.72, H: 9.6, rig: 'square', yards: [0, 4.3, 2.8] }] },
  queen:  { name: 'Queen · 74-gun ship of the line', glyph: '♛', L: 12.6, HB: 1.65, free: 1.55, fc: [0.22, 0.2], qd: [0.75, 0.66, 1.4], draft: -1.15,
            guns: [[0.15, 0.84, 0.52], [0.13, 0.86, 1.0]], galleries: 2, sprit: [5.4, 0.26], jibs: 3, spanker: true, chequer: true, rail: 'gold',
            masts: [{ t: 0.19, H: 12.0, rig: 'square', yards: [6.8, 5.2, 3.5, 2.2] }, { t: 0.46, H: 13.6, rig: 'square', yards: [7.8, 6.0, 4.0, 2.6], main: true }, { t: 0.73, H: 10.4, rig: 'square', yards: [0, 4.4, 3.0, 1.9] }] },
  bishop: { name: 'Bishop · xebec', glyph: '♝', L: 10.6, HB: 1.08, free: 0.8, fc: [0.28, 0.16], qd: [0.42, 0.78, 1.6], draft: -0.8, bowFull: 0.42, sternTaper: 0.45,
            guns: [[0.2, 0.8, 0.42]], oars: true, galleries: 1, sprit: [3.2, 0.22], jibs: 0, rail: 'band',
            masts: [{ t: 0.14, H: 7.4, rig: 'lateen', rake: 0.16 }, { t: 0.45, H: 8.6, rig: 'lateen', rake: 0.03, main: true }, { t: 0.8, H: 6.0, rig: 'lateen', rake: -0.05 }] },
  knight: { name: 'Knight · bomb ketch', glyph: '♞', L: 8.2, HB: 1.55, free: 1.15, fc: [0.12, 0.2], qd: [0.5, 0.7, 1.5], draft: -1.05, sternTaper: 0.22,
            guns: [[0.42, 0.78, 0.55]], galleries: 1, sprit: [3.8, 0.3], jibs: 2, spanker: true, mortars: [0.17, 0.33], rail: 'band',
            masts: [{ t: 0.52, H: 9.0, rig: 'square', yards: [5.4, 3.9, 2.6], main: true }, { t: 0.8, H: 6.2, rig: 'gaff' }] },
  pawn:   { name: 'Pawn · armed cutter', glyph: '♟', L: 6.6, HB: 1.08, free: 0.78, fc: [0.1, 0.2], qd: [0.12, 0.8, 1.5], draft: -0.95, sternTaper: 0.28,
            guns: [[0.3, 0.72, 0.36]], galleries: 0, sprit: [4.4, 0.04], jibs: 2, rail: 'band',
            masts: [{ t: 0.38, H: 9.2, rig: 'gaff', topsail: 3.6, main: true, boom: 1.25 }] }
};
function buildClass(cls, side) {
  const S = CLASS_SPECS[cls], white = side === 'w', L = S.L, HB = S.HB;
  const P = white
    ? { wood: 0x9b6b3d, band: 0xcfa648, wale: 0x1d1712, below: 0x5a3b28, trim: '#e2b84f', lit: '#ffd889', sail: '#efe5cf', seam: 'rgba(120,96,60,0.35)', glyph: '#1d1712', rig: 0x2a2118 }
    : { wood: 0x523b2d, band: 0xb0362b, wale: 0x1a1410, below: 0x4a3122, trim: '#c9a24a', lit: '#ffc16b', sail: '#8c5639', seam: 'rgba(30,15,8,0.35)', glyph: '#c9a24a', rig: 0x16110d };
  if (S.chequer) { P.band = white ? 0xd9b25a : 0xa8322a; P.wood = 0x16120f; }          // Nelson chequer: ochre strakes at the ports, black between
  const bowFull = S.bowFull || 0.35, st = S.sternTaper == null ? 0.3 : S.sternTaper;
  const halfBeam = t => t < bowFull ? HB * Math.pow(Math.sin(t / bowFull * Math.PI / 2), 0.62)
                      : t < 0.74 ? HB : HB * (1 - st * Math.pow((t - 0.74) / 0.26, 1.5));
  const railY = t => S.free + (t < S.fc[1] ? S.fc[0] * Math.pow(1 - t / S.fc[1], 2) : 0) + (t > S.qd[1] ? S.qd[0] * Math.pow((t - S.qd[1]) / (1 - S.qd[1]), S.qd[2]) : 0);
  const keelY = t => S.draft + (t < 0.14 ? (0.2 - S.draft) * Math.pow(1 - t / 0.14, 2.2) : 0) + (t > 0.93 ? 0.3 * (t - 0.93) / 0.07 : 0);
  const widthAt = s => s < 0.3 ? 0.86 + 0.14 * Math.sin(s / 0.3 * Math.PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((s - 0.3) / 0.7, 2.2)), 0.6);
  const hullPoint = (t, s, sd) => { const top = railY(t), bot = keelY(t); return new THREE.Vector3(-L / 2 + t * L, top + (bot - top) * Math.pow(s, 1.1), sd * halfBeam(t) * widthAt(s)); };
  const surfaceZ = (t, y) => { const top = railY(t), bot = keelY(t), sp = Math.min(1, Math.max(0, (top - y) / (top - bot))); return halfBeam(t) * widthAt(Math.pow(sp, 1 / 1.1)); };
  const ship = new THREE.Group();

  // ---- hull ----
  const NS = 56, NP = 12, RING = NP * 2 + 1, pos = [], col = [], uv = [], idx = [];
  const cW = new THREE.Color(P.wood), cB = new THREE.Color(P.band), cK = new THREE.Color(P.wale), cU = new THREE.Color(P.below), cG = new THREE.Color(S.rail === 'gold' ? 0xd2a54a : P.band);
  const tiers = S.guns.map(g => g[2]);
  for (let i = 0; i <= NS; i++) {
    const t = i / NS;
    for (let j = 0; j < RING; j++) {
      const sd = j < NP ? -1 : 1, s = j < NP ? j / NP : (RING - 1 - j) / NP, p = hullPoint(t, s, j === NP ? 0 : sd);
      pos.push(p.x, p.y, p.z);
      const fr = railY(t) - p.y; let c = cW;
      if (p.y < 0.05) c = cU;
      else if (fr < 0.12) c = cG;
      else if (S.chequer) c = tiers.some(b => Math.abs(fr - b) < 0.15) ? cB : cK;
      else { if (tiers.some((b, k) => k < tiers.length - 1 && Math.abs(fr - (b + tiers[k + 1]) / 2) < 0.07)) c = cK;
             if (fr > tiers[tiers.length - 1] + 0.22 && p.y < 0.45) c = cK;
             if (S.rail === 'band' && fr > 0.18 && fr < 0.32) c = cB; }
      col.push(c.r, c.g, c.b); uv.push(t * L * 0.32, j / (RING - 1) * 1.4);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < RING - 1; j++) { const a = i * RING + j, b = a + RING; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  ship.add(new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, map: PLANKS, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })));
  // deck
  const dk = [], di = [], duv = [];
  for (let i = 0; i <= NS; i++) { const t = i / NS, y = railY(t) - 0.24, z = halfBeam(t) * 0.86; dk.push(-L / 2 + t * L, y, -z, -L / 2 + t * L, y, z); duv.push(i / NS * 6, 0, i / NS * 6, 1.2); }
  for (let i = 0; i < NS; i++) { const a = i * 2; di.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dk, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(duv, 2)); dg.setIndex(di); dg.computeVertexNormals();
  ship.add(new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x7d5c3a, map: PLANKS, roughness: 0.92, side: THREE.DoubleSide })));
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a93c, metalness: 0.85, roughness: 0.3 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.8 });
  const spars = new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 0.7 });
  // stern
  const tz = halfBeam(1) * 0.86, ty0 = Math.max(0.3, S.free * 0.3), ty1 = railY(1) - 0.08;
  if (S.galleries) {
    const stern = new THREE.Mesh(new THREE.PlaneGeometry(tz * 2, ty1 - ty0), new THREE.MeshStandardMaterial({ map: sternTex(P.trim, P.lit, S.galleries, sternName), roughness: 0.6, emissive: 0x3a2008, emissiveIntensity: 0.6 }));
    stern.position.set(L / 2 + 0.01, (ty0 + ty1) / 2, 0); stern.rotation.y = Math.PI / 2; ship.add(stern);
    for (const z of S.galleries > 1 ? [-tz * 0.75, 0, tz * 0.75] : [0]) {
      const lan = new THREE.Group();
      lan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.32, 10), glowMat));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 10), goldMat); cap.position.y = 0.25; lan.add(cap);
      lan.position.set(L / 2 - 0.05, railY(1) + 0.32, z); lan.scale.setScalar(z === 0 ? 1.4 : 1); ship.add(lan);
    }
  }
  const NW = sternName ? nameWindow(L, sternName) : null;
  // gunports, lids, barrels
  const portMat = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 1 });
  const lidMat = new THREE.MeshStandardMaterial({ color: S.chequer ? 0x0f0c0a : P.band, roughness: 0.7 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0.6, roughness: 0.45 });
  const small = L < 9 ? 0.8 : 1;
  const shutMat = new THREE.MeshStandardMaterial({ color: S.chequer ? 0x0f0c0a : P.band, roughness: 0.7 }); portRoles(portMat, lidMat, barrelMat, shutMat); const ringM = ringMat(cls);
  const portGeo = new THREE.BoxGeometry(0.2 * small, 0.18 * small, 0.05), lidGeo = new THREE.BoxGeometry(0.22 * small, 0.2 * small, 0.03), barrelGeo = new THREE.CylinderGeometry(0.035 * small, 0.045 * small, 0.34 * small, 8);
  const step = 0.56 / L;
  for (const [t0, t1, below] of S.guns) {
    for (let t = t0; t <= t1 + 1e-6; t += step) {
      const y = railY(t) - below; if (y < 0.18 || nameInWindow(NW, t, y, railY)) continue;
      for (const sd of [-1, 1]) {
        const z = sd * (surfaceZ(t, y) + 0.012), x = -L / 2 + t * L;
        const port = new THREE.Mesh(portGeo, portMat); port.position.set(x, y, z); ship.add(port);
        const shut = new THREE.Mesh(lidGeo, shutMat); shut.position.set(x, y, z + sd * 0.012); ship.add(shut);
        const lid = new THREE.Mesh(lidGeo, lidMat); lid.position.set(x, y + 0.18 * small, z + sd * 0.06); lid.rotation.x = sd * -0.9; ship.add(lid);
        const gun = new THREE.Mesh(barrelGeo, barrelMat); gun.position.set(x, y, z + sd * 0.12); gun.rotation.x = Math.PI / 2; ship.add(gun); muzzle(ship, x, y, z + sd * (0.12 + 0.17 * small), sd, small, ringM);
      }
    }
  }
  if (S.oars) {   // a row of small oar ports low along the xebec's side
    const og = new THREE.BoxGeometry(0.1, 0.08, 0.04), oarMat = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 1 });
    for (let t = 0.24; t <= 0.76; t += 0.034) for (const sd of [-1, 1]) {
      const y = railY(t) - 0.68; if (y < 0.12 || nameInWindow(NW, t, y, railY)) continue;
      const m = new THREE.Mesh(og, oarMat); m.position.set(-L / 2 + t * L, y, sd * (surfaceZ(t, y) + 0.01)); ship.add(m);
    }
  }
  // bow: figurehead and bowsprit
  const bowX = -L / 2, bowTop = railY(0);
  const fig = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), goldMat); fig.position.set(bowX - 0.12, bowTop - 0.25, 0); ship.add(fig);
  const [spritLen, spritAng] = S.sprit;
  const sprit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, spritLen, 10), woodDark);
  sprit.position.set(bowX - Math.cos(spritAng) * spritLen / 2 + 0.6, bowTop + Math.sin(spritAng) * spritLen / 2 - 0.25, 0); sprit.rotation.z = Math.PI / 2 - spritAng; ship.add(sprit);
  const spritTip = new THREE.Vector3(bowX - Math.cos(spritAng) * spritLen + 0.6, bowTop + Math.sin(spritAng) * spritLen - 0.25, 0);

  // ---- canvas ----
  const nightSail = m => { if (!white) (ship.userData.nightSails = ship.userData.nightSails || []).push(m); return m; };   // Black's tanned canvas glows up after dark (piecesFrame)
  const plainTx = canvasTex(P.sail, P.seam, null, white ? null : SAIL_EDGE);
  const sailMat = nightSail(new THREE.MeshStandardMaterial({ map: plainTx, roughness: 0.92, side: THREE.DoubleSide, emissive: white ? new THREE.Color(P.sail) : 0xffffff, emissiveIntensity: white ? 0.22 : 0.16, emissiveMap: white ? null : plainTx }));
  const emblemSail = aspect => { const tx = canvasTex(P.sail, P.seam, { glyph: S.glyph, col: P.glyph, aspect, gold: !white, mark: cls === 'pawn' ? 'i' : null }, white ? null : SAIL_EDGE);
    return nightSail(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, roughness: 0.92, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: white ? 0.22 : 0.16 })); };
  const sails = [];
  function squareSail(x, yTop, yBot, wTop, wBot, belly, mat) {
    const g = new THREE.PlaneGeometry(1, 1, 12, 10), a = g.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const u = a.getX(k) + 0.5, v = a.getY(k) + 0.5, w = wBot + (wTop - wBot) * v;
      const fill = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.08 + 0.84 * (1 - v * 0.85)));
      a.setXYZ(k, x - belly * fill, yBot + (yTop - yBot) * v, (u - 0.5) * w);
    }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat || sailMat); ship.add(m); sails.push(m); if (mat) giltOver(m); return m;
  }
  // a four-cornered fore-and-aft sail (gaff sail, or a lateen as a quad whose top edge runs along its yard)
  function quadSail(bl, br, tl, tr, belly, mat) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 10), a = g.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const u = a.getX(k) + 0.5, v = a.getY(k) + 0.5;
      const p = new THREE.Vector3().lerpVectors(new THREE.Vector3().lerpVectors(bl, br, u), new THREE.Vector3().lerpVectors(tl, tr, u), v);
      p.z += belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); a.setXYZ(k, p.x, p.y, p.z);
    }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat || sailMat); ship.add(m); sails.push(m); if (mat) giltOver(m); return m;
  }
  function spar(a, b, r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, a.distanceTo(b), 6), spars); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(Math.PI / 2); ship.add(m); return m; }
  const rigPts = [], rig = (a, b) => rigPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const tops = [];
  for (const M of S.masts) {
    const x = -L / 2 + M.t * L, deck = railY(M.t) - 0.24;
    const mast = new THREE.Group(); mast.position.set(x, deck, 0); mast.rotation.z = M.rig === 'lateen' ? (M.rake || 0) : -0.045; ship.add(mast);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, M.H * 0.58, 10), spars); lower.position.y = M.H * 0.29; mast.add(lower);
    const truck = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), goldMat);
    const top = { x, deck, H: M.H, t: M.t, topY: deck + M.H * 0.56, headY: deck + M.H, rig: M.rig };
    if (M.rig === 'square') {
      const n = M.yards.length, yF = n === 4 ? [0.4, 0.62, 0.8, 0.94] : [0.43, 0.69, 0.88];
      const tp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 1.0), woodDark); tp.position.y = M.H * 0.56; mast.add(tp);
      const topm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, M.H * 0.32, 8), spars); topm.position.y = M.H * 0.71; mast.add(topm);
      const tg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, M.H * 0.2, 8), spars); tg.position.y = M.H * 0.92; mast.add(tg);
      truck.position.y = M.H * 1.02; mast.add(truck);
      const yH = yF.map(f => M.H * f);
      M.yards.forEach((len, k) => { if (!len) return; const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, len, 8), spars); yard.rotation.x = Math.PI / 2; yard.position.set(-0.12, yH[k], 0); mast.add(yard); });
      const sx = x - 0.16;
      if (M.yards[0]) {
        const yTop = deck + yH[0] - 0.05, yBot = deck + M.H * 0.12, wTop = M.yards[0] * 0.92, wBot = M.yards[0];
        squareSail(sx, yTop, yBot, wTop, wBot, 0.55, M.main ? emblemSail((wTop + wBot) / 2 / (yTop - yBot)) : null);
      }
      for (let k = 1; k < n; k++)
        squareSail(sx - 0.05 * k, deck + yH[k] - 0.05, deck + yH[k - 1] + 0.1, M.yards[k] * 0.92, (M.yards[k - 1] || M.yards[k] * 1.25) * 0.9, 0.5 - 0.06 * k);
      for (const sd of [-1, 1]) for (let k = -2; k <= 1; k++) {
        const tt = M.t + k * 0.018, xr = -L / 2 + tt * L;
        rig(new THREE.Vector3(x, deck + M.H * 0.56, sd * 0.45), new THREE.Vector3(xr, railY(tt) - 0.05, sd * halfBeam(tt) * 0.97));
      }
    } else if (M.rig === 'lateen') {
      truck.position.y = M.H * 0.9; mast.add(truck);
      // the long yard slants down forward and up aft, crossing the mast high up
      const Ly = M.H * 1.25, a = 0.52, hoist = new THREE.Vector3(x - (M.rake || 0) * M.H * 0.8, deck + M.H * 0.82, 0);
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const tack = hoist.clone().addScaledVector(dir, -0.36 * Ly), peak = hoist.clone().addScaledVector(dir, 0.64 * Ly);
      tack.y = Math.max(tack.y, deck + 0.5);
      const clew = new THREE.Vector3(hoist.x + Ly * 0.42, deck + 0.55, 0);
      spar(tack, peak, 0.05);
      const tl = tack.clone().lerp(peak, 0.18);
      quadSail(tack, clew, tl, peak, 0.45, M.main ? emblemSail(tack.distanceTo(clew) / tack.distanceTo(tl) * 0.55) : null);
      for (const sd of [-1, 1]) rig(new THREE.Vector3(x, deck + M.H * 0.8, 0), new THREE.Vector3(x + 0.3, railY(M.t) - 0.05, sd * halfBeam(M.t) * 0.97));
      top.headY = deck + M.H * 0.85;
    } else if (M.rig === 'gaff') {
      truck.position.y = M.H * 1.0; mast.add(truck);
      const topm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, M.H * 0.3, 8), spars); topm.position.y = M.H * 0.8; mast.add(topm);
      const throat = new THREE.Vector3(x + 0.1, deck + M.H * 0.6, 0), gl = M.H * 0.42 * (M.boom || 1);
      const peak = throat.clone().add(new THREE.Vector3(Math.cos(0.5) * gl, Math.sin(0.5) * gl, 0));
      const tackP = new THREE.Vector3(x + 0.1, deck + 0.55, 0), clew = new THREE.Vector3(x + 0.1 + M.H * 0.5 * (M.boom || 1), deck + 0.75, 0);
      quadSail(tackP, clew, throat, peak, 0.35, M.main ? emblemSail(tackP.distanceTo(clew) / tackP.distanceTo(throat)) : null);
      spar(throat, peak, 0.04); spar(tackP, clew, 0.045);
      if (M.topsail) {   // the cutter's square topsail above the gaff
        const y1 = deck + M.H * 0.97, y0 = deck + M.H * 0.7;
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, M.topsail * 0.75, 8), spars); yard.rotation.x = Math.PI / 2; yard.position.set(x - 0.12, y1, 0); ship.add(yard);
        const y2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, M.topsail, 8), spars); y2.rotation.x = Math.PI / 2; y2.position.set(x - 0.12, y0, 0); ship.add(y2);
        squareSail(x - 0.2, y1 - 0.03, y0 + 0.05, M.topsail * 0.7, M.topsail * 0.95, 0.35);
      }
      for (const sd of [-1, 1]) for (let k = -1; k <= 1; k++) {
        const tt = M.t + k * 0.02; rig(new THREE.Vector3(x, deck + M.H * 0.62, 0), new THREE.Vector3(-L / 2 + tt * L, railY(tt) - 0.05, sd * halfBeam(tt) * 0.97));
      }
      top.topY = deck + M.H * 0.6;
    }
    tops.push(top);
  }
  // stays and headsails, from the first mast that can carry them
  const fore = tops[0];
  rig(new THREE.Vector3(fore.x, fore.headY, 0), spritTip);
  for (let k = 1; k < tops.length; k++) rig(new THREE.Vector3(tops[k].x, tops[k].headY, 0), new THREE.Vector3(tops[k - 1].x, tops[k - 1].topY + 0.4, 0));
  function triSail(head, tack, clew, belly) {
    const g = new THREE.BufferGeometry(), N = 8, vv = [], ii = [];
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) {
      const wa = a / N, wb = b / N, wc = 1 - wa - wb;
      const p = new THREE.Vector3().addScaledVector(head, wa).addScaledVector(tack, wb).addScaledVector(clew, wc);
      p.z += belly * Math.sin(Math.PI * Math.min(1, wa + wb)) * wc * 2.2; vv.push(p.x, p.y, p.z);
    }
    const id = (a, b) => { let k = 0; for (let q = 0; q < a; q++) k += N - q + 1; return k + b; };
    for (let a = 0; a < N; a++) for (let b = 0; b < N - a; b++) { ii.push(id(a, b), id(a + 1, b), id(a, b + 1)); if (b < N - a - 1) ii.push(id(a + 1, b), id(a + 1, b + 1), id(a, b + 1)); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3)); g.setIndex(ii); g.computeVertexNormals(); ship.add(new THREE.Mesh(g, sailMat));
  }
  const jibHeads = [[0.62, 0.9], [0.45, 0.62], [0.78, 1.0]].slice(0, S.jibs);
  for (const [hHead, at] of jibHeads) {
    const head = new THREE.Vector3(fore.x - 0.1, fore.deck + fore.H * hHead, 0);
    const tack = new THREE.Vector3().lerpVectors(new THREE.Vector3(bowX + 0.3, bowTop, 0), spritTip, at);
    const clew = new THREE.Vector3(fore.x - Math.min(1.0, (fore.x - bowX) * 0.4), fore.deck + 0.9, 0);
    triSail(head, tack, clew, 0.35); rig(head, tack);
  }
  if (S.spanker) {   // fore-and-aft sail on the aftmost mast (unless that mast is already a gaff)
    const m = tops[tops.length - 1];
    if (m.rig !== 'gaff') {
      const lb = new THREE.Vector3(m.x + 0.12, m.deck + 0.7, 0), lt = new THREE.Vector3(m.x + 0.12, m.deck + m.H * 0.55, 0);
      const pk = new THREE.Vector3(m.x + L * 0.22, m.deck + m.H * 0.66, 0), cl = new THREE.Vector3(m.x + L * 0.26, m.deck + 0.95, 0);
      quadSail(lb, cl, lt, pk, 0.3); spar(lt, pk, 0.04); spar(lb, cl, 0.045);
    }
  }
  if (S.mortars) {   // the bomb ketch's two great mortars on revolving beds, cocked up over the bow
    const iron = new THREE.MeshStandardMaterial({ color: 0x232325, metalness: 0.7, roughness: 0.45 });
    for (const t of S.mortars) {
      const x = -L / 2 + t * L, y = railY(t) - 0.24;
      const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.18, 18), woodDark); bed.position.set(x, y + 0.09, 0); ship.add(bed);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.95, 14, 1, true), iron);
      tube.position.set(x - 0.18, y + 0.55, 0); tube.rotation.z = 0.75; ship.add(tube);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.29, 14), new THREE.MeshBasicMaterial({ color: 0x050505 }));
      mouth.position.set(x - 0.18 - Math.sin(0.75) * 0.48, y + 0.55 + Math.cos(0.75) * 0.48, 0); mouth.rotation.set(0, -Math.PI / 2, 0); mouth.rotateX(-0.75); ship.add(mouth);
      const breech = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), iron); breech.position.set(x - 0.18 + Math.sin(0.75) * 0.42, y + 0.55 - Math.cos(0.75) * 0.42, 0); ship.add(breech);
    }
  }
  if (S.standard) {  // a royal standard at the main masthead (an invented quartering, not a real coat of arms)
    const main = tops.find((_, k) => S.masts[k].main) || tops[0];
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x2 = c.getContext('2d');
    const q = white ? ['#b3262a', '#e2b84f', '#1f3f8a', '#e2b84f'] : ['#1a1a1a', '#c9a24a', '#5a1414', '#c9a24a'];
    x2.fillStyle = q[0]; x2.fillRect(0, 0, 64, 40); x2.fillStyle = q[1]; x2.fillRect(64, 0, 64, 40); x2.fillStyle = q[2]; x2.fillRect(64, 40, 64, 40); x2.fillStyle = q[3]; x2.fillRect(0, 40, 64, 40);
    x2.fillStyle = white ? '#1d1712' : '#e2b84f'; x2.font = '600 46px serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(S.glyph, 64, 42);
    const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.2), new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(main.x + 1.0, main.headY + 0.75, 0); ship.add(flag);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rigPts, 3));
  ship.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: P.rig })));
  carveName(ship, sternName, L, surfaceZ, railY, !white);
  if (cls !== 'pawn') carveBadge(ship, S.glyph, white, L, surfaceZ, railY, Math.max(...S.guns.map(g => g[1])), sternName);
  if (cls === 'knight' || cls === 'bishop') carveBadge(ship, S.glyph, white, L, surfaceZ, railY, 0, null, [0.05, Math.min(0.26, Math.min(...S.guns.map(g => g[0])) - 0.03)]);   // the piece carved on both bows
  { const MM = S.masts.find(m => m.main) || S.masts[0], r = MM.rig === 'lateen' ? (MM.rake || 0) : -0.045, h = MM.H * (MM.rig === 'square' ? 1.02 : MM.rig === 'lateen' ? 0.9 : 1.0);
    ship.userData.top = [-L / 2 + MM.t * L - Math.sin(r) * h, railY(MM.t) - 0.24 + Math.cos(r) * h]; }
  ship.userData.sails = sails; ship.userData.L = L; ship.userData.HB = HB;
  return ship;
}

// ---------------- FOAM: the water the hull pushes aside ----------------
// A ring of broken white round the waterline, heaviest at the bow and in
// the wake. Painted once; it rides the swell under each ship and works
// harder as the sea gets up.
function foamTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) {
    const a = Math.random() * Math.PI * 2;
    const bow = Math.max(0, -Math.cos(a));            // bow at the canvas's left (local -X)
    const r = 1 + (Math.random() - 0.3) * (0.10 + bow * 0.12);
    const px = 256 + Math.cos(a) * 200 * r, py = 128 + Math.sin(a) * 74 * r;
    x.fillStyle = 'rgba(255,255,255,' + (0.10 + Math.random() * 0.25 + bow * 0.25) + ')';
    x.beginPath(); x.arc(px, py, 1.5 + Math.random() * (3 + bow * 4), 0, Math.PI * 2); x.fill();
  }
  for (let i = 0; i < 900; i++) {                      // the wake streaming from the stern (right)
    const t = Math.random(), px = 452 + t * 58, py = 128 + (Math.random() - 0.5) * (40 + t * 60);
    x.fillStyle = 'rgba(255,255,255,' + (0.25 * (1 - t)) + ')';
    x.beginPath(); x.arc(px, py, 1.5 + Math.random() * 3, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const FOAM = foamTex();
const SCALE = 3.5;                         // 10 ship units → 35 world units, inside a 40-unit square
// Joins geometries that share a material into one, keeping their indices: a box is 24 corners, not 36, and the
// graphics chip transforms each shared corner once. (Older Macs pay for every corner, so this matters there.)
function joinGeos(gs) {
  const hasC = !!gs[0].attributes.color;
  let nv = 0, ni = 0;
  for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = hasC ? new Float32Array(nv * 3) : null;
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, k = 0;
  for (const g of gs) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2); if (C && g.attributes.color) C.set(g.attributes.color.array, v * 3);
    if (g.index) { const ix = g.index.array; for (let j = 0; j < ix.length; j++) I[k++] = ix[j] + v; }
    else for (let j = 0; j < c; j++) I[k++] = j + v;
    v += c; g.dispose();
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(P, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); mg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (C) mg.setAttribute('color', new THREE.BufferAttribute(C, 3));
  mg.setIndex(new THREE.BufferAttribute(I, 1)); mg.computeBoundingSphere(); return mg;
}
function mergeShip(root) {
  (root.userData.sails || []).forEach(m => { m.material.userData.sail = true; });
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), gone = [];
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const g = o.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + (g.attributes.color ? ':c' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, gs: [], order: o.renderOrder }); buckets.get(key).gs.push(g); gone.push(o);
  });
  gone.forEach(o => o.parent.remove(o));
  for (const { mat, gs, order } of buckets.values()) { const m = new THREE.Mesh(joinGeos(gs), mat); m.renderOrder = order; root.add(m); }
  return root;
}
function ship(cls, side) { const g = mergeShip(cls === 'rook' ? buildGalleon(side) : buildClass(cls, side)); const piece = masthead(cls, side, g.userData.top); if (piece) g.add(piece); setGuns(g, false); return g; }
return { ship, FOAM, SCALE, GILT, giltSet, GLORY };
}
