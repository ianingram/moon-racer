# (21 Dec 2026, Ian: "build out the entire map ... take this ground plan and export it to different areas") the quarter generator.
# A quarter is a line (a street, or a quay along the river) and a pattern of pieces laid along it, on one side or both: palazzi
# with their gardens, garden walks, public gardens, tennis grounds, mews. Each piece stands square to the line where it stands.
# The generator clears the old town's houses off the pieces and a walk round them, levels the ground under each piece, and
# greens everything left open (lawn and trees, drawn by the game), then writes models.json, verona.json and greens.json.
import json, math, random, sys
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
REPO = sys.argv[1]
D2R = math.pi / 180
# the pieces: Blender extents (x across the plot along the line, y from the back of the plot to the line), bbox centre, file
PIECE = {'house': dict(x=(-20, 14.9), cxy=(-2.55, -2.0), file='neighbour', depth=64),
         'strip': dict(x=(-6.48, 6.48), cxy=(0.0, -3.965), file='strip', depth=60),
         'park': dict(x=(-17.35, 17.35), cxy=(0.0, -3.965), file='park', depth=60),
         'tennis': dict(x=(-35.6, 35.8), cxy=(.123, -.135), file='tennis', depth=56, rot=True),
         'mews': dict(x=(-33.1, 33.0), cxy=(-.05, -.132), file='mews', depth=53, rot=True)}
TINTS = [{"plaster": "#f3d9b0", "fresco": "#f0e0c8", "shut": "#b07a6a"}, {"plaster": "#f2c8b4", "fresco": "#f6d8cc", "shut": "#8a9aa8"},
         {"plaster": "#f6ecc8", "fresco": "#f0e8d0", "shut": "#9a8a6a"}, {"plaster": "#e8b8a0", "fresco": "#f0d0c0", "shut": "#7a9a7a"},
         {"plaster": "#efe2d0", "fresco": "#e8dcd0", "shut": "#a06a5a"}, {"plaster": "#f0d0a0", "fresco": "#f2dcc0", "shut": "#6a7a8a"},
         {"plaster": "#e6c4b8", "fresco": "#eed6cc", "shut": "#8a7a5a"}]
MONTAGUE = {"plaster": "#dfe0d8", "fresco": "#d8dce4", "shut": "#3a4a6a"}   # the Montagues: pale stone and blue shutters
def brg(v): return math.degrees(math.atan2(v[0], v[1])) % 360
def unit(v): l = math.hypot(*v); return (v[0] / l, v[1] / l)

city = json.load(open(REPO + '/grounds/verona/city.json')); life = json.load(open(REPO + '/grounds/verona/life.json'))
V = json.load(open(REPO + '/grounds/verona.json')); MJ = json.load(open(REPO + '/models.json'))
water = []
for w in life['water']:
    pts = [(w[i], w[i + 1]) for i in range(0, len(w) - 1, 2)]
    if len(pts) >= 3: P = Polygon(pts); water.append(P if P.is_valid else P.buffer(0))
# (21 Dec, Ian: "real water ways ... we can build off them") the canals of 1597, from OSM's lines of the streets laid over them
# (Interrato dell'Acqua Morta, the Adigetto): their water joins the river's in the game
CANALS = [dict(name='the Acqua Morta', w=28, path=[[361.6, 379.0], [372.8, 361.0], [390.0, 336.8], [392.4, 333.6], [435.7, 278.7], [451.0, 262.4], [475.6, 238.2], [498.5, 213.8], [504.6, 206.8], [508.8, 199.2], [513.1, 189.3], [515.3, 183.4], [523.1, 162.3], [529.9, 137.1], [532.6, 125.2], [535.7, 112.0], [537.4, 104.8], [539.3, 93.1], [541.6, 68.6], [542.1, 51.3], [542.1, 36.7], [542.0, 23.3], [541.5, 9.5], [540.4, -2.0], [539.3, -11.3], [537.1, -25.6], [533.3, -42.5], [530.8, -53.0], [527.9, -64.5], [524.9, -74.0], [517.5, -91.2], [516.1, -94.2], [509.9, -106.5], [506.4, -113.9], [505.0, -117.5], [494.6, -143.3], [467.8, -204.7], [465.0, -210.9], [432.5, -283.2], [416.2, -319.2], [409.0, -335.2], [402.7, -349.1], [396.1, -365.2], [390.7, -377.4], [385.0, -392.7]]),
          dict(name='the Adigetto', w=14, path=[[-912.7, -266.7], [-830.2, -382.5], [-758.9, -472.1], [-597.7, -577.2], [-531.8, -543.9], [-258.6, -651.2], [-176.3, -700.4], [-111.2, -765.8], [-31.7, -839.4], [192.8, -912.7], [203.3, -990.7]])]
