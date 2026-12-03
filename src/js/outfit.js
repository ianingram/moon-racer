/* ==== THE OUTFIT (3 Dec 2026): what you wear, from the Outfitter on the ring deck (outfitter.html). One copy in each page
   whose rider is seen (drum, grounds, hoopdreams, outfitter): keep the copies the same. Needs the figure (buildFigure).
   OUTFIT.tops / .boots / .eyes   the catalogue: each { id, name, … }; the first of each is what you are issued.
   outfitChosen()                 yours: moonracer.outfit, { top, boots, eyes } by id.
   outfitSave(o)                  keeps it.
   outfitApply(F, o)              dresses a figure: the flight suit's planes repainted (a jacket or hoodie over the trunk
                                  and arms, coveralls head to foot, the boots below the band), and what is worn over it
                                  fixed to the bones (a collar, a hood, drawstrings, the crest, shoulder boards; goggles
                                  or glasses on the face, so they show only with the helmet off).
   outfitPiece(kind, id)          one thing on its own, for the racks, the boot wall and the counter: facing +z.        */
const OUTFIT = {
  tops: [
    { id: 'issue', name: 'THE ISSUE FLIGHT SUIT', kind: 'none', col: 0xd9d3c5 },
    { id: 'flight', name: 'FLIGHT JACKET', line: 'brown leather, sheepskin collar', kind: 'jacket', col: 0x5e3b22, col2: 0x3a2414, collar: 0xe8dcc4, fur: true, zip: 0xc8a060 },
    { id: 'bomber', name: 'BOMBER', line: 'olive, knit collar and cuffs', kind: 'jacket', col: 0x4f5c3a, col2: 0x2a3020, collar: 0x2a2a26, zip: 0xb8b8b0 },
    { id: 'deck', name: 'DECK JACKET', line: 'navy, gold piping, the crest', kind: 'jacket', col: 0x1d2a44, col2: 0x121a2c, collar: 0x1d2a44, zip: 0xd4af50, crest: true },
    { id: 'rain', name: 'RAIN SHELL', line: 'cyan, the hood rolled', kind: 'jacket', col: 0x2aa8c4, col2: 0x17606e, collar: 0x2aa8c4, zip: 0xe8f4f8, rollHood: true },
    { id: 'h_crew', name: 'CREW HOODIE', line: 'grey, the ship’s crest', kind: 'hoodie', col: 0x8a8c92, col2: 0x6a6c72, strings: 0xf2efe6, crest: true, pants: 0x2a2e36 },
    { id: 'h_mid', name: 'MIDNIGHT HOODIE', line: 'navy', kind: 'hoodie', col: 0x1d2733, col2: 0x141a22, strings: 0x7fe6ff, pants: 0x1a1d22 },
    { id: 'h_sun', name: 'SUNBURST HOODIE', line: 'orange', kind: 'hoodie', col: 0xff8a2a, col2: 0xc8641a, strings: 0xf2efe6, pants: 0x2a2e36 },
    { id: 'h_black', name: 'BLACK HOODIE', line: 'gold drawstrings', kind: 'hoodie', col: 0x16181c, col2: 0x0e1012, strings: 0xd4af50, crest: true, pants: 0x16181c },
    { id: 'c_flight', name: 'FLIGHT DECK COVERALLS', line: 'yellow', kind: 'coverall', col: 0xe8c020, col2: 0x5a4a18, crest: true },
    { id: 'c_eng', name: 'ENGINEERING COVERALLS', line: 'orange', kind: 'coverall', col: 0xe8661a, col2: 0x3a2a20, crest: true },
    { id: 'c_studio', name: 'STUDIO COVERALLS', line: 'white', kind: 'coverall', col: 0xf2f0ea, col2: 0x8a8c92, crest: true },
    { id: 'c_galley', name: 'GALLEY WHITES', line: 'double-breasted', kind: 'coverall', col: 0xfafaf6, col2: 0x3a3a40, galley: true },
    { id: 'dress', name: 'OFFICERS’ DRESS JACKET', line: 'navy and gold', kind: 'dress', col: 0x1b2438, col2: 0x10141c, pants: 0x1b2438 } ],
  boots: [
    { id: 'mag', name: 'MAG BOOTS', line: 'the issue, black' }, { id: 'desert', name: 'DESERT BOOTS', line: 'tan suede', col: 0xc49a64, sole: 0x6a4a2a },
    { id: 'high', name: 'HIGH-TOPS', line: 'white', col: 0xf2f2f0, sole: 0xe2e2de }, { id: 'cold', name: 'COLD WEATHER', line: 'grey, a fur cuff', col: 0x6a6a70, sole: 0x2a2a2e, fur: true },
    { id: 'racing', name: 'RACING BOOTS', line: 'black, gold soles', col: 0x16181c, sole: 0xd4af50 } ],
  eyes: [
    { id: 'none', name: 'NOTHING OVER THE EYES' }, { id: 'g_aviator', name: 'AVIATOR GOGGLES', line: 'brass and leather', kind: 'goggles' }, { id: 'g_racing', name: 'RACING GOGGLES', line: 'mirrored', kind: 'goggles' },
    { id: 'g_dust', name: 'DUST GOGGLES', line: 'for a khamsin', kind: 'goggles' }, { id: 's_aviator', name: 'AVIATORS', line: 'gold', kind: 'glasses' }, { id: 's_round', name: 'ROUND', line: 'tortoiseshell', kind: 'glasses' },
    { id: 's_wrap', name: 'WRAPAROUND SHADES', line: 'black', kind: 'glasses' }, { id: 's_clear', name: 'CLEAR GLASSES', line: 'silver frames', kind: 'glasses' } ] };
