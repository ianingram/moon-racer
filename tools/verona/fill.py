# (21 Dec, Ian: "there are a number of brown spaces in the city: fill them with parks and tennis courts and sand pits for wrestling
# and fencing, divided and raked; torch stands and benches; poplars and other trees, well manicured; statues (the ones we have,
# chess pieces until we get new ones) ... take these ideas and export them to other areas of the city")
# Run after quarter.py and quarters.py: it reads the open ground they leave (every block's yard, every bare lot in the old town and
# round it), lawns it, and furnishes it. Writes into grounds/verona.json (sands, levels, furniture) and greens.json (rows2, poplars).
import json, math, random, sys
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polylabel
from shapely.strtree import STRtree
from shapely import affinity
from shapely.prepared import prep
REPO = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/mr'
city = json.load(open(REPO + '/grounds/verona/city.json')); life = json.load(open(REPO + '/grounds/verona/life.json'))
V = json.load(open(REPO + '/grounds/verona.json')); G = json.load(open(REPO + '/grounds/verona/greens.json'))
M = json.load(open(REPO + '/models.json'))['models']
REG = box(-1000, -1100, 700, 700)
CL = [c for c in V['city']['clear'] if len(c) >= 3]; cpts = [Point(c[0], c[1]) for c in CL]; ctree = STRtree(cpts)
stand = []
for r in city['p']:
    nn = (len(r) - 2) // 2; p = [(r[2 + 2 * q], r[3 + 2 * q]) for q in range(nn)]
    if nn < 3: continue
    cen = (sum(q[0] for q in p) / nn, sum(q[1] for q in p) / nn)
    if not REG.contains(Point(cen)): continue
    if any(math.hypot(CL[i][0] - cen[0], CL[i][1] - cen[1]) <= CL[i][2] for i in ctree.query(Point(cen).buffer(130))): continue
    P = Polygon(p); stand.append(P if P.is_valid else P.buffer(0))
water = []
for w in life['water']:
    p = [(w[i], w[i + 1]) for i in range(0, len(w) - 1, 2)]
    if len(p) >= 3: P = Polygon(p); water.append(P if P.is_valid else P.buffer(0))
for K in V['canals']: q = K['poly']; water.append(Polygon([(q[i], q[i + 1]) for i in range(0, len(q), 2)]))
streets = [LineString([(st[i], st[i + 1]) for i in range(1, len(st) - 1, 2)]).buffer(3.2 if st[0] >= 1 else 2.2) for st in life['streets'] if len(st) >= 5]
C = G['cell']; laid = unary_union([box(e0, n, e1, n + C) for n, e0, e1 in G['rows']] + [box(e0, n, e1, n + C) for n, e0, e1 in G.get('pave', [])])
mods = [Point(m['offset'][0], m['offset'][1]).buffer(34) for m in M if m.get('site') == 'verona' and 'offset' in m]
lms = [Point(l['at']).buffer(45 if l.get('kind') != 'arena' else 80) for l in V['landmarks'] if 'at' in l]
objs = [Point(o['at']).buffer(25) for o in V.get('objectives', []) if 'at' in o]
SANDP = [Point(S['at']).buffer(S['len'] / 2 + 50) for S in V['sands'] if not S.get('fill')]
BLOCK = unary_union(stand).buffer(2.0)
OPEN = REG.difference(BLOCK).difference(unary_union(streets)).difference(unary_union(water).buffer(3)).difference(laid.buffer(1)).difference(unary_union(mods + lms + objs + SANDP))
OPEN = OPEN.buffer(-1.5).buffer(1.5)
blobs = sorted([g for g in getattr(OPEN, 'geoms', [OPEN]) if g.area > 250], key=lambda g: -g.area)
print(len(stand), 'standing houses;', len(blobs), 'open grounds,', round(sum(b.area for b in blobs)), 'm2')

