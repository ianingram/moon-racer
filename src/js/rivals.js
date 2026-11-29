/* ============================================================ the rivals
   You race the other side's pieces still on the board (pawns stay home).
   Each flies under its own figure's name and the way its piece moves:
     QUEEN   the fastest and the cleanest line;
     ROOK    strong in the straights, slow through the turns;
     BISHOP  cuts the corners, a little reckless;
     KNIGHT  jumps: floods and leaps on the open water, now and then;
     KING    steady, never pushes.
   They lift off their own squares, dive to the deck, fly the ring through
   the gates and climb home to land where they started. The order they land
   in, and you, is the result. Opened on its own the stage races the Moon
   Racer fleet's five. */
const DIVE_ROWS = 300;   // ~12 km of course to come down 15 km
const STYLE = {   // cruise speed (units a second), how much a turn slows it, corner-cutting (units in at a bend), jumps
  q: { v: 322, turn: 0.10, cut: 120 }, r: { v: 312, turn: 0.55, cut: 0 }, b: { v: 304, turn: 0.20, cut: 380 },
  n: { v: 292, turn: 0.25, cut: 60, jump: true }, k: { v: 282, turn: 0.15, cut: 0 }
};
function labelSprite(text, hue) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
  x.font = '600 40px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(6,10,16,.6)'; const w = Math.min(500, x.measureText(text).width + 40); x.fillRect(256 - w / 2, 18, w, 60);
  x.fillStyle = '#' + new THREE.Color(hue).getHexString(); x.fillText(text, 256, 49);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  s.scale.set(40, 7.5, 1); s.renderOrder = 9; return s;
}
const RIVALS = FIELD.map((r, k) => {
  const m = stageCraft(r.p, r.key, r.hue, r.emblem, false), label = labelSprite((r.n || PIECE_NAME[r.p]).toUpperCase() + ' · ' + (PIECE_NAME[r.p] || '').toUpperCase(), r.hue);
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(r.hue).multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.add(beacon); m.userData.beacon = beacon;   // so she can be found from far off
  label.position.y = 14; m.add(label); scene.add(m);
  return Object.assign({}, r, { mesh: m, label, st: STYLE[r.p] || STYLE.k, k, row: 0, lat: ((k % 4) - 1.5) * 18, y: BOARD_Y, v: 0, phase: 'board', t: 0,
    pos: squareAt(r.f, r.r), yaw: 0, done: false, jumpT: -1, seed: hash(k, 77) });
});
console.log('[moon-racer] racing ' + ME.n + ' (' + PIECE_NAME[ME.p] + ') against ' + RIVALS.map(r => r.n + ' (' + PIECE_NAME[r.p] + ')').join(', '));
const _rv = new THREE.Vector3();
function rivalsReset() {
  for (const R of RIVALS) { R.row = 0; R.v = 0; R.phase = 'board'; R.t = 0; R.done = false; R.pos.copy(squareAt(R.f, R.r)); R.jumpT = -1; R.mesh.visible = true; }
}
function rivalsStep(dt) {
  for (const R of RIVALS) {
    if (R.done) continue;
    if (S.started && !R.done) R.t += dt;
    const st = R.st;
    if (R.phase === 'board') {                       // off the square and down to the deck, toward the first rows
      if (!S.started) continue;
      R.phase = 'dive';
    }
    if (R.phase === 'dive' || R.phase === 'ring') {
      const i = Math.min(ROWS - 2, Math.floor(R.row)), f = R.row - i;
      /* the pace: the piece's cruise, slowed by the turn ahead; a little drawn toward you so the race stays a race */
      const lead = (R.row - S.row) * STEP;            // units ahead of the player along the course
      const band = lead > 9000 ? 0.93 : lead < -14000 ? 1.08 : 1;
      let want = st.v * (1 - st.turn * Math.min(1, TURN[i] * 0.9)) * band * (0.97 + 0.06 * Math.sin(R.t * 0.05 + R.seed * 9));
      if (R.phase === 'dive') want = Math.max(want, 420);   // diving from the board, the air carries them
      if (st.jump && R.phase === 'ring' && R.jumpT < 0 && waterAt(R.pos) > 0.5 && TURN[i] < 0.08 && hash(Math.floor(R.t / 9), R.k) > 0.8) R.jumpT = 0;
      if (R.jumpT >= 0) { R.jumpT += dt; want *= 1.9; if (R.jumpT > 7) R.jumpT = -1; }
      R.v += (want - R.v) * Math.min(1, dt * 0.6);
      R.row += R.v * dt / STEP;
      const p = riverAt(i).lerp(riverAt(i + 1), f);
      const cut = st.cut * Math.min(1, TURN[i] * 3) * Math.sign(T[Math.max(0, i - 5)].clone().cross(T[Math.min(ROWS - 1, i + 5)]).y || 0) * -1;
      p.addScaledVector(N[i], R.lat + cut);
      let y = 32 + 6 * Math.sin(R.t * 0.7 + R.k);
      if (R.phase === 'dive') { const d = Math.min(1, R.row / DIVE_ROWS); y = BOARD_Y + (y - BOARD_Y) * Math.sin(d * Math.PI / 2); if (R.row >= DIVE_ROWS) R.phase = 'ring'; }
      if (R.jumpT >= 0) y += Math.sin(Math.PI * R.jumpT / 7) * 900;
      p.y = y;
      _rv.copy(p).sub(R.pos); if (_rv.lengthSq() > 1e-4) R.yaw = Math.atan2(_rv.x, -_rv.z);
      R.pos.copy(p);
      if (R.row >= FINISH_ROW + 2) { R.phase = 'home'; R.home = R.pos.clone(); R.homeT = 0; }
    } else if (R.phase === 'home') {                 // climb home and land on her own square
      const sq = squareAt(R.f, R.r), d = R.home.distanceTo(sq), dur = d / 420;
      R.homeT += dt; const f = Math.min(1, R.homeT / dur), e = f * f * (3 - 2 * f);
      const p = R.home.clone().lerp(sq, e); p.y = R.home.y + (sq.y - R.home.y) * Math.sin(e * Math.PI / 2);
      _rv.copy(p).sub(R.pos); if (_rv.lengthSq() > 1e-4) R.yaw = Math.atan2(_rv.x, -_rv.z);
      R.pos.copy(p);
      if (f >= 1) { R.done = true; R.finishT = S.t; console.log('[moon-racer] ' + R.n + ' home in ' + fmt(S.t)); }
    }
  }
  for (const R of RIVALS) {
    R.mesh.position.copy(R.pos); R.mesh.rotation.set(0, -R.yaw, 0);
    buildCraft5.thrust(R.mesh, Math.min(1, 0.25 + R.v / 1100), performance.now() / 1000 + R.k);   // their flames, by their pace
    const d = R.pos.distanceTo(camera.position);
    R.label.visible = d < 9000; R.label.scale.set(40 * Math.max(1, d / 900), 7.5 * Math.max(1, d / 900), 1);
    R.mesh.userData.beacon.scale.setScalar(Math.max(4, d * 0.012));
  }
}
function placeNow() {   // your place in the race right now: rivals further round the course (or home) are ahead
  let ahead = 0;
  for (const R of RIVALS) if (R.done || (R.phase === 'home' && S.phase !== 'land') || (R.phase !== 'home' && R.row > S.row + 1 && S.phase !== 'land')) ahead++;
  return ahead + 1;
}
