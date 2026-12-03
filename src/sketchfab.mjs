#!/usr/bin/env node
/*
REPO: moon-racer/src/sketchfab.mjs
THE STRUCTURES — 3D models from Sketchfab, for cockpit.html (30 Nov 2026).

models.json lists the structures we want on the scanned ground: for each, the Sketchfab model (uid), the site, where it
stands (lat, lon), which way it faces (heading), how big it really is (span, or scale) and how it sits on the ground.
This script, run by .github/workflows/sketchfab.yml (it needs the SKETCHFAB_TOKEN secret, so it runs in Actions, never
in a page), does the rest for every entry that has not been fetched yet:

  1. asks Sketchfab for the model's record and checks its licence. Only CC0, CC BY and CC BY-SA are taken: we change
     the model (slimming is an adaptation), so ND is out, and Ingram Manor is a business, so NC is out. Anything else
     is marked "refused" with the reason, and nothing is downloaded.
  2. downloads it (glb when offered, else the glTF zip) with the token.
  3. slims it for the 2014 iMac: welds and simplifies the mesh to the triangle budget (meshoptimizer), shrinks the
     pictures (base colour to `tex`, other maps to half that, JPEG unless they need transparency), drops cameras,
     lights and animation, and packs the geometry with meshopt (three.js decodes it with MeshoptDecoder).
  4. writes models/<site>/<id>.glb and fills in the entry: file, kb, tris, bbox, and the credit — title, author,
     licence and links, as the licence requires — then rewrites models/CREDITS.md from every entry.

Placing them is the page's job: it scales by span/scale, turns by heading and seats them on the site's height map.

Run:   node src/sketchfab.mjs                 every entry still to fetch
       node src/sketchfab.mjs giza athens     only those sites (or model ids)
       node src/sketchfab.mjs --force rome    fetch again even if done
       node src/sketchfab.mjs --local in.glb out.glb [tris] [tex] [clip-json|-] [--bake]   slim a file on disk (no token)
*/
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, flatten, join, meshopt, getBounds, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const API = 'https://api.sketchfab.com/v3';
const UA = 'MoonRacerBot/1.0 (ianingram.github.io/moon-racer; ingram.manor@gmail.com)';

/* ==== the budget. A site shows a handful of these at once over its scanned ground, on a 2014 iMac: */
const DEF_TRIS = 60000;    // triangles per model after simplifying
const DEF_TEX = 1024;      // largest side of the base-colour picture (other maps get half)
const JPEG_Q = 82;

const ALLOWED = new Set(['cc0', 'by', 'by-sa']);

/* ---- small helpers */
const log = (...a) => console.log('[sketchfab]', ...a);
async function getJSON(url, token) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, ...(token ? { Authorization: 'Token ' + token } : {}) } });
    if (r.status === 429) { log('  429, waiting'); await new Promise(f => setTimeout(f, 15000 * (k + 1))); continue; }
    if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url.replace(/\?.*/, '')}`);
    return r.json();
  }
  throw new Error('rate limited: ' + url);
}
async function download(url, to) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} downloading the archive`);
  fs.writeFileSync(to, Buffer.from(await r.arrayBuffer()));
  return fs.statSync(to).size;
}
const tris = doc => { let n = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const mode = p.getMode(); if (mode !== 4) continue;
    const idx = p.getIndices(), pos = p.getAttribute('POSITION'); n += (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3; }
  return Math.round(n); };

