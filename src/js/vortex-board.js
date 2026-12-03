/* ==== THE VORTEX BOARD (30 Nov 2026) — the drop board, for board-lab.html and grounds.html (pasted between banners:
   keep the copies the same). A snowboard, 1.78 m by 0.34 m, that flies on two vortex cores as the racers do. Each
   core is a vaned rotor in a two-ring gimbal, let through the deck ahead of the front foot and behind the back
   foot; the gimbals tilt the cores to point the thrust — forward to drive, back to brake, sideways into a turn —
   and the rotors turn opposite ways. What the board is doing is read from the vortex:
     hover       cores slow, a short soft plume under each, cyan
     accelerate  cores tilted and spun up; a tight twin spiral streams from each, longer the harder she is pushed;
                 the flow lines on the deck run nose to tail, white-cyan
     dive        (falling, driving down) the cores blow upward: the spirals trail above her like a contrail
     brake       cores swung the other way, amber; she throws vortex rings ahead of her travel and passes through
                 them as they widen; a vapour cone wraps her at speed; the flow lines run tail to nose
     long brake  the core runs cold: frost creeps over the deck and ice grains shed off
   Board along z, nose at −z, deck up (+y); the rider stands side-on, facing −x.
   Needs: THREE, canvasTex(w, h, draw), glowMat(hex, k), clamp, lerp.
   vbTune()                              the engine shop's numbers (engine-shop.html, moonracer.tune.board): the cores'
                                         tilt, their thrust, the rider's weight; B.ride carries their pull, brake, speed

   const B = buildVortexBoard(fx, style) fx: a group in the world that is not turned with the board (the rings and
                                         the ice are left in the air); B.g is the board itself; style as VB_STYLE
                                         (default 'classic'); B.ride: its handling multipliers
   restyleBoard(B, style)                swap the board for another, keeping B and B.g (and whoever rides on it)
   vbChosen() · vbChoose(style)          the rider's board: ?board=, the studio wall's pick, else the hangar's ship
   vortexBoardModel(style)               a board on its own, idling, for a wall or a plinth
   stepVortexBoard(B, S, dt, t)          S: { power −1..1 (+ drive, − brake), turn −1..1, fall (true while falling),
                                         speed m/s, dir (THREE.Vector3, the way she is travelling, world) } */
const VB = { L: 1.78, W: .34, WAIST: .3, CORE_Z: .6, CORE_R: .118, DECK_Y: .03, CYAN: new THREE.Color(.5, .9, 1), AMBER: new THREE.Color(1, .62, .18), FROST: new THREE.Color(1.5, 1.62, 1.75) };
/* the engine shop's numbers (2 Dec 2026). Set on the core stand in engine-shop.html, kept as moonracer.tune.board
   { tilt (deg, the gimbals' swing to drive and brake), thrust (x, the cores' rating), mass (kg, the rider) }. The
   cores together lift 2.2 times board (9 kg) and a 75 kg rider at the factory rating; tilted, part of that drives and
   part still lifts. pull: the drive and the brake against the factory (22 deg, 1.0, 75 kg); a tilt that leaves less
   lift than weight at full drive scrapes, and the pull falls with it. speed: the top speed, as the root of the pull.
   The factory tilt is 22 deg (Ian, 2 Dec: a narrow range, as real vectoring nozzles swing ~20 deg); the drive is set so
   22 deg rides as the board always has. Settings saved before the change (no v: 2) are set aside. */
const VB_FACTORY = { tilt: 22, thrust: 1, mass: 75 };
const vbTune = (() => { let T = null; const r = Math.PI / 180, s0 = Math.sin(VB_FACTORY.tilt * r);
  const read = () => { let s = {}; try { s = (JSON.parse(localStorage.getItem('moonracer.tune') || '{}') || {}).board || {}; } catch (e) {} if (s.v !== 2) s = {};
    const tilt = Math.max(5, Math.min(35, +s.tilt || VB_FACTORY.tilt)), thrust = Math.max(.6, Math.min(1.5, +s.thrust || 1)), mass = Math.max(50, Math.min(110, +s.mass || 75));
    const k = 84 / (mass + 9), hover = 2.2 * thrust * k, lift = hover * Math.cos(tilt * r), pull = thrust * Math.sin(tilt * r) / s0 * k * Math.min(1, lift);
    T = { tilt, tiltR: tilt * r, thrust, mass, hover, lift, pull, brake: pull, speed: Math.max(.6, Math.min(1.35, Math.sqrt(pull))), scrapes: lift < 1 }; return T; };
  read(); addEventListener('storage', e => { if (e.key === 'moonracer.tune') read(); });
  const f = () => T; f.read = read; return f; })();
