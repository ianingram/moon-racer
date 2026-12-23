# the Cappello quarter: palazzi, public gardens and garden walks either side of Via Cappello / Via Leoni (the Roman cardo)
import json, math, sys
from shapely.geometry import Polygon
from shapely.ops import unary_union
REPO = sys.argv[1]
d2r = math.pi / 180
P0 = (27.0, -60.0); u = (0.5824, -0.8131); n = (0.8131, 0.5824)        # street line (E,N), along it, across it (east)
BOX = {'capulet': (-2.55, -2.0), 'neighbour': (-2.55, -2.0), 'park': (0.0, -3.965), 'strip': (0.0, -3.965)}   # bbox centre, Blender x,y
EXT = {'capulet': (-20, 14.9), 'neighbour': (-20, 14.9), 'park': (-17.35, 17.35), 'strip': (-6.48, 6.48)}
def dirb(b): return (math.sin(b * d2r), math.cos(b * d2r))
def S(t): return (P0[0] + t * u[0], P0[1] + t * u[1])
TINTS = [{"plaster": "#f3d9b0", "fresco": "#f0e0c8", "shut": "#b07a6a"}, {"plaster": "#f2c8b4", "fresco": "#f6d8cc", "shut": "#8a9aa8"},
         {"plaster": "#f6ecc8", "fresco": "#f0e8d0", "shut": "#9a8a6a"}, {"plaster": "#e8b8a0", "fresco": "#f0d0c0", "shut": "#7a9a7a"},
         {"plaster": "#efe2d0", "fresco": "#e8dcd0", "shut": "#a06a5a"}, {"plaster": "#f0d0a0", "fresco": "#f2dcc0", "shut": "#6a7a8a"},
         {"plaster": "#e6c4b8", "fresco": "#eed6cc", "shut": "#8a7a5a"}]
PLAN = [('house', 42.75), ('strip', 69.3), ('house', 90.75), ('strip', 117.3), ('house', 138.75), ('park', 184.0), ('house', 228.9)]
out = []; plots = []; k = 0; CAP = None; LEVELS = []
for side in ('e', 'w'):
    byb = 234.4 if side == 'e' else 54.4; sgn = 1 if side == 'e' else -1
    dX, dY = dirb(90 + byb), dirb(byb); hd = round(((-byb + 180) % 360) - 180, 1)
    for i, (kind, t) in enumerate(PLAN):
        if side == 'w' and t == 90.75: continue   # (21 Dec) left open: the Arena avenue comes in here, square to the Capulet gate
        cap = side == 'e' and t == 90.75
        f = 'capulet' if cap else ('neighbour' if kind == 'house' else kind)
        m = -1 if (side == 'w' and kind == 'house') else 1
        st = S(t); O = (st[0] + sgn * 29 * n[0], st[1] + sgn * 29 * n[1])
        cx, cy = BOX[f]; G = (O[0] + cx * m * dX[0] + cy * dY[0], O[1] + cx * m * dX[1] + cy * dY[1])
        def W(bx, by): return (O[0] + bx * m * dX[0] + by * dY[0], O[1] + bx * m * dX[1] + by * dY[1])
        a, b = EXT[f]; plots.append(Polygon([W(a, -34.3), W(b, -34.3), W(b, 30), W(a, 30)]))
        nm = {'house': 'A palazzo of the Cappello quarter', 'park': 'The public garden of the Cappello quarter', 'strip': 'A garden walk between the palazzi'}[kind]
        e = {"id": "verona-capulet-estate" if cap else f"verona-quarter-{side}{i + 1}-{kind}", "site": "verona", "name": "The Capulet house and orchard" if cap else nm,
             "lat": 45.443, "lon": 10.9973, "offset": [round(G[0], 2), round(G[1], 2)], "heading": hd, "seat": "min", "scale": 1, "ao": True,
             "file": f"grounds/verona/{f}.glb", "status": "ok"}
        if not cap: e["share"] = True
        if m == -1: e["mirror"] = True
        if kind == 'house' and not cap: e["tint"] = TINTS[k % len(TINTS)]; k += 1
        if cap:
            CAP = (O, dY)
            e["note"] = ("Amenti Studios' own model of the Capulets' house (Blender, Dec 2026), on the east side of Via Cappello where tradition puts Juliet's house, "
                         "its street front on the street and square to the Roman grid (Via Cappello is the old cardo, bearing 144). The east wing is left open (Ian, 21 Dec). "
                         "Light shade baked into vertex colours (ao).")
        out.append(e)