def orient(B):
    R = B.minimum_rotated_rectangle; c = list(R.exterior.coords)
    e = max([(c[i], c[i + 1]) for i in range(4)], key=lambda s: math.dist(*s)); return math.degrees(math.atan2(e[1][0] - e[0][0], e[1][1] - e[0][1])) % 180
def rect(cx, cy, b, L, W):   # L along bearing b
    u = (math.sin(b * math.pi / 180), math.cos(b * math.pi / 180)); v = (u[1], -u[0])
    return Polygon([(cx + u[0] * a + v[0] * w, cy + u[1] * a + v[1] * w) for a, w in ((-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2))])
# what a ground can be: a sand ground for wrestling or fencing, divided into raked squares, on a low terrace; or a clay tennis court
KINDS = [dict(kind='sand', len=40, wid=20, sec=[5, 2], use='wrestling'), dict(kind='clay', len=36, wid=18), dict(kind='sand', len=28, wid=14, sec=[4, 2], use='fencing'),
         dict(kind='sand', len=18, wid=12, sec=[3, 2], use='fencing')]
MI, MO, ME, RUN, RISE = 1.0, 2.5, 1.5, 2.4, .9
def foot(K):   # the terrace's whole footprint with its steps
    if K['kind'] == 'clay': return K['len'] + 4, K['wid'] + 4
    return K['len'] + 2 * (ME + RUN), K['wid'] + MI + MO + 2 * RUN
