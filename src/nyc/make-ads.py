"""Times Square billboards for Amenti Studios (Now Playing) and Früton, composed from the productions' own paintings
(the Media Door art) and the Früton studio paintings and labels. Writes jpgs into moon-racer/grounds/nyc/ads and prints
the ads entries (k, a, lum) for grounds/nyc.json."""
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
import numpy as np, json, os

ART = '/tmp/art/dl/'
MR = '/home/claude/moon-racer/'
OUT = MR + 'grounds/nyc/ads/'
GF = '/usr/share/fonts/truetype/google-fonts/'


def vf(path, size, wght=None, name=None):
    f = ImageFont.truetype(path, size)
    try:
        if name: f.set_variation_by_name(name)
        elif wght: f.set_variation_by_axes([wght])
    except Exception: pass
    return f

SERIF = lambda s, w=700: vf(GF + 'ofl/gelasio/Gelasio[wght].ttf', s, w)
CARDO = lambda s: ImageFont.truetype(GF + 'ofl/cardo/Cardo-Regular.ttf', s)
CARDOB = lambda s: ImageFont.truetype(GF + 'ofl/cardo/Cardo-Bold.ttf', s) if os.path.exists(GF + 'ofl/cardo/Cardo-Bold.ttf') else CARDO(s)
SANS = lambda s, w=600: vf(GF + 'ofl/montserrat/Montserrat[wght].ttf', s, w)
SANSI = lambda s, w=900: vf(GF + 'ofl/montserrat/Montserrat-Italic[wght].ttf', s, w)
GOLD, CREAM, INK = (226, 188, 98), (245, 236, 214), (10, 8, 12)


def cover(im, W, H, cx=.5, cy=.5):
    w, h = im.size; s = max(W / w, H / h); im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    x = round((im.size[0] - W) * cx); y = round((im.size[1] - H) * cy)
    return im.crop((x, y, x + W, y + H))


def shade(im, top=0.0, bottom=.85, left=0.0, start=.45):
    """darken towards the bottom (and optionally the left) so the lettering reads"""
    W, H = im.size; a = np.zeros((H, W), np.float32)
    ys = np.linspace(0, 1, H)[:, None]; xs = np.linspace(0, 1, W)[None, :]
    a = np.maximum(a, np.clip((ys - start) / (1 - start), 0, 1) ** 1.4 * bottom)
    if top: a = np.maximum(a, np.clip((.22 - ys) / .22, 0, 1) * top)
    if left: a = np.maximum(a, np.clip((.55 - xs) / .55, 0, 1) ** 1.2 * left)
    arr = np.asarray(im.convert('RGB')).astype(np.float32) * (1 - a[..., None])
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8))


def text(d, xy, s, font, fill, anchor='la', track=0, shadow=True, stroke=0, stroke_fill=None):
    x, y = xy
    if track:
        w = sum(d.textlength(c, font=font) for c in s) + track * (len(s) - 1)
        if anchor[0] == 'm': x -= w / 2
        elif anchor[0] == 'r': x -= w
        for c in s:
            if shadow: d.text((x + 3, y + 3), c, font=font, fill=(0, 0, 0), anchor='l' + anchor[1])
            d.text((x, y), c, font=font, fill=fill, anchor='l' + anchor[1]); x += d.textlength(c, font=font) + track
        return
    if shadow: d.text((x + 4, y + 4), s, font=font, fill=(0, 0, 0), anchor=anchor, stroke_width=stroke, stroke_fill=(0, 0, 0))
    d.text((x, y), s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)


def lum(im):
    return int(np.asarray(im.convert('L')).mean())


ADS = []


def save(im, k):
    im = im.convert('RGB'); im.save(OUT + k + '.jpg', quality=86); ADS.append({'k': k, 'a': round(im.size[0] / im.size[1], 3), 'lum': lum(im)}); print(k, im.size, lum(im))