/* ==== slimming. In place on a glTF-Transform document; returns what it did. */
async function slim(doc, budget, tex, clip, rig, bake) {
  const before = tris(doc);
  const root = doc.getRoot();
  /* a rigged figure (models.json rig: true) keeps its skeleton, its skin and its animations, and is not simplified or
     flattened (both would undo the skinning); only its pictures are shrunk and its geometry packed */
  if (!rig) root.listAnimations().forEach(a => a.dispose());
  root.listCameras().forEach(c => c.dispose());
  for (const n of root.listNodes()) { if (n.getExtension('KHR_lights_punctual')) n.setExtension('KHR_lights_punctual', null); }
  if (!rig) root.listSkins().forEach(s => s.dispose());
  /* lines and points (scan debris, helpers) are no use from the air */
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) if (p.getMode() !== 4) p.dispose();
  await doc.transform(dedup(), prune(), ...(rig ? [] : [flatten(), join({ keepNamed: false })]));
  /* a photogrammetry scan (models.json bake: "colors"): its picture is a mosaic of thousands of little patches, and
     cutting the mesh hard tears the patches apart (the picture comes out shattered). So the picture is painted onto
     the vertices first, the vertices that sit at the same place are joined, the picture is dropped, and the mesh is
     simplified with its colours: plainer, but whole. (3 Dec 2026, for Göbekli Tepe) */
  if (bake === 'colors' && !rig) await bakeColors(doc); else await doc.transform(weld({}));

  if (!rig) trimOutliers(doc, clip);
  /* simplify toward the budget, loosening the allowed error until it gets there (scans often need it) */
  for (const error of [0.002, 0.01, 0.03, 0.08]) {
    const now = tris(doc); if (rig || now <= budget * 1.05) break;
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.002, budget / now), error }));
  }
  /* still over (many loose pieces, or seams everywhere): the sloppy simplifier, which ignores the mesh's topology */
  if (!rig && tris(doc) > budget * 1.1) sloppy(doc, budget);
  await doc.transform(prune());

  /* the pictures: which slot each texture fills, and whether it needs its alpha */
  const role = new Map();   // texture → { base, alpha }
  for (const mat of root.listMaterials()) {
    const blend = mat.getAlphaMode() !== 'OPAQUE';
    const mark = (t, base) => { if (!t) return; const r = role.get(t) || { base: false, alpha: false }; r.base ||= base; r.alpha ||= base && blend; role.set(t, r); };
    mark(mat.getBaseColorTexture(), true); mark(mat.getEmissiveTexture(), true);
    mark(mat.getNormalTexture(), false); mark(mat.getOcclusionTexture(), false); mark(mat.getMetallicRoughnessTexture(), false);
  }
  let texBytes = 0;
  for (const t of root.listTextures()) {
    const r = role.get(t) || { base: false, alpha: false }, side = r.base ? tex : Math.max(256, tex / 2);
    const img = t.getImage(); if (!img) continue;
    let s = sharp(Buffer.from(img)).resize(side, side, { fit: 'inside', withoutEnlargement: true });
    let out, mime;
    if (r.alpha) { out = await s.png({ compressionLevel: 9, palette: false }).toBuffer(); mime = 'image/png'; }
    else { out = await s.flatten({ background: '#808080' }).jpeg({ quality: JPEG_Q, mozjpeg: true }).toBuffer(); mime = 'image/jpeg'; }
    t.setImage(new Uint8Array(out)).setMimeType(mime).setURI('');
    texBytes += out.length;
  }
  /* meshopt: quantised, reordered, compressed geometry */
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const b = getBounds(root.listScenes()[0]);
  return { before, tris: tris(doc), textures: root.listTextures().length, texKB: Math.round(texBytes / 1024),
    bbox: [b.min.map(v => +v.toFixed(3)), b.max.map(v => +v.toFixed(3))] };
}

