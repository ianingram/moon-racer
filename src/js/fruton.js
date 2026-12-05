/* ==== FRUTON, THE SHIP'S DRINK (2 Dec 2026; the three real botanical iced teas added 4 Dec): its machines, one copy in each page that has them
   (drum, hangar, engine-shop, briefing, cockpit). Keep the copies the same.
   FRUTON.machine(kind)  a machine 1.05 m wide, 2.0 m high, 0.82 m deep; its back on the wall at the group's origin,
                         its face to +z. kind: the sparkling six — orange, kiwi, melon, mango, blackberry,
                         cucumber-lemonade — and the three real Frütons, kiwi-gt, manor-mellon, mango-mojito, which are
                         botanical iced tea and wear the printed label (see teaArt). Nine in all, and every machine
                         lists them all. The big lit
                         picture is the painting studio/fruton-<kind>.jpg with the name and ALL NATURAL over it (a
                         canvas glass of it until the painting loads); the selection column; the can tray; a pool of
                         its colour on the deck.
   FRUTON.bin()          a chrome bin for the empties, standing on the origin.
   FRUTON.bottle(kind)   the Früton bottle on its own (0.3 m), its drink showing through the glass, a gold cap.
   FRUTON.vend(g, done)  the machine g sells one (3 Dec): its column lights, a clunk as the bottle drops into the tray,
                         it comes up out of the tray, the cap pops and it fizzes; done(kind, name) when it is yours, or
                         a line across the screen if no done is given. Free, and just for fun.
   FRUTON.clickable(camera, el, d)   a click (not a drag) on any machine within d metres (14) buys one.
   FRUTON.near(p, d)     the machine within d metres of the world point p, or null.
   FRUTON.sfx(name)      'clunk', 'pop', 'fizz', 'pour': made in the page, no files.                                  */
