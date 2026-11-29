const PLATE_GLYPH = { king: '\u265A', queen: '\u265B', rook: '\u265C', bishop: '\u265D', knight: '\u265E' };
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
/* ==== the Moon Racer craft, as on Amenti's sky board (amenti.live v15/fleet.html, buildRacer): the caravel hull with
   its bow intake, twin exhausts and plasma, raked fins, lamps, neon edges, and in the air a gull's wings in place of the
   sail, the piece's mark worked into each in gold. Copied whole, so the two stay the same craft. */
// ---- (from fleet.html)
// The ships of the sky board are the Moon Racer fleet's own craft (moon-racer/index.html, buildShip): the Treasure Chess
// caravel with an intake in the bow, two exhausts at the stern, fins raked under the keel, thruster wash, navigation lamps
// and its large forms edged in neon. Built here at the fleet's scale (hull 10 units, as L), bow at -X as every ship here.
// Each side has its own accent, the drones' colours: White cyan, Black amber. The sail carries the piece and her name in
// gold thread (the Moon Racer banner, with the piece where the project's emblem was).
const RACER_NEON = { w: 0x35e6ff, b: 0xff8a2a, amenti: 0xffd23a, gannlab: 0x35e6ff, chess: 0xff2bd6, x: 0x7cff4f, amentilive: 0xff7a18 };   // the two sides, and the Moon Racer fleet's own five
const RACER = { mats: null, side: {} };
function racerGild(seed) {
  const W = 512, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  let n = seed || 7;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;

  const GOLD = '#d9b458', GOLD_HI = '#f7e3a4', GOLD_LO = '#8a6a22', SILVER = '#cfd6dc';

  /* the two rules the scrollwork runs between */
  for (const y of [16, H - 16]) {
    x.strokeStyle = GOLD; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke();
    x.strokeStyle = GOLD_HI; x.lineWidth = 1;
    x.beginPath(); x.moveTo(0, y - 1.5); x.lineTo(W, y - 1.5); x.stroke();
  }

  /* a repeating scroll: a wave with a curl at each crest, and a leaf below */
  const step = 64;
  for (let i = 0; i < W / step + 1; i++) {
    const ox = i * step, up = i % 2 === 0;
    const midY = H / 2;
    x.strokeStyle = GOLD; x.lineWidth = 3.4; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(ox, midY);
    x.bezierCurveTo(ox + step * 0.22, midY + (up ? -30 : 30),
                    ox + step * 0.62, midY + (up ? -34 : 34),
                    ox + step, midY);
    x.stroke();
    /* the curl */
    x.lineWidth = 2.4;
    x.beginPath();
    const cxp = ox + step * 0.5, cyp = midY + (up ? -26 : 26);
    x.arc(cxp, cyp, 9, up ? 0.5 : 3.6, up ? 4.6 : 7.7);
    x.stroke();
    /* silver inlaid in the eye of the curl */
    x.fillStyle = SILVER;
    x.beginPath(); x.arc(cxp, cyp, 3.4, 0, Math.PI * 2); x.fill();
    x.strokeStyle = GOLD_LO; x.lineWidth = 1;
    x.beginPath(); x.arc(cxp, cyp, 3.4, 0, Math.PI * 2); x.stroke();
    /* a small silver lozenge between scrolls */
    const lx = ox + step, ly = midY + (up ? 16 : -16);
    x.fillStyle = SILVER;
    x.beginPath();
    x.moveTo(lx, ly - 5); x.lineTo(lx + 4, ly); x.lineTo(lx, ly + 5); x.lineTo(lx - 4, ly);
    x.closePath(); x.fill();
    x.strokeStyle = GOLD; x.lineWidth = 1.2; x.stroke();
    /* a leaf off the stem */
    x.strokeStyle = GOLD; x.lineWidth = 2;
    x.beginPath();
    x.moveTo(ox + step * 0.5, midY + (up ? -6 : 6));
    x.quadraticCurveTo(ox + step * (0.5 + (rnd() - 0.5) * 0.3), midY + (up ? 14 : -14),
                       ox + step * 0.78, midY + (up ? 6 : -6));
    x.stroke();
  }

  /* a few loose studs, silver, along both rails */
  for (let i = 0; i < 26; i++) {
    x.fillStyle = i % 3 ? SILVER : GOLD_HI;
    const sx = (i + 0.5) * (W / 26);
    for (const sy of [16, H - 16]) { x.beginPath(); x.arc(sx, sy, 1.8, 0, Math.PI * 2); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function racerSail(cls, side, name, emblem) {
  const W = 512, H = 768, dark = side === 'b';
  const cloth = document.createElement('canvas'); cloth.width = W; cloth.height = H;
  const glow = document.createElement('canvas'); glow.width = W; glow.height = H;
  const x = cloth.getContext('2d'), e = glow.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  x.fillStyle = dark ? '#2a2326' : '#fbfaf6'; x.fillRect(0, 0, W, H);      // bleached canvas; Black's is dark
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,.05)'); g.addColorStop(0.35, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.09)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = dark ? 'rgba(255,240,220,.06)' : 'rgba(120,110,95,.10)'; x.lineWidth = 2;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 84 * i + 40); x.lineTo(W, 84 * i + 40); x.stroke(); }
  x.fillStyle = '#7a1f1f'; x.fillRect(0, 0, W, 28);                       // the red head
  function thread(draw) {
    for (const [ctx, shadow] of [[x, dark ? 'rgba(0,0,0,.6)' : 'rgba(70,50,14,.55)'], [e, null]]) {
      if (shadow) { ctx.save(); ctx.translate(0, 3); ctx.fillStyle = shadow; ctx.strokeStyle = shadow; draw(ctx); ctx.restore(); }
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0.00, '#8a6a1e'); grad.addColorStop(0.35, '#f0d071'); grad.addColorStop(0.52, '#fff3c4'); grad.addColorStop(0.70, '#e0b64c'); grad.addColorStop(1.00, '#9a7722');
      ctx.fillStyle = grad; ctx.strokeStyle = grad; draw(ctx);
    }
  }
  const glyph = emblem || PLATE_GLYPH[cls] || '', words = (name || '').toUpperCase().split(/\s+/).filter(Boolean);
  const lines = []; for (const w of words) { const l = lines[lines.length - 1]; if (l && (l + ' ' + w).length <= 11) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }
  thread(ctx => {
    ctx.textAlign = 'center';
    if (glyph) { ctx.font = '250px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", Georgia, serif'; ctx.fillText(glyph + '︎', W / 2, 330); }
    const fs = lines.length > 3 ? 38 : 50; ctx.font = '600 ' + fs + 'px ui-monospace, Menlo, monospace';
    const TRACK = 6, drawTracked = (text, cy) => {
      const chars = [...text], widths = chars.map(ch => ctx.measureText(ch).width);
      let total = widths.reduce((s, w) => s + w, 0) + TRACK * (chars.length - 1), k = Math.min(1, 420 / total);
      ctx.save(); ctx.translate(W / 2, cy); ctx.scale(k, 1); let cx = -total / 2; ctx.textAlign = 'left';
      chars.forEach((ch, i) => { ctx.fillText(ch, cx, 0); cx += widths[i] + TRACK; }); ctx.restore();
    };
    lines.slice(0, 4).forEach((l, i) => drawTracked(l, 452 + i * (fs + 14)));
    const M = 26; ctx.lineWidth = 6; ctx.strokeRect(M, M + 22, W - M * 2, H - M * 2 - 30);
    ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.strokeRect(M + 14, M + 36, W - (M + 14) * 2, H - (M + 14) * 2 - 30); ctx.setLineDash([]);
    ctx.lineWidth = 4; const cS = 34, x0 = M, y0 = M + 22, x1 = W - M, y1 = H - M - 8;
    for (const [px, py, sx, sy] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]) { ctx.beginPath(); ctx.moveTo(px + sx * cS, py + sy * 10); ctx.lineTo(px + sx * 10, py + sy * 10); ctx.lineTo(px + sx * 10, py + sy * cS); ctx.stroke(); }
  });
  const map = new THREE.CanvasTexture(cloth); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const emissive = new THREE.CanvasTexture(glow); emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}