SANDS, LEVELS, TREES, POPLARS, BENCH, TORCH, STATUE, ROWS2, MARKET, PATHS, WELL = [], [], [], [], [], [], [], [], [], [], []
rt = random.Random(22)
mk = 0
random.seed(21); nk = 0; crew_left = 26
for bi, B in enumerate(blobs):
    b0 = orient(B); inner = B.buffer(-1.0); PI = prep(inner); placed = []
    if B.area > 700:
        minx, miny, maxx, maxy = inner.bounds
        for K in sorted(KINDS, key=lambda K: -(K['len'] * K['wid'])):
            L, W = foot(K)
            if L * W > inner.area * .8: continue
            y = miny + W / 2
            while y < maxy:
                x = minx + W / 2
                while x < maxx:
                    for b in (b0, (b0 + 90) % 180):
                        Rr = rect(x, y, b, L, W)
                        if PI.contains(Rr) and not any(Rr.distance(q) < 6 for q in placed):
                            KK = KINDS[(nk + KINDS.index(K)) % len(KINDS)] if foot(KINDS[(nk + KINDS.index(K)) % len(KINDS)])[0] <= L and foot(KINDS[(nk + KINDS.index(K)) % len(KINDS)])[1] <= W else K
                            placed.append(Rr); nk += 1
                            u = (math.sin(b * math.pi / 180), math.cos(b * math.pi / 180)); v = (u[1], -u[0])
                            if KK['kind'] == 'clay':
                                S = {"at": [round(x, 1), round(y, 1)], "brg": round(b, 1), "len": KK['len'], "wid": KK['wid'], "kind": "clay", "crew": 0, "fill": True}
                            else:
                                # the low terrace: the full flight on one side, the balcony and two short flights on the other
                                off = (MO - MI) / 2 + RUN * 0
                                cxy = (x - v[0] * off, y - v[1] * off)   # the sand stands a little to the flight side so the whole fits the plot
                                S = {"at": [round(cxy[0], 1), round(cxy[1], 1)], "brg": round(b, 1), "len": KK['len'], "wid": KK['wid'], "sec": KK['sec'], "use": KK['use'], "fill": True,
                                     "crew": 1 if crew_left > 0 else 0,
                                     "ter": {"mi": MI, "mo": MO, "me": ME, "run": RUN, "out": 1, "flights": [round(-KK['len'] / 4, 1), round(KK['len'] / 4, 1)], "fw": min(8, KK['len'] / 4)}}
                                crew_left -= S['crew']
                                tc = (cxy[0] + v[0] * (MO - MI) / 2, cxy[1] + v[1] * (MO - MI) / 2)
                                LEVELS.append({"name": "verona-fill-ground-%d" % len(SANDS), "at": [round(tc[0], 2), round(tc[1], 2)], "brg": round(b, 1), "half": [KK['len'] / 2 + ME, KK['wid'] / 2 + (MI + MO) / 2], "blend": RUN, "dh": RISE, "top": True, "lin": True})
                            SANDS.append(S)
                            # torches at its four corners, benches facing it along its long sides
                            hl, hw = L / 2 + .8, W / 2 + .8
                            for sa in (-1, 1):
                                for sw in (-1, 1): TORCH.append([round(x + u[0] * hl * sa + v[0] * hw * sw, 1), round(y + u[1] * hl * sa + v[1] * hw * sw, 1)])
                            for sw in (-1, 1):
                                for a in (-L / 4, L / 4):
                                    p = (x + u[0] * a + v[0] * (hw + 1.2) * sw, y + u[1] * a + v[1] * (hw + 1.2) * sw)
                                    if PI.contains(Point(p)): BENCH.append([round(p[0], 1), round(p[1], 1), round(math.atan2(-v[0] * sw, v[1] * sw), 3)])
                            break
                    x += 4
                y += 4
    taken = unary_union(placed).buffer(3) if placed else Polygon()
    # a statue at the heart of the open part of every good-sized ground
    park = B.difference(taken) if placed else B; spt = None
    if park.area > 900:
        try: pl = polylabel(max(getattr(park, 'geoms', [park]), key=lambda g: g.area), 1.0)
        except Exception: pl = None
        if pl is not None and park.buffer(-5).contains(pl):
            STATUE.append([round(pl.x, 1), round(pl.y, 1), round(random.uniform(0, 6.28), 2), len(STATUE) % 7]); spt = pl
            taken = taken.union(pl.buffer(5))
            for k in range(4):   # benches round it, and a torch each side
                a = k * math.pi / 2 + .785; p = (pl.x + math.sin(a) * 6.5, pl.y + math.cos(a) * 6.5)
                if B.buffer(-1).contains(Point(p)): BENCH.append([round(p[0], 1), round(p[1], 1), round(a + math.pi, 3)])
            for a in (0, math.pi):
                p = (pl.x + math.sin(a) * 4.2, pl.y + math.cos(a) * 4.2); TORCH.append([round(p[0], 1), round(p[1], 1)])
    # (Ian: "stalls and vendors, outdoor markets") a market in every park with room: two rows of six stalls facing across a lane
    if park.area > 1500 and len(MARKET) < 420:
        fp = park.difference(taken).buffer(-2); PF = prep(fp); done_ = False
        if not fp.is_empty:
            minx, miny, maxx, maxy = fp.bounds; y = miny + 8
            while y < maxy - 8 and not done_:
                x = minx + 8
                while x < maxx - 8 and not done_:
                    for b in (b0, (b0 + 90) % 180):
                        Rr = rect(x, y, b, 26, 15)
                        if PF.contains(Rr):
                            u = (math.sin(b * math.pi / 180), math.cos(b * math.pi / 180)); v = (u[1], -u[0])
                            for sw in (-1, 1):
                                for i in range(6):
                                    a = -10 + i * 4.0; p = (x + u[0] * a + v[0] * 4.3 * sw, y + u[1] * a + v[1] * 4.3 * sw); fe, fn = -v[0] * sw, -v[1] * sw
                                    MARKET.append([round(p[0], 2), round(p[1], 2), round(math.atan2(fe, -fn), 3), [0, 4, 1, 2, 5, 3][(mk // 2) % 6]]); mk += 1
                            for sa in (-1, 1): TORCH.append([round(x + u[0] * 13.5 * sa, 1), round(y + u[1] * 13.5 * sa, 1)])
                            taken = taken.union(Rr.buffer(2)); done_ = True; break
                    x += 4
                y += 4
    # poplars in a line round the edge, 7 m apart; stone pines in a square grid inside
    if B.area > 500:
        ring = B.buffer(-3.0)
        for g in getattr(ring, 'geoms', [ring]):
            if g.is_empty or g.geom_type != 'Polygon' or g.length < 30: continue
            ex = g.exterior; n = int(ex.length / 7)
            for i in range(n):
                p = ex.interpolate(i * ex.length / n)
                if not taken.contains(p): POPLARS.append([round(p.x, 1), round(p.y, 1), round(11 + (i % 3) * .8, 1)])
        # (22 Dec, after the Hoop Dreams park: "rolling hills, nice trees, grass ... a real park") a gravel walk round the inside and in to
        # the statue; on the bigger grounds a low green hill or two; oaks, planes and groves of birch standing free on the grass, a
        # stone pine here and there, and flowering shrubs along the walk and round the statue
        walk = B.buffer(-10)
        if B.area > 1400 and not walk.is_empty:
            for g in getattr(walk, 'geoms', [walk]):
                if g.geom_type != 'Polygon' or g.length < 40: continue
                ln = g.exterior.simplify(1.5).difference(taken.buffer(3))
                for part in getattr(ln, 'geoms', [ln]):
                    if part.length > 12: PATHS.append([2.6] + [round(v, 1) for xy in part.coords for v in xy])
            if spt is not None and walk.geom_type == 'Polygon':
                q = walk.exterior.interpolate(walk.exterior.project(spt)); sp = LineString([(spt.x, spt.y), (q.x, q.y)]).difference(Point(spt.x, spt.y).buffer(5.5))
                for part in getattr(sp, 'geoms', [sp]):
                    if part.length > 3: PATHS.append([2.4] + [round(v, 1) for xy in part.coords for v in xy])
        walks = unary_union([LineString([(p[i], p[i + 1]) for i in range(1, len(p) - 1, 2)]).buffer(p[0] / 2 + 1.5) for p in PATHS[-8:]]) if PATHS else Polygon()
        if B.area > 1800:
            for hk in range(1 if B.area < 6000 else 2):
                for tries in range(30):
                    mx, my, Mx, My = B.bounds; p = Point(rt.uniform(mx, Mx), rt.uniform(my, My))
                    if B.buffer(-9).contains(p) and not taken.buffer(9).contains(p) and not walks.buffer(3).contains(p):
                        LEVELS.append({"name": "verona-fill-hill-%d" % len(LEVELS), "at": [round(p.x, 1), round(p.y, 1)], "brg": round(b0, 1), "half": [4.0, 3.0], "blend": 15, "dh": rt.uniform(1.2, 2.2), "top": True})
                        break
        # (22 Dec, the park hand-off: "trees in loose groups, lawn between, no rows, no two alike; a dense belt closes the view")
        # first the belt, broadleaves in a close band just inside the poplars, clumped, with a gap now and then; then the open
        # lawn, trees in groups of two to five of one kind, the groups well apart; every tree 0.8-1.15 of its kind's height
        BASE = {2: 10.5, 3: 13.5, 4: 11.5, 0: 9.0}
        def plant(x, y, k): TREES.append([round(x, 1), round(y, 1), k, round(BASE[k] * rt.uniform(.8, 1.15), 1)])
        birchy = rt.random() < .4; clear = taken.buffer(2).union(walks)
        # (22 Dec, in place of the Hoop Dreams park's swing set, "something of the period") a Veronese wellhead on the grass
        # beside the walk, with a bench facing it
        if B.area > 1400:
            B8 = prep(B.buffer(-7)); CL3 = prep(clear.buffer(2)); WK = prep(walks.buffer(7))
            for tries in range(400):
                mx, my, Mx, My = B.bounds; p = Point(rt.uniform(mx, Mx), rt.uniform(my, My))
                if B8.contains(p) and not CL3.contains(p) and WK.contains(p) and (spt is None or p.distance(spt) > 10):
                    yaw = rt.uniform(0, 6.283); WELL.append([round(p.x, 1), round(p.y, 1), round(yaw, 2)])
                    bp = (p.x + math.sin(yaw) * 4.5, p.y + math.cos(yaw) * 4.5)
                    if B.buffer(-3).contains(Point(bp)) and not clear.contains(Point(bp)): BENCH.append([round(bp[0], 1), round(bp[1], 1), round(yaw + math.pi, 3)])
                    clear = clear.union(p.buffer(4)); break
        if B.area > 1400:
            band = B.buffer(-6.5)
            for g in getattr(band, 'geoms', [band]):
                if g.is_empty or g.geom_type != 'Polygon' or g.length < 40: continue
                ex = g.exterior; d = rt.uniform(0, 5); k = rt.choice((2, 3))
                while d < ex.length:
                    if rt.random() < .12: d += rt.uniform(10, 18); k = rt.choice((2, 3, 4) if birchy else (2, 3)); continue   # a gap, and a new kind after it
                    p = ex.interpolate(d); x, y = p.x + rt.uniform(-1.5, 1.5), p.y + rt.uniform(-1.5, 1.5)
                    if B.buffer(-4).contains(Point(x, y)) and not clear.contains(Point(x, y)): plant(x, y, k)
                    d += rt.uniform(5, 8)
        gi = B.buffer(-9).difference(walks).difference(taken.buffer(2)); PG = prep(gi)
        if not gi.is_empty:
            minx, miny, maxx, maxy = gi.bounds; cen = []
            for tries in range(int(gi.area / 60) + 4):
                if len(cen) >= int(gi.area / 520) + 1: break
                p = (rt.uniform(minx, maxx), rt.uniform(miny, maxy))
                if PG.contains(Point(p)) and all(math.hypot(p[0] - c[0], p[1] - c[1]) > 22 for c in cen): cen.append(p)
            for (cx, cy) in cen:
                r_ = rt.random(); k = 4 if birchy and r_ < .45 else 2 if r_ < .55 else 3 if r_ < .88 else 0
                n = rt.randint(2, 5) if k != 0 else rt.randint(1, 2)
                for j in range(n):
                    a = rt.uniform(0, 6.283); rr = 0 if j == 0 else rt.uniform(4, 7.5 if k != 4 else 4.5)
                    x, y = cx + math.cos(a) * rr, cy + math.sin(a) * rr
                    if PG.contains(Point(x, y)): plant(x, y, k)
        for p in PATHS[-8:]:   # flowering shrubs along the walk, in twos and threes
            L_ = LineString([(p[i], p[i + 1]) for i in range(1, len(p) - 1, 2)]); d = rt.uniform(3, 10)
            while d < L_.length:
                q = L_.interpolate(d); q2 = L_.interpolate(min(L_.length, d + 1)); tx, ty = q2.x - q.x, q2.y - q.y; tl = math.hypot(tx, ty) or 1; sd = rt.choice((-1, 1))
                for k in range(rt.randint(1, 3)):
                    sx, sy = q.x - ty / tl * (p[0] / 2 + 1.6) * sd + rt.uniform(-1, 1), q.y + tx / tl * (p[0] / 2 + 1.6) * sd + rt.uniform(-1, 1)
                    if B.buffer(-2).contains(Point(sx, sy)) and not taken.contains(Point(sx, sy)): TREES.append([round(sx, 1), round(sy, 1), 5, round(rt.uniform(1.6, 2.4), 1)])
                d += rt.uniform(14, 26)
# lawn over all of it (2 m cells), running a little under the walls so no brown shows at their feet
C2 = 2.0; LAWN = unary_union(blobs).buffer(1.2)
for P in getattr(LAWN, 'geoms', [LAWN]):
    PP = prep(P); minx, miny, maxx, maxy = P.bounds; y = math.floor(miny / C2) * C2
    while y < maxy:
        x = math.floor(minx / C2) * C2; run = None
        while x <= maxx + C2:
            ins = x <= maxx and PP.contains(Point(x + C2 / 2, y + C2 / 2))
            if ins and run is None: run = x
            if not ins and run is not None: ROWS2.append([round(y, 1), round(run, 1), round(x, 1)]); run = None
            x += C2
        y += C2
# (and the same furniture along the Arena's avenues and terraces: torches and benches down the boulevards' verges, a statue at each
# terrace's end, torches at its corners)
for S in V['sands']:
    if S.get('fill') or not S.get('ter'): continue
    b = S['brg'] * math.pi / 180; u = (math.sin(b), math.cos(b)); v = (u[1], -u[0]); c = S['at']; hl = S['len'] / 2 + 3 + 4.5 + 1.5
    for sa in (-1, 1):
        p = (c[0] + u[0] * hl * sa, c[1] + u[1] * hl * sa); STATUE.append([round(p[0], 1), round(p[1], 1), round(math.atan2(-u[0] * sa, -u[1] * sa) + math.pi, 3), (len(STATUE) * 3) % 7])
        for sw in (-1, 1): TORCH.append([round(p[0] + v[0] * 5 * sw, 1), round(p[1] + v[1] * 5 * sw, 1)])
# the boulevards: a market street down each, stalls along both kerbs facing in, in runs of eight with a gap between
for Bv in V.get('boulevards', []):
    L_ = LineString(Bv['line']); a = 16.0; run = 0
    while a < L_.length - 16:
        p = L_.interpolate(a); q = L_.interpolate(min(L_.length, a + 1)); r_ = L_.interpolate(max(0, a - 1)); tx, ty = (q.x - r_.x), (q.y - r_.y); tl = math.hypot(tx, ty); tx, ty = tx / tl, ty / tl
        for sd in (-1, 1):
            nx, ny = -ty * sd, tx * sd; MARKET.append([round(p.x + nx * 5.6, 2), round(p.y + ny * 5.6, 2), round(math.atan2(-nx, ny), 3), [0, 4, 1, 2, 5, 3][(mk // 2) % 6]]); mk += 1
        run += 1; a += 4.0
        if run % 8 == 0: a += 10.0
seen = 0
for n_, e0, e1 in []: pass
V['sands'] = [S for S in V['sands'] if not S.get('fill')] + SANDS
V['levels'] = [l for l in V['levels'] if not l['name'].startswith('verona-fill-')] + LEVELS
V['furniture'] = {"_about": "(21 Dec) benches [east, north, yaw], torch stands [east, north], statues [east, north, yaw, kind 0 the marble figure | 1-6 chess pieces k q b n r p], made by fill.py",
                  "bench": BENCH, "torch": TORCH, "statue": STATUE, "well": WELL}
V['markets'] = MARKET
G['rows2'] = ROWS2; G['cell2'] = C2; G['trees'] = G['trees'] + TREES; G['poplars'] = POPLARS; G['paths'] = PATHS
json.dump(G, open(REPO + '/grounds/verona/greens.json', 'w'), separators=(',', ':'))
open(REPO + '/grounds/verona.json', 'w').write(json.dumps(V, indent=1, ensure_ascii=False) + '\n')
print(len(WELL), 'wells;', len(SANDS), 'grounds (', sum(1 for S in SANDS if S.get('kind') == 'clay'), 'tennis );', len(ROWS2), 'lawn rows;', len(TREES), 'pines,', len(POPLARS), 'poplars;', len(BENCH), 'benches,', len(TORCH), 'torches,', len(STATUE), 'statues,', len(MARKET), 'market stalls')
