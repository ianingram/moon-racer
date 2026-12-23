# Verona's own painted sky band (22 Dec 2026): 4096 x 686, the same layout as the other sites' skies (loadSky): the top 90% of
# the height is the sky from 54 degrees up down to the horizon (row 617), the rest a hazy plain; column 683 is the sun's bearing
# (sunAz 200), north at 2503, east 3527, south 455, west 1479. Mid-afternoon: deep blue overhead, warm haze low, cumulus lit
# from the south-south-west, high cirrus; the Lessini foothills and, far behind and paler, the Alps along the north; the Po plain
# flat and hazed to the south. Painted (oil-like) at the end so it sits with the other skies.
import numpy as np, cv2, math
W, H = 4096, 686; HZ = int(H * .9); PXD = HZ / 54.0   # pixels per degree of elevation
rng = np.random.default_rng(22)
def field(beta, shape=(H, W), seed=0):   # periodic noise with a 1/f^beta spectrum (wraps round the band)
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal(shape)); ky = np.fft.fftfreq(shape[0])[:, None]; kx = np.fft.rfftfreq(shape[1])[None, :]
    k = np.sqrt(kx ** 2 + (ky * shape[1] / shape[0] * .35) ** 2); k[0, 0] = 1; f /= k ** beta; f[0, 0] = 0; n = np.fft.irfft2(f, s=shape); return (n - n.mean()) / n.std()
y = np.arange(H)[:, None].astype(np.float32); x = np.arange(W)[None, :].astype(np.float32)
el = (HZ - y) / PXD   # degrees above the horizon
sunx, suny = 683, HZ - 30 * PXD
# --- the sky's light
t = np.clip(el / 54, 0, 1) ** .55
zen, mid, low = np.array([46, 92, 168]), np.array([96, 148, 206]), np.array([214, 214, 204])
sky = (low * (1 - np.clip(t / .35, 0, 1))[..., None] + mid * np.clip(t / .35, 0, 1)[..., None]) * (1 - np.clip((t - .35) / .65, 0, 1))[..., None] + zen * np.clip((t - .35) / .65, 0, 1)[..., None]
dx = np.minimum(np.abs(x - sunx), W - np.abs(x - sunx)); dsun = np.sqrt(dx ** 2 + ((y - suny) * 1.0) ** 2) / PXD   # degrees from the sun
glow = np.exp(-dsun / 9) * .55 + np.exp(-dsun / 40) * .25
sky = sky * (1 - glow[..., None] * .5) + np.array([255, 246, 222]) * glow[..., None] * .5
sky = sky + (np.exp(-np.clip(el, 0, None) / 3.5) * 22)[..., None] * np.array([1, .95, .8])   # the haze lies warm along the horizon
sky = np.broadcast_to(sky, (H, W, 3)).astype(np.float32).copy()
# --- cumulus: forty-odd heaps, each built of round puffs on a flat base, smaller and flatter toward the horizon,
# lit from the sun's side, grey-violet in their shade, fading into the haze low down
dens = np.zeros((H, W), np.float32); top = np.zeros((H, W), np.float32)
r2 = np.random.default_rng(7)
for c in range(46):
    ce = r2.uniform(5, 34) if c % 4 else r2.uniform(3, 9); cxp = r2.uniform(0, W); sz = (40 + r2.uniform(0, 1) ** 1.5 * 260) * (0.35 + ce / 34)
    flat = .45 + .35 * min(1, ce / 25); by = HZ - ce * PXD
    for p in range(int(6 + sz / 14)):
        px = cxp + r2.normal(0, sz * .42); rr = sz * r2.uniform(.18, .38); py = by - rr * flat * r2.uniform(.4, 1.6)
        x0, x1 = int(px - rr * 1.3), int(px + rr * 1.3); y0, y1 = int(max(0, py - rr)), int(min(HZ, by + 2))
        if y1 <= y0: continue
        xs = np.arange(x0, x1) % W; yy = np.arange(y0, y1)[:, None]; xx = np.arange(x0, x1)[None, :]
        d = np.sqrt(((xx - px) / rr) ** 2 + ((yy - py) / (rr * flat * 1.1)) ** 2)
        v = np.clip(1.25 - d, 0, 1) ** .6 * (yy <= by)
        dens[y0:y1][:, xs] = np.maximum(dens[y0:y1][:, xs], v)
