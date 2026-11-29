/* ============================================================ the theater
   The race is flown over a chess board too: one great board of 8 × 8
   squares, 37 km each, laid over the whole ring with the course at its
   centre. Files a–h run west to east, ranks 1–8 south to north — White's
   side to the south, as on the sky board — and its edges are the edges of
   the race. Squares are named as in chess, and the eight ranks where the
   pieces stand at the start by the pieces themselves ("the White knight,
   B1"), so the copilot can send you to a square you can see. The game's
   own board, 15 km up, floats over B7. */
const TH = { e0: -66, s0: -38, sq: 37 };                                   // km: the board's north-west corner, and a square
const TH_U = TH.sq * KM, TH_X0 = TH.e0 * KM, TH_Z0 = TH.s0 * KM, TH_W = 8 * TH_U;
const BACK = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
const GLYPH = { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' };
function squareOf(p) {                                                     // the theater square under a point, or null off the board
  const f = Math.floor((p.x - TH_X0) / TH_U), r = 8 - Math.floor((p.z - TH_Z0) / TH_U);
  return f < 0 || f > 7 || r < 1 || r > 8 ? null : { f, r, name: 'ABCDEFGH'[f] + r };
}
function squareCentre(f, r) { return new THREE.Vector3(TH_X0 + (f + 0.5) * TH_U, 0, TH_Z0 + (8 - r + 0.5) * TH_U); }
function squareSay(q) {                                                    // how the copilot names a square
  if (!q) return 'the edge of the board';
  const side = q.r <= 2 ? 'White' : q.r >= 7 ? 'Black' : null;
  if (q.r === 1 || q.r === 8) return 'the ' + side + ' ' + BACK[q.f] + ', ' + q.name;
  if (q.r === 2 || q.r === 7) return side + '’s pawn ' + (q.f + 1) + ', ' + q.name;
  return q.name;
}
function squareLabel(q) {
  if (q.r === 1 || q.r === 8) return (q.r === 1 ? 'WHITE ' : 'BLACK ') + BACK[q.f].toUpperCase() + ' · ' + q.name;
  if (q.r === 2 || q.r === 7) return (q.r === 2 ? 'WHITE' : 'BLACK') + ' PAWN ' + (q.f + 1) + ' · ' + q.name;
  return q.name;
}
/* the names over the squares, seen from high up */
const TH_LABELS = [];
for (let f = 0; f < 8; f++) for (let r = 1; r <= 8; r++) {
  const q = { f, r, name: 'ABCDEFGH'[f] + r }, home = r <= 2 || r >= 7;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const piece = r === 1 || r === 8 ? BACK[f] : home ? 'pawn' : null;
  x.font = '600 44px ui-monospace, Menlo, monospace'; x.fillStyle = 'rgba(255,214,120,.95)';
  x.fillText((piece ? GLYPH[piece] + '︎ ' : '') + squareLabel(q), 256, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, opacity: 0 }));
  s.position.copy(squareCentre(f, r)).setY(60); s.renderOrder = 8; scene.add(s); TH_LABELS.push(s);
}
/* the edge of the board: a faint gold curtain, the race's boundary */
{
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,214,120,.55)'); g.addColorStop(0.25, 'rgba(255,214,120,.18)'); g.addColorStop(1, 'rgba(255,214,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  for (const [cx, cz, ry] of [[TH_X0 + TH_W / 2, TH_Z0, 0], [TH_X0 + TH_W / 2, TH_Z0 + TH_W, 0], [TH_X0, TH_Z0 + TH_W / 2, Math.PI / 2], [TH_X0 + TH_W, TH_Z0 + TH_W / 2, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(TH_W, 5000), m); w.position.set(cx, 2500, cz); w.rotation.y = ry; scene.add(w);
  }
}
/* the course, drawn on the ground as a glowing path: bright near you, gone
   a square or so away. Its width grows with your height, so it can be seen
   from high up as well as low. */
const courseU = { camPos: { value: new THREE.Vector3() }, reach: { value: 1.6 * TH_U } };
{
  const n = ROWS, pos = new Float32Array(n * 2 * 3), dir = new Float32Array(n * 2 * 3), side = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const k = i * 2 + s; pos.set([A[i].x, 2, A[i].z], k * 3); dir.set([N[i].x, 0, N[i].z], k * 3); side[k] = s ? 1 : -1; }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('nrm', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: courseU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 nrm; attribute float side; uniform vec3 camPos; varying float vS, vD;
      void main(){ float h = max(camPos.y, 30.0); vec3 p = position + nrm * side * (10.0 + h * 0.012); vS = side; vD = length(p.xz - camPos.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float reach; varying float vS, vD;
      void main(){ float a = (1.0 - vS * vS) * (1.0 - smoothstep(reach * 0.5, reach, vD)) * 0.75; gl_FragColor = vec4(vec3(1.0, 0.78, 0.36) * a, a); }` }));
  m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
}
/* the nearest point of the course, looked for over the whole ring now and then */
const NAV = { row: 0, d: 0, at: 0, sq: null, lastSq: '', calledAt: -99 };
function navUpdate() {
  if (clock - NAV.at < 0.4) return; NAV.at = clock;
  let bi = 0, bd = 1e18; for (let i = 0; i < ROWS; i += 3) { const d = (A[i].x - S.pos.x) ** 2 + (A[i].z - S.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  NAV.row = bi; NAV.d = Math.sqrt(bd); NAV.sq = squareOf(S.pos);
}
function clockOf(p) {                                                     // where a point is, as a clock face round the nose
  const want = Math.atan2(p.x - S.pos.x, -(p.z - S.pos.z));
  let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  const h = Math.round(d / (Math.PI / 6)); return ((h + 12) % 12 || 12) + ' o’clock';
}