# ==== AMENTI STUDIOS · NOW PLAYING
# Every layout keeps its lettering inside the middle three-quarters both ways: a screen of another shape crops the
# picture to fill itself (by up to a quarter), and the words must survive it. Three shapes each (wide, mid, tall).
PROD = [
    ('studios-dracula', 'dracula__ch27-mj-camp-c1-0.jpg', 'DRACULA', 'BRAM STOKER', (.5, .55), ('dracula__ch16-undead-backlit-0.jpg', .56)),
    ('studios-carol', 'a-christmas-carol__m3-city.jpg', 'A CHRISTMAS CAROL', 'CHARLES DICKENS', (.5, .5), ('a-christmas-carol__m2-casement.jpg', .28)),
    ('studios-two-cities', 'a-tale-of-two-cities__ch27-bastille-1.jpg', 'A TALE OF TWO CITIES', 'CHARLES DICKENS', (.5, .5), ('a-tale-of-two-cities__ch27-bastille-1.jpg', .45)),
    ('studios-musketeers', 'the-three-musketeers__ch01-lunge.jpg', 'THE THREE MUSKETEERS', 'ALEXANDRE DUMAS', (.5, .4), ('the-three-musketeers__ch01-lunge.jpg', .62)),
]
LINE = 'FULL CAST  ·  ORIGINAL SCORE  ·  EVERY SCENE PAINTED'
SAFE = .13


def nowplaying(d, cx, y, s=1.0):
    f = SANS(int(34 * s), 800); t = 'NOW PLAYING'; w = d.textlength(t, font=f) + 8 * (len(t) - 1) * s + 60 * s
    d.rounded_rectangle((cx - w / 2, y, cx + w / 2, y + 64 * s), radius=int(10 * s), fill=(176, 28, 40))
    text(d, (cx - w / 2 + 30 * s, y + 33 * s), t, f, (255, 244, 230), 'lm', track=8 * s, shadow=False)


def fitlines(d, title, maxw, start, wrap):
    lines = [title]
    if wrap and ' ' in title:
        ws = title.split(' '); best = None
        for k in range(1, len(ws)):
            a, b = ' '.join(ws[:k]), ' '.join(ws[k:]); m = max(len(a), len(b))
            if best is None or m < best[0]: best = (m, [a, b])
        lines = best[1]
    tf = SERIF(start, 800)
    while max(d.textlength(l, font=tf) for l in lines) > maxw: tf = SERIF(tf.size - 4, 800)
    return lines, tf


def poster(k, f, title, author, c, W, H, wrap):
    im = shade(cover(Image.open(ART + f).convert('RGB'), W, H, *c), top=.6, bottom=.92, start=.36); d = ImageDraw.Draw(im)
    x0, x1, y0, y1 = W * SAFE, W * (1 - SAFE), H * SAFE, H * (1 - SAFE); cx = W / 2; u = min(W, H) / 1080
    text(d, (cx, y0), 'AMENTI STUDIOS', CARDO(int(48 * u)), GOLD, 'mt', track=int(12 * u)); d.line((cx - 230 * u, y0 + 66 * u, cx + 230 * u, y0 + 66 * u), fill=GOLD, width=max(2, int(2 * u)))
    lines, tf = fitlines(d, title, x1 - x0, int(150 * u * (1.25 if W < H else 1)), wrap)
    yb = y1 - 70 * u                                  # AMENTI.LIVE's baseline
    text(d, (cx, y1), 'AMENTI.LIVE', SANS(int(40 * u), 800), GOLD, 'ms', track=int(10 * u))
    lf = SANS(int(26 * u), 600); show_line = d.textlength(LINE, font=lf) + 4 * len(LINE) < x1 - x0
    if show_line: text(d, (cx, yb), LINE, lf, CREAM, 'ms', track=int(4 * u)); yb -= 70 * u
    for ln in reversed(lines): text(d, (cx, yb), ln, tf, CREAM, 'ms'); yb -= tf.size * 1.02
    text(d, (cx, yb + 10 * u), author, SANS(int(32 * u), 600), CREAM, 'ms', track=int(10 * u))
    nowplaying(d, cx, yb - 100 * u, u * 1.05)
    save(im, k)


for k, f, title, author, c, (tf_, tcx) in PROD:
    poster(k, f, title, author, c, 1920, 1080, False)
    poster(k + '-mid', f, title, author, c, 1500, 1200, True)
    poster(k + '-tall', tf_, title, author, (tcx, .5), 1080, 1640, True)

# the panorama: four productions side by side
W, H = 2400, 1050; im = Image.new('RGB', (W, H), INK); d = ImageDraw.Draw(im); m = int(W * .12); pw = (W - 2 * m) // 4
for i, (k, f, title, author, c, _) in enumerate(PROD):
    p = shade(cover(Image.open(ART + f).convert('RGB'), pw - 8, int(H * .6), c[0], c[1]), bottom=.85, start=.45); im.paste(p, (m + i * pw + 4, int(H * .24)))
    dd = ImageDraw.Draw(im); lines, tf = fitlines(dd, title, pw - 40, 54, True); y = int(H * .24) + int(H * .6) - 30 - tf.size * (len(lines) - 1)
    for ln in lines: text(dd, (m + i * pw + pw / 2, y), ln, tf, CREAM, 'ms'); y += tf.size
