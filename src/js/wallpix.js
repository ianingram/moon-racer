/* ==== PICTURES ON THE WALLS (2 Dec 2026): framed and lit pictures for the ship's bare walls, loaded only as you come
   near. One copy in each page that hangs them (drum, hangar, engine-shop): keep the copies the same.
   WALLPIX.pic({ w, h, src, title, line, frame, lamp, poster })   a picture w by h metres, facing +z, its centre at the
        origin: the frame (gold, black or none), a brass light over it, a plaque under it (title, line). src is a list of
        URLs tried in turn. The picture is cut to fill the frame from its middle. poster: { name, sub, credit } paints it
        as a tour poster instead (the photograph above, the name and the line below, on navy).
   WALLPIX.step(pos, d) loads any picture within d metres (28 unless given) of pos that has not loaded.                                    */
const WALLPIX = (() => { const L = [], gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: .85, roughness: .3 }), blackF = new THREE.MeshStandardMaterial({ color: 0x15181d, metalness: .5, roughness: .4 }),
    brass = new THREE.MeshStandardMaterial({ color: 0xb8913e, metalness: .9, roughness: .3 });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const fitText = (x, t, max, px, font) => { let s = px; do { x.font = font.replace('#', s); s--; } while (x.measureText(t).width > max && s > 9); };
  function pic(o) { const g = new THREE.Group(), w = o.w, h = o.h, fm = o.frame === 'black' ? blackF : gold;
    const mat = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: .7, emissive: 0xffffff, emissiveIntensity: 0 }), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); face.position.z = .03; g.add(face);
    if (o.frame !== 'none') { const b = .06, d = .07; for (const [px, py, sw, sh] of [[0, h / 2 + b / 2, w + 2 * b, b], [0, -h / 2 - b / 2, w + 2 * b, b], [-w / 2 - b / 2, 0, b, h], [w / 2 + b / 2, 0, b, h]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, d), fm); m.position.set(px, py, d / 2); g.add(m); }
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), blackF); back.position.z = .01; g.add(back); }
    if (o.lamp !== false) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .26, 6), brass); arm.rotation.x = Math.PI / 2; arm.position.set(0, h / 2 + .16, .14); g.add(arm);
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, Math.min(1.4, w * .55), 10, 1, false, 0, Math.PI), brass); hood.rotation.z = Math.PI / 2; hood.rotation.y = Math.PI / 2; hood.position.set(0, h / 2 + .16, .28); g.add(hood);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.36, w * .53), .03), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.45, 1.15), toneMapped: false })); glow.rotation.x = Math.PI / 2; glow.position.set(0, h / 2 + .13, .28); g.add(glow);
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.05, h * .7), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: .06, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); wash.position.set(0, h * .15, .045); g.add(wash); }
    if (o.title && !o.poster) { const pw = Math.min(1.5, w * .62), pl = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw * .16), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .3, map: tex(512, 82, (x, W, H) => {
        x.fillStyle = '#c9a24a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#5a4614'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, H - 8); x.fillStyle = '#231a06'; x.textAlign = 'center'; x.textBaseline = 'middle';
        fitText(x, o.title, W - 30, 24, 'bold #px Menlo, monospace'); x.fillText(o.title, W / 2, 30); x.fillStyle = '#3b2c08'; fitText(x, o.line || '', W - 30, 15, '#px Menlo, monospace'); x.fillText(o.line || '', W / 2, 60); }) }));
      pl.position.set(0, -h / 2 - .1 - pw * .08, .03); g.add(pl); }
    const P = { g, o, mat, loaded: false }; L.push(P); return g; }
  function load(P) { P.loaded = true; const o = P.o, im = new Image(); im.crossOrigin = 'anonymous'; let k = 0;
    im.onload = () => { let t;
      if (o.poster) { const Wc = 768, Hc = Math.round(768 * o.h / o.w); t = tex(Wc, Hc, (x, W, H) => { x.fillStyle = '#0d1420'; x.fillRect(0, 0, W, H); const ph = H * .7, s = Math.max(W / im.width, ph / im.height);
          x.save(); x.beginPath(); x.rect(0, 0, W, ph); x.clip(); x.drawImage(im, (W - im.width * s) / 2, (ph - im.height * s) / 2, im.width * s, im.height * s); x.restore();
          x.fillStyle = '#d4af50'; x.fillRect(0, ph, W, 6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f2e6c8'; fitText(x, o.poster.name, W - 60, 66, 'bold #px Menlo, monospace'); x.fillText(o.poster.name, W / 2, ph + (H - ph) * .3);
          x.fillStyle = '#d4af50'; fitText(x, o.poster.sub, W - 60, 28, '#px Menlo, monospace'); x.fillText(o.poster.sub, W / 2, ph + (H - ph) * .58); x.fillStyle = '#7d8a99'; fitText(x, o.poster.credit, W - 60, 16, '#px Menlo, monospace'); x.fillText(o.poster.credit, W / 2, H - 22); }); }
      else { t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const ia = im.width / im.height, fa = o.w / o.h; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        if (ia > fa) { t.repeat.set(fa / ia, 1); t.offset.set((1 - fa / ia) / 2, 0); } else { t.repeat.set(1, ia / fa); t.offset.set(0, (1 - ia / fa) / 2); } t.needsUpdate = true; }
      P.mat.map = P.mat.emissiveMap = t; P.mat.color.set(0xffffff); P.mat.emissiveIntensity = o.glow ?? .35; P.mat.needsUpdate = true; };
    im.onerror = () => { if (++k < o.src.length) im.src = o.src[k]; else console.log('[moon-racer] picture not found: ' + o.src[0]); }; im.src = o.src[0]; }
  const _v = new THREE.Vector3();
  function step(pos, d = 28) { for (const P of L) { if (P.loaded) continue; P.g.getWorldPosition(_v); if (_v.distanceTo(pos) < d) load(P); } }
  return { pic, step, list: L };
})();
