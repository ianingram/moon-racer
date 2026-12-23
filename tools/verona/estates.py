# (21 Dec, Ian: "beyond the city, large estates based on the Capulet house, attached to large farms on the hills: grapes, orange
# groves, olive groves, horse pasture, all round the city; each farm a manor house and other quarters ... water screws and small
# canals with boat traffic; livestock and other such buildings") the country outside the Venetian walls (OSM historic=citywalls,
# traced by hand into INSIDE): the modern town beyond them is taken away (city.keepIn), and the land laid out in estates.
# Run last: quarter.py, quarters.py, fill.py, estates.py.
import json, math, random, sys, pickle
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, nearest_points
REPO = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/mr'
V = json.load(open(REPO + '/grounds/verona.json')); MJ = json.load(open(REPO + '/models.json')); G = json.load(open(REPO + '/grounds/verona/greens.json'))
life = json.load(open(REPO + '/grounds/verona/life.json'))
INSIDE = Polygon([(-1250, 520), (-1360, 560), (-1350, 300), (-1600, 30), (-1500, -300), (-1400, -650), (-1340, -950), (-1280, -1250), (-1240, -1420), (-900, -1420),
                  (-600, -1480), (-300, -1520), (-60, -1520), (330, -850), (650, -860), (1000, -950), (950, -500), (930, 0), (1000, 600), (1050, 900), (400, 950), (-200, 950),
                  (-1150, 950), (-1150, 600)])
REG = box(-1990, -1990, 1190, 1090)
water = []
for w in life['water']:
    p = [(w[i], w[i + 1]) for i in range(0, len(w) - 1, 2)]
    if len(p) >= 3: P = Polygon(p); water.append(P if P.is_valid else P.buffer(0))
for K in V['canals']: q = K['poly']; water.append(Polygon([(q[i], q[i + 1]) for i in range(0, len(q), 2)]))
WATER = unary_union(water)
RIVER = max(getattr(WATER, 'geoms', [WATER]), key=lambda g: g.area)
OUT = REG.difference(INSIDE.buffer(2)).difference(WATER.buffer(25))
lms = unary_union([Point(l['at']).buffer(60) for l in V['landmarks'] if 'at' in l])
D2R = math.pi / 180
def brg(v): return math.degrees(math.atan2(v[0], v[1])) % 360
def heading(dY): return round(((-brg(dY) + 180) % 360) - 180, 1)
TINTS = [{"plaster": "#f3d9b0", "fresco": "#f0e0c8", "shut": "#6a7a5a"}, {"plaster": "#f2c8b4", "fresco": "#f6d8cc", "shut": "#8a9aa8"}, {"plaster": "#f6ecc8", "fresco": "#f0e8d0", "shut": "#5a6a8a"},
         {"plaster": "#e8b8a0", "fresco": "#f0d0c0", "shut": "#7a9a7a"}, {"plaster": "#efe2d0", "fresco": "#e8dcd0", "shut": "#a06a5a"}, {"plaster": "#f0d0a0", "fresco": "#f2dcc0", "shut": "#6a7a8a"}]