function racerMats(side) {
  if (!RACER.mats) RACER.mats = {
    deck: new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.82, metalness: 0.04 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4af50, roughness: 0.35, metalness: 0.75 }),
    mast: new THREE.MeshStandardMaterial({ color: 0x2e2118, roughness: 0.9 }),
    window: new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 0.95 }),
    hull: new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.88, metalness: 0.05 }),
    room: new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.85, metalness: 0.04 }),
    lantern: new THREE.MeshBasicMaterial({ color: 0xfce8a0 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xc6ced6, roughness: 0.3, metalness: 0.85 }),
    nozzle: new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.38, metalness: 0.82 }),
    throat: new THREE.MeshBasicMaterial({ color: 0x0a0c0e }),
    fin: new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.42, metalness: 0.7, side: THREE.DoubleSide }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false }),
    wash: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })()
  };
  if (!RACER.side[side]) {
    const n = RACER_NEON[side], add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    RACER.side[side] = {
      core: new THREE.MeshBasicMaterial({ color: n, transparent: true, opacity: 0.9, fog: false }),
      plasma: new THREE.MeshBasicMaterial({ color: n, opacity: 0.32, side: THREE.DoubleSide, ...add }),
      hot: new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.22, side: THREE.DoubleSide, ...add }),
      lip: new THREE.MeshStandardMaterial({ color: 0xd4af50, roughness: 0.28, metalness: 0.85, emissive: new THREE.Color(n), emissiveIntensity: 0.6 }),
      intake: new THREE.MeshBasicMaterial({ color: n, opacity: 0.4, ...add }),
      strip: new THREE.MeshBasicMaterial({ color: n, opacity: 0.55, ...add }),
      neon: new THREE.LineBasicMaterial({ color: n, transparent: true, opacity: 0.9, depthWrite: false, fog: false }),
      neonGlow: new THREE.LineBasicMaterial({ color: n, transparent: true, opacity: 0.28, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })
    };
  }
  return { ...RACER.mats, ...RACER.side[side] };
}
/* a gull's wing, one side (zS = +1 starboard, -1 port), in the craft's own units: root at the deck edge, the inner panel
   rising to the elbow, the outer panel falling and sweeping back to a pointed tip. One surface, seen from both sides;
   uv runs root (u 0) to tip (u 1) and leading (v 1) to trailing edge (v 0), mirrored to port so the mark reads true from above */
