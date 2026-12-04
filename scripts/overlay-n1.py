#!/usr/bin/env python3
"""Overlay the viewer's Nivel 1 geometry on the plotted sheet AR_02.

    python3 scripts/overlay-n1.py "/path/to/ARQ_EDIFICIO PARQUE 26-06-26-Layout2.pdf"

Uses the registration stored in src/data/nivel1.geometry.json (written by
extract-nivel1.py) and writes docs/verificacion/06-overlay-muros-n1.png.
Needs poppler (pdftoppm) and Pillow.
"""
from __future__ import annotations

import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
GEOM = ROOT / "src" / "data" / "nivel1.geometry.json"
OUT = ROOT / "docs" / "verificacion" / "06-overlay-muros-n1.png"
DPI = 130
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size, bold=False):
    try:
        return ImageFont.truetype(FONT_B if bold else FONT, size)
    except OSError:
        return ImageFont.load_default()


def render(pdf: Path, dpi: int, box):
    x, y, w, h = box
    with tempfile.TemporaryDirectory() as tmp:
        stem = Path(tmp) / "crop"
        subprocess.run(
            ["pdftoppm", "-r", str(dpi), "-x", str(x), "-y", str(y), "-W", str(w), "-H", str(h),
             "-png", "-singlefile", str(pdf), str(stem)],
            check=True,
        )
        return Image.open(f"{stem}.png").convert("RGB")


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: overlay-n1.py Layout2.pdf")
    pdf = Path(sys.argv[1])
    g = json.loads(GEOM.read_text())
    reg = g["registration"]
    a, b, s, dx, dy = reg["a"], reg["b"], reg["s"], reg["dx"], reg["dy"]

    def sheet(x, y):  # local metres -> sheet points
        return a + s * (x + dx), b - s * (y + dy)

    k = DPI / 72
    x0p, y0p = sheet(-2.5, 47.0)
    x1p, y1p = sheet(30.5, -2.6)
    box = (int(x0p * k), int(y0p * k), int((x1p - x0p) * k), int((y1p - y0p) * k))
    base = render(pdf, DPI, box)
    base = Image.blend(base, Image.new("RGB", base.size, "white"), 0.35)

    def px(x, y):
        X, Y = sheet(x, y)
        return X * k - box[0], Y * k - box[1]

    over = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    rect = lambda f: [[f["x0"], f["y0"]], [f["x1"], f["y0"]], [f["x1"], f["y1"]], [f["x0"], f["y1"]]]
    for ring in g["walls"]:
        P = [px(*p) for p in ring]
        d.polygon(P, fill=(220, 30, 30, 110), outline=(200, 0, 0, 255))
    for f in g["fronts"] + g["partitions"]:
        P = [px(*p) for p in rect(f)]
        d.polygon(P, fill=(30, 110, 255, 110), outline=(0, 70, 230, 255))
    for f in g["doors"]:
        P = [px(*p) for p in rect(f)]
        d.polygon(P, fill=(0, 190, 120, 120), outline=(0, 140, 80, 255))
    for c in g["columns"]:
        P = [px(c[0], c[1]), px(c[2], c[1]), px(c[2], c[3]), px(c[0], c[3])]
        d.polygon(P, outline=(255, 140, 0, 255))
        d.line(P + [P[0]], fill=(255, 140, 0, 255), width=2)
    for ctl in reg["control"]:
        cx, cy = px(*ctl["dwg"])
        r = 14
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 0, 200, 255), width=3)
        d.line([cx - r - 6, cy, cx + r + 6, cy], fill=(255, 0, 200, 255), width=1)
        d.line([cx, cy - r - 6, cx, cy + r + 6], fill=(255, 0, 200, 255), width=1)
    img = Image.alpha_composite(base.convert("RGBA"), over)

    # Inset: the two control squares at 4x.
    c0 = reg["control"][0]["dwg"]
    c1 = reg["control"][1]["dwg"]
    mx, my = (c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2
    zk = 4 * DPI
    zx, zy = sheet(mx - 1.6, my + 0.9)
    zbox = (int(zx * zk / 72), int(zy * zk / 72), int(3.2 * s * zk / 72), int(1.8 * s * zk / 72))
    inset = render(pdf, zk, zbox).convert("RGBA")
    io = Image.new("RGBA", inset.size, (0, 0, 0, 0))
    di = ImageDraw.Draw(io)

    def zpx(x, y):
        X, Y = sheet(x, y)
        return X * zk / 72 - zbox[0], Y * zk / 72 - zbox[1]

    for ring in g["walls"]:
        P = [zpx(*p) for p in ring]
        if all(-50 < p[0] < inset.width + 50 and -50 < p[1] < inset.height + 50 for p in P):
            di.polygon(P, fill=(220, 30, 30, 90))
            di.line(P + [P[0]], fill=(200, 0, 0, 255), width=3)
    for ctl in reg["control"]:
        cx, cy = zpx(*ctl["dwg"])
        di.line([cx - 22, cy, cx + 22, cy], fill=(255, 0, 200, 255), width=3)
        di.line([cx, cy - 22, cx, cy + 22], fill=(255, 0, 200, 255), width=3)
    inset = Image.alpha_composite(inset, io)
    iw = int(img.width * 0.46)
    inset = inset.resize((iw, int(inset.height * iw / inset.width)))

    # Side panel with legend and numbers.
    panel_w = 760
    canvas = Image.new("RGBA", (img.width + panel_w, max(img.height, 1400)), (250, 248, 244, 255))
    canvas.paste(img, (0, 0))
    D = ImageDraw.Draw(canvas)
    X = img.width + 36
    yy = 40
    D.text((X, yy), "Overlay Nivel 1", font=font(32, True), fill=(28, 25, 21))
    yy += 44
    D.text((X, yy), "Modelo 3D sobre la lámina AR_02 (PDF)", font=font(24), fill=(90, 60, 40))
    yy += 50
    lines = [
        f"Registro: escala {s:.4f} pt/m con las 18 áreas rotuladas",
        f"(residual máx. {reg['labelResidualCm']:.2f} cm); traslación con los dos",
        "cuadros de 0,70 m (SHUT DE BASURA) como puntos de control.",
        "",
    ]
    for c in reg["control"]:
        lines.append(f"Control ({c['dwg'][0]:.2f}, {c['dwg'][1]:.2f}) m → residual {c['residualCm']:.1f} cm")
    worst = max(reg["roomCheck"], key=lambda r: r["centroidCm"])
    lines += [
        "",
        f"Chequeo independiente: relleno impreso de los {len(reg['roomCheck'])} locales",
        f"vs. su polígono de área: desfase máx. {worst['centroidCm']:.1f} cm (local {worst['id']}).",
        "",
        f"Muros: {len(g['walls'])}  ·  vitrinas: {len(g['fronts'])}  ·  columnas: {len(g['columns'])}",
    ]
    for layer, n in g["wallLayers"].items():
        lines.append(f"   {layer}: {n}")
    for t in lines:
        D.text((X, yy), t, font=font(21), fill=(50, 46, 40))
        yy += 30
    yy += 18
    legend = [
        ((220, 30, 30), "Muro del modelo (colisión y 3D)"),
        ((30, 110, 255), "Vitrina / tabique (PS-ARQ-PUERTAS)"),
        ((0, 190, 120), "Puerta de acceso (paso libre)"),
        ((255, 140, 0), "Columna 0,45 × 0,50 (lámina)"),
        ((255, 0, 200), "Punto de control"),
    ]
    for col, label in legend:
        D.rectangle([X, yy + 4, X + 30, yy + 26], fill=col + (200,), outline=col)
        D.text((X + 44, yy), label, font=font(22), fill=(40, 36, 30))
        yy += 36
    yy += 16
    D.text((X, yy), "Detalle de los puntos de control (×4):", font=font(22, True), fill=(40, 36, 30))
    yy += 36
    inset_w = panel_w - 72
    inset2 = inset.resize((inset_w, int(inset.height * inset_w / inset.width)))
    canvas.paste(inset2, (X, yy))
    yy += inset2.height + 20
    D.text((X, yy), "Fondo: lámina AR_02 rasterizada a 130 ppp desde el PDF vectorial.", font=font(18), fill=(110, 104, 96))
    canvas = canvas.crop((0, 0, canvas.width, max(img.height, yy + 50)))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUT, optimize=True)
    print(f"wrote {OUT} {canvas.size}")
    worst_ctl = max(c["residualCm"] for c in reg["control"])
    print(f"control residual max {worst_ctl} cm, rooms max {worst['centroidCm']} cm")
    if worst_ctl > 10:
        sys.exit("control residual above 10 cm")


if __name__ == "__main__":
    main()
