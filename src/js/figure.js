/* ==== THE MOON RACER FIGURE (1 Dec 2026) — our own rider, built here, owed to no one. Pasted between banners into
   the pages that use it (figure-lab.html first): keep the copies the same.
   A flight suit, a harness and pack, rider's boots, a full-face helmet with a gold visor that comes off; under it a
   head built on Loomis's construction. Cut in planes from head to foot. A man or a woman (o.sex 'f'). Eight heads tall.
   Skinned to its bones: hips, spine, chest, neck, head; shoulder, elbow, wrist; hip, knee, ankle. The poses are given
   as where things go — the hips, each foot, each hand, where the knees and elbows point, how the body bends and turns —
   and the joints are solved to suit, so any pose can be written in a few lines. Four or five things to draw.
   She faces +z; her left is +x. Needs: THREE, glowMat(hex, k), clamp, lerp.

   const F = buildFigure({ sex, suit, under, trim, light, skin, hair })   all optional; F.g is the root (feet at y 0)
   figureHelmet(F, 'on' | 'carry' | 'off' | [x, y, z, turn])
   figurePose(F, P)                                         P as the POSE functions below return it
   FIGURE_POSE.stand(t, carry) · .walk(phase, amount, turn, carry) · .board(crouch, lean, t) · .work(t, ph) · .sit(t)                              */
