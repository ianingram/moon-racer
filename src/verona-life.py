#!/usr/bin/env python3
"""
REPO: moon-racer/src/verona-life.py · 17 Dec 2026
VERONA'S STREET LIFE for grounds.html (grounds/verona/life.json), from OpenStreetMap (© OpenStreetMap contributors,
ODbL; fetched by the osm-fetch workflow as osm.json): the streets people walk and carts go down, the Adige's water,
the inns (OSM's pubs, bars and restaurants stand where Verona's osterie are), the churches, Piazza delle Erbe's market.
Run:  python3 src/verona-life.py path/to/osm.json
"""
import json, math, sys
LAT0, LON0, M_LAT, M_LON = 45.4430, 10.9973, 110574, 111320
COS = math.cos(math.radians(LAT0))
def en(p): return [round((p['lon'] - LON0) * M_LON * COS, 1), round((p['lat'] - LAT0) * M_LAT, 1)]
j = json.load(open(sys.argv[1]))
WALK = {'pedestrian': 2, 'living_street': 2, 'residential': 1, 'unclassified': 1, 'tertiary': 1, 'secondary': 1, 'primary': 1, 'footway': 0}
streets, water, inns, churches, market = [], [], [], [], None
def centre(e):
    if 'lat' in e: return en(e)
    if 'center' in e: return en(e['center'])
    g = e.get('geometry') or [p for m in e.get('members', []) for p in (m.get('geometry') or [])]
    if not g: return None
    return [round(sum(en(p)[0] for p in g) / len(g), 1), round(sum(en(p)[1] for p in g) / len(g), 1)]
def join(ways):
    """a multipolygon's outer ways joined end to end into closed rings (OSM splits a river's outline into many ways)"""
    key = lambda p: (round(p['lat'], 7), round(p['lon'], 7)); ways = [list(w) for w in ways]; rings = []
    while ways:
        ring = ways.pop(0)
        while key(ring[0]) != key(ring[-1]):
            for i, w in enumerate(ways):
                if key(w[0]) == key(ring[-1]): ring += w[1:]; ways.pop(i); break
                if key(w[-1]) == key(ring[-1]): ring += w[::-1][1:]; ways.pop(i); break
            else: break
        rings.append(ring)
    return rings
for e in j['elements']:
    t = e.get('tags', {})
    if e['type'] == 'way' and t.get('highway') in WALK and e.get('geometry'):
        pts = [en(p) for p in e['geometry']]
        if all(abs(x) < 1500 and abs(y) < 1500 for x, y in pts): streets.append([WALK[t['highway']], *[c for p in pts for c in p]])
    if t.get('natural') == 'water':
        rings = [e['geometry']] if e['type'] == 'way' else join([m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')])
        for r in rings:
            pts = [en(p) for p in r]
            if len(pts) > 3 and any(abs(x) < 2500 and abs(y) < 2500 for x, y in pts): water.append([c for p in pts for c in p])
    a = t.get('amenity')
    if a in ('pub', 'bar', 'restaurant'):
        c = centre(e)
        if c and abs(c[0]) < 1300 and abs(c[1]) < 1300: inns.append([*c, (t.get('name') or '')[:28]])
    if a == 'place_of_worship' and t.get('religion', 'christian') == 'christian':
        c = centre(e)
        if c: churches.append([*c, (t.get('name') or '')[:40]])
    if a == 'marketplace': market = centre(e)
out = {'_about': 'Verona\'s street life from OpenStreetMap (© OpenStreetMap contributors, ODbL), built by src/verona-life.py. Streets: [kind (2 pedestrian, 1 road, 0 footway), e0, n0, e1, n1, …] in metres east and north of Piazza delle Erbe; water: the Adige\'s outlines; inns and churches: [e, n, name].',
       'streets': streets, 'water': water, 'inns': inns, 'churches': churches, 'market': market}
json.dump(out, open('grounds/verona/life.json', 'w'), separators=(',', ':'))
print(len(streets), 'streets', len(water), 'water', len(inns), 'inns', len(churches), 'churches', 'market', market)
