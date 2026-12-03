/* ==== THE SHIP'S STATE, ITS STATUS SCREENS AND ITS ESCAPE PODS (2 Dec 2026). One copy in each page that has them:
   cockpit, drum, hangar, engine-shop, briefing, engineering, observation, quarters. Keep the copies the same.
   SHIPSTAT.state()      where the airship is now. Left to her crew she flies THE TOUR: a loop over the Cape and the
                         Gulf (Cape Canaveral, Tampa Bay, out over the Gulf to the Mississippi Delta, down to the Dry
                         Tortugas, Key West, Miami, up the coast) at Mach 2 (680 m/s, 2,450 km/h) and 11,000 m, about an
                         hour round; where she is on it comes from the clock, so every page agrees. When you fly her on
                         the flight deck it writes her as she flies (moonracer.ship) and every page carries her on from
                         there: on a course she flies the great circle to the site and circles it on arrival; holding
                         she stays put for half an hour, then her crew takes her back onto the tour.
   SHIPSTAT.tourAt(ms)   her place on the tour at that time (the flight deck flies it when nobody has the helm).
   SHIPSTAT.write(s)     the flight deck, every second.
   SHIPSTAT.monitor(w)   a status screen w metres wide (5:3): time, position and what is below, altitude and climb,
                         airspeed, heading, attitude (pitch and roll), course and ETA, engines, water. A Mesh, facing +z;
                         call .tick(now) each frame (it redraws twice a second).
   SHIPSTAT.pod(n)       an escape pod in its wall bay, 1.7 m wide and 2.6 m high, facing +z, with its sign and a lit
                         arrow on the floor in front. Needs only THREE. */
