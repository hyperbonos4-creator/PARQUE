#!/usr/bin/env python3
"""Commercial polished porcelain for the Edificio Parque viewer (referencia Andrea, 3-dic-2026).

    python3 scripts/make-porcelain.py [ruta/ref-andrea-piso-comercial.png]

Writes public/tex/porcelano_{albedo,normal,rough}.jpg (field), porcelano_borde_albedo.jpg
(darker beige strip along the storefronts) and porcelano_salvia_albedo.jpg (sage inlay), and
merges their entries into docs/materiales.json (the other materials are left alone).

Geometry: rectified 80 x 80 cm tiles, 3 mm joint, 3 x 3 tiles = 2.4 m per texture repeat
(640 px/m). Colours come from k-means of the floor and the green inlay in the architect's
photo, brought to a daylight albedo. Veining is procedural (domain-warped sine veins), one
random orientation per tile. Roughness is low (polished); joints are matte.
Needs numpy and Pillow.
"""
import colorsys
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "tex")
REF = sys.argv[1] if len(sys.argv) > 1 else "/workspace/parque-skp/ref-andrea-piso-comercial.png"
rng = np.random.default_rng(3_12_2026)

PX_M = 640  # pixels per metre
TILE = 512  # 80 cm
N = 3
S = TILE * N
JOINT = 2  # px per side -> 2-3 mm total joint


def kmeans(px, k, iters=25):
    c = px[rng.choice(len(px), k, replace=False)]
    for _ in range(iters):
        lab = ((px[:, None, :] - c[None]) ** 2).sum(-1).argmin(1)
        for j in range(k):
            if (lab == j).any():
                c[j] = px[lab == j].mean(0)
    w = np.bincount(lab, minlength=k) / len(px)
    o = np.argsort(-w)
    return c[o], w[o]


def hexc(c):
    return "#%02x%02x%02x" % tuple(int(round(float(np.clip(v, 0, 1)) * 255)) for v in c)


def to_albedo(c, target_l, sat=1.0):
    h, l, s = colorsys.rgb_to_hls(*c)
    return np.array(colorsys.hls_to_rgb(h, target_l, min(1.0, s * sat)))


img = np.asarray(Image.open(REF).convert("RGB")).astype(np.float64) / 255.0
H, W = img.shape[:2]
floor_px = img[int(H * 0.62) : int(H * 0.98), int(W * 0.04) : int(W * 0.98)].reshape(-1, 3)
# drop blown-out highlights and dark reflections: keep the body colour of the stone
l_px = floor_px.mean(1)
floor_px = floor_px[(l_px > 0.45) & (l_px < 0.88)]
pal, wts = kmeans(floor_px[rng.choice(len(floor_px), min(40000, len(floor_px)), replace=False)], 6)
pal = np.array([c for c in pal if not (c[1] > c[0] + 0.03)])  # drop the green inlay cluster
# green inlay: pixels where g clearly exceeds r and b
gm = img[int(H * 0.78) : int(H * 0.93), int(W * 0.36) : int(W * 0.8)].reshape(-1, 3)
gm = gm[(gm[:, 1] > gm[:, 0] + 0.06) & (gm[:, 1] > gm[:, 2] + 0.02)]
sage_ref = gm.mean(0) if len(gm) > 50 else np.array([0.42, 0.66, 0.55])

# Field: the warm cream of the photo, as a daylight albedo (L ~ 0.80), tame saturation.
base_ref = pal[0]
base = to_albedo(base_ref, 0.80, 1.7)
alt = [np.clip(base * f, 0, 1) for f in (0.965, 1.0, 1.02, 0.985)]
vein = to_albedo(base_ref, 0.58, 1.9)
border = to_albedo(base_ref, 0.66, 1.6)
sage = to_albedo(sage_ref, 0.62, 0.55)
grout = to_albedo(base_ref, 0.72, 0.6)