async function bakeColors(doc) {
  const root = doc.getRoot(), toLin = c => Math.pow(c / 255, 2.2), pics = new Map();
  const pic = async t => { if (pics.has(t)) return pics.get(t); const { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); const p = { data, w: info.width, h: info.height }; pics.set(t, p); return p; };
  let n = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), mat = p.getMaterial(), idx = p.getIndices(); if (!pos || !idx) continue;
    const tx = mat && mat.getBaseColorTexture(), f = mat ? mat.getBaseColorFactor() : [1, 1, 1, 1], N = pos.getCount();
    const P = new Float32Array(N * 3), I = idx.getArray(), C = new Float32Array(N * 3), e = [0, 0], q = [0, 0, 0];
    for (let i = 0; i < N; i++) { pos.getElement(i, q); P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; }   /* read through any quantisation */
    if (tx && uv) { const im = await pic(tx);
      for (let i = 0; i < N; i++) { uv.getElement(i, e); let u = e[0] % 1, v = e[1] % 1; if (u < 0) u += 1; if (v < 0) v += 1;
        const x = Math.min(im.w - 1, Math.floor(u * im.w)), y = Math.min(im.h - 1, Math.floor(v * im.h)), k = (y * im.w + x) * 3;
        C[i * 3] = toLin(im.data[k]) * f[0]; C[i * 3 + 1] = toLin(im.data[k + 1]) * f[1]; C[i * 3 + 2] = toLin(im.data[k + 2]) * f[2]; } }
    else for (let i = 0; i < N; i++) { C[i * 3] = f[0]; C[i * 3 + 1] = f[1]; C[i * 3 + 2] = f[2]; }
    /* join the vertices that share a place (a seam between patches is two vertices at one point), averaging colour */
    const key = new Map(), remap = new Uint32Array(N), outP = [], outC = [], cnt = [];
    for (let i = 0; i < N; i++) { const k = Math.round(P[i * 3] * 1000) + ',' + Math.round(P[i * 3 + 1] * 1000) + ',' + Math.round(P[i * 3 + 2] * 1000); let j = key.get(k);
      if (j === undefined) { j = cnt.length; key.set(k, j); outP.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); outC.push(0, 0, 0); cnt.push(0); }
      outC[j * 3] += C[i * 3]; outC[j * 3 + 1] += C[i * 3 + 1]; outC[j * 3 + 2] += C[i * 3 + 2]; cnt[j]++; remap[i] = j; }
    for (let j = 0; j < cnt.length; j++) for (let a = 0; a < 3; a++) outC[j * 3 + a] /= cnt[j];
    const outI = []; for (let t = 0; t < I.length; t += 3) { const a = remap[I[t]], b = remap[I[t + 1]], c = remap[I[t + 2]]; if (a !== b && b !== c && a !== c) outI.push(a, b, c); }
    for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null);
    pos.setNormalized(false).setArray(new Float32Array(outP));
    { const Nn = new Float32Array(outP.length);   /* smooth normals over the joined mesh */
      for (let t = 0; t < outI.length; t += 3) { const a = outI[t] * 3, b = outI[t + 1] * 3, c = outI[t + 2] * 3, ux = outP[b] - outP[a], uy = outP[b + 1] - outP[a + 1], uz = outP[b + 2] - outP[a + 2], vx = outP[c] - outP[a], vy = outP[c + 1] - outP[a + 1], vz = outP[c + 2] - outP[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { Nn[k] += nx; Nn[k + 1] += ny; Nn[k + 2] += nz; } }
      for (let k = 0; k < Nn.length; k += 3) { const l = Math.hypot(Nn[k], Nn[k + 1], Nn[k + 2]) || 1; Nn[k] /= l; Nn[k + 1] /= l; Nn[k + 2] /= l; }
      p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(Nn).setBuffer(pos.getBuffer())); }
    p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(outC)).setBuffer(pos.getBuffer()));
    idx.setArray(cnt.length > 65535 ? new Uint32Array(outI) : new Uint16Array(outI)); n += N - cnt.length;
    if (mat) { mat.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(.95); }
  }
  await doc.transform(prune());
  log(`  baked the picture onto the vertices (${n} seam vertices joined)`);
}
/* Stray vertices far from the model (a modelling slip: the VAB's roof had one 4 km out) would wreck its size and
   scaling. Anything farther than four times the model's size (the widest middle-90% span of its vertices) beyond
   that middle is dropped, with its triangles; or, given `clip` [[x,y,z],[x,y,z]] in the model's own units (set by
   hand in models.json after a look), anything outside that box. Assumes the scene is flattened (node transforms are plain), which slim() has done. */