const FRUTON = (() => {
  const BASE = 'https://ianingram.github.io/moon-racer/';
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* shell, ink (the lettering's outline and the head), tag, sunburst, drink, fruit (skin, flesh), name gradient, straw, the light on the deck */
  const K = {
    orange:              { shell: 0xe0621c, ink: '#6b2200', tag: 'SPARKLING ORANGE',     sun: ['#fff1b8', '#ffa22e', '#c2410c'], liq: ['#ffd66b', '#ff9a1a', '#e05a00'], fruit: ['#ff9a1f', '#ffd27a'], name: ['#ffe27a', '#ff8a00'], straw: '#e8332a', pool: 0xffa040, col: '#ff9a1a', label: 'ORANGE' },
    kiwi:                { shell: 0x3f8a2a, ink: '#1f4a12', tag: 'SPARKLING KIWI',       sun: ['#f3ffb8', '#8fd14f', '#2f6e1e'], liq: ['#e8fb8a', '#7cc63a', '#4b8f22'], fruit: ['#7e5a2c', '#9fd23e'], name: ['#dfff7a', '#5fae2a'], straw: '#3f8f2a', pool: 0x9cff6a, col: '#7cc63a', label: 'KIWI' },
    melon:               { shell: 0x5fae84, ink: '#174a32', tag: 'SPARKLING MELON',      sun: ['#f2fff0', '#a6e6b6', '#3a8f64'], liq: ['#eaffd6', '#b6ea98', '#78bc6c'], fruit: ['#c9e58c', '#ffb36a'], name: ['#e8ffd0', '#45a874'], straw: '#ff8a50', pool: 0xa8ffc8, col: '#b6ea98', label: 'MELON' },
    mango:               { shell: 0xf0a020, ink: '#7a3a00', tag: 'SPARKLING MANGO',      sun: ['#fff6c0', '#ffc22e', '#e0700c'], liq: ['#ffe07a', '#ffb020', '#e87a00'], fruit: ['#ffb52e', '#ffd04a'], name: ['#fff07a', '#ff9a00'], straw: '#e8332a', pool: 0xffc040, col: '#ffc22e', label: 'MANGO' },
    blackberry:          { shell: 0x4a1a5c, ink: '#2a0a35', tag: 'SPARKLING BLACKBERRY', sun: ['#f0dcff', '#9a5ac8', '#3a0f55'], liq: ['#c84a8e', '#6a1a5a', '#2a0830'], fruit: ['#2a0c34', '#8a1a4a'], name: ['#f4d2ff', '#8a3ab8'], straw: '#8a2aa8', pool: 0xc070ff, col: '#9a2a7a', label: 'BLACKBERRY' },
    'cucumber-lemonade': { shell: 0xb6d24a, ink: '#38560e', tag: 'CUCUMBER LEMONADE',    sun: ['#fffbd2', '#e6f07a', '#5aa040'], liq: ['#fbffd6', '#e8f59a', '#bcd870'], fruit: ['#ffe23a', '#5a9a34'], name: ['#fff7a0', '#7ab83a'], straw: '#ffcf2a', pool: 0xe8ff80, col: '#dff07a', label: 'CUCUMBER\nLEMONADE' },
    /* (4 Dec) The three real Frütons, from the labels: botanical iced tea, not soda. They share the machine with the
       sparkling range but wear the real brand — cream speckled paper, the olive wordmark with its square umlaut and
       the blue mark over the O, BOTANICAL ICED TEA under it, the bee on its wire, the fruit bleeding off the foot and
       the ingredients stacked down the right. tea: true sends them to teaArt instead of the sunburst-and-glass, and
       keeps them away from paint() since they have no studio painting to load. Ingredients are the labels' own, the
       label's spelling of MANDARINE included. */
    'kiwi-gt':      { tea: true, cut: 'kiwi',  shell: 0xdedac8, ink: '#3f5418', tag: 'BOTANICAL ICED TEA', sun: ['#f3ffb8', '#b9cf62', '#5f7a24'], liq: ['#e9f6b4', '#b9cf62', '#7f9a36'], fruit: ['#7e5a2c', '#9fd23e'], name: ['#e9f6b4', '#7f9a36'], straw: '#8fa63c', pool: 0xc8e87a, col: '#b9cf62', label: 'KIWI GT',
                      ing: ['KIWI', 'JASMINE', 'GREEN TEA', 'BROWN SUGAR', 'HONEY'] },
    'manor-mellon': { tea: true, cut: 'melon', shell: 0xdedac8, ink: '#6b4418', tag: 'BOTANICAL ICED TEA', sun: ['#ffe9c4', '#f0b878', '#a8692c'], liq: ['#ffe9c4', '#f0b878', '#cf8c48'], fruit: ['#e8c88a', '#ff9f5a'], name: ['#ffe9c4', '#cf8c48'], straw: '#8fa63c', pool: 0xffd2a0, col: '#f0b878', label: 'MANOR MELLON',
                      ing: ['JASMINE', 'GREEN TEA', 'CANTALOUPE', 'GROUND VANILLA', 'BROWN SUGAR', 'HONEY'] },
    'mango-mojito': { tea: true, cut: 'mango', shell: 0xdedac8, ink: '#6e3f0a', tag: 'BOTANICAL ICED TEA', sun: ['#ffe3a0', '#f5b24e', '#b06a12'], liq: ['#ffe3a0', '#f5b24e', '#d98a28'], fruit: ['#e8574a', '#ffc24a'], name: ['#ffe3a0', '#d98a28'], straw: '#8fa63c', pool: 0xffc870, col: '#f5b24e', label: 'MANGO MOJITO',
                      ing: ['GREEN TEA', 'JASMINE', 'MANGOES', 'MANDARINE', 'PEPPERMINT', 'BROWN SUGAR', 'HONEY'] } };
  const KINDS = Object.keys(K);
  /* fit text to a width */
  const fit = (x, t, max, px, font) => { let s = px; do { x.font = font.replace('#', s); s -= 1; } while (x.measureText(t).width > max && s > 10); };
  /* the lettering over the picture: the name in fat round letters, the flavour, an ALL NATURAL seal and line */
  function over(x, w, h, k) {
    x.save(); x.translate(w / 2, 150); x.rotate(-.06); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 170px "Arial Rounded MT Bold", "Arial Black", Helvetica, sans-serif'; x.lineJoin = 'round';
    x.lineWidth = 26; x.strokeStyle = k.ink; x.strokeText('Früton', 0, 0); x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.strokeText('Früton', 0, 0);
    const lg = x.createLinearGradient(0, -80, 0, 80); lg.addColorStop(0, '#ffffff'); lg.addColorStop(.5, k.name[0]); lg.addColorStop(1, k.name[1]); x.fillStyle = lg; x.fillText('Früton', 0, 0); x.restore();
    x.fillStyle = k.ink; x.beginPath(); x.roundRect(w / 2 - 210, 238, 420, 50, 25); x.fill(); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, k.tag, 384, 30, 'bold #px Helvetica, Arial, sans-serif'); x.fillText(k.tag, w / 2, 264);
    x.save(); x.translate(w - 108, 392); x.rotate(.18); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 16; x.fillStyle = '#d4af50'; x.beginPath(); for (let i = 0; i < 40; i++) { const r = i % 2 ? 80 : 88, a = i / 40 * Math.PI * 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(0, 0, 70, 0, 6.3); x.fill(); x.strokeStyle = '#b8862e'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 62, 0, 6.3); x.stroke();
    x.fillStyle = '#2f6e1e'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 16, -38, 14, 6, s * .6, 0, 6.3); x.fill(); }
    x.fillStyle = k.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 34px Helvetica, Arial, sans-serif'; x.fillText('ALL', 0, -6); x.font = 'bold 22px Helvetica, Arial, sans-serif'; x.fillText('NATURAL', 0, 22); x.restore();
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, h - 66, w, 66); x.fillStyle = '#ffffff'; x.font = 'italic bold 30px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ALL NATURAL · ice cold · all the fizz', w / 2, h - 33); }
  /* ---- the real Früton label (4 Dec). Laid out tall to fit the machine's lit panel, but the same parts and the same
     order as the printed ones: the flavour and the address across the top, the wordmark, the rule of small caps under
     it, the bee on its wire, the fruit cut open at the foot, the ingredients down the right. */
  const OLIVE = '#758c28', PAPER = '#e9e5d8', INK2 = '#23231d', BLUE = '#3f79bd';   /* read against the machine's lit panel, which multiplies and blooms */
  /* letters set out one at a time so they can be tracked wide, and so the wordmark's U and O can be found again */
  function tracked(x, t, cx, y, gap, align) { const was = x.textAlign; x.textAlign = 'left';
    let w = -gap; for (const ch of t) w += x.measureText(ch).width + gap;
    let px = align === 'center' ? cx - w / 2 : align === 'right' ? cx - w : cx, at = [];
    for (const ch of t) { const cw = x.measureText(ch).width; x.fillText(ch, px, y); at.push([px, cw]); px += cw + gap; }
    x.textAlign = was; return at; }
  function teaArt(kind) { const k = K[kind];
    return tex(640, 1280, (x, w, h) => { const R = (a, b) => a + Math.random() * (b - a);
      x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
      /* the paper: seed flecks through it */
      for (let i = 0; i < 1700; i++) { const r = R(.6, 2.6); x.fillStyle = 'rgba(' + (i % 5 ? '122,112,84,' : '60,70,40,') + R(.05, .22).toFixed(2) + ')';
        x.beginPath(); x.ellipse(R(0, w), R(0, h), r, r * R(.5, 1), R(0, 3), 0, 6.3); x.fill(); }
      x.textBaseline = 'alphabetic';
      x.fillStyle = OLIVE; x.font = 'bold 27px Helvetica, Arial, sans-serif'; x.textAlign = 'left'; tracked(x, k.label, 40, 74, 2.5, 'left');
      x.font = 'bold 22px Helvetica, Arial, sans-serif'; tracked(x, 'PLANETFRÜTON.COM', w - 40, 74, 1.6, 'right');
      /* the wordmark */
      x.font = 'bold 128px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.fillStyle = OLIVE;
      const at = tracked(x, 'FRUTON', w / 2, 232, 7, 'center');
      const [ux, uw] = at[2]; x.fillRect(ux + uw * .16, 118, 17, 17); x.fillRect(ux + uw * .62, 118, 17, 17);   /* the umlaut, square */
      const [ox, ow] = at[4]; x.save(); x.fillStyle = BLUE; x.globalAlpha = .9;                                   /* the blue mark over the O */
      x.beginPath(); x.moveTo(ox + ow * .42, 122); x.quadraticCurveTo(ox + ow * .60, 170, ox + ow * .50, 226);
      x.quadraticCurveTo(ox + ow * .44, 172, ox + ow * .33, 124); x.fill(); x.restore();
      x.font = 'bold 29px Helvetica, Arial, sans-serif'; x.fillStyle = OLIVE; tracked(x, 'BOTANICAL ICED TEA', w / 2, 292, 13, 'center');
      /* the fruit, cut open and running off the foot of the label */
      const cx = 258, cy = 980, r = 350; cut(x, k.cut, cx, cy, r);
      /* the bee, on its wire */
      x.strokeStyle = 'rgba(80,80,70,.4)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(26, 462); x.lineTo(392, 404); x.stroke();
      bee(x, 150, 430, 2.1, -.12);
      /* the ingredients */
      x.fillStyle = INK2; x.textAlign = 'right';
      k.ing.forEach((n, i) => { x.font = 'bold 25px Helvetica, Arial, sans-serif'; tracked(x, n, w - 40, 560 + i * 46, 1.4, 'right'); }); }); }
  /* a bee: striped body, dark head, two pale wings */
  function bee(x, px, py, s, rot) { x.save(); x.translate(px, py); x.rotate(rot); x.scale(s, s);
    x.fillStyle = 'rgba(255,255,255,.55)'; for (const d of [-1, 1]) { x.save(); x.rotate(d * .5); x.beginPath(); x.ellipse(2, -9, 15, 6.5, -.3, 0, 6.3); x.fill(); x.restore(); }
    x.fillStyle = '#c9971f'; x.beginPath(); x.ellipse(0, 0, 15, 9, 0, 0, 6.3); x.fill();
    x.fillStyle = '#2b2415'; for (const bx of [-5, 1, 7]) { x.beginPath(); x.ellipse(bx, 0, 2.6, 8.6, 0, 0, 6.3); x.fill(); }
    x.beginPath(); x.ellipse(-15, -1, 6, 6.4, 0, 0, 6.3); x.fill();
    x.strokeStyle = '#2b2415'; x.lineWidth = 1.2; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(-18, -4); x.lineTo(-25, -9 * d); x.stroke(); } x.restore(); }
  /* the fruit at the foot: a kiwi cut across, a cantaloupe whole, a mango whole */
  function cut(x, kind, cx, cy, r) { const R = (a, b) => a + Math.random() * (b - a); x.save();
    x.shadowColor = 'rgba(60,50,30,.22)'; x.shadowBlur = 40; x.shadowOffsetY = 8;
    if (kind === 'kiwi') {
      x.fillStyle = '#8a6a33'; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.shadowColor = 'transparent';
      const g = x.createRadialGradient(cx, cy, r * .06, cx, cy, r * .95); g.addColorStop(0, '#eef0c6'); g.addColorStop(.22, '#e3ecb0'); g.addColorStop(.5, '#8cc24a'); g.addColorStop(1, '#4f8f2c');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * .955, 0, 6.3); x.fill();
      x.fillStyle = '#f0f2cd'; x.beginPath(); x.arc(cx, cy, r * .2, 0, 6.3); x.fill();
      for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; x.strokeStyle = 'rgba(243,247,206,.5)'; x.lineWidth = r * .017;
        x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .19, cy + Math.sin(a) * r * .19); x.lineTo(cx + Math.cos(a) * r * .60, cy + Math.sin(a) * r * .60); x.stroke(); }
      for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + .06, rr = r * R(.3, .5); x.fillStyle = '#211c10';
        x.save(); x.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); x.rotate(a); x.beginPath(); x.ellipse(0, 0, r * .030, r * .019, 0, 0, 6.3); x.fill(); x.restore(); }
    } else if (kind === 'melon') {
      const g = x.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r); g.addColorStop(0, '#ffd9a4'); g.addColorStop(.55, '#edb277'); g.addColorStop(1, '#c6854a');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.shadowColor = 'transparent';
      x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.clip();                                  /* the netting */
      x.strokeStyle = 'rgba(255,246,222,.55)'; x.lineWidth = r * .012;
      for (let i = 0; i < 420; i++) { const a = R(0, 6.283), rr = R(0, r), L = r * R(.04, .11), d = Math.random() < .5 ? 1 : -1, th = R(0, 6.283);
        const x0 = cx + Math.cos(a) * rr, y0 = cy + Math.sin(a) * rr;
        x.beginPath(); x.moveTo(x0, y0);
        x.quadraticCurveTo(x0 + Math.cos(th + d * .5) * L * .6, y0 + Math.sin(th + d * .5) * L * .6, x0 + Math.cos(th) * L, y0 + Math.sin(th) * L); x.stroke(); }
      x.strokeStyle = 'rgba(122,150,62,.85)'; x.lineWidth = r * .055; x.beginPath();                 /* the green seam */
      x.moveTo(cx - r, cy + r * .16); x.quadraticCurveTo(cx, cy - r * .20, cx + r, cy + r * .10); x.stroke();
      x.strokeStyle = 'rgba(186,208,120,.7)'; x.lineWidth = r * .022; x.beginPath();
      x.moveTo(cx - r, cy + r * .23); x.quadraticCurveTo(cx, cy - r * .13, cx + r, cy + r * .17); x.stroke(); x.restore();
    } else {
      /* the gradient is in canvas space, so the fruit is drawn as an ellipse rather than under a transform —
         a translated, scaled context would carry the gradient's own coordinates away with it */
      const g = x.createLinearGradient(cx - r * .5, cy - r, cx + r * .3, cy + r);
      g.addColorStop(0, '#ffe08a'); g.addColorStop(.17, '#ffc152'); g.addColorStop(.36, '#ef8a3c'); g.addColorStop(.6, '#dc4a46'); g.addColorStop(1, '#ad2a52');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, r, r * 1.06, 0, 0, 6.3); x.fill(); x.shadowColor = 'transparent';
      x.save(); x.beginPath(); x.ellipse(cx, cy, r, r * 1.06, 0, 0, 6.3); x.clip();
      for (let i = 0; i < 260; i++) { const a = R(0, 6.283), rr = R(r * .25, r); x.fillStyle = 'rgba(255,240,190,' + R(.05, .22).toFixed(2) + ')';
        x.beginPath(); x.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, R(1.2, 3.4), 0, 6.3); x.fill(); } x.restore();
      x.fillStyle = '#8a7a2a'; x.beginPath(); x.ellipse(cx - r * .72, cy - r * .80, r * .05, r * .030, -.5, 0, 6.3); x.fill();
    } x.restore(); }
  /* the canvas picture, until the painting loads: a sunburst, a tall glass of it fizzing, its fruit at the foot */
  function art(kind) { const k = K[kind]; if (k.tea) return teaArt(kind);
    return tex(640, 1280, (x, w, h) => { const R = (a, b) => a + Math.random() * (b - a);
      const bg = x.createRadialGradient(w / 2, h * .46, 20, w / 2, h * .5, h * .75); bg.addColorStop(0, k.sun[0]); bg.addColorStop(.45, k.sun[1]); bg.addColorStop(1, k.sun[2]); x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.save(); x.translate(w / 2, h * .46); for (let i = 0; i < 28; i++) { x.rotate(Math.PI * 2 / 28); x.fillStyle = i % 2 ? 'rgba(255,255,230,.14)' : 'rgba(0,0,0,0)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -h); x.lineTo(60, -h); x.fill(); } x.restore();
      const gx = w / 2, gt = h * .27, gb = h * .74, tw = 150, bw = 120, lt = gt + 70;
      const glass = () => { x.beginPath(); x.moveTo(gx - tw, gt); x.lineTo(gx + tw, gt); x.lineTo(gx + bw, gb); x.quadraticCurveTo(gx + bw, gb + 22, gx + bw - 20, gb + 22); x.lineTo(gx - bw + 20, gb + 22); x.quadraticCurveTo(gx - bw, gb + 22, gx - bw, gb); x.closePath(); };
      x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 18; glass(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fill(); x.restore();
      x.save(); glass(); x.clip();
      const lq = x.createLinearGradient(gx - tw, 0, gx + tw, 0); lq.addColorStop(0, k.liq[2]); lq.addColorStop(.35, k.liq[1]); lq.addColorStop(.6, k.liq[0]); lq.addColorStop(1, k.liq[2]); x.fillStyle = lq; x.fillRect(0, lt, w, h);
      x.save(); x.translate(gx + 40, lt); x.rotate(.22); for (let i = -14; i < 30; i++) { x.fillStyle = i % 2 ? '#ffffff' : k.straw; x.fillRect(-11, -260 + i * 22, 22, 22); } x.restore();
      for (const [ix, iy, s, r] of [[-70, 70, 78, -.3], [45, 105, 70, .4], [-20, 190, 66, .15], [70, 250, 58, -.5]]) { x.save(); x.translate(gx + ix, lt + iy); x.rotate(r); x.fillStyle = 'rgba(255,255,255,.28)'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.beginPath(); x.roundRect(-s / 2, -s / 2, s, s, 12); x.fill(); x.stroke(); x.restore(); }
      for (let i = 0; i < 320; i++) { const by = R(lt + 6, gb + 10), bx = gx + R(-bw - 25, bw + 25), r = R(1.5, 3.5) + 5 * Math.pow((gb - by) / (gb - lt), 2) * Math.random(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.4; x.beginPath(); x.arc(bx, by, r, 0, 6.3); x.stroke(); }
      const sh = x.createLinearGradient(gx - tw, 0, gx + tw, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.12, 'rgba(255,255,255,.45)'); sh.addColorStop(.2, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.fillRect(0, gt, w, h); x.restore();
      x.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(gx - tw + 18 + i * (2 * tw - 36) / 25, lt + R(-6, 4), R(12, 22), 0, 6.3); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 4; glass(); x.stroke();
      /* the fruit: round ones for most, a heap of berries for the blackberry, lemons and cucumber slices for the lemonade */
      const ball = (cx, cy, r, c0, c1) => { const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, c0); g.addColorStop(1, c1);
        x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 22; x.shadowOffsetY = 10; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.restore(); };
      const half = (cx, cy, r, skin, flesh) => { x.save(); x.translate(cx, cy); x.scale(1, .6); x.fillStyle = skin; x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.fillStyle = flesh; x.beginPath(); x.arc(0, 0, r * .88, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(0, 0, r * .25, 0, 6.3); x.fill(); x.restore(); };
      if (kind === 'blackberry') { for (const [cx, cy, s] of [[150, h * .85, 1], [330, h * .88, 1.2], [510, h * .85, 1], [560, h * .76, .7]]) for (let i = 0; i < 26; i++) { const a = R(0, 6.3), d = Math.sqrt(Math.random()) * 55 * s; ball(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .7, 13 * s, k.fruit[1], k.fruit[0]); } }
      else if (kind === 'cucumber-lemonade') { ball(150, h * .84, 100, k.fruit[0], '#c9a400'); half(330, h * .875, 100, '#e8c400', '#fff6a8'); half(520, h * .86, 80, '#3f7a24', '#dff2b0'); half(560, h * .77, 56, '#3f7a24', '#dff2b0'); }
      else { const skin = kind === 'melon' ? '#c9e58c' : k.fruit[0], dark = kind === 'kiwi' ? '#4a3216' : kind === 'mango' ? '#d8402a' : kind === 'melon' ? '#8fb05a' : '#c95300';
        ball(150, h * .84, 110, skin, dark); ball(510, h * .855, 100, skin, dark); half(330, h * .875, 105, dark, k.fruit[1]); half(560, h * .76, 60, dark, k.fruit[1]); }
      for (let i = 0; i < 26; i++) { const a = R(-Math.PI, 0), d = R(170, 260); x.fillStyle = k.liq[1]; x.globalAlpha = R(.6, .95); x.beginPath(); x.ellipse(gx + Math.cos(a) * d * 1.2, lt + Math.sin(a) * d * .6 + 40, R(4, 10), R(6, 14), a, 0, 6.3); x.fill(); } x.globalAlpha = 1;
      over(x, w, h, k); }); }
  /* the painting, when it is in the repo, takes the canvas glass's place under the lettering */
  function paint(t, kind) { const img = new Image(); img.crossOrigin = 'anonymous'; let tried = 0;
    const file = 'studio/fruton-' + (K[kind].tea ? 'tea' : kind) + '.jpg';   /* every tea machine's door is the three printed labels, photographed */
    img.onload = () => { const c = t.image, x = c.getContext('2d'), w = c.width, h = c.height, s = Math.max(w / img.width, h / img.height); x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
      if (!K[kind].tea) over(x, w, h, K[kind]);   /* the printed label carries its own lettering: do not stamp the soda's over it */
      t.needsUpdate = true; };
    img.onerror = () => { if (!tried++) img.src = BASE + file; }; img.src = file; }
  /* the selection column: the machine's own range, its own flavour first — tea or sparkling, never both */
  function column(kind) {
    return tex(256, 1024, (x, w, h) => { x.fillStyle = '#16181c'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#062a12'; x.fillRect(24, 40, w - 48, 90); x.fillStyle = '#7dff9a'; x.font = 'bold 26px Menlo, monospace'; x.textAlign = 'center'; x.fillText('FRÜTON', w / 2, 78); x.font = '20px Menlo, monospace'; x.fillText('2 CR · COLD', w / 2, 110);
      const fam = KINDS.filter(n => !!K[n].tea === !!K[kind].tea);
      [kind, ...fam.filter(n => n !== kind)].forEach((n, i) => { const y = 170 + i * 96, k = K[n]; x.fillStyle = '#2a2e35'; x.beginPath(); x.roundRect(24, y, w - 48, 80, 10); x.fill();
        x.fillStyle = k.col; x.beginPath(); x.roundRect(40, y + 12, 34, 56, 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(44, y + 16, 6, 48); x.fillStyle = '#d8d8d8'; x.fillRect(40, y + 12, 34, 6);
        x.fillStyle = '#f2efe6'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const ln = k.label.split('\n');
        if (ln.length > 1) { fit(x, ln[0], 110, 18, 'bold #px Helvetica, Arial, sans-serif'); x.fillText(ln[0], 84, y + 36); x.fillText(ln[1], 84, y + 60); }
        else { fit(x, ln[0], 110, 22, 'bold #px Helvetica, Arial, sans-serif'); x.fillText(ln[0], 84, y + 48); }
        x.fillStyle = '#ffd070'; x.beginPath(); x.arc(w - 40, y + 40, 9, 0, 6.3); x.fill(); });
      x.fillStyle = '#9aa0a8'; x.fillRect(w / 2 - 50, 770, 100, 70); x.fillStyle = '#16181c'; x.fillRect(w / 2 - 6, 782, 12, 46);
      x.fillStyle = '#2a2e35'; x.fillRect(30, 870, w - 60, 110); x.fillStyle = '#7fe6ff'; x.font = '18px Menlo, monospace'; x.textAlign = 'center'; x.fillText('TAP CARD', w / 2, 930); }); }
  /* the bottle: the same as in the paintings: long neck, a gentle waist, a rounded shoulder, ribs on its lower half */
  const BOT = [[0, 0], [.034, 0], [.036, .01], [.036, .1], [.03, .135], [.033, .165], [.035, .19], [.03, .215], [.016, .25], [.0125, .285], [.014, .292], [.0125, .3]].map(([r, y]) => new THREE.Vector2(r, y));
  function bottle(kind) { const k = K[kind] || K.orange, g = new THREE.Group(), lq = new THREE.Color(k.liq[1]);
    const glass = new THREE.Mesh(new THREE.LatheGeometry(BOT, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .1, roughness: .05, transparent: true, opacity: .35, side: THREE.DoubleSide })); g.add(glass);
    const drink = new THREE.Mesh(new THREE.LatheGeometry(BOT.slice(0, 8).map(v => new THREE.Vector2(Math.max(0, v.x - .003), v.y)), 18), new THREE.MeshStandardMaterial({ color: lq, emissive: lq, emissiveIntensity: .25, roughness: .2, transparent: true, opacity: .85 })); drink.scale.y = .98; g.add(drink);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.0145, .0145, .012, 12), new THREE.MeshStandardMaterial({ color: 0xd4af50, metalness: .9, roughness: .3 })); cap.position.y = .302; cap.name = 'cap'; g.add(cap);
    g.userData.kind = kind; return g; }
  /* sound, made here: a clunk, the cap, the fizz, a pour */
  let AC = null; const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} return AC; };
  function noise(a, dur) { const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
  function sfx(name) { const a = ac(); if (!a) return; const t0 = a.currentTime, out = a.createGain(); out.connect(a.destination);
    if (name === 'clunk') { const o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + .18); out.gain.setValueAtTime(.5, t0); out.gain.exponentialRampToValueAtTime(.001, t0 + .3); o.connect(out); o.start(t0); o.stop(t0 + .32);
      const n = noise(a, .08), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g2 = a.createGain(); g2.gain.setValueAtTime(.35, t0); g2.gain.exponentialRampToValueAtTime(.001, t0 + .08); n.connect(f).connect(g2).connect(a.destination); n.start(t0); }
    else if (name === 'pop') { const n = noise(a, .05), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 2; out.gain.setValueAtTime(.6, t0); out.gain.exponentialRampToValueAtTime(.001, t0 + .05); n.connect(f).connect(out); n.start(t0); }
    else { const dur = name === 'pour' ? 2.2 : 1.6, n = noise(a, dur), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = name === 'pour' ? 1200 : 3500; out.gain.setValueAtTime(.0001, t0); out.gain.exponentialRampToValueAtTime(name === 'pour' ? .18 : .14, t0 + .06); out.gain.exponentialRampToValueAtTime(.0005, t0 + dur); n.connect(f).connect(out); n.start(t0);
      if (name === 'pour') { const o = a.createOscillator(), g3 = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(380, t0); o.frequency.linearRampToValueAtTime(720, t0 + dur); g3.gain.setValueAtTime(.025, t0); g3.gain.exponentialRampToValueAtTime(.0005, t0 + dur); o.connect(g3).connect(a.destination); o.start(t0); o.stop(t0 + dur); } } }
  /* a line across the screen */
  let toastEl = null, toastT = 0; function toast(s) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.style.cssText = 'position:fixed;left:0;right:0;top:18%;text-align:center;z-index:30;pointer-events:none;font:600 24px Menlo,monospace;letter-spacing:.3em;color:#ffd070;text-shadow:0 0 18px rgba(255,160,40,.7);transition:opacity .5s;opacity:0'; document.body.appendChild(toastEl); }
    toastEl.textContent = s; toastEl.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.opacity = 0; }, 2600); }
  const MACH = [], ANIM = []; let loopOn = false, lastT = 0;
  const loop = now => { const dt = Math.min(.05, (now - (lastT || now)) / 1000); lastT = now; for (let i = ANIM.length - 1; i >= 0; i--) if (ANIM[i](dt)) ANIM.splice(i, 1); if (ANIM.length) requestAnimationFrame(loop); else { loopOn = false; lastT = 0; } };
  const anim = f => { ANIM.push(f); if (!loopOn) { loopOn = true; requestAnimationFrame(loop); } };
  function vend(g, done) { const V = g.userData.vendor; if (!V || V.busy) return false; V.busy = true; const kind = g.userData.fruton, k = K[kind], name = k.tea ? k.label : k.tag.replace('SPARKLING ', '');   /* the teas' tag is the range, not the flavour */
    const b = bottle(kind); b.scale.setScalar(1.15); b.rotation.z = Math.PI / 2; b.position.set(-.1, .3, V.D + .02); b.visible = false; g.add(b); let t = 0, popped = false, clunked = false;
    V.col.material.color.setRGB(1.6, 1.6, 1.6); ac();
    anim(dt => { t += dt;
      if (t > .55 && !clunked) { clunked = true; b.visible = true; sfx('clunk'); }
      if (t > 1.1) { const u = Math.min(1, (t - 1.1) / .9), e = u * u * (3 - 2 * u); b.rotation.z = Math.PI / 2 * (1 - e); b.position.set(-.1, .3 + e * .85, V.D + .02 + e * .45); }
      if (t > 2.0 && !popped) { popped = true; sfx('pop'); setTimeout(() => sfx('fizz'), 120); const c = b.getObjectByName('cap'); if (c) c.visible = false; }
      if (t > 2.6) { V.col.material.color.setRGB(1, 1, 1); g.remove(b); V.busy = false; if (done) done(kind, 'ICE COLD · ' + k.tag); else toast('ICE COLD · ' + k.tag); return true; }
      return false; }); return true; }
  function near(p, d = 1.8) { let best = null, bd = d; const v = new THREE.Vector3(); for (const g of MACH) { g.localToWorld(v.set(0, 0, .9)); const dd = Math.hypot(v.x - p.x, v.z - p.z); if (dd < bd && Math.abs(v.y - p.y) < 2.5) { bd = dd; best = g; } } return best; }
  function clickable(camera, el, maxD = 14) { const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let down = null;
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = el.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(m, camera);
      const hit = ray.intersectObjects(MACH, true)[0]; if (!hit || hit.distance > maxD) return; let o = hit.object; while (o && !o.userData.vendor) o = o.parent; if (o) vend(o); }); }
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: .18 }), black = new THREE.MeshStandardMaterial({ color: 0x0d0f12, metalness: .4, roughness: .5 });
  function machine(kind) { const k = K[kind] || K.orange, g = new THREE.Group(), W = 1.05, H = 1.95, D = .82;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshStandardMaterial({ color: k.shell, metalness: .35, roughness: .32 })); body.position.set(0, H / 2 + .06, D / 2); g.add(body);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W - .06, .08, D - .06), black); plinth.position.set(0, .04, D / 2); g.add(plinth);
    const a = art(kind); paint(a, kind); const pic = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.32), new THREE.MeshBasicMaterial({ map: a, toneMapped: false, color: new THREE.Color(1.08, 1.08, 1.08) })); pic.position.set(-.15, 1.13, D + .012); g.add(pic);
    for (const [x, y, w, h] of [[-.15, 1.81, .72, .035], [-.15, .45, .72, .035], [-.505, 1.13, .035, 1.4], [.205, 1.13, .035, 1.4]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .03), chrome); f.position.set(x, y, D + .015); g.add(f); }
    const col = new THREE.Mesh(new THREE.PlaneGeometry(.24, .96), new THREE.MeshBasicMaterial({ map: column(kind), toneMapped: false, color: new THREE.Color(1, 1, 1) })); col.position.set(.355, 1.25, D + .012); g.add(col);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .06), black); tray.position.set(-.1, .26, D + .01); g.add(tray);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(.56, .15, .02), new THREE.MeshStandardMaterial({ color: 0x2a2e35, metalness: .6, roughness: .3, transparent: true, opacity: .85 })); flap.position.set(-.1, .26, D + .045); flap.rotation.x = -.15; g.add(flap);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(W - .06, .16), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(512, 80, (x, w, h) => { x.fillStyle = k.ink; x.fillRect(0, 0, w, h);
      if (k.tea) { x.fillStyle = PAPER; x.fillRect(0, 0, w, h); x.fillStyle = OLIVE; x.textBaseline = 'middle';
        x.font = 'bold 46px "Helvetica Neue", Helvetica, Arial, sans-serif'; const at = tracked(x, 'FRUTON', w / 2, h / 2 - 4, 5, 'center');
        const [ux, uw] = at[2]; x.fillRect(ux + uw * .16, h / 2 - 34, 7, 7); x.fillRect(ux + uw * .62, h / 2 - 34, 7, 7);
        x.font = 'bold 13px Helvetica, Arial, sans-serif'; tracked(x, 'BOTANICAL ICED TEA', w / 2, h / 2 + 26, 6, 'center'); }
      else { x.fillStyle = '#ffffff'; x.font = 'italic 900 58px "Arial Black", Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Früton', w / 2, h / 2 + 2); } }) })); head.position.set(0, H - .04, D + .012); g.add(head);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: k.pool, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    pool.rotation.x = -Math.PI / 2; pool.scale.y = .7; pool.position.set(-.1, .02, D + .55); g.add(pool);
    g.userData.fruton = kind; g.userData.vendor = { col, D, busy: false }; MACH.push(g); return g; }
  function bin() { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .18, .7, 20), chrome); b.position.y = .35; g.add(b);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(.17, .03, 8, 24), new THREE.MeshStandardMaterial({ color: 0x2a6a3a, metalness: .4, roughness: .4 })); lid.rotation.x = Math.PI / 2; lid.position.y = .71; g.add(lid); return g; }
  return { machine, bin, bottle, vend, near, clickable, sfx, toast, art, KINDS, K, W: 1.05, D: .82 };
})();