def extend(path, d):
    import math
    (a, b), (c, e) = path[0], path[1]; L = math.hypot(c - a, e - b); p0 = [a - (c - a) / L * d, b - (e - b) / L * d]
    (a, b), (c, e) = path[-1], path[-2]; L = math.hypot(c - a, e - b); p1 = [a - (c - a) / L * d, b - (e - b) / L * d]
    return [p0] + path + [p1]
for K in CANALS:
    K['path'] = [[round(x, 1), round(y, 1)] for x, y in LineString(extend(K['path'], 25)).simplify(1.5).coords]
    P = LineString(K['path']).buffer(K['w'] / 2, cap_style=2, join_style=1).simplify(.8)
    K['poly'] = [round(v, 1) for xy in P.exterior.coords[:-1] for v in xy]
    water.append(P)
WATER = unary_union(water)
protect = [Point(l['at']).buffer(45) for l in V['landmarks'] if 'at' in l] + [Point(o['at']).buffer(o.get('protect', 0)) for o in V['objectives'] if 'at' in o and o.get('protect')]
BRIDGES = [dict(name='Ponte Nuovo', a=[276, -39], b=[376, -37], w=8.5, spans=[15, 17, 18, 17, 15], stone=[0, 1, 2, 3, 4], allStone=True, deck=9.5, tower=False, ramps=14),
           dict(name='Ponte Navi', a=[272, -410], b=[376, -427], w=9, spans=[15, 17, 19, 17, 15], stone=[1, 2, 3], deck=10, tower=True, ramps=14)]
for B in BRIDGES:   # the bridges and the streets onto them stay open: no plot across their approaches
    ax, ay = B['a']; bx, by = B['b']; L = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L
    protect.append(LineString([(ax - ux * 45, ay - uy * 45), (bx + ux * 45, by + uy * 45)]).buffer(B['w'] / 2 + 6, cap_style=2))
for K in CANALS:
    CL = LineString(K['path']); got = []
    for st in life['streets']:
        if st[0] < 1 or len(st) < 5: continue
        X = LineString([(st[i], st[i + 1]) for i in range(1, len(st) - 1, 2)]).intersection(CL)
        for q in getattr(X, 'geoms', [X]):
            if q.is_empty or q.geom_type != 'Point' or any(math.hypot(q.x - g[0], q.y - g[1]) < 45 for g in got): continue
            a = CL.project(q); p1 = CL.interpolate(max(0, a - 3)); p2 = CL.interpolate(min(CL.length, a + 3)); tx, ty = unit((p2.x - p1.x, p2.y - p1.y)); nx, ny = -ty, tx; h = K['w'] / 2 + 3
            got.append((q.x, q.y))
            BRIDGES.append(dict(name='a bridge over ' + K['name'], a=[round(q.x - nx * h, 1), round(q.y - ny * h, 1)], b=[round(q.x + nx * h, 1), round(q.y + ny * h, 1)], w=5, spans=[11, 11] if K['w'] > 20 else [11], stone=[0, 1], allStone=True, deck=4.2, tower=False, ramps=7))
            protect.append(LineString([(q.x - nx * (h + 20), q.y - ny * (h + 20)), (q.x + nx * (h + 20), q.y + ny * (h + 20))]).buffer(5, cap_style=2))
    print(K['name'], len(got), 'bridges')
PROTECT = unary_union(protect) if protect else Polygon()