const vbRide = R => ({ get speed() { return R.speed * vbTune().speed; }, get pull() { return R.pull * vbTune().pull; }, get brake() { return R.brake * vbTune().brake; }, grip: R.grip, spin: R.spin, base: R });
const VB_TOP = canvasTex(256, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2733'); g.addColorStop(.5, '#121820'); g.addColorStop(1, '#1d2733'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#d4af50'; for (const y of [.275, .725]) { x.beginPath(); x.moveTo(0, h * y - 34); x.lineTo(w / 2, h * y - 8); x.lineTo(w, h * y - 34); x.lineTo(w, h * y - 20); x.lineTo(w / 2, h * y + 6); x.lineTo(0, h * y - 20); x.fill(); }
  x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.fillStyle = '#e8dcc0'; x.font = 'bold 30px Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('M O O N   R A C E R', 0, 0); x.restore();
});
const VB_PUFF = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const VB_FLOW = canvasTex(16, 128, (x, w, h) => { x.clearRect(0, 0, w, h); for (let k = 0; k < 4; k++) { const g = x.createLinearGradient(0, k * 32, 0, k * 32 + 26); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(3, k * 32, w - 6, 26); } });
VB_FLOW.wrapS = VB_FLOW.wrapT = THREE.RepeatWrapping; VB_FLOW.repeat.set(1, 3);
const VB_CONE = canvasTex(128, 128, (x, w, h) => { const im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / (w - 1), v = j / (h - 1), st = .55 + .45 * Math.sin(u * 40 + Math.sin(u * 13) * 3) * Math.sin(u * 23 + 1.7), a = Math.pow(Math.sin(Math.PI * v), 1.6) * (.4 + .6 * st), k = (j * w + i) * 4;
    im.data[k] = 240; im.data[k + 1] = 246; im.data[k + 2] = 255; im.data[k + 3] = clamp(a, 0, 1) * 255; }
  x.putImageData(im, 0, 0); }); VB_CONE.wrapS = THREE.RepeatWrapping;

/* THE FIVE BOARDS (1 Dec 2026; plans/boards): one for each piece of the fleet, the same family as the drop ships.
   buildVortexBoard(fx, style) — style 'classic' (the original board, the default), 'king', 'queen', 'rook', 'bishop',
   'knight'. Each has its own outline, cores, fins and deck furniture, and its own handling (VB_STYLE[style].ride:
   multipliers on top speed, pull, grip, spin and braking, for the pages that use them). Units metres; z along the
   board, nose at −z; x across. right(): the board's right half outline from the nose's centre to the tail's centre. */
const VB_STYLE = {
  classic: { name: 'THE DROP BOARD', L: 1.78, W: .34, cores: [[0, -.6, .118], [0, .6, .118]], ride: { speed: 1, pull: 1, grip: 1, spin: 1, brake: 1 } },
  king: { name: 'THE KING · THE CRUISER', L: 1.90, W: .34, cores: [[0, -.62, .118], [0, .62, .118]], ride: { speed: 1.12, pull: 1.03, grip: 1.03, spin: .94, brake: 1.03 } },
  queen: { name: 'THE QUEEN · THE STREAMLINER', L: 1.82, W: .42, cores: [[0, -.62, .11], [0, 0, .11], [0, .62, .11]], ride: { speed: 1.09, pull: 1.18, grip: 1.06, spin: 1.0, brake: 1.06 } },
  rook: { name: 'THE ROOK · THE TOWER', L: 1.70, W: .38, cores: [[0, -.6, .128], [0, .6, .128]], ride: { speed: 1.03, pull: 1.03, grip: 1.15, spin: .88, brake: 1.25 } },
  bishop: { name: 'THE BISHOP · THE MITRE', L: 1.86, W: .30, cores: [[0, -.55, .105], [0, .66, .105]], ride: { speed: 1.15, pull: 1.06, grip: 1.0, spin: 1.0, brake: 1.0 } },
  knight: { name: 'THE KNIGHT · THE ROADSTER', L: 1.56, W: .33, cores: [[-.31, -.44, .085], [.31, -.44, .085], [-.31, .48, .085], [.31, .48, .085]], outboard: true, ride: { speed: 1.03, pull: 1.09, grip: 1.06, spin: 1.3, brake: 1.03 } } };
