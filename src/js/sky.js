/* ------------------------------------------------------------ the clouds
   Florida's real relief is in its sky. Two kinds, both built of soft puffs
   that always face you, lit by the sun — bright crowns, grey-blue
   undersides, a glowing edge when you look toward the light — and fading
   into the haze:
     CUMULUS   fair-weather fields over the land and the sea, bases about
               1 km up. Fly into one to drink, steadily.
     STORMS    Florida's afternoon thunderstorms: towers 12–13 km high with
               an anvil spread downwind, a dark base, a rain curtain to the
               ground and lightning. The ring threads between them. Inside
               one the air is rough, it rains (you drink, as under rain),
               and the cold wet air carries heat away fast.
   Their shadows lie on the ground. Only the puffs near you are drawn, far
   to near, so the iMac draws a few thousand at most. */
const clouds = [], STORMS = [];
const PUFF = { c: [], s: [], a: [], st: [] };          // per puff: centre, size, [height in cloud, toward the sun, variant, alpha], storm (−1 if none)
function puffAdd(x, y, z, size, hfrac, sunw, alpha, storm) {
  PUFF.c.push(x, y, z); PUFF.s.push(size); PUFF.a.push(hfrac, sunw, Math.floor(hash(x * 0.013, z * 0.017) * 4), alpha); PUFF.st.push(storm);
}
const CLOUD_BASE = 220;                                  // ~1.1 km
{
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TH0X = -66 * KM, TH0Z = -38 * KM, THW = 8 * 37 * KM;
  const sx = SUN_DIR.x, sz = SUN_DIR.z;
  /* cumulus: most along the ring, some anywhere on the board */
  for (let k = 0; k < 300; k++) {
    let cx, cz;
    if (rnd() < 0.72) { const i = Math.floor(rnd() * ROWS), o = (rnd() - 0.5) * 2 * 26 * KM; const p = riverAt(i).addScaledVector(N[i], o); cx = p.x; cz = p.z; }
    else { cx = TH0X + rnd() * THW; cz = TH0Z + rnd() * THW; }
    const W = 260 + Math.pow(rnd(), 1.6) * 800, H = W * (0.45 + rnd() * 0.5), n = Math.round(12 + W / 45);
    for (let j = 0; j < n; j++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * W * 0.5, dome = 1 - (r / (W * 0.5)) ** 2 * 0.7;
      const y = CLOUD_BASE + H * Math.pow(rnd(), 0.8) * dome, px = cx + Math.cos(a) * r * 1.15, pz = cz + Math.sin(a) * r;
      const d = Math.hypot(px - cx, y - CLOUD_BASE - H * 0.4, pz - cz) || 1;
      puffAdd(px, Math.max(CLOUD_BASE + 10, y), pz, W * (0.22 + rnd() * 0.28), (y - CLOUD_BASE) / H, ((px - cx) * sx + (y - CLOUD_BASE - H * 0.4) * SUN_DIR.y + (pz - cz) * sz) / d, 0.85, -1);
    }
    clouds.push({ at: new THREE.Vector3(cx, CLOUD_BASE + H * 0.45, cz), r: W * 0.5, h: H, dens: 0.4 + rnd() * 0.5 });
  }
  /* the storms: towers either side of the ring, so it threads between them */
  const at = [0.07, 0.17, 0.27, 0.38, 0.47, 0.58, 0.69, 0.8, 0.9];
  at.forEach((f, k) => {
    const i = Math.floor(f * ROWS), side = k % 2 ? 1 : -1, p = riverAt(i).addScaledVector(N[i], side * (6 + rnd() * 5) * KM);
    const Rc = 900 + rnd() * 500, top = 2400 + rnd() * 350, s = STORMS.length;
    for (let j = 0; j < 200; j++) {                      // the tower: billows stacked to the anvil
      const f2 = Math.pow(rnd(), 0.9), y = CLOUD_BASE + (top * 0.86 - CLOUD_BASE) * f2, rr = Rc * (0.85 - 0.25 * f2) * Math.sqrt(rnd()), a = rnd() * Math.PI * 2;
      const px = p.x + Math.cos(a) * rr + f2 * 300, pz = p.z + Math.sin(a) * rr;
      puffAdd(px, y, pz, Rc * (0.55 + rnd() * 0.45), f2, (Math.cos(a) * sx + Math.sin(a) * sz) * 0.8, 1, s);
    }
    for (let j = 0; j < 80; j++) {                       // the anvil, spread downwind (east) at the top
      const a = rnd() * Math.PI * 2, rr = Rc * 2.6 * Math.sqrt(rnd());
      const px = p.x + Math.cos(a) * rr * 1.3 + Rc * 1.2, pz = p.z + Math.sin(a) * rr * 0.8, y = top * (0.88 + rnd() * 0.1);
      puffAdd(px, y, pz, Rc * (0.7 + rnd() * 0.5), 1, 0.4, 0.8, s);
    }
    for (let j = 0; j < 18; j++) {                       // the dark, flat base
      const a = rnd() * Math.PI * 2, rr = Rc * 1.05 * Math.sqrt(rnd());
      puffAdd(p.x + Math.cos(a) * rr, CLOUD_BASE - 20 + rnd() * 60, p.z + Math.sin(a) * rr, Rc * 0.6, 0, -0.6, 0.95, s);
    }
    STORMS.push({ at: new THREE.Vector3(p.x, 0, p.z), r: Rc, top, next: 2 + rnd() * 8, flash: 0, bolt: null });
    clouds.push({ at: new THREE.Vector3(p.x, top * 0.45, p.z), r: Rc, h: top, dens: 1, storm: s });
  });
  console.log('[moon-racer] sky: ' + (clouds.length - STORMS.length) + ' cumulus, ' + STORMS.length + ' storms, ' + PUFF.s.length + ' puffs');
}
function stormAt(p) { for (const s of STORMS) if (p.y < s.top * 0.9 && Math.hypot(p.x - s.at.x, p.z - s.at.z) < s.r) return s; return null; }

