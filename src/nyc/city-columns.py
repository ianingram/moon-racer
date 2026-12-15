import json, math, random
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
B=json.load(open('city_raw.json'))
route=LineString([(-741,1380),(427,732),(41,35),(0,0)])
dsp=LineString([(-5600,-8900),(-741,1380)])
random.seed(11)
def poly(pts):
    try:
        p=Polygon(pts)
        if not p.is_valid: p=p.buffer(0)
        return p
    except Exception: return None
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def ring(p,tol):
    q=p.simplify(tol,preserve_topology=True)
    if q.is_empty or q.geom_type!='Polygon': return None
    c=list(q.exterior.coords)[:-1]
    if len(c)<3: return None
    if not Polygon(c).exterior.is_ccw: c=c[::-1]
    return c
prisms=[]; nb=0
for b in B:
    hmax=max(r['z'] for r in b['r'])
    if hmax<10: continue
    gp=[poly(g) for g in b['g'] if len(g)>=3]; gp=[p for p in gp if p and p.area>0]
    fp=unary_union(gp) if gp else unary_union([poly(r['p']) for r in b['r'] if poly(r['p'])])
    if fp.is_empty: continue
    c=fp.centroid
    dr=route.distance(c); dd=dsp.distance(c); tall=hmax>=40
    if not tall and dr>900 and dd>350: continue
    seed=random.random()
    if not tall or dr>2500:
        # one block: the footprint, at the height most of its roof stands
        rz=sorted(((poly(r['p']).area if poly(r['p']) else 0, r['z']) for r in b['r']),key=lambda t:-t[0])
        tot=sum(a for a,_ in rz) or 1; acc=0; hh=hmax
        for a,z in sorted(rz,key=lambda t:-t[1]):
            acc+=a
            if acc>=tot*0.3: hh=z; break
        if tall: hh=max(hh,hmax*0.92)
        for p in polys(fp):
            if p.area<25: continue
            r=ring(p,1.5 if dr>900 else 1.0)
            if r: prisms.append((round(hh,1),r,seed,hmax))
        nb+=1; continue
    # a tower: its tiers, roofs of a height merged, each a column from the ground
    lv={}
    for r in b['r']:
        p=poly(r['p'])
        if p is None or p.area<1: continue
        k=round(r['z']/2.5); lv.setdefault(k,[]).append((p,r['z']))
    tiers=[]
    for k,ps in lv.items():
        u=unary_union([p for p,_ in ps]); z=max(z for _,z in ps)
        for p in polys(u.buffer(0.3).buffer(-0.3)):
            if p.area>=40 or z>=hmax-0.5: tiers.append((p.area,z,p))
    tiers.sort(key=lambda t:-t[0]); keep=tiers[:10]
    if not any(t[1]>=hmax-0.5 for t in keep):
        top=max(tiers,key=lambda t:t[1]); keep.append(top)
    for a,z,p in keep:
        r=ring(p,0.8)
        if r: prisms.append((round(z,1),r,seed,hmax))
    nb+=1
walls=sum(len(r) for _,r,_,_ in prisms)
print('buildings',nb,'prisms',len(prisms),'walls',walls)
def skin(seed,h):
    if h>=80: return 2 if seed<.36 else 1 if seed<.68 else 3      # glass, dark, green
    if h>=40: return [4,1,2,5,4][int(seed*5)]                      # limestone, dark, glass, terracotta
    return [0,0,4,5,0,4][int(seed*6)]                               # brick, limestone, terracotta
SK=['brick','dark','glass','green','limestone','terracotta']
out=[]
for h,r,seed,hm in prisms:
    out.append([SK.index(SK[skin(seed,hm)]),h]+[round(v,1) for xy in r for v in xy])
json.dump({'skins':SK,'origin':[40.758902,-73.985101],'p':out},open('city.json','w'),separators=(',',':'))
import os; print(os.path.getsize('city.json')//1024,'KB')