function trimOutliers(doc, clip) {
  const prims = []; for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue;
    const M = n.getWorldMatrix(); for (const p of m.listPrimitives()) if (p.getIndices() && p.getAttribute('POSITION')) prims.push([p, M]); }
  const xs = [[], [], []], world = (P, M, i, o) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    o[0] = M[0] * x + M[4] * y + M[8] * z + M[12]; o[1] = M[1] * x + M[5] * y + M[9] * z + M[13]; o[2] = M[2] * x + M[6] * y + M[10] * z + M[14]; return o; };
  const v = [0, 0, 0];
  for (const [p, M] of prims) { const P = p.getAttribute('POSITION').getArray(), n = P.length / 3, step = Math.max(1, Math.floor(n / 20000));
    for (let i = 0; i < n; i += step) { world(P, M, i, v); for (let a = 0; a < 3; a++) xs[a].push(v[a]); } }
  if (!xs[0].length) return;
  const q = xs.map(a => { a.sort((p, q) => p - q); return [a[Math.floor(a.length * .05)], a[Math.floor(a.length * .95)]]; });
  const e = Math.max(...q.map(([lo, hi]) => hi - lo), 1e-6);
  const lim = clip ? clip[0].map((lo, a) => [lo, clip[1][a]]) : q.map(([lo, hi]) => [lo - 4 * e, hi + 4 * e]);
  let cut = 0;
  for (const [p, M] of prims) { const P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray(), out = [];
    const ok = i => { world(P, M, i, v); return v.every((c, a) => c >= lim[a][0] && c <= lim[a][1]); };
    const good = new Uint8Array(P.length / 3); for (let i = 0; i < good.length; i++) good[i] = ok(i) ? 1 : 0;
    for (let t = 0; t < I.length; t += 3) if (good[I[t]] && good[I[t + 1]] && good[I[t + 2]]) out.push(I[t], I[t + 1], I[t + 2]); else cut++;
    if (out.length !== I.length) { p.getIndices().setArray(P.length / 3 > 65535 ? new Uint32Array(out) : new Uint16Array(out)); compactPrimitive(p); } }
  if (cut) log(`  trimmed ${cut} stray triangles`);
}
/* the sloppy simplifier on every primitive, each cut in proportion so the whole meets the budget */
function sloppy(doc, budget) {
  const k = budget / tris(doc);
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const idx = p.getIndices(), pos = p.getAttribute('POSITION'); if (!idx || !pos || p.getMode() !== 4) continue;
    const I = idx.getArray(), target = Math.max(3, Math.floor(I.length * k / 3) * 3); if (target >= I.length) continue;
    const P = pos.getArray() instanceof Float32Array ? pos.getArray() : Float32Array.from(pos.getArray());
    const [out] = MeshoptSimplifier.simplifySloppy(I instanceof Uint32Array ? I : Uint32Array.from(I), P, 3, null, target, 0.02);   // meshoptimizer 1.x: (indices, positions, stride, lock, target, error)
    idx.setArray(pos.getCount() > 65535 ? out : Uint16Array.from(out));
  }
  log(`  sloppy simplify → ${tris(doc)} triangles`);
}
async function makeIO() {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
}

/* ==== one entry: check, fetch, slim, credit */
async function fetchModel(io, e, token, budgetDefault) {
  const info = await getJSON(`${API}/models/${e.uid}`);
  const lic = info.license || {}, slug = (lic.slug || '').toLowerCase();
  const credit = {
    title: info.name, author: (info.user && (info.user.displayName || info.user.username)) || 'unknown',
    authorUrl: info.user && info.user.profileUrl, url: info.viewerUrl || `https://sketchfab.com/3d-models/${e.uid}`,
    licence: slug === 'cc0' ? 'CC0 1.0' : slug ? 'CC ' + slug.toUpperCase() + ((/\/(\d\.\d)\/?$/.exec(lic.url || '') || [])[1] ? ' ' + /\/(\d\.\d)\/?$/.exec(lic.url)[1] : '') : (lic.label || 'unknown'),
    licenceUrl: lic.url ? lic.url.replace(/^http:/, 'https:') : null, changes: 'simplified and recompressed for Moon Racer',
  };
  e.credit = credit;
  if (!ALLOWED.has(slug)) { e.status = `refused: licence ${slug || 'unknown'} (only CC0, CC BY, CC BY-SA)`; return; }
  if (info.isDownloadable === false) { e.status = 'refused: not downloadable'; return; }

  const dl = await getJSON(`${API}/models/${e.uid}/download`, token);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sf-'));
  let src;
  if (dl.glb && dl.glb.url) { src = path.join(tmp, 'model.glb'); log(`  glb ${(await download(dl.glb.url, src) / 1048576).toFixed(1)} MB`); }
  else if (dl.gltf && dl.gltf.url) {
    const z = path.join(tmp, 'model.zip'); log(`  gltf zip ${(await download(dl.gltf.url, z) / 1048576).toFixed(1)} MB`);
    execFileSync('unzip', ['-q', '-o', z, '-d', path.join(tmp, 'x')]);
    const find = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name);
      if (f.isDirectory()) { const r = find(p); if (r) return r; } else if (/\.gltf$/i.test(f.name)) return p; } };
    src = find(path.join(tmp, 'x')); if (!src) throw new Error('no .gltf in the archive');
  } else throw new Error('no glTF download offered');

  const doc = await io.read(src);
  const r = await slim(doc, e.maxTris || budgetDefault, e.tex || DEF_TEX, e.clip, e.rig, e.bake);
  const rel = `models/${e.site}/${e.id.replace(new RegExp('^' + e.site + '-'), '')}.glb`;
  fs.mkdirSync(path.join(ROOT, path.dirname(rel)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel), await io.writeBinary(doc));
  fs.rmSync(tmp, { recursive: true, force: true });
  Object.assign(e, { file: rel, kb: Math.round(fs.statSync(path.join(ROOT, rel)).size / 1024),
    triangles: r.tris, from: r.before, bbox: r.bbox, fetched: new Date().toISOString().slice(0, 10), status: 'ok' });
  log(`  ${rel}: ${r.before} → ${r.tris} triangles, ${r.textures} pictures (${r.texKB} KB), ${e.kb} KB`);
}