const FIG = { hip: .98, hipX: .1, thigh: .46, shin: .43, ankle: .09, spine: .12, chest: .14, shY: .36, shX: .215, upper: .3, fore: .27, neck: .44, plate: .29 };
function buildFigure(o = {}) {
  /* (third version, 1 Dec: cut in planes, head to foot. A body under a flight suit, skinned to its bones so the knees,
     elbows, hips and shoulders bend; every surface a flat plane meeting the next at an edge. The head is Loomis's
     construction; the helmet comes off. o.sex 'f' builds a woman: the same bones, narrower shoulders, a higher and
     smaller waist, lighter limbs, a finer face, her hair tied back; she stands 0.94 of his height.
     o: sex · suit · under · trim · light · skin · hair) */
  const C = { suit: o.suit ?? 0xd9d3c5, under: o.under ?? 0x27313d, trim: o.trim ?? 0xd4af50, light: o.light ?? 0x7fe6ff, skin: o.skin ?? 0x9c6b4c, hair: o.hair ?? 0x17110d };
  const cloth = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: .86 }), shell = new THREE.MeshStandardMaterial({ color: C.suit, metalness: .1, roughness: .5 }), soft = new THREE.MeshStandardMaterial({ color: C.under, metalness: .05, roughness: .8 }),
    gold = new THREE.MeshStandardMaterial({ color: C.trim, metalness: .9, roughness: .28 }), sole = new THREE.MeshStandardMaterial({ color: 0x14181d, metalness: .2, roughness: .7 }),
    visor = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .07 }), lit = glowMat(C.light, 1.5), pad = new THREE.MeshStandardMaterial({ color: new THREE.Color(C.suit).multiplyScalar(.8), metalness: 0, roughness: .7 });
  const W = o.sex === 'f', D = { ...FIG, shX: W ? .19 : FIG.shX };                                                          /* a woman: narrower shoulders, a higher, smaller waist, lighter limbs */
  for (const m of [shell, soft, gold, sole, pad]) m.flatShading = true;                                                      /* everything in planes */
  const lathe = (pts, mat, sx = 1, sz = 1, seg = 8) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateY(Math.PI / seg); const m = new THREE.Mesh(g, mat); m.scale.set(sx, 1, sz); return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; }, bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (parent) parent.add(b); BONES.push(b); return b; };
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), plate = (r, t, mat, n = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .82, r, t, n), mat); m.rotation.x = Math.PI / 2; return m; };
  const F = { g: new THREE.Group(), arm: [], leg: [], C, D, woman: W, size: W ? .94 : 1 }, BONES = [];
  /* the bones, standing: hips, spine, chest, neck, head; each arm; each leg */
  F.hips = bone(null, 0, FIG.hip, 0); F.spine = bone(F.hips, 0, FIG.spine, 0); F.chest = bone(F.spine, 0, FIG.chest, 0); F.neck = bone(F.chest, 0, FIG.neck, 0); F.head = bone(F.neck, 0, .135, 0);
  for (const s of [1, -1]) { const A = {}; A.sh = bone(F.chest, s * D.shX, FIG.shY, 0); A.el = bone(A.sh, 0, -FIG.upper, 0); A.hand = bone(A.el, 0, -FIG.fore, 0); F.arm.push(A); }
  for (const s of [1, -1]) { const L = {}; L.hip = bone(F.hips, s * FIG.hipX, -.02, 0); L.knee = bone(L.hip, 0, -FIG.thigh, 0); L.foot = bone(L.knee, 0, -FIG.shin, 0); F.leg.push(L); }
  const ix = b => BONES.indexOf(b);
  const loft = (loops, paint, topY, botY, topZ = 0, botZ = 0) => { const P = [], Cc = [], n = loops[0][1].length, M = 2 * n - 2;
    const ring = L => { const r = L[1].map(q => new THREE.Vector3(q[0], L[0], q[1])); for (let a = n - 2; a >= 1; a--) r.push(new THREE.Vector3(-L[1][a][0], L[0], L[1][a][1])); return r; }, R = loops.map(ring), colOf = a => a < n - 1 ? a : M - 1 - a;
    const tri = (a, b, c, col) => { P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let q = 0; q < 3; q++) Cc.push(col.r, col.g, col.b); };
    for (let k = 0; k < R.length - 1; k++) for (let a = 0; a < M; a++) { const A = R[k][a], Bq = R[k][(a + 1) % M], Cq = R[k + 1][a], D = R[k + 1][(a + 1) % M], col = paint(k, colOf(a)); tri(A, Cq, Bq, col); tri(Bq, Cq, D, col); }
    const tc = new THREE.Vector3(0, topY, topZ), bc = new THREE.Vector3(0, botY, botZ), last = R.length - 1;
    for (let a = 0; a < M; a++) { tri(tc, R[0][a], R[0][(a + 1) % M], paint(-1, colOf(a))); tri(bc, R[last][(a + 1) % M], R[last][a], paint(R.length - 1, colOf(a))); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); return g; };
  const flat = (pts, mat) => { const P = []; for (let a = 1; a < pts.length - 1; a++) for (const q of [pts[0], pts[a], pts[a + 1]]) P.push(q[0], q[1], q[2]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  /* the body, cut in planes: each limb and the trunk is a stack of eight-sided rings — a front, a back, two sides and
     four corners — and every face between two rings is one flat plane with its own colour. `sq` squares the ring: 1 is
     a plain octagon, less pushes the corners out toward a box (the chest is boxier than an arm).
     A ring: [y, x, z, rx, rz, boneA, boneB, weightB, back] */
  const N = 8, pos = [], col = [], si = [], sw = [], cSuit = new THREE.Color(C.suit), cDark = new THREE.Color(C.under), cTrim = new THREE.Color(C.suit).multiplyScalar(.82), cSkin = new THREE.Color(C.skin);
  const ringPts = (r, sq) => { const [y, x, z, rx, rz, a, b, wb = 0, back = 1] = r, out = []; for (let i = 0; i < N; i++) { const th = (i + .5) / N * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), cx = Math.sign(c) * Math.abs(c) ** sq, sz = Math.sign(sn) * Math.abs(sn) ** sq;
      out.push({ p: new THREE.Vector3(x + cx * rx, y, z + sz * rz * (sz < 0 ? back : 1)), i: [ix(a), ix(b ?? a)], w: [1 - wb, wb] }); } return out; };
  const _n = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
  const face = (a, b, c, out, colr) => { _n.crossVectors(_e1.subVectors(b.p, a.p), _e2.subVectors(c.p, a.p)); const vs = _n.dot(out) < 0 ? [a, c, b] : [a, b, c]; for (const v of vs) { pos.push(v.p.x, v.p.y, v.p.z); col.push(colr.r, colr.g, colr.b); si.push(v.i[0], v.i[1], 0, 0); sw.push(v.w[0], v.w[1], 0, 0); } };
  const tube = (rings, paint, capTop, capBot, sq = .8) => { const R = rings.map(r => ringPts(r, sq)), n = rings.length, out = new THREE.Vector3();
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < N; i++) { const th = (i + 1) / N * Math.PI * 2, c = paint(th, (k + .5) / (n - 1), Math.cos(th), Math.sin(th), k), a = R[k][i], b = R[k][(i + 1) % N], cc = R[k + 1][i], d = R[k + 1][(i + 1) % N]; out.set(Math.cos(th), 0, Math.sin(th)); face(a, b, cc, out, c); face(b, d, cc, out, c); }
    for (const [on, k, k2] of [[capTop, 0, 1], [capBot, n - 1, n - 2]]) if (on) { const r = rings[k], ctr = { p: new THREE.Vector3(r[1], r[0], r[2]), i: [ix(r[5]), ix(r[6] ?? r[5])], w: [1 - (r[7] || 0), r[7] || 0] }, c = paint(0, k ? 1 : 0, 0, 0, k ? n - 2 : 0); out.set(0, Math.sign(r[0] - rings[k2][0]) || 1, 0); for (let i = 0; i < N; i++) face(ctr, R[k][i], R[k][(i + 1) % N], out, c); } };
  /* a rigid band in the same eight-sided shape, to sit round a limb or the waist */
  const hoop = (rx, rz, h, mat, sq = .8, back = 1, flare = 0) => { const P = [], pt = (i, top) => { const th = (i + .5) / N * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), k = top ? 1 + flare : 1, sz = Math.sign(sn) * Math.abs(sn) ** sq; return [Math.sign(c) * Math.abs(c) ** sq * rx * k, top ? h / 2 : -h / 2, sz * rz * k * (sz < 0 ? back : 1)]; };
    for (let i = 0; i < N; i++) { const a = pt(i, 0), b = pt(i + 1, 0), c = pt(i, 1), d = pt(i + 1, 1); P.push(...a, ...c, ...b, ...b, ...c, ...d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  const Y0 = FIG.hip, ySp = Y0 + FIG.spine, yCh = ySp + FIG.chest, ySh = yCh + FIG.shY, yNk = yCh + FIG.neck;
  /* the trunk: seat, hips, waist, ribs, chest, shoulders, neck — dark panels down the sides */
  /* (4 Dec) the shoulders and the hips reshaped. They were the two places the body read wrong: the shoulder went from
     .17 to .262 across in 55 mm, a vertical wall that cut a hard square shelf, and it was flat front to back (rz .104)
     so there was no deltoid on it; the hip reached .2, almost the width of the chest, with the seat flared 1.2 and the
     crotch .06 right under it, which made the pelvis read as a slab. Now the trapezius slopes out over four rings from
     the ribs to the shoulder point and keeps its depth, so the deltoid is round; the hip peaks at .176 with the seat
     flared 1.16, and a ring at Y0-.112 carries the groin up into it instead of jumping. */
  { let T = [[Y0 - .135, 0, 0, .072, .076, F.hips], [Y0 - .112, 0, -.002, .126, .1, F.hips, null, 0, 1.06], [Y0 - .075, 0, -.005, .162, .118, F.hips, null, 0, 1.14], [Y0 - .025, 0, -.006, .176, .124, F.hips, null, 0, 1.16], [Y0 + .035, 0, -.004, .17, .119, F.hips, null, 0, 1.1], [Y0 + .1, 0, 0, .152, .109, F.hips, F.spine, .3], [Y0 + .16, 0, .002, .134, .098, F.hips, F.spine, .7],
        [ySp + .1, 0, .004, .133, .098, F.spine, F.chest, .4], [yCh + .06, 0, .008, .146, .108, F.spine, F.chest, .85], [yCh + .17, 0, .014, .158, .122, F.chest], [yCh + .255, 0, .012, .172, .126, F.chest], [yCh + .3, 0, .01, .196, .124, F.chest], [yCh + .335, 0, .007, .228, .12, F.chest], [yCh + .368, 0, .004, .248, .113, F.chest], [yCh + .395, 0, .001, .234, .101, F.chest],
        [yCh + .416, 0, 0, .176, .088, F.chest], [yCh + .432, 0, 0, .098, .074, F.chest], [yNk - .02, 0, -.004, .062, .064, F.chest, F.neck, .5], [yNk + .04, 0, -.012, .056, .06, F.neck], [yNk + .1, 0, -.02, .054, .058, F.neck, F.head, .5]];
    if (W) T = T.map((r, k) => { const q = r.slice(), f = (a, b2) => { q[3] *= a; q[4] *= b2 ?? a; }; if (k >= 1 && k <= 4) f(1.0, 1.02); else if (k === 5) f(.9, .95); else if (k === 6 || k === 7) f(.84, .9); else if (k === 8) f(.86, .94); else if (k === 9 || k === 10) { f(.87, 1.04); q[2] += .016; } else if (k >= 11 && k <= 15) f(.865, .95); else if (k >= 16) f(.86); return q; });
    tube(T, (th, v, cx, sz, k) => k >= 16 ? cSkin : Math.abs(cx) > .86 && v > .12 && v < .72 ? cDark : cSuit, false, false, .66); }
  /* the legs: the seat behind the hip, the thigh full in front and drawn in to the knee, the kneecap, the calf behind the
     shin; the trouser bloused over a rider's boot that comes up the shin (band 14 on is the boot) */
  const kitV = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: .05, roughness: .8 });
  for (const L of F.leg) { const s = L === F.leg[0] ? 1 : -1, x = s * FIG.hipX, yH = Y0 - .02, yK = yH - FIG.thigh, yA = yK - FIG.shin;
    let R = [[yH + .1, x * .85, -.004, .078, .095, F.hips], [yH + .04, x, -.006, .092, .112, F.hips, L.hip, .5, 1.3], [yH - .04, x * 1.03, -.004, .097, .114, L.hip, null, 0, 1.32], [yH - .12, x * 1.03, 0, .094, .108, L.hip, null, 0, 1.1], [yH - .2, x * 1.02, .005, .087, .1, L.hip], [yH - .3, x * 1.01, .005, .076, .089, L.hip], [yH - .39, x, .003, .066, .077, L.hip, L.knee, .15],
          [yK + .03, x, .004, .061, .07, L.hip, L.knee, .4], [yK - .02, x, .007, .06, .068, L.hip, L.knee, .7], [yK - .07, x, .002, .056, .065, L.knee], [yK - .13, x * 1.04, -.006, .061, .074, L.knee, null, 0, 1.25], [yK - .19, x * 1.05, -.008, .064, .076, L.knee, null, 0, 1.3],
          [yK - .235, x * 1.04, -.004, .067, .075, L.knee, null, 0, 1.12], [yK - .258, x * 1.03, -.002, .07, .076, L.knee], [yK - .268, x * 1.03, -.002, .061, .067, L.knee],
          [yK - .27, x * 1.03, -.002, .066, .072, L.knee], [yK - .32, x * 1.02, -.002, .061, .067, L.knee], [yA + .05, x, 0, .056, .062, L.knee], [yA + .012, x, 0, .054, .06, L.knee, L.foot, .5], [yA - .02, x, 0, .054, .06, L.foot]];
    if (W) R = R.map((r, k) => { const q = r.slice(), f = k <= 3 ? 1 : k <= 8 ? .93 : .92; q[3] *= f; q[4] *= f; return q; });
    tube(R, (th, v, cx, sz, k) => k >= 14 ? cDark : k === 13 ? cTrim : cx * s > .8 ? cDark : cSuit, false, false, .8);
    L.knee.add(at(hoop(.07 * (W ? .92 : 1), .077 * (W ? .92 : 1), .02, gold), s * .003, -.279, -.002));                       /* the boot's top band */
    /* the boot: a toe box, the instep rising to the ankle, a heel; a dark sole under it */
    { const cU = new THREE.Color(C.under), f = W ? .9 : 1, BOOT = [[.05, [[0, .064], [.034, .056], [.058, .02], [.058, -.03], [.04, -.064], [0, -.07]]], [.02, [[0, .1], [.03, .09], [.052, .05], [.056, -.03], [.04, -.072], [0, -.08]]],
        [-.012, [[0, .172], [.03, .158], [.05, .09], [.052, -.04], [.036, -.084], [0, -.092]]], [-.052, [[0, .196], [.036, .18], [.054, .1], [.052, -.04], [.036, -.088], [0, -.098]]]];
      const boot = new THREE.Mesh(loft(BOOT, () => cU, .05, -.052, 0, .04), kitV); boot.scale.set(f, 1, f); L.foot.add(boot);
      const sh = new THREE.Shape(); [[-.05, -.1], [-.058, .05], [-.046, .16], [0, .2], [.046, .16], [.058, .05], [.05, -.1], [0, -.112]].forEach((q, n) => n ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]));
      const sl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .034, bevelEnabled: false }), sole); sl.rotation.x = Math.PI / 2; sl.position.y = -FIG.ankle + .036; sl.scale.set(f, f, 1); L.foot.add(sl);
      L.foot.add(at(box(.104 * f, .016, .02, gold), 0, .0, .062 * f)); }
    L.knee.add(at(plate(.046, .012, pad), 0, -.02, .068 * (W ? .93 : 1))); }                                                  /* a knee pad */
  /* the arms: the shoulder, the upper arm, the forearm fuller below the elbow, the wrist */
  for (const A of F.arm) { const s = A === F.arm[0] ? 1 : -1, x = s * D.shX, yE = ySh - FIG.upper, yW = yE - FIG.fore, a = W ? .86 : 1;
    tube([[ySh + .028, x - s * .014, 0, .024, .03, F.chest, A.sh, .4], [ySh + .02, x - s * .008, 0, .048, .058, F.chest, A.sh, .5], [ySh - .012, x + s * .002, 0, .064, .072, F.chest, A.sh, .75], [ySh - .06, x + s * .005, 0, .065, .072, A.sh], [ySh - .12, x + s * .002, 0, .061, .066, A.sh], [ySh - .2, x, 0, .056, .06, A.sh],
          [yE + .04, x, 0, .05, .053, A.sh, A.el, .3], [yE - .01, x, 0, .047, .05, A.sh, A.el, .7], [yE - .07, x, .002, .05, .054, A.el], [yE - .14, x, .002, .046, .05, A.el], [yE - .21, x, 0, .039, .042, A.el], [yW + .01, x, 0, .035, .037, A.el, A.hand, .5]].map(r => { r[3] *= a; r[4] *= a; return r; }),
         (th, v, cx) => cx * s > .8 ? cDark : cSuit, true, false, .85);
    /* gloves: a cuff, the flat of the hand, four fingers a little curled, the thumb */
    A.hand.add(at(hoop(.041 * a, .043 * a, .08, soft), 0, .01, 0)); A.hand.add(at(hoop(.044 * a, .046 * a, .02, gold), 0, .045, 0));
    A.hand.add(at(box(.03, .085, .074 * a, soft), 0, -.066, 0)); for (let f = 0; f < 4; f++) { const fg = at(box(.016, .06, .015, soft), -s * .008, -.134, (-.027 + f * .018) * a); fg.rotation.z = s * .28; A.hand.add(fg); }
    const th = at(box(.018, .05, .018, soft), -s * .012, -.074, .046 * a); th.rotation.x = -.75; A.hand.add(th);
    A.el.add(at(box(.008, .045, .03, lit), s * .05 * a, -.16, 0)); { const ep = plate(.036, .012, pad); ep.rotation.x = -Math.PI / 2; A.el.add(at(ep, 0, 0, -.052 * a)); } A.sh.add(at(box(.008, .05, .05, gold), s * .07 * a, -.09, 0)); }
  /* the kit: belt, pouches, harness, chest box, collar, pack */
  { const bz = W ? .018 : 0, bw = W ? .87 : 1;
    F.hips.add(at(hoop(.146 * (W ? .86 : 1), .106 * (W ? .92 : 1), .046, soft, .66), 0, .155, .002)); F.hips.add(at(box(.06, .045, .02, gold), 0, .155, .104 * (W ? .92 : 1)));
    for (const s of [-1, 1]) { const pc = at(box(.03, .075, .06, soft), s * .2, .045, .015); pc.rotation.z = -s * .1; F.hips.add(pc); }
    for (const s of [-1, 1]) { const st = at(box(.03, .34, .01, soft), s * .085 * bw, .21, .126 + bz); st.rotation.z = s * .17; st.rotation.x = -.06; F.chest.add(st); F.chest.add(at(box(.036, .026, .018, gold), s * .098 * bw, .29, .132 + bz)); }
    F.chest.add(at(box(.2 * bw, .028, .01, soft), 0, .15, .125 + bz * .6)); F.chest.add(at(box(.1, .065, .028, soft), 0, .2, .138 + bz)); F.chest.add(at(box(.068, .011, .008, lit), 0, .212, .154 + bz));
    F.chest.add(at(hoop(.082, .08, .026, gold), 0, FIG.neck - .012, -.002));
    /* the pack: a flat case on the back, its top and bottom cut back */
    const cS = new THREE.Color(C.suit), PACK = [[.33, [[0, -.105], [.06, -.105], [.075, -.125], [.06, -.15], [0, -.15]]], [.3, [[0, -.105], [.085, -.105], [.1, -.13], [.085, -.17], [0, -.17]]], [.1, [[0, -.105], [.085, -.105], [.1, -.13], [.085, -.17], [0, -.17]]], [.065, [[0, -.105], [.06, -.105], [.075, -.125], [.06, -.152], [0, -.152]]]];
    const pk = new THREE.Mesh(loft(PACK, () => cS, .33, .065, -.128, -.128), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: .1, roughness: .5 })); pk.scale.x = bw; F.chest.add(pk);
    F.chest.add(at(box(.13 * bw, .012, .012, gold), 0, .285, -.172)); F.chest.add(at(box(.1 * bw, .014, .008, lit), 0, .14, -.173)); }
  /* ---- the head and the helmet, both built in planes (1 Dec: the Loomis construction).
     The head is Loomis's ball with a slice off each side: the ball's radius R, the slice two thirds of its height, so the
     flat side plane is a circle of radius u = ⅔R whose top is the hairline and whose bottom is the base of the nose. The
     brow is the ball's equator; the face hangs below in thirds of u — hairline to brow, brow to nose, nose to chin — and
     the ear sits in the back lower quarter of the side plane, between the brow and nose lines. Every surface is a flat
     plane meeting the next at an edge. The helmet is cut the same way: flat sides, a top, a brow, a chin bar.
     A loft: rings of corner points one above the other, [y, [[x, z] …]] for the right half from front centre to back
     centre, mirrored; paint(band, column) gives each plane its colour. */
  /* the bare head */
  { const face = new THREE.Group(); face.position.set(0, .024, -.01); face.scale.setScalar(1.08); F.head.add(face); F.face = face;    /* eight heads tall */
    const cK = new THREE.Color(C.skin), cH = new THREE.Color(C.hair), cL = new THREE.Color(C.skin).multiplyScalar(.74).lerp(new THREE.Color(W ? 0xa23a40 : 0x8a3a34), W ? .5 : .28), cB = new THREE.Color(C.skin).multiplyScalar(.9);
    const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: .72 }), skinP = new THREE.MeshStandardMaterial({ color: C.skin, metalness: 0, roughness: .72, side: THREE.DoubleSide, flatShading: true });
    const under = skinP.clone(); under.emissive = new THREE.Color(C.skin).multiplyScalar(.16); const SX = .0717;                                                                                                        /* the side plane: √(R² − u²) out from the middle, R .096, u .064 */
    const HEAD = [[.088, [[0, .036], [.018, .034], [.034, .022], [.04, -.008], [.038, -.036], [.022, -.054], [0, -.06]]],
      [.064, [[0, .07], [.03, .066], [.052, .05], [.066, .012], [.066, -.04], [.04, -.08], [0, -.09]]],                      /* the hairline: the top of the side plane */
      [.036, [[0, .085], [.03, .082], [.056, .062], [SX, .02], [SX, -.045], [.044, -.088], [0, -.096]]],
      [.016, [[0, .09], [.03, .088], [.058, .066], [SX, .022], [SX, -.045], [.045, -.088], [0, -.096]]],
      [.004, [[0, .093], [.03, .094], [.06, .07], [SX, .022], [SX, -.045], [.045, -.088], [0, -.095]]],                      /* the brow: the ball's equator */
      [-.007, [[0, .086], [.016, .078], [.054, .068], [SX, .022], [SX, -.045], [.044, -.086], [0, -.093]]],
      [-.023, [[0, .09], [.016, .078], [.055, .069], [SX, .022], [.07, -.044], [.043, -.084], [0, -.09]]],
      [-.042, [[0, .094], [.022, .084], [.058, .068], [.07, .02], [.068, -.04], [.04, -.078], [0, -.084]]],                  /* the cheekbone */
      [-.064, [[0, .09], [.02, .087], [.05, .066], [.064, .018], [.06, -.035], [.036, -.066], [0, -.07]]],                   /* the base of the nose: the bottom of the side plane */
      [-.076, [[0, .093], [.02, .088], [.046, .065], [.06, .014], [.054, -.03], [.032, -.054], [0, -.058]]],
      [-.085, [[0, .096], [.022, .088], [.044, .064], [.058, .012], [.05, -.026], [.03, -.046], [0, -.05]]],                 /* the mouth */
      [-.094, [[0, .092], [.02, .086], [.042, .062], [.055, .012], [.046, -.022], [.028, -.04], [0, -.044]]],
      [-.103, [[0, .086], [.02, .082], [.038, .06], [.05, .012], [.042, -.018], [.026, -.034], [0, -.038]]],
      [-.116, [[0, .09], [.018, .085], [.032, .06], [.042, .014], [.036, -.012], [.022, -.026], [0, -.03]]],
      [-.128, [[0, .082], [.014, .078], [.024, .056], [.03, .018], [.026, -.006], [.016, -.018], [0, -.022]]]];            /* the chin: a third below the nose */
    /* a woman's head on the same construction: the jaw and chin narrower, the brow ridge softer and the brows finer, the lips fuller */
    const HD = !W ? HEAD : HEAD.map(([y, pts]) => [y === .016 ? .011 : y, pts.map(([x, z], n) => [x * (y < -.1 ? .8 : y < -.05 ? .9 : 1), z + (y === .004 && n <= 2 ? -.004 : y <= -.076 && y >= -.094 && n === 0 ? .002 : 0)])]);
    const hairAt = (k, c) => k <= 0 || (k <= 4 && c >= 3) || (k <= 7 && c >= 4) || (k === 1 && c === 2) || (W && k <= 6 && c >= 3);
    face.add(new THREE.Mesh(loft(HD, (k, c) => hairAt(k, c) ? cH : !W && k === 3 && c === 1 ? cH : (k === 9 || k === 10) && c === 0 ? cL : k === 5 && c <= 1 ? cB : cK, .096, -.129, -.012, .03), skin));
    /* the nose: a wedge — the flat ridge, a plane each side, the underside */
    { const a = s => [s * (W ? .005 : .006), 0, W ? .087 : .091], b = s => [s * (W ? .006 : .007), -.05, W ? .111 : .117], c = s => [s * (W ? .015 : .018), -.061, .09], d = s => [s * (W ? .011 : .013), -.008, .08], e = [0, -.065, .094];
      face.add(flat([a(-1), b(-1), b(1), a(1)], skinP)); for (const s of [1, -1]) { face.add(flat([a(s), b(s), c(s), d(s)], skinP)); face.add(flat([b(s), e, c(s)], under)); } face.add(flat([b(-1), e, b(1)], under)); }
    /* one side's eye, brow and ear; the other side is its mirror */
    const side = new THREE.Group(), eyeW = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: .4, side: THREE.DoubleSide }), eyeD = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: .3, side: THREE.DoubleSide });
    { const o0 = new THREE.Vector3(.035, -.015, .0735), t = new THREE.Vector3(.0385, 0, -.0095).normalize(), nn = new THREE.Vector3(.0095, 0, .0385).normalize(), up = new THREE.Vector3(0, 1, 0);
      const on = (x, y, lift) => { const ek = W ? 1.14 : 1, q = o0.clone().addScaledVector(t, x * ek).addScaledVector(up, y * ek).addScaledVector(nn, lift); return [q.x, q.y, q.z]; };
      side.add(flat([[-.014, 0], [-.006, .0048], [.005, .0048], [.013, .001], [.005, -.004], [-.006, -.004]].map(q => on(q[0], q[1], .0012)), eyeW));
      side.add(flat([[-.0045, .0048], [.0035, .0048], [.0055, 0], [.0035, -.004], [-.0045, -.004], [-.0065, 0]].map(q => on(q[0], q[1], .0018)), eyeD));
      if (W) { const hm = new THREE.MeshStandardMaterial({ color: C.hair, roughness: .8, side: THREE.DoubleSide });            /* her brows: a fine arch; a dark line of lashes over the eye */
        const bz = x => (x < .03 ? .0895 + (x / .03) * .0005 : .09 - (x - .03) / .03 * .02) + .0022, br = (x, y) => [x, y, bz(x)];
        side.add(flat([br(.015, .0045), br(.03, .0105), br(.03, .0135), br(.015, .0075)], hm)); side.add(flat([br(.03, .0105), br(.046, .0105), br(.058, .006), br(.058, .0075), br(.046, .013), br(.03, .0135)], hm));
        side.add(flat([[-.0145, .0005], [-.006, .0052], [.005, .0052], [.0145, .0016], [.0145, .003], [.005, .0068], [-.006, .0066]].map(q => on(q[0], q[1], .002)), eyeD)); }
      const sh = new THREE.Shape(); [[.004, 0], [.02, .006], [.034, -.004], [.036, -.03], [.026, -.056], [.012, -.062], [.004, -.04]].forEach((q, n) => n ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]));
      const ear = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .009, bevelEnabled: false }), skinP); ear.rotation.y = Math.PI / 2; ear.position.set(SX - .004, .002, 0); const eg = new THREE.Group(); eg.add(ear); eg.rotation.y = -.3; eg.position.set(.0, 0, -.0); side.add(eg); }
    face.add(side); { const other = side.clone(); other.scale.x = -1; face.add(other); }
    under.color.multiplyScalar(1.12);
    if (W) { const hairM = new THREE.MeshStandardMaterial({ color: C.hair, roughness: .8, flatShading: true });                /* her hair tied back: a knot and a tail */
      face.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), hairM), 0, .034, -.104)); const tail = at(new THREE.Mesh(new THREE.CylinderGeometry(.02, .01, .15, 5), hairM), 0, -.04, -.118); tail.rotation.x = .16; face.add(tail); } }
  /* the helmet, in the same planes */
  { const helm = new THREE.Group(); F.head.add(helm); F.helm = helm;
    const cS = new THREE.Color(C.suit), cU = new THREE.Color(C.under), cR = new THREE.Color(0x14181d);
    const HELM = [[.13, [[0, .03], [.014, .03], [.03, .026], [.045, .01], [.05, -.02], [.045, -.05], [.03, -.07], [.014, -.076], [0, -.076]]],
      [.112, [[0, .085], [.018, .084], [.05, .078], [.082, .05], [.094, -.01], [.088, -.07], [.055, -.11], [.018, -.12], [0, -.12]]],
      [.075, [[0, .128], [.02, .127], [.06, .118], [.104, .08], [.122, 0], [.119, -.08], [.075, -.14], [.02, -.152], [0, -.152]]],     /* the flat sides begin */
      [.056, [[0, .143], [.02, .142], [.062, .132], [.109, .088], [.122, .005], [.121, -.08], [.078, -.146], [.02, -.16], [0, -.16]]],  /* the brow: the top of the visor */
      [-.03, [[0, .153], [.02, .152], [.064, .141], [.109, .092], [.122, .005], [.121, -.08], [.078, -.146], [.02, -.16], [0, -.16]]],  /* the bottom of the visor */
      [-.068, [[0, .182], [.02, .181], [.052, .168], [.096, .1], [.117, .008], [.115, -.075], [.074, -.136], [.02, -.148], [0, -.148]]], /* the chin bar */
      [-.104, [[0, .178], [.02, .177], [.048, .164], [.089, .098], [.109, .008], [.107, -.07], [.068, -.124], [.02, -.134], [0, -.134]]],
      [-.115, [[0, .162], [.018, .161], [.042, .15], [.079, .09], [.097, .008], [.095, -.064], [.06, -.11], [.018, -.12], [0, -.12]]]];
    helm.add(new THREE.Mesh(loft(HELM, (k, c) => k >= 6 ? cR : k === 3 && c <= 3 ? cR : (c === 0 && k <= 2) || (c === 7 && k <= 5) ? cU : cS, .132, -.115, -.02, .02), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: .15, roughness: .42 })));
    /* the visor: flat panes across the front and round to the temple, set in the dark band */
    { const T = HELM[3], Bt = HELM[4], at2 = (n, f, t) => { const a = n < 4 ? T[1][n] : [T[1][3][0] + (T[1][4][0] - T[1][3][0]) * .6, T[1][3][1] + (T[1][4][1] - T[1][3][1]) * .6], b = n < 4 ? Bt[1][n] : [Bt[1][3][0] + (Bt[1][4][0] - Bt[1][3][0]) * .6, Bt[1][3][1] + (Bt[1][4][1] - Bt[1][3][1]) * .6];
        return [f * (a[0] + (b[0] - a[0]) * t) * 1.018, T[0] + (Bt[0] - T[0]) * t, (a[1] + (b[1] - a[1]) * t) * 1.018]; }; const vis = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: .8, roughness: .46, emissive: 0x2c1d06, side: THREE.DoubleSide, flatShading: true });
      for (const f of [1, -1]) for (let n = 0; n < 4; n++) { const q = [at2(n, f, .09), at2(n + 1, f, n === 3 ? .2 : .09), at2(n + 1, f, n === 3 ? .8 : .91), at2(n, f, .91)]; helm.add(flat(f > 0 ? [q[1], q[2], q[3], q[0]] : q, vis)); } }   /* split on the shell's own diagonal, so the shell never shows through */
    { const sk = soft.clone(); sk.flatShading = true; sk.side = THREE.DoubleSide; const m = at(new THREE.Mesh(new THREE.CylinderGeometry(.088, .08, .03, 10, 1, true), sk), 0, -.128, -.012); m.scale.z = 1.12; helm.add(m); }   /* the neck curtain */
    for (const s of [-1, 1]) { const h = at(new THREE.Mesh(new THREE.CylinderGeometry(.02, .022, .008, 8), sole), s * .1235, .013, .026); h.rotation.z = Math.PI / 2; helm.add(h); const p2 = at(new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .012, 6), gold), s * .1235, .013, .026); p2.rotation.z = Math.PI / 2; helm.add(p2); } }
  { const k = W ? .9 : 1, roll = lathe([[.066, -.04], [.086, -.022], [.093, 0], [.09, .022], [.078, .04]], soft, 1.05 * k, 1.12 * k, 10); F.neck.add(at(roll, 0, -.034, -.006)); }
  /* ---- few things to draw (the 2014 iMac): a figure is a hundred small parts, so they are folded together.
     Everything rigid that hangs on a bone goes into the skinned meshes, bound wholly to that bone — one mesh for all the
     matte cloth and kit, one for the gold, one for the lights. The bare head is one mesh, the helmet one per material.
     A crew member with the helmet off is four things to draw. */
  const _bv = new THREE.Vector3(), _bc = new THREE.Color(), _bm = new THREE.Matrix4(), tris = (m, M4, each) => { let g = m.geometry; if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, cA = m.material.vertexColors ? g.attributes.color : null, order = M4.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
    for (let t = 0; t < p.count; t += 3) for (const q of order) { _bv.fromBufferAttribute(p, t + q).applyMatrix4(M4); if (cA) _bc.fromBufferAttribute(cA, t + q); else _bc.copy(m.material.color); each(_bv, _bc); } };
  const fuse = (grp, byMat, one) => { grp.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert(), sets = new Map(), list = []; grp.traverse(m => { if (m.isMesh) list.push(m); });
    for (const m of list) { const key = byMat ? m.material : one; if (!sets.has(key)) sets.set(key, { P: [], Cc: [] }); const S2 = sets.get(key); tris(m, _bm.multiplyMatrices(inv, m.matrixWorld), (v, c) => { S2.P.push(v.x, v.y, v.z); S2.Cc.push(c.r, c.g, c.b); }); }
    grp.clear(); for (const [mat, S2] of sets) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S2.P, 3)); if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(S2.Cc, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, mat)); } };
  fuse(F.face, false, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: .72, side: THREE.DoubleSide })); fuse(F.helm, true);
  { const GOLD = { pos: [], si: [], sw: [] }, LIT = { pos: [], si: [], sw: [] }; F.hips.updateMatrixWorld(true);
    const bake = (o, b) => { for (const c of [...o.children]) { if (c === F.face || c === F.helm) continue; if (c.isBone) { bake(c, c); continue; }
        if (c.isMesh) { const T = c.material === gold ? GOLD : c.material === lit ? LIT : null, bi = ix(b); tris(c, c.matrixWorld, (v, cl) => { if (T) { T.pos.push(v.x, v.y, v.z); T.si.push(bi, bi, 0, 0); T.sw.push(1, 0, 0, 0); } else { pos.push(v.x, v.y, v.z); col.push(cl.r, cl.g, cl.b); si.push(bi, bi, 0, 0); sw.push(1, 0, 0, 0); } }); }
        bake(c, b); o.remove(c); } };
    bake(F.hips, F.hips);
    const skinned = (P, Cc, I, Wt, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Cc) geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Wt, 4)); geo.computeVertexNormals(); const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; return m; };
    const body = skinned(pos, col, si, sw, cloth); body.add(F.hips); F.g.add(body); F.g.updateMatrixWorld(true); const skel = new THREE.Skeleton(BONES); body.bind(skel); F.body = body;
    for (const [T, mat] of [[GOLD, gold], [LIT, lit]]) if (T.pos.length) { const m = skinned(T.pos, null, T.si, T.sw, mat); F.g.add(m); m.bind(skel, body.bindMatrix); } }
  F.helmet = 'on'; F.face.visible = false; F.g.scale.setScalar(F.size);
  F.g.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
  figurePose(F, FIGURE_POSE.stand(0));
  return F;
}
/* ---- the solver. Everything in P is in her own space (root at her feet, +z ahead, +x to her left, y up). */
const _fq = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Quaternion()), _fv = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => new THREE.Vector3()), _fm = new THREE.Matrix4(), _fe = new THREE.Euler();
function _figBone(q, dir, pole) { const y = _fv[7].copy(dir).normalize().negate(), z = _fv[8].copy(pole).addScaledVector(y, -pole.dot(y)); if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize(); const x = _fv[9].crossVectors(y, z); return q.setFromRotationMatrix(_fm.makeBasis(x, y, z)); }
function _figLimb(rootP, target, a, b, pole, qA, qB, mid) { const d = _fv[4].subVectors(target, rootP), D = clamp(d.length(), Math.abs(a - b) + .01, a + b - .0004), x = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a * a - x * x)), u = d.normalize();
  const pp = _fv[5].copy(pole).addScaledVector(u, -pole.dot(u)).normalize(); mid.copy(rootP).addScaledVector(u, x).addScaledVector(pp, h);
  _figBone(qA, _fv[6].subVectors(mid, rootP), pole); const end = _fv[6].copy(rootP).addScaledVector(u, D); _figBone(qB, end.sub(mid), pole); }
