"""Open Burger: the campaign (screens wide/mid/tall, bus king, bus shelter) from the Gemini paintings, the brand set in type."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, json
T = '/home/claude/ob-takes/'; OUT = '/home/claude/moon-racer/grounds/nyc/ads/'; GF = '/usr/share/fonts/truetype/google-fonts/'
def vf(p, s, w):
    f = ImageFont.truetype(p, s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
SERIF = lambda s, w=900: vf(GF + 'ofl/gelasio/Gelasio[wght].ttf', s, w)
SANS = lambda s, w=700: vf(GF + 'ofl/montserrat/Montserrat[wght].ttf', s, w)
RED, GREEN, CREAM, INK = (178, 38, 28), (47, 93, 42), (255, 248, 234), (40, 26, 18)
def cover(im, W, H, cx=.5, cy=.5):
    w, h = im.size; s = max(W / w, H / h); im = im.resize((round(w * s), round(h * s)), Image.LANCZOS); x = round((im.size[0] - W) * cx); y = round((im.size[1] - H) * cy); return im.crop((x, y, x + W, y + H))
def tracked(d, xy, s, f, fill, tr, anchor='mm'):
    w = sum(d.textlength(c, font=f) for c in s) + tr * (len(s) - 1); x, y = xy
    if anchor[0] == 'm': x -= w / 2
    for c in s: d.text((x, y), c, font=f, fill=fill, anchor='l' + anchor[1]); x += d.textlength(c, font=f) + tr
def badge(d, cx, cy, r):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=RED); d.ellipse((cx - r * .86, cy - r * .86, cx + r * .86, cy + r * .86), outline=CREAM, width=max(2, int(r * .04)))
    d.text((cx, cy - r * .18), 'OPEN', font=SANS(int(r * .3), 800), fill=CREAM, anchor='mm'); d.text((cx, cy + r * .2), '24/7', font=SANS(int(r * .48), 900), fill=CREAM, anchor='mm')
def logo(d, cx, y, size, maxw):
    f = SERIF(size)
    while d.textlength('OPEN BURGER', font=f) > maxw: f = SERIF(f.size - 4)
    d.text((cx + 3, y + 4), 'OPEN BURGER', font=f, fill=(120, 30, 20), anchor='mm'); d.text((cx, y), 'OPEN BURGER', font=f, fill=RED, anchor='mm'); return f.size
ADS = []
def save(im, k, extra=None):
    im = im.convert('RGB'); im.save(OUT + k + '.jpg', quality=86); a = {'k': k, 'a': round(im.size[0] / im.size[1], 3), 'lum': int(np.asarray(im.convert('L')).mean()), 'w': 2, 'strict': True}
    if extra: a.update(extra)
    ADS.append(a); print(k, im.size, a['lum'])
wide, tall, board = Image.open(T + 'ob-wide-gemini-2_5-flash-image-1.png').convert('RGB'), Image.open(T + 'ob-tall-gemini-2_5-flash-image-0.png').convert('RGB'), Image.open(T + 'ob-board-gemini-2_5-flash-image-1.png').convert('RGB')
for k, W, H in [('ob-wide', 1920, 1080), ('ob-mid', 1500, 1200)]:
    im = cover(wide, W, H, .5, .85); d = ImageDraw.Draw(im); m = W * .13; u = H / 1080
    br = 92 * u; f = SERIF(int(150 * u))
    while d.textlength('OPEN BURGER', font=f) > W - 2 * m - 2 * br - 40 * u: f = SERIF(f.size - 4)
    tw = d.textlength('OPEN BURGER', font=f); x0 = (W - tw - 2 * br - 40 * u) / 2; cx = x0 + tw / 2
    fs = logo(d, cx, H * .17, f.size, 1e9); tracked(d, (cx, H * .17 + fs * .62), 'ROOFTOP  \u00b7  TIMES SQUARE', SANS(int(34 * u), 700), GREEN, int(8 * u))
    badge(d, x0 + tw + 40 * u + br, H * .17 + 14 * u, br)
    tf = SANS(int(26 * u), 700); t = 'UP THE ELEVATOR IN THE AMENTI STUDIOS THEATER'; tw2 = sum(d.textlength(c, font=tf) for c in t) + 4 * u * (len(t) - 1)
    d.rounded_rectangle((W / 2 - tw2 / 2 - 26 * u, H * .87 - 30 * u, W / 2 + tw2 / 2 + 26 * u, H * .87 + 30 * u), radius=int(30 * u), fill=CREAM)
    tracked(d, (W / 2, H * .87), t, tf, INK, int(4 * u))
    save(im, k)
for k, W, H in [('ob-tall', 1080, 1640), ('ob-shelter', 1080, 1560)]:
    im = cover(tall, W, H, .5, .7); d = ImageDraw.Draw(im); u = W / 1080
    fs = logo(d, W / 2, H * .16, 140, W * .74); tracked(d, (W / 2, H * .16 + fs * .62), 'ROOFTOP  \u00b7  TIMES SQUARE', SANS(32, 700), GREEN, 7)
    badge(d, W * .73, H * .33, 100)
    tf = SANS(24, 700); t = 'AMENTI STUDIOS THEATER  \u00b7  TAKE THE ELEVATOR'; tw2 = sum(d.textlength(c, font=tf) for c in t) + 3 * (len(t) - 1)
    d.rounded_rectangle((W / 2 - tw2 / 2 - 24, H * .87 - 28, W / 2 + tw2 / 2 + 24, H * .87 + 28), radius=28, fill=CREAM)
    tracked(d, (W / 2, H * .87), t, tf, INK, 3)
    save(im, k)
# the bus king: long and low
W, H = 2400, 380; im = Image.new('RGB', (W, H), (248, 246, 240)); p = cover(board, 1500, H, .85, .55); im.paste(p, (W - 1500, 0))
g = Image.new('L', (420, H), 0); gd = ImageDraw.Draw(g)
for x in range(420): gd.line((x, 0, x, H), fill=int(255 * (1 - x / 420)))
im.paste(Image.new('RGB', (420, H), (248, 246, 240)), (W - 1500, 0), g)
d = ImageDraw.Draw(im); f = SERIF(150)
d.text((60 + 3, H / 2 - 30 + 4), 'OPEN BURGER', font=f, fill=(120, 30, 20), anchor='lm'); d.text((60, H / 2 - 30), 'OPEN BURGER', font=f, fill=RED, anchor='lm')
tracked(d, (64, H / 2 + 90), 'ROOFTOP \u00b7 TIMES SQUARE', SANS(40, 700), GREEN, 8, 'lm'); badge(d, 60 + d.textlength('OPEN BURGER', font=f) + 175, H / 2, 125)
im.save(OUT + 'ob-bus.jpg', quality=86); print('ob-bus', im.size)
json.dump(ADS, open('/home/claude/ads/ob.json', 'w'))