# the quarters (Ian, 21 Dec): the waterfront most developed. Lines are [east, north] points; 'side' is the unit vector inland
QUARTERS = [
 dict(id='east-bank', name='the Montague waterfront (the old town\u2019s east bank)', quay=8, side=(-1, 0),
      line=[(282, 250), (284, 60), (286, -100), (291, -260), (290, -360), (281, -440)],
      pattern=['house', 'strip', 'house', 'park', 'house', 'strip', 'house', 'house', 'strip', 'house', 'park', 'house', 'strip', 'house'],
      montague_north=-20),
 dict(id='veronetta', name='the Veronetta waterfront (the river\u2019s east bank)', quay=8, side=(1, 0),
      line=[(370, 330), (372, 60), (375, -100), (378, -300), (372, -430)],
      pattern=['house', 'strip', 'house', 'house', 'park', 'house', 'strip', 'house', 'tennis', 'house', 'strip', 'house', 'mews', 'house', 'strip', 'house']),
]
GAP = 5.0
# (21 Dec, Ian: "the wide avenue from the forum to the Capulet residence should be lined with trees and well manicured, the houses
# facing it with the open square shape and greenery round them ... the green avenues should also extend south-west towards the
# canal") two boulevards out from the Arena's sunk lawns: north-east to Via Cappello, square to the Capulets' gate at the last;
# south-west to the Adigetto. 14 m of flags, a 5 m lawn verge each side with a row of stone pines, palazzi facing it both sides
from shapely import affinity
from shapely.ops import nearest_points
_AR = [l for l in V['landmarks'] if l.get('kind') == 'arena'][0]; _AC = _AR['at']; _ab = _AR['brg'] * D2R
_um = (math.sin(_ab), math.cos(_ab)); _vm = (_um[1], -_um[0])
_outs = []
for sg in (-1, 1):
    for dd, ax in ((_AR['a'], _um), (_AR['b'], _vm)):
        dr = (ax[0] * sg, ax[1] * sg); r = dd + 28 + 17 + 17 + 5 + 4.5 + 12 + 10 + 12; _outs.append(((_AC[0] + dr[0] * r, _AC[1] + dr[1] * r), dr))
def _pick(b): return min(_outs, key=lambda o: abs(((brg(o[1]) - b + 180) % 360) - 180))
CP0, CU, CN = (27, -60), (0.5824, -0.8131), (0.8131, 0.5824)
_est = [m for m in MJ['models'] if m['id'] == 'verona-capulet-estate'][0]['offset']
_t = (_est[0] - CP0[0]) * CU[0] + (_est[1] - CP0[1]) * CU[1]; FRONT = (CP0[0] + CU[0] * _t, CP0[1] + CU[1] * _t)
KNEE = (FRONT[0] - CN[0] * 75, FRONT[1] - CN[1] * 75)
S_NE, _ = _pick(33); S_SW, d_sw = _pick(215)
_adg = LineString([c for c in CANALS if c['name'] == 'the Adigetto'][0]['path']); _foot = nearest_points(_adg, Point(S_SW))[0]
_dx, _dy = unit((_foot.x - S_SW[0], _foot.y - S_SW[1])); _cw = 7 + 6
END_SW = (_foot.x - _dx * _cw, _foot.y - _dy * _cw)
BOULEVARDS = [dict(id='arena-avenue', name='the Arena avenue', line=[S_NE, KNEE, FRONT]), dict(id='canal-avenue', name='the Adigetto avenue', line=[S_SW, END_SW])]
for B_ in BOULEVARDS: B_['line'] = [(round(p[0], 1), round(p[1], 1)) for p in B_['line']]; print(B_['id'], B_['line'], round(LineString(B_['line']).length), 'm')
ARENA_ZONE = affinity.rotate(affinity.scale(Point(_AC).buffer(1, 64), _AR['a'] + 104, _AR['b'] + 104), -_AR['brg'] + 90, origin=tuple(_AC))
for B_ in BOULEVARDS:
    (x0, y0), (x1, y1) = B_['line'][0], B_['line'][1]; t0 = unit((x1 - x0, y1 - y0))
    for sd, nm in ((1, 'left'), (-1, 'right')):
        QUARTERS.append(dict(id=B_['id'] + '-' + nm, name=B_['name'], quay=12, docks=False, side=(-t0[1] * sd, t0[0] * sd), line=B_['line'],
                             pattern=['house', 'strip', 'house', 'park', 'house', 'strip', 'house', 'house', 'strip', 'house', 'park', 'house']))

def walk_line(line, a):   # point and unit tangent at arc length a
    L = LineString(line); a = max(0, min(L.length, a)); p = L.interpolate(a); q = L.interpolate(min(L.length, a + 2)); r = L.interpolate(max(0, a - 2))
    return (p.x, p.y), unit((q.x - r.x, q.y - r.y)), L.length

