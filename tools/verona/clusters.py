# foliage cluster cards from the ambientCG CC0 leaf atlases: many leaves scattered, overlapped and shaded into a clump, on alpha
import numpy as np, glob, random, math
from PIL import Image, ImageEnhance, ImageFilter
D='/home/claude/park/dl/'
def leaves(name, grid):
    c=Image.open(glob.glob(D+name+'/*Color.jpg')[0]).convert('RGB'); o=Image.open(glob.glob(D+name+'/*Opacity.jpg')[0]).convert('L')
    W,H=c.size; gx,gy=grid; out=[]
    for j in range(gy):
        for i in range(gx):
            box=(i*W//gx, j*H//gy, (i+1)*W//gx, (j+1)*H//gy); rgba=c.crop(box).convert('RGBA'); rgba.putalpha(o.crop(box))
            bb=rgba.getbbox(); 
            if bb: out.append(rgba.crop(bb))
    return out
def cluster(L, n, size, seed, leaf=(46,70), tint=(1,1,1), extra=None, shape='round'):
    rnd=random.Random(seed); im=Image.new('RGBA',(size,size),(0,0,0,0)); cx=cy=size/2
    for k in range(n):
        r=(rnd.random()**.6)*size*.43; a=rnd.random()*6.283
        x=cx+math.cos(a)*r; y=cy+math.sin(a)*r*(.9 if shape=='round' else 1.0)
        lf=rnd.choice(L); s=rnd.uniform(*leaf)/max(lf.size); lf=lf.resize((max(2,int(lf.size[0]*s)),max(2,int(lf.size[1]*s))), Image.LANCZOS).rotate(rnd.uniform(0,360), expand=True, resample=Image.BICUBIC)
        # depth shading: leaves deep in the clump and low are darker, top-left lit
        sh=.78+.3*(1-r/(size*.45))*.5+.22*((cy-y)/size+.5)+rnd.uniform(-.08,.08)
        rgb=lf.convert('RGB'); rgb=ImageEnhance.Brightness(rgb).enhance(sh); 
        arr=np.asarray(rgb).astype(np.float32)*np.array(tint); rgb=Image.fromarray(np.clip(arr,0,255).astype(np.uint8)); rgb.putalpha(lf.getchannel('A'))
        im.alpha_composite(rgb,(int(x-rgb.size[0]/2),int(y-rgb.size[1]/2)))
        if extra and rnd.random()<extra[1]:
            fl=rnd.choice(extra[0]); s=rnd.uniform(18,30)/max(fl.size); fl=fl.resize((max(2,int(fl.size[0]*s)),max(2,int(fl.size[1]*s))), Image.LANCZOS)
            im.alpha_composite(fl,(int(x-fl.size[0]/2+rnd.uniform(-10,10)),int(y-fl.size[1]/2+rnd.uniform(-10,10))))
    return im
beech=leaves('LeafSet024',(3,3)); birch=leaves('LeafSet014',(3,2)); plane=leaves('LeafSet009',(3,2)); lilac=leaves('LeafSet004',(3,2)); thuja=leaves('LeafSet019',(1,3)); daisy=leaves('FlowerSet001',(3,2))
# pink blossoms for the flowering shrubs: the daisies' petals turned to rose
pink=[]
for f in daisy:
    a=np.asarray(f).astype(np.float32); r,g,b,al=a[...,0],a[...,1],a[...,2],a[...,3]; white=(r>170)&(g>170)&(b>170)
    a[...,0]=np.where(white,235,r); a[...,1]=np.where(white,120+ (g-170)*.3,g*.8); a[...,2]=np.where(white,170,b*.6); pink.append(Image.fromarray(np.clip(a,0,255).astype(np.uint8)))
sets={'oak':(beech,(1,1.02,.92)),'birch':(birch,(1.02,1.05,.9)),'plane':(plane,(.88,1.0,.78)),'shrub':(lilac,(.82,1.12,.78))}
for nm,(L,t) in sets.items():
    atlas=Image.new('RGBA',(1024,1024),(0,0,0,0))
    for q in range(4):
        cl=cluster(L, 300 if nm!='shrub' else 300, 512, q*7+len(nm), leaf=(40,62) if nm!='birch' else (30,46), tint=t, extra=(pink,.32) if nm=='shrub' else None)
        atlas.paste(cl,((q%2)*512,(q//2)*512))
    atlas.save(f'/home/claude/park/tex/leaves-{nm}.png')
# cypress sprays: long dense flames of thuja
atlas=Image.new('RGBA',(1024,1024),(0,0,0,0))
for q in range(4):
    rnd=random.Random(q); im=Image.new('RGBA',(512,512),(0,0,0,0))
    for k in range(70):
        sp=rnd.choice(thuja); s=rnd.uniform(160,260)/max(sp.size); sp=sp.resize((int(sp.size[0]*s),int(sp.size[1]*s)),Image.LANCZOS).rotate(rnd.uniform(60,120),expand=True)
        rgb=ImageEnhance.Brightness(sp.convert('RGB')).enhance(rnd.uniform(.75,1.15)); rgb.putalpha(sp.getchannel('A'))
        im.alpha_composite(rgb,(int(256-rgb.size[0]/2+rnd.uniform(-90,90)),int(256-rgb.size[1]/2+rnd.uniform(-200,200))))
    atlas.paste(im,((q%2)*512,(q//2)*512))
atlas.save('/home/claude/park/tex/leaves-cypress.png')
# preview on white
for nm in ['oak','birch','plane','shrub','cypress']:
    a=Image.open(f'/home/claude/park/tex/leaves-{nm}.png'); bg=Image.new('RGBA',a.size,(200,215,230,255)); bg.alpha_composite(a); bg.convert('RGB').resize((400,400)).save(f'/tmp/cl-{nm}.jpg')
print('ok')
