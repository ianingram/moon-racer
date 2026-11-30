"""skyclean.py (30 Nov): the last tenth of a joined sky band, down to its horizon, eased into a horizontally blurred copy of
   itself, so the dark smudges where two takes met at the horizon go and the glow along it stays.
   usage: skyclean.py in.jpg out.jpg   (then save as sites/<id>/sky.jpg and add sky {file, sunAz, sunEl} to the site in sites.json)"""
import sys, numpy as np
from PIL import Image, ImageFilter
a=Image.open(sys.argv[1]).convert('RGB'); W,H=a.size
A=np.asarray(a).astype(np.float32)
# a horizontally blurred copy: keeps the colour of the glow along the horizon, loses the smudges where takes met
B=np.asarray(a.filter(ImageFilter.GaussianBlur(radius=0))).astype(np.float32)
k=int(W*.025); pad=np.concatenate([A[:,-3*k:],A,A[:,:3*k]],1)
from scipy.ndimage import gaussian_filter1d
Bl=gaussian_filter1d(pad,k,axis=1)[:,3*k:-3*k]
y=np.arange(H)/H; w=np.clip((y-.80)/(.90-.80),0,1); w=(w*w*(3-2*w))[:,None,None]
out=A*(1-w)+Bl*w
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(sys.argv[2],quality=88)
