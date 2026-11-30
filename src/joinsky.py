"""Join three sky takes round the compass into one panorama for the Cape stage.
   usage: joinsky.py sun.png right.png left.png out.jpg [nogain]   (nogain: skip the seam brightness correction, which streaks big cumulus — Stonehenge)
   The takes are 21:9, horizon about a tenth up from the bottom. Each is levelled on its own horizon (the strongest
   bright-to-dark step in the lowest third), scaled to one height, laid sun · right · left round the compass with
   soft overlaps, and the seam from the last back to the first blended too. The result: 4096 wide, the horizon
   exactly one tenth up, the sun a sixth of the way along."""
import sys, numpy as np
from PIL import Image
def horizon(a):
    g = a.mean(2); h = g.shape[0]; lo = int(h * 0.6)
    d = np.abs(np.diff(g[lo:].mean(1))); return lo + int(np.argmax(d))
def prep(p, H):
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
    hz = horizon(a); top = hz / 0.9                      # keep the sky, make the horizon one tenth up
    a = a[:min(a.shape[0], int(round(top)))]
    if a.shape[0] < top: a = np.vstack([a, np.repeat(a[-1:], int(top) - a.shape[0], 0)])
    im = Image.fromarray(a.astype(np.uint8)); w = int(round(im.width * H / im.height))
    return np.asarray(im.resize((w, H), Image.LANCZOS)).astype(np.float32)
sun, right, left, out = sys.argv[1:5]; GAIN = len(sys.argv) < 6 or sys.argv[5] != "nogain"
H = 700
T = [prep(p, H) for p in (sun, right, left)]
ov = int(T[0].shape[1] * 0.2)
def blend(a, b):                                          # a then b, overlapping ov columns
    w = np.linspace(0, 1, ov)[None, :, None]
    return np.concatenate([a[:, :-ov], a[:, -ov:] * (1 - w) + b[:, :ov] * w, b[:, ov:]], 1)
P = blend(blend(T[0], T[1]), T[2])
w = np.linspace(0, 1, ov)[None, :, None]                  # the wrap: the end into the start
P[:, :ov] = P[:, -ov:] * (1 - w) + P[:, :ov] * w; P = P[:, :-ov]
# the sun was at the middle of the first take: put it a sixth of the way along
c = T[0].shape[1] // 2 - int(P.shape[1] / 6); P = np.roll(P, -c, 1)
# even out the seams: each take darkens toward its own edges. Measure each column's brightness in the upper sky
# (median, so clouds count little), and pull its fine-scale wander back to the broad trend, which keeps the sun's glow.
def gsmooth(v, sig):
    n = v.shape[0]; k = np.exp(-0.5 * (np.arange(-3*sig, 3*sig+1) / sig) ** 2); k /= k.sum()
    vv = np.concatenate([v[-3*sig:], v, v[:3*sig]], 0)
    return np.stack([np.convolve(vv[:, i], k, 'valid') for i in range(v.shape[1])], 1)[:n]
W = P.shape[1]; band = P[:int(P.shape[0]*0.28)]
m = np.median(band.mean(2), 0)[:, None] + 1
g = np.clip(gsmooth(m, int(W*0.09)) / gsmooth(m, int(W*0.008)), 0.75, 1.3) if GAIN else np.ones_like(m)
P = P * g[None]
Image.fromarray(np.clip(P, 0, 255).astype(np.uint8)).resize((4096, int(4096 * H / P.shape[1])), Image.LANCZOS).save(out, quality=88)
print(out, Image.open(out).size)