text(d, (W / 2, int(H * .13)), 'AMENTI STUDIOS  ·  NOW PLAYING', CARDO(62), GOLD, 'mm', track=10)
text(d, (W / 2, int(H * .92)), 'AMENTI.LIVE', SANS(40, 800), GOLD, 'mm', track=10)
save(im, 'studios-now-playing')

# ==== FRÜTON
FK = {
    'orange': ('#6b2200', 'SPARKLING ORANGE', ('#ffe27a', '#ff8a00')),
    'kiwi': ('#1f4a12', 'SPARKLING KIWI', ('#dfff7a', '#5fae2a')),
    'mango': ('#7a3a00', 'SPARKLING MANGO', ('#fff07a', '#ff9a00')),
    'blackberry': ('#2a0a35', 'SPARKLING BLACKBERRY', ('#f4d2ff', '#8a3ab8')),
    'melon': ('#174a32', 'SPARKLING MELON', ('#e8ffd0', '#45a874')),
    'cucumber-lemonade': ('#38560e', 'CUCUMBER LEMONADE', ('#fff7a0', '#7ab83a')),
}
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def wordmark(size, ink, grad, word='Früton', tilt=-3.4):
    """the machines' lettering: fat round italic, a dark outline, a white one, the flavour's gradient inside"""
    f = SANSI(size, 900); tmp = ImageDraw.Draw(Image.new('L', (1, 1))); bb = tmp.textbbox((0, 0), word, font=f, stroke_width=int(size * .16))
    w, h = bb[2] - bb[0] + 40, bb[3] - bb[1] + 40; ox, oy = 20 - bb[0], 20 - bb[1]
    lay = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((ox, oy), word, font=f, fill=hexc(ink), stroke_width=int(size * .15), stroke_fill=hexc(ink))
    d.text((ox, oy), word, font=f, fill=(255, 255, 255), stroke_width=int(size * .06), stroke_fill=(255, 255, 255))
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text((ox, oy), word, font=f, fill=255)
    g = np.zeros((h, w, 3), np.float32); c0, c1 = np.array(hexc(grad[0]), np.float32), np.array(hexc(grad[1]), np.float32)
    t = np.linspace(0, 1, h)[:, None, None]; top = np.array([255, 255, 255], np.float32)
    g[:] = np.where(t < .5, top + (c0 - top) * (t / .5), c0 + (c1 - c0) * ((t - .5) / .5))
    lay.paste(Image.fromarray(g.astype(np.uint8)), (0, 0), m)
    sh = Image.new('RGBA', lay.size, (0, 0, 0, 0)); sh.putalpha(lay.split()[3].filter(ImageFilter.GaussianBlur(size * .06)).point(lambda v: int(v * .55)))
    out = Image.new('RGBA', (w + 30, h + 30), (0, 0, 0, 0)); out.alpha_composite(sh, (22, 26)); out.alpha_composite(lay, (8, 8))
    return out.rotate(-tilt, resample=Image.BICUBIC, expand=True)


def seal(size):
    s = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(s); c = size / 2
    pts = []
    for i in range(48):
        r = c * (.98 if i % 2 else .9); a = i / 48 * 2 * np.pi; pts.append((c + np.cos(a) * r, c + np.sin(a) * r))
    d.polygon(pts, fill=(212, 175, 80)); d.ellipse((c * .22, c * .22, c * 1.78, c * 1.78), fill=(255, 246, 216)); d.ellipse((c * .3, c * .3, c * 1.7, c * 1.7), outline=(184, 134, 46), width=4)
    text(d, (c, c - size * .07), 'ALL', SANS(int(size * .17), 900), (122, 70, 10), 'mm', shadow=False)
    text(d, (c, c + size * .12), 'NATURAL', SANS(int(size * .12), 900), (122, 70, 10), 'mm', shadow=False)
    return s.rotate(-10, resample=Image.BICUBIC)


def pill(d, cx, y, txt, ink, size=40):
    f = SANS(size, 800); w = d.textlength(txt, font=f) + 6 * (len(txt) - 1) + size * 1.6
    d.rounded_rectangle((cx - w / 2, y, cx + w / 2, y + size * 1.55), radius=int(size * .78), fill=hexc(ink))
    text(d, (cx, y + size * .78), txt, f, (255, 255, 255), 'mm', track=6, shadow=False)


