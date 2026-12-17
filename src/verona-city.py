#!/usr/bin/env python3
"""
REPO: moon-racer/src/verona-city.py · 17 Dec 2026
VERONA'S BUILDINGS for grounds.html's city (the same columns as New York's): every building inside the Adige bend
and Veronetta from OpenStreetMap (© OpenStreetMap contributors, ODbL), fetched by the osm-fetch workflow as osm.json.
Each column is [skin, height, e0, n0, e1, n1, …], the footprint counter-clockwise in metres east and north of the
site (Piazza delle Erbe, 45.4430 N, 10.9973 E). Heights: OSM's height where it is mapped (the Torre dei Lamberti
84 m, San Zeno's campanile 62 m), else its storeys at 3.4 m, else three or four storeys (the old centre's habit).
Skins: churches wear Verona's Romanesque bands of tufo and brick; palaces and public buildings pale stone; houses a
mix of ochre and rose plaster, brick, and frescoed fronts (more of those near the Erbe, as the Mazzanti houses).
Left out, to be built as themselves: the Arena (its OSM outline is a solid ring), the bridges, canopies and stands.
Run:  python3 src/verona-city.py path/to/osm.json
"""
import json, math, sys, hashlib, os
LAT0, LON0, M_LAT, M_LON = 45.4430, 10.9973, 110574, 111320
COS = math.cos(math.radians(LAT0))
ARENA = (45.43903, 10.99439, 90)        # centre and radius (m): nothing of OSM's stands here; the Arena is built apart
SKINS = ['ochre', 'rose', 'fresco', 'brick', 'stripes', 'stone']
def en(p): return ((p['lon'] - LON0) * M_LON * COS, (p['lat'] - LAT0) * M_LAT)
def h01(s, salt=''):
    return int(hashlib.md5((str(s) + salt).encode()).hexdigest()[:8], 16) / 0xffffffff
def num(v):
    try: return float(str(v).replace(',', '.').split()[0])
    except Exception: return None
def simplify(pts, tol=.6):
    out = list(pts)
    changed = True
    while changed and len(out) > 4:
        changed = False
        for i in range(len(out)):
            a, b, c = out[i - 1], out[i], out[(i + 1) % len(out)]
            area2 = abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]))
            if area2 / (math.hypot(c[0] - a[0], c[1] - a[1]) + 1e-6) < tol: out.pop(i); changed = True; break
    return out
d = json.load(open(sys.argv[1]))
cols, skipped = [], {}
ax, an = en({'lat': ARENA[0], 'lon': ARENA[1]})
for e in d['elements']:
    t = e.get('tags', {}); b = t.get('building')
    if not b or b in ('roof', 'grandstand', 'construction', 'carport', 'no', 'ruins') or t.get('man_made') == 'bridge' or t.get('bridge'):
        skipped[b] = skipped.get(b, 0) + 1; continue
    ring = None
    if e['type'] == 'way' and 'geometry' in e: ring = e['geometry']
    elif e['type'] == 'relation':
        outs = [m for m in e.get('members', []) if m.get('role') == 'outer' and 'geometry' in m]
        if outs: ring = max(outs, key=lambda m: len(m['geometry']))['geometry']
    if not ring or len(ring) < 4: continue
    pts = [en(p) for p in ring]
    if pts[0] == pts[-1]: pts = pts[:-1]
    cx = sum(p[0] for p in pts) / len(pts); cn = sum(p[1] for p in pts) / len(pts)
    if math.hypot(cx - ax, cn - an) < ARENA[2]: skipped['arena'] = skipped.get('arena', 0) + 1; continue
    area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2
    if abs(area) < 6: continue
    if area < 0: pts = pts[::-1]                         # counter-clockwise in (east, north)
    pts = simplify(pts)
    h = num(t.get('height'))
    if not h:
        lv = num(t.get('building:levels'))
        if lv: h = lv * 3.4 + 1.2
        elif b in ('hut', 'shed', 'garage', 'garages', 'kiosk'): h = 3.2
        elif b in ('church', 'chapel', 'cathedral', 'basilica'): h = 16 + 6 * h01(e['id'], 'h')
        else: h = (3 if h01(e['id'], 'lv') < .55 else 4) * 3.4 + 1.2
    h = max(3, min(110, h))
    if b in ('church', 'chapel', 'cathedral', 'basilica') or t.get('amenity') == 'place_of_worship' or t.get('man_made') == 'tower' and 'bell' in t.get('tower:type', ''): sk = 4
    elif b in ('government', 'public', 'palace', 'castle', 'civic', 'museum') or t.get('name', '').startswith('Palazzo'): sk = 5
    else:
        r, near = h01(e['id'], 'sk'), math.hypot(cx, cn) < 260
        sk = 2 if r < (.45 if near else .14) else (0 if r < .50 else 1 if r < .74 else 3 if r < .90 else 5)
    col = [sk, round(h, 1)]
    for p in pts: col += [round(p[0], 1), round(p[1], 1)]
    cols.append(col)
out = {'_about': 'Verona\'s buildings from OpenStreetMap (© OpenStreetMap contributors, ODbL), built by src/verona-city.py. Columns: [skin, height, e0, n0, …], counter-clockwise, metres east and north of Piazza delle Erbe.',
       'origin': [LAT0, LON0], 'skins': SKINS, 'p': cols}
os.makedirs('grounds/verona', exist_ok=True)
json.dump(out, open('grounds/verona/city.json', 'w'), separators=(',', ':'))
print(len(cols), 'buildings;', 'left out:', skipped, '·', os.path.getsize('grounds/verona/city.json') // 1024, 'KB')
from collections import Counter; print(Counter(SKINS[c[0]] for c in cols))
