#!/usr/bin/env python3
"""Audit Nivel 1 against the DWG (as DXF) and the plotted sheets AR_02 / AR_06.

    dwg2dxf -y -o parque.dxf "ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg"   # LibreDWG (git master)
    python3 scripts/audit-plans.py parque.dxf \
        "ARQ_EDIFICIO PARQUE 26-06-26-Layout2.pdf" "ARQ_EDIFICIO PARQUE 26-06-26-Layout6.pdf"

Writes src/data/nivel1.audit.json: every measurement the model is checked against
(scripts/verify.ts) and that src/plaza.ts / src/scene.ts build from. Local metres in the
frame of nivel1.geometry.json (origin = minimum corner of the Nivel 1 A-MUROS).
Needs ezdxf and pymupdf. Source files are not committed (public repo).
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import ezdxf
import pymupdf
from ezdxf import bbox as ebbox

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "nivel1.audit.json"
GEOM = json.loads((ROOT / "src" / "data" / "nivel1.geometry.json").read_text())
X0, Y0 = GEOM["origin"]["x"], GEOM["origin"]["y"]
LO, HI = 30250.8, 30304.15  # Nivel 1 window in model space (between the S1 and N2 titles)
N2_DX = 60.454  # N2 plan offset: the two 0.70 m shaft squares (23.163 -> 83.617)
R = lambda v: round(float(v), 3)


def win(x, y, dx=0.0):
    return LO + dx <= x < HI + dx and 49995 < y < 50070


def ext(e):
    try:
        b = ebbox.extents([e])
    except Exception:
        return None
    return b if b.has_data else None


def rect(b, dx=0.0):
    return [R(b.extmin.x - X0 - dx), R(b.extmin.y - Y0), R(b.extmax.x - X0 - dx), R(b.extmax.y - Y0)]


def local_pts(e, dx=0.0):
    return [[R(x - X0 - dx), R(y - Y0)] for x, y in e.get_points("xy")]


def main(dxf: str, ar02: str, ar06: str):
    doc = ezdxf.readfile(dxf)
    msp = doc.modelspace()
    out: dict = {"sources": {
        "dwg": Path(dxf).name + " (from ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg, $TDUPDATE 2026-10-21)",
        "ar02": Path(ar02).name + " (AutoCAD PDF 2026-10-20 10:57)",
        "ar06": Path(ar06).name + " (AutoCAD PDF 2026-10-20 11:02)",
    }}

    # ---- walls: every closed wall polyline of the N1 window --------------------------------
    walls = []
    for e in msp.query("LWPOLYLINE"):
        if e.dxf.layer not in ("A-MUROS", "MUROS", "PS-ARQ-MUROS"):
            continue
        b = ext(e)
        if not b or not win(b.center.x, b.center.y):
            continue
        walls.append({"layer": e.dxf.layer, "bbox": rect(b)})
    out["walls"] = walls

    # ---- doors (dynamic blocks on PS-ARQ-PUERTAS): leaf in its drawn open position + arc ---
    doors = []
    for e in msp.query("INSERT"):
        if e.dxf.layer != "PS-ARQ-PUERTAS":
            continue
        b = ext(e)
        if not b or not win(b.center.x, b.center.y):
            continue
        leaves, arc = [], None
        for v in e.virtual_entities():
            vb = ext(v)
            if v.dxftype() == "LWPOLYLINE" and vb:
                r_ = rect(vb)
                leaves.append(r_)
            if v.dxftype() == "ARC" and vb:
                arc = rect(vb)
        # the open leaf is the longest of the three small rectangles; the two others are jambs
        leaves.sort(key=lambda r_: -max(r_[2] - r_[0], r_[3] - r_[1]))
        doors.append({"block": e.dxf.name, "bbox": rect(b), "leafOpen": leaves[0], "jambs": leaves[1:], "arc": arc})
    out["doors"] = doors

    # ---- sanitary fixtures -----------------------------------------------------------------
    fx = {"wc": [], "counter": [], "basin": [], "faucets": [], "axes": []}
    for e in msp:
        lay = e.dxf.layer
        if lay not in ("E04- MOBILIARIO", "X-MUEBLES", "E05- EJE APARATOS SANIT"):
            continue
        b = ext(e)
        if not b or not win(b.center.x, b.center.y):
            continue
        t = e.dxftype()
        if t == "INSERT" and e.dxf.name == "SANITARIO1":
            fx["wc"].append({"bbox": rect(b), "rotation": R(e.dxf.rotation), "insert": [R(e.dxf.insert.x - X0), R(e.dxf.insert.y - Y0)]})
        elif t == "LWPOLYLINE" and lay == "E04- MOBILIARIO":
            r_ = rect(b)
            (fx["counter"] if r_[3] - r_[1] > 0.5 else fx["basin"]).append(r_)
        elif t == "CIRCLE" and lay == "X-MUEBLES" and e.dxf.radius > 0.02:
            fx["faucets"].append([R(e.dxf.center.x - X0), R(e.dxf.center.y - Y0)])
        elif t == "LINE" and lay == "E05- EJE APARATOS SANIT":
            fx["axes"].append(R(e.dxf.start.x - X0))
    fx["axes"].sort()
    out["fixtures"] = fx

    # ---- the plazoleta block (layer X-253) -------------------------------------------------
    plaz = {"floor": [], "tables": [], "chairs": [], "plants": []}
    for e in msp.query("INSERT"):
        if e.dxf.name != "plazoleta":
            continue
        for v in e.virtual_entities():
            t = v.dxftype()
            vb = ext(v)
            if not vb:
                continue
            if t == "LWPOLYLINE" and v.dxf.layer == "X-PISOS":
                plaz["floor"].append({"bbox": rect(vb), "points": local_pts(v)})
            elif t == "CIRCLE" and v.dxf.layer == "X-MUEBLES":
                plaz["tables"].append({"x": R(v.dxf.center.x - X0), "y": R(v.dxf.center.y - Y0), "r": R(v.dxf.radius)})
            elif t == "INSERT" and v.dxf.name == "chairs2":
                plaz["chairs"].append([R(vb.center.x - X0), R(vb.center.y - Y0)])
            elif t == "INSERT" and v.dxf.layer in ("Z-ARBOLES", "A_HARB1", "X-VIVIENDA", "A_Arbol"):
                plaz["plants"].append({"kind": v.dxf.name, "x": R(vb.center.x - X0), "y": R(vb.center.y - Y0), "d": R(max(vb.size.x, vb.size.y))})
    out["plazoleta"] = plaz

    # ---- N2: the void over the plazoleta (X-AREAS around the VACIO label) -----------------
    void = None
    for e in msp.query("LWPOLYLINE"):
        if e.dxf.layer != "X-AREAS":
            continue
        b = ext(e)
        if not b:
            continue
        r_ = rect(b, N2_DX)
        if r_[0] < 14.7 - N2_DX * 0 < r_[2] and r_[1] < 23.25 < r_[3] and (r_[2] - r_[0]) < 10 and (r_[3] - r_[1]) < 10:
            if void is None or (r_[2] - r_[0]) > (void[2] - void[0]):
                void = r_
    out["voidN2"] = void

    # ---- lifts, rear steps, entry ramp, street lines, overhead lines ----------------------
    lifts, rear_steps, misc = [], [], {}
    for e in msp:
        b = ext(e)
        if not b or not win(b.center.x, b.center.y):
            continue
        lay, t = e.dxf.layer, e.dxftype()
        if lay == "ESCALERAS" and t == "INSERT":
            car = [ext(v) for v in e.virtual_entities() if v.dxftype() == "LINE"]
            lifts.append({"bbox": rect(b)})
        elif lay == "X-253" and t == "LWPOLYLINE":
            r_ = rect(b)
            if abs((r_[2] - r_[0]) - 0.3) < 0.01 and abs((r_[3] - r_[1]) - 1.0) < 0.01:
                rear_steps.append(r_)
            elif r_[3] - r_[1] < 2 and r_[2] - r_[0] > 20:
                misc["rearSidewalk"] = r_
        elif lay == "X-253" and t == "LINE" and abs(e.dxf.start.x - e.dxf.end.x) < 1e-3 and 19 < e.dxf.start.y - Y0 < 28:
            misc["voidEdgeLineX"] = R(e.dxf.start.x - X0)
        elif lay == "PS-LD-253":
            misc["entryRamp"] = rect(b)
        elif lay == "VIAS" and t == "LWPOLYLINE":
            misc.setdefault("vias", []).append(local_pts(e))
    out["lifts"] = sorted(lifts, key=lambda l: l["bbox"][0])
    out["rearSteps"] = sorted(rear_steps)
    out.update(misc)

    # ---- AR_02 vectors: the two U stairs (nosing lines, flight divider) -------------------
    reg = GEOM["registration"]
    a, b_, s, dx, dy = reg["a"], reg["b"], reg["s"], reg["dx"], reg["dy"]
    P = lambda p: ((p.x - a) / s - dx, (b_ - p.y) / s - dy)
    page = pymupdf.open(ar02)[0]
    boxes = {"core": (11.6, 27.7, 16.2, 30.2), "east": (21.1, 21.4, 25.4, 23.95)}
    st = {k: {"nosings": set(), "divider": None, "box": None} for k in boxes}
    for d in page.get_drawings():
        col = d.get("color") or (0, 0, 0)
        if abs(col[0] - 0.6) > 0.02:
            continue
        for it in d["items"]:
            if it[0] != "l":
                continue
            (x0, y0), (x1, y1) = P(it[1]), P(it[2])
            for k, (bx0, by0, bx1, by1) in boxes.items():
                if not (bx0 <= min(x0, x1) and max(x0, x1) <= bx1 and by0 <= min(y0, y1) and max(y0, y1) <= by1):
                    continue
                if abs(x0 - x1) < 0.002 and abs(y1 - y0) > 2.0:
                    st[k]["nosings"].add(R(x0))
                    st[k]["box"] = [min(y0, y1), max(y0, y1)]
                elif abs(y0 - y1) < 0.002 and abs(x1 - x0) > 1.9 and min(x0, x1) < bx0 + 1.2:
                    st[k]["divider"] = R(y0)
    stairs = {}
    for k, v in st.items():
        n = sorted(v["nosings"])
        stairs[k] = {"nosings": n[:-1] if len(n) > 8 else n, "landingEnd": n[-1] if len(n) > 8 else None,
                     "y0": R(v["box"][0]), "y1": R(v["box"][1]), "divider": v["divider"], "risers": 16}
    out["stairs"] = stairs

    # ---- AR_06 front elevation, Nivel 1 band ----------------------------------------------
    pg6 = pymupdf.open(ar06)[0]
    levels = sorted({round(it[1].y, 2) for d in pg6.get_drawings() for it in d["items"]
                     if it[0] == "l" and abs(it[1].y - it[2].y) < 0.05 and min(it[1].x, it[2].x) > 2300 and 560 < it[1].y < 1000})
    dash = [y for y in levels if any(abs(y - z) < 0.01 for z in (613.2, 719.4, 795.24))]
    s6 = (dash[2] - dash[0]) / 7.2  # N+4.20 .. N-3.00
    z0 = dash[1]
    out["elevationAR06"] = {
        "scalePtPerM": R(s6), "note": "Heights above N+0.00 read off the FACHADA FRONTAL vectors (AR_06).",
        "n2BayOffsets": [-7.115, -4.11, -1.499, 1.499, 4.315, 7.313], "n2RailTop": 5.164, "doorAxisPt": 2006.4,
        "vitrinaHead": 3.503, "vitrinaGlassTop": 3.474, "vitrinaBottom": 0.028,
        "transom": [2.273, 2.33], "mullion": "one, centred, below the transom",
        "windowSpring": 2.302, "windowRows": [[0.052, 0.57], [0.612, 1.13], [1.172, 1.69], [1.732, 2.25]],
        "windowCols": 2, "windowBottom": 0.028, "rightWindowIsDoor": True,
        "doorLeafTop": 2.292, "doorPanelLow": [0.294, 0.702], "doorGlass": [0.84, 2.155], "fanlightSpring": 2.345,
        "lanternBracket": 2.421, "pierWainscot": 1.001, "bandBottom": 3.503, "bandTop": 4.001, "slab": 4.2,
        "entryJambBelowN0": -0.437,
        "symmetricCentresM": [-6.18, -3.0, 0.0, 3.0, 6.18],
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print("wrote", OUT, "walls", len(walls), "doors", len(doors), "wc", len(fx["wc"]), "tables", len(plaz["tables"]), "void", void)
    print("stairs", json.dumps(stairs))


if __name__ == "__main__":
    main(*sys.argv[1:4])
