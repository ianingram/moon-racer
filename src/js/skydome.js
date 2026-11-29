/* ---- the far sky: the painting, from the horizon up, round the whole compass. It hangs at infinity, so it is right
   wherever you are on the ring; it slides down as you climb, so its horizon stays on the real one (15 km up the
   horizon is 4° below level); its painted sun is turned to where the scene's sun is; and as the air thins it gives
   way to the black of space. Without the painting, the same colours plainly. */
SKY.set(PRESET.fog);
sun.color.set(PRESET.sun); sun.intensity = PRESET.sunI; sun.position.copy(SUN_DIR).multiplyScalar(6000);
scene.traverse(o => { if (o.isHemisphereLight) o.intensity = PRESET.hemi; });
const domeU = { pano: { value: null }, panoOn: { value: 0 }, rot: { value: 0 }, dip: { value: 0 }, top: { value: 0.82 }, hz: { value: 0.1 },
  zen: { value: new THREE.Color(PRESET.sky).multiplyScalar(0.72) }, hor: { value: new THREE.Color(PRESET.fog) }, space: { value: 0 },
  sunDir: { value: SUN_DIR }, sunCol: { value: new THREE.Color(PRESET.sun) }, spaceCol: { value: SPACE } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(40000, 48, 24), new THREE.ShaderMaterial({ uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D pano; uniform float panoOn, rot, dip, top, hz, space; uniform vec3 zen, hor, sunDir, sunCol, spaceCol; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)) + dip;
      vec3 c = mix(hor, zen, pow(clamp(el / 1.4, 0.0, 1.0), 0.55));
      float s = max(dot(d, normalize(sunDir)), 0.0);
      c += sunCol * (pow(s, 600.0) * 4.0 + pow(s, 30.0) * 0.25) * (1.0 - panoOn);          // the sun, when nothing is painted
      if (panoOn > 0.5) {
        float u = fract(atan(d.x, -d.z) / 6.2831853 + rot), v = hz + el / top * (1.0 - hz);
        vec3 p = texture2D(pano, vec2(u, clamp(v, hz + 0.004, 0.996))).rgb;
        c = mix(p, c, smoothstep(0.93, 1.0, v));                                           // over the painting's top, its own zenith
        c = mix(c, hor, smoothstep(hz + 0.01, hz - 0.03, v));                              // under its horizon, the haze
      }
      gl_FragColor = vec4(mix(c, spaceCol, space), 1.0);
      #include <colorspace_fragment>
    }` }));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
/* the painting, if it is there: three takes round the compass, joined; its sun in the first, a sixth of the way along */
(async () => {
  try {
    const im = await loadImg('cape-sky-' + SKY_KEY + '.jpg');
    const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
    domeU.pano.value = t; domeU.panoOn.value = 1; domeU.rot.value = 1 / 6 - PRESET.az / 360;
    domeU.top.value = im.height * (1 - domeU.hz.value) * 2 * Math.PI / im.width;   // the painting's own angle above the horizon, from its shape (360° across)
    /* the haze takes the painting's own horizon colour, the zenith its top */
    const c = document.createElement('canvas'), W = 256, H = Math.round(256 * im.height / im.width); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
    const avg = row => { const d = x.getImageData(0, Math.max(0, Math.min(H - 1, row)), W, 1).data; let r = 0, g = 0, b = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
      return new THREE.Color().setRGB(r / W / 255, g / W / 255, b / W / 255, THREE.SRGBColorSpace); };
    const hzRow = Math.round(H * (1 - domeU.hz.value) - 2);
    SKY.copy(avg(hzRow)); domeU.hor.value.copy(SKY); domeU.zen.value.copy(avg(2));
    console.log('[moon-racer] the painted sky: ' + 'cape-sky-' + SKY_KEY + '.jpg');
  } catch (e) { console.log('[moon-racer] no painted sky for ' + PRESET.name + ' yet — the plain sky'); }
})();
function domeStep(alt) {
  dome.position.copy(camera.position);
  domeU.dip.value = Math.sqrt(2 * Math.max(0, alt) * M_PER_UNIT / 6371000);
  domeU.space.value = Math.min(1, Math.max(0, (alt - 800) / 5200));
}