def lowpass_noise(size, cutoff, seed):
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((size, size)))
    fy = np.fft.fftfreq(size)[:, None]
    fx = np.fft.fftfreq(size)[None, :]
    k = np.sqrt(fx * fx + fy * fy) * size
    f *= np.exp(-((k / cutoff) ** 2))
    n = np.real(np.fft.ifft2(f))
    n -= n.mean()
    return n / (np.abs(n).max() + 1e-9)


def tile_pattern(seed):
    """One 80 cm tile: vein strength 0..1, a cloudy mottling in -1..1 and a fine grain."""
    r = np.random.default_rng(seed)
    cloud = lowpass_noise(TILE, 5, seed + 1)
    turb = 0.55 * lowpass_noise(TILE, 3.2, seed + 2) + 0.28 * lowpass_noise(TILE, 7, seed + 3) + 0.12 * lowpass_noise(TILE, 15, seed + 5)
    mask = 0.5 + 0.5 * lowpass_noise(TILE, 2.5, seed + 6)  # veins fade in and out
    yy, xx = np.mgrid[0:TILE, 0:TILE] / TILE
    ang = r.uniform(0, np.pi)
    u = np.cos(ang) * xx + np.sin(ang) * yy
    v = np.zeros((TILE, TILE))
    for i in range(2):
        freq = r.uniform(0.9, 1.8)
        ph = r.uniform(0, 6.28)
        t = np.abs(np.sin((u * freq + 0.42 * turb) * np.pi + ph))
        v = np.maximum(v, (1 - t) ** r.uniform(7, 12) * r.uniform(0.6, 1.0))
    # thin secondary veins
    t2 = np.abs(np.sin((u * r.uniform(3.5, 5.5) + 0.6 * turb) * np.pi + r.uniform(0, 6.28)))
    v = np.maximum(v, 0.35 * (1 - t2) ** 24)
    fine = lowpass_noise(TILE, 90, seed + 4)
    return np.clip(v * mask, 0, 1), cloud, fine


def build_albedo(base_col, tint_alt=None, vein_gain=1.0, strength=0.14):
    out = np.zeros((S, S, 3))
    for ty in range(N):
        for tx in range(N):
            seed = 1000 + ty * 31 + tx * 7
            v, cloud, fine = tile_pattern(seed)
            col = (tint_alt[(ty * N + tx) % len(tint_alt)] if tint_alt is not None else base_col)
            t = np.broadcast_to(col, (TILE, TILE, 3)).copy()
            t *= (1.0 + 0.035 * cloud + 0.012 * fine)[..., None]
            t = t * (1 - (strength * vein_gain * v)[..., None]) + vein[None, None, :] * (strength * vein_gain * v)[..., None] * 0.9
            out[ty * TILE : (ty + 1) * TILE, tx * TILE : (tx + 1) * TILE] = t
    # joints: thin lines at tile borders, matte beige grout
    for k in range(N):
        a = k * TILE
        for off in range(-JOINT, JOINT):
            out[(a + off) % S, :, :] = grout
            out[:, (a + off) % S, :] = grout
    return np.clip(out, 0, 1)


def save_rgb(arr, name, q=90):
    Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name), quality=q, subsampling=0)


def joint_mask():
    m = np.zeros((S, S))
    for k in range(N):
        a = k * TILE
        for off in range(-JOINT, JOINT):
            m[(a + off) % S, :] = 1
            m[:, (a + off) % S] = 1
    return m


jm = joint_mask()
alb = build_albedo(base, alt, 1.0, 0.38)
save_rgb(alb, "porcelano_albedo.jpg")
save_rgb(build_albedo(border, [border * (0.97 + 0.02 * i) for i in range(4)], 0.8, 0.30), "porcelano_borde_albedo.jpg")
save_rgb(build_albedo(sage, [sage * (0.97 + 0.02 * i) for i in range(4)], 0.5, 0.26), "porcelano_salvia_albedo.jpg")

