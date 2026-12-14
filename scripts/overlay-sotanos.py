#!/usr/bin/env python3
"""Plan-vs-model overlays of the basements (parq-<L>-overlay.png, parq-<L>-lado-a-lado.png).

The top views parq-<L>-planta.png (scripts/shots-sotanos.mjs) cover x -1..29, y -1..46 local
metres at 40 px/m with an orthographic camera. The plan sheet (AR_01 for S2/S3, AR_02 for S1)
is cropped to the same rectangle through the registration of sotanos.geometry.json
(px = a + s*x, py = b - s*y in sheet points, from the 32 stair tread numbers, residual 0.7 cm),
so both images share pixels: side by side, and the sheet's dark lines drawn in red over the model.

    python scripts/overlay-sotanos.py <Layout1.pdf> <Layout2.pdf> [shotsDir]
"""
import json
import sys
from pathlib import Path

import pymupdf as fitz
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PX = 40
X0, Y0, X1, Y1 = -1, -1, 29, 46
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def main(ar01: str, ar02: str, shots: str = "/workspace/parque-shots"):
    data = json.loads((ROOT / "src/data/sotanos.geometry.json").read_text())
    pdfs = {1: ar01, 2: ar02}
    out = Path(shots)
    for lv in data["levels"]:
        sh = lv["sheet"]
        doc = fitz.open(pdfs[sh["layout"]])
        page = doc[0]
        a, b, s = sh["a"], sh["b"], sh["s"]
        clip = fitz.Rect(a + s * X0, b - s * Y1, a + s * X1, b - s * Y0)
        zoom = PX / s
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
        sheet = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        model = Image.open(out / f"parq-{lv['id']}-planta.png").convert("RGB")
        sheet = sheet.resize(model.size, Image.LANCZOS)
        # side by side
        W, H = model.size
        pad = 60
        sbs = Image.new("RGB", (W * 2 + 30, H + pad), "white")
        sbs.paste(sheet, (0, pad))
        sbs.paste(model, (W + 30, pad))
        d = ImageDraw.Draw(sbs)
        font = ImageFont.truetype(FONT, 28)
        d.text((10, 14), f"{lv['id']} N{lv['z']:+.2f} — lámina AR_0{sh['layout']} (PDF)", fill="black", font=font)
        d.text((W + 40, 14), f"{lv['id']} — modelo 3D, vista superior ortogonal", fill="black", font=font)
        sbs.save(out / f"parq-{lv['id']}-lado-a-lado.png", optimize=True)
        # overlay: sheet ink in red over the model
        gray = ImageOps.grayscale(sheet)
        mask = gray.point(lambda v: 255 if v < 140 else 0)
        red = Image.new("RGB", model.size, (225, 30, 30))
        ov = model.copy()
        ov.paste(red, (0, 0), mask)
        d = ImageDraw.Draw(ov)
        d.rectangle([0, 0, W, 44], fill="white")
        d.text((10, 8), f"{lv['id']}: líneas de la lámina AR_0{sh['layout']} (rojo) sobre el modelo · registro {sh['residualCm']} cm", fill="black", font=ImageFont.truetype(FONT, 22))
        ov.save(out / f"parq-{lv['id']}-overlay.png", optimize=True)
        print("wrote", out / f"parq-{lv['id']}-overlay.png", out / f"parq-{lv['id']}-lado-a-lado.png", "rotation", page.rotation)
        # stair cores + lifts close-up (escalera común, ascensores, escalera de emergencia):
        # sheet | model | overlay, x 10.9..26.0, y 20.9..31.5, 2x
        cx0, cy0, cx1, cy1 = 10.9, 20.9, 26.0, 31.5
        box = (round((cx0 - X0) * PX), round((Y1 - cy1) * PX), round((cx1 - X0) * PX), round((Y1 - cy0) * PX))
        tiles = [sheet.crop(box), model.crop(box), ov.crop(box)]
        tw, th = tiles[0].size[0] * 2, tiles[0].size[1] * 2
        tiles = [t.resize((tw, th), Image.LANCZOS) for t in tiles]
        cap = 50
        img = Image.new("RGB", (tw * 3 + 40, th + cap), "white")
        names = [f"Lámina AR_0{sh['layout']} (PDF)", "Modelo 3D (vista superior)", "Lámina en rojo sobre el modelo"]
        d = ImageDraw.Draw(img)
        for i, t in enumerate(tiles):
            img.paste(t, (i * (tw + 20), cap))
            d.text((i * (tw + 20) + 8, 12), f"{lv['id']} · núcleos de escaleras y ascensores — {names[i]}", fill="black", font=ImageFont.truetype(FONT, 20))
        img.save(out / f"parq-escaleras-{lv['id']}-plano-vs-modelo.png", optimize=True)
        print("wrote", out / f"parq-escaleras-{lv['id']}-plano-vs-modelo.png")


if __name__ == "__main__":
    main(*sys.argv[1:4])
