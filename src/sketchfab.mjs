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
       node src/sketchfab.mjs --local in.glb out.glb [tris] [tex]   slim a file on disk (testing, no token)
*/
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, flatten, join, meshopt, getBounds } from '@gltf-transform/functions';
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
async function slim(doc, budget, tex) {
  const before = tris(doc);
  const root = doc.getRoot();
  root.listAnimations().forEach(a => a.dispose());
  root.listCameras().forEach(c => c.dispose());
  for (const n of root.listNodes()) { if (n.getExtension('KHR_lights_punctual')) n.setExtension('KHR_lights_punctual', null); }
  root.listSkins().forEach(s => s.dispose());
  /* lines and points (scan debris, helpers) are no use from the air */
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) if (p.getMode() !== 4) p.dispose();
  await doc.transform(dedup(), prune(), flatten(), join({ keepNamed: false }), weld({}));

  /* simplify toward the budget, loosening the allowed error until it gets there (scans often need it) */
  for (const error of [0.002, 0.01, 0.03, 0.08]) {
    const now = tris(doc); if (now <= budget * 1.05) break;
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.002, budget / now), error }));
  }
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
  const r = await slim(doc, e.maxTris || budgetDefault, e.tex || DEF_TEX);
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
  const [, a, b, t, x] = argv; const doc = await io.read(a);
  const r = await slim(doc, +t || DEF_TRIS, +x || DEF_TEX); fs.writeFileSync(b, await io.writeBinary(doc));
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
