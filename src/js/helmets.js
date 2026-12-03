/* ==== THE HELMETS (2 Dec 2026): the helmet wall in the drop board studio, and the one you wear. One copy in each page
   whose rider wears it (drum, grounds): keep the copies the same. Needs the figure (buildFigure).
   HELMETS[i]            { name, shell, stripe, visor }: eighteen on the wall; 0 is the one you are issued.
   helmetChosen()        yours: moonracer.helmet, kept like the board you pick.
   helmetStyle(F, i)     paints a figure's helmet: the shell, the stripe over the crown and down the sides, the visor
                         (gold, mirror, smoke or clear).
   helmetModel(i)        a helmet on its own, for the wall: facing +z, its centre at the origin.                       */
const HELMETS = [
  { name: 'THE ISSUE', shell: 0xd9d3c5, stripe: 0x27313d, visor: 'gold' }, { name: 'MIDNIGHT', shell: 0x1d2733, stripe: 0xd4af50, visor: 'gold' },
  { name: 'MIDNIGHT MIRROR', shell: 0x1d2733, stripe: 0x7fe6ff, visor: 'mirror' }, { name: 'RACING RED', shell: 0x9e1f24, stripe: 0xf2efe6, visor: 'smoke' },
  { name: 'CAPE CYAN', shell: 0x2aa8c4, stripe: 0x0e2a33, visor: 'mirror' }, { name: 'SUNBURST', shell: 0xff8a2a, stripe: 0x2a1a0e, visor: 'smoke' },
  { name: 'OLIVE', shell: 0x5a6e50, stripe: 0xd9d3c5, visor: 'gold' }, { name: 'SILVER', shell: 0xc8c8d2, stripe: 0x9e1f24, visor: 'mirror' },
  { name: 'GRAPHITE', shell: 0x3c3c46, stripe: 0xff8a2a, visor: 'clear' }, { name: 'GILT', shell: 0xd4af50, stripe: 0x1d2733, visor: 'smoke' },
  { name: 'ARCTIC', shell: 0xf2f2f0, stripe: 0xc8202a, visor: 'clear' }, { name: 'ROYAL', shell: 0x2b3f6b, stripe: 0xd4af50, visor: 'gold' },
  { name: 'NIGHT', shell: 0x16181c, stripe: 0x3c3c46, visor: 'mirror' }, { name: 'AMETHYST', shell: 0x4a1a5c, stripe: 0xd4af50, visor: 'gold' },
  { name: 'LIME', shell: 0x9ad04a, stripe: 0x16181c, visor: 'smoke' }, { name: 'ROSE', shell: 0xc87890, stripe: 0xf2efe6, visor: 'clear' },
  { name: 'SAND', shell: 0xc9b08a, stripe: 0x6b3b2a, visor: 'gold' }, { name: 'TEAL', shell: 0x1f4a44, stripe: 0xd9d3c5, visor: 'mirror' }];
const VISORS = {
  gold: () => new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: .8, roughness: .46, emissive: 0x2c1d06, side: THREE.DoubleSide, flatShading: true }),
  mirror: () => new THREE.MeshStandardMaterial({ color: 0xc9d6e2, metalness: 1, roughness: .07, side: THREE.DoubleSide, flatShading: true }),
  smoke: () => new THREE.MeshStandardMaterial({ color: 0x23272d, metalness: .4, roughness: .12, transparent: true, opacity: .88, side: THREE.DoubleSide, flatShading: true }),
  clear: () => new THREE.MeshStandardMaterial({ color: 0x9fc8d8, metalness: .1, roughness: .05, transparent: true, opacity: .34, side: THREE.DoubleSide, flatShading: true }) };
function helmetChosen() { try { const i = parseInt(localStorage.getItem('moonracer.helmet'), 10); return HELMETS[i] ? i : 0; } catch (e) { return 0; } }
function helmetStyle(F, i) { const H = HELMETS[i] || HELMETS[0], cS = new THREE.Color(F.C.suit), cU = new THREE.Color(F.C.under), nS = new THREE.Color(H.shell), nU = new THREE.Color(H.stripe), near = (a, r, g, b) => Math.abs(a.r - r) + Math.abs(a.g - g) + Math.abs(a.b - b) < .004;
  F.helm.traverse(m => { if (!m.isMesh) return; const mt = m.material;
    if (m.userData.visor || (!mt.vertexColors && mt.color && mt.color.getHex() === 0xd9a441 && mt.side === THREE.DoubleSide)) { m.userData.visor = true; m.material = VISORS[H.visor](); return; }
    if (mt.vertexColors && m.geometry.attributes.color) { const ca = m.geometry.attributes.color; if (!m.userData.c0) m.userData.c0 = Array.from(ca.array); const c0 = m.userData.c0;
      for (let k = 0; k < c0.length; k += 3) { const r = c0[k], g = c0[k + 1], b = c0[k + 2], c = near(cS, r, g, b) ? nS : near(cU, r, g, b) ? nU : null; ca.array[k] = c ? c.r : r; ca.array[k + 1] = c ? c.g : g; ca.array[k + 2] = c ? c.b : b; }
      ca.needsUpdate = true; } }); F.helmetIx = i; }
let HELMET_BASE = null;
function helmetModel(i) { if (!HELMET_BASE) HELMET_BASE = buildFigure({}); const h = new THREE.Group();
  for (const m of HELMET_BASE.helm.children) { if (!m.isMesh) continue; const c = new THREE.Mesh(m.geometry.clone(), m.material.clone()); c.position.copy(m.position); c.rotation.copy(m.rotation); h.add(c); }
  helmetStyle({ helm: h, C: HELMET_BASE.C }, i); return h; }