/* the right half of each outline, as [x, z] from the nose's centre round to the tail's centre */
function vbRight(style) { const st = VB_STYLE[style], hl = st.L / 2, w = st.W / 2, P = [], N = 40;
  const curve = (hw, z0, z1, n = N) => { for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; P.push([hw(z), z]); } };
  const round = (z, tip, len) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, len - Math.abs(z - tip)) / len, 2)));   /* 0 at the tip, 1 beyond len */
  if (style === 'classic') { const nose = .17, waist = .30 / 2; curve(z => { const t = (z + hl - nose) / (st.L - 2 * nose), base = waist + (w - waist) * Math.pow(2 * clamp(t, 0, 1) - 1, 2); return base * (z < -hl + nose ? round(z, -hl, nose) : z > hl - nose ? round(z, hl, nose) : 1); }, -hl, hl, 60); }
  else if (style === 'king') { P.push([0, -hl]); curve(z => { const t = (z + hl) / st.L, waist = 1 - .24 * Math.exp(-Math.pow((t - .5) / .16, 2)), sh = 1 + .06 * Math.exp(-Math.pow((t - .3) / .07, 2)); return w * waist * sh * (z < -hl + .16 ? round(z, -hl, .16) : 1); }, -hl + .002, hl - .025, 60); P.push([w * .96, hl]); P.push([0, hl]); }
  else if (style === 'queen') { curve(z => w * Math.pow(Math.sin(Math.PI * (z + hl) / st.L), .38), -hl, hl, 60); }
  else if (style === 'rook') { const n = w * .8, s0 = -hl + .5, s1 = hl - .5, c = .025;   /* square ends, the sidecut stepped in at right angles */
    P.push([0, -hl], [w - c, -hl], [w, -hl + c], [w, s0], [n, s0], [n, s1], [w, s1], [w, hl - c], [w - c, hl], [.15, hl], [.15, hl - .05], [.075, hl - .05], [.075, hl], [0, hl]); }
  else if (style === 'bishop') { curve(z => { const t = (z + hl) / st.L; return w * (t < .22 ? Math.pow(t / .22, .8) : 1 - .16 * Math.pow((t - .22) / .78, 2)) * (z > hl - .06 ? round(z, hl, .06) : 1); }, -hl, hl, 60); }
  else if (style === 'knight') { curve(z => { const t = (z + hl) / st.L; return w * (t < .45 ? Math.pow(Math.sin(Math.PI / 2 * t / .45), .6) : 1); }, -hl, hl - .01, 50); P.push([w * .92, hl], [0, hl - .2]); }   /* the swallowtail */
  return P; }