function figurePose(F, P) {
  const hq = _fq[0].setFromEuler(_fe.set(P.pitch || 0, P.yaw || 0, P.roll || 0, 'YXZ')), hp = _fv[0].set(P.hips[0], P.hips[1], P.hips[2]);
  F.hips.position.copy(hp); F.hips.quaternion.copy(hq);
  const sq = _fq[1].setFromEuler(_fe.set(P.bend || 0, 0, P.side || 0, 'YXZ')); F.spine.quaternion.copy(sq);
  const cq = _fq[2].setFromEuler(_fe.set((P.bend || 0) * .35, P.twist || 0, 0, 'YXZ')); F.chest.quaternion.copy(cq);
  const H = P.head || {}; F.neck.quaternion.setFromEuler(_fe.set((H.pitch || 0) * .4, (H.yaw || 0) * .45, 0, 'YXZ')); F.head.quaternion.setFromEuler(_fe.set((H.pitch || 0) * .6, (H.yaw || 0) * .55, H.roll || 0, 'YXZ'));
  /* legs: hip joint to ankle, the knee toward its pole; the foot set as told */
  const qa = _fq[3], qb = _fq[4], mid = _fv[1], inv = _fq[5];
  F.leg.forEach((L, i) => { const s = i ? -1 : 1, ft = P.feet[i], root = _fv[2].set(s * FIG.hipX, -.02, 0).applyQuaternion(hq).add(hp), tg = _fv[3].set(ft.p[0], ft.p[1], ft.p[2]), pole = P.knees ? _fv[4 + 0].set(...P.knees[i]) : _fv[4].set(0, 0, 1);
    const pl = new THREE.Vector3().copy(pole); _figLimb(root, tg, FIG.thigh, FIG.shin, pl, qa, qb, mid);
    L.hip.quaternion.copy(inv.copy(hq).invert()).multiply(qa); L.knee.quaternion.copy(inv.copy(qa).invert()).multiply(qb);
    L.foot.quaternion.copy(inv.copy(qb).invert()).multiply(_fq[6].setFromEuler(_fe.set(ft.pitch || 0, ft.yaw || 0, ft.roll || 0, 'YXZ'))); });
  /* arms: shoulder to wrist, the elbow toward its pole */
  const tq = _fq[7].copy(hq).multiply(sq), chestP = new THREE.Vector3(0, FIG.spine, 0).applyQuaternion(hq).add(hp).add(new THREE.Vector3(0, FIG.chest, 0).applyQuaternion(tq)), cqf = new THREE.Quaternion().copy(tq).multiply(cq);
  F.arm.forEach((A, i) => { const s = i ? -1 : 1, hd = P.hands[i], root = new THREE.Vector3(s * F.D.shX, FIG.shY, 0).applyQuaternion(cqf).add(chestP), tg = new THREE.Vector3(hd.p[0] + s * (F.D.shX - FIG.shX), hd.p[1], hd.p[2]), pole = new THREE.Vector3(...(P.elbows ? P.elbows[i] : [s * .4, -.2, -1]));
    _figLimb(root, tg, FIG.upper, FIG.fore, pole, qa, qb, mid); A.sh.quaternion.copy(inv.copy(cqf).invert()).multiply(qa); A.el.quaternion.copy(inv.copy(qa).invert()).multiply(qb);
    A.hand.quaternion.setFromEuler(_fe.set(hd.pitch || 0, hd.yaw || 0, hd.roll || 0, 'YXZ')); });
}
/* the helmet: 'on' her head · 'carry' in the left hand by its chin bar · 'off' (left somewhere) · [x, y, z, turn] set down
   at a place in the figure's own space. The bare head shows whenever the helmet is not on it. */