# Roughness: polished porcelain 0.10 (+ faint micro-scratch variation), joints matte.
mic = lowpass_noise(S, 220, 77)
rough = 0.10 + 0.025 * mic + 0.03 * np.abs(lowpass_noise(S, 30, 78))
rough = np.where(jm > 0, 0.78, rough)
save_rgb(np.dstack([rough] * 3), "porcelano_rough.jpg", 92)

# Normal map: a shallow groove at the joints (OpenGL, +Y up) plus faint surface relief.
hgt = -jm.astype(np.float64)
k = np.ones(5) / 5.0
for _ in range(2):
    hgt = np.apply_along_axis(lambda r: np.convolve(r, k, mode="same"), 0, hgt)
    hgt = np.apply_along_axis(lambda r: np.convolve(r, k, mode="same"), 1, hgt)
hgt = hgt * 1.0 + 0.04 * lowpass_noise(S, 160, 79)
gy, gx = np.gradient(hgt)
nx, ny, nz = -gx * 6.0, gy * 6.0, np.ones_like(hgt)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nrm = np.dstack([nx / ln, ny / ln, nz / ln]) * 0.5 + 0.5
save_rgb(nrm, "porcelano_normal.jpg", 92)

# ------------------------------------------------------------------ docs/materiales.json (merge)
SRC = "referencia Andrea 3-dic-2026"
path = os.path.join(ROOT, "docs", "materiales.json")
mats = json.load(open(path)) if os.path.exists(path) else {}
mats["porcelano_comercial"] = {
    "nombre": "Porcelanato pulido de acabado comercial, crema marfil con veteado suave",
    "unidad": "Formato grande rectificado 80 × 80 cm, junta de 3 mm color arena; el 60 × 120 se lee igual a esta escala",
    "tile_m": [2.4, 2.4],
    "uso": "Piso del pasaje, la plazuela y los corredores interiores del Nivel 1 (no los locales, que siguen vacíos)",
    "fuente": SRC + " (foto 1: pasillo de centro comercial)",
    "paleta_ref": [hexc(c) for c in pal[:5]],
    "paleta_albedo": [hexc(c) for c in alt],
    "acabado": "Brillo alto: rugosidad 0,10, juntas mate 0,78; reflejo plano de las luces y vitrinas (Reflector de three.js) mezclado con Fresnel, y capa de barniz con mapa de entorno si el reflejo se apaga (modo seguro)",
    "decision": "Crema marfil cálido tomado del piso de la foto, bajado a albedo de luz de día; veteado procedural con una orientación distinta por pieza. Sustituye el adoquín gris y la cenefa gris oscura del piso interior.",
}
mats["porcelano_borde"] = {
    "nombre": "Cenefa de porcelanato beige más oscuro a lo largo de las vitrinas",
    "unidad": "Franja de 0,28 m del mismo formato y brillo",
    "tile_m": [2.4, 2.4],
    "uso": "Borde de los locales, del pasaje y de la plazuela (y línea de 0,10 m en el borde del campo)",
    "fuente": SRC + " (foto 1: franja oscura junto a los locales)",
    "paleta_albedo": [hexc(border)],
    "decision": "Beige taupe un poco más oscuro que el campo, igual brillo.",
}
mats["porcelano_salvia"] = {
    "nombre": "Incrustación en verde salvia apagado (anillo en rombo alrededor de la fuente)",
    "unidad": "Piezas del mismo porcelanato, juntas de 3 mm",
    "tile_m": [2.4, 2.4],
    "uso": "Plazuela: anillo a 45° de 0,45 m de ancho centrado en la fuente",
    "fuente": SRC + " (foto 1: figura angular verde en el centro del pasillo)",
    "paleta_ref": [hexc(sage_ref)],
    "paleta_albedo": [hexc(sage)],
    "decision": "Salvia apagada (sat. reducida) para que se lea sutil, como pidió la arquitecta; el centro del piso queda libre de figuras.",
}
json.dump(mats, open(path, "w"), ensure_ascii=False, indent=2)
print("floor palette", [hexc(c) for c in pal[:5]], "sage", hexc(sage_ref), "->", hexc(sage))