function vortexDeckGeo(style = 'classic') {
  const st = VB_STYLE[style] || VB_STYLE.classic, hl = st.L / 2, R = vbRight(style), s = new THREE.Shape();
  /* the shape's y is the board's −z (the deck is turned over afterwards); the left half mirrors the right */
  const pts = [...R.map(([x, z]) => [x, -z]), ...R.slice().reverse().map(([x, z]) => [-x, -z])].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-5);
  s.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  if (!st.outboard) for (const [cx, cz, r] of st.cores) { const h = new THREE.Path(); h.absarc(-cx, -cz, r, 0, Math.PI * 2, true); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 20, steps: 1 });
  geo.rotateX(Math.PI / 2); geo.rotateY(Math.PI);
  const p = geo.attributes.position, uv = geo.attributes.uv, kick = hl - .16;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.max(0, Math.abs(z) - kick); p.setY(i, p.getY(i) + a * a * 4.2); uv.setXY(i, (x + st.W / 2) / st.W, (z + hl) / st.L); }
  geo.computeVertexNormals(); return geo;
}
/* each board's deck art: canvas drawn nose at the bottom (v 0 at the nose) */
const VB_TOPS = {};
function vbTop(style) { if (style === 'classic') return VB_TOP; if (VB_TOPS[style]) return VB_TOPS[style];
  const st = VB_STYLE[style], word = { king: 'K I N G', queen: 'Q U E E N', rook: 'R O O K', bishop: 'B I S H O P', knight: 'K N I G H T' }[style];
  return VB_TOPS[style] = canvasTex(256, 1024, (x, w, h) => { const Z = z => h * (1 - (z + st.L / 2) / st.L), X = xm => w / 2 + xm / st.W * w;   /* metres to the canvas */
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2733'); g.addColorStop(.5, '#121820'); g.addColorStop(1, '#1d2733'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = x.fillStyle = '#d4af50';
    if (style === 'king') { x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X(s * .088), Z(-.62)); x.lineTo(X(s * .088), Z(.62)); x.stroke(); }   /* the shoulder lines, and a crown at the waist */
      x.beginPath(); const cz = Z(0), cw = 70; x.moveTo(w / 2 - cw, cz + 26); x.lineTo(w / 2 - cw, cz - 18); x.lineTo(w / 2 - cw / 2, cz + 4); x.lineTo(w / 2, cz - 30); x.lineTo(w / 2 + cw / 2, cz + 4); x.lineTo(w / 2 + cw, cz - 18); x.lineTo(w / 2 + cw, cz + 26); x.closePath(); x.fill(); }
    if (style === 'queen') { for (const s of [-1, 1]) for (let j = 0; j < 30; j++) { const z = -.8 + j * 1.6 / 29; if ([-.62, 0, .62].some(c => Math.abs(z - c) < .14)) continue; x.beginPath(); x.arc(X(s * .045), Z(z), 4, 0, 7); x.fill(); } }   /* rivets beside the spine */
    if (style === 'rook') { x.lineWidth = 4; const iw = st.W * .31, z0 = -(st.L / 2 - .5) + .07, z1 = st.L / 2 - .5 - .07; x.strokeRect(X(-iw), Z(z1), X(iw) - X(-iw), Z(z0) - Z(z1));   /* the panel, and its stonework */
      x.lineWidth = 2; x.globalAlpha = .45; for (let j = 1; j < 9; j++) { const z = z0 + (z1 - z0) * j / 9; x.beginPath(); x.moveTo(X(-iw), Z(z)); x.lineTo(X(iw), Z(z)); x.stroke(); const off = j % 2 ? 0 : iw; x.beginPath(); x.moveTo(X(-iw / 2 + off * .5), Z(z)); x.lineTo(X(-iw / 2 + off * .5), Z(z - (z1 - z0) / 9)); x.stroke(); } x.globalAlpha = 1; }
    if (style === 'bishop') { x.lineWidth = 9; x.beginPath(); x.moveTo(X(-st.W * .4), Z(.28)); x.lineTo(X(st.W * .4), Z(-.28)); x.stroke(); }   /* the mitre's crease */
    if (style === 'knight') { x.lineWidth = 6; for (let j = 0; j < 9; j++) { const z = -.5 + j * .11; x.beginPath(); x.moveTo(X(-.03), Z(z)); x.lineTo(X(.03), Z(z + .045)); x.lineTo(X(-.03), Z(z + .09)); x.stroke(); } }   /* the mane */
    x.save(); x.translate(style === 'queen' || style === 'bishop' ? X(st.W * .3) : w / 2, Z(style === 'king' ? .36 : style === 'knight' ? .2 : style === 'rook' ? 0 : .3)); x.rotate(-Math.PI / 2); x.scale(1, -1); x.fillStyle = '#e8dcc0'; x.font = 'bold 28px Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 0, 0); x.restore(); }); }
/* the chosen board: ?board=<style>, else the one taken from the studio wall (while the hangar's pick is the same ship), else the hangar's ship */
const VB_PIECES = ['king', 'queen', 'rook', 'bishop', 'knight'];
function vbChosen() { let at = 0; try { const h = JSON.parse(localStorage.getItem('moonracer.hangar') || '{}'); if (h.at >= 0 && h.at < 5) at = h.at; } catch (e) {}
  const q = new URLSearchParams(location.search).get('board'); if (q && VB_STYLE[q]) return q;
  try { const b = JSON.parse(localStorage.getItem('moonracer.board') || 'null'); if (b && VB_STYLE[b.style] && b.at === at) return b.style; } catch (e) {}
  return VB_PIECES[at]; }
function vbChoose(style) { let at = 0; try { const h = JSON.parse(localStorage.getItem('moonracer.hangar') || '{}'); if (h.at >= 0 && h.at < 5) at = h.at; localStorage.setItem('moonracer.board', JSON.stringify({ style, at })); } catch (e) {} }
function buildVortexBoard(fx, style = 'classic') {
  if (!VB_STYLE[style]) style = 'classic';
  const st = VB_STYLE[style], hl = st.L / 2, ws = st.W / .34, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af50, metalness: .9, roughness: .3 }), steel = new THREE.MeshStandardMaterial({ color: 0x8b939c, metalness: .9, roughness: .28 }),
    dark = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: .6, roughness: .4 });
  const top = new THREE.MeshStandardMaterial({ map: vbTop(style), metalness: .35, roughness: .35, emissive: 0xffffff, emissiveIntensity: 0 }), edge = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, metalness: .9, roughness: .3 });
  const deck = new THREE.Mesh(vortexDeckGeo(style), [top, edge]); deck.position.y = VB.DECK_Y; body.add(deck);
  const B = { g, body, fx, style, name: st.name, ride: vbRide(st.ride), cores: [], top, edge, frost: 0, rings: [], ringT: 0, ringN: 0, ice: [], flow: [], t: 0 };
  const bar = (a, b, r, m) => { const d = new THREE.Vector3().subVectors(b, a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); body.add(c); return c; };
  /* the cores: a bezel fixed in the deck; inside it the outer gimbal ring (turning about the board's width: drive and
     brake), inside that the inner ring (turning about her length: the turn), and in the inner ring the rotor */
  st.cores.forEach(([cx, cz, cr], i) => {
    const sgn = Math.sign(cz), c = new THREE.Group(); c.position.set(cx, VB.DECK_Y - .004, cz); c.scale.setScalar(cr / .118); body.add(c);
    const bez = new THREE.Mesh(new THREE.TorusGeometry(.122, .011, 8, 40), gold); bez.rotation.x = Math.PI / 2; c.add(bez);
    if (st.outboard) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.134, .134, .05, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d2733, metalness: .7, roughness: .3, side: THREE.DoubleSide })); c.add(sh);   /* open-wheel: a shroud round the rotor, and a fairing fore and aft */
      for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 8), dark); f.scale.set(.55, .32, 1.3); f.position.set(0, 0, s * .17); c.add(f); } }
    const g1 = new THREE.Group(); c.add(g1);
    { const r = new THREE.Mesh(new THREE.TorusGeometry(.101, .0085, 8, 36), steel); r.rotation.x = Math.PI / 2; g1.add(r);
      for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .022, 8), gold); pin.rotation.z = Math.PI / 2; pin.position.x = s * .111; c.add(pin); } }
    const g2 = new THREE.Group(); g1.add(g2);
    { const r = new THREE.Mesh(new THREE.TorusGeometry(.085, .0075, 8, 32), gold); r.rotation.x = Math.PI / 2; g2.add(r);
      for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .018, 8), steel); pin.rotation.x = Math.PI / 2; pin.position.z = s * .093; g1.add(pin); } }
    const rotor = new THREE.Group(); g2.add(rotor);
    for (let k = 0; k < 7; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(.062, .003, .02), dark); v.position.x = .045; v.rotation.x = .5; const arm = new THREE.Group(); arm.rotation.y = k / 7 * Math.PI * 2; arm.add(v); rotor.add(arm); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .02, 12), gold); rotor.add(hub);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(.076, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = -.004; g2.add(glow);
    const lit = i === 0 || i === st.cores.length - 1, lamp = lit ? new THREE.PointLight(0x7fe6ff, .4, 2.5, 2) : { color: new THREE.Color(), intensity: 0 }; if (lit) { lamp.position.y = -.1; c.add(lamp); }   /* two lamps a board, whatever its cores (the lights in a scene are counted: keep it the same) */
    /* the plume: two strands of soft puffs wound round the core's axis */
    const puffs = [], np = st.cores.length > 2 ? 40 : 64; for (let k = 0; k < np; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VB_PUFF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); body.add(sp); puffs.push({ sp, s: k / np, strand: k % 2 }); }
    B.cores.push({ sgn, c, g1, g2, rotor, glow, lamp, puffs, spin: i % 2 ? -1 : 1, pitch: 0, roll: 0, rate: 0 });
    if (st.outboard) { const y = VB.DECK_Y - .004, sx = Math.sign(cx), ro = Math.abs(cx) - .134 * cr / .118;   /* the wishbone: two arms from the deck's edge to the shroud */
      for (const dz of [-.06, .06]) bar(new THREE.Vector3(sx * .08, y, cz + dz), new THREE.Vector3(sx * ro, y, cz + dz * .35), .007, steel); }
  });
  /* the flow lines along the deck, each side of the boots */
  const fxw = style === 'queen' ? .17 : style === 'bishop' ? .1 : .125 * Math.min(1, ws);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.02, .92), new THREE.MeshBasicMaterial({ map: VB_FLOW.clone(), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.material.map.needsUpdate = true; m.rotation.x = -Math.PI / 2; m.position.set(sx * fxw, VB.DECK_Y + .0075, 0); body.add(m); B.flow.push(m); }
  /* the magnetic plates for the boots */
  for (const [z, a] of [[-.29, .26], [.29, -.26]]) { const m = new THREE.Group(); m.position.set(0, VB.DECK_Y + .008, z); m.rotation.y = -a; body.add(m);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .008, 28), dark); plate.scale.set(1.2, 1, .62); m.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.11, .005, 6, 32), gold); rim.rotation.x = Math.PI / 2; rim.scale.set(1.2, .62, 1); rim.position.y = .004; m.add(rim); }
  /* the fins, and each board's own furniture */
  const finMat = new THREE.MeshStandardMaterial({ color: 0x1d2733, metalness: .55, roughness: .3, side: THREE.DoubleSide });
  const finGeo = (h, c) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(c, 0); sh.quadraticCurveTo(c * .78, -h * .4, c * 1.05, -h); sh.quadraticCurveTo(c * .35, -h * .7, 0, 0);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false, curveSegments: 10 }); gg.translate(0, 0, -.004); gg.rotateY(-Math.PI / 2); return gg; };
  const plan = (pts, y, sx, dihedral, m = finMat) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], -pts[0][1]); for (const [x, z] of pts.slice(1)) sh.lineTo(x, -z);   /* a flat wing in the deck's plane: pts [x, z] for the right (+x) side */
    const gg = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1 }); gg.rotateX(-Math.PI / 2);
    const x0 = pts[0][0], w = new THREE.Group(); w.position.set(sx * x0, y, 0); w.rotation.z = sx * dihedral; const mm = new THREE.Mesh(gg, m); mm.position.x = -x0; w.add(mm); w.scale.x = sx; body.add(w); return w; };
  const ventral = (x, z, h = .15, c = .2) => { for (const sx of [-1, 1]) { const f = new THREE.Group(); f.position.set(sx * x, VB.DECK_Y - .012, z); f.rotation.z = sx * .16; f.add(new THREE.Mesh(finGeo(h, c), finMat)); body.add(f); } };
  const winglet = (x, z, h = .17, c = .16, a = 1.95) => { for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * x, VB.DECK_Y + .012, z); w.rotation.z = sx * -a; w.add(new THREE.Mesh(finGeo(h, c), finMat)); body.add(w); } };
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x232d3a, metalness: .6, roughness: .3, side: THREE.DoubleSide });
  if (style === 'classic') { ventral(.135, .34); winglet(.15, .74); }
  else if (style === 'king') { ventral(.135, .3);   /* the big flared wings off the tail, and the shoulder flares; gold on their leading edges */
    for (const sx of [-1, 1]) { plan([[.15, .4], [.25, .58], [.35, .9], [.15, .92]], VB.DECK_Y - .004, sx, .1, wingMat); plan([[.162, -.52], [.225, -.4], [.24, -.16], [.162, -.1]], VB.DECK_Y - .002, sx, .05, wingMat);
      bar(new THREE.Vector3(sx * .15, VB.DECK_Y + .004, .4), new THREE.Vector3(sx * .25, VB.DECK_Y + .004 + .01, .58), .005, gold); bar(new THREE.Vector3(sx * .25, VB.DECK_Y + .014, .58), new THREE.Vector3(sx * .35, VB.DECK_Y + .025, .9), .005, gold); } }
  else if (style === 'queen') { ventral(.15, .3);   /* the gold spine, broken by the three cores, and the swept royal fins */
    const zs = [-.86, -.62, 0, .62, .86]; for (let j = 0; j < 4; j++) { const z0 = zs[j] + (j ? .135 : 0), z1 = zs[j + 1] - (j < 3 ? .135 : 0); if (z1 - z0 < .05) continue; const sp = new THREE.Mesh(new THREE.BoxGeometry(.026, .01, z1 - z0), gold); sp.position.set(0, VB.DECK_Y + .012, (z0 + z1) / 2); body.add(sp); }
    for (const sx of [-1, 1]) plan([[.12, .63], [.33, .92], [.06, .9]], VB.DECK_Y + .01, sx, .55, wingMat); }
  else if (style === 'rook') {   /* stout square keels at the four corners of the stepped sides: she sits on them like a tower on its footings */
    for (const sx of [-1, 1]) for (const z of [-hl + .3, hl - .3]) { const k = new THREE.Mesh(new THREE.BoxGeometry(.012, .07, .3), finMat); k.position.set(sx * (st.W / 2 - .03), VB.DECK_Y - .045, z); body.add(k);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.016, .012, .3), gold); cap.position.set(sx * (st.W / 2 - .03), VB.DECK_Y - .082, z); body.add(cap); } }
  else if (style === 'bishop') { ventral(.11, .3, .13, .18); winglet(.12, .8, .13, .12);   /* the glowing slit down the deck, broken at the cores */
    const slit = new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 1.6, 2.0), toneMapped: false }); B.slit = slit;
    for (const [z0, z1] of [[-.72, -.67], [-.43, .54], [.78, .84]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.014, .004, z1 - z0), slit); m.position.set(0, VB.DECK_Y + .011, (z0 + z1) / 2); body.add(m); } }
  else if (style === 'knight') { winglet(.1, .6, .12, .12, 2.2); ventral(.1, .05, .11, .15); }
  /* the brake's rings (thrown into the air, so they live in fx), the vapour cone, the ice */
  for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .028, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.visible = false; fx.add(m); B.rings.push({ m, age: 9, life: 1 }); }
  B.cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.9, 28, 1, true), new THREE.MeshBasicMaterial({ map: VB_CONE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); B.cone.visible = false; fx.add(B.cone);
  for (let k = 0; k < 18; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VB_PUFF, color: 0xdff2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.visible = false; fx.add(sp); B.ice.push({ sp, age: 9, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), tw: 6 + Math.random() * 9 }); }
  return B;
}
/* restyleBoard(B, style): swap the board under the rider for another; B (and B.g, with whatever rides on it) stays the same object */
function restyleBoard(B, style) { if (!VB_STYLE[style] || B.style === style) return B;
  const N = buildVortexBoard(B.fx, style), old = B.body;
  B.g.remove(old); old.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  for (const R of B.rings) B.fx.remove(R.m); for (const I of B.ice) B.fx.remove(I.sp); B.fx.remove(B.cone);
  B.g.add(N.body); for (const k of ['body', 'style', 'name', 'ride', 'cores', 'top', 'edge', 'rings', 'ice', 'flow', 'cone', 'slit']) B[k] = N[k];
  B.frost = 0; B.ringN = 0; B.ringT = 0; return B; }
