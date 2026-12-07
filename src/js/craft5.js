/* ==== the Moon Racer fleet: five craft, one for each piece of the back row (built in the sandbox as concepts, Nov 2026).
   A car designer's body on the original plan, a near-rectangular hull with four fins raked down where a car's wheels
   would be, each piece its own school of design so it reads from behind, which is how the race sees it:
     King   the Grand Tourer, coke-bottle: a pinched waist between flared haunches; level royal fins, squared
     Queen  the Streamliner: pontoon fenders, a riveted gold spine, three engines; the widest royal fins, swept
     Rook   the Tower coupé: the squarest, a glass tower for a cabin with gold battlements, a crenellated tail fin
     Bishop the Mitre coupé: slimmer, a tall pointed mitre with its glowing slit, one diagonal gold crease
     Knight the open-wheel Roadster: pods on double wishbones, a bubble canopy, a gold mane, Hornet twin tails
   All share the gold shoulder line, a dorsal and a tail fin, the full-width light bar and the intake grille. White
   flies pearl, Black flies Manor oak; the light is the side's colour. Bow to -Z, about 12.5 units long. */
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const buildCraft5 = (() => {
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
/* ==== shapes */
const cr = (p0, p1, p2, p3, t) => 0.5 * (2*p1 + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t);
function smooth(keys, steps) {               // keys: arrays of numbers; Catmull-Rom between them
  const out = [];
  for (let i = 0; i < keys.length - 1; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, a = keys[Math.max(0, i-1)], b = keys[i], c = keys[i+1], d = keys[Math.min(keys.length-1, i+2)];
    out.push(b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)));
  }
  out.push(keys[keys.length-1]); return out;
}
/* a body lofted along z through superellipse sections [z, halfWidth, top, bottom, n, yCentre] */
/* LITE: the board's build, for many craft seen from afar: fewer segments, no belly, no seams (set by build()) */
let LITE = false;
function loft(keys, steps = 8, seg = 40) {
  if (LITE) { steps = Math.max(3, steps >> 1); seg = 20; }
  const S = smooth(keys, steps), pos = [], idx = [];
  for (const [z, w, t, b, n, y] of S) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / n;
    pos.push(w * Math.sign(c) * Math.abs(c) ** e, y + (s > 0 ? t : b) * Math.sign(s) * Math.abs(s) ** e, z);
  }
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j*seg+i, b = j*seg+(i+1)%seg, c = a+seg, d = b+seg; idx.push(a, b, c, b, d, c);   // outward
  }
  for (const [j, flip] of [[0, 1], [S.length-1, 0]]) {
    const ci = pos.length / 3, [z, , , , , y] = S[j]; pos.push(0, y, z);
    for (let i = 0; i < seg; i++) { const a = j*seg+i, b = j*seg+(i+1)%seg; idx.push(...(flip ? [ci, b, a] : [ci, a, b])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* a wing through stations [x, y, zLeading, chord, thickness]: a true section, leading edge forward (-z) */
function wing(stations, mirror) {
  const K = LITE ? 7 : 14, pos = [], idx = [], ring = 2 * K;
  const yt = u => 5 * (0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u**3 - 0.1015*u**4);
  for (const [x, y, z0, ch, th] of stations) {
    for (let i = 0; i < ring; i++) {
      const top = i < K, u = top ? (1 - Math.cos(Math.PI * i / (K-1))) / 2 : (1 - Math.cos(Math.PI * (ring-1-i) / (K-1))) / 2;
      pos.push(x * mirror, y + (top ? 1 : -1) * yt(u) * th * ch * 0.5 + ch * 0.04 * Math.sin(Math.PI*u), z0 + u * ch);
    }
  }
  for (let j = 0; j < stations.length - 1; j++) for (let i = 0; i < ring; i++) {
    const a = j*ring+i, b = j*ring+(i+1)%ring, c = a+ring, d = b+ring; idx.push(...(mirror > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.le = stations.map(([x, y, z]) => new THREE.Vector3(x * mirror, y, z)); return g;
}
const tube = (pts, r, mat, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * (LITE ? 3 : 12), r, LITE ? 4 : 8, closed), mat);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ==== materials */
const M = {
  gold: new THREE.MeshStandardMaterial({ color: 0xd4af50, metalness: 1, roughness: 0.28, envMap: env }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb8862e, metalness: 1, roughness: 0.4, envMap: env }),
  dark: new THREE.MeshStandardMaterial({ color: 0x23201c, metalness: 0.8, roughness: 0.35, envMap: env }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0e1820, metalness: 0.2, roughness: 0.05, clearcoat: 1, envMap: env, envMapIntensity: 1.6 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc4202c, roughness: 0.8, side: THREE.DoubleSide }),
};
const lacquer = (c, extra = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, ...extra });
const CACHE = new Map(), cached = (k, f) => CACHE.get(k) || (CACHE.set(k, f()), CACHE.get(k));
const glow = c => cached('g' + c, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), toneMapped: false, fog: false }));
const plasma = (c, o) => cached('p' + c + ':' + o, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
let NEON = 0x35e6ff;

/* ==== the engine flame (29 Nov). Not a solid cone: a soft plume shaded to fade along its length and at its edges,
   white-hot at the nozzle, with shock diamonds down it once she is pushing hard. thrust(g, k, t) sets it each frame:
   k 0 is parked (only the nozzle's idle glow, no plume), 1 full power; t (seconds) makes it flicker. A craft nobody
   drives keeps a steady middle setting. */
const PLUME_VS = `varying float vS; varying vec3 vN, vV;
  void main(){ vS = position.z; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const PLUME_FS = `uniform vec3 col; uniform float k, t; varying float vS; varying vec3 vN, vV;
  void main(){
    float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);          // soft at the silhouette: no hard cone
    float fall = pow(1.0 - vS, 1.7);                                         // fading toward its tail
    float flick = 0.86 + 0.14 * sin(t * 47.0 + vS * 26.0) * sin(t * 13.0 + 1.7);
    float dia = max(0.0, k - 0.55) * 2.2 * pow(max(0.0, cos(vS * 25.13 - 0.5)), 6.0) * (1.0 - vS);   // shock diamonds, hard on the power
    vec3 c = mix(col, vec3(1.0), clamp(smoothstep(0.32, 0.0, vS) * 0.75 + dia, 0.0, 1.0));
    float a = edge * fall * flick * (0.3 + 0.7 * k) + dia * edge * 0.8;
    gl_FragColor = vec4(c * 1.5, a);
  }`;
let PLUME_GEO = null, FLAMES = null;
const FL = () => FLAMES || (FLAMES = flameSet(NEON));
const plumeGeo = () => PLUME_GEO || (PLUME_GEO = new THREE.CylinderGeometry(1, 0.2, 1, 24, 10, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5));   // nozzle at z 0, tail at z 1
function flameSet(hue) {
  return { neon: new THREE.Color(hue), list: [],
    /* the pod burners (6 Dec 2026): one material for all four, driven by thrust() the way the nozzle cores
       are. A core that is venting properly burns harder, so the drawings on the shop wall say it should. */
    burn: new THREE.MeshBasicMaterial({ color: new THREE.Color(hue), transparent: true, opacity: .34,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    core: new THREE.MeshBasicMaterial({ color: new THREE.Color(hue), toneMapped: false, fog: false }),
    /* the four lift posts under the belly (6 Dec 2026). Their own core colour and their own plume material,
       with their own k: at cruise the mains are at full throttle and the posts must be cold, and in the
       hover it is the other way about. thrust()'s fourth argument drives these and nothing else. */
    liftCore: new THREE.MeshBasicMaterial({ color: new THREE.Color(hue), toneMapped: false, fog: false }),
    /* the Rook's aft heat pipes: dull brass cold, running orange under power. Driven here rather than
       given a fixed colour because what they carry is the heat the engines are making. */
    pipe: new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .95, roughness: .34, emissive: new THREE.Color(0x120803), envMap: env }),
    strobeCore: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x000000), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
    strobeHalo: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x000000), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
    liftMat: new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(hue) }, k: { value: 0 }, t: { value: 0 } }, vertexShader: PLUME_VS, fragmentShader: PLUME_FS,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    mat: new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(hue) }, k: { value: 0.45 }, t: { value: 0 } }, vertexShader: PLUME_VS, fragmentShader: PLUME_FS,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }) };
}
function thrust(g, k, t = 0, lift = 0) {
  const F = g.userData.flames; if (!F) return; k = Math.max(0, Math.min(1, k)); lift = Math.max(0, Math.min(1, lift));
  F.mat.uniforms.k.value = k; F.mat.uniforms.t.value = t;
  if (F.liftMat) { F.liftMat.uniforms.k.value = lift; F.liftMat.uniforms.t.value = t; }
  if (F.liftCore) F.liftCore.color.copy(F.neon).multiplyScalar(0.16 + 1.6 * lift);   // the post mouths: a bare ember parked, white under her weight
  if (F.pipe) F.pipe.emissive.setRGB(.06 + .95 * k, .018 + .30 * k, .006 + .05 * k);
  if (F.strobeCore) {                                                 // two hard flashes 100 ms apart, then dark for a second
    /* 0.030 of the period is about 35 ms: short enough to read as a strobe, long enough that a frame
       always lands inside it even on a 30 fps machine. At 0.016 the flash fell between frames. */
    const ph = (t % 1.15) / 1.15, bang = p => Math.exp(-Math.pow((ph - p) / 0.030, 2));
    const s = Math.max(bang(0.03), bang(0.125));
    F.strobeCore.color.setRGB(5.5 * s, 5.5 * s, 5.2 * s);
    F.strobeHalo.color.copy(F.neon).multiplyScalar(2.4 * s); F.strobeHalo.opacity = 0.75 * s;
  }
  F.core.color.copy(F.neon).multiplyScalar(0.28 + 1.4 * k);              // the nozzle: a low glow at idle, bright under power
  if (F.burn) { const fl = 1 + 0.05 * Math.sin(t * 19) + 0.03 * Math.sin(t * 43);   // the pod burners, with a little unrest in them
    F.burn.color.copy(F.neon).multiplyScalar((0.22 + 1.5 * k) * fl); F.burn.opacity = Math.min(1, (0.26 + 0.6 * k) * fl); }
  for (const e of F.list) {
    const kk = e.lift ? lift : k;
    e.fl.visible = kk > 0.02;
    if (!e.fl.visible) continue;
    const len = e.len * (0.2 + 1.0 * kk) * (1 + 0.05 * Math.sin(t * 31 + e.r * 13) + 0.03 * Math.sin(t * 67 + e.r));
    const w = e.r * 0.82 * (0.7 + 0.35 * kk);
    e.p.scale.set(w, w, len); e.hot.scale.setScalar(0.5 + 0.5 * kk);
  }
}
/* an engine: lipped ring, dark throat, the nozzle's glow, and its flame aft (+z) */
function engine(g, x, y, z, r, len = 3, ring = M.gold) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 12, 36), ring); t.position.set(x, y, z); g.add(t);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.8, r * 1.4, 32, 1, true), M.dark); can.rotation.x = Math.PI/2; can.position.set(x, y, z - r * 0.7); g.add(can);
  const F = FLAMES || (FLAMES = flameSet(NEON));
  const core = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 32), F.core); core.position.set(x, y, z - r * 0.15); g.add(core);
  const fl = new THREE.Group(); fl.position.set(x, y, z - r * 0.12); g.add(fl);         // the flame: its own, never merged
  const hot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.4, 24), glow(0xffffff)); hot.position.z = 0.005; fl.add(hot);
  const p = new THREE.Mesh(plumeGeo(), F.mat); p.renderOrder = 6; fl.add(p);
  F.list.push({ fl, p, hot, len: len * 1.5, r });
}
function intake(g, x, y, z, r, sx = 1, sy = 1) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 12, 36), M.gold); t.scale.set(sx, sy, 1); t.position.set(x, y, z); g.add(t);
  const d = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), cached('throat', () => new THREE.MeshBasicMaterial({ color: 0x05080a }))); d.scale.set(sx, sy, 1); d.rotation.y = Math.PI; d.position.set(x, y, z + 0.05); g.add(d);
  const n = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r * 0.9, 32), plasma(NEON, 0.55)); n.scale.set(sx, sy, 1); n.rotation.y = Math.PI; n.position.set(x, y, z + 0.08); g.add(n);
}
/* ==== the pod mouths (6 Dec 2026). loft() caps both its ends, so a ring set on the end station has the
   cap's paint sitting behind it: a gold hoop over a white disc, which is exactly what the first pass drew,
   with its dark throat hidden behind the cap. A real nozzle stands proud of the body instead, and you see
   down it. Both of these build outward from the pod's end station, so the cap becomes their hidden
   backstop, and both are open barrels with something to look at at the bottom.

   d is which way the mouth faces: -1 forward, +1 aft. The exhaust follows the F/A-18: a convergent shroud
   of overlapping flaps, the gold lip on its trailing rim, and the burner deep inside. */
const DOORWAY = () => cached('doorway', () => new THREE.MeshStandardMaterial({ color: 0x14181c, metalness: .5,
  roughness: .62, envMap: env, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
const DOORIN = () => cached('doorin', () => new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: .55,
  roughness: .52, envMap: env, side: THREE.DoubleSide }));
const COLDPIPE = () => cached('coldpipe', () => new THREE.MeshStandardMaterial({ color: 0xbfe4f0, metalness: .92, roughness: .22, emissive: 0x16323c, envMap: env }));
const DUCT = () => cached('duct', () => new THREE.MeshStandardMaterial({ color: 0x0c0e11, metalness: .85, roughness: .5, side: THREE.DoubleSide, envMap: env }));
const canvasMat = (key, w, h, draw, extra = {}) => cached(key, () => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (extra.wrap) t.wrapS = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, metalness: .9, roughness: .42, side: THREE.DoubleSide, envMap: env });
});
/* the fan you see down the intake: a spinner and a ring of blades, skewed like a compressor stage */
const fanMat = () => canvasMat('fanface', 256, 256, (x) => {
  x.fillStyle = '#06080a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { x.save(); x.translate(128, 128); x.rotate(i / 26 * Math.PI * 2);
    const g = x.createLinearGradient(20, 0, 120, 0); g.addColorStop(0, '#31363d'); g.addColorStop(1, '#0b0d10');
    x.fillStyle = g; x.beginPath(); x.moveTo(20, -4); x.lineTo(120, -15); x.lineTo(120, 6); x.lineTo(20, 5); x.closePath(); x.fill(); x.restore(); }
  const s = x.createRadialGradient(118, 118, 2, 128, 128, 30); s.addColorStop(0, '#4a5058'); s.addColorStop(1, '#0e1114');
  x.fillStyle = s; x.beginPath(); x.arc(128, 128, 29, 0, 7); x.fill();
  x.strokeStyle = 'rgba(212,175,80,.45)'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 29, 0, 7); x.stroke();
});
/* the back of the burner: the flame holder's struts and the rings of the liner */
const burnerMat = () => canvasMat('burner', 256, 256, (x) => {
  x.fillStyle = '#05070a'; x.fillRect(0, 0, 256, 256);
  for (const [r, c] of [[112, '#1b2026'], [88, '#141a20'], [64, '#10161c'], [40, '#0c1116']]) {
    x.strokeStyle = c; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }
  x.strokeStyle = '#242a31'; x.lineWidth = 9;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    x.beginPath(); x.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); }
  x.fillStyle = '#080a0d'; x.beginPath(); x.arc(128, 128, 24, 0, 7); x.fill();
});
/* the shroud's overlapping flaps, drawn round the circumference */
const petalMat = () => canvasMat('petal', 512, 64, (x, w, h) => {
  const N = 16, s = w / N;
  for (let i = 0; i < N; i++) { const x0 = i * s;
    const g = x.createLinearGradient(x0, 0, x0 + s, 0);
    g.addColorStop(0, '#090a0c'); g.addColorStop(.32, '#3c4046'); g.addColorStop(.7, '#22262b'); g.addColorStop(1, '#090a0c');
    x.fillStyle = g; x.fillRect(x0, 0, s, h);
    x.fillStyle = 'rgba(212,175,80,.45)'; x.fillRect(x0 + s - 1.6, 0, 1.6, h); }
}, { wrap: true });

function inlet(g, x, y, z, R, d) {
  const D = .30, zo = z + d * D;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R, R * .085, 10, 36), M.gold); lip.position.set(x, y, zo); g.add(lip);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(R * .96, R * .80, D, 28, 1, true), DUCT());
  c.rotation.x = d > 0 ? Math.PI / 2 : -Math.PI / 2; c.position.set(x, y, z + d * D / 2); g.add(c);
  const f = new THREE.Mesh(new THREE.CircleGeometry(R * .80, 32), fanMat());
  f.position.set(x, y, z + d * .02); if (d < 0) f.rotation.y = Math.PI; g.add(f);
}
/* ==== the Rook's mouths (6 Dec 2026). She is a fortress, not a fighter, so she does not get the
   King's round fan and petal nozzles: she gets a portcullis. A square gold lip standing out from the
   pod, a dark throat behind it and a row of bars across, which is the same idea as the letterbox
   grille already on her nose. The dark face sits just proud of the loft's end cap, as the King's
   burner does, or the white paint of the cap shows through the bars. */
function portcullis(g, x, y, z, R, d, hot) {
  const W = R * 1.75, H = R * 1.35, D = .20, t = R * .11;
  /* the dark face has to cover the loft's whole end cap, not just the opening: at the first cut it was
     the size of the gate, so a ring of white paint showed round it and the gate read as propped against
     the pod rather than set into it. Square and a little larger than the cap, which suits her. */
  const face = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.25, R * 2.05), DUCT());
  face.position.set(x, y, z + d * .03); if (d < 0) face.rotation.y = Math.PI; g.add(face);
  for (const [bw, bh, ox, oy] of [[W, t, 0, H / 2], [W, t, 0, -H / 2], [t, H + t * 2, W / 2, 0], [t, H + t * 2, -W / 2, 0]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, D), DUCT()); w.position.set(x + ox, y + oy, z + d * D / 2); g.add(w); }
  for (const [bw, bh, ox, oy] of [[W + t * 2, t, 0, H / 2 + t / 2], [W + t * 2, t, 0, -H / 2 - t / 2], [t, H + t * 3, W / 2 + t / 2, 0], [t, H + t * 3, -W / 2 - t / 2, 0]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, t * 1.4), M.gold); l.position.set(x + ox, y + oy, z + d * D); g.add(l); }
  /* The verticals are not bars, they are pipes (Ian, 6 Dec): she runs fast and turns square corners,
     so she has to dump and recover heat faster than the others, and each grate is a heat exchanger --
     a header top and bottom with the pipes run between them. Which way it works depends only on where
     it sits: the forward grates run cold, the aft ones carry the heat away and glow with the throttle. */
  /* A row of bars read as a grille; raking them back would only have read as period (Ian, 6 Dec). The
     core is one run of pipe coiled into a SQUARE spiral instead -- a coil packs far more surface into
     the same frontal area than straight tubes do, which is the whole point for a craft that has to
     shed heat through an opening this small, and keeping the spiral rectilinear keeps it hers rather
     than making it ornament. Catmull rounds the corners, as a real bent pipe is radiused. */
  const FL = FLAMES || (FLAMES = flameSet(NEON)), pm = hot ? FL.pipe : COLDPIPE(), pz = z + d * (D - t);
  const sp = (() => { const q = []; let L = -(W / 2 - t * .7), R = W / 2 - t * .7, B = -(H / 2 - t * .7), T = H / 2 - t * .7, st = H / 8;
    q.push([L, B]);
    while (R - L > st * 1.6 && T - B > st * 1.6) { q.push([R, B], [R, T], [L, T]); L += st; q.push([L, B + st]); B += st; R -= st; T -= st; }
    return q; })();
  g.add(tube(sp.map(([a, b]) => V(x + a, y + b, pz)), t * .36, pm));
  for (const [a, b] of [sp[0], sp[sp.length - 1]])                   // where the run enters and leaves, back into the throat
    g.add(tube([V(x + a, y + b, pz), V(x + a, y + b, pz - d * D * .75)], t * .30, pm));
  if (hot) { const F = FLAMES || (FLAMES = flameSet(NEON));
    const n = new THREE.Mesh(new THREE.PlaneGeometry(W * .84, H * .84), F.burn);
    n.position.set(x, y, z + d * .08); if (d < 0) n.rotation.y = Math.PI; g.add(n); }
}
function jet(g, x, y, z, R, d) {
  const D = .42, zo = z + d * D;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(R * .84, R, D, 28, 1, true), petalMat());
  p.rotation.x = d > 0 ? Math.PI / 2 : -Math.PI / 2; p.position.set(x, y, z + d * D / 2); g.add(p);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R * .84, R * .075, 10, 32), M.gold); lip.position.set(x, y, zo); g.add(lip);
  const b = new THREE.Mesh(new THREE.CircleGeometry(R * .80, 32), burnerMat());
  b.position.set(x, y, z + d * .03); if (d < 0) b.rotation.y = Math.PI; g.add(b);
  const F = FLAMES || (FLAMES = flameSet(NEON));
  const n = new THREE.Mesh(new THREE.RingGeometry(R * .26, R * .72, 32), F.burn);
  n.position.set(x, y, z + d * .07); if (d < 0) n.rotation.y = Math.PI; g.add(n);
}
const mesh = (geo, mat, g) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };


/* ==== the moving surfaces. Every wing is a main panel with its parts on hinges, each hinge drawn as a dark line so it
   reads: a slat along the leading edge (droops to land), and behind, the flap inboard and the aileron outboard; the front
   fins carry a single elevator, each tail fin a rudder. actuate() moves them from the craft's bank, pitch, turn and speed. */
const lerpS = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function surface(root, g, paint, kind, s, A, B, hingeAtFront, gold) {
  const geo = wing([A, B], s), hz = hingeAtFront ? 0 : 1;
  const p0 = V(A[0] * s, A[1], A[2] + A[3] * hz), p1 = V(B[0] * s, B[1], B[2] + B[3] * hz);
  const pivot = new THREE.Group(); pivot.position.copy(p0); g.add(pivot);
  geo.translate(-p0.x, -p0.y, -p0.z); pivot.add(new THREE.Mesh(geo, paint));
  if (gold) pivot.add(tube(geo.userData.le.map(v => v.clone().sub(p0)), .045, M.gold));
  g.add(tube([p0, p1], .022, SHUT));
  (root.userData.surf || (root.userData.surf = [])).push({ pivot, axis: p1.clone().sub(p0).normalize(), kind, s });
  return { pivot, p0 };
}
/* a wing on its sweep pivot, as the Tomcat's: the whole wing, surfaces and all, turns about a pin near its root, in the
   wing's own plane, so the tip swings aft and the craft folds into a delta for hypersonic flight. sweepCraft() sets it. */
function ctlWing(g, paint, R, T, s, o) {
  const sl = o.slat || 0, h = o.h || .7, gap = .025, cut = (st, a, b) => [st[0], st[1], st[2] + st[3] * a, st[3] * (b - a), st[4] * 1.25];
  const W = new THREE.Group(); g.add(W);
  mesh(wing([cut(R, sl, h), cut(T, sl, h)], s), paint, W);
  if (sl) surface(g, W, paint, 'slat', s, cut(R, 0, sl - gap), cut(T, 0, sl - gap), false, true);
  else W.add(tube([V(R[0] * s, R[1], R[2]), V(T[0] * s, T[1], T[2])], .045, M.gold));
  const tr = st => cut(st, h + gap, 1);
  let flap = null;
  if (o.split == null) surface(g, W, paint, o.kind || 'elev', s, tr(R), tr(T), true);
  else { const M1 = lerpS(R, T, o.split); flap = surface(g, W, paint, 'flap', s, tr(R), tr(M1), true); flap.tip = V(M1[0] * s, M1[1], M1[2] + M1[3]);
         surface(g, W, paint, 'aileron', s, tr(lerpS(R, T, o.split + .03)), tr(T), true); }
  if (o.extra) o.extra(W);
  // the pin: at the root, a quarter of the way back along the chord; everything in the wing is re-hung about it
  const P = V(R[0] * s, R[1], R[2] + R[3] * .25);
  for (const c of W.children) c.position.sub(P);
  W.position.copy(P);
  const span = V(T[0] * s, T[1], T[2]).sub(V(R[0] * s, R[1], R[2])), ax = span.clone().cross(V(0, 0, 1)).normalize();
  if (ax.clone().cross(span).z < 0) ax.negate();                 // turning by + swings the tip aft
  (g.userData.sweep || (g.userData.sweep = [])).push({ W, axis: ax, max: o.sweep || .8 });
  const tips = g.userData.tips || (g.userData.tips = []);
  tips.push({ obj: W, at: V(T[0] * s, T[1], T[2] + T[3]).sub(P), kind: 'tip' });
  if (flap) tips.push({ obj: flap.pivot, at: flap.tip.clone().sub(flap.p0), kind: 'flap' });
}
/* four fins at the corners, where a car's wheels would be: raked down and outboard, the rear pair the larger */
function fins(g, mat, front, rear) {
  for (const s of [-1, 1]) {
    { const [x, y, z, ch, tx, ty, tz, tch] = front; ctlWing(g, mat, [x, y, z, ch, .09], [x + tx, y + ty, z + tz, tch, .07], s, { h: .66, kind: 'elev', sweep: .78 }); }
    { const [x, y, z, ch, tx, ty, tz, tch] = rear; ctlWing(g, mat, [x, y, z, ch, .09], [x + tx, y + ty, z + tz, tch, .07], s, { slat: .14, h: .7, split: .45, sweep: .87 }); }
  }
}
function sweepCraft(g, k) { for (const w of g.userData.sweep || []) w.W.quaternion.setFromAxisAngle(w.axis, w.max * k); }
function actuate(g, c) {
  for (const f of g.userData.surf || []) {
    let d = 0;
    if (f.kind === 'aileron') d = f.s * c.roll * .5;
    else if (f.kind === 'elev') d = -c.pitch * .6;
    else if (f.kind === 'flap') d = c.flap * .6 - c.pitch * .12;
    else if (f.kind === 'slat') d = -c.flap * .32;
    if (f.kind === 'rudder') f.pivot.quaternion.setFromAxisAngle(f.axis, c.yaw * .45);
    else f.pivot.quaternion.setFromAxisAngle(f.axis, f.s * d);
  }
}
const lightBar = (g, w, y, z, c = NEON) => { mesh(new THREE.BoxGeometry(w, .09, .06), glow(c), g).position.set(0, y, z);
  const h = mesh(new THREE.PlaneGeometry(w * 1.04, .5), plasma(c, .18), g); h.position.set(0, y, z + .04); };
/* ==== headlights (7 Dec 2026, Ian: all craft should have headlights). lamps() drew a thin glowing bar,
   which reads as a marker light and not as something you could put a ship down by on ground nobody has
   graded. Each is a unit now: a gold bezel standing proud, a dark housing behind it, a hot lens, a halo
   on the paint and a soft cone thrown forward, so it reads as lit rather than merely bright. The
   signature is unchanged -- w was the bar's width and is the unit's diameter -- so the calls still place
   them, with the sizes brought down to suit a round lamp where a wide bar used to sit. */
const BEAM = o => cached('beam' + o, () => new THREE.MeshBasicMaterial({ color: 0xffe3a8, transparent: true,
  opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
const headlamp = (g, x, y, z, d) => {
  const r = d * .5;
  mesh(new THREE.TorusGeometry(r, r * .17, 10, 24), M.gold, g).position.set(x, y, z);
  const cup = mesh(new THREE.CylinderGeometry(r * .92, r * .70, r * .9, 20, 1, true), DUCT(), g);
  cup.rotation.x = Math.PI / 2; cup.position.set(x, y, z + r * .45);
  const lens = mesh(new THREE.CircleGeometry(r * .86, 24), glow(0xfff4d8), g);
  lens.position.set(x, y, z - .012); lens.rotation.y = Math.PI;
  const halo = mesh(new THREE.CircleGeometry(r * 1.5, 24), BEAM(.30), g);
  halo.position.set(x, y, z - .022); halo.rotation.y = Math.PI;
  /* the thrown light is ADDITIVE and does not write depth. Built from plasma() it came out a solid grey
     cone hanging off the nose -- it was dimming what was behind it instead of adding to it. */
  const beam = mesh(new THREE.ConeGeometry(r * 1.7, r * 5, 16, 1, true), BEAM(.05), g);
  beam.rotation.x = Math.PI / 2; beam.position.set(x, y, z - r * 2.5);   /* tip at the lens, widening forward */
};
const lamps = (g, x, y, z, w) => { for (const s of [-1, 1]) headlamp(g, s * x, y, z, w); };
const shoulder = (g, keys, f, lo = 1, hi = 1) => { for (const s of [-1, 1]) g.add(tube(smooth(keys, 4).slice(lo, -hi).map(([z, w, t, , , y]) => V(s * w * f, y + t * 0.62, z)), 0.045, M.gold)); };
/* ==== the nacelle details (6 Dec 2026). The pods are blisters blended into the hull, not nacelles on
   pylons: measured on sectionAt, their inboard edge lies 0.7 to 1.3 units INSIDE the body's own surface.
   So an F/A-18 splitter plate has no gap to hold open, and what belongs on a blended surface is a fence.
   All four of these take the pod's own keys and its x offset, so they land on the fairing's real skin. */
const podAt = (keys, xoff, s, z, a) => { const p = at(keys, z, a); return V(s * (xoff + p.x), p.y, p.z); };
/* the hull's upper surface at a given x across, for standing a fence on */
function upperY(keys, x, z) { const S = sectionAt(keys, z); let best = null;
  for (let i = 0; i <= 48; i++) { const q = onBody(S, i / 48 * Math.PI / 2, 1);
    if (!best || Math.abs(q.x - Math.abs(x)) < Math.abs(best.x - Math.abs(x))) best = q; }
  return best.y; }
/* a joint right round the fairing */
function podRing(g, keys, xoff, s, z, r = .022) {
  const q = []; for (let i = 0; i <= 30; i++) q.push(podAt(keys, xoff, s, z, i / 30 * Math.PI * 2));
  seam(g, q, r); }
/* an access panel on the fairing's upper outboard flank */
function podPanel(g, keys, xoff, s, z0, z1, a0, a1) {
  const q = [], N = 5;
  for (let i = 0; i <= N; i++) q.push(podAt(keys, xoff, s, z0 + (z1 - z0) * i / N, a0));
  for (let i = 1; i <= 3; i++) q.push(podAt(keys, xoff, s, z1, a0 + (a1 - a0) * i / 3));
  for (let i = 1; i <= N; i++) q.push(podAt(keys, xoff, s, z1 + (z0 - z1) * i / N, a1));
  for (let i = 1; i <= 3; i++) q.push(podAt(keys, xoff, s, z0, a1 + (a0 - a1) * i / 3));
  seam(g, q, .019); }
/* the scorch aft of a mouth: sleeves of the fairing's own section, each shorter and darker than the last,
   which gives a gradient without the loft needing texture coordinates it does not have */
const SCORCH = o => cached('scorch' + o, () => new THREE.MeshBasicMaterial({ color: 0x120e0c, transparent: true, opacity: o, depthWrite: false }));
function podScorch(g, keys, xoff, s, zEnd, dir, len) {
  for (const [f, o] of [[1.0, .16], [.62, .20], [.30, .26]]) {
    const z0 = zEnd - dir * len * f, k = [];
    for (let i = 0; i <= 4; i++) { const z = z0 + (zEnd - z0) * i / 4, S = sectionAt(keys, z);
      k.push([z, S[1] * 1.012, S[2] * 1.012, S[3] * 1.012, S[4], S[5]]); }
    const m = mesh(loft(k, 2, 28), SCORCH(o), g); m.position.x = s * xoff; m.renderOrder = 2; } }
/* a boundary-layer fence in the valley where the fairing meets the body */
function podFence(g, keys, hull, xoff, s, z0, z1) {
  const w = sectionAt(keys, (z0 + z1) / 2)[1], x = xoff - w - .06;
  const y = upperY(hull, x, (z0 + z1) / 2);
  const b = mesh(new THREE.BoxGeometry(.03, .17, z1 - z0), M.dark, g);
  b.position.set(s * x, y + .07, (z0 + z1) / 2); b.rotation.z = s * .10; }
/* the fleet's gold shoulder line, carried over a fairing instead of dying at the body */
function podShoulder(g, keys, xoff, s, f = .96) {
  const S = smooth(keys, 4).slice(1, -1);
  g.add(tube(S.map(([z, w, t, , , y]) => V(s * (xoff + w * f), y + t * 0.62, z)), .038, M.gold)); }


/* a blade fin on the centreline: its side profile as [z, y] points, extruded to a thickness with rounded edges, the
   leading and top edges (the first `edge` points) in gold */
/* the piece's mark on the tail: a gold roundel on a dark disc with the chess figure in gold, one each side of the fin */
const BADGE = {};
function badgeMat(glyph, flip) {
  const bk = glyph + (flip ? '<' : '');
  return BADGE[bk] || (BADGE[bk] = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gold = () => { const gr = x.createLinearGradient(0, 30, 0, 226); gr.addColorStop(0, '#8a6a1e'); gr.addColorStop(.4, '#f7e3a4'); gr.addColorStop(.55, '#fff3c4'); gr.addColorStop(1, '#9a7722'); return gr; };
    x.fillStyle = 'rgba(14,16,22,.92)'; x.beginPath(); x.arc(128, 128, 118, 0, Math.PI * 2); x.fill();
    x.strokeStyle = gold(); x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.stroke();
    /* a plain letter, cut like the index on a playing card (Ian, 6 Dec), rather than the chess glyph:
       K Q R B for the four that carry a crest. A letter wants a bold serif and more of the roundel
       than a symbol does; a glyph, if one is ever passed again, still gets the symbol face. */
    /* the Knight's own emblem (Ian, 7 Dec): a horse's head, drawn rather than set from a font. The
       chess glyph it replaces was a typeface's idea of a knight and read as a smudge at this size; a
       cut silhouette holds its shape. The profile faces forward, with the mane stepped down the back of
       the neck the way a turned knight's is, and the card index J tucked into the roundel's foot so he
       keeps his place in the deck. The shadow pass is the same path drawn 3px down and right. */
    const horse = glyph === 'horse';
    /* drawn at full size in the 256 box and then set back into the roundel by a single transform, so
       the head keeps its proportions and still leaves the foot of the disc clear for the index. */
    /* The Knight's emblem. Three attempts at drawing the head by hand all read as a dog, so this is
       a real one: the Staunton knight silhouette from Openclipart ("Chess piece silhouette red
       knight / caballo rojo" by DG-RA, openclipart.org/detail/275298), which is public domain --
       CC0, no attribution and no share-alike, so nothing is owed on it and nothing is imposed on
       the game. Wikimedia's standard chess set was the obvious alternative and is CC BY-SA, which
       would have attached share-alike to whatever it touched, so it was left alone. Only the path
       data is kept, and not as it came: the curves are sampled and run through Douglas-Peucker at a
       tolerance that leaves 26 vertices, which keeps every corner and flattens the smooth runs into
       straight planes -- Ian wanted it faceted. Fitted to the roundel from the simplified outline's
       own bounds and filled with the fleet's gold rather than its original red. */
    const KD = 'M297.93,900.60 L296.36,902.24 L288.96,902.35 L283.03,903.96 L278.75,906.60 L275.43,910.37 L273.02,916.31 L272.80,923.14 L274.86,929.81 L278.85,935.36 L272.24,938.84 L271.26,942.52 L309.93,942.50 L308.93,938.91 L300.25,933.71 L300.99,929.91 L291.84,926.62 L287.08,920.75 L288.02,918.37 L291.16,922.93 L300.18,924.00 L304.67,926.75 L309.75,922.95 L305.41,914.20 L298.73,905.62 L300.27,903.78 Z';
    const KB = { x: 271.260, y: 900.600, w: 38.670, h: 41.920 }, KS = 132 / KB.h;
    if (glyph === 'horse') {
      const P2 = new Path2D(KD);
      /* flip carries the head round so he looks at the craft's nose on both sides: badge() hangs one
         plane each side of the fin and the far one is a mirror, so a directional mark needs a mirrored
         texture to point the same way on both. The silhouette as drawn faces RIGHT -- muzzle at high x,
         ear at the top right, the arched mane on the left -- which is the opposite of what I first read
         off it, and is why he was looking aft on BOTH sides. badge() asks for the flip to port. */
      const put = (dx, dy, fn) => { x.save(); x.translate(128 + dx, 128 + dy);
        if (flip) x.scale(-1, 1);
        x.scale(KS, KS); x.translate(-(KB.x + KB.w / 2), -(KB.y + KB.h / 2)); fn(); x.restore(); };
      x.fillStyle = 'rgba(0,0,0,.6)'; put(3, 4, () => x.fill(P2));
      x.fillStyle = gold(); put(0, 0, () => x.fill(P2));
      /* the eye, punched back out in the roundel's own dark, set in the cheek just behind the line of
         the face: measured on the outline, that face runs from the poll at (301,906) to the muzzle at
         (309,921), so the eye sits inboard of it at (299.5, 912.5). It rides inside the same transform,
         so it mirrors with the head. */
      x.fillStyle = 'rgba(14,16,22,.92)';
      put(0, 0, () => { x.beginPath(); x.ellipse(299.5, 912.5, 1.55, 1.30, -.35, 0, 7); x.fill(); });
    } else {
      const letter = /^[A-Z]$/.test(glyph);
      x.font = letter ? 'bold 176px Georgia, "Times New Roman", "DejaVu Serif", serif'
                      : '150px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", Georgia, serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const ch = letter ? glyph : glyph + '\uFE0E', by = letter ? 134 : 137;
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(ch, 131, by + 4); x.fillStyle = gold(); x.fillText(ch, 128, by);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .04, roughness: .35, metalness: .5, emissive: 0x3a2c08, emissiveIntensity: .35, envMap: env,
      polygonOffset: true, polygonOffsetFactor: -2 });
  })());
}
/* ==== painted lettering on a fin (6 Dec 2026). The same gold as the crests, drawn letter by letter
   rather than with ctx.letterSpacing, which Safari did not have until 17.4 and Ian's iMac will not see.
   Laid on each flank the way badge() lays the crest: the far side's plane is turned the other way, and
   the viewer is on that other side too, so the word reads the right way round from both. */
/* ==== ground stencils (7 Dec 2026, Ian's ask). decalMat centres its text in a fixed 1024x128 canvas,
   which is fine for one phrase of a known length and wrong for a set: a six-letter word comes out tiny
   in the middle of a wide transparent plane, and anything past about twenty characters runs off both
   ends. This one cuts the canvas to the text instead and hands the aspect back on the material, so the
   caller gives a letter height and the width follows. Every word in a set then matches. */
const STENCIL = {};
function stencilMat(text) {
  if (STENCIL[text]) return STENCIL[text];
  const H = 96, pad = 24, F = 'bold 56px Menlo, "DejaVu Sans Mono", monospace', sp = 11;
  const probe = document.createElement('canvas').getContext('2d'); probe.font = F;
  const ch = [...text], wd = ch.map(k => probe.measureText(k).width);
  const tot = wd.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
  const W = Math.ceil(tot) + pad * 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  /* on a dark PLACARD, not straight on the paint. Gold lettering is the fleet's trim, but gold on white
     lacquer under bloom is the same value as the paint and vanishes; and the fleet flies in two liveries,
     so no single ink reads on both. A placard reads on either, and is what an aircraft actually wears. */
  const rad = 14; x.beginPath();
  x.moveTo(rad, 0); x.arcTo(W, 0, W, H, rad); x.arcTo(W, H, 0, H, rad);
  x.arcTo(0, H, 0, 0, rad); x.arcTo(0, 0, W, 0, rad); x.closePath();
  x.fillStyle = 'rgba(17,20,25,.86)'; x.fill();
  x.strokeStyle = 'rgba(212,175,80,.75)'; x.lineWidth = 4; x.stroke();
  x.font = F; x.textAlign = 'center'; x.textBaseline = 'middle';
  const gr = x.createLinearGradient(0, 16, 0, H - 16);
  gr.addColorStop(0, '#8a6a1e'); gr.addColorStop(.4, '#f7e3a4'); gr.addColorStop(.55, '#fff3c4'); gr.addColorStop(1, '#9a7722');
  const run = (dx, dy, fill) => { x.fillStyle = fill; let px = pad;
    for (let i = 0; i < ch.length; i++) { x.fillText(ch[i], px + wd[i] / 2 + dx, H / 2 + dy); px += wd[i] + sp; } };
  run(2, 3, 'rgba(0,0,0,.45)'); run(0, 0, gr);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .04, roughness: .35,
    metalness: .5, emissive: 0x3a2c08, emissiveIntensity: .3, envMap: env, polygonOffset: true, polygonOffsetFactor: -2 });
  m.userData.aspect = W / H;
  return STENCIL[text] = m;
}
/* a stencil laid ON a fairing: the pod's own section gives the point and the two tangents, so it curves
   with the skin. Same handedness rule as hullPlate -- right is -z to starboard, +z to port -- so it reads
   the right way round from outside on both sides. */
function podPlate(g, keys, xoff, s, text, zc, ac, h) {
  if (LITE) return;
  const e = .02, pAt = (z, a) => { const q = at(keys, z, a, 1.035); return V(s * (xoff + q.x), q.y, q.z); };
  const P = pAt(zc, ac);
  const T = pAt(zc + e, ac).sub(pAt(zc - e, ac)).normalize().multiplyScalar(s > 0 ? -1 : 1);
  const U = pAt(zc, ac + e).sub(pAt(zc, ac - e)).normalize();
  const mat = stencilMat(text);
  const m = mesh(new THREE.PlaneGeometry(h * mat.userData.aspect, h), mat, g);
  m.matrixAutoUpdate = false; m.matrix.makeBasis(T, U, T.clone().cross(U).normalize()).setPosition(P);
  m.renderOrder = 3;
}
/* INTAKE at the drawing end and EXHAUST at the burning end of every fairing, high on the outboard flank
   where a ground crew paints them so nobody walks into the wrong end of a running engine. */
function podMarks(g, keys, xoff, z0, z1, h = .11, only = 0) {
  for (const s of (only ? [only] : [-1, 1])) {
    podPlate(g, keys, xoff, s, 'INTAKE',  z0 + (z1 - z0) * .13, .55, h);
    podPlate(g, keys, xoff, s, 'EXHAUST', z1 - (z1 - z0) * .13, .55, h);
  }
}
/* and the family, along the flank where you read it side on.
   `only` paints ONE side. It exists for the Bishop, whose fairings are now nacelles that turn: each
   nacelle may carry its own decals and nobody else's, or the port pod would fly a starboard stencil
   away with it the moment it tilted. */
function vectorMark(g, keys, xoff, zc, h = .10, only = 0) {
  for (const s of (only ? [only] : [-1, 1])) podPlate(g, keys, xoff, s, 'FLUID THRUST VECTORING', zc, .16, h);
}
function decalMat(text) {
  return cached('decal:' + text, () => {
    const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const gold = () => { const gr = x.createLinearGradient(0, 26, 0, H - 22); gr.addColorStop(0, '#8a6a1e'); gr.addColorStop(.4, '#f7e3a4'); gr.addColorStop(.55, '#fff3c4'); gr.addColorStop(1, '#9a7722'); return gr; };
    x.font = 'bold 74px Menlo, "DejaVu Sans Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ch = [...text], wd = ch.map(k => x.measureText(k).width), sp = 15;
    const tot = wd.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
    const run = (dx, dy, fill) => { x.fillStyle = fill; let px = (W - tot) / 2;
      for (let i = 0; i < ch.length; i++) { x.fillText(ch[i], px + wd[i] / 2 + dx, H / 2 + dy); px += wd[i] + sp; } };
    run(3, 4, 'rgba(0,0,0,.45)'); run(0, 0, gold());                  // a shadow first, so it holds on white paint
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .04, roughness: .35, metalness: .5,
      emissive: 0x3a2c08, emissiveIntensity: .3, envMap: env, polygonOffset: true, polygonOffsetFactor: -2 });
  });
}
function decal(g, text, z, y, w, h, th) {
  for (const sd of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(w, h), decalMat(text), g); m.position.set(sd * (th * .95 + .012), y, z); m.rotation.y = sd * Math.PI / 2; }
}
/* ==== the anti-collision strobes (6 Dec 2026). One on the dorsal, one on the tail fin, each set on
   FIXED structure rather than on the rudder, which swings. White double-flash about once a second, with
   a halo in the ship's own colour so they still read as hers. thrust() drives them: every page calls it
   each frame with the clock, so they blink on the stand as well as in the air. */
function strobe(g, z, y) {
  const F = FL();
  mesh(new THREE.SphereGeometry(.145, 10, 8), F.strobeHalo, g).position.set(0, y + .038, z);
  mesh(new THREE.SphereGeometry(.055, 10, 8), F.strobeCore, g).position.set(0, y + .038, z);
}
function badge(g, glyph, z, y, size, th) {
  for (const sd of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(size, size), badgeMat(glyph, glyph === 'horse' && sd < 0), g); m.position.set(sd * (th * .95 + .012), y, z); m.rotation.y = sd * Math.PI / 2; }
}
/* th is the fin's half-thickness before the bevel, which adds .45 of it on each face: the finished slab is
   th x 1.9. The fleet's fins were cut at .10 to .16, so the King's tail stood 27 cm thick and read as a slab
   rather than a blade (Ian, 6 Dec: "too thick"). Cut to x0.35 across every ship that carries one. */
function blade(g, pts, th, mat, edge = 3, rudder = 0) {
  const ext = P => { const geo = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y))), { depth: th, bevelEnabled: true, bevelThickness: th * .45, bevelSize: th * .45, bevelSegments: 3 });
    geo.rotateY(-Math.PI / 2); geo.translate(th / 2, 0, 0); return geo; };
  let mp = pts;
  if (rudder) {                                                       // the rudder: the trailing strip, on its own hinge
    /* the hinge's top end rides the fin's own top edge. It used to copy the trailing corner's height,
       which is right only while that edge is level -- on a raked tip (the King's, now, and the Bishop's
       all along) that put a horizontal step in the top of the rudder. */
    const n = pts.length, T1 = pts[n - 2], T0 = pts[n - 1], P1 = pts[n - 3];
    const hz = T1[0] - rudder, tt = T1[0] === P1[0] ? 0 : (hz - P1[0]) / (T1[0] - P1[0]);
    const H1 = [hz, P1[1] + (T1[1] - P1[1]) * tt];
    /* and the same at the bottom: the hinge's foot rides the root edge, which runs from the outline's
       first point back to T0. On a level root this is exactly what it always was. */
    const P0 = pts[0], hz0 = T0[0] - rudder, t0 = T0[0] === P0[0] ? 0 : (hz0 - P0[0]) / (T0[0] - P0[0]);
    const H0 = [hz0, P0[1] + (T0[1] - P0[1]) * t0];
    mp = [...pts.slice(0, n - 2), [H1[0] - .07, H1[1]], [H0[0] - .07, H0[1]]];
    const geo = ext([H0, H1, T1, T0].map(([z, y]) => [z - H0[0], y - H0[1]])), pivot = new THREE.Group(); pivot.position.set(0, H0[1], H0[0]); g.add(pivot);
    pivot.add(new THREE.Mesh(geo, mat)); g.add(tube([V(0, H0[1], H0[0] - .035), V(0, H1[1], H1[0] - .035)], th * .62, SHUT));
    (g.userData.surf || (g.userData.surf = [])).push({ pivot, axis: V(0, H1[1] - H0[1], H1[0] - H0[0]).normalize(), kind: 'rudder', s: 1 });
  }
  mesh(ext(mp), mat, g);
  const eP = Array.isArray(edge) ? mp.slice(edge[0], edge[1]) : mp.slice(0, edge);
  g.add(tube(eP.map(([z, y]) => V(0, y + th * .2, z)), th * .55, M.gold));
}

/* the royal fins: a level pair out of the rear pods, above the four that rake down, a lamp in the side's colour at each tip */
function royal(g, paint, [x, y, z, ch, tx, tz, tch]) {
  for (const s of [-1, 1]) ctlWing(g, paint, [x, y, z, ch, .09], [tx, y + .05, tz, tch, .08], s, { slat: .14, h: .7, split: .4, sweep: .96,
    extra: W => mesh(new THREE.SphereGeometry(.13, 12, 8), glow(NEON), W).position.set(s * (tx + .05), y + .06, tz + tch * .5) });
}

/* ==== the body's lines, and its underside
   Doors: gullwings, as the 300SL's. The shut line rises from the sill, and where it meets the glass the door's frame
   carries on over the canopy towards the centre line, where both doors hang from a gold spine. A bonnet seam forward.
   Underneath, what makes it fly: a keel strake down the middle, the belly in panels, two water scoops forward (it
   drinks on the deck), four lift thrusters, the landing-gear bays under the cabin, and the two vortex vents aft. */
const SHUT = cached('shut', () => new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .7, metalness: .3 }));
const BELLY = () => cached('belly', () => new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: .5, metalness: .75, envMap: env }));
function sectionAt(keys, z) {
  const S = smooth(keys, 8); if (z <= S[0][0]) return S[0];
  for (let i = 0; i < S.length - 1; i++) if (z <= S[i + 1][0]) { const t = (z - S[i][0]) / (S[i + 1][0] - S[i][0]); return S[i].map((v, k) => v + (S[i + 1][k] - v) * t); }
  return S[S.length - 1];
}
const at = (keys, z, a, k = 1.008) => onBody(sectionAt(keys, z), a, k);
const side = (s, a) => s > 0 ? a : Math.PI - a;                    // the same angle, mirrored to port
const seam = (g, pts, r = .024, mat = SHUT) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 4, r, 6), mat));
function bottomY(keys, x, z) {                                       // the belly's height at x across, z along
  const S = sectionAt(keys, z); let best = null;
  for (let i = 0; i <= 40; i++) { const p = onBody(S, -Math.PI / 2 + i / 40 * Math.PI / 2, 1); if (!best || Math.abs(p.x - Math.abs(x)) < Math.abs(best.x - Math.abs(x))) best = p; }
  return best.y;
}
/* aRake and bRake are how far the A and B pillars lean back across the door's height. Both used to be
   written into four places apiece -- the door seam, the frame over the glass and the rail along its
   belt -- so setting one of them moved the seam and left the frame upright behind it. They are
   parameters now, threaded through all of it, and the defaults are the old hard-coded numbers, so no
   ship but the one that asks for a lean moves at all. */
/* ==== the court card (6 Dec 2026). Ian: the fanned hand was campy and in the wrong place -- one card,
   on the dorsal fin, where it reads. So it is drawn to the standard English pattern's own construction
   instead of a font glyph on a white rectangle. Those courts descend from Pierre Marechal's Rouen cards
   of about 1565 and went double-ended by the 1860s -- the figure cut in two and reflected over the middle
   line -- so this is drawn once into the top half and the same paths replayed rotated half a turn, which
   is how the real thing is made. The palette is the old woodblock-and-stencil one, flat colours inside a
   heavy black line (vermilion red, Turkey-berry yellow, blue, black), with the indices in opposite
   corners. Every shape is drawn here; nothing is traced from any deck. */
const COURT = {};
function courtMat(rank, suit) {
  const ck = rank + suit;
  if (COURT[ck]) return COURT[ck];
  const W = 380, H = 532, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const INK = '#191410', RED = '#bb2630', GOLD = '#dfae3c', BLUE = '#2b5582',
        SKIN = '#edcba6', HAIR = '#6d4a2b', GREY = '#b0b8bd', CREAM = '#f4ecd8';
  const PIP = '♥♦'.includes(suit) ? RED : INK, king = rank === 'K', M = 190;

  const round = (p, w, h, r) => { x.beginPath(); x.moveTo(p + r, p);
    x.arcTo(p + w, p, p + w, p + h, r); x.arcTo(p + w, p + h, p, p + h, r);
    x.arcTo(p, p + h, p, p, r); x.arcTo(p, p, p + w, p, r); x.closePath(); };
  const ink = (fill, lw = 3) => { if (fill) { x.fillStyle = fill; x.fill(); } x.strokeStyle = INK; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(); };
  const heart = (cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy + s);
    x.bezierCurveTo(cx - 1.4 * s, cy + .05 * s, cx - .95 * s, cy - s, cx, cy - .3 * s);
    x.bezierCurveTo(cx + .95 * s, cy - s, cx + 1.4 * s, cy + .05 * s, cx, cy + s); x.closePath(); };
  const spade = (cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy - s);
    x.bezierCurveTo(cx + 1.4 * s, cy - .05 * s, cx + .9 * s, cy + .8 * s, cx + .14 * s, cy + .38 * s);
    x.lineTo(cx + .42 * s, cy + s); x.lineTo(cx - .42 * s, cy + s); x.lineTo(cx - .14 * s, cy + .38 * s);
    x.bezierCurveTo(cx - .9 * s, cy + .8 * s, cx - 1.4 * s, cy - .05 * s, cx, cy - s); x.closePath(); };
  const pip = (cx, cy, s) => { (suit === '♥' ? heart : spade)(cx, cy, s); x.fillStyle = PIP; x.fill(); };

  round(0, W, H, 24); x.fillStyle = CREAM; x.fill();

  /* one half of the card. Not a drawn figure: at this size a hand-cut court figure reads as a cartoon,
     and the fleet's language is lacquer and gold, so the court is carried by its regalia instead -- a
     sunburst behind a crown on a jewelled band, the suit beneath it between gold flutes, strict about
     the centre line. The King takes five points, the Queen a three-point coronet. Drawn into the top
     half and replayed rotated half a turn. */
  const half = () => {
    const tips = king ? [[-88, 98], [-44, 82], [0, 64], [44, 82], [88, 98]] : [[-74, 104], [0, 84], [74, 104]];
    const valley = king ? 146 : 150, BW = king ? 104 : 94;
    x.save(); x.beginPath(); x.rect(18, 18, W - 36, 168); x.clip();            // the sunburst, behind the crown only
    x.strokeStyle = 'rgba(223,174,60,.55)'; x.lineWidth = 2.5;
    for (let i = 0; i <= 16; i++) { const a2 = Math.PI * (1.06 + .88 * i / 16);
      x.beginPath(); x.moveTo(M, 196); x.lineTo(M + Math.cos(a2) * 260, 196 + Math.sin(a2) * 260); x.stroke(); }
    x.restore();
    x.beginPath(); x.moveTo(M + tips[0][0] - 10, 186);                         // the crown
    tips.forEach(([tx, ty], i) => { x.lineTo(M + tx, ty);
      if (i < tips.length - 1) x.lineTo(M + (tx + tips[i + 1][0]) / 2, valley); });
    x.lineTo(M + tips[tips.length - 1][0] + 10, 186); x.closePath(); ink(GOLD, 3.5);
    for (const [tx, ty] of tips) { x.beginPath(); x.arc(M + tx, ty - 11, 9, 0, 7); ink(CREAM, 3); }
    x.beginPath(); x.rect(M - BW, 180, BW * 2, 30); ink(GOLD, 3.5);            // the band
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(M + i * 36, 195, 7.5, 0, 7); ink(i % 2 ? BLUE : RED, 2.5); }
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {                    // flutes bracketing the suit
      x.beginPath(); x.rect(M + sd * (78 + i * 16) - 5, 222, 10, 38); ink(GOLD, 2.5); }
    pip(M, 234, 24);                                                           // the suit, under the crown
  };
  x.save(); half(); x.restore();
  x.save(); x.translate(W, H); x.rotate(Math.PI); half(); x.restore();
  x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(26, H / 2); x.lineTo(W - 26, H / 2); x.stroke();
  round(11, W - 22, H - 22, 16); x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
  round(19, W - 38, H - 38, 11); x.strokeStyle = '#dfae3c'; x.lineWidth = 2; x.stroke();
  const idx = () => { x.fillStyle = PIP; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 56px Georgia, "Times New Roman", "DejaVu Serif", serif'; x.fillText(rank, 42, 56);
    pip(42, 108, 18); };
  x.save(); idx(); x.restore();
  x.save(); x.translate(W, H); x.rotate(Math.PI); idx(); x.restore();

  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return COURT[ck] = new THREE.MeshStandardMaterial({ map: tex, roughness: .40, metalness: .10,
    envMap: env, polygonOffset: true, polygonOffsetFactor: -3 });
}
/* the card hung on a fin, one face each side, exactly as badge() hangs the crest */
function card(g, rank, suit, z, y, w, th) {
  if (LITE) return;
  for (const sd of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(w, w * 1.4), courtMat(rank, suit), g);
    m.position.set(sd * (th * .95 + .016), y, z); m.rotation.y = sd * Math.PI / 2; }
}
/* a flat plate laid ON the hull rather than stuck beside it: the point and the two tangents are read off
   the body's own section at (z, angle) and made into the plate's basis, so it follows the flank's curve.
   `right` is -z to starboard and +z to port, which is what makes it read the right way round from outside
   on both sides and keeps the basis right-handed with the normal pointing out. */
function hullPlate(g, keys, mat, zc, ac, w, h, host) {
  if (LITE) return;
  const e = .02;
  for (const s of [-1, 1]) {
    const H = host ? host(s) : null;
    const P = at(keys, zc, side(s, ac), 1.016);
    const T = at(keys, zc + e, side(s, ac), 1.016).sub(at(keys, zc - e, side(s, ac), 1.016)).normalize().multiplyScalar(s > 0 ? -1 : 1);
    const U = at(keys, zc, side(s, ac + e), 1.016).sub(at(keys, zc, side(s, ac - e), 1.016)).normalize();
    if (H) { P.sub(H.off); if (H.inv) { P.applyQuaternion(H.inv); T.applyQuaternion(H.inv); U.applyQuaternion(H.inv); } }
    const m = mesh(new THREE.PlaneGeometry(w, h), mat, H ? H.node : g);
    m.matrixAutoUpdate = false; m.matrix.makeBasis(T, U, T.clone().cross(U).normalize()).setPosition(P);
    m.renderOrder = 3;
  }
}
/* ==== doors that open upward (6 Dec 2026, Ian's ask), in the two ways that is done. Neither can wear
   the saloon cut doors() draws, so both get their own: a short, almost upright front edge, a roof edge
   running aft, and a rear edge raking forward as it falls to the sill.

   SCISSOR (Lamborghini, the King): hinged at the TOP FRONT corner about a TRANSVERSE axis, so the door
   lifts straight up and forward. The axis runs across the ship, so one pivot at (0, y, z) carries both
   doors and one rotation.x swings them.

   GULL (DeLorean, the Queen): hinged along the ROOFLINE about a LONGITUDINAL axis, so the door swings
   out and up sideways. The roofline is curved and a hinge is not, so the axis is the straight line from
   the cut's top-front corner to its top-rear corner: an outer frame turns its local +z onto that line
   and never moves, an inner group spins about it, and the panel's vertices are carried into the frame's
   own space. One hinge per side, turning opposite ways.

   Either way the panel is a patch of the body's OWN skin -- the same sectionAt grid the hull is lofted
   from, standing 1.4% proud -- so shut, you cannot see the join; the hull cannot be cut, so a dark patch
   on a polygon offset sits behind it and reads as the opening. A gold tread stands out under the sill. */
function upDoors(g, paint, keys, { z0, z1, aSill, aTop, rake = .30, bRake = .58, stepZ, stepLen, gull = false, open = 1.02 }) {
  if (LITE) return null;
  const NZ = 12, NA = 7;
  const zAt = (u, v) => (z0 + rake * (1 - v)) + ((z1 - bRake * (1 - v)) - (z0 + rake * (1 - v))) * u;
  const aAt = v => aSill + (aTop - aSill) * v;
  const piv = (g.userData.doorPivots || (g.userData.doorPivots = []));
  /* the door's own copy of the hull paint. The grid's winding leaves its faces pointing inward, so
     it needs DoubleSide -- but setting that on `paint` itself turned the WHOLE hull double-sided
     and washed black across the flank. One clone per ship, so the hull is left alone. */
  const skin = paint.clone(); skin.side = THREE.DoubleSide;
  const HOST = {};
  let shared = null;
  if (!gull) {                                                         // scissor: one transverse axis serves both
    const yh = at(keys, z0, side(1, aTop), 1.014).y;
    const o = new THREE.Group(); o.position.set(0, yh, z0); g.add(o);
    shared = { node: o, off: V(0, yh, z0), inv: null };
    piv.push({ o, ax: 'x', k: -open });
  }
  for (const s of [-1, 1]) {
    let H = shared;
    if (gull) {                                                        // gull: the axis is the roofline itself
      const A = at(keys, zAt(0, 1), side(s, aTop), 1.014), B = at(keys, zAt(1, 1), side(s, aTop), 1.014);
      const frame = new THREE.Group(); frame.position.copy(A);
      frame.quaternion.setFromUnitVectors(V(0, 0, 1), B.clone().sub(A).normalize()); g.add(frame);
      const o = new THREE.Group(); frame.add(o);
      H = { node: o, off: A, inv: frame.quaternion.clone().invert() };
      piv.push({ o, ax: 'z', k: s * open });
    }
    HOST[s] = H;
    const loc = q => { const v = q.clone().sub(H.off); return H.inv ? v.applyQuaternion(H.inv) : v; };
    /* three skins: the doorway painted on the hull (it cannot be cut, so it is a dark patch standing
       clear of the paint on a polygon offset -- at 1.0006 it z-fought the hull in a 12x7 grid of
       speckle), then the door's own dark inner face and its outer skin, both on the hinge.

       Each skin keeps its OWN material. The first cut set side = DoubleSide on the mesh's material,
       which for the outer skin is `paint` -- the hull's own material, shared by every panel on the
       ship -- so the whole hull turned double-sided and its back faces came through as black washing
       across the flank (Ian, 7 Dec). The outer skin takes a clone of the paint instead, and the inner
       face its own material, so nothing outside the door is touched. */
    for (const [k, mat, inset] of [[1.004, DOORWAY(), .042], [1.007, DOORIN(), .02], [1.014, skin, 0]]) {
      const pos = [], idx = [], on = k > 1.005;
      for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NA; j++) {
        const u = inset + (1 - 2 * inset) * i / NZ, v = inset + (1 - 2 * inset) * j / NA;
        const q = at(keys, zAt(u, v), side(s, aAt(v)), k), r = on ? loc(q) : q;
        pos.push(r.x, r.y, r.z);
      }
      for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) {
        const a0 = i * (NA + 1) + j, b0 = a0 + NA + 1;
        if (s > 0) idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
        else idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
      }
      const gm = new THREE.BufferGeometry();
      gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      gm.setIndex(idx); gm.computeVertexNormals();
      (on ? H.node : g).add(new THREE.Mesh(gm, mat));
    }
    const ring = () => { const q = [];
      for (let i = 0; i <= NZ; i++) q.push(at(keys, zAt(i / NZ, 0), side(s, aSill), 1.016));
      for (let j = 1; j <= NA; j++) q.push(at(keys, zAt(1, j / NA), side(s, aAt(j / NA)), 1.016));
      for (let i = NZ - 1; i >= 0; i--) q.push(at(keys, zAt(i / NZ, 1), side(s, aTop), 1.016));
      for (let j = NA - 1; j >= 0; j--) q.push(at(keys, zAt(0, j / NA), side(s, aAt(j / NA)), 1.016));
      q.push(q[0].clone()); return q; };
    H.node.add(tube(ring().map(loc), .028, M.gold));                   // the door's own gold rim
    seam(g, ring(), .022);                                             // and the cut it sits in
    const zc = stepZ !== undefined ? stepZ : (zAt(0, 0) + zAt(1, 0)) / 2;
    const len = stepLen !== undefined ? stepLen : (zAt(1, 0) - zAt(0, 0)) * .74;
    const sp = at(keys, zc, side(s, aSill - .26), 1.0);
    const tread = mesh(new THREE.BoxGeometry(.40, .055, len), M.gold, g);
    tread.position.set(sp.x + s * .13, sp.y - .02, zc); tread.rotation.z = -s * .10;
    for (let i = -2; i <= 2; i++) mesh(new THREE.BoxGeometry(.33, .022, .055), M.dark, g)
      .position.set(sp.x + s * .13, sp.y + .012, zc + i * len / 5.5);
    if (gull) {                                                        // the hinge runs the length of the roofline
      const A = at(keys, zAt(0, 1), side(s, aTop), 1.0), B = at(keys, zAt(1, 1), side(s, aTop), 1.0);
      const bar = mesh(new THREE.CylinderGeometry(.050, .050, A.distanceTo(B) * .92, 12), M.gold, g);
      bar.position.copy(A).lerp(B, .5); bar.rotation.x = Math.PI / 2;
      for (const u of [.18, .82]) { const q = A.clone().lerp(B, u);    // the two hinge shoes
        mesh(new THREE.BoxGeometry(.10, .09, .18), M.gold, g).position.set(q.x, q.y - .05, q.z); }
      const st = at(keys, zAt(.5, .18), side(s, aAt(.18)), 1.0);       // the gas strut's lower anchor
      mesh(new THREE.BoxGeometry(.08, .12, .08), M.gold, g).position.copy(st);
    } else {
      const hp = at(keys, z0, side(s, aTop), 1.0);                     // the hinge barrel and the stop
      const bar = mesh(new THREE.CylinderGeometry(.052, .052, .34, 12), M.gold, g);
      bar.rotation.z = Math.PI / 2; bar.position.set(hp.x + s * .05, hp.y, hp.z);
      mesh(new THREE.BoxGeometry(.09, .13, .09), M.gold, g).position.set(hp.x + s * .04, hp.y - .19, hp.z + .30);
    }
  }
  g.userData.doorHost = s => HOST[s];
  return HOST;
}
function doors(g, paint, keys, cab, [z0, z1], aSill, aBelt, zt, bRake = .2, aRake = .3, noSeam = false) {
  if (LITE) return;
  const N = 7;
  /* the sweep: from the top of each door's rear edge, rising over the deck and closing on the centre line at the tail fin */
  if (zt) for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 12; i++) { const u = i / 12; q.push(at(keys, z1 + (zt - z1) * u, side(s, aBelt + (Math.PI / 2 - .05 - aBelt) * u ** 1.7))); } seam(g, q, .026); }
  for (const s of [-1, 1]) {
    const pts = [];
    if (noSeam) { if (!cab) continue; } else
    for (let i = 0; i <= N; i++) { const u = i / N; pts.push(at(keys, z0 + aRake * u, side(s, aSill + (aBelt - aSill) * u))); }   // the front edge: the A pillar
    if (!noSeam) {
      if (!cab) for (let i = 1; i < N; i++) pts.push(at(keys, z0 + aRake + (z1 - z0 - aRake - bRake) * i / N, side(s, aBelt)));
      for (let i = 0; i <= N; i++) { const u = i / N; pts.push(at(keys, z1 - bRake * u, side(s, aBelt + (aSill - aBelt) * u))); }  // the rear edge: the B pillar, bRake of lean
    }
    if (!noSeam) { for (let i = 1; i < N; i++) pts.push(at(keys, z1 - (z1 - z0) * i / N, side(s, aSill)));               // the sill
      pts.push(pts[0].clone()); seam(g, pts); }
    if (cab) {                                                       // the frame over the glass, to the spine
      const fr = (z, dz) => { const q = []; for (let i = 0; i <= N; i++) { const u = i / N; q.push(at(cab, z + dz * u, side(s, .1 + (Math.PI / 2 - .16) * u), 1.012)); } return q; };
      g.add(tube(fr(z0 + aRake, .35), .05, paint)); g.add(tube(fr(z1 - bRake, -.3), .05, paint));
      const rail = []; for (let i = 0; i <= N; i++) rail.push(at(cab, z0 + aRake + (z1 - z0 - aRake - bRake) * i / N, side(s, .1), 1.012)); g.add(tube(rail, .04, paint));
    }
  }
  if (cab) { const sp = []; for (let i = 0; i <= 8; i++) sp.push(at(cab, z0 + .5 + (z1 - z0 - .9) * i / 8, Math.PI / 2, 1.02)); g.add(tube(sp, .06, M.gold)); }
}
/* ==== hood ornaments (6 Dec 2026; moved forward 7 Dec). Each craft carries her own piece, turned the way a real chessman
   is -- a lathed profile in gold with a cut stone set in it. The Knight is the exception, as he always
   is: a horse's head is not a turning, so his is cut from wedges above a short turned base. */
const GEM = () => cached('gem', () => new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, metalness: .1, roughness: .04,
  clearcoat: 1, clearcoatRoughness: .02, envMap: env, envMapIntensity: 2.8, emissive: 0x1b3a56, emissiveIntensity: .6 }));
const gem = (g, r, x, y, z) => { const m = mesh(new THREE.OctahedronGeometry(r, 0), GEM(), g); m.position.set(x, y, z); m.rotation.y = .4; return m; };
const CHESS = {
  king:   [[0,0],[.17,0],[.17,.04],[.10,.07],[.08,.16],[.11,.21],[.09,.30],[.13,.34],[.13,.38],[.065,.41],[.06,.45],[0,.45]],
  queen:  [[0,0],[.17,0],[.17,.04],[.10,.07],[.075,.20],[.105,.27],[.085,.36],[.145,.42],[.145,.455],[.05,.48],[0,.48]],
  rook:   [[0,0],[.17,0],[.17,.04],[.115,.08],[.105,.30],[.15,.34],[.15,.46],[0,.46]],
  bishop: [[0,0],[.17,0],[.17,.04],[.10,.07],[.085,.20],[.13,.25],[.105,.30],[.075,.42],[.035,.52],[0,.56]],
  knight: [[0,0],[.17,0],[.17,.04],[.11,.08],[.10,.22],[.125,.25],[0,.25]],
};
function chessman(kind) {
  const g = new THREE.Group(), prof = CHESS[kind] || CHESS.queen;
  mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(.002, r), y)), LITE ? 10 : 22), M.gold, g);
  if (kind === 'king') {
    gem(g, .055, 0, .50, 0);
    mesh(new THREE.BoxGeometry(.032, .15, .032), M.gold, g).position.set(0, .62, 0);
    mesh(new THREE.BoxGeometry(.10, .032, .032), M.gold, g).position.set(0, .645, 0);
  } else if (kind === 'queen') {
    const t = mesh(new THREE.TorusGeometry(.115, .016, 8, 20), M.gold, g); t.rotation.x = Math.PI / 2; t.position.y = .47;
    for (let i = 0; i < 6; i++) gem(g, .030, Math.cos(i / 6 * Math.PI * 2) * .115, .505, Math.sin(i / 6 * Math.PI * 2) * .115);
    gem(g, .045, 0, .56, 0);
  } else if (kind === 'rook') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2;
      mesh(new THREE.BoxGeometry(.055, .075, .055), M.gold, g).position.set(Math.cos(a) * .115, .495, Math.sin(a) * .115); }
    gem(g, .040, 0, .38, -.105);
  } else if (kind === 'bishop') {
    const sl = mesh(new THREE.BoxGeometry(.016, .13, .09), M.dark, g); sl.position.set(0, .40, -.055); sl.rotation.x = -.5;
    gem(g, .042, 0, .60, 0);
  } else {
    const neck = mesh(new THREE.BoxGeometry(.095, .23, .13), M.gold, g); neck.position.set(0, .35, .015); neck.rotation.x = .22;
    const head = mesh(new THREE.BoxGeometry(.090, .105, .215), M.gold, g); head.position.set(0, .465, -.055); head.rotation.x = -.30;
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.BoxGeometry(.028, .07, .028), M.gold, g); ear.position.set(sx * .030, .535, .030); ear.rotation.x = .2; }
    for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(.020, .075, .045), M.gold, g).position.set(0, .50 - i * .075, .075 + i * .018);
    for (const sx of [-1, 1]) gem(g, .022, sx * .046, .475, -.055);
  }
  return g;
}
/* z is measured from the nose, not the middle of the bonnet: the first pass stood all five about 1.3
   behind the nose, which is nowhere a car has ever worn one (Ian, 7 Dec). Each now sits about .45
   aft of its own leading station, at the front edge of the hood over the grille, where a Spirit of
   Ecstasy or a Jaguar leaper stands. */
function ornament(g, keys, kind, z, scale = 1) {
  const p = at(keys, z, Math.PI / 2, 1.0), o = chessman(kind);
  o.position.set(0, p.y - .02, z); o.scale.setScalar(scale); g.add(o);
}
function bonnet(g, keys, [z0, z1], a = .5) {
  if (LITE) return;
  for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 6; i++) q.push(at(keys, z0 + (z1 - z0) * i / 6, Math.PI / 2 - s * a)); seam(g, q); }
  const c = []; for (let i = 0; i <= 8; i++) c.push(at(keys, z1, Math.PI / 2 - a + 2 * a * i / 8)); seam(g, c);
}
/* muscle-car louvres across the bonnet: short slots lying along the body's own curve, so they follow the
   crown instead of floating over it. Angles are measured from the top centre like bonnet()'s own seams, and
   kept inside them. */
function louvres(g, keys, [z0, z1], rows, a0, a1, per = 6) {
  if (LITE) return;
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) {
    const z = z0 + (z1 - z0) * (rows < 2 ? .5 : r / (rows - 1)), q = [];
    for (let i = 0; i <= per; i++) q.push(at(keys, z, Math.PI / 2 - s * (a0 + (a1 - a0) * i / per)));
    seam(g, q, .045);
  }
}
function belly(g, keys, o) {
  if (LITE) return;
  const B = BELLY();
  const kk = []; for (let i = 0; i <= 10; i++) { const z = o.z0 + (o.z1 - o.z0) * i / 10, yb = bottomY(keys, 0, z), e = Math.sin(Math.PI * i / 10);
    kk.push([z, .02 + .22 * Math.sqrt(e), .04, .02 + .14 * Math.sqrt(e), 2.6, yb + .03]); }
  mesh(loft(kk, 3), B, g);                                                                        // the keel
  for (let z = o.z0 + 1.2; z < o.z1 - .6; z += 1.7) { const q = []; for (let i = 0; i <= 8; i++) q.push(at(keys, z, -Math.PI / 2 - .75 + 1.5 * i / 8)); seam(g, q); }
  for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 8; i++) q.push(at(keys, o.z0 + .8 + (o.z1 - o.z0 - 1.6) * i / 8, side(s, -.82))); seam(g, q); }
  for (const s of [-1, 1]) {
    const x = s * o.scoop[1], z = o.scoop[0], yb = bottomY(keys, x, z + .8);                       // the water scoops
    const sc = mesh(loft([[z, .05, .05, .05, 2, 0], [z + .25, .34, .12, .16, 2.4, 0], [z + 1.4, .3, .1, .12, 2.4, .02], [z + 1.9, .05, .04, .04, 2, .04]], 4), B, g); sc.position.set(x, yb - .08, 0);
    mesh(new THREE.TorusGeometry(.22, .035, 8, 24), M.gold, g).position.set(x, yb - .1, z + .22).clone();
    { const r = g.children[g.children.length - 1]; r.scale.set(1.4, .55, 1); }
    const n = mesh(new THREE.CircleGeometry(.2, 20), plasma(NEON, .7), g); n.scale.set(1.4, .55, 1); n.rotation.y = Math.PI; n.position.set(x, yb - .1, z + .26);
    for (const z2 of o.thrust) {                                                                 // the lift thrusters
      const xt = s * o.tx, y2 = bottomY(keys, xt, z2) - .02;
      const d = mesh(new THREE.CircleGeometry(.42, 28), B, g); d.rotation.x = Math.PI / 2; d.position.set(xt, y2, z2);
      const r = mesh(new THREE.TorusGeometry(.42, .045, 8, 28), M.gold, g); r.rotation.x = Math.PI / 2; r.position.set(xt, y2 - .01, z2);
      const c = mesh(new THREE.CircleGeometry(.3, 24), FL().liftCore, g); c.rotation.x = Math.PI / 2; c.position.set(xt, y2 - .015, z2);
      for (let k = 0; k < 3; k++) { const v = mesh(new THREE.BoxGeometry(.62, .03, .05), B, g); v.position.set(xt, y2 - .03, z2 - .2 + k * .2); }
      /* the post itself: the plume geometry is built along +z, so turning the group a quarter about x sends
         it straight down. Its own group, as the nozzle flames are, so the bake never merges it into the hull. */
      const F = FL(), fl = new THREE.Group(); fl.position.set(xt, y2 - .02, z2); fl.rotation.x = Math.PI / 2; g.add(fl);
      const hot = new THREE.Mesh(new THREE.CircleGeometry(.17, 20), glow(0xffffff)); hot.position.z = .004; fl.add(hot);
      const pl = new THREE.Mesh(plumeGeo(), F.liftMat); pl.renderOrder = 6; fl.add(pl);
      F.list.push({ fl, p: pl, hot, len: 1.7, r: .40, lift: true });
    }
    const gx = s * o.gear[2], q = [];                                                               // the gear bays
    for (const [zz, dx] of [[o.gear[0], -.32], [o.gear[0], .32], [o.gear[1], .32], [o.gear[1], -.32], [o.gear[0], -.32]]) q.push(V(gx + dx, bottomY(keys, gx + dx, zz) - .015, zz));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q, false, 'catmullrom', 0.05), 40, .022, 5), SHUT));
    const vx = s * o.vent[1], vz = o.vent[0], vy = bottomY(keys, vx, vz) - .02;                    // the vortex vents
    const vr = mesh(new THREE.TorusGeometry(.3, .05, 8, 28), M.gold, g); vr.rotation.x = Math.PI / 2; vr.position.set(vx, vy, vz);
    const vd = mesh(new THREE.CircleGeometry(.28, 24), SHUT, g); vd.rotation.x = Math.PI / 2; vd.position.set(vx, vy - .005, vz);
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.BoxGeometry(.5, .03, .04), M.gold, g); b.rotation.y = k * Math.PI / 4 + s * .3; b.position.set(vx, vy - .02, vz); }
  }
}

/* ==== ♚ the King: the Grand Tourer with a coke-bottle waist: long hood, the body pinched in at the cabin between flared
   front and rear haunches, so from above it is two wishbones meeting at the waist; the cabin set back, the widest tail and
   light in the fleet, and a level pair of royal fins, broad and squared (chosen Nov 2026 over the boxy body and the
   open-wheel layout, which went to the Knight) */
function king(paint) {
  const g = new THREE.Group();
  const keys = [[-6.0, 1.6, .22, .22, 3, .55], [-5.4, 2.15, .45, .42, 4, .6], [-3.6, 2.35, .68, .5, 4.2, .64], [-1.3, 1.65, .8, .5, 3.4, .68], [0.6, 1.55, .84, .5, 3.2, .7], [2.6, 2.3, .84, .5, 4.2, .74], [4.8, 2.45, .72, .46, 4.4, .78], [5.95, 2.1, .55, .4, 4, .8]];
  const TPOD = [[2.2, .42, .44, .38, 2.4, .95], [3.0, .72, .8, .6, 2.6, .95], [4.6, .8, .82, .6, 2.6, .95], [5.8, .52, .52, .45, 2.6, .9], [6.0, .44, .44, .40, 2.4, .9]];
  const NPOD = [[-5.5, .34, .34, .30, 2.4, .80], [-4.8, .62, .62, .5, 2.6, .82], [-3.0, .64, .64, .5, 2.6, .85], [-2.2, .34, .34, .30, 2.4, .85]];
  mesh(loft(keys), paint, g);
  for (const s of [-1, 1]) {
    mesh(loft(TPOD, 6), paint, g).position.x = s * 1.95;
    mesh(loft(NPOD, 6), paint, g).position.x = s * 1.9;
    /* the four pods read as turbine fairings, so they are now open at both ends instead of tapering shut:
       each loft stops at a station that still has width, and that flat end becomes the mouth. A gold lip
       stands proud of it on a short barrel, with the loft's own end cap hidden behind the fan face or the
       burner at the bottom. Radii are the end station's own half-width, read off sectionAt. */
    inlet(g, s * 1.90, .80, -5.50, .34, -1);   jet(g, s * 1.90, .85, -2.20, .34, +1);
    inlet(g, s * 1.95, .95,  2.20, .42, -1);   jet(g, s * 1.95, .90,  6.00, .44, +1);
    /* the fairings, finished: joints and an access panel so they read as built, the gold shoulder carried
       across them, a fence in the valley where each meets the body, and the scorch aft of each mouth. */
    for (const [K, XO, Z0, Z1, ZV] of [[NPOD, 1.90, -5.5, -2.2, -2.2], [TPOD, 1.95, 2.2, 6.0, 6.0]]) {
      podRing(g, K, XO, s, Z0 + (Z1 - Z0) * .30); podRing(g, K, XO, s, Z0 + (Z1 - Z0) * .64);
      podPanel(g, K, XO, s, Z0 + (Z1 - Z0) * .38, Z0 + (Z1 - Z0) * .58, .34, 1.02);
      podShoulder(g, K, XO, s);
      podFence(g, K, keys, XO, s, Z0 + (Z1 - Z0) * .12, Z0 + (Z1 - Z0) * .74);
      podScorch(g, K, XO, s, ZV, +1, .95); }
  }
  /* the windshield's base moved forward from z -1.5 to -1.8 and down to meet the cowl there (the body's
     crown is 1.453 at that station, so the sill still tucks about .04 under it). The glass rises .61 over
     1.2 instead of .59 over .9: 27 degrees off the horizontal where it was 33. */
  const cab = [[-1.8, .2, .05, .05, 2, 1.36], [-0.6, 1.15, .62, .05, 3, 1.4], [1.0, 1.22, .82, .05, 3.2, 1.42], [3.0, 1.15, .55, .05, 3, 1.45], [4.4, .8, .14, .05, 2.6, 1.48]]; mesh(loft(cab, 6), M.glass, g);
  mesh(loft([[-0.3, .2, .03, .03, 2, 2.2], [0.4, .9, .1, .05, 4, 2.18], [2.2, .95, .1, .05, 4, 2.16], [3.2, .2, .03, .03, 2, 1.98]], 5), paint, g);
  shoulder(g, keys, .96);
  intake(g, 0, .5, -6.05, .42, 3.2, .55); lamps(g, 1.4, .82, -5.6, .58);
  podMarks(g, NPOD, 1.90, -5.5, -2.2); podMarks(g, TPOD, 1.95, 2.2, 6.0); vectorMark(g, TPOD, 1.95, 4.1);
  lightBar(g, 4.1, 1.12, 6.0); engine(g, -1.0, .45, 6.0, .34, 3); engine(g, 1.0, .45, 6.0, .34, 3);
  for (const x of [-1.6, -.4, .4, 1.6]) mesh(new THREE.BoxGeometry(.06, .4, 1.6), M.dark, g).position.set(x, .12, 5.2);
  fins(g, paint, [2.2, .35, -4.9, 1.7, .9, -.95, .7, .8], [2.35, .3, 2.7, 2.5, 1.3, -1.2, 1.1, 1.1]);
  blade(g, [[0.5, 2.2], [1.9, 2.95], [2.5, 2.95], [2.8, 2.2]], 0.042, paint);
  card(g, 'K', '♠', 2.00, 2.58, .34, 0.042);
  /* The tail is cut 15 degrees at both ends of its trailing edge (Ian, 6 Dec): down from the apex at
     the top, up from the root at the bottom, 0.65 of run and 0.174 either way. The trailing edge now
     runs y 1.62 to 2.78 instead of 1.45 to 2.95, which is what stops the rudder reading as a plank.
     The bottom is a chamfer on the corner, not a rake of the whole root: raking all 1.8 of root chord
     at 15 degrees would lift the trailing root by 0.48, float the fin off the rear deck and push the
     crest and the lettering off the panel. The outline starts at the chamfer so that the last two
     points are still the trailing edge, which is what blade() cuts the rudder from. */
  blade(g, [[5.35, 1.45], [4.2, 1.45], [5.5, 2.95], [6.15, 2.776], [6.0, 1.624]], 0.049, paint, [1, 4], .42);
  badge(g, 'K', 5.17, 2.1, .72, 0.049);
  /* the house name under the crest. The rudder takes the back of the fin from z 5.58, so the fixed panel
     runs 4.33 to 5.53 at this height: 1.06 of lettering sits in it with room either side. */
  decal(g, 'INGRAM MANOR', 4.93, 1.60, 1.06, .135, 0.049);
  strobe(g, 2.20, 2.95); strobe(g, 5.56, 2.935);                       // dorsal top, and the tail fin's fixed top edge
  royal(g, paint, [2.55, 1.2, 2.8, 2.4, 4.8, 3.4, 1.5]);
  doors(g, paint, keys, cab, [-0.9, 1.6], -.22, 1.0, 4.3, .2, .3, true); bonnet(g, keys, [-5.3, -2.6]); ornament(g, keys, 'king', -5.52);
  upDoors(g, paint, keys, { z0: -0.9, z1: 1.6, aSill: -.22, aTop: 1.10 });
  /* his hand sits low on the flank, not mid-panel: shoulder() lays the gold line across this door at
     y 1.216, and a fan centred on the panel runs straight through it. The clear field is the sill at
     .495 up to that line, so the cards are a little smaller and ride at y .97 with the arch. */
  louvres(g, keys, [-4.7, -3.35], 4, .14, .44);
  belly(g, keys, { z0: -5.4, z1: 5.3, scoop: [-4.8, .95], thrust: [-3.5, 3.4], tx: 1.2, gear: [-.8, 1.2, .95], vent: [4.5, .8] });
  return g;
}

/* rounded fender pods over the fins, as the King and Queen have them: [front, rear] for each side at |x| */
function pods(g, paint, x, front, rear) { for (const s of [-1, 1]) for (const k of [front, rear]) mesh(loft(k, 6), paint, g).position.x = s * x; }
/* ==== TILTING NACELLES (7 Dec 2026, Ian: "lets go osprey, since this is a sea mission").
   The Osprey way, not the Harrier way: the whole nacelle comes free of the hull and turns on an
   outboard bearing, rather than the hull staying put and only the nozzle vectoring. On the V-22 the
   "two engine nacelles are located at each end of a slightly forward swept wing and are able to pivot
   through 97.5 degrees" (Aerospaceweb), which is what carries it "from a helicopter mode, in which
   the aircraft can take-off, hover, and land like a helicopter; to an airplane mode" (US 9,377,784) --
   and the extra seven and a half degrees past vertical are the useful part: tilted back beyond the
   upright the thrust has a forward component, which is how you stop.
   The Bishop carries FOUR pods, fore and aft each side, so all four turn together. Tilting only the
   rear pair would be a pitching moment with nothing to trim it -- the nose would come up every time
   he went to the hover, which is exactly the wrong behaviour for station-keeping at sea.
   Each nacelle is a pair of groups: an outer at the bearing point that does the turning, and an inner
   offset by the same amount the other way, so everything inside still goes in at absolute craft
   coordinates and nothing else in the build has to know the nacelle moves. The sweep happens in the
   y-z plane at constant x, outboard of the fuselage, so a turning nacelle never swings into the hull. */
const TILT_MAX = 97.5 * Math.PI / 180;
function tiltPods(g, paint, x, specs) {
  const out = [];
  g.userData.tiltPivots = g.userData.tiltPivots || [];
  for (const s of [-1, 1]) {
    const row = [];
    for (const [keys, pz, py] of specs) {
      const piv = new THREE.Group(); piv.position.set(s * x, py, pz); g.add(piv);
      const inner = new THREE.Group(); inner.position.set(-s * x, -py, -pz); piv.add(inner);
      mesh(loft(keys, 6), paint, inner).position.x = s * x;
      g.userData.tiltPivots.push(piv);
      /* the bearing itself, so you can see what it turns on: a stub pylon off the hull that does NOT
         move, and a hub cap on the nacelle that does. */
      const yoke = mesh(new THREE.CylinderGeometry(.16, .16, .30, 12), M.gold, g);
      yoke.rotation.z = Math.PI / 2; yoke.position.set(s * (x - .34), py, pz);
      const hub = mesh(new THREE.CylinderGeometry(.21, .21, .14, 14), M.gold, inner);
      hub.rotation.z = Math.PI / 2; hub.position.set(s * (x - .12), py, pz);
      row.push(inner);
    }
    out.push(row);
  }
  return out;
}
/* ==== a roll cage (6 Dec 2026). The Rook's canopy rises from its cowl at about 75 degrees -- near
   enough square at the glass that the eye gets no diagonal there at all (Ian). A brace each side runs
   up to the canopy's upper front corner at exactly 45, tied across the front and footed through the
   deck, so the cage gives the line the glass does not. */
function rollcage(g, mat, x, [yLo, zLo], [yHi, zHi]) {
  for (const s of [-1, 1]) {
    g.add(tube([V(s * x, yLo, zLo), V(s * x * 1.03, (yLo + yHi) / 2, (zLo + zHi) / 2), V(s * x, yHi, zHi)], .055, mat));
    g.add(tube([V(s * x, yLo + .06, zLo + .04), V(s * x, yLo - .26, zLo + .16)], .05, mat));   // the foot, through the deck
  }
  g.add(tube([V(-x, yHi, zHi), V(0, yHi + .07, zHi - .02), V(x, yHi, zHi)], .05, mat));        // tied across the front
}
/* ==== skids (6 Dec 2026). The Rook's floor was flat and bare. She is the heaviest of the five, so she
   stands on a pair at the outer edges the way a helicopter does: a straight tube each side with its toe
   curled up and a small kick at the heel, carried on arched cross-bows that spring off the belly, and a
   gold wear shoe along the underside where she takes the ground. The bows are placed clear of the lift
   posts -- those sit at tx either side, and a bow landing on one would grow straight through it. */
function skids(g, keys, { x, z0, z1, drop = .52, bows = [], r = .075, mat = M.dark }) {
  for (const s of [-1, 1]) {
    const yb = bottomY(keys, x, (z0 + z1) / 2) - drop;
    g.add(tube([V(s * x, yb + .40, z0 - .62), V(s * x, yb + .12, z0 - .26), V(s * x, yb, z0),
                V(s * x, yb, z1), V(s * x, yb + .07, z1 + .22)], r, mat));
    for (const bz of bows) {
      const yh = bottomY(keys, x * .62, bz);
      g.add(tube([V(s * x, yb + .02, bz), V(s * x * .99, yb + (yh - yb) * .45, bz),
                  V(s * x * .84, yh - (yh - yb) * .10, bz), V(s * x * .62, yh + .05, bz)], r * .85, mat));
    }
    g.add(tube([V(s * x, yb - r * .6, z0 + .2), V(s * x, yb - r * .6, z1 - .1)], r * .5, M.gold));
  }
}
/* ==== ♜ the Rook: the heaviest and squarest of the family, a tower for a cabin, battlements on its roof and its tail */
function wedge(paint) {
  const g = new THREE.Group();
  /* she read as a square box from every angle (Ian), so the deck now falls away aft: 1.59 high at
     z 4.2, 1.44 at 5.1, 1.22 at the transom -- about 12 degrees over the last 1.75. Everything hung off
     these keys (the belly, the doors, the shoulder line, the skids) follows on its own. */
  /* ==== how square she is (6 Dec 2026). The fifth number in a key is the superellipse exponent, and it
     is the only thing deciding whether a section reads as a box or a tube: 2 is a pure ellipse, 8 is
     nearly a brick. Her canopy was already at 5 while her fairings sat at 2.4 to 2.8 -- all but
     ellipses -- which is exactly why the front panels did not agree with it (Ian). Boxy rules her now:
     the hull at 6, the fairings 4.6 to 5.4, the canopy brought up to match. Radiused corners rather
     than hard ones, so she keeps an aerodynamic feel: a pickup, not a crate. */
  const keys = [[-6.0, 1.9, .35, .3, 5.0, .6], [-5.3, 2.3, .6, .45, 6.0, .62], [-2.5, 2.45, .8, .5, 6.0, .66], [1, 2.5, .85, .5, 6.0, .7], [4.2, 2.45, .85, .5, 6.0, .74], [5.1, 2.40, .70, .47, 6.0, .74], [5.95, 2.3, .50, .42, 6.0, .72]];
  mesh(loft(keys), paint, g);
  /* her four pods were closed eggs -- they tapered to nothing at both ends and had no mouths at all,
     while the King's all breathe. The end stations open out to .44 instead of .1 so there is a mouth
     to put something in, and each takes a portcullis: intakes forward, exhausts aft, the two aft ones
     lit by the throttle like his burners. */
  const RNP = [[-5.78, .44, .46, .34, 4.6, .83], [-5.1, .68, .72, .52, 5.4, .84], [-3.0, .72, .74, .52, 5.4, .86], [-2.12, .44, .46, .34, 4.6, .86]];
  const RTP = [[1.98, .46, .50, .38, 4.6, .95], [2.9, .75, .82, .6, 5.4, .96], [4.7, .8, .84, .6, 5.4, .96], [5.85, .52, .52, .45, 5.0, .92], [6.08, .46, .46, .38, 4.6, .90]];
  pods(g, paint, 2.1, RNP, RTP);
  for (const s of [-1, 1]) {
    portcullis(g, s * 2.1, .83, -5.78, .44, -1, false); portcullis(g, s * 2.1, .86, -2.12, .44, +1, true);
    portcullis(g, s * 2.1, .95,  1.98, .46, -1, false); portcullis(g, s * 2.1, .90,  6.08, .46, +1, true);
    /* her fairings were four blank white surfaces, which is most of what you see of her from the side.
       The same detail pass the King's carry -- joint rings, an access panel, the gold shoulder line and
       a boundary-layer fence in the valley -- and heat staining led aft out of each hot grate. */
    for (const [K, Z0, Z1] of [[RNP, -5.78, -2.12], [RTP, 1.98, 6.08]]) {
      podRing(g, K, 2.1, s, Z0 + (Z1 - Z0) * .28); podRing(g, K, 2.1, s, Z0 + (Z1 - Z0) * .66);
      podPanel(g, K, 2.1, s, Z0 + (Z1 - Z0) * .36, Z0 + (Z1 - Z0) * .58, .34, 1.02);
      podShoulder(g, K, 2.1, s);
      podFence(g, K, keys, 2.1, s, Z0 + (Z1 - Z0) * .14, Z0 + (Z1 - Z0) * .72);
    }
    podScorch(g, RNP, 2.1, s, -2.12, +1, .80); podScorch(g, RTP, 2.1, s, 6.08, +1, .90);
  }
  const cab = [[-2.3, .2, .05, .05, 2, 1.42], [-1.9, 1.45, .92, .05, 6, 1.44], [1.5, 1.45, .98, .05, 6, 1.46], [1.9, .2, .05, .05, 2, 1.48]]; mesh(loft(cab, 6), M.glass, g);
  mesh(loft([[-2.0, .2, .03, .03, 2, 2.4], [-1.75, 1.52, .1, .05, 6, 2.4], [1.45, 1.52, .1, .05, 6, 2.42], [1.75, .2, .03, .03, 2, 2.42]], 5), paint, g);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.18, .2, .3), M.gold, g).position.set(s * 1.4, 2.58, -1.6 + i * .76);
  for (let i = 0; i < 4; i++) for (const z of [-1.72, 1.65]) mesh(new THREE.BoxGeometry(.3, .2, .16), M.gold, g).position.set(-1.05 + i * .7, 2.58, z);
  shoulder(g, keys, .96);
  intake(g, 0, .5, -6.05, .42, 3.6, .5); lamps(g, 1.5, .82, -5.76, .60);
  podMarks(g, RNP, 2.1, -5.78, -2.12); podMarks(g, RTP, 2.1, 1.98, 6.08); vectorMark(g, RTP, 2.1, 4.0);
  louvres(g, keys, [-5.0, -3.6], 5, .16, .50);                       // hood vents: the heat ship sheds where the air is coldest
  /* ==== her stern (6 Dec 2026). It was a flat white slab with two bare gold hoops on it. It is now a
     gatehouse: a dark transom recessed between the pods with the engines set into it and a gold frame
     round it, and the battlements carried aft along the top of each rear pod to meet it. The transom
     sits just proud of the loft's end cap for the same reason the portcullis faces do. */
  { const HW = 1.70, Y0 = .22, Y1 = 1.02, TZ = 5.98, t = .07, CY = (Y0 + Y1) / 2, HH = (Y1 - Y0) / 2;
    mesh(new THREE.PlaneGeometry(HW * 2, Y1 - Y0), DUCT(), g).position.set(0, CY, TZ + .02);
    for (const [bw, bh, ox, oy] of [[HW * 2, t, 0, HH], [HW * 2, t, 0, -HH], [t, Y1 - Y0, HW, 0], [t, Y1 - Y0, -HW, 0]])
      mesh(new THREE.BoxGeometry(bw, bh, .20), DUCT(), g).position.set(ox, CY + oy, TZ - .08);
    for (const [bw, bh, ox, oy] of [[HW * 2 + t * 2, t, 0, HH + t / 2], [HW * 2 + t * 2, t, 0, -HH - t / 2], [t, Y1 - Y0 + t * 2, HW + t / 2, 0], [t, Y1 - Y0 + t * 2, -HW - t / 2, 0]])
      mesh(new THREE.BoxGeometry(bw, bh, t * 1.4), M.gold, g).position.set(ox, CY + oy, TZ + .04);
  }
  { const K = RTP, topAt = z => { for (let i = 0; i < K.length - 1; i++) if (z <= K[i + 1][0]) {
        const u = (z - K[i][0]) / (K[i + 1][0] - K[i][0]), a = K[i][5] + K[i][2], b = K[i + 1][5] + K[i + 1][2];
        return a + (b - a) * u; } return K[K.length - 1][5] + K[K.length - 1][2]; };
    for (const s of [-1, 1]) for (let z = 3.3; z <= 5.5; z += .55)
      mesh(new THREE.BoxGeometry(.20, .18, .26), M.gold, g).position.set(s * 2.1, topAt(z) - .05, z); }
  lightBar(g, 4.4, 1.14, 6.0); engine(g, -1.1, .5, 6.0, .36, 3); engine(g, 1.1, .5, 6.0, .36, 3);
  for (const x of [-1.6, -.4, .4, 1.6]) mesh(new THREE.BoxGeometry(.06, .4, 1.6), M.dark, g).position.set(x, .15, 5.2);
  fins(g, paint, [2.3, .35, -5.0, 1.7, .9, -.95, .7, .8], [2.4, .3, 2.7, 2.5, 1.3, -1.2, 1.1, 1.1]);
  blade(g, [[2.1, 1.55], [3.0, 2.35], [3.9, 2.109], [4.2, 1.55]], 0.049, paint);   // 15 deg off the apex, as the King's tail
  /* she was the only one of the five with no rudder at all. blade() cuts a rudder as a quad off the
     last two points, which a crenellated outline cannot give it -- so the outline now ends level at
     the embrasure and the rudder is that plain bay, z 5.80 to 6.15. Her last merlon is then set on the
     rudder's own pivot, so the battlement swings with it. */
  /* the root rakes with the deck now -- held level it stood clear of the hull at the stern. blade()
     already interpolates the rudder's hinge along a sloped root, so the cut still lands true. */
  const RFIN = [[4.9, 1.45], [5.0, 3.0], [5.3, 3.0], [5.3, 2.78], [5.55, 2.78], [5.55, 3.0], [5.8, 3.0], [5.8, 2.78], [6.15, 2.78], [6.15, 1.18]];
  blade(g, RFIN, 0.056, paint, 2, .35);
  { const sf = g.userData.surf, rd = sf[sf.length - 1];                // the pivot blade() just made, at (0, 1.6, 5.80)
    mesh(new THREE.BoxGeometry(0.056 * 1.9, .22, .20), paint, rd.pivot)
      .position.set(0, 2.89 - rd.pivot.position.y, 6.05 - rd.pivot.position.z); }   // off the pivot, so a raked root moves it too
  badge(g, 'R', 5.50, 2.30, .82, 0.056);
  decal(g, 'INGRAM MANOR', 5.31, 1.72, .76, .105, 0.056);
  strobe(g, 3.10, 2.34); strobe(g, 5.15, 3.0);                        // the dorsal's apex, and her first merlon
  doors(g, paint, keys, cab, [-1.7, 1.2], -.22, .95, 4.95, .8, .7);   // both pillars laid well back
  bonnet(g, keys, [-5.4, -2.7]); ornament(g, keys, 'rook', -5.50); belly(g, keys, { z0: -5.5, z1: 5.4, scoop: [-4.8, 1.05], thrust: [-3.6, 3.5], tx: 1.3, gear: [-1.4, 1.1, 1.35], vent: [4.6, .9] });
  rollcage(g, M.dark, 1.35, [1.41, -2.77], [2.26, -1.92]);            // 45 deg, onto the canopy's front corner
  skids(g, keys, { x: 1.9, z0: -4.2, z1: 4.4, bows: [-2.2, 2.0] });   // bows clear of the lift posts at z -3.6 and 3.5
  return g;
}
/* ==== 3 · the Streamliner */
function streamliner(paint) {
  const g = new THREE.Group();
  const keys = [[-5.9, .9, .6, .3, 2.6, .8], [-4.8, 1.4, .78, .45, 3, .8], [-2, 1.6, .92, .5, 3, .85], [1, 1.65, 1.15, .5, 3, .9], [3.5, 1.5, 1.0, .5, 3, .9], [5.6, 1.0, .6, .4, 2.8, .85], [6.5, .5, .32, .3, 2.4, .8]];
  mesh(loft(keys), paint, g);
  /* her forward fenders were closed blanks, and she was feeding THREE engines through one small
     central hole. They open at .40 instead of .1 and each takes a mouth of its own, so her face has
     three. They are her own central intake's part, not the King's fan or the Rook's portcullis: a
     polished oval, which is what a showpiece streamliner wears. */
  /* both inboard ends used to taper shut (half-width .05), so air went in her nose and never came out,
     and her rear pods burned without drawing anything (Ian, 6 Dec). They now end on a station that still
     has width, and that flat end becomes a mouth with the loft's own cap as its hidden backstop: the
     forward fairing boat-tails to .30 and vents aft, the rear one opens at .32 and draws forward. The
     jet stands .42 proud and the inlet .30, so across the 1.2 gap they clear each other by .48. */
  const QNP = [[-5.86, .40, .44, .34, 2.6, .61], [-5.1, .62, .7, .5, 2.4, .62], [-3.2, .72, .75, .55, 2.4, .62], [-1.5, .44, .46, .40, 2.3, .60], [-0.8, .30, .32, .28, 2.4, .60]];
  const QTP = [[0.4, .32, .34, .30, 2.4, .60], [1.4, .55, .6, .5, 2.4, .62], [3.4, .78, .82, .6, 2.4, .66], [5.4, .5, .55, .45, 2.4, .66], [6.2, .08, .1, .1, 2, .64]];
  for (const s of [-1, 1]) for (const k of [QNP, QTP]) mesh(loft(k, 6), paint, g).position.x = s * 1.7;
  /* her four fenders were blank white eggs -- the King and the Rook were dressed on 6 Dec and she was not.
     The same pass, read off her own sections: two joints round each fairing, an access panel on the upper
     outboard flank, the gold shoulder carried across instead of dying at the body, and soot creeping
     forward from the rear nozzles. No fence in the valley: her fairings sit low on the flank and are half
     buried, so there is no valley to stand one in, and no bonnet louvres -- those are the Rook's. */
  for (const s of [-1, 1]) {
    for (const [K, Z0, Z1] of [[QNP, -5.86, -0.8], [QTP, 0.4, 6.2]]) {
      podRing(g, K, 1.7, s, Z0 + (Z1 - Z0) * .30); podRing(g, K, 1.7, s, Z0 + (Z1 - Z0) * .62);
      podPanel(g, K, 1.7, s, Z0 + (Z1 - Z0) * .36, Z0 + (Z1 - Z0) * .56, .34, 1.02);
      podShoulder(g, K, 1.7, s);
    }
    jet(g, s * 1.7, .60, -0.8, .30, +1);   inlet(g, s * 1.7, .60, 0.4, .32, -1);
    podScorch(g, QNP, 1.7, s, -0.80, +1, .80); podScorch(g, QTP, 1.7, s, 6.16, +1, .82);
  }
  const cab = [[-1.2, .2, .05, .05, 2, 1.6], [-.4, 1.05, .45, .05, 2.6, 1.62], [1.6, 1.15, .58, .05, 2.8, 1.7], [3.2, .8, .3, .05, 2.6, 1.7], [3.8, .2, .05, .05, 2, 1.68]]; mesh(loft(cab, 6), M.glass, g);
  const seam = smooth(keys, 4).slice(0, -1).map(([z, , t, , , y]) => V(0, y + t + .02, z)); g.add(tube(seam, 0.11, M.gold));
  for (let i = 2; i < seam.length - 1; i += 2) mesh(new THREE.SphereGeometry(.06, 8, 6), M.brass, g).position.set(.14, seam[i].y + .02, seam[i].z).clone();
  for (let i = 2; i < seam.length - 1; i += 2) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.055, 8, 6), M.brass, g).position.set(s * .15, seam[i].y, seam[i].z);
  /* the central intake was scaled 1.0 wide by 1.25 tall -- a porthole standing on end. A streamliner's
     air entry is wide and low, so it is 1.75 by .78 now and fills her face. */
  intake(g, 0, .70, -5.98, .45, 1.75, .78);
  for (const s of [-1, 1]) intake(g, s * 1.7, .61, -5.95, .40, 1.45, .95);
  lamps(g, 1.7, .72, -6.02, .46);
  podMarks(g, QNP, 1.7, -5.86, -0.8); podMarks(g, QTP, 1.7, 0.4, 6.2); vectorMark(g, QTP, 1.7, 3.3);
  /* and the spine does not stop at the cowl. It comes down over the nose and splits the grille, the way
     a streamliner's centre rib does, carrying its rivets with it. */
  { const pr = [V(0, 1.40, -5.80), V(0, 1.18, -5.98), V(0, .88, -6.06), V(0, .56, -6.04), V(0, .30, -5.92)];
    g.add(tube(pr, .085, M.gold));
    for (const q of [pr[1], pr[2], pr[3]]) mesh(new THREE.SphereGeometry(.05, 8, 6), M.brass, g).position.set(0, q.y, q.z - .07); }
  /* the chin splitter. Her face is three mouths over a blank white apron; a streamliner of this era carries
     a splitter under the centre grille, and it gives the nose rib something to land on. A thin slab standing
     proud of the nose at z -6.46, buried in the belly by z -4.7, gold round its leading edge, two small
     strakes on it. It stays inside x 0.92 so it clears the outer mouths and the forward fairings. */
  const QSP = [[-6.46, .40, .03, .03, 6, .295], [-6.16, .78, .04, .04, 6, .31], [-5.70, .92, .045, .045, 6, .34], [-5.10, .84, .04, .04, 6, .40], [-4.70, .52, .035, .035, 6, .45]];
  mesh(loft(QSP, 6), paint, g);
  { const E = smooth(QSP, 4), L = [];
    for (let i = E.length - 1; i >= 0; i--) L.push(V(-E[i][1], E[i][5], E[i][0]));
    for (let i = 1; i < E.length; i++) L.push(V(E[i][1], E[i][5], E[i][0]));
    g.add(tube(L, .028, M.gold)); }
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.032, .13, .9), M.gold, g).position.set(s * .60, .40, -5.72);
  engine(g, 0, .82, 6.45, .4, 3.6); for (const s of [-1, 1]) engine(g, s * 1.7, .64, 6.15, .26, 2.4);
  lightBar(g, 1.45, 1.29, 6.02);
  fins(g, paint, [2.2, .2, -4.6, 1.6, .9, -.95, .7, .7], [2.3, .2, 2.4, 2.4, 1.3, -1.2, 1.1, 1.0]);
  blade(g, [[2.5, 2.0], [3.6, 2.6], [4.1, 2.6], [4.5, 1.85]], 0.042, paint); card(g, 'Q', '♥', 3.78, 2.27, .33, 0.042); blade(g, [[5.2, 1.3], [6.3, 2.75], [6.85, 2.7], [6.6, 1.05]], 0.045, paint, 3, .38); badge(g, 'Q', 5.93, 1.82, .64, 0.045);
  /* the house name goes on her door, not on a fin: her tail fin's root is sunk in the hull so there is no
     clear panel under the crest, and her dorsal now carries the Q. On the flank it is laid on the hull by
     hullPlate, at the door's own centre. Both strobes stand on fixed structure -- the dorsal's top edge,
     and the tail's top edge forward of the rudder hinge at 6.47. */
  strobe(g, 3.85, 2.60); strobe(g, 6.38, 2.742);
  royal(g, paint, [2.3, .9, 2.0, 3.0, 6.0, 4.6, .75]);
  /* the King's body styling brought across, as Ian asked: his gold shoulder line the length of her
     body, his bonnet louvres (shallower, since she is the streamliner and her crown is softer), and
     the diffuser strakes under her tail, narrowed to her beam. */
  shoulder(g, keys, .96);
  louvres(g, keys, [-4.6, -3.0], 4, .13, .40);
  for (const x of [-.90, -.30, .30, .90]) mesh(new THREE.BoxGeometry(.055, .36, 1.5), M.dark, g).position.set(x, .24, 5.1);
  doors(g, paint, keys, cab, [-0.6, 2.3], -.2, 1.0, 5.25, .2, .85, true);
  /* her tread sits in the gap between the fairings -- the only place you could step in -- and stops
     short of the new intake's lip at z .10 */
  upDoors(g, paint, keys, { z0: -0.6, z1: 2.3, aSill: -.20, aTop: 1.12, rake: .20, bRake: .34, stepZ: -.37, stepLen: .70, gull: true, open: 1.22 });
  /* her name rides ON the door, so it lifts with it */
  hullPlate(g, keys, decalMat('INGRAM MANOR'), .85, .40, 1.15, .121, g.userData.doorHost);
  bonnet(g, keys, [-5.0, -2.6], .45); ornament(g, keys, 'queen', -5.42); belly(g, keys, { z0: -5.2, z1: 5.9, scoop: [-4.4, .6], thrust: [-3.3, 3.2], tx: .85, gear: [-.6, 1.8, .85], vent: [5.0, .5] });
  return g;
}

/* the point on a lofted section at angle a (0 = right side, pi/2 = top, pi = left), for lines that lie on the body */
const onBody = ([z, w, t, b, n, y], a, k = 1.012) => { const c = Math.cos(a), s = Math.sin(a), e = 2 / n;
  return V(k * w * Math.sign(c) * Math.abs(c) ** e, y + k * (s > 0 ? t : b) * Math.sign(s) * Math.abs(s) ** e, z); };
/* ==== ♝ the Bishop: the family's rounded body, slimmer, a tall mitre for a cabin with its slit, one diagonal gold crease */
function bishop(paint) {
  const g = new THREE.Group();
  const keys = [[-6.1, 1.3, .25, .25, 3, .55], [-5.3, 1.75, .5, .42, 3.6, .6], [-2, 1.9, .72, .48, 3.8, .64], [1.5, 1.95, .75, .48, 3.8, .68], [4.6, 1.85, .65, .45, 3.8, .72], [5.95, 1.65, .55, .42, 3.6, .74]];
  mesh(loft(keys), paint, g);
  /* his four were sealed white eggs like the Knight's and the Queen's: closed at both ends, so he drew
     nothing in and let nothing out. Each now ends on a station that still has width and that flat end
     becomes a mouth, with the loft's own cap as the hidden backstop -- a fan forward, a burner aft on
     the front pair, the rear pair drawing forward and keeping the engine plume they already had. Then
     the fairing pass the rest of the fleet has: two joints round each, an access panel on the upper
     outboard flank, the gold shoulder carried across, soot off the hot ends. No fence -- his fairings
     sit low and half buried in the flank, so there is no valley to stand one in. */
  const BNP = [[-5.8, .32, .34, .28, 2.4, .78], [-5.0, .55, .62, .45, 2.6, .8], [-3.0, .58, .64, .45, 2.6, .82], [-2.1, .30, .32, .27, 2.4, .82]];
  const BTP = [[1.8, .34, .36, .30, 2.4, .9], [2.8, .62, .72, .52, 2.6, .9], [4.6, .66, .74, .52, 2.6, .92], [5.75, .42, .45, .4, 2.4, .9], [6.05, .28, .30, .26, 2.4, .88]];
  /* HIS FOUR NACELLES TURN. Everything that belongs to a pod -- the duct, its mouths, its rings and
     panel and shoulder, its scorch, its stencils and its plume -- goes inside that pod's nacelle, so
     the whole assembly swings as one piece and nothing is left hanging in the air behind it. */
  /* the bearing sits on the nacelle's SHOULDER, not on its axis -- y 1.24 against a duct centred at
     .80 and .90. That is where a tiltrotor's bearing really is (the V-22's nacelle hangs off the wing
     spar at its top, not through its middle), and it is also what keeps her landable: pivoted about
     the axis, a four-metre duct turned vertical hangs a clear metre below the belly and she would be
     standing on her engines. Hung from the shoulder she swings up instead, and the ducts stay inside
     the hull's own ground line. */
  const NAC = tiltPods(g, paint, 1.78, [[BNP, -3.95, 1.24], [BTP, 3.93, 1.24]]);
  for (let si = 0; si < 2; si++) {
    const s = si ? 1 : -1, FW = NAC[si][0], AF = NAC[si][1];
    inlet(FW, s * 1.78, .78, -5.8, .32, -1);  jet(FW, s * 1.78, .82, -2.1, .30, +1);
    inlet(AF, s * 1.78, .90, 1.8, .34, -1);
    for (const [K, Z0, Z1, N] of [[BNP, -5.8, -2.1, FW], [BTP, 1.8, 6.05, AF]]) {
      podRing(N, K, 1.78, s, Z0 + (Z1 - Z0) * .28); podRing(N, K, 1.78, s, Z0 + (Z1 - Z0) * .64);
      podPanel(N, K, 1.78, s, Z0 + (Z1 - Z0) * .36, Z0 + (Z1 - Z0) * .58, .34, 1.02);
      podShoulder(N, K, 1.78, s);
    }
    podScorch(FW, BNP, 1.78, s, -2.12, +1, .72); podScorch(AF, BTP, 1.78, s, 6.03, +1, .85);
    podMarks(FW, BNP, 1.78, -5.8, -2.1, .11, s); podMarks(AF, BTP, 1.78, 1.8, 6.05, .11, s);
    vectorMark(AF, BTP, 1.78, 3.9, .10, s);
    engine(AF, s * 1.78, .9, 6.05, .22, 2);
  }
  const mitre = [[-2.6, .15, .05, .05, 2, 1.18], [-1.5, .95, .85, .05, 1.7, 1.22], [0.3, 1.0, 1.5, .05, 1.45, 1.25], [2.2, .85, 1.1, .05, 1.6, 1.3], [3.5, .15, .08, .05, 2, 1.34]];
  mesh(loft(mitre, 8), M.glass, g);
  g.add(tube(smooth(mitre, 4).slice(1, -1).map(([z, , t, , , y]) => V(0, y + t + .01, z)), .05, M.gold));
  const S = smooth(keys, 6).slice(4, -3); g.add(tube(S.map((k, i) => onBody(k, Math.PI * (1 - i / (S.length - 1)))), .06, M.gold));
  g.add(tube([V(-.5, 1.75, -1.3), V(-.1, 2.3, 0), V(.4, 2.05, 1.3)], .03, glow(NEON)));
  intake(g, 0, .55, -6.15, .34, 2.6, .6); lamps(g, 1.2, .72, -5.85, .50);
  lightBar(g, 3.2, 1.15, 5.95); engine(g, 0, .62, 6.0, .42, 3.6);
  fins(g, paint, [1.85, .35, -5.0, 1.6, .95, -1.0, .75, .7], [1.95, .35, 2.6, 2.4, 1.35, -1.25, 1.1, 1.0]);
  blade(g, [[1.4, 2.45], [2.4, 2.8], [2.8, 2.75], [3.5, 1.4]], 0.035, paint); blade(g, [[4.3, 1.35], [5.8, 3.35], [6.15, 3.25], [6.05, 1.3]], 0.045, paint, 3, .3); badge(g, 'B', 5.26, 2.0, .8, 0.045);
  /* strobes on fixed structure: the dorsal's top edge, and the tail's forward of the rudder hinge,
     which the .3 cut puts at z 5.85. The house name goes on his door flank, laid on the hull. */
  strobe(g, 2.60, 2.78); strobe(g, 5.82, 3.34);
  doors(g, paint, keys, mitre, [-1.8, 1.6], -.22, 1.0, 4.35); bonnet(g, keys, [-5.5, -2.9], .45); ornament(g, keys, 'bishop', -5.62);
  louvres(g, keys, [-5.2, -3.2], 4, .14, .40);
  hullPlate(g, keys, decalMat('INGRAM MANOR'), -0.10, .40, 1.05, .11); belly(g, keys, { z0: -5.6, z1: 5.4, scoop: [-4.8, .75], thrust: [-3.6, 3.4], tx: .95, gear: [-1.5, 1.2, 1.0], vent: [4.8, .6] });
  return g;
}
/* ==== ♞ the Knight: the open-wheel layout, shorter and lighter than the King's: a narrow fuselage under a bubble canopy,
   the four pods out on double wishbones, a raised neck behind the driver crested with a mane of gold blades, and twin tails
   canted out over the two rear engines, as the Hornet's, each with its rudder. Sitting nose-down, ready to jump. */
function knight(paint) {
  const g = new THREE.Group();
  const keys = [[-4.9, .45, .22, .2, 2.6, .62], [-4.1, .9, .5, .38, 3, .64], [-1.8, 1.1, .72, .46, 3.2, .66], [0.6, 1.15, .8, .48, 3.2, .7], [3.0, 1.05, .7, .44, 3, .72], [4.6, .85, .55, .4, 2.8, .74], [5.0, .6, .4, .32, 2.6, .74]];
  mesh(loft(keys), paint, g);
  const POD = [[-3.1, 2.3, .6, .62, .78], [3.0, 2.4, .72, .78, .86]];
  /* his four nacelles were sealed white eggs: closed at BOTH ends on the front pair and at the front on
     the rear pair, so the open-wheel racer of the fleet breathed through nothing at all (the same fault
     Ian caught on the Queen, times four). Each now ends on a station that still has width, and that flat
     end becomes a mouth with the loft's own cap hidden behind it -- a fan forward, a burner aft. They get
     the fairing pass too: two joints, an access panel, the gold shoulder carried over, soot off the hot
     ends. No fence: his pods hang out on wishbones, so there is no valley to stand one in. */
  const KNP = [[-4.7, .34, .36, .30, 2.4, .78], [-4.0, .56, .58, .44, 2.5, .78], [-2.2, .6, .62, .46, 2.5, .8], [-1.5, .32, .34, .28, 2.4, .80]];
  const KTP = [[1.1, .36, .38, .32, 2.4, .86], [2.0, .66, .74, .56, 2.5, .86], [4.0, .72, .78, .56, 2.5, .88], [4.9, .5, .5, .42, 2.5, .86]];
  for (const s of [-1, 1]) {
    mesh(loft(KNP, 6), paint, g).position.x = s * 2.3;
    mesh(loft(KTP, 6), paint, g).position.x = s * 2.4;
    inlet(g, s * 2.3, .78, -4.7, .34, -1);  jet(g, s * 2.3, .80, -1.5, .32, +1);
    inlet(g, s * 2.4, .86, 1.1, .36, -1);
    for (const [K, XO, Z0, Z1] of [[KNP, 2.3, -4.7, -1.5], [KTP, 2.4, 1.1, 4.9]]) {
      podRing(g, K, XO, s, Z0 + (Z1 - Z0) * .28); podRing(g, K, XO, s, Z0 + (Z1 - Z0) * .64);
      podPanel(g, K, XO, s, Z0 + (Z1 - Z0) * .36, Z0 + (Z1 - Z0) * .58, .34, 1.02);
      podShoulder(g, K, XO, s);
    }
    podScorch(g, KNP, 2.3, s, -1.52, +1, .70); podScorch(g, KTP, 2.4, s, 4.88, +1, .80);
    /* the braces, twice corrected by Ian (7 Dec). They began as car wishbones -- two pivots on the
       chassis converging to one ball joint at the upright -- which is right for a suspension and wrong
       for an engine mount, since the load wants spreading at the NACELLE. Turning them round fixed that
       end and left the other wrong: a whole nacelle still hung off ONE bearing on the spine. So each is
       now a four-member zigzag, an M lying fore and aft, with THREE feet on the fuselage and TWO on the
       engine: the frame is what has the length and the structure to take it, so that is the end that
       gets spread. Straight members, because a truss in tension and compression does not bow, and
       thinner at .062 since there are four of them where there were two. The fuselage feet are read off
       the hull's own section rather than set at a fixed x, so all three land on the skin wherever the
       body happens to be that wide, and the upper and lower braces splay as the body curves away. */
    for (const [zc, x, w, , y] of POD) for (const dy of [.28, -.22]) {
      const aB = dy > 0 ? .42 : -.30;
      const B = dz => at(keys, zc + dz, side(s, aB), 1.01), P = dz => V(s * (x - w * .9), y + dy * .6, zc + dz);
      const run = [B(-.95), P(-.45), B(0), P(.45), B(.95)];
      for (let i = 0; i < run.length - 1; i++) g.add(tube([run[i], run[i + 1]], .062, paint));
      for (const dz of [-.95, 0, .95]) mesh(new THREE.SphereGeometry(.115, 10, 8), M.gold, g).position.copy(B(dz));
      for (const dz of [-.45, .45]) mesh(new THREE.SphereGeometry(.13, 10, 8), M.gold, g).position.copy(P(dz));
    }
    /* the twin tails, canted out over the rear engines, each with a rudder */
    const tail = new THREE.Group(); tail.position.set(s * 2.4, 1.5, 0); tail.rotation.z = -s * .35; g.add(tail);
    blade(tail, [[2.3, 0], [3.9, 1.55], [4.55, 1.55], [4.85, 0]], .11, paint, 3, .3);
    /* his own emblem: a drawn horse's head with the card index J at the roundel's foot, so he reads
       as the Knight and as the Jack at once. The rudder takes the fin from z 4.25, so the strobe
       goes on the fixed top edge just forward of that. */
    badge(tail, 'horse', 3.64, .76, .86, .11); strobe(tail, 4.14, 1.55);
    (g.userData.surf || (g.userData.surf = [])).push(...tail.userData.surf);
    engine(g, s * 2.4, .86, 4.95, .3, 2.6);
  }
  /* the cockpit: a fighter's bubble canopy over the seat, a gold bow at the windscreen, flowing back into the neck and its mane */
  mesh(loft([[-1.9, .1, .05, .05, 2, 1.32], [-1.5, .62, .16, .05, 3, 1.34], [0.4, .65, .18, .05, 3, 1.4], [0.8, .1, .05, .05, 2, 1.42]], 5), M.dark, g);
  const cab = [[-2.6, .12, .05, .05, 2, 1.32], [-1.9, .62, .5, .05, 2.4, 1.33], [-0.6, .7, .72, .05, 2.3, 1.36], [0.6, .62, .62, .05, 2.3, 1.4], [1.5, .3, .3, .05, 2.2, 1.42], [1.9, .08, .06, .05, 2, 1.42]];
  mesh(loft(cab, 8), M.glass, g);
  g.add(tube([-Math.PI * .02, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, Math.PI * 1.02].map(a => at(cab, -1.85, Math.min(Math.PI, Math.max(0, a)), 1.02)), .05, M.gold));
  const neck = [[0.6, .1, .05, .05, 2, 1.4], [1.3, .5, .66, .05, 2.4, 1.42], [2.4, .46, .5, .05, 2.6, 1.42], [3.6, .22, .18, .05, 2.4, 1.4], [4.1, .05, .05, .05, 2, 1.38]];
  mesh(loft(neck, 8), paint, g);
  smooth(neck, 6).slice(4, -4).forEach(([z, , t, , , y], i) => { if (i % 2) return; const h = .16 + t * .32; const b = mesh(new THREE.BoxGeometry(.05, h, .3), M.gold, g); b.position.set(0, y + t + h * .35, z); b.rotation.x = .5; });
  shoulder(g, keys, .9);
  intake(g, 0, .62, -4.95, .3, 1.5, .7);
  /* his go on the fuselage nose, not the pods: the pod fronts are intakes now and a lamp would sit in one */
  lamps(g, .34, .76, -4.93, .34);
  podMarks(g, KNP, 2.3, -4.7, -1.5); podMarks(g, KTP, 2.4, 1.1, 4.9); vectorMark(g, KTP, 2.4, 3.0);
  lightBar(g, 1.5, 1.05, 5.05); mesh(new THREE.BoxGeometry(5.3, .07, .05), glow(NEON), g).position.set(0, .4, 5.0);
  fins(g, paint, [2.35, .3, -3.9, 1.4, .9, -.85, .7, .6], [2.5, .3, 2.0, 2.3, 1.3, -1.2, 1.1, 1.0]);
  doors(g, paint, keys, cab, [-1.6, 0.6], -.22, 1.05, 4.2); bonnet(g, keys, [-4.2, -2.4], .4); ornament(g, keys, 'knight', -4.52);
  louvres(g, keys, [-4.0, -2.7], 3, .12, .34);
  hullPlate(g, keys, decalMat('INGRAM MANOR'), -0.50, .35, .95, .10);
  belly(g, keys, { z0: -4.4, z1: 4.6, scoop: [-3.8, .55], thrust: [-2.6, 2.4], tx: .7, gear: [-.9, 1.0, .6], vent: [4.0, .5] });
  g.rotation.x = -0.05;
  return g;
}


const BUILD = { king, queen: streamliner, rook: wedge, bishop: bishop, knight: knight };
const build = function (cls, side, hue, lite) {
  NEON = hue; LITE = !!lite; FLAMES = flameSet(hue);
  const paint = side === 'b' ? lacquer(0x22160e, { metalness: 0.55, roughness: 0.3, envMapIntensity: 1.6 }) : lacquer(0xd8d1c0, { roughness: 0.34, clearcoat: 0.7, envMapIntensity: 0.75 });
  paint.userData.hull = true;
  const g = (BUILD[cls] || streamliner)(paint); LITE = false;
  g.userData.racer = { thrusters: [], phase: Math.random() * 7 }; g.userData.L = 12.5; g.userData.HB = 2.4;
  g.userData.flames = FLAMES; FLAMES = null; thrust(g, 0.45);
  return g;
};
build.actuate = actuate; build.sweep = sweepCraft; build.thrust = thrust;
/* k 0 shut, 1 fully up. One rotation per ship: the hinge axis runs across her, so both doors lift together. */
build.doors = (g, v) => { const u = Math.max(0, Math.min(1, v));
  for (const d of (g.userData.doorPivots || [])) d.o.rotation[d.ax] = d.k * u; };
/* v 0 cruise, thrust straight aft ... 1 full tilt at 97.5 degrees, thrust down and a little forward.
   One call turns every nacelle the ship has, together. */
build.tilt = (g, v) => { const u = Math.max(0, Math.min(1, v));
  for (const p of (g.userData.tiltPivots || [])) p.rotation.x = u * TILT_MAX; };
build.TILT_MAX = TILT_MAX;
return build;
})();
const actuateCraft = buildCraft5.actuate, sweepCraft = buildCraft5.sweep;
function stageCraft(p, key, hue, emblem, ownHull) {
  if (!RACER_NEON[key]) RACER_NEON[key] = hue;
  const r = buildCraft5(P2C[p] || 'queen', key === 'b' ? 'b' : 'w', hue);
  /* the moving parts stay their own: every surface is lifted off whatever it hangs from, each wing is merged within itself,
     the rest of the craft in one, and the surfaces hung back where they were */
  const surf = r.userData.surf || [], wings = (r.userData.sweep || []).map(w => w.W);
  const parked = surf.map(f => [f.pivot, f.pivot.parent]).concat(((r.userData.flames || {}).list || []).map(e => [e.fl, e.fl.parent])); parked.forEach(([p, par]) => par.remove(p));
  wings.forEach(W => r.remove(W)); mergeShip(r);
  wings.forEach(W => { mergeShip(W); r.add(W); });
  parked.forEach(([p, par]) => par.add(p));
  r.traverse(o => { if (o.isMesh && o.material.userData.hull) o.name = 'hull'; });
  const g = new THREE.Group(); g.add(r); Object.assign(g.userData, { racer: r.userData.racer, surf, sweep: r.userData.sweep, tips: r.userData.tips, flames: r.userData.flames }); return g;
}
