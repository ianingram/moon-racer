/* ==== vapour: the air made visible, and the wings that sweep
   The sound barrier, as the race has it, is MACH1 units a second. Through the transonic window (Mach 0.85 to 1.15) the
   air condenses where its pressure drops: a vapour cone collars the craft, peaking at Mach 1, brightest in wet air and
   when she is slowing hard through it; crossing the barrier either way leaves a ring of vapour and a boom. From every
   wingtip runs a vortex, white where it is loaded (banking, pulling up, turning, braking) and faint when the wings are
   unloaded; flaps let down at speed shed their own from their outer ends; and under heavy load the wings' tops fog over.
   It all wants moisture: thick air and the deck or a cloud show the most, the thin dry air high up the least.
   The wings sweep with speed, as the Tomcat's do: forward when slow (flaps and slats free), going back through the
   transonic window and the supersonic, and folded right back into a delta in hypersonic mode, from Mach 4. */
const MACH1 = 260;
const HYPER = 4;
const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, w) => Math.exp(-(x * x) / (2 * w * w));
/* the sweep schedule: 0 forward, 0.8 by Mach 3.2, all the way back in hypersonic mode */
const sweepFor = M => M < 0.85 ? 0 : M < HYPER ? 0.8 * smoothstep(0.85, 3.2, M) : 1;