for k in ['orange', 'kiwi', 'mango', 'blackberry']:
    ink, tag, grad = FK[k]; W, H = 1080, 1640
    im = cover(Image.open(MR + f'studio/fruton-{k}.jpg').convert('RGB'), W, H, .5, .62).convert('RGBA'); d = ImageDraw.Draw(im)
    wm = wordmark(170, ink, grad); im.alpha_composite(wm, ((W - wm.size[0]) // 2, int(H * .11)))
    d = ImageDraw.Draw(im); pill(d, W / 2, int(H * .11) + wm.size[1] - 10, tag, ink, 32)
    sl = seal(200); im.alpha_composite(sl, (int(W * .87) - 200, int(H * .87) - 210))
    d.rounded_rectangle((W * .14, H * .87 - 70, W * .14 + 330, H * .87), radius=35, fill=(255, 255, 255, 235)); text(d, (W * .14 + 165, H * .87 - 35), 'ICE COLD', SANS(40, 900), hexc(ink), 'mm', track=8, shadow=False)
    save(im, f'fruton-{k}')

# the range: three bottles side by side under one wordmark (wide and mid)
for key, W, H in [('fruton-range', 1920, 1080), ('fruton-range-mid', 1500, 1200)]:
    im = Image.new('RGBA', (W, H)); strips = ['cucumber-lemonade', 'orange', 'blackberry']; u = H / 1080
    for i, k in enumerate(strips):
        p = cover(Image.open(MR + f'studio/fruton-{k}.jpg').convert('RGB'), W // 3 + 1, H, .5, .66); im.paste(p, (i * W // 3, 0))
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g); gh = int(H * .42)
    for y in range(gh): gd.line((0, y, W, y), fill=(255, 250, 236, int(225 * (1 - y / gh) ** 1.2)))
    im.alpha_composite(g); wm = wordmark(int(180 * u), '#6b2200', ('#ffe27a', '#ff8a00')); im.alpha_composite(wm, ((W - wm.size[0]) // 2, int(H * .1)))
    d = ImageDraw.Draw(im); pill(d, W / 2, int(H * .1) + wm.size[1] - 14, 'THE SHIP\u2019S DRINK  \u00b7  ALL NATURAL', '#6b2200', int(30 * u))
    for i, k in enumerate(strips): pill(d, (i + .5) * W / 3, H * .87 - 50 * u, FK[k][1].replace('SPARKLING ', ''), FK[k][0], int(28 * u))
    save(im, key)

# the three real Frütons: botanical iced tea, their own labels (wide and mid)
lab = Image.open(MR + 'studio/fruton-tea.jpg').convert('RGB'); lw, lh = lab.size; bands = [(int(lh * a), int(lh * b)) for a, b in [(.03, .325), (.355, .64), (.67, .955)]]
for key, W, H in [('fruton-tea', 1920, 1080), ('fruton-tea-mid', 1500, 1200)]:
    im = Image.new('RGB', (W, H), (236, 231, 214)); d = ImageDraw.Draw(im); u = H / 1080; m = W * .13; cw = (W - 2 * m) / 3
    for i, (y0, y1) in enumerate(bands):
        crop = lab.crop((int(lw * .06), y0, int(lw * .94), y1)); crop = ImageOps.contain(crop, (int(cw - 20), int(H * .5)))
        im.paste(crop, (int(m + i * cw + (cw - crop.size[0]) / 2), int(H * .33 + (H * .5 - crop.size[1]) / 2)))
    text(d, (W / 2, H * .17), 'Früton', SANSI(int(140 * u), 900), (96, 112, 40), 'mm', shadow=False)
    text(d, (W / 2, H * .27), 'BOTANICAL ICED TEA', SANS(int(40 * u), 800), (63, 84, 24), 'mm', track=12, shadow=False)
    tl = 'KIWI GT  \u00b7  MANOR MELLON  \u00b7  MANGO MOJITO'; ff = SANS(int(34 * u), 700)
    while d.textlength(tl, font=ff) + 6 * len(tl) > W - 2 * m: ff = SANS(ff.size - 2, 700)
    text(d, (W / 2, H * .87), tl, ff, (63, 84, 24), 'mm', track=6, shadow=False)
    save(im, key)

json.dump(ADS, open('/home/claude/ads/ads.json', 'w'))