existing = [Polygon(p) for p in json.load(open('/home/claude/estate/plots.json'))]   # the Capulet quarter's own plots
taken = unary_union(existing).buffer(3).union(ARENA_ZONE)
out, plots, levels, k, montague_named = [], [], [], 0, False
DOCKS = []
for Qd in QUARTERS:
    a = 4.0; n_ok = 0
    for i, kind in enumerate(Qd['pattern']):
        Pc = PIECE[kind]; xmn, xmx = Pc['x']
        for attempt in range(2):
            p, t, Ltot = walk_line(Qd['line'], a + (xmx - xmn) / 2)
            if a + (xmx - xmn) > Ltot: bad = True; break
            ni = Qd['side']; ni = unit((ni[0] - t[0] * (ni[0] * t[0] + ni[1] * t[1]), ni[1] - t[1] * (ni[0] * t[0] + ni[1] * t[1])))   # inland, square to the line here
            dY = (-ni[0], -ni[1]); dX = (dY[1], -dY[0]); sg = dX[0] * t[0] + dX[1] * t[1]
            m = 1 if sg < 0 else -1                       # mirror so the plot runs forward along the line the same way every time
            if kind in ('tennis', 'mews'): m = 1
            rel = sorted([xmn * m * sg, xmx * m * sg])
            cpos = a - rel[0]                             # arc position of the piece's x = 0
            p, t, _ = walk_line(Qd['line'], cpos)
            L0 = (p[0] + ni[0] * Qd['quay'], p[1] + ni[1] * Qd['quay'])   # the street line runs the quay's width inland of the river line
            O = (L0[0] + ni[0] * 29, L0[1] + ni[1] * 29)
            if kind in ('tennis', 'mews'): O = (L0[0] + ni[0] * (Pc['depth'] / 2 + 3), L0[1] + ni[1] * (Pc['depth'] / 2 + 3))
            def W(bx, by): return (O[0] + bx * m * dX[0] + by * dY[0], O[1] + bx * m * dX[1] + by * dY[1])
            yb, yf = (-34.3, 30) if kind not in ('tennis', 'mews') else (-Pc['depth'] / 2, Pc['depth'] / 2)
            poly = Polygon([W(xmn, yb), W(xmx, yb), W(xmx, yf), W(xmn, yf)])
            bad = poly.intersection(WATER).area > 4 or poly.intersects(PROTECT) or poly.intersects(taken)
            if not bad: break
            a += 6.0
        else: bad = True
        a = cpos + rel[1] + GAP
        if bad: continue
        cx, cy = Pc['cxy']; G = (O[0] + cx * m * dX[0] + cy * dY[0], O[1] + cx * m * dX[1] + cy * dY[1])
        eid = f"verona-q-{Qd['id']}-{i + 1}-{kind}"
        e = {"id": eid, "site": "verona", "name": {'house': 'A palazzo', 'strip': 'A garden walk', 'park': 'A public garden', 'tennis': 'A tennis ground', 'mews': 'A mews'}[kind] + ' of ' + Qd['name'],
             "lat": 45.443, "lon": 10.9973, "offset": [round(G[0], 2), round(G[1], 2)], "heading": round(((-brg(dY) + 180) % 360) - 180, 1),
             "seat": "min", "scale": 1, "ao": True, "share": True, "file": f"grounds/verona/{Pc['file']}.glb", "status": "ok"}
        if m == -1: e["mirror"] = True
        if kind == 'house':
            mont = Qd.get('montague_north') is not None and G[1] > Qd['montague_north']
            e["tint"] = MONTAGUE if mont else TINTS[k % len(TINTS)]; k += 1
            if mont and not montague_named: e["name"] = "The Montague house"; montague_named = True
        if Qd.get('quay') and Qd.get('docks', True):   # its landing stage, slip or barge at the quay in front of it
            Lp = (p[0], p[1]); out_dir = [round(-ni[0], 3), round(-ni[1], 3)]
            DOCKS.append({"at": [round(Lp[0] + ni[0] * 1.0, 1), round(Lp[1] + ni[1] * 1.0, 1)], "dir": out_dir, "kind": 'stage' if kind == 'house' else 'slip' if kind in ('park', 'strip') else 'ship'})
            if kind == 'house' and i % 3 == 2:
                p2, _, _ = walk_line(Qd['line'], cpos + rel[1] + GAP / 2); DOCKS.append({"at": [round(p2[0] + ni[0], 1), round(p2[1] + ni[1], 1)], "dir": out_dir, "kind": 'ship'})
        out.append(e); plots.append(poly); taken = taken.union(poly.buffer(2)); n_ok += 1
        levels.append({"name": eid, "at": [round(G[0], 1), round(G[1], 1)], "brg": round(brg((m * dX[0], m * dX[1])), 1), "half": [round((xmx - xmn) / 2 + 2, 1), round((yf - yb) / 2 + 2, 1)], "blend": 18})
    print(Qd['id'], n_ok, 'pieces')

