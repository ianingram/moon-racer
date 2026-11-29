/* ------------------------------------------------------------- the land
   Flat tiles of the real thing, at sea level, and an 800 km picture under
   them for the far ground. One shader for both: the photograph, with the
   deep sea drawn as one sea (the mosaic's ocean is a patchwork), the sun's
   glint on every water, and the haze. */
const groundU = { sunDir: { value: SUN_DIR }, fogColor: { value: new THREE.Color() }, fogNear: { value: 2600 }, fogFar: { value: 11000 },
  skyCol: { value: new THREE.Color(PRESET.sky) }, time: { value: 0 }, tint: { value: new THREE.Vector3(...PRESET.tint) },
  thBox: { value: new THREE.Vector3(-66 * KM, -38 * KM, 37 * KM) },
  shadowTex: { value: (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })() } };   // the clouds' shadows (see the clouds)   // the theater board (see the theater, below): its north-west corner and a square
function groundMat(map, aux, far, uvBox) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ map: { value: map }, aux: { value: aux }, uvBox: { value: uvBox },
      maskBox: { value: new THREE.Vector4(PACK.mask.e0 * KM, PACK.mask.s0 * KM, (PACK.mask.e1 - PACK.mask.e0) * KM, (PACK.mask.s1 - PACK.mask.s0) * KM) } }, groundU),
    defines: far ? { FAR: 1 } : {},
    vertexShader: `varying vec3 vW; varying vec2 vUv; uniform vec4 uvBox;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv = uvBox.xy + uv * uvBox.zw; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map, aux; uniform vec4 maskBox; uniform vec3 sunDir, fogColor, skyCol; uniform float fogNear, fogFar, time; uniform vec3 thBox, tint; uniform sampler2D shadowTex;
      varying vec3 vW; varying vec2 vUv;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 img = texture2D(map, vUv).rgb;
      #ifdef FAR
        vec3 ax = texture2D(aux, vUv).rgb; float water = ax.b, deep = ax.g;
        float off = step(0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5))); water = max(water, off); deep = max(deep, off);
      #else
        vec2 mu = vec2((vW.x - maskBox.x) / maskBox.z, 1.0 - (vW.z - maskBox.y) / maskBox.w);
        vec3 ax = texture2D(aux, mu).rgb; float water = ax.r, deep = ax.g;
      #endif
        vec2 q = vW.xz * 0.01;
        float n = n2(q * 0.05) * 0.6 + n2(q * 0.4) * 0.4;
        vec3 sea = vec3(0.012, 0.045, 0.10) * (0.85 + 0.3 * n);
        vec3 c = mix(img, sea, deep) * tint;
        vec3 V = normalize(cameraPosition - vW);
        vec2 rip = vec2(n2(q * 6.0 + time * 0.3), n2(q * 6.0 + 17.0 - time * 0.25)) - 0.5;
        vec3 Nw = normalize(vec3(rip.x * 0.18, 1.0, rip.y * 0.18));
        float fres = pow(1.0 - max(dot(V, Nw), 0.0), 5.0);
        c = mix(c, skyCol * 0.55, water * fres * 0.7);
        float sp = pow(max(dot(Nw, normalize(V + sunDir)), 0.0), 220.0) * 2.2 + pow(max(dot(Nw, normalize(V + sunDir)), 0.0), 30.0) * 0.12;
        c += vec3(1.0, 0.95, 0.85) * sp * water;
        vec2 su = (vW.xz - thBox.xy) / (thBox.z * 8.0);
        c *= 1.0 - 0.45 * texture2D(shadowTex, su).r * step(0.0, su.x) * step(su.x, 1.0) * step(0.0, su.y) * step(su.y, 1.0);   // under a cloud
        float d = length(cameraPosition - vW);
        c = mix(c, fogColor, smoothstep(fogNear, fogFar, d));
        /* THE THEATER BOARD, drawn over the ground like a HUD: its squares in gold, strongest from high up; the eighths of a
           square, fine, when you are low; the board's own edge brightest. Off the board, nothing. */
        vec2 tc = (vW.xz - thBox.xy) / thBox.z;
        float inside = step(0.0, tc.x) * step(tc.x, 8.0) * step(0.0, tc.y) * step(tc.y, 8.0);
        vec2 fw = fwidth(tc), gm = abs(fract(tc - 0.5) - 0.5) / max(fw, 1e-6);
        float major = 1.0 - min(min(gm.x, gm.y) / 1.6, 1.0);
        vec2 tc8 = tc * 8.0, fw8 = fwidth(tc8), gn = abs(fract(tc8 - 0.5) - 0.5) / max(fw8, 1e-6);
        float minor = 1.0 - min(min(gn.x, gn.y), 1.0);
        float edge = 1.0 - min(min(min(abs(tc.x), abs(tc.x - 8.0)) / max(fw.x, 1e-6), min(abs(tc.y), abs(tc.y - 8.0)) / max(fw.y, 1e-6)) / 3.0, 1.0);
        float camH = cameraPosition.y, near = 1.0 - smoothstep(fogFar * 0.6, fogFar * 1.1, d);
        float aMaj = mix(0.3, 0.85, smoothstep(300.0, 3000.0, camH)), aMin = 0.28 * (1.0 - smoothstep(1500.0, 4500.0, camH)) * smoothstep(0.02, 0.2, 1.0 / max(fw8.x * 40.0, 1e-3));
        float line = max(max(major * aMaj, minor * aMin), edge) * near;
        c = mix(c, vec3(1.0, 0.82, 0.42), line * max(inside, edge));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  });
}
const texOf = (img, srgb) => { const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; return t; };
const maskTex = texOf(maskImg, false);
{ /* the far ground: 800 km round the board, a little below the tiles */
  const span = PACK.far.span * KM, g = new THREE.PlaneGeometry(span, span); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, groundMat(texOf(farImg, true), texOf(farAuxImg, false), true, new THREE.Vector4(0, 0, 1, 1)));
  m.position.y = -4; m.renderOrder = -2; scene.add(m);
}
{ /* the tiles over the course, from the atlases */
  const atl = atlasImgs.map(im => texOf(im, true)), TKu = PACK.TK * KM;
  for (const [i, j, a, col, row] of PACK.tiles) {
    const [, W, H] = PACK.atlases[a];
    const g = new THREE.PlaneGeometry(TKu, TKu); g.rotateX(-Math.PI / 2);   // uv (0,0) at the south-west corner, as the plane lies
    const box = new THREE.Vector4(col * 1024 / W, 1 - (row + 1) * 1024 / H, 1024 / W, 1024 / H);
    const m = new THREE.Mesh(g, groundMat(atl[a], maskTex, false, box));
    m.position.set((i + 0.5) * TKu, 0, (j + 0.5) * TKu); scene.add(m);
  }
}

/* ------------------------------------------------------------ the board
   The chess board, 15.24 km up, where the race starts and ends: the
   squares, gold lines, and a beacon to come home by. */
const BOARD = new THREE.Group();
{
  const lite = new THREE.MeshBasicMaterial({ color: 0xe9e4d6, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), gold = new THREE.LineBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.7), toneMapped: false });
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 0) { const q = new THREE.Mesh(new THREE.PlaneGeometry(SQ, SQ), lite); q.rotation.x = -Math.PI / 2; q.position.set((c - 3.5) * SQ, 0, (r - 3.5) * SQ); BOARD.add(q); }
  const pts = []; for (let k = 0; k <= 8; k++) { const v = (k - 4) * SQ; pts.push(new THREE.Vector3(-4 * SQ, 0.2, v), new THREE.Vector3(4 * SQ, 0.2, v), new THREE.Vector3(v, 0.2, -4 * SQ), new THREE.Vector3(v, 0.2, 4 * SQ)); }
  BOARD.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gold));
  BOARD.position.set(0, BOARD_Y, 0); scene.add(BOARD);
}
const squareAt = (file, rank8) => new THREE.Vector3((file - 3.5) * SQ, BOARD_Y + 4, (rank8 - 3.5) * SQ);   // rank8: 0 is the 8th rank, Black's side (north)