function outfitChosen() { try { const o = JSON.parse(localStorage.getItem('moonracer.outfit') || '{}'); return { top: o.top || 'issue', boots: o.boots || 'mag', eyes: o.eyes || 'none' }; } catch (e) { return { top: 'issue', boots: 'mag', eyes: 'none' }; } }
function outfitSave(o) { try { localStorage.setItem('moonracer.outfit', JSON.stringify(o)); } catch (e) {} }
const OUTFIT_PACK = new THREE.Color(0x34383e);
const outfitFind = (list, id) => list.find(x => x.id === id) || list[0];
const OUTFIT_M = (c, r = .7, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, flatShading: true, ...extra });
/* the crest: the ship's gold A between wings, on a patch */
let OUTFIT_CREST = null;
function outfitCrest() { if (OUTFIT_CREST) return OUTFIT_CREST; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#10151b'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.strokeStyle = '#d4af50'; x.lineWidth = 6; x.stroke();
  x.fillStyle = '#ffd070'; x.font = 'bold 64px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 64, 70); x.lineWidth = 3; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(64 + s * 22, 52 + i * 8); x.lineTo(64 + s * (46 - i * 5), 44 + i * 9); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; OUTFIT_CREST = t; return t; }
/* the eyewear, built facing +z about the eyes (face coordinates: the eyes at ±0.035, −0.015, 0.0735) */
function outfitEyes(id) { const g = new THREE.Group(), E = outfitFind(OUTFIT.eyes, id); if (!E.kind) return g; const y = -.015;
  const brass = OUTFIT_M(0xc89a4a, .3, .8), gold = OUTFIT_M(0xd4af50, .25, .9), silver = OUTFIT_M(0xd8dce2, .2, .9), tort = OUTFIT_M(0x5a3218, .35, .1), black = OUTFIT_M(0x121416, .4, .2), leather = OUTFIT_M(0x4a2c18, .7, 0);
  const lens = (c, o, mirror) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .05, metalness: mirror ? .9 : .2, side: THREE.DoubleSide });
  const strap = (col, w = .012) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, w, 24, 1, true, 1.15, Math.PI * 2 - 2.3), OUTFIT_M(col, .8, 0, { side: THREE.DoubleSide })); s.scale.set(.8, 1, 1.06); s.position.set(0, y + .006, -.008); g.add(s); };
  if (E.id === 'g_aviator' || E.id === 'g_dust') { for (const s of [1, -1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.021, .024, .02, 14, 1, true), E.id === 'g_aviator' ? brass : black); cup.rotation.x = Math.PI / 2; cup.position.set(s * .036, y, .088); g.add(cup);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.021, .0035, 6, 16), E.id === 'g_aviator' ? brass : black); rim.position.set(s * .036, y, .098); g.add(rim);
      const l = new THREE.Mesh(new THREE.CircleGeometry(.02, 16), lens(E.id === 'g_aviator' ? 0x9ac8a8 : 0x3a5a2a, .55)); l.position.set(s * .036, y, .0975); g.add(l); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(.016, .006, .006), E.id === 'g_aviator' ? brass : black); br.position.set(0, y, .099); g.add(br); strap(E.id === 'g_aviator' ? 0x4a2c18 : 0x3a3a34); }
  else if (E.id === 'g_racing') { const v = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .036, 24, 1, true, -.78, 1.56), lens(0xc8d8e8, .92, true)); v.position.set(0, y + .002, -.004); g.add(v);
    for (const dy of [.02, -.016]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(.1, .003, 4, 24, 1.56), black); rim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - .78); rim.position.set(0, y + dy, -.004); g.add(rim); } strap(0x16181c, .016); }
  else if (E.id === 's_wrap') { const v = new THREE.Mesh(new THREE.CylinderGeometry(.092, .092, .024, 24, 1, true, -.82, 1.64), lens(0x181a1e, .9, true)); v.position.set(0, y, -.005); g.add(v);
    for (const s of [1, -1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(.004, .006, .09), black); arm.position.set(s * .075, y + .004, .0); g.add(arm); } }
  else { const r = E.id === 's_round' ? .016 : .018, fm = E.id === 's_aviator' ? gold : E.id === 's_round' ? tort : silver, tube = E.id === 's_round' ? .0028 : .0016, ln = E.id === 's_aviator' ? lens(0x3a4a3a, .78) : E.id === 's_round' ? lens(0x8a6a3a, .35) : lens(0xe8f4ff, .2);
    for (const s of [1, -1]) { const ring = new THREE.Mesh(E.id === 's_clear' ? new THREE.TorusGeometry(r, tube, 4, 4) : new THREE.TorusGeometry(r, tube, 6, 20), fm); ring.position.set(s * .035, y, .088); if (E.id === 's_aviator') ring.scale.set(1.05, .9, 1); if (E.id === 's_clear') { ring.rotation.z = Math.PI / 4; ring.scale.set(1.15, .85, 1); } g.add(ring);
      const l = new THREE.Mesh(new THREE.CircleGeometry(r * .98, E.id === 's_clear' ? 4 : 20), ln); l.position.copy(ring.position); l.scale.copy(ring.scale); l.rotation.z = ring.rotation.z; g.add(l);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.0025, .003, .085), fm); arm.position.set(s * .073, y + .004, .045); arm.rotation.y = s * .12; g.add(arm); }
    for (const dy of E.id === 's_aviator' ? [.006, .016] : [.004]) { const br = new THREE.Mesh(new THREE.BoxGeometry(.02, .0025, .003), fm); br.position.set(0, y + dy, .09); g.add(br); } }
  return g; }