# the quays: a paved walk along the water where the quarters front it
quays = unary_union([LineString(Qd['line']).buffer(Qd['quay'], cap_style=2) for Qd in QUARTERS]).difference(WATER)
# clear the old town off the pieces, the quays, and a walk round every piece; and off a ring round the Capulet quarter
CAP_RING = unary_union(existing).buffer(28, join_style=2)
# (21 Dec, Ian: "move the houses away from the colosseum, place large sand pits") the Arena stands clear: the houses round it go,
# and four big sand grounds lie round it, two across its ends and two along its sides
from shapely import affinity
AR = [l for l in V['landmarks'] if l.get('kind') == 'arena'][0]; AC = AR['at']; ab = AR['brg'] * D2R
um = (math.sin(ab), math.cos(ab)); vm = (um[1], -um[0])
ell = affinity.rotate(affinity.scale(Point(AC).buffer(1, 64), AR['a'] + 14, AR['b'] + 14), -AR['brg'] + 90, origin=tuple(AC))
# (21 Dec, second pass: "move it away twice the distance, and replace the area with vendors and stalls ... trees at the edge of
# each section and a proper lane and avenues") the grounds stand 28 m off the Arena's wall, not 14; the ring between is the market
GAP = 28
SANDS = []
for sg in (-1, 1):
    d = AR['a'] + GAP + 17; SANDS.append({"at": [round(AC[0] + um[0] * d * sg, 1), round(AC[1] + um[1] * d * sg, 1)], "brg": round((AR['brg'] + 90) % 360, 1), "len": 72, "wid": 34, "crew": 5})
    d = AR['b'] + GAP + 17; SANDS.append({"at": [round(AC[0] + vm[0] * d * sg, 1), round(AC[1] + vm[1] * d * sg, 1)], "brg": round(AR['brg'] % 360, 1), "len": 96, "wid": 34, "crew": 5})
# (21 Dec, third pass: "steps leading up to the sand pits ... a balcony facing the buildings, then steps going down across the
# lawn, an avenue and another lawn, trees on the lawns ... some elevation differential") each ground stands on a stone terrace
# 2.4 m over the market, a flight of steps the whole length on the Arena side; a balcony on the far side with two flights down to
# lawns sunk 1.2 m under the market, an avenue between them, and the town beyond
MI, MO, ME, RUN, RISE, SINK, LW, AW = 1.0, 5.0, 3.0, 4.5, 2.4, 1.2, 12.0, 10.0
TER_LEVELS, BAND_LEVELS, OUTLAWN, OUTAVE, OUTSTEPS, LAWN_TREES = [], [], [], [], [], []
def rectp(c, u, v, a0, a1, w0, w1): return Polygon([(c[0] + u[0] * a + v[0] * w, c[1] + u[1] * a + v[1] * w) for a, w in ((a0, w0), (a1, w0), (a1, w1), (a0, w1))])
for k, S in enumerate(SANDS):
    b = S['brg'] * D2R; u = (math.sin(b), math.cos(b)); v = (u[1], -u[0]); c = S['at']; hl, hw = S['len'] / 2, S['wid'] / 2
    sgn = 1 if (v[0] * (c[0] - AC[0]) + v[1] * (c[1] - AC[1])) > 0 else -1; vo = (v[0] * sgn, v[1] * sgn)
    S['ter'] = {"mi": MI, "mo": MO, "me": ME, "run": RUN, "out": sgn, "flights": [round(-S['len'] / 4, 1), round(S['len'] / 4, 1)], "fw": 12}
    tc = (c[0] + vo[0] * (MO - MI) / 2, c[1] + vo[1] * (MO - MI) / 2)
    TER_LEVELS.append({"name": "verona-arena-terrace-%d" % k, "at": [round(tc[0], 2), round(tc[1], 2)], "brg": S['brg'], "half": [hl + ME, hw + (MI + MO) / 2], "blend": RUN, "like": "verona-arena-precinct", "dh": RISE, "top": True, "lin": True})
    w0 = hw + MO; BW = RUN + LW + AW + LW
    bc = (c[0] + vo[0] * (w0 + BW / 2), c[1] + vo[1] * (w0 + BW / 2))
    BAND_LEVELS.append({"name": "verona-arena-lawns-%d" % k, "at": [round(bc[0], 2), round(bc[1], 2)], "brg": S['brg'], "half": [hl + ME + RUN, BW / 2], "blend": 14, "like": "verona-arena-precinct", "dh": -SINK, "top": True})
    L0 = -hl - ME - RUN; L1 = hl + ME + RUN
    OUTSTEPS.append(rectp(c, u, vo, L0, L1, -hw - MI - RUN, hw + MO + RUN))
    OUTLAWN.append(rectp(c, u, vo, L0, L1, w0 + RUN, w0 + RUN + LW)); OUTLAWN.append(rectp(c, u, vo, L0, L1, w0 + RUN + LW + AW, w0 + BW))
    OUTAVE.append(rectp(c, u, vo, L0 - 6, L1 + 6, w0 + RUN + LW, w0 + RUN + LW + AW))
    pt = lambda a, w: [round(c[0] + u[0] * a + vo[0] * w, 1), round(c[1] + u[1] * a + vo[1] * w, 1)]
    # the lawns' trees: two staggered rows of stone pines on each, and cypresses down both sides of the avenue
    for lw0 in (w0 + RUN, w0 + RUN + LW + AW):
        for r, ww in enumerate((lw0 + 3.5, lw0 + LW - 3.5)):
            a = L0 + 4 + r * 4.5
            while a < L1 - 3: LAWN_TREES.append(pt(a, ww) + ([2, 10.5] if int(a / 9) % 2 else [3, 13.0])); a += 9   # (22 Dec) oaks and planes, not pines
    for ww in (w0 + RUN + LW + .8, w0 + RUN + LW + AW - .8):
        a = L0 + 2
        while a < L1 - 1: LAWN_TREES.append(pt(a, ww) + [1, 9.5]); a += 6.5
    # the sections' trees, on the balcony walk at every section line, and at the ends
    for q in range(6): LAWN_TREES.append(pt(-hl + S['len'] * q / 5, hw + MO * .55) + [0, 8.0])
    for a in (-hl - ME / 2, hl + ME / 2):
        for w in (-hw / 2, hw / 2): LAWN_TREES.append(pt(a, w) + [0, 8.0])
