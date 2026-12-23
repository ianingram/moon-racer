# Verona's sky layer (22 Dec 2026): the painted sky's clouds and mountains without the sky's colour, for the active sky to light.
# Same band as paint.py (4096 x 686, horizon at row 617, 54 degrees up, sun's bearing at column 683). RGBA:
#   R  how lit the cloud is (its top toward the sun 1, its shaded base 0); where there is land, what the land is: 0 the wooded
#      Lessini foothills, .5 the Alps' rock, 1 snow
#   G  cloud density (cumulus and cirrus)
#   B  land cover
# (no alpha: browsers may drop the colour of clear pixels)
import numpy as np, cv2
src = open('/home/claude/sky/paint.py').read()
exec(src.split("# --- high cirrus")[0])                     # dens, lit, sky ...
exec("# --- high cirrus" + src.split("# --- high cirrus")[1].split("img = sky.copy()")[0])   # ci, alps, hills, am, hm, rel, snowA
G_ = 1 - (1 - dens) * (1 - ci / .35 * .55)
R_ = np.where(ci / .35 * .55 > dens, .95, lit / 1.1)
land = np.maximum(am * .92, hm * .95)
kind = np.where(hm > .3, 0.0, .5); kind = kind * (1 - snowA) + snowA
R_ = np.where(land > .02, kind, R_)
out = np.dstack([R_, G_, land]); out[HZ:] = [0, 0, 1]   # below the horizon: land (the ground covers it)
out = np.clip(out * 255 + .5, 0, 255).astype(np.uint8)
cv2.imwrite('/home/claude/sky/verona-sky-layer.png', cv2.cvtColor(out, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_PNG_COMPRESSION, 9])
print('layer', out.shape)
