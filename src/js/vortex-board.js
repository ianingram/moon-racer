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

   const B = buildVortexBoard(fx)        fx: a group in the world that is not turned with the board (the rings and
                                         the ice are left in the air); B.g is the board itself
   stepVortexBoard(B, S, dt, t)          S: { power −1..1 (+ drive, − brake), turn −1..1, fall (true while falling),
                                         speed m/s, dir (THREE.Vector3, the way she is travelling, world) } */
const VB = { L: 1.78, W: .34, WAIST: .3, CORE_Z: .6, CORE_R: .118, DECK_Y: .03, CYAN: new THREE.Color(.5, .9, 1), AMBER: new THREE.Color(1, .62, .18), FROST: new THREE.Color(1.5, 1.62, 1.75) };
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

function vortexDeckGeo() {
  const { L, W: Wc, WAIST: Ww, CORE_Z, CORE_R } = VB, s = new THREE.Shape(), hl = L / 2, nose = .17, N = 14;   /* the snowboard's outline, and a round opening for each core */
  s.moveTo(-Wc / 2, -hl + nose);
  for (let i = 1; i <= N; i++) { const t = i / N, z = -hl + nose + t * (L - 2 * nose); s.lineTo(-(Ww / 2 + (Wc - Ww) / 2 * Math.pow(2 * t - 1, 2)), z); }
  s.absellipse(0, hl - nose, Wc / 2, nose, Math.PI, 0, true);
  for (let i = N - 1; i >= 0; i--) { const t = i / N, z = -hl + nose + t * (L - 2 * nose); s.lineTo(Ww / 2 + (Wc - Ww) / 2 * Math.pow(2 * t - 1, 2), z); }
  s.absellipse(0, -hl + nose, Wc / 2, nose, 0, Math.PI, true);
  for (const z of [-CORE_Z, CORE_Z]) { const h = new THREE.Path(); h.absarc(0, z, CORE_R, 0, Math.PI * 2, true); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 20, steps: 1 });
  geo.rotateX(Math.PI / 2); geo.rotateY(Math.PI);
  const p = geo.attributes.position, uv = geo.attributes.uv, kick = hl - .16;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.max(0, Math.abs(z) - kick); p.setY(i, p.getY(i) + a * a * 4.2); uv.setXY(i, (x + Wc / 2) / Wc, (z + hl) / L); }
  geo.computeVertexNormals(); return geo;
}
function buildVortexBoard(fx) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xd4af50, metalness: .9, roughness: .3 }), steel = new THREE.MeshStandardMaterial({ color: 0x8b939c, metalness: .9, roughness: .28 }),
    dark = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: .6, roughness: .4 });
  const top = new THREE.MeshStandardMaterial({ map: VB_TOP, metalness: .35, roughness: .35, emissive: 0xffffff, emissiveIntensity: 0 }), edge = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, metalness: .9, roughness: .3 });
  const deck = new THREE.Mesh(vortexDeckGeo(), [top, edge]); deck.position.y = VB.DECK_Y; g.add(deck);
  const B = { g, fx, cores: [], top, edge, frost: 0, rings: [], ringT: 0, ringN: 0, ice: [], flow: [], t: 0 };
  /* the cores: a bezel fixed in the deck; inside it the outer gimbal ring (turning about the board's width: drive and
     brake), inside that the inner ring (turning about her length: the turn), and in the inner ring the rotor */
  for (const sgn of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(0, VB.DECK_Y - .004, sgn * VB.CORE_Z); g.add(c);
    const bez = new THREE.Mesh(new THREE.TorusGeometry(VB.CORE_R + .004, .011, 8, 40), gold); bez.rotation.x = Math.PI / 2; c.add(bez);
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
    const lamp = new THREE.PointLight(0x7fe6ff, .4, 2.5, 2); lamp.position.y = -.1; c.add(lamp);
    /* the plume: two strands of soft puffs wound round the core's axis */
    const puffs = []; for (let k = 0; k < 64; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VB_PUFF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(sp); puffs.push({ sp, s: k / 64, strand: k % 2 }); }
    B.cores.push({ sgn, c, g1, g2, rotor, glow, lamp, puffs, spin: -sgn, pitch: 0, roll: 0, rate: 0 });
  }
  /* the flow lines along the deck, each side of the boots */
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.02, .92), new THREE.MeshBasicMaterial({ map: VB_FLOW.clone(), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.material.map.needsUpdate = true; m.rotation.x = -Math.PI / 2; m.position.set(sx * .125, VB.DECK_Y + .0075, 0); g.add(m); B.flow.push(m); }
  /* the magnetic plates for the boots, and the fins: two swept ventral fins and two winglets at the tail (clear of the rear core) */
  for (const [z, a] of [[-.29, .26], [.29, -.26]]) { const m = new THREE.Group(); m.position.set(0, VB.DECK_Y + .008, z); m.rotation.y = -a; g.add(m);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .008, 28), dark); plate.scale.set(1.2, 1, .62); m.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.11, .005, 6, 32), gold); rim.rotation.x = Math.PI / 2; rim.scale.set(1.2, .62, 1); rim.position.y = .004; m.add(rim); }
  const finMat = new THREE.MeshStandardMaterial({ color: 0x1d2733, metalness: .55, roughness: .3, side: THREE.DoubleSide });
  const finGeo = (h, c) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(c, 0); sh.quadraticCurveTo(c * .78, -h * .4, c * 1.05, -h); sh.quadraticCurveTo(c * .35, -h * .7, 0, 0);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false, curveSegments: 10 }); gg.translate(0, 0, -.004); gg.rotateY(-Math.PI / 2); return gg; };
  for (const sx of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sx * .135, VB.DECK_Y - .012, .34); f.rotation.z = sx * .16; f.add(new THREE.Mesh(finGeo(.15, .2), finMat)); g.add(f);
    const w = new THREE.Group(); w.position.set(sx * .15, VB.DECK_Y + .012, .74); w.rotation.z = sx * -1.95; w.add(new THREE.Mesh(finGeo(.17, .16), finMat)); g.add(w); }
  /* the brake's rings (thrown into the air, so they live in fx), the vapour cone, the ice */
  for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .028, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.visible = false; fx.add(m); B.rings.push({ m, age: 9, life: 1 }); }
  B.cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.9, 28, 1, true), new THREE.MeshBasicMaterial({ map: VB_CONE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); B.cone.visible = false; fx.add(B.cone);
  for (let k = 0; k < 18; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VB_PUFF, color: 0xdff2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.visible = false; fx.add(sp); B.ice.push({ sp, age: 9, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), tw: 6 + Math.random() * 9 }); }
  return B;
}
const _vbA = new THREE.Vector3(), _vbB = new THREE.Vector3(), _vbC = new THREE.Vector3(), _vbD = new THREE.Vector3(), _vbQ = new THREE.Quaternion(), _vbY = new THREE.Vector3(0, 1, 0), _vbCol = new THREE.Color();
function stepVortexBoard(B, S, dt, t) {
  const p = clamp(S.power || 0, -1, 1), a = Math.abs(p), brake = Math.max(0, -p), drive = Math.max(0, p), turn = clamp(S.turn || 0, -1, 1), speed = S.speed || 0, fall = !!S.fall;
  const col = _vbCol.copy(VB.CYAN).lerp(VB.AMBER, clamp(brake * 1.6, 0, 1));
  B.g.updateMatrixWorld(true); B.fx.position.setFromMatrixPosition(B.g.matrixWorld);
  const dirW = _vbD.copy(S.dir || _vbA.set(0, 0, -1)).normalize();
  /* the gimbals: on the ground the cores lean to drive and to brake; falling they stay flat and blow up (driving
     down) or down (braking); always a little into the turn */
  const wantPitch = fall ? 0 : -p * .6, wantRoll = turn * .42, up = fall && p > 0 ? 1 : -1;      /* up: +1 the plume leaves the top of the core */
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
  if (brake > .15 && B.ringT <= 0) { B.ringT = .34 - .2 * brake; const R = B.rings.find(r => r.age >= r.life) || B.rings[0], C = B.cores[B.ringN++ % 2];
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