BLV_PAVE = unary_union([LineString(B_['line']).buffer(7, cap_style=2, join_style=2) for B_ in BOULEVARDS])
BLV_VERGE = unary_union([LineString(B_['line']).buffer(12, cap_style=2, join_style=2) for B_ in BOULEVARDS]).difference(BLV_PAVE)
for B_ in BOULEVARDS:
    L_ = LineString(B_['line']); a = 4.0
    while a < L_.length - 3:
        p = L_.interpolate(a); q = L_.interpolate(min(L_.length, a + 1)); r_ = L_.interpolate(max(0, a - 1)); tx, ty = unit((q.x - r_.x, q.y - r_.y))
        for sd in (-1, 1): LAWN_TREES.append([round(p.x - ty * 9.5 * sd, 1), round(p.y + tx * 9.5 * sd, 1), 3, 13.5])   # (22 Dec) a plane-tree avenue
        a += 8
PREC_LEVEL = {"name": "verona-arena-precinct", "at": AC, "brg": AR['brg'], "half": [AR['a'] + GAP + 34 + MO + RUN, AR['b'] + GAP + 34 + MO + RUN], "blend": 30}
def ellpt(off, th):   # a point on the Arena's ellipse grown by off, at parameter th (0 = along the long axis), and its outward normal
    A, B = AR['a'] + off, AR['b'] + off; c, s_ = math.cos(th), math.sin(th)
    p = (AC[0] + um[0] * A * c + vm[0] * B * s_, AC[1] + um[1] * A * c + vm[1] * B * s_)
    nx, ny = um[0] * B * c + vm[0] * A * s_, um[1] * B * c + vm[1] * A * s_; L = math.hypot(nx, ny); return p, (nx / L, ny / L)
# the avenues: four, out from the Arena between the grounds, 10 m of flags lined with cypresses
AVE = []
for th in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4):
    p0, n0 = ellpt(4, th); AVE.append(LineString([p0, (p0[0] + n0[0] * 150, p0[1] + n0[1] * 150)]))