nz = field(1.0, seed=9) * .5 + field(.6, seed=10) * .5
dens = np.clip(dens * 1.15 + nz * .12 - .06, 0, 1) * (el > .25)
dens = cv2.GaussianBlur(dens, (0, 0), 1.2)
bd = cv2.GaussianBlur(dens, (0, 0), 7); shade = np.clip((np.roll(bd, -10, axis=0) - np.roll(bd, 10, axis=0)) * 1.6, -1, 1)   # more cloud below than above: a lit top; more above: a shadowed base
lit = np.clip(.62 + shade * .7 + (1 - np.clip(dsun / 140, 0, 1)) * .22 + nz * .06, .15, 1.1)
cw = np.array([252, 250, 244]); cs = np.array([140, 142, 166])
cc = cs + (cw - cs) * lit[..., None]
haze = np.clip(1 - el / 12, 0, 1)[..., None] * .5
cc = cc * (1 - haze) + sky * haze
sky = sky * (1 - dens[..., None]) + cc * dens[..., None]
# --- high cirrus, drawn out in streaks
ci = field(1.4, seed=4); ci = cv2.GaussianBlur(ci.astype(np.float32), (0, 0), sigmaX=22, sigmaY=1.5)
ci = np.clip((ci - .9) * .5, 0, .35) * np.exp(-((el - 40) / 9) ** 2)
sky = sky * (1 - ci[..., None]) + np.array([244, 244, 246]) * ci[..., None]
# --- the north: the Alps far and pale, the Lessini foothills nearer, darker, wooded blue-green; the plain flat to the south
north = 2503; dn = np.minimum(np.abs(np.arange(W) - north), W - np.abs(np.arange(W) - north))   # columns from north
def ridge(seed, amp, rough, width):   # a 1-D jagged skyline, wrapping round the band
    r = np.random.default_rng(seed); f = np.fft.rfft(r.standard_normal(W)); k = np.fft.rfftfreq(W); k[0] = 1; f /= k ** rough; f[0] = 0; n = np.fft.irfft(f, n=W)
    n = (n - n.min()) / (n.max() - n.min()); g = np.fft.irfft(np.fft.rfft(r.standard_normal(W)) / np.maximum(np.fft.rfftfreq(W), 1 / W) ** .9, n=W); g = 1 - np.abs(g / np.abs(g).max())
    env = np.clip(1 - (dn / width) ** 2, 0, 1) ** .7; return (n * .65 + g ** 3 * .45) * amp * env
alps = ridge(5, 4.6 * PXD, 1.05, 1450) + 1.0 * PXD * np.clip(1 - (dn / 1500) ** 2, 0, 1)
hills = ridge(6, 1.6 * PXD, 1.4, 1250) + .4 * PXD * np.clip(1 - (dn / 1300) ** 2, 0, 1)
ys = np.arange(H)[:, None]
hgt = (HZ - ys).astype(np.float32)   # pixels above the horizon
am = cv2.GaussianBlur((hgt <= alps[None, :]).astype(np.float32), (0, 0), 1.0); hm = cv2.GaussianBlur((hgt <= hills[None, :]).astype(np.float32), (0, 0), .8)
rel = np.clip(hgt / np.maximum(alps[None, :], 1), 0, 1)   # how far up its own slope
alpcol = np.array([118, 136, 168])[None, None, :] * (1 - rel[..., None] * .25) + np.array([190, 200, 216])[None, None, :] * rel[..., None] * .25
snowA = np.clip((hgt - np.maximum(alps * .62, 2.2 * PXD)[None, :]) / (.12 * np.maximum(alps[None, :], 1)), 0, 1) * (rel > 0)
col = alpcol * (1 - snowA[..., None]) + np.array([236, 240, 246]) * snowA[..., None]
img = sky.copy(); img = img * (1 - am[..., None] * .85) + col * am[..., None] * .85
img = img * (1 - hm[..., None] * .9) + np.array([78, 100, 102]) * hm[..., None] * .9
# below the horizon: the plain in haze (the ground covers this in the game)
img[HZ:] = np.array([150, 156, 140])
img = np.clip(img, 0, 255).astype(np.uint8)
# --- painted: an oil-like pass, then a touch of canvas grain
bgr = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
pad = 64; big = cv2.copyMakeBorder(bgr, 0, 0, pad, pad, cv2.BORDER_WRAP)   # keep the wrap seamless through the filters
big = cv2.edgePreservingFilter(big, flags=1, sigma_s=40, sigma_r=.25)
big = np.clip(big + rng.normal(0, 2.2, big.shape), 0, 255).astype(np.uint8)
out = big[:, pad:pad + W]
cv2.imwrite('/home/claude/sky/verona-sky.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 88])
cv2.imwrite('/tmp/vsky.jpg', cv2.resize(out, (1600, 268)))
print('ok', out.shape)