const SHIPSTAT = (() => {
  const KEY = 'moonracer.ship', RE = 6371000, D = Math.PI / 180, BASE = 'https://ianingram.github.io/moon-racer/';
  const DEF = { lat: 28.50, lon: -80.45, h: 3000, v: 73, psi: 96 * D, vs: 0, roll: 0, pitch: 1.2, mode: 'hold', target: null, thr: .45, water: .81 };
  let SITES = [];
  const TOUR = { v: 680, h: 11000, route: [[28.46, -80.55, 'CAPE CANAVERAL', 40], [27.95, -82.50, 'TAMPA BAY', 40], [27.3, -85.6, 'THE GULF OF MEXICO', 260], [29.0, -89.25, 'THE MISSISSIPPI DELTA', 60],
    [26.2, -87.6, 'THE GULF OF MEXICO', 300], [24.63, -82.87, 'THE DRY TORTUGAS', 30], [24.55, -81.78, 'KEY WEST', 30], [25.76, -80.19, 'MIAMI', 35], [27.2, -80.05, 'THE TREASURE COAST', 50]] };
  fetch('sites.json').then(r => r.ok ? r.json() : Promise.reject()).catch(() => fetch(BASE + 'sites.json').then(r => r.json())).then(j => { SITES = j.sites || []; }).catch(() => {});
  const gcDist = (a1, o1, a2, o2) => { const p1 = a1 * D, p2 = a2 * D, dp = p2 - p1, dl = (o2 - o1) * D, h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * RE * Math.asin(Math.min(1, Math.sqrt(h))); };
  const gcBear = (a1, o1, a2, o2) => { const p1 = a1 * D, p2 = a2 * D, dl = (o2 - o1) * D; return Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)); };
  const move = (a, o, brg, dist) => { const p1 = a * D, l1 = o * D, dr = dist / RE, p2 = Math.asin(Math.sin(p1) * Math.cos(dr) + Math.cos(p1) * Math.sin(dr) * Math.cos(brg));
    const l2 = l1 + Math.atan2(Math.sin(brg) * Math.sin(dr) * Math.cos(p1), Math.cos(dr) - Math.sin(p1) * Math.sin(p2)); return [p2 / D, ((l2 / D + 540) % 360) - 180]; };
  const LEGS = TOUR.route.map((a, i) => { const b = TOUR.route[(i + 1) % TOUR.route.length]; return { a, b, d: gcDist(a[0], a[1], b[0], b[1]), brg: gcBear(a[0], a[1], b[0], b[1]) }; }), LOOP = LEGS.reduce((t, l) => t + l.d, 0);
  const onLoop = m => { m = ((m % LOOP) + LOOP) % LOOP; for (const l of LEGS) { if (m <= l.d) return move(l.a[0], l.a[1], gcBear(l.a[0], l.a[1], l.b[0], l.b[1]), m); m -= l.d; } return [TOUR.route[0][0], TOUR.route[0][1]]; };
  function tourAt(ms = Date.now()) { const m = ms / 1000 * TOUR.v, [lat, lon] = onLoop(m), [a2, o2] = onLoop(m + 25000), [a0, o0] = onLoop(m - 25000);
    const psi = gcBear(lat, lon, a2, o2), b0 = gcBear(a0, o0, lat, lon); let turn = psi - b0; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    return { lat, lon, h: TOUR.h + Math.sin(ms / 97000) * 120, v: TOUR.v, psi, vs: Math.cos(ms / 97000) * 120 * 1000 / 97000, roll: Math.max(-25, Math.min(25, turn / D * 2.5)), pitch: 1.2, mode: 'tour', target: null, thr: .82, water: .9 - .1 * ((m / LOOP) % 1), stamp: ms }; }
  function read() { let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || !(s.stamp > Date.now() - 12 * 3600e3) || !isFinite(s.lat)) s = { ...DEF, dflt: true, stamp: Date.now() }; return s; }
  function state(list) { const L = SITES.length ? SITES : (list || []), now = Date.now(); let s = { ...read() };
    if (s.mode === 'tour' || !s.mode || (s.mode === 'hold' && s.stamp < now - 1800e3) || s.dflt) s = tourAt(now);
    const dt = Math.max(0, (now - s.stamp) / 1000), T = s.target && L.find(x => x.id === s.target);
    if (s.mode === 'course' && T && dt > 0) { const left = gcDist(s.lat, s.lon, T.lat, T.lon), go = s.v * dt;
      if (go >= left - 7000) { [s.lat, s.lon] = move(T.lat, T.lon, Math.PI, 4000); s.mode = 'orbit'; s.h = 1500 + (T.elev || 0); s.vs = 0; }
      else { const b = gcBear(s.lat, s.lon, T.lat, T.lon); [s.lat, s.lon] = move(s.lat, s.lon, b, go); s.psi = gcBear(s.lat, s.lon, T.lat, T.lon); } }
    s.site = T || null; s.left = T ? gcDist(s.lat, s.lon, T.lat, T.lon) : 0; return s; }
  function write(s) { try { localStorage.setItem(KEY, JSON.stringify({ ...s, stamp: Date.now() })); } catch (e) {} }
  function below(s) { for (const [a, o, nm, r] of TOUR.route) if (gcDist(s.lat, s.lon, a, o) < r * 1000) return 'OVER ' + nm;
    let best = null, bd = 1e12; for (const x of SITES) { const d = gcDist(s.lat, s.lon, x.lat, x.lon); if (d < bd) { bd = d; best = x; } }
    for (const [a, o, nm] of TOUR.route) { const d = gcDist(s.lat, s.lon, a, o); if (d < bd) { bd = d; best = { name: nm, lat: a, lon: o, place: '' }; } }
    if (!best) return 'OVER THE CAPE · FLORIDA'; const nm = best.name.split(' ·')[0].toUpperCase();
    if (bd < 60000) return 'OVER ' + nm + (best.place ? ' · ' + best.place.toUpperCase() : '');
    const b = ((gcBear(best.lat, best.lon, s.lat, s.lon) / D) + 360) % 360, dir = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(b / 45) % 8];
    return Math.round(bd / 1000).toLocaleString('en-GB') + ' KM ' + dir + ' OF ' + nm; }
  const pad = n => String(n).padStart(2, '0'), deg = (v, p, n) => Math.abs(v).toFixed(2) + '° ' + (v >= 0 ? p : n);
  function draw(x, w, h, s) { const now = new Date(), U = w / 1280;
    x.save(); x.scale(U, U); const W = 1280, H = 768;
    x.fillStyle = '#05090e'; x.fillRect(0, 0, W, H); x.fillStyle = '#0d1a22'; x.fillRect(0, 0, W, 62); x.fillRect(0, H - 48, W, 48);
    x.font = 'bold 28px Menlo, monospace'; x.fillStyle = '#d4af50'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('AMENTI STUDIOS  ·  SHIP STATUS', 24, 32);
    const mode = s.mode === 'course' ? 'UNDER WAY' : s.mode === 'orbit' ? 'CIRCLING' : s.mode === 'tour' ? 'THE TOUR' : 'HOLDING'; x.textAlign = 'right'; x.fillStyle = '#8fe6a0'; x.fillText(mode + '  ●', W - 24, 32);
    const L = (t, X, Y, c = '#9fb3c2', f = 17) => { x.textAlign = 'left'; x.fillStyle = c; x.font = f + 'px Menlo, monospace'; x.fillText(t, X, Y); };
    const B = (t, X, Y, c = '#f2efe6', f = 44) => { x.textAlign = 'left'; x.fillStyle = c; x.font = 'bold ' + f + 'px Menlo, monospace'; x.fillText(t, X, Y); };
    /* the time */
    L('SHIP TIME (UTC)', 28, 92); B(pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + ':' + pad(now.getUTCSeconds()), 28, 142, '#f2efe6', 60);
    const lh = (now.getUTCHours() + now.getUTCMinutes() / 60 + s.lon / 15 + 48) % 24; L('SUN TIME BELOW  ' + pad(Math.floor(lh)) + ':' + pad(Math.floor((lh % 1) * 60)) + '   ·   ' + now.toUTCString().slice(0, 11).toUpperCase(), 28, 192, '#7fe6ff', 18);
    /* the position */
    L('POSITION', 28, 236); B(deg(s.lat, 'N', 'S') + '   ' + deg(s.lon, 'E', 'W'), 28, 276, '#f2efe6', 36); L(below(s), 28, 316, '#ffb84a', 20);
    /* the little globe view: the track ahead toward the course */
    const mx0 = 28, my0 = 342, mw = 470, mh = 200; x.fillStyle = '#0c2232'; x.fillRect(mx0, my0, mw, mh); x.strokeStyle = '#28465a'; x.lineWidth = 2; x.strokeRect(mx0, my0, mw, mh);
    x.strokeStyle = 'rgba(127,230,255,.12)'; x.lineWidth = 1; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(mx0 + i * mw / 6, my0); x.lineTo(mx0 + i * mw / 6, my0 + mh); x.stroke(); } for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(mx0, my0 + i * mh / 4); x.lineTo(mx0 + mw, my0 + i * mh / 4); x.stroke(); }
    const cx = mx0 + mw * .35, cy = my0 + mh * .55; x.save(); x.translate(cx, cy); x.rotate(s.psi); x.fillStyle = '#7fe6ff'; x.beginPath(); x.moveTo(0, -16); x.lineTo(10, 12); x.lineTo(0, 6); x.lineTo(-10, 12); x.closePath(); x.fill(); x.restore();
    if (s.site) { const b = gcBear(s.lat, s.lon, s.site.lat, s.site.lon), r = Math.min(170, 30 + Math.log10(1 + s.left / 1000) * 45), tx = cx + Math.sin(b) * r, ty = cy - Math.cos(b) * r;
      x.setLineDash([8, 8]); x.strokeStyle = '#d4af50'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(tx, ty); x.stroke(); x.setLineDash([]); x.fillStyle = '#d4af50'; x.beginPath(); x.arc(tx, ty, 8, 0, 6.3); x.fill();
      L(s.site.name.split(' ·')[0].toUpperCase(), Math.min(mx0 + mw - 150, tx + 12), ty - 12, '#d4af50', 15); }
    else if (s.mode === 'tour') { const nx = TOUR.route.reduce((b, r) => { const d = gcDist(s.lat, s.lon, r[0], r[1]), ang = Math.abs(Math.atan2(Math.sin(gcBear(s.lat, s.lon, r[0], r[1]) - s.psi), Math.cos(gcBear(s.lat, s.lon, r[0], r[1]) - s.psi))); return ang < 1.2 && d > 15000 && d < b.d ? { d, r } : b; }, { d: 1e12, r: null });
      if (nx.r) { const b = gcBear(s.lat, s.lon, nx.r[0], nx.r[1]), rr = Math.min(170, 30 + Math.log10(1 + nx.d / 1000) * 45), tx = cx + Math.sin(b) * rr, ty = cy - Math.cos(b) * rr;
        x.setLineDash([8, 8]); x.strokeStyle = '#7fe6ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(tx, ty); x.stroke(); x.setLineDash([]); x.fillStyle = '#7fe6ff'; x.beginPath(); x.arc(tx, ty, 7, 0, 6.3); x.fill();
        L(nx.r[2], Math.min(mx0 + mw - 230, tx + 12), ty - 12, '#7fe6ff', 15); L('THE TOUR · NEXT ' + nx.r[2] + ' · ' + Math.round(nx.d / 1000) + ' KM · ' + Math.round(nx.d / s.v / 60) + ' MIN', 28, 572, '#7fe6ff', 18); } }
    else L('NO COURSE SET', mx0 + 16, my0 + mh - 18, '#9fb3c2', 15);
    if (s.site) { const eta = s.mode === 'course' ? s.left / Math.max(20, s.v) : 0, et = eta > 0 ? Math.floor(eta / 3600) + ' h ' + pad(Math.floor(eta / 60) % 60) + ' m' : 'HERE';
      L((s.mode === 'orbit' ? 'CIRCLING  ' : 'COURSE  ') + s.site.name.split(' ·')[0].toUpperCase() + '  ·  ' + Math.round(s.left / 1000).toLocaleString('en-GB') + ' KM  ·  ETA ' + et, 28, 572, '#d4af50', 18); }
    /* altitude and airspeed */
    const tape = (X, Y, lab, big, small, f, c) => { L(lab, X, Y); B(big, X, Y + 46, '#f2efe6', 42); L(small, X, Y + 88, c, 17); x.fillStyle = '#16222c'; x.fillRect(X, Y + 108, 260, 16); x.fillStyle = c; x.fillRect(X, Y + 108, 260 * Math.max(0, Math.min(1, f)), 16); };
    tape(540, 92, 'ALTITUDE', Math.round(s.h).toLocaleString('en-GB') + ' m', Math.round(s.h * 3.281).toLocaleString('en-GB') + ' ft  ·  ' + (s.vs >= 0 ? '▲ +' : '▼ ') + (s.vs || 0).toFixed(1) + ' m/s', s.h / 12000, '#7fe6ff');
    tape(540, 240, 'AIRSPEED', Math.round(s.v * 3.6).toLocaleString('en-GB') + ' km/h', 'MACH ' + (s.v / (340 - 45 * Math.min(1, s.h / 11000))).toFixed(1) + '  ·  ' + Math.round(s.v * 1.944).toLocaleString('en-GB') + ' kn', s.v / 250, '#ffb84a');
    /* the heading */
    const hx = 670, hy = 520, hr = 92, hd = ((s.psi / D) % 360 + 360) % 360; L('HEADING', hx - 40, hy - hr - 24);
    x.strokeStyle = '#3c5a6e'; x.lineWidth = 3; x.beginPath(); x.arc(hx, hy, hr, 0, 6.3); x.stroke();
    for (let k = 0; k < 360; k += 30) { const a = (k - hd - 90) * D; x.strokeStyle = '#9fb3c2'; x.lineWidth = 2; x.beginPath(); x.moveTo(hx + Math.cos(a) * (hr - 12), hy + Math.sin(a) * (hr - 12)); x.lineTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr); x.stroke();
      if (k % 90 === 0) { x.fillStyle = '#f2efe6'; x.font = 'bold 18px Menlo, monospace'; x.textAlign = 'center'; x.fillText('NESW'[k / 90], hx + Math.cos(a) * (hr - 28), hy + Math.sin(a) * (hr - 28)); } }
    x.fillStyle = '#d4af50'; x.beginPath(); x.moveTo(hx, hy - 62); x.lineTo(hx - 12, hy + 6); x.lineTo(hx + 12, hy + 6); x.closePath(); x.fill(); x.font = 'bold 24px Menlo, monospace'; x.textAlign = 'center'; x.fillStyle = '#f2efe6'; x.fillText(String(Math.round(hd) % 360).padStart(3, '0') + '°', hx, hy + 36);
    /* the attitude */
    const ax = 1050, ay = 260, ar = 140, roll = (s.roll || 0) * D, pitch = (s.pitch || 0);
    x.fillStyle = '#9fb3c2'; x.font = '17px Menlo, monospace'; x.textAlign = 'center'; x.fillText('ATTITUDE', ax, ay - ar - 22);
    x.save(); x.beginPath(); x.arc(ax, ay, ar, 0, 6.3); x.clip(); x.translate(ax, ay); x.rotate(-roll); const py = pitch * 5;
    x.fillStyle = '#2f78b4'; x.fillRect(-ar * 2, -ar * 2 + py, ar * 4, ar * 2); x.fillStyle = '#7a5228'; x.fillRect(-ar * 2, py, ar * 4, ar * 2);
    x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(-ar * 2, py); x.lineTo(ar * 2, py); x.stroke();
    x.lineWidth = 2; x.font = '14px Menlo, monospace'; x.fillStyle = '#ffffff'; for (const p of [-20, -10, 10, 20]) { const yy = py - p * 5, l = Math.abs(p) === 10 ? 40 : 60; x.beginPath(); x.moveTo(-l, yy); x.lineTo(l, yy); x.stroke(); x.fillText(String(Math.abs(p)), l + 18, yy); }
    x.restore(); x.strokeStyle = '#d4af50'; x.lineWidth = 5; x.beginPath(); x.arc(ax, ay, ar, 0, 6.3); x.stroke();
    x.save(); x.translate(ax, ay); x.rotate(-roll); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, -ar + 4); x.lineTo(-9, -ar + 22); x.lineTo(9, -ar + 22); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = '#ffb84a'; x.lineWidth = 7; x.beginPath(); x.moveTo(ax - 76, ay); x.lineTo(ax - 24, ay); x.moveTo(ax + 24, ay); x.lineTo(ax + 76, ay); x.stroke(); x.fillStyle = '#ffb84a'; x.beginPath(); x.arc(ax, ay, 7, 0, 6.3); x.fill();
    x.fillStyle = '#f2efe6'; x.font = 'bold 20px Menlo, monospace'; x.fillText('PITCH ' + (pitch >= 0 ? '+' : '') + pitch.toFixed(1) + '°    ROLL ' + Math.abs(s.roll || 0).toFixed(0) + '° ' + ((s.roll || 0) >= 0 ? 'R' : 'L'), ax, ay + ar + 30);
    /* engines and water */
    x.fillStyle = '#ffb84a'; x.font = 'bold 22px Menlo, monospace'; x.fillText('ENGINES ' + Math.round((s.thr || 0) * 100) + '%', ax, 520); x.fillStyle = '#8fe6a0'; x.font = '19px Menlo, monospace'; x.fillText('WATER ' + Math.round((s.water || 0) * 100) + '%   ·   HULL OK', ax, 554);
    x.fillStyle = '#7fe6ff'; x.font = 'bold 18px Menlo, monospace'; x.textAlign = 'left'; x.fillText(s.site && s.mode === 'orbit' ? 'THE BRIEFING FOR ' + s.site.name.split(' ·')[0].toUpperCase() + ' IS OPEN ON THE BRIEFING DECK' : 'ESCAPE PODS: 16 READY   ·   ' + (s.mode === 'tour' ? 'CDR VANCE HAS HER ON THE TOUR' : 'THE FLIGHT DECK HAS THE CONN'), 24, H - 24);
    x.restore(); }
  function monitor(wm = 2.4) { const c = document.createElement('canvas'); c.width = 1280; c.height = 768; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.Group(), hm = wm * .6, bez = new THREE.Mesh(new THREE.BoxGeometry(wm + .12, hm + .12, .08), new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: .6, roughness: .4 })); bez.position.z = .04; g.add(bez);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); scr.position.z = .085; g.add(scr);
    let last = -1e9; g.tick = (now = performance.now()) => { if (now - last < 500) return; last = now; draw(c.getContext('2d'), 1280, 768, state()); t.needsUpdate = true; }; g.tick(); return g; }
  function pod(n = 1) { const g = new THREE.Group(), W = 1.7, H = 2.6;
    const hz = document.createElement('canvas'); hz.width = 256; hz.height = 256; { const x = hz.getContext('2d'); x.fillStyle = '#d9a623'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#141416'; x.lineWidth = 34; for (let k = -256; k < 512; k += 96) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k - 256, 256); x.stroke(); } }
    const hzT = new THREE.CanvasTexture(hz); hzT.colorSpace = THREE.SRGBColorSpace; hzT.wrapS = hzT.wrapT = THREE.RepeatWrapping;
    const frameM = new THREE.MeshStandardMaterial({ map: hzT, roughness: .5, metalness: .2 }), dark = new THREE.MeshStandardMaterial({ color: 0x23272e, metalness: .5, roughness: .5 }), white = new THREE.MeshStandardMaterial({ color: 0xe6e9ec, metalness: .25, roughness: .3 });
    const bay = new THREE.Mesh(new THREE.BoxGeometry(W, H, .04), dark); bay.position.set(0, H / 2, .02); g.add(bay);
    for (const [x, y, w, h] of [[-W / 2 + .07, H / 2, .14, H], [W / 2 - .07, H / 2, .14, H], [0, H - .07, W, .14], [0, .07, W, .14]]) { const t = hzT.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w, h) / .5, 1); if (h > w) t.rotation = Math.PI / 2;
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .1), new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .2 })); f.position.set(x, y, .05); g.add(f); }
    /* the hatch: a white capsule shape with a porthole, the number, a READY light and the red PULL handle */
    const sh = new THREE.Shape(), hw = .52, hh = 1.0, r = .5; sh.moveTo(-hw, -hh + r); sh.absarc(0, -hh + r, hw, Math.PI, 0, false); sh.lineTo(hw, hh - r); sh.absarc(0, hh - r, hw, 0, Math.PI, false); sh.closePath();
    const hatch = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 24 }), white); hatch.position.set(0, 1.25, .06); g.add(hatch);
    const port = new THREE.Mesh(new THREE.CircleGeometry(.2, 28), new THREE.MeshStandardMaterial({ color: 0x1d4a66, metalness: .4, roughness: .1, emissive: 0x0a2232 })); port.position.set(0, 1.78, .175); g.add(port);
    const prim = new THREE.Mesh(new THREE.TorusGeometry(.21, .03, 8, 28), new THREE.MeshStandardMaterial({ color: 0xb0b6bd, metalness: .9, roughness: .25 })); prim.position.set(0, 1.78, .175); g.add(prim);
    const lab = document.createElement('canvas'); lab.width = 256; lab.height = 64; { const x = lab.getContext('2d'); x.fillStyle = '#ff6a00'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#141416'; x.font = 'bold 40px Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POD ' + n, 128, 34); }
    const lt = new THREE.CanvasTexture(lab); lt.colorSpace = THREE.SRGBColorSpace; const lp = new THREE.Mesh(new THREE.PlaneGeometry(.5, .125), new THREE.MeshBasicMaterial({ map: lt })); lp.position.set(0, 1.42, .175); g.add(lp);
    const ready = new THREE.Mesh(new THREE.CircleGeometry(.045, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, .7), toneMapped: false })); ready.position.set(-.3, 1.05, .175); g.add(ready);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(.08, .32, .07), new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: .4, metalness: .2, emissive: 0x300000 })); pull.position.set(.34, 1.0, .21); g.add(pull);
    /* the sign over it, lit, and the arrow on the floor */
    const sg = document.createElement('canvas'); sg.width = 512; sg.height = 96; { const x = sg.getContext('2d'); x.fillStyle = '#121418'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#ff6e5a'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
      x.fillStyle = '#fff2ea'; x.font = 'bold 38px Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ESCAPE POD · 4 CREW', 256, 50); }
    const st = new THREE.CanvasTexture(sg); st.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .32), new THREE.MeshBasicMaterial({ map: st, toneMapped: false, color: new THREE.Color(1.2, 1.2, 1.2) })); sp.position.set(0, H + .26, .06); g.add(sp);
    const ar = new THREE.Shape(); ar.moveTo(-.18, 0); ar.lineTo(.18, 0); ar.lineTo(.18, .5); ar.lineTo(.36, .5); ar.lineTo(0, .9); ar.lineTo(-.36, .5); ar.lineTo(-.18, .5); ar.closePath();
    const am = new THREE.Mesh(new THREE.ShapeGeometry(ar), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.6, .5), toneMapped: false, transparent: true, opacity: .7, depthWrite: false })); am.rotation.x = -Math.PI / 2; am.position.set(0, .012, 1.35); g.add(am);
    g.userData.pod = n; return g; }
  return { state, write, monitor, pod, below, tourAt, TOUR };
})();