function writeCredits(list) {
  const L = ['# Moon Racer — 3D structures', '',
    'Models from [Sketchfab](https://sketchfab.com), used under their Creative Commons licences. Each was simplified and recompressed for Moon Racer (src/sketchfab.mjs); placement on the ground is ours. Listed by site.', ''];
  let site = '';
  for (const e of list.filter(m => m.status === 'ok' && m.credit).sort((a, b) => a.site.localeCompare(b.site))) {
    if (e.site !== site) { site = e.site; L.push(`## ${site}`, ''); }
    const c = e.credit;
    L.push(`- **${e.name}** — "[${c.title}](${c.url})" by [${c.author}](${c.authorUrl || c.url}), ${c.licenceUrl ? `[${c.licence}](${c.licenceUrl})` : c.licence}; ${c.changes}. File: \`${e.file}\``);
  }
  fs.mkdirSync(path.join(ROOT, 'models'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'models', 'CREDITS.md'), L.join('\n') + '\n');
}

/* ==== main */
const argv = process.argv.slice(2);
const io = await makeIO();
if (argv[0] === '--local') {
  const [, a, b, t, x, c] = argv; const doc = await io.read(a);
  const r = await slim(doc, +t || DEF_TRIS, +x || DEF_TEX, c && c !== '-' ? JSON.parse(c) : null, false, argv.includes('--bake') ? 'colors' : null); fs.writeFileSync(b, await io.writeBinary(doc));
  log(JSON.stringify(r), Math.round(fs.statSync(b).size / 1024) + ' KB'); process.exit(0);
}
const force = argv.includes('--force'), want = argv.filter(a => a !== '--force');
const token = process.env.SKETCHFAB_TOKEN;
if (!token) { console.error('SKETCHFAB_TOKEN is not set (it lives in the repo secrets; run this from the workflow).'); process.exit(1); }
const file = path.join(ROOT, 'models.json'), J = JSON.parse(fs.readFileSync(file, 'utf8'));
let done = 0, failed = 0;
for (const e of J.models) {
  if (want.length && !want.includes(e.site) && !want.includes(e.id)) continue;
  const have = e.status === 'ok' && e.file && e.uid === e.fetchedUid && fs.existsSync(path.join(ROOT, e.file));
  if (have && !force) continue;
  if (!force && /^refused/.test(e.status || '') && e.uid === e.fetchedUid) continue;
  log(`${e.id}  (${e.uid})`);
  try { await fetchModel(io, e, token, J.budget?.tris || DEF_TRIS); e.fetchedUid = e.uid; if (e.status === 'ok') done++; else log('  ' + e.status); }
  catch (err) { e.status = 'failed: ' + err.message; failed++; log('  ' + e.status); }
  fs.writeFileSync(file, JSON.stringify(J, null, 1) + '\n');   // after every model, so a later failure keeps the earlier work
}
writeCredits(J.models);
fs.writeFileSync(file, JSON.stringify(J, null, 1) + '\n');
log(`${done} fetched, ${failed} failed`);
if (failed && !done) process.exit(1);