AVEP = unary_union([l.buffer(5, cap_style=2) for l in AVE])
# the market: two rows of stalls round the Arena facing each other across an 8 m lane, broken at the avenues and at the
# cross lanes to the grounds; fruit, cloth, wine, bread, fish, scrolls and books
MARKET = []; GOODS = [0, 4, 1, 2, 5, 3]; mk = 0
for off, face in ((10, 1), (19.5, -1)):
    A, B = AR['a'] + off, AR['b'] + off; per = 2 * math.pi * math.sqrt((A * A + B * B) / 2); n = int(per / 4.0)
    for i in range(n):
        th = 2 * math.pi * i / n; p, nn = ellpt(off, th)
        if any(l.distance(Point(p)) < 8.5 for l in AVE): continue
        if min(abs(((th - q + math.pi) % (2 * math.pi)) - math.pi) for q in (0, math.pi / 2, math.pi, 3 * math.pi / 2)) * (A + B) / 2 < 4.5: continue   # the cross lanes
        fe, fn = nn[0] * face, nn[1] * face; MARKET.append([round(p[0], 2), round(p[1], 2), round(math.atan2(fe, -fn), 3), GOODS[(mk // 3) % 6]]); mk += 1
EDGE_TREES = LAWN_TREES
def sandpoly(S):
    b = S['brg'] * D2R; u = (math.sin(b), math.cos(b)); v = (u[1], -u[0]); c = S['at']; hl, hw = S['len'] / 2, S['wid'] / 2
    return Polygon([(c[0] + u[0] * a + v[0] * w, c[1] + u[1] * a + v[1] * w) for a, w in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))])
SANDP = unary_union([sandpoly(S) for S in SANDS])
PRECINCT = unary_union([affinity.rotate(affinity.scale(Point(AC).buffer(1, 96), AR['a'] + GAP - 1, AR['b'] + GAP - 1), -AR['brg'] + 90, origin=tuple(AC)), SANDP.buffer(6, join_style=2), AVEP, BLV_PAVE] + OUTSTEPS + OUTAVE)
ARENA_CLEAR = unary_union([PRECINCT.buffer(3, join_style=2)] + [p.buffer(3, join_style=2) for p in OUTLAWN] + [BLV_VERGE.buffer(2)])
CLEAR = unary_union([p.buffer(2.5, join_style=2) for p in plots] + [quays, CAP_RING, ARENA_CLEAR] + [LineString(K['path']).buffer(K['w'] / 2 + 3) for K in CANALS])
clear, standing = [], []
for r in city['p']:
    nn = (len(r) - 2) // 2; pts = [(r[2 + 2 * q], r[3 + 2 * q]) for q in range(nn)]
    if nn < 3: continue
    P = Polygon(pts); P = P if P.is_valid else P.buffer(0); cen = (round(sum(q[0] for q in pts) / nn, 2), round(sum(q[1] for q in pts) / nn, 2))
    if P.intersection(CLEAR).area > 2 and (not P.intersects(PROTECT) or P.intersects(ARENA_CLEAR) and P.distance(Point(AC)) > 30): clear.append([cen[0], cen[1], 0.61])
    else: standing.append((cen, P))
cl = V['city']['clear']; already = {(round(x[0], 2), round(x[1], 2)) for x in cl if len(x) == 3 and x[2] == 0.6}
cl[:] = [x for x in cl if not (len(x) == 3 and x[2] == 0.61)] + [c for c in clear if (c[0], c[1]) not in already]
gone = already | {(c[0], c[1]) for c in clear}
stand = unary_union([P.buffer(1.5, join_style=2) for cen, P in standing if cen not in gone])
cleared_fp = unary_union([P for cen, P in standing if cen in gone] + [P for cen, P in [] ])
# levels: the Capulet quarter's (from quarter.py) stay first, the new pieces' follow
V['levels'] = [l for l in V['levels'] if not l['name'].startswith(('verona-q-', 'verona-arena-'))] + levels + [PREC_LEVEL] + BAND_LEVELS + TER_LEVELS
V['walls'] = [w for w in V['walls'] if not w.startswith('verona-q-')] + [e['id'] for e in out if not e['id'].endswith(('strip', 'park'))]
MJ['models'] = [m for m in MJ['models'] if not m['id'].startswith('verona-q-')] + out
# greens: the ground the old houses left (every cleared footprint) and the open ground in the quarters' bounds, less the pieces,
# their walks, the quays, the streets kept as walks, the houses still standing and the water
fps = []
for r in city['p']:
    nn = (len(r) - 2) // 2; pts = [(r[2 + 2 * q], r[3 + 2 * q]) for q in range(nn)]
    if nn < 3: continue
    cen = (round(sum(q[0] for q in pts) / nn, 2), round(sum(q[1] for q in pts) / nn, 2))
    if cen in gone: P = Polygon(pts); fps.append(P if P.is_valid else P.buffer(0))
allplots = existing + plots
walks = unary_union([LineString([(st[i], st[i + 1]) for i in range(1, len(st) - 1, 2)]).buffer(2.4) for st in life['streets'] if len(st) >= 5])
envelope = unary_union(fps + [p.buffer(10) for p in allplots]).buffer(8, join_style=2).buffer(-8, join_style=2)
ARENA_FOOT = affinity.rotate(affinity.scale(Point(AC).buffer(1, 64), AR['a'] + 4, AR['b'] + 4), -AR['brg'] + 90, origin=tuple(AC))
R = envelope.union(ell).union(unary_union(OUTLAWN)).difference(ARENA_FOOT).difference(PRECINCT).difference(unary_union([p.buffer(1.8, join_style=2) for p in allplots])).difference(quays).difference(walks).difference(stand).difference(WATER.buffer(1)).union(BLV_VERGE.difference(WATER.buffer(1)))
R = R.buffer(-.5).buffer(.5)
C = 1.5; rows = []
minx, miny, maxx, maxy = R.bounds
from shapely.prepared import prep
PR = prep(R)
y = math.floor(miny / C) * C
while y < maxy:
    seg = R.intersection(box(minx - 1, y, maxx + 1, y + C))
    for g in getattr(seg, 'geoms', [seg]):
        if g.is_empty or g.geom_type not in ('Polygon',): continue
    # cell runs on this row
    x = math.floor(minx / C) * C; run = None
    while x <= maxx + C:
        inside = x <= maxx and PR.contains(Point(x + C / 2, y + C / 2))
        if inside and run is None: run = x
        if not inside and run is not None: rows.append([round(y, 2), round(run, 2), round(x, 2)]); run = None
        x += C
    y += C
PV = PRECINCT.difference(ARENA_FOOT).difference(SANDP); PPR = prep(PV); pave = []
minx2, miny2, maxx2, maxy2 = PV.bounds; y = math.floor(miny2 / C) * C
while y < maxy2:
    x = math.floor(minx2 / C) * C; run = None
    while x <= maxx2 + C:
        inside = x <= maxx2 and PPR.contains(Point(x + C / 2, y + C / 2))
        if inside and run is None: run = x
        if not inside and run is not None: pave.append([round(y, 2), round(run, 2), round(x, 2)]); run = None
        x += C
    y += C
random.seed(11); trees = []; inner = prep(R.buffer(-2.5).difference(unary_union(OUTLAWN).buffer(2)).difference(BLV_VERGE.buffer(3))); bx0, by0, bx1, by1 = R.bounds
from math import hypot
grid = {}
def near(p, d):
    gx, gy = int(p[0] // d), int(p[1] // d)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for q in grid.get((gx + i, gy + j), []):
                if hypot(p[0] - q[0], p[1] - q[1]) < d: return True
    return False
for _ in range(int(R.area / 2)):
    p = (random.uniform(bx0, bx1), random.uniform(by0, by1))
    if not inner.contains(Point(p)) or near(p, 8.0): continue
    grid.setdefault((int(p[0] // 8.0), int(p[1] // 8.0)), []).append(p)
    r_ = random.random(); k_ = 2 if r_ < .3 else 3 if r_ < .55 else 4 if r_ < .7 else 0 if r_ < .9 else 1   # (22 Dec) oak, plane, birch, stone pine, cypress
    trees.append([round(p[0], 1), round(p[1], 1), k_, round(random.uniform(*{2: (9, 12), 3: (11, 14), 4: (10, 13), 0: (6.5, 9.5), 1: (7, 10)}[k_]), 1)])
trees += EDGE_TREES
json.dump({"_about": "(21 Dec) the greens: lawn rows [north, east0, east1] of cell metres, and trees [east, north, 0 stone pine | 1 cypress, height], made by the quarter generator", "cell": C, "rows": rows, "pave": pave, "trees": trees},
          open(REPO + '/grounds/verona/greens.json', 'w'), separators=(',', ':'))
V['greens'] = 'grounds/verona/greens.json'
V['bridges'] = BRIDGES
V['canals'] = CANALS
V['sands'] = SANDS
V['boulevards'] = [{'name': B_['name'], 'line': [list(p) for p in B_['line']], 'w': 14} for B_ in BOULEVARDS]
V['arenaMarket'] = MARKET
print(len(MARKET), 'market stalls,', len(pave), 'pave rows,', len(EDGE_TREES), 'precinct trees')
V['docks'] = DOCKS
print(len(DOCKS), 'docks')
MJ['models'] = [m for m in MJ['models'] if m['id'] != 'verona-quarter-commons']
open(REPO + '/models.json', 'w').write(json.dumps(MJ, indent=1, ensure_ascii=False) + '\n')
open(REPO + '/grounds/verona.json', 'w').write(json.dumps(V, indent=1, ensure_ascii=False) + '\n')
print(len(out), 'pieces;', len(clear), 'houses cleared;', len(rows), 'lawn rows;', round(R.area), 'm2 of green;', len(trees), 'trees')
