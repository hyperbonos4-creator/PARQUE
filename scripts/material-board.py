#!/usr/bin/env python3
"""Material board: reference crop, generated texture (lit with its normal map), swatches.

    python3 scripts/material-board.py /ruta/referencias salida.png
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "referencias")
OUT = sys.argv[2] if len(sys.argv) > 2 else "tablero-materiales.png"  # not tracked: holds reference crops
TEX = os.path.join(ROOT, "public", "tex")
mats = json.load(open(os.path.join(ROOT, "docs", "materiales.json")))

F = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = lambda s, b=False: ImageFont.truetype(FB if b else F, s)

# reference crop per textured material: (file, box in source pixels)
CROPS = {
    "ladrillo": ("entregar/render-posterior.jpeg", (0, 380, 330, 640)),
    "zocalo": ("entregar/render-fachada-parque-n1.jpeg", (990, 540, 1100, 670)),
    "estuco": ("entregar/render-fachada-parque-n1.jpeg", (480, 360, 700, 520)),
    "adoquin": ("WhatsApp Image 2026-12-02 at 1.40.56 PM.jpeg", (700, 430, 1000, 582)),
    "anden": ("entregar/render-posterior.jpeg", (0, 600, 420, 700)),
    "asfalto": ("entregar/render-posterior.jpeg", (420, 610, 1000, 720)),
    "concreto": None,
}
SOLIDS = {
    "carpinteria_bronce": ("entregar/render-fachada-parque-n1.jpeg", (880, 360, 1020, 680)),
    "carpinteria_negra": ("entregar/render-posterior.jpeg", (20, 380, 330, 640)),
    "hierro_negro": ("entregar/render-fachada-parque-n1.jpeg", (840, 400, 890, 460)),
    "vidrio": ("entregar/render-fachada-parque-n1.jpeg", (560, 340, 840, 480)),
    "matera": ("entregar/render-fachada-parque-n1.jpeg", (800, 560, 900, 660)),
}


def lit(name, size):
    a = np.asarray(Image.open(os.path.join(TEX, f"{name}_albedo.jpg")).convert("RGB")).astype(float) / 255
    n = np.asarray(Image.open(os.path.join(TEX, f"{name}_normal.jpg")).convert("RGB")).astype(float) / 255 * 2 - 1
    L = np.array([-0.5, 0.6, 0.62])
    L /= np.linalg.norm(L)
    shade = np.clip((n * L).sum(-1), 0, 1)
    img = a * (0.45 + 0.7 * shade[..., None])
    im = Image.fromarray((img.clip(0, 1) * 255).astype(np.uint8))
    # show a real-size window: tile the texture to a square of side ~1 m
    w, h = im.size
    big = Image.new("RGB", (w * 2, h * 2))
    for i in range(2):
        for j in range(2):
            big.paste(im, (i * w, j * h))
    side = min(big.size)
    return big.crop((0, 0, side, side)).resize((size, size), Image.LANCZOS)


def ref_crop(spec, size):
    if not spec:
        im = Image.new("RGB", (size, size), "#e9e6e1")
        ImageDraw.Draw(im).text((14, size // 2 - 10), "sin referencia", fill="#777", font=font(18))
        return im
    f, box = spec
    im = Image.open(os.path.join(REF, f)).convert("RGB").crop(box)
    im.thumbnail((size, size), Image.LANCZOS)
    bg = Image.new("RGB", (size, size), "#e9e6e1")
    bg.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return bg


def wrap(text, width, f, d):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) > width and cur:
            lines.append(cur)
            cur = w
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


S = 250
ROWH = S + 70
rows = [k for k in CROPS if k in mats]
W = 2200
H = 170 + len(rows) * ROWH + 80 + (S // 2 + 160) + 60
board = Image.new("RGB", (W, H), "#f4f1ec")
d = ImageDraw.Draw(board)
d.text((60, 40), "Edificio Parque · Tablero de materiales del Nivel 1", fill="#2b2622", font=font(40, True))
d.text((60, 98), "Texturas PBR tileables generadas de las referencias (render N1, render posterior, fotomontaje y foto del parque). "
       "Albedo con la paleta medida en las imágenes y llevada a luz de día; relieve del mapa normal.", fill="#5b544d", font=font(20))
y = 170
for k in rows:
    m = mats[k]
    board.paste(ref_crop(CROPS[k], S), (60, y))
    board.paste(lit(k, S), (60 + S + 30, y))
    d.text((60, y + S + 4), "referencia", fill="#8a8178", font=font(15))
    d.text((60 + S + 30, y + S + 4), f"textura · {m['tile_m'][0]} × {m['tile_m'][1]} m por repetición", fill="#8a8178", font=font(15))
    x = 60 + 2 * S + 70
    d.text((x, y), m["nombre"], fill="#2b2622", font=font(28, True))
    ty = y + 44
    for label, key in (("Unidad", "unidad"), ("Uso", "uso"), ("Fuente", "fuente"), ("Decisión", "decision")):
        for i, line in enumerate(wrap(m.get(key, ""), W - x - 80 - 110, font(19), d)):
            if i == 0:
                d.text((x, ty), label, fill="#8a8178", font=font(19, True))
            d.text((x + 110, ty), line, fill="#3c3631", font=font(19))
            ty += 27
    pal = m.get("paleta_albedo") or [m.get("albedo")]
    ty += 8
    for i, c in enumerate(pal):
        d.rectangle([x + i * 120, ty, x + i * 120 + 100, ty + 40], fill=c, outline="#d8d2ca")
        d.text((x + i * 120, ty + 44), c, fill="#5b544d", font=font(15))
    y += ROWH

d.text((60, y + 10), "Colores lisos (sin textura)", fill="#2b2622", font=font(28, True))
y += 60
cw = (W - 120) // len(SOLIDS)
for i, (k, spec) in enumerate(SOLIDS.items()):
    m = mats[k]
    x = 60 + i * cw
    board.paste(ref_crop(spec, S // 2), (x, y))
    d.rectangle([x + S // 2 + 12, y, x + S // 2 + 12 + 90, y + S // 2], fill=m["albedo"], outline="#d8d2ca")
    ty = y + S // 2 + 10
    for line in wrap(m["nombre"], cw - 30, font(17, True), d):
        d.text((x, ty), line, fill="#2b2622", font=font(17, True))
        ty += 23
    d.text((x, ty), m["albedo"] + ("  ref " + m["ref"] if "ref" in m else ""), fill="#5b544d", font=font(15))
    ty += 22
    for line in wrap(m["uso"], cw - 30, font(15), d):
        d.text((x, ty), line, fill="#5b544d", font=font(15))
        ty += 20
board.save(OUT)
print(OUT, board.size)