PW, PD, STEP_X, STEP_Y = 270, 210, 310, 250   # a parcel, and the lanes between
random.seed(7)
parcels = []
OUTP = REG.difference(INSIDE.buffer(30)).difference(WATER.buffer(25))
for gx in range(-1990, 1190, STEP_X // 2):
    for gy in range(-1990, 1090, STEP_Y // 2):
        R = box(gx, gy, gx + PW, gy + PD)
        if R.intersection(OUTP).area < .9 * R.area or R.intersects(lms): continue
        if any(R.buffer(35).intersects(p) for p in parcels): continue
        parcels.append(R)
print(len(parcels), 'estates')
models, levels, fields, builds, poplars, canals, screws = [], [], [], [], [], [], []
CROPS = ['vine', 'olive', 'orange', 'horse', 'cattle', 'sheep']
for k, R in enumerate(parcels):
    x0, y0, x1, y1 = R.bounds; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    # the house faces the city: its side is the one nearest the town
    sides = {'w': ((x0, cy), (-1, 0)), 'e': ((x1, cy), (1, 0)), 's': ((cx, y0), (0, -1)), 'n': ((cx, y1), (0, 1))}
    sd = min(sides, key=lambda s: math.hypot(sides[s][0][0] + sides[s][1][0] * 200 - 0, sides[s][0][1] + sides[s][1][1] * 200 + 300))
    E, dY = sides[sd]; ni = (-dY[0], -dY[1]); dX = (dY[1], -dY[0])
    across = PD if sd in 'ew' else PW; deep = PW if sd in 'ew' else PD
    L0 = (E[0] + ni[0] * 34, E[1] + ni[1] * 34)   # the manor's street line: a forecourt and the drive in front
    O = (L0[0] + ni[0] * 29, L0[1] + ni[1] * 29); cxy = (-2.55, -2.0)
    Gm = (O[0] + cxy[0] * dX[0] + cxy[1] * dY[0], O[1] + cxy[0] * dX[1] + cxy[1] * dY[1])
    eid = 'verona-estate-%d-manor' % k
    models.append({"id": eid, "site": "verona", "name": "A manor house in the country", "lat": 45.443, "lon": 10.9973, "offset": [round(Gm[0], 2), round(Gm[1], 2)], "heading": heading(dY),
                   "seat": "min", "scale": 1, "ao": True, "share": True, "file": "grounds/verona/neighbour.glb", "status": "ok", "tint": TINTS[k % len(TINTS)]})
    levels.append({"name": eid, "at": [round(Gm[0], 1), round(Gm[1], 1)], "brg": round(brg(dX), 1), "half": [20, 34], "blend": 22})
    # the mews beside it: stables, the carriage house, the paddock
    side = 1 if k % 2 else -1; Om = (L0[0] + ni[0] * 30 + dX[0] * side * 62, L0[1] + ni[1] * 30 + dX[1] * side * 62)
    if across > 240:
        mid = 'verona-estate-%d-mews' % k
        models.append({"id": mid, "site": "verona", "name": "The estate's stables and carriage house", "lat": 45.443, "lon": 10.9973, "offset": [round(Om[0], 2), round(Om[1], 2)], "heading": heading(dY),
                       "seat": "min", "scale": 1, "ao": True, "share": True, "file": "grounds/verona/mews.glb", "status": "ok"})
        levels.append({"name": mid, "at": [round(Om[0], 1), round(Om[1], 1)], "brg": round(brg(dX), 1), "half": [35, 29], "blend": 20})
    # the farm on the other side: a barn, the cow house, the granary with its dovecote, the farmhands' cottages, the press house
    Ob = (L0[0] + ni[0] * 22, L0[1] + ni[1] * 22); fx = -side
    for (u, w, bw, bd, bh, kind) in [(52, 0, 26, 12, 8, 'barn'), (84, 6, 22, 9, 5.5, 'cowhouse'), (60, 30, 7, 7, 13, 'granary'), (90, 32, 18, 7, 6, 'cottages'), (58, 52, 14, 9, 6.5, 'press')]:
        p = (Ob[0] + dX[0] * fx * u + ni[0] * w, Ob[1] + dX[1] * fx * u + ni[1] * w)
        builds.append([round(p[0], 1), round(p[1], 1), round(brg(dX), 1), bw, bd, bh, kind])
    # the drive: from the road to the gate between two lines of cypresses
    for t in range(4, 34, 6):
        for s_ in (-1, 1): q = (E[0] + ni[0] * t + dX[0] * s_ * 5, E[1] + ni[1] * t + dX[1] * s_ * 5); poplars.append([round(q[0], 1), round(q[1], 1), 13.0])
    # the lane the house faces, running on past the next estates' gates
    fields.append({"kind": "lane", "at": [round(E[0] + dY[0] * 7, 1), round(E[1] + dY[1] * 7, 1)], "brg": round(brg(dX), 1), "len": across + 70, "wid": 6})
    fields.append({"kind": "gravel", "at": [round(E[0] + ni[0] * 17, 1), round(E[1] + ni[1] * 17, 1)], "brg": round(brg(ni), 1), "len": 34, "wid": 7})
    # the land behind: three fields across, each its crop or its beasts
    d0 = 100; fd = deep - d0 - 8; fw = (across - 16) / 3
    hilly = cy > 300 or cx > 900
    pick = random.sample(['vine', 'vine', 'olive', 'olive', 'orange'] if hilly else ['orange', 'horse', 'cattle', 'sheep', 'vine', 'olive', 'horse'], 3)
    for j in range(3):
        a = -across / 2 + 8 + fw * (j + .5)
        c = (E[0] + ni[0] * (d0 + fd / 2) + dX[0] * a, E[1] + ni[1] * (d0 + fd / 2) + dX[1] * a)
        fields.append({"kind": pick[j], "at": [round(c[0], 1), round(c[1], 1)], "brg": round(brg(ni), 1), "len": round(fd, 1), "wid": round(fw - 6, 1), "seed": k * 3 + j})
        # a line of poplars between the fields
        if j:
            for t in range(0, int(fd), 9):
                q = (E[0] + ni[0] * (d0 + t + 4) + dX[0] * (a - fw / 2), E[1] + ni[1] * (d0 + t + 4) + dX[1] * (a - fw / 2)); poplars.append([round(q[0], 1), round(q[1], 1), 12.0])
    # in the plain near the river: a canal from the Adige to the farthest field, its water screw at the end lifting into the ditch
    if not hilly:
        tip = Point(E[0] + ni[0] * (deep + 9), E[1] + ni[1] * (deep + 9)); rp, _ = nearest_points(RIVER, tip)   # in the lane behind the fields
        if rp.distance(tip) < 900:
            L = LineString([(rp.x, rp.y), (tip.x, tip.y)])
            others = unary_union([p.buffer(-4) for i, p in enumerate(parcels)])
            if not L.intersects(others) and not L.intersects(INSIDE) and L.length > 60:
                ux, uy = (tip.x - rp.x) / L.length, (tip.y - rp.y) / L.length
                path = [[round(rp.x - ux * 8, 1), round(rp.y - uy * 8, 1)], [round(tip.x, 1), round(tip.y, 1)]]
                poly = LineString(path).buffer(3, cap_style=2).simplify(.5)
                canals.append({"name": "a farm canal", "w": 6, "path": path, "poly": [round(v, 1) for xy in poly.exterior.coords[:-1] for v in xy], "farm": True, "boats": 1 + (k % 2)})
                sp_ = (tip.x - ni[0] * 6.5, tip.y - ni[1] * 6.5); screws.append([round(sp_[0], 1), round(sp_[1], 1), round(math.atan2(-ni[0], ni[1]), 3)])   # lifting from the canal's head over the fields' edge
# take the modern town outside the walls away, and the old clear list's entries out there with it
V['city']['keepIn'] = [round(v, 1) for xy in INSIDE.exterior.coords[:-1] for v in xy]
MJ['models'] = [m for m in MJ['models'] if not m['id'].startswith('verona-estate-')] + models
V['levels'] = [l for l in V['levels'] if not l['name'].startswith('verona-estate-')] + levels
V['canals'] = [K for K in V['canals'] if not K.get('farm')]
V['country'] = {"_about": "(21 Dec) the estates outside the walls, made by estates.py: fields [kind vine|olive|orange|horse|cattle|sheep|gravel, centre, bearing of its length, len, wid], farm buildings [east, north, bearing, w, d, h, kind], water screws [east, north, yaw]",
                "fields": fields, "buildings": builds, "screws": screws, "canals": [{"path": K["path"], "w": 6, "boats": K["boats"]} for K in canals]}
G['poplars'] = [p for p in G['poplars'] if len(p) < 4] + [p + [1] for p in poplars]
def fpoly(F):
    b = F['brg'] * D2R; u = (math.sin(b), math.cos(b)); v = (u[1], -u[0]); c = F['at']; hl, hw = F['len'] / 2 - 1, F['wid'] / 2 - 1
    return Polygon([(c[0] + u[0] * a + v[0] * w, c[1] + u[1] * a + v[1] * w) for a, w in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))])