/* what goes over the suit, by bone; parts[] are kept so the next dressing takes them off */
function outfitApply(F, o = outfitChosen()) {
  const T = outfitFind(OUTFIT.tops, o.top), Bt = outfitFind(OUTFIT.boots, o.boots), geo = F.body.geometry, colA = geo.attributes.color, posA = geo.attributes.position, skA = geo.attributes.skinIndex;
  if (!F.outfitC0) F.outfitC0 = Float32Array.from(colA.array); const c0 = F.outfitC0;
  for (const p of F.outfitParts || []) p.parent && p.parent.remove(p); F.outfitParts = [];
  const cS = new THREE.Color(F.C.suit), cT = cS.clone().multiplyScalar(.82), cP = cS.clone().multiplyScalar(.8), cU = new THREE.Color(F.C.under), cSole = new THREE.Color(0x14181d), near = (c, r, g, b) => Math.abs(c.r - r) + Math.abs(c.g - g) + Math.abs(c.b - b) < .01;
  const BI = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, arms: [5, 6, 8, 9], hands: [7, 10], thighs: [11, 14], shins: [12, 15], feet: [13, 16] };
  const col = new THREE.Color(T.col ?? F.C.suit), col2 = new THREE.Color(T.col2 ?? F.C.under), pants = T.pants != null ? new THREE.Color(T.pants) : null, bc = Bt.col != null ? new THREE.Color(Bt.col) : null, bs = Bt.sole != null ? new THREE.Color(Bt.sole) : null;
  const shade = (c, k) => c.clone().multiplyScalar(k);
  /* triangle by triangle (each is one colour), judged at its centre in the bind pose */
  for (let t = 0; t < posA.count; t += 3) { const r = c0[t * 3], g = c0[t * 3 + 1], b = c0[t * 3 + 2], bone = skA.getX(t); let out = null;
    const y = (posA.getY(t) + posA.getY(t + 1) + posA.getY(t + 2)) / 3, z = (posA.getZ(t) + posA.getZ(t + 1) + posA.getZ(t + 2)) / 3;
    const isS = near(cS, r, g, b), isT = near(cT, r, g, b), isP = near(cP, r, g, b), isU = near(cU, r, g, b), isSole = near(cSole, r, g, b);
    const foot = BI.feet.includes(bone) || (BI.shins.includes(bone) && y < .245), leg = !foot && (BI.thighs.includes(bone) || BI.shins.includes(bone) || (bone === BI.hips && y < .955)), arm = BI.arms.includes(bone), trunk = !leg && !foot && bone <= BI.neck && (bone !== BI.chest || z > -.132);
    if (foot) { if (bc && isU) out = bc; else if (bs && isSole) out = bs; }
    else if (T.kind === 'coverall' && (trunk || arm || leg)) { if (isS) out = col; else if (isT || isP) out = shade(col, .84); else if (isU) out = T.galley ? shade(col, .86) : col2; }
    else if (T.kind !== 'none' && (trunk || arm)) { if (isS) out = col; else if (isT || isP) out = shade(col, .84); else if (isU) out = T.kind === 'hoodie' ? shade(col, .88) : shade(col, .66);
      if (T.kind === 'hoodie' && out && trunk && z > .09 && y > .98 && y < 1.12) out = shade(col, .78); }
    else if (T.kind !== 'none' && bone === BI.chest && z <= -.132 && (isS || isT || isP)) out = T.kind === 'coverall' ? shade(col, isS ? .8 : .7) : isS ? OUTFIT_PACK : shade(OUTFIT_PACK, .8);   /* the pack on the back, over the clothes */
    else if (pants && leg) { if (isS) out = pants; else if (isT || isP) out = shade(pants, .86); }
    for (let q = 0; q < 3; q++) { const k = (t + q) * 3; colA.array[k] = out ? out.r : c0[k]; colA.array[k + 1] = out ? out.g : c0[k + 1]; colA.array[k + 2] = out ? out.b : c0[k + 2]; } }
  colA.needsUpdate = true;
  /* the suit's gold and its glowing strips: under a jacket, a hoodie or the dress jacket, the pieces on the trunk and
     arms are folded away (their triangles collapsed); with other boots than the issue, the boot cuffs and bands */
  const covered = T.kind === 'jacket' || T.kind === 'hoodie' || T.kind === 'dress';
  for (const m of F.g.children) { if (!m.isSkinnedMesh || m === F.body) continue; const pa = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex;
    if (!m.userData.p0) m.userData.p0 = Float32Array.from(pa.array); const p0 = m.userData.p0, lit = !!m.material.isMeshBasicMaterial;
    for (let t = 0; t < pa.count; t += 3) { const bone = si.getX(t), y = p0[t * 3 + 1], arm = BI.arms.includes(bone) || BI.hands.includes(bone), trunk = bone <= BI.neck && !(bone === BI.hips && y < .87);
      const hide = (lit && (covered || T.galley)) || (covered && (arm || trunk)) || (Bt.id !== 'mag' && (BI.feet.includes(bone) || BI.shins.includes(bone)));
      for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) pa.array[(t + q) * 3 + k] = hide ? p0[t * 3 + k] : p0[(t + q) * 3 + k]; }
    pa.needsUpdate = true; }
  const add = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); F.outfitParts.push(m); return m; }, sh = FIG.shY;
  if (T.kind === 'jacket' || T.kind === 'dress') { const cm = OUTFIT_M(T.collar ?? T.col, T.fur ? 1 : .6); const c = add(F.chest, new THREE.Mesh(new THREE.TorusGeometry(.082, T.fur ? .026 : T.rollHood ? .03 : .014, 6, 12), cm), 0, .405, -.004); c.rotation.x = Math.PI / 2 - .25; c.scale.set(1, 1.18, 1);
    const zp = add(F.chest, new THREE.Mesh(new THREE.BoxGeometry(.008, .36, .004), OUTFIT_M(T.zip ?? 0xd4af50, .3, .8)), 0, .19, .14); zp.rotation.x = -.06; }
  if (T.kind === 'hoodie') { const hood = add(F.chest, new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), OUTFIT_M(T.col, .85, 0, { side: THREE.DoubleSide })), 0, .37, -.085); hood.rotation.x = -2.1; hood.scale.set(1, .75, .55);
    const rib = add(F.chest, new THREE.Mesh(new THREE.TorusGeometry(.078, .016, 6, 12), OUTFIT_M(T.col2, .85)), 0, .405, .0); rib.rotation.x = Math.PI / 2 - .3; rib.scale.set(1, 1.15, 1);
    for (const s of [1, -1]) { const st = add(F.chest, new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .13, 5), OUTFIT_M(T.strings, .5, T.strings === 0xd4af50 ? .8 : 0)), s * .028, .31, .138); st.rotation.x = -.08; const ag = add(F.chest, new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .016, 6), OUTFIT_M(0xd4af50, .3, .9)), s * .028, .24, .143); } }
  if (T.crest) { const p = add(F.chest, new THREE.Mesh(new THREE.CircleGeometry(.032, 16), new THREE.MeshStandardMaterial({ map: outfitCrest(), roughness: .6 })), .075, .26, .136); p.rotation.y = .18; }
  if (T.kind === 'dress') { const gm = OUTFIT_M(0xd4af50, .28, .9); for (const s of [1, -1]) { const sb = add(F.chest, new THREE.Mesh(new THREE.BoxGeometry(.11, .012, .06), gm), s * F.D.shX * .78, sh + .02, 0); }
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) add(F.chest, new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 4), gm), s * .045, .3 - i * .085, .132 - i * .004); }
  if (T.galley) { const wm = OUTFIT_M(0xe8e4dc, .4, 0); for (let i = 0; i < 3; i++) for (const s of [1, -1]) add(F.chest, new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 4), wm), s * .05, .3 - i * .08, .136); }
  if (Bt.fur) for (const L of F.leg) { const f = add(L.knee, new THREE.Mesh(new THREE.TorusGeometry(.072, .024, 6, 12), OUTFIT_M(0xdcd4c4, 1)), 0, -.262, -.002); f.rotation.x = Math.PI / 2; }
  if (F.face) { const e = outfitEyes(o.eyes); if (e.children.length) { F.face.add(e); F.outfitParts.push(e); } }
  F.outfit = { ...o }; return F; }