function figureHelmet(F, mode) { if (F.helmet === mode) return; F.helmet = mode; const h = F.helm; F.face.visible = mode !== 'on'; h.visible = mode !== 'off';
  if (mode === 'on') { F.head.add(h); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); }
  else if (mode === 'carry') { F.arm[0].hand.add(h); h.rotation.set(-Math.PI / 2, 0, 0); h.position.set(.012, -.1, 0).sub(new THREE.Vector3(0, -.086, .178).applyEuler(h.rotation)); }
  else if (Array.isArray(mode)) { F.g.add(h); h.position.set(mode[0], mode[1] + .115, mode[2]); h.rotation.set(0, mode[3] || 0, 0); } }
/* ---- the poses */
const FIGURE_POSE = {
  /* at ease: legs straight and the weight stacked over the heels, toes a little out, arms hanging with a soft elbow, breathing in the chest */
  stand(t, carry) { const b = Math.sin(t * 1.5) * .004, hy = FIG.hip + .0195, sy = hy + FIG.spine + FIG.chest + FIG.shY; return { hips: [0, hy, 0], bend: .015 + b, twist: 0, head: { yaw: Math.sin(t * .4) * .12, pitch: -.02 },
      feet: [{ p: [.115, FIG.ankle, .0], yaw: .16 }, { p: [-.115, FIG.ankle, 0], yaw: -.16 }], knees: [[.12, 0, 1], [-.12, 0, 1]],
      hands: [carry ? { p: [.335, sy - .548, .03], roll: .05 } : { p: [.272, sy - .554, .065], roll: .12 }, { p: [-.272, sy - .554, .065], roll: -.12 }], elbows: [[.5, -.2, -1], [-.5, -.2, -1]] }; },
  /* the walk: ph the stride's phase, k how much of a walk it is (0 standing … 1 striding), turn −1..1.
     The hips ride highest over the standing leg, which is straight, and lowest when both feet are down */
  walk(ph, k = 1, turn = 0, carry) { const st = .3 * k, sp = Math.sin(ph), hy = FIG.hip + .0195 - k * (.005 + .05 * sp * sp), sy = hy + FIG.spine + FIG.chest + FIG.shY;
    const f = i => { const p = ph + (i ? Math.PI : 0), c = Math.cos(p), sn = Math.sin(p), sw = c > 0;
      return { p: [(i ? -1 : 1) * .095, FIG.ankle + (sw ? c * .1 * k : 0), sn * st], yaw: (i ? -1 : 1) * .08, pitch: sw ? -.28 * k * sn : Math.max(0, -sn - .55) * .7 * k }; };
    const hnd = i => { const sw = Math.sin(ph + (i ? 0 : Math.PI)); if (carry && !i) return { p: [.335, sy - .548, .03 + sw * .07 * k], roll: .05 }; return { p: [(i ? -1 : 1) * .265, sy - .554 + Math.max(0, sw) * .06 * k, .065 + sw * .22 * k], roll: (i ? -1 : 1) * .1 }; };
    return { hips: [Math.sin(ph) * .018 * k, hy, 0], yaw: Math.sin(ph) * .09 * k, roll: -turn * .05, bend: .015 + .045 * k, twist: -Math.sin(ph) * .2 * k, head: { yaw: -turn * .3, pitch: 0 },
      feet: [f(0), f(1)], knees: [[.08, 0, 1], [-.08, 0, 1]], hands: [hnd(0), hnd(1)], elbows: [[.5, -.2, -1], [-.5, -.2, -1]] }; },
  /* on the board: side-on, the nose to her right (-x). crouch 0 tall ... 1 low; lean -1 heel edge ... +1 toe edge.
     opt.trim -1 back over the tail ... +1 forward over the nose; opt.fin 0 arms riding ... 1 arms out as fins;
     opt.swing scales the idle swing.
     (7 Dec, Ian: "the stance is the same all the time, very uncomfortable ... should be able to stand tall and
     lean back or forward ... arms should swing naturally, and can be used as rudders, or fins.") Three things
     were wrong. The crouch floor was .2, so she could never straighten up -- she rode everything in the same
     half-squat. There was no fore-and-aft axis at all: lean was the heel/toe edge and nothing leaned along the
     board, which is the axis you actually ride. And the arms only had a few millimetres of sine on them.
     Now: crouch 0 really stands her up (floor .04), TRIM leans her along the board -- and because she stands
     side-on with the nose to her right, leaning along the board is a ROLL in her own frame, not a pitch, which
     is why trim drives roll and side and not pitch. The arms counter-swing slowly when they are riding, and
     FIN takes them out fore and aft into the flow as blades: the leading arm reaches toward the nose and the
     trailing arm back over the tail, which is both what a boarder does and what a rudder is. An arm held out
     in the flow does not swing, so the swing fades out as fin comes in.
     The fin spread is deliberately CROSSED -- the leading hand comes forward across the chest and the
     trailing hand goes back behind the hip -- rather than both reaching straight out along the board. Two
     reasons: it is the counter-rotation a boarder actually holds, and the chase camera sits dead astern, so
     arms extended along the board are end-on and read as no arms at all. Crossed, they show in silhouette
     from behind, which is the view the whole mission is played from.
     Every hand target is still kept inside the arm's reach (upper .3 + fore .27 = .57). */
  board(crouch = .3, lean = 0, t = 0, opt = {}) {
    const trim = Math.max(-1, Math.min(1, opt.trim || 0));
    const fin = Math.max(0, Math.min(1, opt.fin || 0));
    const sw = opt.swing === undefined ? 1 : opt.swing;
    /* (7 Dec, Ian: "can we straighten the stance, if the foot angle needs adjustment thats ok.")
       Even at crouch 0 she still sat down into it, because the fold was baked into the pose rather
       than into the crouch: a floor of .04 under the hips, a permanent .2 of spine bend, the head
       pitched .2 down, and the feet carried 5 cm up off the ankle line, which quietly shortens both
       legs. All four are out of the ZERO case and moved into the crouch term instead, so crouch 0 is
       genuinely upright -- legs long, back tall, chin level -- and the whole fold still arrives, more
       of it than before, as the crouch comes on. */
    const low = .005 + crouch * .46, hy = FIG.hip - low + Math.sin(t * 1.6) * .006, fy = FIG.ankle + .015;
    const a = Math.sin(t * 1.17), b = Math.sin(t * .79 + 2.1), c = Math.sin(t * 1.93 + .7);
    const sgA = Math.sin(t * 1.05) * .060 * sw * (1 - fin), sgB = -Math.sin(t * 1.05 + .6) * .060 * sw * (1 - fin);
    const relax = Math.max(0, 1 - crouch * 1.35);   /* how much she is standing rather than working */
    return { hips: [-.01 - trim * .085 + .055 * relax, hy, -.015 - crouch * .085 + lean * .07],
      pitch: 0, yaw: -.24, roll: lean * .05 - trim * .20,
      bend: Math.max(-.10, .04 + crouch * .34 + lean * .1 + trim * .18), twist: -.20 - crouch * .18 - lean * .06,
      side: lean * .06 + trim * .05 - .045 * relax,
      head: { yaw: -.88 + b * .04, pitch: -.05 - crouch * .22 + a * .025 + trim * .16 },
      /* the feet open out a little, and evenly: .16/-.32 was a carving stance and it pulled her
         hips round even when she was doing nothing at all.
         (7 Dec, Ian: "both legs dont need to be bent, one leg can be straight for a more relaxed
         look.") Quite right -- two equally bent legs is the posture of someone bracing, not someone
         standing about. She takes her weight on the BACK foot, which stays tucked in and bent, and
         runs the FRONT leg out long down the board until the IK straightens it. The hips ride over
         the loaded leg and drop a little on the free side, which is just contrapposto, and it is the
         oldest trick there is for making a standing figure look at ease rather than posed.
         It is a RESTING stance, so it fades out as she goes down into a crouch: by the time she is
         three-quarters down she is braced evenly on both, because by then she is working. */
      feet: [{ p: [FIG.plate * (1 - .07 * relax), fy, .0], yaw: .22 + crouch * .06 },
             { p: [-FIG.plate * (1 + .30 * relax), fy, -.02 * relax], yaw: -.24 - crouch * .12 }],
      knees: [[.45, 0, 1], [-.45 - .25 * relax, 0, 1]],
      hands: [{ p: [.52 + fin * .10 + a * .022 * sw,
                    hy + .32 - crouch * .05 + b * .02 * sw + sgA + fin * (.12 - lean * .16),
                    .08 - lean * .07 + c * .015 * sw + fin * .21],
                roll: .3 + fin * .55, pitch: -.25 - fin * .50, yaw: .18 + fin * .22 },
              { p: [-.47 - fin * .10 + b * .024 * sw,
                    hy + .32 - crouch * .05 + a * .02 * sw + sgB + fin * (.12 + lean * .16),
                    .14 + lean * .07 + c * .016 * sw - fin * .25],
                roll: -.25 - fin * .55, pitch: -.35 - fin * .50, yaw: -.22 - fin * .22 }],
      elbows: [[.5, -1, -.35 - fin * .45], [-.5, -1, -.3 - fin * .45]] }; },
  /* at a bench: stood close, bent a little over the work, the head down, both hands forward on it and busy.
     ph sets each one working out of step with the next; reach how far forward the work is, h how high */
  work(t, ph = 0, reach = .4, h = 1.2) { const hy = FIG.hip + .012, a = Math.sin(t * 2.1 + ph) * .03, b = Math.sin(t * 1.3 + ph * 2) * .03;
    return { hips: [0, hy, -.05], bend: .2 + Math.sin(t * .5 + ph) * .03, twist: Math.sin(t * .4 + ph) * .05, head: { yaw: Math.sin(t * .7 + ph) * .12, pitch: .34 + Math.sin(t * .8 + ph) * .06 },
      feet: [{ p: [.13, FIG.ankle, .02], yaw: .2 }, { p: [-.13, FIG.ankle, -.04], yaw: -.2 }], knees: [[.15, 0, 1], [-.15, 0, 1]],
      hands: [{ p: [.15 + b, h + a, reach], roll: .3, pitch: -1.2 }, { p: [-.15 + a, h - a, reach - .03 + b], roll: -.3, pitch: -1.2 }], elbows: [[.9, -.6, -.4], [-.9, -.6, -.4]] }; },
  /* seated on something 0.46 m high, hands on her knees */
  sit(t = 0) { const b = Math.sin(t * 1.4) * .004; return { hips: [0, .54 + b, 0], bend: .12, twist: 0, head: { yaw: Math.sin(t * .35) * .25, pitch: .02 },
      feet: [{ p: [.14, FIG.ankle, .44], yaw: .12 }, { p: [-.14, FIG.ankle, .44], yaw: -.12 }], knees: [[.1, 1, .6], [-.1, 1, .6]],
      hands: [{ p: [.16, .64, .34], roll: .2 }, { p: [-.16, .64, .34], roll: -.2 }], elbows: [[.8, -.2, -.5], [-.8, -.2, -.5]] }; },
  /* under a canopy: legs together and toes down, a toggle in each hand above the shoulders */
  hang(t = 0) { const hy = FIG.hip + .012, sy = hy + FIG.spine + FIG.chest + FIG.shY, s = Math.sin(t * 1.7) * .03;
    return { hips: [0, hy, 0], bend: .05, twist: 0, head: { yaw: Math.sin(t * .5) * .2, pitch: -.15 }, feet: [{ p: [.09, FIG.ankle + .02, .06], yaw: .05, pitch: .5 }, { p: [-.09, FIG.ankle + .05, .02], yaw: -.05, pitch: .5 }], knees: [[.05, 0, 1], [-.05, 0, 1]],
      hands: [{ p: [.3, sy + .42 + s, .05], roll: .3 }, { p: [-.3, sy + .42 - s, .05], roll: -.3 }], elbows: [[1, .2, 0], [-1, .2, 0]] }; },
  /* free fall, belly to the earth (lay the figure's group forward, x by a right angle): arms out and bent, legs apart and bent */
  skydive(t = 0) { const hy = FIG.hip, sy = hy + FIG.spine + FIG.chest + FIG.shY, w = Math.sin(t * 9) * .02;
    return { hips: [0, hy, 0], bend: -.15, twist: 0, head: { yaw: 0, pitch: -.6 }, feet: [{ p: [.3, FIG.ankle + .25, -.32], yaw: .3, pitch: .9 }, { p: [-.3, FIG.ankle + .25, -.32], yaw: -.3, pitch: .9 }], knees: [[.4, 0, -1], [-.4, 0, -1]],
      hands: [{ p: [.62, sy + .2 + w, -.12], roll: .9 }, { p: [-.62, sy + .2 - w, -.12], roll: -.9 }], elbows: [[.2, -.4, -1], [-.2, -.4, -1]] }; },
};
/* the safety chute: a ram-air canopy of seven cells in gold and ivory, its lines down to the harness. Hang it over the
   figure's group (y 6.6 for a man) and scale it from nothing as it opens. */
function buildChute() { const g = new THREE.Group(), cells = 7, gold = new THREE.MeshStandardMaterial({ color: 0xd4af50, roughness: .6, side: THREE.DoubleSide }), ivory = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: .7, side: THREE.DoubleSide }), pts = [];
  for (let i = 0; i < cells; i++) { const a = (i - (cells - 1) / 2) * .17, c = new THREE.Mesh(new THREE.BoxGeometry(1.02, .42, 2.3), i % 2 ? ivory : gold); c.position.set(Math.sin(a) * 4.2, Math.cos(a) * 4.2 - 4.2, 0); c.rotation.z = -a; g.add(c);
    for (const z of [-.9, .2, 1.0]) pts.push(c.position.x, c.position.y - .21, z, Math.sign(c.position.x) * .18, -5.15, .05); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x9aa3ad, transparent: true, opacity: .7 })));
  g.position.y = 6.6; g.visible = false; g.scale.setScalar(.01); return g; }