# the meadow: grass over all the country outside the walls that the fields do not take (6 m cells)
from shapely.prepared import prep
MEAD = OUT.difference(unary_union([fpoly(F) for F in fields if F['kind'] not in ('lane', 'gravel')])).difference(unary_union([Polygon([(K['poly'][i], K['poly'][i + 1]) for i in range(0, len(K["poly"]), 2)]).buffer(.3) for K in canals] or [Polygon()])).buffer(-1).buffer(1); C3 = 6.0; rows3 = []
for P in getattr(MEAD, 'geoms', [MEAD]):
    if P.area < 400: continue
    PP = prep(P); mnx, mny, mxx, mxy = P.bounds; y = math.floor(mny / C3) * C3
    while y < mxy:
        x = math.floor(mnx / C3) * C3; run = None
        while x <= mxx + C3:
            ins = x <= mxx and PP.contains(Point(x + C3 / 2, y + C3 / 2))
            if ins and run is None: run = x
            if not ins and run is not None: rows3.append([round(y, 1), round(run, 1), round(x, 1)]); run = None
            x += C3
        y += C3
G['rows3'] = rows3; G['cell3'] = C3; print(len(rows3), 'meadow rows')
json.dump(G, open(REPO + '/grounds/verona/greens.json', 'w'), separators=(',', ':'))
open(REPO + '/models.json', 'w').write(json.dumps(MJ, indent=1, ensure_ascii=False) + '\n')
open(REPO + '/grounds/verona.json', 'w').write(json.dumps(V, indent=1, ensure_ascii=False) + '\n')
print(len(models), 'houses;', len(fields), 'fields', {c: sum(1 for f in fields if f['kind'] == c) for c in CROPS}, len(builds), 'farm buildings;', len(canals), 'canals;', len(poplars), 'cypresses')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f, ax = plt.subplots(figsize=(12, 12)); ax.plot(*INSIDE.exterior.xy, 'k-')
for g in getattr(WATER, 'geoms', [WATER]): ax.fill(*g.exterior.xy, color='#5080c0', lw=0)
COL = dict(vine='#7a3a6a', olive='#8a9a6a', orange='#e08a2a', horse='#6ab04a', cattle='#4a8a3a', sheep='#aad08a', gravel='#ccc', lane='#bba')
for F in fields:
    b = F['brg'] * D2R; u = (math.sin(b), math.cos(b)); v = (u[1], -u[0]); c = F['at']; hl, hw = F['len'] / 2, F['wid'] / 2
    ax.fill(*zip(*[(c[0] + u[0] * a + v[0] * w, c[1] + u[1] * a + v[1] * w) for a, w in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))]), color=COL[F['kind']])
for m in models: ax.plot(m['offset'][0], m['offset'][1], 'rs' if 'manor' in m['id'] else 'bs')
for K in canals: ax.plot(*zip(*K['path']), 'c-', lw=3)
ax.set_xlim(-2000, 1200); ax.set_ylim(-2000, 1100); ax.set_aspect('equal'); plt.savefig('/tmp/estates.png', dpi=60, bbox_inches='tight')
