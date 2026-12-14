#!/usr/bin/env python3
"""Tileable PBR textures for the Edificio Parque viewer, sampled from the project references.

    python3 scripts/make-textures.py /ruta/referencias      # writes public/tex/*.jpg and docs/materiales.json

Each material gets an albedo (sRGB), a normal map (OpenGL, +Y up) and a roughness map, at
about 1 px per millimetre (pavers 1.6 mm), tileable on both axes. Colours come from k-means
palettes of the reference renders and the park photo, brought to a daylight albedo: the
renders are lit by a warm low sun, so each palette keeps its hue and saturation and is
rescaled to a target lightness. The geometry of every pattern (unit size, bond, joint)
is the Colombian standard unit named in docs/materiales.json, not a stretched photo.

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
REF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "referencias")
rng = np.random.default_rng(26_06_26)


# ------------------------------------------------------------------ helpers

def load(rel):
    return np.asarray(Image.open(os.path.join(REF, rel)).convert("RGB")).astype(np.float64) / 255.0


def kmeans(px, k, iters=30):
    c = px[rng.choice(len(px), k, replace=False)]
    for _ in range(iters):
        d = ((px[:, None, :] - c[None]) ** 2).sum(-1)
        lab = d.argmin(1)
        for j in range(k):
            if (lab == j).any():
                c[j] = px[lab == j].mean(0)
    w = np.bincount(lab, minlength=k) / len(px)
    order = np.argsort(-w)
    return c[order], w[order]


def lum(c):
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def to_albedo(palette, target_l, sat_gain=1.0, spread=0.8):
    """Keep hue/saturation of each reference colour, move the mean lightness to target_l."""
    out = []
    mean_l = float(np.mean([colorsys.rgb_to_hls(*c)[1] for c in palette]))
    for c in palette:
        h, l, s = colorsys.rgb_to_hls(*c)
        l2 = np.clip(target_l + (l - mean_l) * spread, 0.05, 0.95)
        out.append(colorsys.hls_to_rgb(h, l2, min(1.0, s * sat_gain)))
    return np.array(out)


def periodic_noise(h, w, scale, seed=None):
    """Tileable fractal-ish noise: white noise low-passed in the Fourier domain. Range ~[-1, 1]."""
    r = np.random.default_rng(seed) if seed is not None else rng
    n = r.standard_normal((h, w))
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    f = np.sqrt(fx**2 + fy**2)
    g = np.exp(-(f * scale) ** 2 * 6.0)
    out = np.real(np.fft.ifft2(np.fft.fft2(n) * g))
    out -= out.mean()
    return out / (np.abs(out).max() + 1e-9)


def fbm(h, w, scales, weights, seed=0):
    acc = np.zeros((h, w))
    for i, (s, wt) in enumerate(zip(scales, weights)):
        acc += periodic_noise(h, w, s, seed + i) * wt
    return acc / sum(weights)


def blur_periodic(a, sigma):
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx**2 + fy**2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def normal_map(height_mm, px_mm, strength=1.0):
    """height in millimetres; returns RGB uint8 (OpenGL convention, +Y up)."""
    dx = (np.roll(height_mm, -1, 1) - np.roll(height_mm, 1, 1)) / (2 * px_mm)
    dy = (np.roll(height_mm, -1, 0) - np.roll(height_mm, 1, 0)) / (2 * px_mm)
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(dx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)


HALF = {"estuco", "anden", "asfalto", "concreto", "plaza", "borde"}  # low-frequency patterns: 512 px is enough


def save(name, albedo, normal, rough):
    os.makedirs(OUT, exist_ok=True)
    ims = {
        "albedo": Image.fromarray((albedo.clip(0, 1) * 255).astype(np.uint8)),
        "normal": Image.fromarray(normal),
        "rough": Image.fromarray((rough.clip(0, 1) * 255).astype(np.uint8)),
    }
    for kind, im in ims.items():
        if name in HALF:
            im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        im.save(os.path.join(OUT, f"{name}_{kind}.jpg"), quality=92 if kind == "normal" else 88)


def hexc(c):
    return "#%02x%02x%02x" % tuple(int(round(v * 255)) for v in np.clip(c, 0, 1))


def crop_pixels(img, box, pred=None):
    x0, y0, x1, y1 = box
    p = img[y0:y1, x0:x1].reshape(-1, 3)
    if pred is not None:
        p = p[pred(p)]
    return p


def is_brick(p):
    """Brick faces only: clearly red-dominant, saturated, not mortar or highlight."""
    mx, mn = p.max(1), p.min(1)
    sat = (mx - mn) / (mx + 1e-6)
    return (p[:, 0] > p[:, 2] * 1.4) & (sat > 0.3) & (lum(p) > 0.15) & (lum(p) < 0.7)


# ------------------------------------------------------------------ references

n1 = load("entregar/render-fachada-parque-n1.jpeg")
post = load("entregar/render-posterior.jpeg")
park = load("WhatsApp Image 2026-12-02 at 1.40.56 PM.jpeg")

materials = {}

# ------------------------------------------------------------------ ladrillo tolete (fachada)

brick_px = np.vstack([
    crop_pixels(post, (0, 380, 330, 640), is_brick),      # rear wall, N1 arcade
    crop_pixels(n1, (885, 380, 925, 650), is_brick),       # arch ring of the park door
])
brick_ref, brick_w = kmeans(brick_px, 5)
# Render brick reads as a warm brown-terracotta with very little piece-to-piece variation:
# saturation is kept as measured and the lightness spread is compressed (no near-black units).
brick_pal = to_albedo(brick_ref, 0.43, 1.0, spread=0.3)
mortar_ref = np.array([0.78, 0.73, 0.67])


def brick_texture(name, unit_mm, joint_mm, cols, rows, palette, mortar, px_mm=1.0, rough_face=0.0, rustic=False, stagger=True):
    ul, uh = unit_mm
    W = int(round(cols * (ul + joint_mm) / px_mm))
    H = int(round(rows * (uh + joint_mm) / px_mm))
    yy, xx = np.mgrid[0:H, 0:W]
    height = np.zeros((H, W))
    alb = np.zeros((H, W, 3))
    rough = np.zeros((H, W))
    mod_l = (ul + joint_mm) / px_mm
    mod_h = (uh + joint_mm) / px_mm
    j = joint_mm / px_mm
    edge_r = 2.5 / px_mm
    face_noise = fbm(H, W, [3, 12, 40], [0.5, 0.3, 0.2], seed=11)
    speck = periodic_noise(H, W, 0.9, 5)
    mot = fbm(H, W, [30, 90], [0.6, 0.4], seed=21)
    for r in range(rows):
        y0 = r * mod_h + j / 2
        off = (mod_l / 2) * (r % 2) if stagger else 0
        for c in range(-1, cols + 1):
            x0 = c * mod_l + off + j / 2
            lx, hx = x0, x0 + ul / px_mm
            ly, hy = y0, y0 + uh / px_mm
            # pixel window (periodic in x)
            ys = np.arange(int(np.floor(ly)), int(np.ceil(hy)))
            xs = np.arange(int(np.floor(lx)), int(np.ceil(hx)))
            if len(xs) == 0 or len(ys) == 0:
                continue
            gx, gy = np.meshgrid(xs, ys)
            dxe = np.minimum(gx - lx, hx - gx)
            dye = np.minimum(gy - ly, hy - gy)
            d = np.minimum(dxe, dye)
            inside = d > 0
            prof = np.clip(d / edge_r, 0, 1)
            prof = np.sin(prof * np.pi / 2)
            col = palette[rng.choice(len(palette), p=brick_w if len(palette) == len(brick_w) else None)].copy()
            col *= 0.95 + 0.1 * rng.random()
            # flashing: one end of a tolete slightly darker (kiln contact), rare and soft
            if rng.random() < 0.12:
                t = (gx - lx) / (hx - lx)
                if rng.random() < 0.5:
                    t = 1 - t
                col_map = col[None, None, :] * (1 - 0.10 * np.clip(1 - t * 2.2, 0, 1))[..., None]
            else:
                col_map = np.broadcast_to(col, gx.shape + (3,)).copy()
            px = gx % W
            py = gy % H
            fn = face_noise[py, px]
            stri = np.sin((gy - ly) * 2.1 + fn * 3) * 0.5 + 0.5
            h = (4.0 + (1.6 if rustic else 0.5) * fn + rough_face * mot[py, px] + 0.25 * speck[py, px] + 0.08 * stri) * prof
            chip = (speck[py, px] < -0.55) & (rng.random(gx.shape) < 0.6)
            h = np.where(chip, h * 0.55, h)
            grain = speck[py, px]
            shade = 1 + 0.06 * fn + 0.07 * mot[py, px] - 0.08 * chip + 0.05 * grain - 0.03 * stri
            cm = col_map * shade[..., None]
            m = inside
            height[py[m], px[m]] = h[m]
            alb[py[m], px[m]] = cm[m]
            rough[py[m], px[m]] = (0.8 + 0.08 * fn - 0.05 * chip)[m]
    mortar_mask = height <= 0
    sand = fbm(H, W, [1.5, 6], [0.6, 0.4], seed=31)
    alb[mortar_mask] = (mortar[None, :] * (1 + 0.07 * sand[mortar_mask])[:, None])
    rough[mortar_mask] = 0.95
    height = np.where(mortar_mask, -1.5 + 0.4 * sand, height)
    height = blur_periodic(height, 0.6 / px_mm)
    return alb, normal_map(height, px_mm, 1.0), rough, (W, H)


alb, nor, rgh, size = brick_texture("ladrillo", (245, 65), 7, 4, 8, brick_pal, mortar_ref)
save("ladrillo", alb, nor, rgh)
alb, nor, rgh, _ = brick_texture("sardinel", (245, 65), 7, 1, 8, brick_pal, mortar_ref, stagger=False)
save("sardinel", alb, nor, rgh)
materials["ladrillo"] = {
    "nombre": "Ladrillo tolete de fachada, aparejo a soga",
    "unidad": "24,5 × 6,5 cm de cara (tolete 24,5 × 12 × 6,5), junta 7 mm rehundida, mortero beige claro",
    "tile_m": [round(size[0] / 1000, 3), round(size[1] / 1000, 3)],
    "uso": "Anillos de los arcos (a sardinel, radial), faja de la losa N+4,20, jardineras, muro posterior completo del Nivel 1",
    "fuente": "render-posterior.jpeg (muro de la arcada) y render-fachada-parque-n1.jpeg (anillo del arco)",
    "paleta_ref": [hexc(c) for c in brick_ref],
    "paleta_albedo": [hexc(c) for c in brick_pal],
    "mortero": hexc(mortar_ref),
}

# ------------------------------------------------------------------ zócalo: enchape rústico

zoc_px = crop_pixels(n1, (1015, 565, 1085, 665), is_brick)
zoc_ref, zoc_w = kmeans(zoc_px, 5)
zoc_pal = to_albedo(zoc_ref, 0.36, 1.35)


def rustic_texture(px_mm=1.0):
    W, H = 1200, 600
    height = np.full((H, W), -3.0)
    alb = np.zeros((H, W, 3))
    rough = np.full((H, W), 0.96)
    face = fbm(H, W, [2, 8, 30, 80], [0.35, 0.3, 0.2, 0.15], seed=41)
    joint = 12
    courses = []
    y = 0
    while y < H - 60:
        hgt = int(rng.choice([70, 85, 100]))
        courses.append((y, min(H, y + hgt)))
        y += hgt
    # last course closes the tile exactly
    courses[-1] = (courses[-1][0], H)
    for (cy0, cy1) in courses:
        x = int(rng.integers(0, 200))
        start = x
        while x < start + W:
            ln = int(rng.integers(180, 420))
            x1 = min(x + ln, start + W)
            if start + W - x1 < 80:
                x1 = start + W
            xs = np.arange(x + joint // 2, x1 - joint // 2)
            ys = np.arange(cy0 + joint // 2, cy1 - joint // 2)
            gx, gy = np.meshgrid(xs, ys)
            d = np.minimum(np.minimum(gx - xs[0], xs[-1] - gx), np.minimum(gy - ys[0], ys[-1] - gy))
            prof = np.clip(d / 9.0, 0, 1) ** 0.6
            px = gx % W
            py = gy % H
            col = zoc_pal[rng.choice(len(zoc_pal), p=zoc_w)] * (0.88 + 0.24 * rng.random())
            fn = face[py, px]
            height[py, px] = (6 + 5 * fn) * prof
            alb[py, px] = col[None, None, :] * (1 + 0.16 * fn)[..., None]
            rough[py, px] = 0.88 + 0.06 * fn
            x = x1
    m = height < 0
    sand = fbm(H, W, [1.5, 5], [0.6, 0.4], seed=51)
    alb[m] = np.array([0.66, 0.6, 0.53])[None, :] * (1 + 0.08 * sand[m])[:, None]
    height = blur_periodic(height, 0.8)
    return alb, normal_map(height, px_mm, 1.0), rough


# Stacked-stone (laja) veneer: the N1 render's base is a grey-brown split-face ledgestone,
# thin long pieces dry-stacked with dark shadowed gaps, not clay.
laja_pal = np.array([[0.50, 0.46, 0.41], [0.42, 0.38, 0.34], [0.58, 0.53, 0.47],
                     [0.47, 0.41, 0.35], [0.36, 0.33, 0.30], [0.62, 0.58, 0.52]])
laja_w = np.array([0.24, 0.2, 0.18, 0.18, 0.1, 0.1])


def laja_texture(px_mm=1.0):
    W, H = 1000, 500
    height = np.full((H, W), -6.0)
    alb = np.zeros((H, W, 3))
    rough = np.full((H, W), 0.97)
    face = fbm(H, W, [2, 6, 20, 60], [0.3, 0.3, 0.25, 0.15], seed=43)
    cleave = periodic_noise(H, W, 3, 47)
    y = 0
    courses = []
    while y < H - 30:
        hgt = int(rng.choice([28, 36, 45, 55, 70], p=[0.2, 0.25, 0.25, 0.2, 0.1]))
        courses.append((y, min(H, y + hgt)))
        y += hgt
    courses[-1] = (courses[-1][0], H)
    for (cy0, cy1) in courses:
        x = int(rng.integers(0, 300))
        start = x
        while x < start + W:
            ln = int(rng.integers(140, 520))
            x1 = min(x + ln, start + W)
            if start + W - x1 < 90:
                x1 = start + W
            gap = int(rng.integers(3, 8))
            # each stone sits a few mm in/out of the plane and is slightly wedge-shaped
            ys = np.arange(cy0 + gap // 2 + int(rng.integers(0, 3)), cy1 - gap // 2)
            xs = np.arange(x + gap // 2, x1 - gap // 2)
            if len(xs) < 4 or len(ys) < 4:
                x = x1
                continue
            gx, gy = np.meshgrid(xs, ys)
            d = np.minimum(np.minimum(gx - xs[0], xs[-1] - gx), np.minimum(gy - ys[0], ys[-1] - gy))
            prof = np.clip(d / 5.0, 0, 1) ** 0.5
            px = gx % W
            py = gy % H
            col = laja_pal[rng.choice(len(laja_pal), p=laja_w)] * (0.9 + 0.2 * rng.random())
            fn = face[py, px]
            cl = cleave[py, px]
            depth = rng.uniform(4, 14)
            height[py, px] = (depth + 4 * fn + 2.5 * cl) * prof
            alb[py, px] = col[None, None, :] * (1 + 0.14 * fn + 0.05 * cl)[..., None]
            rough[py, px] = 0.86 + 0.08 * fn
            x = x1
    m = height < 0
    alb[m] = np.array([0.16, 0.14, 0.12])[None, :]
    height = blur_periodic(height, 0.7)
    return alb, normal_map(height, px_mm, 1.4), rough


alb, nor, rgh = laja_texture()
save("zocalo", alb, nor, rgh)
materials["zocalo"] = {
    "nombre": "Zócalo en piedra laja apilada (enchape tipo ledgestone), gris-café",
    "unidad": "Lajas partidas de 14–52 × 3–7 cm, apiladas en seco con junta oscura de sombra",
    "tile_m": [1.0, 0.5],
    "uso": "Zócalo de los machones, antepechos de las vitrinas y muros de la plazoleta",
    "fuente": "render-fachada-parque-n1.jpeg, zócalo a la derecha de la puerta en arco",
    "paleta_albedo": [hexc(c) for c in laja_pal],
}

# ------------------------------------------------------------------ estuco rosa palo

stucco_px = crop_pixels(n1, (560, 420, 640, 470))
stucco_ref = stucco_px.mean(0)
h_, l_, s_ = colorsys.rgb_to_hls(*stucco_ref)
# The N1 render is lit by a warm low sun (#e4c8b3); the daylight fotomontaje reads the same
# wall as a cream-pink in shade (#b7a79e). Albedo between the two hues at daylight lightness.
fm = load("entregar/fotomontaje-parque.jpeg")
stucco_day = crop_pixels(fm, (330, 420, 360, 470)).mean(0)
hd, ld, sd = colorsys.rgb_to_hls(*stucco_day)
# The viewer is now lit like the render (warm low sun + warm sky), so the albedo is the paint
# itself: a very light warm cream with a slight pink cast; the sun warms it to the render's tone.
stucco_alb = np.array([0.91, 0.83, 0.80])  # rosa palo muy claro, checked against render (3) on screen


def stucco_texture():
    S = 1024  # 2.0 m -> ~2 mm per px
    px_mm = 2000 / S
    grain = fbm(S, S, [0.8, 2, 6], [0.5, 0.3, 0.2], seed=61)
    cloud = fbm(S, S, [60, 200], [0.6, 0.4], seed=71)
    trowel = periodic_noise(S, S, 25, 81)
    alb = stucco_alb[None, None, :] * (1 + 0.018 * grain + 0.03 * cloud + 0.012 * trowel)[..., None]
    height = 0.35 * grain + 0.25 * trowel
    rough = 0.88 + 0.05 * grain
    return alb, normal_map(height, px_mm, 1.0), rough


alb, nor, rgh = stucco_texture()
save("estuco", alb, nor, rgh)
materials["estuco"] = {
    "nombre": "Revoque liso pintado, rosa palo (vinilo mate)",
    "unidad": "Revoque fino con textura de llana muy suave",
    "tile_m": [2.0, 2.0],
    "uso": "Muros exteriores e interiores del Nivel 1",
    "fuente": "render-fachada-parque-n1.jpeg (paño sobre la vitrina, luz cálida) y fotomontaje-parque.jpeg (de día); tono intermedio a luz de día",
    "ref": hexc(stucco_ref),
    "ref_dia": hexc(stucco_day),
    "albedo": hexc(stucco_alb),
}

# ------------------------------------------------------------------ adoquín de concreto (parque, foto real)

def is_paver(p):
    l = lum(p)
    return (l > 0.62) & (np.abs(p[:, 0] - p[:, 2]) < 0.12)


pave_px = crop_pixels(park, (840, 300, 1270, 440), is_paver)
pave_ref, pave_w = kmeans(pave_px, 5)
pave_pal = to_albedo(pave_ref, 0.55, 0.35, 0.4)


def paver_texture():
    S = 1024
    px_mm = 1600 / S  # 1.6 m tile
    L, Hh, j = 200 / px_mm, 100 / px_mm, 4 / px_mm
    height = np.full((S, S), -5.0)
    alb = np.zeros((S, S, 3))
    rough = np.full((S, S), 0.95)
    face = fbm(S, S, [1.5, 6, 25], [0.4, 0.35, 0.25], seed=91)
    dirt = fbm(S, S, [80, 250], [0.6, 0.4], seed=101)
    agg = periodic_noise(S, S, 0.7, 103)
    rows = int(round(S / Hh))
    cols = int(round(S / L))
    for r in range(rows):
        off = (L / 2) * (r % 2)
        for c in range(-1, cols + 1):
            lx, hx = c * L + off + j / 2, (c + 1) * L + off - j / 2
            ly, hy = r * Hh + j / 2, (r + 1) * Hh - j / 2
            xs = np.arange(int(np.floor(lx)), int(np.ceil(hx)))
            ys = np.arange(int(np.floor(ly)), int(np.ceil(hy)))
            gx, gy = np.meshgrid(xs, ys)
            d = np.minimum(np.minimum(gx - lx, hx - gx), np.minimum(gy - ly, hy - gy))
            m = d > 0
            prof = np.clip(d / (5 / px_mm), 0, 1)  # 5 mm chamfer
            px, py = gx % S, gy % S
            col = pave_pal[rng.choice(len(pave_pal), p=pave_w)] * (0.92 + 0.14 * rng.random())
            fn = face[py, px]
            height[py[m], px[m]] = ((5 + 0.6 * fn - 0.5 * (agg[py, px] < -0.55)) * prof)[m]
            alb[py[m], px[m]] = (col[None, None, :] * (1 + 0.1 * fn + 0.06 * dirt[py, px] - 0.12 * (agg[py, px] < -0.55))[..., None])[m]
            rough[py[m], px[m]] = (0.86 + 0.06 * fn)[m]
    jm = height < 0
    alb[jm] = np.array([0.42, 0.39, 0.34])[None, :] * (1 + 0.1 * dirt[jm])[:, None]
    height = blur_periodic(height, 0.7)
    return alb, normal_map(height, px_mm, 1.0), rough


alb, nor, rgh = paver_texture()
save("adoquin", alb, nor, rgh)
materials["adoquin"] = {
    "nombre": "Adoquín de concreto gris, 20 × 10 cm, aparejo a soga",
    "unidad": "20 × 10 × 6 cm con chaflán de 5 mm, junta de arena 4 mm",
    "tile_m": [1.6, 1.6],
    "uso": "Calle peatonal del parque (frente a los locales)",
    "fuente": "WhatsApp 1.40.56 (foto real del parque Cocorná), paño al sol",
    "paleta_ref": [hexc(c) for c in pave_ref],
    "paleta_albedo": [hexc(c) for c in pave_pal],
}

# ------------------------------------------------------------------ andén: tableta de concreto

def is_grey(p):
    return (lum(p) > 0.5) & (np.abs(p[:, 0] - p[:, 2]) < 0.1)


anden_px = crop_pixels(post, (0, 470, 330, 560), is_grey)
anden_ref = anden_px.mean(0) if len(anden_px) else np.array([0.8, 0.78, 0.74])
h_, l_, s_ = colorsys.rgb_to_hls(*anden_ref)
anden_alb = np.array(colorsys.hls_to_rgb(h_, 0.7, s_ * 0.5))


def anden_texture():
    S = 1024
    px_mm = 1600 / S
    T, j = 400 / px_mm, 3 / px_mm
    face = fbm(S, S, [1, 4, 20, 90], [0.35, 0.3, 0.2, 0.15], seed=111)
    pores = periodic_noise(S, S, 0.6, 121)
    yy, xx = np.mgrid[0:S, 0:S]
    u = np.mod(xx, T)
    v = np.mod(yy, T)
    d = np.minimum(np.minimum(u, T - u), np.minimum(v, T - v)) - j / 2
    tile_id = (xx // T).astype(int) * 7 + (yy // T).astype(int) * 3
    tone = 1 + 0.05 * np.sin(tile_id * 12.9898) 
    alb = anden_alb[None, None, :] * (tone + 0.06 * face - 0.08 * (pores < -0.6))[..., None]
    height = np.where(d > 0, 2 * np.clip(d / (3 / px_mm), 0, 1) + 0.3 * face, -1.5)
    alb[d <= 0] *= 0.7
    rough = 0.9 + 0.05 * face
    height = blur_periodic(height, 0.6)
    return alb, normal_map(height, px_mm, 1.0), rough


alb, nor, rgh = anden_texture()
save("anden", alb, nor, rgh)
materials["anden"] = {
    "nombre": "Andén en tableta de concreto 40 × 40 cm",
    "unidad": "40 × 40 cm, junta 3 mm",
    "tile_m": [1.6, 1.6],
    "uso": "Andenes del parque y laterales, zaguán",
    "fuente": "render-posterior.jpeg (andén frente a la arcada); el render no muestra el despiece, se usa la tableta estándar",
    "ref": hexc(anden_ref),
    "albedo": hexc(anden_alb),
}

# ------------------------------------------------------------------ plazuela: piso en franjas y borde

# Field: warm light porcelain/stone planks 60 x 30 cm laid in running bond along x, like the
# horizontal hatch of the plazoleta on AR_02; colour in the cream range of the renders' floors.
plaza_pal = np.array([[0.80, 0.75, 0.69], [0.77, 0.72, 0.66], [0.82, 0.77, 0.71], [0.75, 0.70, 0.64]])
alb, nor, rgh, size = brick_texture("plaza", (600, 300), 3, 2, 4, plaza_pal, np.array([0.62, 0.58, 0.53]), px_mm=2.0)
save("plaza", alb * 1.0, nor, np.clip(rgh * 0.85, 0, 1))
materials["plaza"] = {
    "nombre": "Piso de la plazuela: porcelanato tipo piedra crema 60 × 30, trabado a soga",
    "unidad": "60 × 30 cm, junta 3 mm",
    "tile_m": [round(size[0] * 2 / 1000, 3), round(size[1] * 2 / 1000, 3)],
    "uso": "Plazuela, galería cubierta y pasaje desde el ingreso del parque",
    "fuente": "Rayado del piso de la plazoleta en AR_02; tono crema de los pisos de los renders",
    "paleta_albedo": [hexc(c) for c in plaza_pal],
}
# Border band: darker grey-brown stone (same family as the laja base) in 60 x 30 stack bond.
borde_pal = np.array([[0.40, 0.36, 0.32], [0.43, 0.39, 0.35], [0.37, 0.34, 0.31], [0.45, 0.41, 0.36]])
alb, nor, rgh, size = brick_texture("borde", (600, 300), 3, 2, 4, borde_pal, np.array([0.25, 0.23, 0.21]), px_mm=2.0, stagger=False)
save("borde", alb, nor, np.clip(rgh * 0.85, 0, 1))
materials["borde"] = {
    "nombre": "Cenefa de piedra gris-café 60 × 30 (bordes, perímetro del vacío y de la fuente)",
    "unidad": "60 × 30 cm, junta 3 mm",
    "tile_m": [round(size[0] * 2 / 1000, 3), round(size[1] * 2 / 1000, 3)],
    "uso": "Cenefas del piso de la plazuela, junto a muros y vitrinas, alrededor del vacío y de la fuente",
    "fuente": "Mismo lenguaje de la piedra laja del zócalo (render N1)",
    "paleta_albedo": [hexc(c) for c in borde_pal],
}

# ------------------------------------------------------------------ asfalto y concreto (sin referencia directa)

def asphalt_texture():
    S = 1024
    px_mm = 4000 / S
    agg = periodic_noise(S, S, 0.7, 131)
    face = fbm(S, S, [3, 40, 200], [0.4, 0.3, 0.3], seed=141)
    base = np.array([0.34, 0.31, 0.3])  # warm grey-brown asphalt of the renders
    alb = base[None, None, :] * (1 + 0.25 * agg + 0.15 * face)[..., None]
    alb += (agg > 0.75)[..., None] * 0.08
    height = 0.8 * agg + 0.4 * face
    rough = 0.9 + 0.06 * agg
    return alb, normal_map(height, px_mm, 1.2), rough


alb, nor, rgh = asphalt_texture()
save("asfalto", alb, nor, rgh)
materials["asfalto"] = {
    "nombre": "Asfalto (vía posterior y laterales)",
    "unidad": "Mezcla densa, sin despiece",
    "tile_m": [4.0, 4.0],
    "uso": "Vías vehiculares",
    "fuente": "Sin referencia de material: el render posterior muestra la vía en gris oscuro liso",
    "albedo": hexc([0.2, 0.2, 0.205]),
}


def concrete_texture():
    S = 1024
    px_mm = 2400 / S
    face = fbm(S, S, [1, 5, 30, 150], [0.3, 0.3, 0.2, 0.2], seed=151)
    pores = periodic_noise(S, S, 0.5, 161)
    base = np.array([0.66, 0.645, 0.62])
    alb = base[None, None, :] * (1 + 0.07 * face - 0.12 * (pores < -0.62))[..., None]
    height = 0.4 * face - 0.6 * (pores < -0.62)
    rough = 0.88 + 0.06 * face
    return alb, normal_map(height, px_mm, 1.0), rough


alb, nor, rgh = concrete_texture()
save("concreto", alb, nor, rgh)
materials["concreto"] = {
    "nombre": "Concreto a la vista (sardinel, placas)",
    "unidad": "Concreto liso con poros",
    "tile_m": [2.4, 2.4],
    "uso": "Sardineles, dinteles de las puertas de sótano, rampa",
    "fuente": "Sin referencia de material directa",
    "albedo": hexc([0.66, 0.645, 0.62]),
}

# ------------------------------------------------------------------ colores lisos (sin textura)

def sample(img, box, pred=None):
    return crop_pixels(img, box, pred).mean(0)


bronze_ref = sample(n1, (935, 420, 945, 600))
h_, l_, s_ = colorsys.rgb_to_hls(*bronze_ref)
bronze = np.array(colorsys.hls_to_rgb(h_, 0.27, s_))
materials["carpinteria_bronce"] = {
    "nombre": "Carpintería de aluminio color bronce",
    "uso": "Vitrinas, ventanas y puerta-ventana en arco de la fachada al parque",
    "fuente": "render-fachada-parque-n1.jpeg, marco de la puerta en arco",
    "ref": hexc(bronze_ref), "albedo": hexc(bronze), "metalness": 0.55, "roughness": 0.4,
}
black_ref = sample(post, (40, 560, 60, 600))
materials["carpinteria_negra"] = {
    "nombre": "Carpintería de aluminio negro mate",
    "uso": "Ventanales en arco de la fachada posterior",
    "fuente": "render-posterior.jpeg, marcos de los arcos",
    "ref": hexc(black_ref), "albedo": "#2a2725", "metalness": 0.4, "roughness": 0.5,
}
materials["hierro_negro"] = {
    "nombre": "Faroles y baranda en hierro negro",
    "uso": "Faroles coloniales de pared, baranda",
    "fuente": "render-fachada-parque-n1.jpeg y render-posterior.jpeg",
    "ref": hexc(sample(n1, (858, 410, 868, 440))), "albedo": "#1d1b19", "metalness": 0.6, "roughness": 0.45,
}
materials["vidrio"] = {
    "nombre": "Vidrio claro templado, reflejo neutro",
    "uso": "Vitrinas y ventanas",
    "fuente": "render-fachada-parque-n1.jpeg y render-posterior.jpeg (reflejo gris neutro)",
    "albedo": "#b8c2c4", "opacity": 0.2, "roughness": 0.04, "metalness": 0.2,
}
materials["matera"] = {
    "nombre": "Matera redonda tipo cuenco, concreto crema claro",
    "uso": "Materas con palmas junto a los accesos",
    "fuente": "render-fachada-parque-n1.jpeg",
    "ref": hexc(sample(n1, (820, 600, 880, 640))), "albedo": "#d9cfc2", "roughness": 0.8,
}

# Design decisions taken from the photos (the architect has no further specification).
DECISIONES = {
    "ladrillo": "Tolete prensado a soga, color terracota-pardo cálido y parejo como en los renders (variación suave, sin piezas oscuras), junta de 7 mm beige claro. Anillos de arco y jambas con una hilada a sardinel radial. Sin código comercial.",
    "zocalo": "Piedra laja apilada gris-café, como el zócalo del render del Nivel 1 junto a la puerta en arco; se usa también en los antepechos de las vitrinas y en los muros de la plazoleta, donde las fotos no dicen nada y se mantiene el mismo lenguaje.",
    "estuco": "Rosa palo muy claro (crema rosado cálido), comparado en pantalla contra el render oblicuo del Nivel 1 bajo la misma luz cálida de tarde. Vinilo mate sobre revoque liso; sin código de marca.",
    "adoquin": "Los renders muestran la calle del parque en asfalto gris oscuro con una línea de sardinel en ladrillo y línea blanca; se sigue el render (la foto real muestra hoy adoquín; la textura de adoquín queda disponible).",
    "anden": "Tableta 40 × 40 estándar; las fotos no muestran el despiece. También cubre el piso de la plazoleta.",
    "carpinteria_bronce": "Bronce oscuro casi negro hacia el parque, perfil delgado (3,5 cm): vitrinas de un solo vidrio con un único parante vertical, sin travesaños; ventanas en arco con parante central y 3 travesaños, como en los renders.",
    "carpinteria_negra": "Negra en la fachada posterior, como en el render posterior. Las fotos son consistentes: no se unifica.",
    "senalizacion": "Los renders y el fotomontaje no muestran avisos sobre las vitrinas (vidrio limpio hasta la cabeza). Se agrega solo una placa discreta de bronce con el número del local (101, 102) en el machón junto a cada vitrina, bajo el farol. Sin avisos comerciales.",
    "acceso_parqueadero": "El SketchUp nuevo menciona otro ingreso de parqueadero que no está en el DWG; se sigue el DWG (tres puertas vehiculares S1–S3).",
}
for k, v in DECISIONES.items():
    if k in materials:
        materials[k]["decision"] = v
    else:
        materials[k] = {"nombre": k, "decision": v}

# Keep the entries added by scripts/make-porcelain.py and scripts/add-materiales-andrea.py
# (referencia Andrea 3-dic-2026): this script only owns the older materials.
_prev = os.path.join(ROOT, "docs", "materiales.json")
if os.path.exists(_prev):
    with open(_prev) as f:
        for k, v in json.load(f).items():
            if k not in materials and "referencia Andrea" in json.dumps(v, ensure_ascii=False):
                materials[k] = v

with open(os.path.join(ROOT, "docs", "materiales.json"), "w") as f:
    json.dump(materials, f, ensure_ascii=False, indent=2)
print(json.dumps({k: v.get("paleta_albedo", v.get("albedo")) for k, v in materials.items()}, ensure_ascii=False, indent=1))
