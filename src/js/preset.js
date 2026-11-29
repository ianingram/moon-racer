/* ============================================================ the light
   Four skies for the race, each a time of day and a painting: the light on
   everything follows the one chosen — the sun's place and colour, the warmth
   of the ground, the colours of the clouds, the haze. The painting itself
   (cape-sky-<key>.jpg beside this page) is the far sky, from the horizon up;
   until it is there the sky is drawn plain in the same colours. */
const SKY_PRESETS = {
  afternoon: { name: 'Afternoon',      elev: 38, az: 216, sun: 0xfff2dc, sunI: 1.7, hemi: 0.75, tint: [1, 1, 1],          lit: [1.0, 0.985, 0.96], shade: [0.46, 0.51, 0.60], sky: 0x9cc6de, fog: 0xb9d2de },
  gold:      { name: 'Turner · gold',   elev: 13, az: 248, sun: 0xffd08a, sunI: 1.5, hemi: 0.6,  tint: [0.98, 0.86, 0.68], lit: [1.0, 0.86, 0.6],   shade: [0.47, 0.43, 0.5],  sky: 0xe4c59a, fog: 0xe8cfa6 },
  sunset:    { name: 'Sunset',          elev: 3,  az: 245, sun: 0xff9250, sunI: 1.2, hemi: 0.45, tint: [0.78, 0.6, 0.5],   lit: [1.0, 0.62, 0.42],  shade: [0.33, 0.3, 0.42],  sky: 0xe8a07a, fog: 0xd69a80 },
  dusk:      { name: 'Parrish · dusk',  elev: 1,  az: 250, sun: 0xffb27a, sunI: 0.8, hemi: 0.4,  tint: [0.5, 0.52, 0.66],  lit: [1.0, 0.72, 0.55],  shade: [0.24, 0.27, 0.45], sky: 0x4a6cb0, fog: 0x7a86b4 }
};
const SKY_KEY = (() => { const q = new URLSearchParams(location.search).get('sky'); if (SKY_PRESETS[q]) return q;
  try { const s = localStorage.getItem('moonracer.cape.sky'); if (SKY_PRESETS[s]) return s; } catch (e) {} return 'afternoon'; })();
const PRESET = SKY_PRESETS[SKY_KEY];
const SUN_DIR = (() => { const e = PRESET.elev * Math.PI / 180, a = PRESET.az * Math.PI / 180;   // azimuth clockwise from north; north is −z
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize(); })();
console.log('[moon-racer] sky: ' + PRESET.name);