function gullWing(L, W, H, zS) {
  const y0 = H * 0.95, z0 = W * 0.42;
  const LE = [[-L * 0.18, y0, z0], [-L * 0.06, y0 + L * 0.17, z0 + L * 0.42], [L * 0.13, y0 + L * 0.10, z0 + L * 0.78], [L * 0.50, y0 + L * 0.02, z0 + L * 1.10]];   // leading edge: root, elbow, outer, tip
  const TE = [[L * 0.27, y0, z0], [L * 0.21, y0 + L * 0.15, z0 + L * 0.42], [L * 0.35, y0 + L * 0.08, z0 + L * 0.78], [L * 0.53, y0 + L * 0.02, z0 + L * 1.09]];   // trailing edge
  const US = [0, 0.38, 0.7, 1], pos = [], uv = [], idx = [];
  for (let k = 0; k < 4; k++) for (const [E, v] of [[LE, 1], [TE, 0]]) { pos.push(E[k][0], E[k][1], E[k][2] * zS); uv.push(US[k], v); }
  for (let k = 0; k < 3; k++) { const a = k * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(...(zS > 0 ? [a, b, c, c, b, d] : [a, c, b, c, d, b])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function racerWing(cls, side, emblem) {   // the wing's membrane: dark, ribbed in gold, the piece's mark at the elbow
  const W = 512, H = 256, dark = side === 'b';
  const cloth = document.createElement('canvas'); cloth.width = W; cloth.height = H;
  const glow = document.createElement('canvas'); glow.width = W; glow.height = H;
  const x = cloth.getContext('2d'), e = glow.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, dark ? '#3a2c24' : '#e9e6dc'); g.addColorStop(1, dark ? '#211a18' : '#bdb8aa'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const gold = ctx => { const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8a6a1e'); gr.addColorStop(0.45, '#fff3c4'); gr.addColorStop(1, '#9a7722'); return gr; };
  for (const ctx of [x, e]) {
    ctx.strokeStyle = gold(ctx); ctx.lineWidth = 4;
    for (let k = 3; k < 9; k++) { ctx.beginPath(); ctx.moveTo(W * 0.36, H * 0.3); ctx.lineTo(k * W / 8, H - 6); ctx.stroke(); }   // the feathers' ribs, fanning from the elbow
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(W, 6); ctx.stroke();                          // the leading spar
    const glyph = emblem || PLATE_GLYPH[cls] || '';
    if (glyph) { ctx.save(); ctx.translate(W * 0.2, H * 0.55); ctx.rotate(-Math.PI / 2);
      ctx.font = '190px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (ctx === x) { ctx.fillStyle = dark ? 'rgba(0,0,0,.55)' : 'rgba(70,50,14,.5)'; ctx.fillText(glyph + '︎', 3, 3); }
      ctx.fillStyle = gold(ctx); ctx.fillText(glyph + '︎', 0, 0); ctx.restore(); }
  }
  const map = new THREE.CanvasTexture(cloth); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const emissive = new THREE.CanvasTexture(glow); emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}
function buildRacer(cls, side, name, emblem) {
  const M = racerMats(side), ship = new THREE.Group(), neonHue = RACER_NEON[side];
  const sailW = 5, sailH = sailW * 1.5, HULL_L = sailW * 2, HULL_W = sailW * 0.8, HULL_H = sailH * 0.32;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); ship.add(m); return m; };
  const taper = (length, beamTop, beamBot, height, lengthBot) => {
    const hL = length / 2, hLb = lengthBot / 2, hBt = beamTop / 2, hBb = beamBot / 2, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-hL, height, -hBt, hL, height, -hBt, hL, height, hBt, -hL, height, hBt, -hLb, 0, -hBb, hLb, 0, -hBb, hLb, 0, hBb, -hLb, 0, hBb]), 3));
    g.setIndex([0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,1,5, 0,5,4, 3,7,6, 3,6,2, 0,4,7, 0,7,3, 1,2,6, 1,6,5]); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(16), 2)); return g;
  };
  const big = [];
  big.push(add(taper(HULL_L, HULL_W, HULL_W * 0.5, HULL_H, HULL_L * 0.88), M.hull));
  const deckThk = HULL_H * 0.1, deckY = HULL_H * 1.05;
  big.push(add(new THREE.BoxGeometry(HULL_L * 0.95, deckThk, HULL_W * 0.94), M.deck, 0, deckY, 0));
  const railH = HULL_H * 0.3, railR = sailW * 0.012, bowX = -HULL_L * 0.46;
  for (const zS of [-1, 1]) {
    add(new THREE.BoxGeometry(HULL_L * 0.92, railR * 0.6, railR * 1.2), M.mast, 0, HULL_H + railH, zS * HULL_W * 0.46);
    for (let i = 0; i < 11; i++) add(new THREE.BoxGeometry(railR * 1.4, railH, railR * 1.4), M.mast, ((i + 0.5) / 11 - 0.5) * HULL_L * 0.92, HULL_H + railH / 2, zS * HULL_W * 0.46);
    add(new THREE.BoxGeometry(railR * 1.4, railH, railR * 1.4), M.mast, bowX, HULL_H + railH / 2, zS * HULL_W * 0.46);
  }
  add(new THREE.BoxGeometry(railR * 1.2, railR * 0.6, HULL_W * 0.92), M.mast, bowX, HULL_H + railH, 0);
  // the stateroom aft, its windows and lantern
  const roomD = HULL_L * 0.28, roomH = HULL_H * 1.05, roomW = HULL_W * 0.86, roomX = HULL_L / 2 - roomD / 2 + sailW * 0.02, roomY = HULL_H * 1.1 + roomH / 2;
  big.push(add(new THREE.BoxGeometry(roomD, roomH, roomW), M.room, roomX, roomY, 0));
  for (const z of [-0.28, 0, 0.28]) add(new THREE.BoxGeometry(roomD * 0.05, roomH * 0.3, roomW * 0.16), M.window, roomX + roomD / 2, roomY + roomH * 0.05, z * roomW);
  add(new THREE.SphereGeometry(sailW * 0.035, 10, 8), M.lantern, roomX + roomD * 0.3, roomY + roomH * 0.62, 0);
  // gold: the sheer band, a low stripe, the stateroom band and sill, the corner posts, brass rails
  const trimT = HULL_H * 0.06, trimW = HULL_W * 0.04, trimY = HULL_H - trimT * 0.5;
  for (const zS of [-1, 1]) {
    add(new THREE.BoxGeometry(HULL_L * 0.99, trimT, trimW), M.gold, 0, trimY, zS * (HULL_W / 2 + trimW * 0.3));
    add(new THREE.BoxGeometry(HULL_L * 0.9, trimT * 0.6, trimW * 0.8), M.gold, 0, HULL_H * 0.42, zS * (HULL_W / 2 + trimW * 0.2));
    add(new THREE.BoxGeometry(HULL_L * 0.94, HULL_H * 0.045, HULL_W * 0.03), M.silver, 0, HULL_H * 0.16, zS * HULL_W * 0.44);
    add(new THREE.BoxGeometry(HULL_L * 0.92, railR * 0.5, railR * 1.4), M.gold, 0, HULL_H + railH + railR * 0.5, zS * HULL_W * 0.46);
  }
  for (const xS of [-1, 1]) add(new THREE.BoxGeometry(trimW, trimT, HULL_W * 0.99), M.gold, xS * (HULL_L / 2 + trimW * 0.3), trimY, 0);
  add(new THREE.BoxGeometry(roomD * 1.02, trimT * 0.8, roomW * 1.02), M.gold, roomX, roomY + roomH / 2 - trimT, 0);
  add(new THREE.BoxGeometry(roomD * 1.02, trimT * 0.5, roomW * 1.02), M.gold, roomX, roomY - roomH / 2 + trimT, 0);
  for (const xS of [-1, 1]) for (const zS of [-1, 1]) add(new THREE.BoxGeometry(trimW * 1.4, trimT * 2.6, trimW * 1.4), M.gold, xS * HULL_L * 0.48, trimY, zS * HULL_W * 0.5);
  add(new THREE.BoxGeometry(railR * 1.4, railR * 0.5, HULL_W * 0.92), M.gold, bowX, HULL_H + railH + railR * 0.5, 0);
  // the gilding on both topsides and the transom
  const gild = new THREE.MeshStandardMaterial({ map: racerGild(1 + Math.floor(Math.random() * 99999)), transparent: true, roughness: 0.34, metalness: 0.65, emissive: 0x3a2c08, emissiveIntensity: 0.28, side: THREE.DoubleSide });
  for (const zS of [-1, 1]) { const p = add(new THREE.PlaneGeometry(HULL_L * 0.9, HULL_H * 0.66), gild, 0, HULL_H * 0.58, zS * (HULL_W / 2 + 0.04)); p.rotation.y = zS > 0 ? 0 : Math.PI; }
  { const t = add(new THREE.PlaneGeometry(HULL_W * 0.86, HULL_H * 0.6), gild, HULL_L / 2 + 0.04, HULL_H * 0.58, 0); t.rotation.y = Math.PI / 2; }
  // in the air the broad sail gives way to wings: a gull's, bent at the elbow, swept back to pointed tips. The piece's
  // mark is worked into each wing in gold thread, so from above (the board's own view) she is still known by it.
  // What is left of the rig is a short mast with its cap and pennant, carrying the king's and queen's glory.
  const mastH = sailH * 0.85, mastR = sailW * 0.04, mastX = sailW * 0.06, deckTop = HULL_H * 1.1;
  add(new THREE.CylinderGeometry(mastR * 0.7, mastR, mastH, 12), M.mast, mastX, deckTop + mastH / 2, 0);
  add(new THREE.SphereGeometry(mastR * 1.4, 8, 6), M.gold, mastX, deckTop + mastH, 0);
  add(new THREE.PlaneGeometry(sailW * 0.42, sailW * 0.1), new THREE.MeshStandardMaterial({ color: 0xc4202c, side: THREE.DoubleSide, roughness: 0.9 }), mastX + sailW * 0.21, deckTop + mastH - sailW * 0.1, 0).rotation.y = 0;
  const WT = racerWing(cls, side, emblem), wingMat = new THREE.MeshStandardMaterial({ map: WT.map, emissiveMap: WT.emissive, emissive: 0xffe8a8, emissiveIntensity: 0.9,
    color: 0xffffff, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide });
  for (const zS of [-1, 1]) { const w = new THREE.Mesh(gullWing(HULL_L, HULL_W, HULL_H, zS), wingMat); ship.add(w); big.push(w); }
  // the machinery: an intake in the bow, two exhausts at the stern, the plasma behind them
  const inR = HULL_W * 0.2;
  add(new THREE.CylinderGeometry(inR, inR * 0.82, HULL_L * 0.13, 18, 1, true), M.nozzle, bowX - HULL_L * 0.055, HULL_H * 0.66, 0).rotation.z = Math.PI / 2;
  add(new THREE.TorusGeometry(inR, inR * 0.12, 8, 20), M.lip, bowX - HULL_L * 0.12, HULL_H * 0.66, 0).rotation.y = Math.PI / 2;
  add(new THREE.CircleGeometry(inR * 0.84, 18), M.throat, bowX - HULL_L * 0.105, HULL_H * 0.66, 0).rotation.y = -Math.PI / 2;
  add(new THREE.CircleGeometry(inR * 0.95, 20), M.intake, bowX - HULL_L * 0.125, HULL_H * 0.66, 0).rotation.y = -Math.PI / 2;
  const exR = HULL_W * 0.15;
  for (const zS of [-1, 1]) {
    const can = add(new THREE.CylinderGeometry(exR * 0.86, exR, HULL_L * 0.17, 16, 1, true), M.nozzle, HULL_L * 0.52, HULL_H * 0.58, zS * HULL_W * 0.26); can.rotation.z = Math.PI / 2; can.rotation.y = zS * 0.09;
    add(new THREE.TorusGeometry(exR, exR * 0.1, 8, 18), M.gold, HULL_L * 0.6, HULL_H * 0.58, zS * HULL_W * 0.26).rotation.y = Math.PI / 2;
    add(new THREE.CircleGeometry(exR * 0.8, 16), M.core, HULL_L * 0.585, HULL_H * 0.58, zS * HULL_W * 0.26).rotation.y = Math.PI / 2;
    for (const [mat, rad, len] of [[M.plasma, exR * 0.78, HULL_L * 0.9], [M.hot, exR * 0.32, HULL_L * 0.5]]) {
      const cone = add(new THREE.ConeGeometry(rad, len, 14, 1, true), mat, HULL_L * 0.6 + len / 2, HULL_H * 0.58, zS * HULL_W * 0.26); cone.rotation.z = -Math.PI / 2;   // tip aft
    }
  }
  // fins raked down and outboard; a smaller pair forward
  for (const zS of [-1, 1]) {
    const f = add(new THREE.BoxGeometry(HULL_L * 0.3, HULL_H * 0.07, HULL_W * 0.52), M.fin, HULL_L * 0.28, -HULL_H * 0.26, zS * HULL_W * 0.42); f.rotation.z = -0.42; f.rotation.x = zS * 0.34;
    const f2 = add(new THREE.BoxGeometry(HULL_L * 0.16, HULL_H * 0.06, HULL_W * 0.34), M.fin, -HULL_L * 0.3, -HULL_H * 0.2, zS * HULL_W * 0.38); f2.rotation.z = -0.3; f2.rotation.x = zS * 0.3;
  }
  // deck lamps along each rail, and a lit strip under it
  for (const zS of [-1, 1]) {
    for (let i = 0; i < 7; i++) add(new THREE.SphereGeometry(railR * 0.9, 6, 5), M.lamp, ((i + 0.5) / 7 - 0.5) * HULL_L * 0.84, HULL_H + railH * 1.15, zS * HULL_W * 0.46);
    add(new THREE.BoxGeometry(HULL_L * 0.86, railR * 0.5, railR * 0.5), M.strip, 0, HULL_H + railH * 0.45, zS * HULL_W * 0.44);
  }
  // neon: the big forms edged in the side's colour, one line mesh per ship (and a fainter, wider pass for the bloom)
  const pts = [];
  for (const o of big) { o.updateMatrix(); const eg = new THREE.EdgesGeometry(o.geometry, 25).applyMatrix4(o.matrix); pts.push(eg.attributes.position.array); }
  const all = new Float32Array(pts.reduce((s, a) => s + a.length, 0)); let k = 0; for (const a of pts) { all.set(a, k); k += a.length; }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(all, 3));
  const ln = new THREE.LineSegments(lg, M.neon); ln.renderOrder = 4; ship.add(ln);
  const lh = new THREE.LineSegments(lg, M.neonGlow); lh.scale.setScalar(1.015); lh.renderOrder = 5; ship.add(lh);
  // sprites: navigation lamps and the thruster wash under the keel
  const lamp = (col, x, y, z, s, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.wash, color: col, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: op })); sp.position.set(x, y, z); sp.scale.setScalar(s); ship.add(sp); return sp; };
  lamp(0xff2b2b, 0, HULL_H * 0.72, -HULL_W * 0.5, 0.9, 0.85); lamp(0x2bff6a, 0, HULL_H * 0.72, HULL_W * 0.5, 0.9, 0.85); lamp(0xffffff, HULL_L * 0.5, HULL_H * 0.78, 0, 0.75, 0.85);
  const thrusters = [-0.26, 0.02, 0.3].map(dx => lamp(neonHue, dx * HULL_L, -HULL_H * 0.42, 0, HULL_W * 0.85, 0.8));
  ship.userData.racer = { thrusters, phase: Math.random() * 7 };
  ship.userData.sails = []; ship.userData.L = HULL_L; ship.userData.HB = HULL_W / 2;
  ship.userData.top = [mastX, deckTop + mastH];
  return ship;
}
/* in this stage: bow to -Z, a touch larger (12 units, as the stage's own craft), in the colour asked for */
const P2C = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight' };
function stageCraftCaravel(p, key, hue, emblem, ownHull) {
  if (!RACER_NEON[key]) RACER_NEON[key] = hue;
  const r = buildRacer(P2C[p] || 'queen', key, '', emblem || null);
  let hullMat = null;
  if (ownHull) r.traverse(o => { if (o.isMesh && o.material === RACER.mats.hull) { if (!hullMat) hullMat = o.material.clone(); o.material = hullMat; } });
  mergeShip(r);
  if (hullMat) r.traverse(o => { if (o.isMesh && o.material === hullMat) o.name = 'hull'; });
  r.rotation.y = -Math.PI / 2; r.scale.setScalar(1.2);
  const g = new THREE.Group(); g.add(r); g.userData.racer = r.userData.racer; return g;
}