/* the puff: a soft, lumpy blob, four kinds in one texture */
const puffTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let v = 0; v < 4; v++) {
    const ox = (v % 2) * 128, oy = Math.floor(v / 2) * 128;
    for (let k = 0; k < 26; k++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 34, cx = ox + 64 + Math.cos(a) * r, cy = oy + 64 + Math.sin(a) * r * 0.8, R = 14 + rnd() * 22;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
    }
  }
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; return t;
})();
const PUFF_MAX = 4200;
const skyU = { puffTex: { value: puffTex }, sunDir: { value: SUN_DIR }, fogColor: groundU.fogColor, fogNear: groundU.fogNear, fogFar: groundU.fogFar,
  flash: { value: new Array(12).fill(0) }, day: { value: 1 }, litCol: { value: new THREE.Vector3(...PRESET.lit) }, shadeCol: { value: new THREE.Vector3(...PRESET.shade) } };
const puffGeo = new THREE.InstancedBufferGeometry();
{
  const q = new THREE.PlaneGeometry(1, 1); puffGeo.index = q.index; puffGeo.setAttribute('position', q.attributes.position); puffGeo.setAttribute('uv', q.attributes.uv);
  puffGeo.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
  puffGeo.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
  puffGeo.setAttribute('ist', new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX), 1).setUsage(THREE.DynamicDrawUsage));
  puffGeo.instanceCount = 0;
}
const puffs = new THREE.Mesh(puffGeo, new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false,
  vertexShader: `attribute vec4 ip, ia; attribute float ist; varying vec2 vUv; varying vec4 vA; varying float vS, vD, vNear; varying vec3 vC;
    void main(){
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      float rot = ia.z * 1.7 + ip.x * 0.0003; vec2 p = vec2(cos(rot) * position.x - sin(rot) * position.y, sin(rot) * position.x + cos(rot) * position.y);
      vec3 w = ip.xyz + (right * p.x + up * p.y * 0.8) * ip.w;
      float cell = ia.z; vUv = (uv + vec2(mod(cell, 2.0), floor(cell / 2.0))) * 0.5;
      vA = ia; vS = ist; vC = ip.xyz; vD = length(ip.xyz - cameraPosition); vNear = smoothstep(ip.w * 0.25, ip.w * 0.9, vD);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
  fragmentShader: `uniform sampler2D puffTex; uniform vec3 sunDir, fogColor; uniform float fogNear, fogFar, flash[12], day; uniform vec3 litCol, shadeCol;
    varying vec2 vUv; varying vec4 vA; varying float vS, vD, vNear; varying vec3 vC;
    void main(){
      float storm = step(-0.5, vS);
      float a = min(1.0, texture2D(puffTex, vUv).a * vA.w * (1.25 + 1.1 * storm)) * vNear;   // a storm is dense: it hides what is behind it
      if (a < 0.01) discard;
      float lit = clamp(0.25 + 0.75 * vA.x + 0.3 * vA.y, 0.0, 1.15);
      lit = mix(lit, clamp(0.05 + 0.9 * vA.x * vA.x + 0.25 * vA.y, 0.0, 1.1), storm);       // a storm is dark through its body, lit only at the crown and the anvil
      vec3 shade = mix(shadeCol, shadeCol * 0.4, storm);
      vec3 col = mix(shade, litCol, lit);
      vec3 V = normalize(vC - cameraPosition);
      col += litCol * pow(max(dot(V, sunDir), 0.0), 6.0) * (1.0 - a) * 0.9 * (1.0 - 0.75 * storm);   // the silver lining, looking into the sun
      int si = int(vS + 0.5); float fl = 0.0;
      for (int k = 0; k < 12; k++) if (k == si) fl = flash[k];
      col += vec3(0.85, 0.88, 1.0) * fl * storm * 1.4;
      col *= 0.12 + 0.88 * day;
      float f = smoothstep(fogNear, fogFar * 1.2, vD);
      gl_FragColor = vec4(mix(col, fogColor, f * 0.85), a * (1.0 - f * 0.6));
      #include <colorspace_fragment>
    }` }));
puffs.frustumCulled = false; puffs.renderOrder = 2; scene.add(puffs);
const PUFF_N = PUFF.s.length, _order = new Int32Array(PUFF_N), _dist = new Float32Array(PUFF_N);
let skyAt = -9;
function skyCull() {                                    // the puffs near you, far to near
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, R = 26000 + cy * 3, R2 = R * R;
  let n = 0;
  for (let k = 0; k < PUFF_N; k++) { const dx = PUFF.c[k * 3] - cx, dy = PUFF.c[k * 3 + 1] - cy, dz = PUFF.c[k * 3 + 2] - cz, d = dx * dx + dy * dy + dz * dz;
    if (d < R2) { _order[n] = k; _dist[k] = d; n++; } }
  const idx = Array.prototype.slice.call(_order, 0, n).sort((a, b) => _dist[b] - _dist[a]).slice(Math.max(0, n - PUFF_MAX));
  const ip = puffGeo.attributes.ip.array, ia = puffGeo.attributes.ia.array, st = puffGeo.attributes.ist.array;
  idx.forEach((k, j) => {
    ip[j * 4] = PUFF.c[k * 3]; ip[j * 4 + 1] = PUFF.c[k * 3 + 1]; ip[j * 4 + 2] = PUFF.c[k * 3 + 2]; ip[j * 4 + 3] = PUFF.s[k];
    ia[j * 4] = PUFF.a[k * 4]; ia[j * 4 + 1] = PUFF.a[k * 4 + 1]; ia[j * 4 + 2] = PUFF.a[k * 4 + 2]; ia[j * 4 + 3] = PUFF.a[k * 4 + 3]; st[j] = PUFF.st[k];
  });
  puffGeo.instanceCount = idx.length;
  puffGeo.attributes.ip.needsUpdate = puffGeo.attributes.ia.needsUpdate = puffGeo.attributes.ist.needsUpdate = true;
}
/* the rain under each storm: a soft grey curtain to the ground */
const rainTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  for (let k = 0; k < 220; k++) { const px = Math.random() * 128, a = 0.05 + Math.random() * 0.12; x.strokeStyle = 'rgba(200,208,220,' + a + ')'; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(px, 0); x.lineTo(px - 6, 256); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(120,128,140,.55)'); g.addColorStop(0.75, 'rgba(120,128,140,.35)'); g.addColorStop(1, 'rgba(120,128,140,0)');
  x.globalCompositeOperation = 'source-over'; x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
for (const s of STORMS) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.85, s.r * 0.95, CLOUD_BASE, 24, 1, true),
    new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.75 }));
  m.material.map = rainTex.clone(); m.material.map.repeat.set(6, 1); m.material.map.needsUpdate = true;
  m.position.set(s.at.x, CLOUD_BASE / 2, s.at.z); m.renderOrder = 1; scene.add(m); s.rain = m;
  const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 14 }, () => new THREE.Vector3())),
    new THREE.LineBasicMaterial({ color: new THREE.Color(3, 3, 3.4), toneMapped: false, transparent: true }));
  bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt); s.bolt = bolt;
}
/* their shadows on the ground, drawn once into a map over the theater board */
{
  const c = document.createElement('canvas'), SZ = 1024; c.width = c.height = SZ; const x = c.getContext('2d');
  const E0 = -66 * KM, Z0 = -38 * KM, W = 8 * 37 * KM, k = SZ / W, ox = -SUN_DIR.x / SUN_DIR.y, oz = -SUN_DIR.z / SUN_DIR.y;
  x.fillStyle = '#000'; x.fillRect(0, 0, SZ, SZ);
  for (const cl of clouds) {
    const h = cl.storm !== undefined ? CLOUD_BASE + 400 : cl.at.y, px = (cl.at.x + ox * h - E0) * k, pz = (cl.at.z + oz * h - Z0) * k, R = cl.r * k * (cl.storm !== undefined ? 1.3 : 0.9);
    const g = x.createRadialGradient(px, pz, 0, px, pz, Math.max(1.5, R)); g.addColorStop(0, cl.storm !== undefined ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(px - R, pz - R, 2 * R, 2 * R);
  }
  const t = new THREE.CanvasTexture(c); t.flipY = false; groundU.shadowTex.value = t;
}
/* every frame: which puffs, the lightning, and the white inside a cloud */
const _bp = new THREE.Vector3();
function skyStep(dt) {
  if (clock - skyAt > 0.25 || Math.abs(camera.position.y - (skyStep.y || 0)) > 400) { skyAt = clock; skyStep.y = camera.position.y; skyCull(); }
  for (let k = 0; k < STORMS.length; k++) {
    const s = STORMS[k]; s.next -= dt; s.flash = Math.max(0, s.flash - dt * 5);
    if (s.next <= 0) {
      s.next = 3 + Math.random() * 9; s.flash = 1;
      const pts = [], a = new THREE.Vector3(s.at.x + (Math.random() - 0.5) * s.r, CLOUD_BASE, s.at.z + (Math.random() - 0.5) * s.r);
      for (let j = 0; j < 14; j++) { const f = j / 13; pts.push(new THREE.Vector3(a.x + (Math.random() - 0.5) * 120 * (j > 0 && j < 13), CLOUD_BASE * (1 - f), a.z + (Math.random() - 0.5) * 120 * (j > 0 && j < 13))); }
      s.bolt.geometry.setFromPoints(pts); s.bolt.visible = true; s.boltT = 0.16;
    }
    if (s.bolt.visible && (s.boltT -= dt) <= 0) s.bolt.visible = false;
    skyU.flash.value[k] = s.flash;
  }
}
const cl_white = k => 0xe8edf2;                          // the colour inside a cloud