/* a board on its own, to stand on a wall or a plinth: the same build, the cores idling */
function vortexBoardModel(style) { const fx = new THREE.Group(), B = buildVortexBoard(fx, style); for (const C of B.cores) { C.glow.material.opacity = .14; if (C.lamp.parent) C.lamp.parent.remove(C.lamp); C.lamp = { color: new THREE.Color(), intensity: 0 }; for (const q of C.puffs) B.body.remove(q.sp); C.puffs = []; } for (const m of B.flow) m.material.opacity = .1; return B; }
const _vbA = new THREE.Vector3(), _vbB = new THREE.Vector3(), _vbC = new THREE.Vector3(), _vbD = new THREE.Vector3(), _vbQ = new THREE.Quaternion(), _vbY = new THREE.Vector3(0, 1, 0), _vbCol = new THREE.Color();
function stepVortexBoard(B, S, dt, t) {
  const p = clamp(S.power || 0, -1, 1), a = Math.abs(p), brake = Math.max(0, -p), drive = Math.max(0, p), turn = clamp(S.turn || 0, -1, 1), speed = S.speed || 0, fall = !!S.fall;
  const col = _vbCol.copy(VB.CYAN).lerp(VB.AMBER, clamp(brake * 1.6, 0, 1));
  B.g.updateMatrixWorld(true); B.fx.position.setFromMatrixPosition(B.g.matrixWorld);
  const dirW = _vbD.copy(S.dir || _vbA.set(0, 0, -1)).normalize();
  /* the gimbals: on the ground the cores lean to drive and to brake; falling they stay flat and blow up (driving
     down) or down (braking); always a little into the turn */
  const wantPitch = fall ? 0 : -p * vbTune().tiltR, wantRoll = turn * .42, up = fall && p > 0 ? 1 : -1;      /* up: +1 the plume leaves the top of the core */
  for (const C of B.cores) {
    C.pitch = lerp(C.pitch, wantPitch, Math.min(1, dt * 5)); C.roll = lerp(C.roll, wantRoll * (fall ? 1 : -C.sgn * .6 + .4), Math.min(1, dt * 5));
    C.g1.rotation.x = C.pitch; C.g2.rotation.z = C.roll;
    C.rate = lerp(C.rate, (6 + 60 * a) * C.spin * (brake > .1 ? -1 : 1), Math.min(1, dt * 3)); C.rotor.rotation.y += C.rate * dt;
    C.glow.material.color.copy(col).multiplyScalar(.5 + .9 * a); C.glow.material.opacity = .22 + .3 * a; C.lamp.color.copy(col); C.lamp.intensity = .3 + 1.6 * a;
    /* the plume, in the board's own frame: along the core's axis, out of its top or its bottom */
    const ax = _vbA.set(0, up, 0).applyEuler(C.g2.rotation).applyEuler(C.g1.rotation), len = fall ? .5 + 5.5 * drive + 1.2 * brake : .3 + 2.6 * drive + .5 * brake, wide = .05 + .12 * brake;
    const e1 = _vbB.set(1, 0, 0).applyEuler(C.g1.rotation), e2 = _vbC.crossVectors(ax, e1).normalize();
    for (const q of C.puffs) { const s = (q.s + t * (.9 + 2.2 * a)) % 1, ang = C.spin * (s * 11 - t * (6 + 16 * a)) + q.strand * Math.PI, r = .035 + (wide + .14 * s) * Math.pow(s, .7);
      q.sp.position.copy(C.c.position).addScaledVector(ax, .03 + s * len).addScaledVector(e1, Math.cos(ang) * r).addScaledVector(e2, Math.sin(ang) * r);
      const sz = .1 + s * (.34 + .3 * a); q.sp.scale.set(sz, sz, 1); q.sp.material.color.copy(col).multiplyScalar(1.1); q.sp.material.opacity = Math.sin(Math.min(1, s * 6) * Math.PI / 2) * Math.pow(1 - s, 1.3) * (.1 + .3 * a); }
  }
  /* the flow lines: nose to tail when she drives, tail to nose when she brakes */
  for (const m of B.flow) { m.material.map.offset.y += (p * 2.6 + (p === 0 ? .15 : 0)) * dt; m.material.color.copy(col); m.material.opacity = .25 + .7 * a; }
  /* braking: rings thrown ahead of her travel from each core in turn; they widen and she passes through them */
  B.ringT -= dt; const along = fall && speed < 2 ? _vbA.set(0, -1, 0) : _vbA.copy(dirW);
  if (brake > .15 && B.ringT <= 0) { B.ringT = .34 - .2 * brake; const R = B.rings.find(r => r.age >= r.life) || B.rings[0], C = B.cores[B.ringN++ % B.cores.length];
    R.age = 0; R.life = 1.15; R.dir = along.clone(); R.from = C.c.position.clone().multiplyScalar(.5).applyQuaternion(B.g.getWorldQuaternion(_vbQ)); if (!fall) R.from.y += .55; R.v = Math.min(speed, 70); R.k = brake; }
  for (const R of B.rings) { if (R.age >= R.life) { R.m.visible = false; continue; } R.age += dt; const k = R.age / R.life, x = .25 + 5.5 * R.age - (3 + .6 * R.v) * R.age * R.age;
    R.m.visible = true; R.m.position.copy(R.from).addScaledVector(R.dir, x); R.m.quaternion.setFromUnitVectors(_vbC.set(0, 0, 1), R.dir); R.m.scale.setScalar(.14 + 1.5 * Math.pow(k, .7));
    R.m.material.color.copy(VB.AMBER).multiplyScalar(1.3); R.m.material.opacity = Math.sin(Math.min(1, k * 8) * Math.PI / 2) * Math.pow(1 - k, 1.4) * (.35 + .5 * R.k); }
  /* the vapour cone: a collar round her when she brakes hard at speed, its point ahead */
  { const k = brake * clamp((speed - 12) / 30, 0, 1); B.cone.visible = k > .02; if (k > .02) { B.cone.position.copy(along).multiplyScalar(.5); B.cone.quaternion.setFromUnitVectors(_vbY, along);
      B.cone.material.opacity = .16 * k; B.cone.material.map.offset.x = t * .7; B.cone.scale.set(1 + .12 * Math.sin(t * 9), 1, 1 + .12 * Math.sin(t * 9)); } }
  /* frost: a held brake runs the core cold; the deck whitens, and grains of ice shed off down her wake */
  B.frost = clamp(B.frost + (brake > .5 ? .3 * brake : -.14) * dt, 0, 1);
  B.top.emissiveIntensity = B.frost * .08; B.top.color.setRGB(1, 1, 1).lerp(VB.FROST, B.frost); B.edge.color.set(0xc9cdd2).lerp(VB.FROST, B.frost);
  for (const I of B.ice) { if (I.age >= I.life) { I.sp.visible = false; if (B.frost > .35 && Math.random() < dt * 9 * B.frost) { I.age = 0; I.life = .7 + Math.random() * .6;
        I.p.set((Math.random() - .5) * .3, .05, (Math.random() - .5) * 1.6).applyQuaternion(B.g.getWorldQuaternion(_vbQ)); I.v.copy(along).multiplyScalar(-(2 + Math.min(speed, 40) * .5)).add(_vbB.set(Math.random() - .5, Math.random() * .8, Math.random() - .5)); } continue; }
    I.age += dt; const k = I.age / I.life; I.p.addScaledVector(I.v, dt); I.sp.visible = true; I.sp.position.copy(I.p); I.sp.scale.setScalar(.03 + .04 * k);
    I.sp.material.opacity = (1 - k) * (.45 + .55 * Math.pow(Math.abs(Math.sin(t * I.tw)), 3)); }
}
