# a daisy clump card (ambientCG FlowerSet001, CC0): grass blades with daisies over them, on alpha; 2:1, the root at the bottom edge
import random, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
exec(open('/home/claude/park/clusters.py').read().split("# pink blossoms")[0].split("beech=leaves")[0])
daisy=leaves('FlowerSet001',(3,2)); rnd=random.Random(5)
W,H=1024,512; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
for k in range(260):   # blades
    x=rnd.uniform(60,W-60); h=rnd.uniform(.35,.85)*H; lean=rnd.uniform(-.35,.35); w=rnd.uniform(5,11); g=rnd.uniform(.75,1.15)
    col=(int(70*g),int(118*g),int(44*g),255)
    tip=(x+lean*h, H-h); d.polygon([(x-w,H),(x+w,H),tip],fill=col)
for k in range(34):   # daisies on stalks
    x=rnd.uniform(120,W-120); y=rnd.uniform(.18,.55)*H
    d.line([(x,H),(x+rnd.uniform(-20,20),y)],fill=(80,120,50,255),width=4)
    f=rnd.choice(daisy); s=rnd.uniform(60,95)/max(f.size); f=f.resize((max(2,int(f.size[0]*s)),max(2,int(f.size[1]*s))),Image.LANCZOS)
    im.alpha_composite(f,(int(x-f.size[0]/2),int(y-f.size[1]/2)))
im=im.resize((256,128),Image.LANCZOS)
a=np.asarray(im).astype(np.float32); al=a[...,3:4]/255
# bleed colour into the clear part so the mips stay green
rgb=Image.fromarray(a[...,:3].astype(np.uint8)); m=Image.fromarray((al[...,0]>.05).astype(np.uint8)*255)
fill=rgb.copy()
for r in (2,4,8,16,32):
    bl=rgb.filter(ImageFilter.BoxBlur(r)); mb=m.filter(ImageFilter.BoxBlur(r)); fa=np.asarray(bl).astype(np.float32); ma=np.asarray(mb).astype(np.float32)[...,None]/255
    fa=np.where(ma>0.01, fa/np.maximum(ma,1e-3)*1.0, fa); cur=np.asarray(fill).astype(np.float32)
    keep=np.asarray(m)[...,None]>0; fill=Image.fromarray(np.clip(np.where(keep,cur,fa),0,255).astype(np.uint8)); m=Image.fromarray(((np.asarray(mb)>2)*255).astype(np.uint8))
out=np.dstack([np.asarray(fill),a[...,3]]).astype(np.uint8); Image.fromarray(out,'RGBA').save('out/flowers.png')
print('ok')
