"""Warm late-afternoon sky (equirectangular, 2048x1024) for background + environment light.

Generated, not photographed: the architect's renders show a soft blue-grey sky with pink-lit
cumulus and a peach haze at the horizon. Noise is projected onto a cloud plane so clouds
shrink and flatten towards the horizon like in the renders. Output: public/tex/cielo.jpg
"""
import os
import numpy as np
from PIL import Image

W, H = 2048, 1024
rng = np.random.default_rng(7)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def value_noise(x, y, seed):
    r = np.random.default_rng(seed)
    g = r.random((256, 256))
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = g[yi % 256, xi % 256]
    b = g[yi % 256, (xi + 1) % 256]
    c = g[(yi + 1) % 256, xi % 256]
    d = g[(yi + 1) % 256, (xi + 1) % 256]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(x, y, oct=6, seed=1):
    s, amp, tot = 0.0, 0.5, 0.0
    for o in range(oct):
        s = s + amp * value_noise(x, y, seed + o)
        tot += amp
        x, y = x * 2.03 + 17.1, y * 2.03 - 9.3
        amp *= 0.52
    return s / tot


v, u = np.mgrid[0:H, 0:W]
lon = (u + 0.5) / W * 2 * np.pi
el = (0.5 - (v + 0.5) / H) * np.pi  # +pi/2 zenith
e = np.clip(el, 0, None)
sun_lon, sun_el = np.radians(200.0), np.radians(12.0)
cosang = np.cos(e) * np.cos(sun_el) * np.cos(lon - sun_lon) + np.sin(e) * np.sin(sun_el)

# base gradient: blue-grey zenith -> soft lilac -> peach horizon haze
zen = np.array([0.45, 0.57, 0.76])
mid = np.array([0.64, 0.70, 0.84])
hor = np.array([0.93, 0.84, 0.80])
t = np.clip(e / np.radians(30), 0, 1) ** 0.6
col = (hor[None, None] * (1 - t[..., None]) + mid[None, None] * t[..., None])
t2 = np.clip((e - np.radians(25)) / np.radians(65), 0, 1)
col = col * (1 - t2[..., None]) + zen[None, None] * t2[..., None]
glow = np.clip(cosang, 0, 1) ** 6
col = col + glow[..., None] * np.array([0.25, 0.14, 0.06])[None, None]

# cumulus on a plane at "height 1": horizontal distance = cot(el)
d = 1.0 / np.maximum(np.tan(e), 0.035)
px = d * np.cos(lon) * 2.2
py = d * np.sin(lon) * 2.2 * 1.6
n = fbm(px + 40, py + 40, 6, seed=3)
cover = np.clip((n - 0.47) / 0.2, 0, 1)
cover = cover * np.clip(e / np.radians(1.5), 0, 1)
detail = fbm(px * 3 + 5, py * 3 + 2, 4, seed=21)
lit = np.clip(0.55 + 0.6 * (detail - 0.5) + 0.35 * np.clip(cosang, 0, 1), 0, 1)
cloud_hi = np.array([1.0, 0.92, 0.88])
cloud_lo = np.array([0.70, 0.66, 0.72])
ccol = cloud_lo[None, None] * (1 - lit[..., None]) + cloud_hi[None, None] * lit[..., None]
haze = np.clip(1 - e / np.radians(10), 0, 1)[..., None] * 0.55
ccol = ccol * (1 - haze) + hor[None, None] * haze
a = (cover ** 0.8)[..., None] * 0.92
col = col * (1 - a) + ccol * a

# below horizon: warm grey ground haze (terrain covers it in the viewer)
below = el < 0
gcol = np.array([0.80, 0.72, 0.66])
k = np.clip(-el / np.radians(8), 0, 1)[..., None]
col = np.where(below[..., None], hor[None, None] * (1 - k) + gcol[None, None] * k, col)

img = Image.fromarray((np.clip(col, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8))
out = os.path.join(ROOT, "public", "tex", "cielo.jpg")
img.save(out, quality=90)
print("wrote", out)
