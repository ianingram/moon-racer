# Park trees for Verona (22 Dec 2026, after the Hoop Dreams park): oak, plane, birch, flowering shrub, Italian cypress.
# Branches are tapered tubes; the foliage is crossed cards carrying clusters of real leaves (ambientCG LeafSet024/009/014/004/019,
# FlowerSet001, CC0) with normals bent outward from the crown so the leaves shade as a volume. Each tree is built 8 m tall
# (the game scales by height / 8) and written as one .glb with its textures inside.
import numpy as np, math, random, json, struct, io
from PIL import Image
T='/home/claude/park/tex/'; DL='/home/claude/park/dl/'
def unit(v): v=np.asarray(v,float); n=np.linalg.norm(v); return v/n if n>1e-9 else v
def perp(d):
    a=np.array([1,0,0]) if abs(d[0])<.9 else np.array([0,0,1]); u=unit(np.cross(d,a)); return u, np.cross(d,u)
class Mesh:
    def __init__(s): s.P=[]; s.N=[]; s.U=[]; s.I=[]
    def tube(s, p0, p1, r0, r1, sides=6, vrep=2.0):
        d=unit(np.subtract(p1,p0)); u,v=perp(d); L=np.linalg.norm(np.subtract(p1,p0)); b=len(s.P)
        for ring,(p,r) in enumerate(((p0,r0),(p1,r1))):
            for k in range(sides+1):
                a=2*math.pi*k/sides; n=math.cos(a)*u+math.sin(a)*v
                s.P.append(np.add(p, n*r)); s.N.append(n); s.U.append((k/sides, ring*L/vrep))
        for k in range(sides):
            a=b+k; c=b+sides+1+k; s.I+= [a,c,a+1, a+1,c,c+1]
    def card(s, c, w, h, ax_u, ax_v, nrm, tile):
        b=len(s.P); u0,v0=(tile%2)*.5,(tile//2)*.5
        for (i,j) in ((-1,-1),(1,-1),(1,1),(-1,1)):
            s.P.append(np.asarray(c)+ax_u*i*w/2+ax_v*j*h/2); s.N.append(nrm); s.U.append((u0+(i+1)/4, v0+(j+1)/4))
        s.I+=[b,b+1,b+2, b,b+2,b+3]
def foliage(m, c, size, centre, rnd, up=.35):
    radial=unit(np.subtract(c,centre)*np.array([1,.8,1])+np.array([0,up,0]))
    for q in range(2):   # two cards facing out from the crown, turned apart about the up axis, each with its own roll
        rot=(q-.5)*1.0+rnd.uniform(-.25,.25); ca,sa=math.cos(rot),math.sin(rot)
        f=unit(np.array([radial[0]*ca-radial[2]*sa, radial[1], radial[0]*sa+radial[2]*ca]))
        u,v=perp(f); roll=rnd.uniform(0,6.283); ax_u=math.cos(roll)*u+math.sin(roll)*v; ax_v=np.cross(f,ax_u)
        n=unit(f*.7+np.array([0,.3,0])); m.card(c, size, size, ax_u, ax_v, n, rnd.randrange(4))
def broadleaf(seed, trunk_h, trunk_r, n_prim, prim_ang, prim_len, crown_c, crown_r, card, fill, droop=0.0, levels=3):
    rnd=random.Random(seed); bark=Mesh(); leaf=Mesh(); top=np.array([0,trunk_h,0])
    bark.tube([0,-.3,0],[0,trunk_h*.55,0],trunk_r*1.25,trunk_r,8); bark.tube([0,trunk_h*.55,0],top,trunk_r,trunk_r*.8,8)
    tips=[]
    def grow(p, d, L, r, lev):
        q=p+d*L; bark.tube(p,q,r,r*.72,6 if lev<2 else 4)
        if lev==levels: tips.append(q); return
        for k in range(rnd.choice((2,3)) if lev>0 else 1):
            u,v=perp(d); az=rnd.uniform(0,6.283); ang=math.radians(rnd.uniform(22,42))
            nd=unit(d*math.cos(ang)+(math.cos(az)*u+math.sin(az)*v)*math.sin(ang)+np.array([0,.18-droop*lev,0]))
            grow(q, nd, L*rnd.uniform(.62,.78), r*.66, lev+1)
        if lev>0 and rnd.random()<.5: tips.append(q)
    for k in range(n_prim):
        az=2*math.pi*k/n_prim+rnd.uniform(-.3,.3); ang=math.radians(prim_ang+rnd.uniform(-8,8))
        d=unit([math.sin(ang)*math.cos(az), math.cos(ang), math.sin(ang)*math.sin(az)]); h=top-np.array([0,rnd.uniform(0,trunk_h*.25),0])
        grow(h, d, prim_len*rnd.uniform(.85,1.1), trunk_r*.6, 1)
    centre=np.array(crown_c,float)
    for t in tips:
        for j in range(3): foliage(leaf, t+np.array([rnd.uniform(-.7,.7),rnd.uniform(-.4,.6),rnd.uniform(-.7,.7)]), card*.8*rnd.uniform(.85,1.15), centre, rnd)
    for k in range(fill):   # fill the crown so it does not read as see-through
        while True:
            p=np.array([rnd.uniform(-1,1),rnd.uniform(-1,1),rnd.uniform(-1,1)])
            if np.linalg.norm(p)<1: break
        foliage(leaf, centre+p*np.array(crown_r), card*.85*rnd.uniform(.9,1.3), centre, rnd)
    return bark, leaf
def cypress(seed):
    rnd=random.Random(seed); bark=Mesh(); leaf=Mesh(); H=8.0
    bark.tube([0,-.3,0],[0,H*.9,0],.16,.05,6)
    for k in range(70):
        t=rnd.uniform(.06,.97); h=H*t; R=1.05*math.sin(math.pi*min(1,(t+.04))**.85)**.8*(1-t*.35)+.12
        az=rnd.uniform(0,6.283); c=np.array([math.cos(az)*R*.55,h,math.sin(az)*R*.55]); radial=unit([math.cos(az),.15,math.sin(az)])
        ax_v=np.array([0,1,0]); ax_u=unit(np.cross(ax_v,radial)*rnd.choice((1,-1))+radial*rnd.uniform(-.4,.4))
        w=max(.5,R*1.6); leaf.card(c, w, rnd.uniform(1.6,2.4), ax_u, ax_v, unit(radial*.8+np.array([0,.2,0])), rnd.randrange(4))
    return bark, leaf
def poplar(seed):
    rnd=random.Random(seed); bark=Mesh(); leaf=Mesh(); H=8.0
    bark.tube([0,-.3,0],[0,H*.35,0],.18,.12,5)
    for k in range(16):
        t=rnd.uniform(.2,.98); h=H*t; R=.95*math.sin(math.pi*min(1,t*1.05))**.9+.15
        az=rnd.uniform(0,6.283); c=np.array([math.cos(az)*R*.4,h,math.sin(az)*R*.4]); radial=unit([math.cos(az),.2,math.sin(az)])
        ax_v=np.array([0,1,0]); ax_u=unit(np.cross(ax_v,radial)); leaf.card(c, max(.8,R*2.0), rnd.uniform(1.8,2.6), ax_u, ax_v, unit(radial*.75+np.array([0,.25,0])), rnd.randrange(4))
    return bark, leaf
def shrub(seed):
    rnd=random.Random(seed); bark=Mesh(); leaf=Mesh(); centre=np.array([0,3.0,0])
    for k in range(5): a=rnd.uniform(0,6.28); bark.tube([0,0,0],[math.cos(a)*1.6,3.2,math.sin(a)*1.6],.12,.06,4)
    for k in range(60):
        while True:
            p=np.array([rnd.uniform(-1,1),rnd.uniform(-.2,1),rnd.uniform(-1,1)])
            if np.linalg.norm(p)<1: break
        foliage(leaf, centre+p*np.array([3.4,2.8,3.4]), rnd.uniform(2.6,3.2), centre-np.array([0,1.0,0]), rnd, up=.1)
    return bark, leaf
# --- textures
def jpg(im, q=82): b=io.BytesIO(); im.convert('RGB').save(b,'JPEG',quality=q); return b.getvalue(), 'image/jpeg'
def bleed(im):   # fill the clear pixels with the colour of the leaves near them, so the mip levels do not darken at the edges
    import cv2
    a=np.asarray(im.convert('RGBA')).astype(np.float32); al=a[...,3:4]/255; rgb=a[...,:3]*al; acc=rgb.copy(); w=al.copy()
    for s in (2,6,16,40):
        acc=acc+cv2.GaussianBlur(rgb,(0,0),s)*(1-w.clip(0,1)); w=w+cv2.GaussianBlur(al,(0,0),s)[...,None]*(1-w.clip(0,1))
    col=acc/np.maximum(w,1e-4); out=np.concatenate([np.where(al>0.5, a[...,:3], col), a[...,3:4]],-1)
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8),'RGBA')
def png(im, sz): b=io.BytesIO(); bleed(im.resize((sz,sz),Image.LANCZOS)).quantize(256,method=Image.FASTOCTREE).save(b,'PNG',optimize=True); return b.getvalue(), 'image/png'
import glob
barkTex=jpg(Image.open(glob.glob(DL+'Bark001/*Color.jpg')[0]).resize((256,512)))
def birchBark():
    rnd=random.Random(3); im=Image.new('RGB',(128,256),(226,222,212)); px=im.load()
    a=np.array(im).astype(np.float32); a+=np.random.default_rng(1).normal(0,6,a.shape)
    for k in range(90):
        y=rnd.randrange(256); x=rnd.randrange(128); w=rnd.randrange(6,30); h=rnd.randrange(1,4); a[y:y+h, x:x+w]=[40,38,36]
    return jpg(Image.fromarray(np.clip(a,0,255).astype(np.uint8)))