/* one thing on its own: a top on a hanger, a pair of boots, a pair of goggles or glasses; facing +z */
function outfitPiece(kind, id) { const g = new THREE.Group();
  if (kind === 'eyes') { const e = outfitEyes(id); e.scale.setScalar(2.2); e.position.set(0, .04, -.2); g.add(e); return g; }
  if (kind === 'boots') { const B = outfitFind(OUTFIT.boots, id), c = B.col ?? 0x27313d, s = B.sole ?? 0x14181d;
    for (const sx of [-.07, .07]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.052, .056, .22, 8), OUTFIT_M(c)); sh.position.set(sx, .15, -.02); g.add(sh);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(.1, .07, .22), OUTFIT_M(c)); ft.position.set(sx, .05, .04); g.add(ft); const so = new THREE.Mesh(new THREE.BoxGeometry(.105, .022, .232), OUTFIT_M(s)); so.position.set(sx, .011, .04); g.add(so);
      if (B.fur) { const f = new THREE.Mesh(new THREE.TorusGeometry(.056, .02, 6, 12), OUTFIT_M(0xdcd4c4, 1)); f.rotation.x = Math.PI / 2; f.position.set(sx, .26, -.02); g.add(f); } }
    return g; }
  const T = outfitFind(OUTFIT.tops, id), m = OUTFIT_M(T.col, T.kind === 'jacket' && T.id === 'flight' ? .55 : .8), s = new THREE.Shape();
  s.moveTo(-.2, -.36); s.lineTo(.2, -.36); s.lineTo(.21, .1); s.lineTo(.36, -.3); s.lineTo(.44, -.26); s.lineTo(.26, .24); s.lineTo(.12, .3); s.lineTo(-.12, .3); s.lineTo(-.26, .24); s.lineTo(-.44, -.26); s.lineTo(-.36, -.3); s.lineTo(-.21, .1); s.lineTo(-.2, -.36);
  if (T.kind === 'coverall') { s.curves = []; const c = new THREE.Shape(); c.moveTo(-.2, -1.1); c.lineTo(-.04, -1.1); c.lineTo(0, -.45); c.lineTo(.04, -1.1); c.lineTo(.2, -1.1); c.lineTo(.21, .1); c.lineTo(.36, -.3); c.lineTo(.44, -.26); c.lineTo(.26, .24); c.lineTo(.12, .3); c.lineTo(-.12, .3); c.lineTo(-.26, .24); c.lineTo(-.44, -.26); c.lineTo(-.36, -.3); c.lineTo(-.21, .1); c.lineTo(-.2, -1.1);
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(c, { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), m); b.position.z = -.03; g.add(b); }
  else { const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }), m); b.position.z = -.035; g.add(b);
    const cl = new THREE.Mesh(new THREE.TorusGeometry(.1, T.fur ? .035 : .02, 6, 12, Math.PI), OUTFIT_M(T.kind === 'hoodie' ? T.col : (T.collar ?? T.col), T.fur ? 1 : .7)); cl.position.set(0, .29, .02); cl.rotation.z = Math.PI; g.add(cl);
    if (T.kind === 'hoodie') { const h = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), OUTFIT_M(T.col, .85, 0, { side: THREE.DoubleSide })); h.position.set(0, .3, -.03); h.scale.set(1, .6, .5); g.add(h);
      for (const sx of [-.03, .03]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .16, 5), OUTFIT_M(T.strings)); st.position.set(sx, .2, .07); g.add(st); } }
    else { const z = new THREE.Mesh(new THREE.BoxGeometry(.012, .62, .01), OUTFIT_M(T.zip ?? T.col2 ?? 0xd4af50, .3, .8)); z.position.set(0, -.04, .065); g.add(z); } }
  if (T.crest) { const p = new THREE.Mesh(new THREE.CircleGeometry(.05, 16), new THREE.MeshStandardMaterial({ map: outfitCrest() })); p.position.set(.11, .12, .072); g.add(p); }
  if (T.kind === 'dress') for (const sx of [-.3, .3]) { const sb = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, .05), OUTFIT_M(0xd4af50, .3, .9)); sb.position.set(sx * .75, .25, .05); g.add(sb); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.04, .006, 5, 12, Math.PI * 1.3), OUTFIT_M(0xd4af50, .3, .9)); hook.position.set(0, .4, 0); g.add(hook);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .7, 5), OUTFIT_M(0xd4af50, .3, .9)); bar.rotation.z = Math.PI / 2; bar.position.set(0, .3, 0); g.add(bar); return g; }
