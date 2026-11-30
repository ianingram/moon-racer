#!/usr/bin/env python3
"""
REPO: moon-racer/src/site-ground.py
THE GROUND UNDER EACH SITE — for cockpit.html.

For every site in sites.json, stitches two pictures of the ground from the Sentinel-2 cloudless mosaic by EOX
(the 2016 layer: CC BY 4.0, contains modified Copernicus Sentinel data 2016):
  sites/<id>/wide.jpg   zoom 10, 6 x 6 tiles (1536 px, about 230 km across at the equator)
  sites/<id>/near.jpg   zoom 13, 8 x 8 tiles (2048 px, about 39 km across at the equator)
  sites/<id>/close.jpg  zoom 14, 8 x 8 tiles (2048 px, about 20 km) — for sites with a full briefing ("ready") or 3D structures (models.json)
(near and close centred on the site's 'focus' [lat, lon] when it has one — the Cape's is on Launch Complex 39)
and writes their bounds [north, south, west, east] into the site's "ground" in sites.json. The cockpit lays them
under the airship, wide first, near on top, over the Blue Marble everywhere else.

Run in the sandbox (Ian never needs to):  python3 src/site-ground.py [site ...]
"""
import io, json, math, os, sys, time, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
LAYERS = [('wide', 10, 6, 74), ('near', 13, 8, 76)]

def tile_xy(lat, lon, z):
    n = 2 ** z; x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y
def tile_lat(y, z):
    n = math.pi - 2 * math.pi * y / 2 ** z; return math.degrees(math.atan(math.sinh(n)))
def tile_lon(x, z): return x / 2 ** z * 360 - 180

def fetch(z, x, y):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL.format(z=z, x=x, y=y), headers={'User-Agent': 'MoonRacer/1.0'}), timeout=30) as r:
                return Image.open(io.BytesIO(r.read())).convert('RGB')
        except Exception as e:
            time.sleep(1 + k)
    return Image.new('RGB', (256, 256), (40, 70, 100))

def build(site):
    out = []; os.makedirs(os.path.join(ROOT, 'sites', site['id']), exist_ok=True)
    for name, z, n, q in LAYERS + ([('close', 14, 8, 80)] if site.get('ready') or site['id'] in MODEL_SITES else []):
        clat, clon = site.get('focus', [site['lat'], site['lon']]) if name != 'wide' else (site['lat'], site['lon'])   # near and close centre on the site's focus if it has one
        fx, fy = tile_xy(clat, clon, z); x0 = int(round(fx - n / 2)); y0 = int(round(fy - n / 2))
        im = Image.new('RGB', (256 * n, 256 * n))
        for j in range(n):
            for i in range(n): im.paste(fetch(z, x0 + i, y0 + j), (256 * i, 256 * j))
        f = f"sites/{site['id']}/{name}.jpg"; im.save(os.path.join(ROOT, f), quality=q, optimize=True)
        b = [round(tile_lat(y0, z), 6), round(tile_lat(y0 + n, z), 6), round(tile_lon(x0, z), 6), round(tile_lon(x0 + n, z), 6)]
        out.append({'file': f, 'bounds': b})
        print(f"  {f}: {im.size[0]} px, N {b[0]} S {b[1]} W {b[2]} E {b[3]}, {os.path.getsize(os.path.join(ROOT, f)) // 1024} KB", flush=True)
    return out

data = json.load(open(os.path.join(ROOT, 'sites.json')))
# sites with 3D structures (models.json) get the close layer too, so the structures stand on fine ground
try: MODEL_SITES = {m['site'] for m in json.load(open(os.path.join(ROOT, 'models.json')))['models']}
except FileNotFoundError: MODEL_SITES = set()
want = sys.argv[1:]
for s in data['sites']:
    if want and s['id'] not in want: continue
    print(s['id']); s['ground'] = build(s)
json.dump(data, open(os.path.join(ROOT, 'sites.json'), 'w'), indent=1, ensure_ascii=False)
print('sites.json updated')