const VAP = (() => {
  const N = 44, DT = 0.05, LIFE = N * DT;                         // samples per trail, seconds between, the trail's life
  const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  /* a soft vapour texture for the cone and the wing fog: streaks along v, fading at both ends */
  const tex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const v = j / 127, u = i / 127;
      const streak = 0.55 + 0.45 * Math.sin(u * 40 + Math.sin(u * 13) * 3) * Math.sin(u * 23 + 1.7);
      const a = Math.pow(Math.sin(Math.PI * v), 1.6) * (0.45 + 0.55 * streak), k = (j * 128 + i) * 4;
      im.data[k] = 240; im.data[k + 1] = 246; im.data[k + 2] = 255; im.data[k + 3] = Math.max(0, Math.min(255, a * 255)); }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();

  function trail(tip) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 4), idx = [];
    for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, trailMat); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    return { tip, P: Array.from({ length: N }, () => new THREE.Vector3()), A: new Float32Array(N), T: new Float32Array(N).fill(LIFE), clock: 0, live: false, mesh, geo, pos, col };
  }
  const _w = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Vector3();
  function stepTrail(tr, dt, str) {
    tr.tip.obj.localToWorld(_w.copy(tr.tip.at));
    for (let i = 0; i < N; i++) tr.T[i] += dt;
    tr.clock += dt;
    if (tr.clock >= DT || !tr.live) {                                // a new sample at the head
      tr.clock = 0;
      for (let i = N - 1; i > 0; i--) { tr.P[i].copy(tr.P[i - 1]); tr.A[i] = tr.A[i - 1]; tr.T[i] = tr.T[i - 1]; }
      if (!tr.live) { for (const p of tr.P) p.copy(_w); tr.A.fill(0); tr.live = true; }
      tr.T[0] = 0;
    }
    tr.P[0].copy(_w); tr.A[0] = str;
    let any = false;
    for (let i = 0; i < N; i++) {
      const a = tr.A[i] * Math.pow(Math.max(0, 1 - tr.T[i] / LIFE), 1.4), w = 0.1 + tr.T[i] * 0.55;
      if (a > 0.004) any = true;
      _d.copy(tr.P[Math.min(N - 1, i + 1)]).sub(tr.P[Math.max(0, i - 1)]);
      _c.copy(camera.position).sub(tr.P[i]);
      _s.crossVectors(_d, _c); const L = _s.length(); if (L > 1e-6) _s.multiplyScalar(w / L); else _s.set(0, w, 0);
      const k = i * 6; tr.pos[k] = tr.P[i].x + _s.x; tr.pos[k + 1] = tr.P[i].y + _s.y; tr.pos[k + 2] = tr.P[i].z + _s.z;
      tr.pos[k + 3] = tr.P[i].x - _s.x; tr.pos[k + 4] = tr.P[i].y - _s.y; tr.pos[k + 5] = tr.P[i].z - _s.z;
      const c = i * 8, edge = i === 0 ? 0 : a; for (const o of [0, 4]) { tr.col[c + o] = 0.93; tr.col[c + o + 1] = 0.96; tr.col[c + o + 2] = 1; tr.col[c + o + 3] = edge; }
    }
    tr.mesh.visible = any;
    tr.geo.attributes.position.needsUpdate = true; tr.geo.attributes.color.needsUpdate = true;
  }

  /* one set per craft: its tip trails, its vapour cone, and its memory of speed and heading */
  function attach(craft) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(5.2, 8.5, 36, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff }));
    cone.geometry.rotateX(-Math.PI / 2); cone.position.set(0, 1.0, 1.2); cone.renderOrder = 7; craft.add(cone);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(3.6, 6.0, 30, 1, true), cone.material); inner.geometry.rotateX(-Math.PI / 2); inner.position.set(0, 1.0, 0.4); inner.renderOrder = 7; craft.add(inner);
    const V = { craft, cone, trails: (craft.userData.tips || []).map(trail), v0: 0, yaw0: null, sweep: 0, M0: 0, decel: 0 };
    craft.userData.vap = V; return V;
  }
  /* each frame: c = { v, yaw, roll, pitch, flap, hum, dt } */
  function step(V, c) {
    const dt = Math.max(1e-3, c.dt), M = c.v / MACH1;
    const dv = (c.v - V.v0) / dt; V.v0 = c.v;
    V.decel += (Math.max(0, -dv) / 400 - V.decel) * Math.min(1, dt * 4);            // how hard she is slowing
    const yr = V.yaw0 == null ? 0 : Math.atan2(Math.sin(c.yaw - V.yaw0), Math.cos(c.yaw - V.yaw0)) / dt; V.yaw0 = c.yaw;
    const load = Math.min(1.5, Math.abs(c.roll) * 0.6 + Math.abs(c.pitch) * 0.9 + Math.abs(yr) * 0.6 + V.decel * 0.8);
    const spd = smoothstep(0.55, 1.0, M), trans = gauss(M - 1, 0.1), hyper = smoothstep(3, HYPER, M);
    for (const tr of V.trails) {
      let s;
      if (tr.tip.kind === 'flap') s = c.hum * c.flap * smoothstep(0.3, 0.9, M) * 0.9;
      else s = c.hum * spd * (0.12 + 0.75 * load + 0.5 * trans + 0.2 * hyper);
      stepTrail(tr, dt, Math.min(0.85, s));
    }
    /* the cone: at Mach 1, a flicker, wider as she slows through it */
    const k = c.hum * trans * (0.7 + 0.9 * Math.min(1, V.decel)) * (0.8 + 0.2 * Math.sin(performance.now() * 0.03));
    V.cone.material.opacity = Math.min(0.95, k * 1.6); V.cone.visible = k > 0.01;
    V.cone.scale.setScalar(0.9 + 0.25 * Math.min(1, V.decel) + 0.1 * (M - 1)); V.craft.children.forEach(o => { if (o.material === V.cone.material && o !== V.cone) o.visible = V.cone.visible; });
    /* the barrier, crossed either way */
    const crossed = (V.M0 < 1) !== (M < 1) && Math.abs(c.v - V.M0 * MACH1) < 200; V.M0 = M;
    /* the wings: eased toward the schedule (the flaps come up as they go back) */
    V.sweep += (sweepFor(M) - V.sweep) * Math.min(1, dt * 0.9);
    sweepCraft(V.craft, V.sweep);
    return { M, crossed, up: M >= 1, load, sweep: V.sweep };
  }
  /* the ring a barrier crossing leaves: a thin disc of vapour, swelling and fading */
  const RING = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 63);
    g.addColorStop(0, 'rgba(240,246,255,0)'); g.addColorStop(0.55, 'rgba(240,246,255,0.15)'); g.addColorStop(0.8, 'rgba(245,249,255,0.9)'); g.addColorStop(1, 'rgba(240,246,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const rings = [];
  function boom(at, yaw, hum) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: RING, transparent: true, opacity: 0.45 * (0.4 + hum), depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(at); m.rotation.set(0, -yaw, 0); m.renderOrder = 7; scene.add(m); rings.push({ m, t: 0 });
  }
  function stepRings(dt) {
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.m.scale.setScalar(5 + r.t * 55); r.m.material.opacity *= Math.pow(0.15, dt);
      if (r.t > 1.6) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(i, 1); } }
  }
  return { attach, step, boom, stepRings };
})();
/* the humidity the vapour wants: thick air, and water under or around her */
function humidity(rho, wetK) { return Math.min(1, (0.3 + 0.7 * wetK) * (0.35 + 0.65 * rho)); }
const PV = VAP.attach(craft);
RIVALS.forEach(R => { R.vap = VAP.attach(R.mesh); });