# (21 Dec) behind the rows: the tennis ground east of the Capulet row, the mews west of the far row
for (pid, f, t, sc, byb, nm, cxy, half) in [('verona-quarter-tennis', 'tennis', 160.0, 95.0, 54.4, 'The Cappello quarter tennis ground: a clay court and a grass court', (0.123, -.135), (37.5, 29.5)),
                                              ('verona-quarter-mews', 'mews', 150.0, -92.5, 234.4, 'The Cappello quarter mews: stables, carriage houses and the paddock', (-.05, -.132), (35, 27))]:
    dX, dY = dirb(90 + byb), dirb(byb); O = (P0[0] + t * u[0] + sc * n[0], P0[1] + t * u[1] + sc * n[1])
    G = (O[0] + cxy[0] * dX[0] + cxy[1] * dY[0], O[1] + cxy[0] * dX[1] + cxy[1] * dY[1])
    def W2(bx, by): return (O[0] + bx * dX[0] + by * dY[0], O[1] + bx * dX[1] + by * dY[1])
    plots.append(Polygon([W2(-half[0], -half[1]), W2(half[0], -half[1]), W2(half[0], half[1]), W2(-half[0], half[1])]))
    out.append({"id": pid, "site": "verona", "name": nm, "lat": 45.443, "lon": 10.9973, "offset": [round(G[0], 2), round(G[1], 2)], "heading": round(((-byb + 180) % 360) - 180, 1),
                "seat": "min", "scale": 1, "ao": True, "file": f"grounds/verona/{f}.glb", "status": "ok"})
    LEVELS.append({"name": nm.split(':')[0], "at": [round(O[0], 1), round(O[1], 1)], "brg": 144.4, "half": [half[0] + 2, half[1] + 2], "blend": 25, "like": "the Cappello quarter"})
# (21 Dec) the commons: lawn and trees over the ground the old houses left (frame: the quarter level's centre, x along the street)
dX, dY = dirb(144.4), dirb(54.4); O = (P0[0] + 136 * u[0], P0[1] + 136 * u[1]); cxy = (0.0, 0.0)
out.append({"id": "verona-quarter-commons", "site": "verona", "name": "The Cappello quarter commons: lawns and shade trees", "lat": 45.443, "lon": 10.9973,
            "offset": [round(O[0] + cxy[0] * dX[0] + cxy[1] * dY[0], 2), round(O[1] + cxy[0] * dX[1] + cxy[1] * dY[1], 2)], "heading": -54.4, "seat": "min", "scale": 1, "ao": True,
            "file": "grounds/verona/commons.glb", "status": "ok"})
json.dump([list(p.exterior.coords) for p in plots], open('/home/claude/estate/plots.json', 'w'))
md = json.load(open(REPO + '/models.json'))
md['models'] = [x for x in md['models'] if not x['id'].startswith(('verona-capulet', 'verona-quarter'))] + out
open(REPO + '/models.json', 'w').write(json.dumps(md, indent=1, ensure_ascii=False) + '\n')
# clear the old town's houses off the whole quarter, both sides, from Piazza Erbe's corner to the cross street past the last palazzo
def Wq(t, s): return (P0[0] + t * u[0] + s * n[0], P0[1] + t * u[1] + s * n[1])
Q = unary_union([Polygon([Wq(20, -64), Wq(252, -64), Wq(252, 64), Wq(20, 64)])] + plots)
c = json.load(open(REPO + '/grounds/verona/city.json')); clear = []
for r in c['p']:
    nn = (len(r) - 2) // 2; pts = [(r[2 + 2 * q], r[3 + 2 * q]) for q in range(nn)]
    if nn < 3: continue
    Pp = Polygon(pts); Pp = Pp if Pp.is_valid else Pp.buffer(0)
    if Pp.intersection(Q).area > 2: clear.append([round(sum(p[0] for p in pts) / nn, 2), round(sum(p[1] for p in pts) / nn, 2), 0.6])
v = json.load(open(REPO + '/grounds/verona.json'))
cl = v['city']['clear']; cl[:] = [x for x in cl if not (len(x) == 3 and x[2] == 0.6)] + clear
v['walls'] = [e['id'] for e in out if e['id'] != 'verona-quarter-commons']
v['levels'] = [{"name": "the Cappello quarter", "at": [106.2, -170.6], "brg": 144.4, "half": [136, 150], "blend": 30}] + LEVELS
O, dY = CAP
for o in v['objectives']:
    if o['id'] == 'juliet': o['at'] = [round(O[0] - 6 * dY[0], 1), round(O[1] - 6 * dY[1], 1)]
v['scenes']['juliet']['frame'] = {'at': [round(O[0], 2), round(O[1], 2)], 'brg': 54.4}
open(REPO + '/grounds/verona.json', 'w').write(json.dumps(v, indent=1, ensure_ascii=False) + '\n')
print(len(out), 'pieces;', len(clear), 'old houses cleared')
