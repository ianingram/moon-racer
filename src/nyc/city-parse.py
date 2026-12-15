import re, json, math, sys
from pyproj import Transformer
t=Transformer.from_crs(2263,4326,always_xy=True)
LAT0,LON0=40.758902,-73.985101; C=math.cos(math.radians(LAT0)); FT=0.3048
def loc(x,y):
    lon,lat=t.transform(x,y); return (round((lon-LON0)*111320*C,1), round((lat-LAT0)*110574,1))
bre=re.compile(r'<bldg:(GroundSurface|WallSurface|RoofSurface)[ >]')
pos=re.compile(r'<gml:posList[^>]*>([^<]*)</gml:posList>')
out=[]; tf=Transformer.from_crs(4326,2263,always_xy=True)
BX0,BY0=tf.transform(-74.032,40.683); BX1,BY1=tf.transform(-73.935,40.787)
for da in sys.argv[1:]:
    cur=None;kind=None;n=0
    with open(f'DA_WISE_GMLs/DA{da}_3D_Buildings_Merged.gml') as f:
        for line in f:
            if '<bldg:Building ' in line: cur={'g':[],'r':[]};kind=None;continue
            if cur is None: continue
            m=bre.search(line)
            if m: kind=m.group(1); continue
            if '<gml:posList' in line:
                s=line
                while '</gml:posList>' not in s: s+=next(f)
                if kind in ('GroundSurface','RoofSurface'):
                    v=list(map(float,pos.search(s).group(1).split()))
                    cur['g' if kind=='GroundSurface' else 'r'].append([(v[i],v[i+1],v[i+2]) for i in range(0,len(v),3)])
                continue
            if '</bldg:Building>' in line:
                pts=[p for ps in cur['g'] for p in ps] or [p for ps in cur['r'] for p in ps]
                if pts:
                    cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts)
                    if BX0<cx<BX1 and BY0<cy<BY1 and cur['r']:
                        gz=min(p[2] for ps in cur['g'] for p in ps) if cur['g'] else min(p[2] for ps in cur['r'] for p in ps)
                        roofs=[]
                        for ps in cur['r']:
                            q=ps[:-1] if ps[0]==ps[-1] else ps
                            if len(q)<3: continue
                            roofs.append({'z':round((max(p[2] for p in q)-gz)*FT,1),'p':[loc(p[0],p[1]) for p in q]})
                        gp=[]
                        for ps in cur['g']:
                            q=ps[:-1] if ps[0]==ps[-1] else ps
                            gp.append([loc(p[0],p[1]) for p in q])
                        out.append({'gz':round(gz*FT,1),'r':roofs,'g':gp})
                        n+=1
                cur=None
    print('DA',da,n,flush=True)
json.dump(out,open('city_raw.json','w'),separators=(',',':'))
print(len(out))