# --- glb writer
def glb(path, lods, barkImg, leafImg, leafSize):
    """lods: [(name, bark, leaf), ...], one node and mesh each, sharing the two materials (bark 0, leaves 1)"""
    bufs=bytearray(); views=[]; accs=[]
    def add(data, target=None):
        nonlocal bufs
        while len(bufs)%4: bufs+=b'\0'
        off=len(bufs); bufs+=data; v={"buffer":0,"byteOffset":off,"byteLength":len(data)}
        if target: v["target"]=target
        views.append(v); return len(views)-1
    def acc(arr, typ, comp, target):
        a=np.asarray(arr, np.float32 if comp==5126 else np.uint32); vi=add(a.tobytes(), target)
        d={"bufferView":vi,"componentType":comp,"count":len(a),"type":typ}
        if typ=='VEC3': d["min"]=a.min(0).tolist(); d["max"]=a.max(0).tolist()
        accs.append(d); return len(accs)-1
    images=[]; textures=[]; mats=[]
    for img,leafy in ((barkImg,False),(leafImg,True)):
        data,mime=img; bv=add(data); images.append({"bufferView":bv,"mimeType":mime}); textures.append({"source":len(images)-1,"sampler":0})
        mat={"pbrMetallicRoughness":{"baseColorTexture":{"index":len(textures)-1},"metallicFactor":0,"roughnessFactor":.9},"name":"leaves" if leafy else "bark"}
        if leafy: mat.update({"alphaMode":"MASK","alphaCutoff":.45,"doubleSided":True})
        mats.append(mat)
    meshes=[]; nodes=[]; tris={}
    for name,bark,leaf in lods:
        prims=[]
        for mi,m in enumerate((bark,leaf)):
            if not m.I: continue
            P=np.array(m.P); N=np.array([unit(n) for n in m.N]); U=np.array(m.U)
            a_p=acc(P,'VEC3',5126,34962); a_n=acc(N,'VEC3',5126,34962); a_u=acc(U,'VEC2',5126,34962); a_i=acc(np.array(m.I,np.uint32),'SCALAR',5125,34963)
            prims.append({"attributes":{"POSITION":a_p,"NORMAL":a_n,"TEXCOORD_0":a_u},"indices":a_i,"material":mi})
        meshes.append({"primitives":prims,"name":name}); nodes.append({"mesh":len(meshes)-1,"name":name}); tris[name]=sum(len(m.I)//3 for m in (bark,leaf))
    js={"asset":{"version":"2.0","generator":"moon-racer trees.py"},"scene":0,"scenes":[{"nodes":list(range(len(nodes)))}],"nodes":nodes,"meshes":meshes,
        "materials":mats,"textures":textures,"images":images,"samplers":[{"magFilter":9729,"minFilter":9987,"wrapS":10497,"wrapT":10497}],"accessors":accs,"bufferViews":views,"buffers":[{"byteLength":len(bufs)}]}
    jb=json.dumps(js,separators=(',',':')).encode();
    while len(jb)%4: jb+=b' '
    while len(bufs)%4: bufs+=b'\0'
    out=struct.pack('<III',0x46546C67,2,12+8+len(jb)+8+len(bufs))+struct.pack('<II',len(jb),0x4E4F534A)+jb+struct.pack('<II',len(bufs),0x004E4942)+bytes(bufs)
    open(path,'wb').write(out); return len(out), tris
def far(seed, trunk_h, trunk_r, crown_c, crown_r, card, n=7):
    """the far tree (past ~450 m): a plain trunk and a handful of big cards round the crown"""
    rnd=random.Random(seed+1000); bark=Mesh(); leaf=Mesh(); centre=np.array(crown_c,float)
    bark.tube([0,-.3,0],[0,crown_c[1],0],trunk_r*1.1,trunk_r*.6,4)
    pts=[np.array([0,.55,0])]+[np.array([math.cos(a)*.62,rnd.uniform(-.35,.1),math.sin(a)*.62]) for a in np.linspace(0,2*math.pi,n-1,endpoint=False)+rnd.uniform(0,1)]
    for p in pts: foliage(leaf, centre+p*np.array(crown_r), card, centre, rnd)
    return bark, leaf
def scale8(b,l,H):   # fit to 8 m tall
    k=8.0/H
    for m in (b,l): m.P=[np.asarray(p)*k for p in m.P]
    return b,l
specs={
 'oak':   (lambda: scale8(*broadleaf(11, 2.6,.36, 6, 55, 3.4, (0,6.4,0), (5.0,3.6,5.0), 2.3, 60, droop=.02), 10.6), lambda: scale8(*far(11, 2.6,.36,(0,6.4,0),(5.0,3.6,5.0),5.6), 10.6)),
 'plane': (lambda: scale8(*broadleaf(23, 4.0,.36, 5, 38, 3.6, (0,8.8,0), (4.4,4.2,4.4), 2.3, 60), 13.6), lambda: scale8(*far(23, 4.0,.36,(0,8.8,0),(4.4,4.2,4.4),5.4), 13.6)),
 'birch': (lambda: scale8(*broadleaf(37, 5.0,.17, 5, 30, 3.0, (0,8.6,0), (2.6,3.8,2.6), 1.6, 44, droop=.12), 12.4), lambda: scale8(*far(37, 5.0,.17,(0,8.6,0),(2.6,3.8,2.6),4.2), 12.4)),
 'shrub': (lambda: shrub(5), None),
 'cypress': (lambda: cypress(7), None), 'poplar': (lambda: poplar(9), None) }
leafImgs={'oak':png(Image.open(T+'leaves-oak.png'),1024),'plane':png(Image.open(T+'leaves-plane.png'),1024),'birch':png(Image.open(T+'leaves-birch.png'),1024),
          'shrub':png(Image.open(T+'leaves-shrub.png'),512),'poplar':png(Image.open(T+'leaves-birch.png'),512),'cypress':png(Image.open(T+'leaves-cypress.png'),512)}
bb=birchBark()
for nm,(f,ff) in specs.items():
    b,l=f(); lods=[('tree',b,l)]+([('far',*ff())] if ff else [])
    size,tris=glb(f'/home/claude/park/out/tree-{nm}.glb', lods, bb if nm=='birch' else barkTex, leafImgs[nm], 0)
    ys=[p[1] for p in b.P+l.P]; print(nm, size//1024,'KB', tris,'h %.1f'%max(ys))
