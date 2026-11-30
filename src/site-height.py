#!/usr/bin/env python3
"""
site-height.py · the ground's shape under each site (30 Nov 2026)

For every ground layer of every site in sites.json (near: zoom 13, close: zoom 14), fetches the matching
AWS Terrain Tiles (Terrarium PNGs: SRTM / Copernicus / national lidar where available, open data, no key),
covering exactly the same tiles as the picture, and writes a height map beside it:

    sites/<id>/near-h.png   sites/<id>/close-h.png      (1024 x 1024, half the picture's resolution)

Encoding is the stage packs' own: red = high byte, green = low byte of (metres + 100), blue = 0.
The ground entry in sites.json gets  "height": "sites/<id>/near-h.png", "hmin", "hmax".
Run:  python3 src/site-height.py            (every site)
      python3 src/site-height.py giza cape  (just those)
"""
import json, math, sys, io, time, urllib.request
import numpy as np
from PIL import Image
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
ZOOM = {'near': 13, 'close': 14}
def tx(lon, z): return (lon + 180) / 360 * 2 ** z
def ty(lat, z): r = math.radians(lat); return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z
def tile(z, x, y):
    for i in range(4):
        try:
            a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(URL.format(z=z, x=x, y=y), timeout=30).read())).convert('RGB'), np.float32)
            return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        except Exception as e: print('   retry', z, x, y, e); time.sleep(2 * (i + 1))
    raise SystemExit('could not fetch tile')
j = json.load(open('sites.json')); want = sys.argv[1:]
for s in j['sites']:
    if want and s['id'] not in want: continue
    for g in s.get('ground', []):
        name = g['file'].split('/')[-1][:-4]
        if name not in ZOOM: continue
        z = ZOOM[name]; N, S, W, E = g['bounds']
        x0, x1 = round(tx(W, z)), round(tx(E, z)); y0, y1 = round(ty(N, z)), round(ty(S, z))
        rows = [np.concatenate([tile(z, x, y) for x in range(x0, x1)], 1) for y in range(y0, y1)]
        h = np.concatenate(rows, 0)
        h = h.reshape(h.shape[0] // 2, 2, h.shape[1] // 2, 2).mean((1, 3))   # half resolution
        h = np.clip(np.where(h < -100, 0, h), -100, 9000)
        v = np.round(h + 100).astype(np.uint16)
        img = np.zeros(v.shape + (3,), np.uint8); img[..., 0] = v >> 8; img[..., 1] = v & 255
        out = 'sites/%s/%s-h.png' % (s['id'], name); Image.fromarray(img).save(out, optimize=True)
        g['height'] = out; g['hmin'] = round(float(h.min()), 1); g['hmax'] = round(float(h.max()), 1)
        print('  %s: %d px, %.0f–%.0f m' % (out, v.shape[0], h.min(), h.max()))
json.dump(j, open('sites.json', 'w'), ensure_ascii=False, indent=1)
print('sites.json updated')
