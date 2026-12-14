#!/usr/bin/env python3
"""Extract the three parking levels (sótanos S1, S2, S3) from the DWG (as DXF).

    dwg2dxf -y -o parque.dxf "ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg"   # LibreDWG (git master)
    python3 scripts/extract-sotanos.py parque.dxf \
        "ARQ_EDIFICIO PARQUE 26-06-26-Layout1.pdf" "ARQ_EDIFICIO PARQUE 26-06-26-Layout2.pdf"

Writes src/data/sotanos.geometry.json (derived numbers only; the DWG/PDF are not committed).

Frame: the same local metres as nivel1.geometry.json. Each basement plan is drawn beside the
N1 plan in model space; its own origin is the minimum corner of its A-MUROS, which has the
same size as N1 (27.854 x 44.389) and the same y. The shared "columnas" block is inserted in
every plan at that same local offset (0.066, 0.000), which confirms the registration.

Per level: walls (A-MUROS, MUROS, PS-ARQ-MUROS polylines), the outline (X-AREAS), the 40
columns (block "columnas", layer 30_COLUMNA), the stalls (block "Parqueaderos": 5.00 x 2.50
with wheel stops) numbered by the MTEXT that falls in each, the MOTOS areas, the floor arrows
(PS-ARQ-PISO01), the rolling door and ramp (X-253) at the rear, door blocks (PS-ARQ-PUERTAS),
the lift cars (A$C67B314FF) and the two stairs (blocks E_piso1a2 and E_tipica).
The PDFs (AR_01: S3 + S2, AR_02: S1) are registered by the stair tread numbers 1..16.
"""
from __future__ import annotations

import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import ezdxf
from ezdxf import bbox as ebbox

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "sotanos.geometry.json"
AUDIT = OUT.with_name("sotanos.audit.json")
N1 = json.loads((ROOT / "src" / "data" / "nivel1.geometry.json").read_text())
X0N1, Y0 = N1["origin"]["x"], N1["origin"]["y"]
# Plan windows in model space (between the plan titles), as in extract-nivel1.py.
WIN = {"S3": (30101.0, 30153.35), "S2": (30153.35, 30201.3), "S1": (30201.3, 30250.8)}
ELEV = {"S1": -3.0, "S2": -6.0, "S3": -9.0}
# Sheet and side of the sheet where each plan is plotted (x < 1417 pt = left half).
SHEET = {"S3": (1, "L"), "S2": (1, "R"), "S1": (2, "L")}
R = lambda v: round(float(v), 3)


def cen(pts):
    return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)


def in_win(lv, x, y):
    lo, hi = WIN[lv]
    return lo <= x < hi and 49995 < y < 50070


def wpts(e):
    """LWPOLYLINE points in WCS (handles mirrored block references)."""
    ocs = e.ocs()
    el = e.dxf.elevation
    return [tuple(ocs.to_wcs((p[0], p[1], el)))[:2] for p in e.get_points("xy")]


def rect(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def main(dxf: str, ar01: str, ar02: str):
    doc = ezdxf.readfile(dxf)
    msp = doc.modelspace()
    polys = list(msp.query("LWPOLYLINE"))
    out = {"units": "m", "frame": "nivel1.geometry.json local metres (+x toward the high end of the rear street, +y toward the rear street)",
           "sources": {"dwg": Path(dxf).name + " (ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg, $TDUPDATE 2026-10-21)",
                       "ar01": Path(ar01).name, "ar02": Path(ar02).name},
           "slabThickness": 0.22, "floorToFloor": 3.0, "levels": []}
    col_ins = {}
    for e in msp.query('INSERT[name=="columnas"]'):
        p = e.dxf.insert
        for lv in WIN:
            b = ebbox.extents([e])
            if in_win(lv, (b.extmin.x + b.extmax.x) / 2, (b.extmin.y + b.extmax.y) / 2):
                col_ins[lv] = e
    for lv in ("S1", "S2", "S3"):
        # origin: min corner of the level's A-MUROS
        am = [wpts(e) for e in polys if e.dxf.layer == "A-MUROS" and in_win(lv, *cen(wpts(e)))]
        ox = min(p[0] for r in am for p in r)
        oy = min(p[1] for r in am for p in r)
        W = max(p[0] for r in am for p in r) - ox
        Dd = max(p[1] for r in am for p in r) - oy
        L = lambda pts: [[R(p[0] - ox), R(p[1] - oy)] for p in pts]
        level = {"id": lv, "z": ELEV[lv], "origin": [R(ox), R(oy)], "dxFromN1": R(ox - X0N1), "width": R(W), "depth": R(Dd)}
        # walls
        walls, seen, layers = [], set(), {}
        for layer in ("A-MUROS", "MUROS", "PS-ARQ-MUROS"):
            for e in polys:
                if e.dxf.layer != layer:
                    continue
                pts = wpts(e)
                if len(pts) < 3 or not in_win(lv, *cen(pts)):
                    continue
                ring = L(pts)
                if ring[0] == ring[-1]:
                    ring = ring[:-1]
                key = tuple(sorted((round(x, 2), round(y, 2)) for x, y in ring))
                if key in seen:
                    continue
                seen.add(key)
                walls.append({"layer": layer, "ring": ring, "closed": bool(e.closed)})
                layers[layer] = layers.get(layer, 0) + 1
        level["walls"] = walls
        level["wallLayers"] = layers
        # outline (outer X-AREAS ring, the one with the A-MUROS extents)
        outl = None
        for e in polys:
            if e.dxf.layer != "X-AREAS":
                continue
            pts = wpts(e)
            if not in_win(lv, *cen(pts)):
                continue
            x0, y0, x1, y1 = rect(pts)
            if abs(x0 - ox) < 0.01 and abs(y1 - oy - Dd) < 0.01 and abs(x1 - ox - W) < 0.01:
                outl = L(pts)
        if outl and outl[0] == outl[-1]:
            outl = outl[:-1]
        level["outline"] = outl
        # columns from the shared block
        cols = []
        for v in col_ins[lv].virtual_entities():
            if v.dxftype() == "LWPOLYLINE" and v.dxf.layer == "30_COLUMNA":
                x0, y0, x1, y1 = rect(wpts(v))
                cols.append([R(x0 - ox), R(y0 - oy), R(x1 - ox), R(y1 - oy)])
        cols.sort(key=lambda c: (c[1], c[0]))
        level["columns"] = cols
        ip = col_ins[lv].dxf.insert
        level["columnsBlockOffset"] = [R(ip.x + 30272.8436 - ox), 0]  # informative
        # texts of the level
        texts = []
        for t in msp.query("MTEXT TEXT"):
            p = t.dxf.insert
            if not in_win(lv, p.x, p.y):
                continue
            s = t.plain_text() if t.dxftype() == "MTEXT" else t.dxf.text
            try:
                b = ebbox.extents([t])
                cx, cy = (b.extmin.x + b.extmax.x) / 2, (b.extmin.y + b.extmax.y) / 2
            except Exception:
                cx, cy = p.x, p.y
            texts.append({"text": s.strip(), "layer": t.dxf.layer, "at": [R(cx - ox), R(cy - oy)]})
        nums = [t for t in texts if t["layer"] == "X-LINEA 7" and re.fullmatch(r"\d{1,2}", t["text"])]
        # stalls
        stalls = []
        for e in msp.query('INSERT[name=="Parqueaderos"]'):
            big, stops = None, []
            for v in e.virtual_entities():
                if v.dxftype() != "LWPOLYLINE":
                    continue
                pts = wpts(v)
                x0, y0, x1, y1 = rect(pts)
                if max(x1 - x0, y1 - y0) > 4.5:
                    big = (x0, y0, x1, y1)
                elif max(x1 - x0, y1 - y0) < 0.7:
                    stops.append((x0, y0, x1, y1))
            if not big:
                continue
            cx, cy = (big[0] + big[2]) / 2, (big[1] + big[3]) / 2
            if not (ox < cx < ox + W and oy < cy < oy + Dd):
                continue
            r_ = [R(big[0] - ox), R(big[1] - oy), R(big[2] - ox), R(big[3] - oy)]
            # back end = the end with the wheel stops
            sx = sum((s[0] + s[2]) / 2 for s in stops) / len(stops) - ox
            sy = sum((s[1] + s[3]) / 2 for s in stops) / len(stops) - oy
            long_x = r_[2] - r_[0] > r_[3] - r_[1]
            if long_x:
                back = "x0" if sx < (r_[0] + r_[2]) / 2 else "x1"
            else:
                back = "y0" if sy < (r_[1] + r_[3]) / 2 else "y1"
            inside = [n for n in nums if r_[0] <= n["at"][0] <= r_[2] and r_[1] <= n["at"][1] <= r_[3]]
            num = inside[0] if inside else min(nums, key=lambda n: math.hypot(n["at"][0] - (r_[0] + r_[2]) / 2, n["at"][1] - (r_[1] + r_[3]) / 2))
            stalls.append({"n": int(num["text"]), "rect": r_, "back": back, "numberAt": num["at"], "numberInside": bool(inside),
                           "stops": [[R(s[0] - ox), R(s[1] - oy), R(s[2] - ox), R(s[3] - oy)] for s in stops],
                           "mirrored": e.dxf.xscale < 0, "rot": R(e.dxf.rotation)})
        stalls.sort(key=lambda s: s["n"])
        level["stalls"] = stalls
        level["motos"] = [t["at"] for t in texts if t["text"] == "MOTOS"]
        level["labels"] = [t for t in texts if t["layer"] in ("PS-TXT-TEXTO01", "Texto Anotaciones-SC") and "PLANTA" not in t["text"]]
        # floor arrows
        arrows = []
        for e in polys:
            if e.dxf.layer == "PS-ARQ-PISO01":
                pts = wpts(e)
                if in_win(lv, *cen(pts)) and len(pts) == 7:
                    arrows.append(L(pts))
        level["arrows"] = arrows
        # rear ramp (X-253 closed 4-point polygon inside the footprint) and rolling door
        ramp = None
        for e in polys:
            if e.dxf.layer == "X-253" and e.closed and len(e) == 4:
                pts = wpts(e)
                if not in_win(lv, *cen(pts)):
                    continue
                x0, y0, x1, y1 = rect(pts)
                if y0 - oy < Dd - 1 and y1 - oy <= Dd + 0.01:
                    ramp = [R(x0 - ox), R(y0 - oy), R(x1 - ox), R(y1 - oy)]
        level["ramp"] = ramp
        door_rects = []
        for e in polys:
            if e.dxf.layer == "PS-ARQ-PUERTAS":
                pts = wpts(e)
                if in_win(lv, *cen(pts)):
                    door_rects.append([R(v) for v in (rect(pts)[0] - ox, rect(pts)[1] - oy, rect(pts)[2] - ox, rect(pts)[3] - oy)])
        gate = [r for r in door_rects if max(r[2] - r[0], r[3] - r[1]) > 3.0 and r[1] > Dd - 6]
        level["rollingDoor"] = gate[0] if gate else None
        level["panels"] = [r for r in door_rects if max(r[2] - r[0], r[3] - r[1]) > 2.0 and r not in gate]
        # hinged doors: block insert (swing quadrant) + its closed leaf rectangle
        doors = []
        for e in msp.query("INSERT"):
            if e.dxf.layer != "PS-ARQ-PUERTAS":
                continue
            p = e.dxf.insert
            if not in_win(lv, p.x, p.y):
                continue
            b = ebbox.extents([e])
            sw = [R(b.extmin.x - ox), R(b.extmin.y - oy), R(b.extmax.x - ox), R(b.extmax.y - oy)]
            hinge = [R(p.x - ox), R(p.y - oy)]
            leaf = None
            for r_ in door_rects:
                if r_ in gate:
                    continue
                # leaf rect touching the hinge and inside the swing extent
                if r_[0] - 0.01 <= hinge[0] <= r_[2] + 0.01 and r_[1] - 0.01 <= hinge[1] <= r_[3] + 0.01:
                    leaf = r_
            doors.append({"block": e.dxf.name, "hinge": hinge, "swing": sw, "leafRect": leaf, "mirrored": e.dxf.xscale < 0, "rot": R(e.dxf.rotation)})
        level["doors"] = doors
        # lift cars and stairs
        lifts, stairs = [], []
        for e in msp.query("INSERT"):
            p = e.dxf.insert
            name = e.dxf.name
            if name == "A$C67B314FF":
                b = ebbox.extents([e])
                if in_win(lv, (b.extmin.x + b.extmax.x) / 2, (b.extmin.y + b.extmax.y) / 2):
                    lifts.append([R(b.extmin.x - ox), R(b.extmin.y - oy), R(b.extmax.x - ox), R(b.extmax.y - oy)])
            if name in ("E_piso1a2", "E_tipica"):
                b = ebbox.extents([e])
                if not in_win(lv, (b.extmin.x + b.extmax.x) / 2, (b.extmin.y + b.extmax.y) / 2):
                    continue
                lines, numbers = [], []
                for v in e.virtual_entities():
                    if v.dxftype() == "LINE" and v.dxf.layer == "H- 252":
                        a, c = v.dxf.start, v.dxf.end
                        lines.append([R(a.x - ox), R(a.y - oy), R(c.x - ox), R(c.y - oy)])
                    if v.dxftype() == "MTEXT":
                        bb = ebbox.extents([v])
                        numbers.append({"n": int(v.plain_text()), "at": [R((bb.extmin.x + bb.extmax.x) / 2 - ox), R((bb.extmin.y + bb.extmax.y) / 2 - oy)],
                                        "abs": [(bb.extmin.x + bb.extmax.x) / 2, (bb.extmin.y + bb.extmax.y) / 2]})
                stairs.append({"block": name, "bbox": [R(b.extmin.x - ox), R(b.extmin.y - oy), R(b.extmax.x - ox), R(b.extmax.y - oy)], "lines": lines, "numbers": numbers})
        level["lifts"] = sorted(lifts)
        level["stairs"] = sorted(stairs, key=lambda s: s["block"])
        # projection of the rear side stair (S1 only, layer X- PROYECCION 2)
        proj = []
        for e in polys:
            if e.dxf.layer == "X- PROYECCION 2":
                pts = wpts(e)
                if in_win(lv, *cen(pts)):
                    proj.append([R(v) for v in (rect(pts)[0] - ox, rect(pts)[1] - oy, rect(pts)[2] - ox, rect(pts)[3] - oy)])
        level["sideStairProjection"] = sorted(proj)
        out["levels"].append(level)

    # Ghost stalls of the block "Parqueaderos" outside the three plans (not plotted): report only.
    ghosts = 0
    for e in msp.query('INSERT[name=="Parqueaderos"]'):
        p = e.dxf.insert
        if not any(in_win(lv, p.x, p.y) for lv in WIN):
            continue
        big = None
        for v in e.virtual_entities():
            if v.dxftype() == "LWPOLYLINE":
                x0, y0, x1, y1 = rect(wpts(v))
                if max(x1 - x0, y1 - y0) > 4.5:
                    big = (x0, y0, x1, y1)
        cx = (big[0] + big[2]) / 2
        if not any(lvd["origin"][0] < cx < lvd["origin"][0] + lvd["width"] for lvd in out["levels"]):
            ghosts += 1
    out["strayStallBlocks"] = ghosts

    # N1 columns of the sheet (nivel1.geometry.json) vs the DWG block: worst offset.
    s1 = next(l for l in out["levels"] if l["id"] == "S1")
    worst = 0.0
    for c in N1["columns"]:
        cx, cy = (c[0] + c[2]) / 2, (c[1] + c[3]) / 2
        d = min(math.hypot(cx - (k[0] + k[2]) / 2, cy - (k[1] + k[3]) / 2) for k in s1["columns"])
        worst = max(worst, d)
    out["n1SheetColumnsVsDwgBlockCm"] = round(worst * 100, 1)

    # PDF registration by the stair tread numbers (1..16 of both stairs).
    sheets = {1: ar01, 2: ar02}
    words = {}
    for k, pdf in sheets.items():
        with tempfile.TemporaryDirectory() as tmp:
            html = Path(tmp) / "w.html"
            subprocess.run(["pdftotext", "-bbox", pdf, str(html)], check=True)
            words[k] = re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]+)<', html.read_text())
    for lvd in out["levels"]:
        k, side = SHEET[lvd["id"]]
        ws = [(float(a) + float(c)) / 2 for a, b, c, d, t in words[k]]
        cand = []
        for a, b, c, d, t in words[k]:
            if not re.fullmatch(r"\d{1,2}", t):
                continue
            px, py = (float(a) + float(c)) / 2, (float(b) + float(d)) / 2
            if (px < 1417) != (side == "L"):
                continue
            cand.append((int(t), px, py))
        pairs = []
        for st in lvd["stairs"]:
            for nm in st["numbers"]:
                x, y = nm["at"]
                same = [c for c in cand if c[0] == nm["n"]]
                pairs.append((x, y, same))
        # first pass: scale from the rough sheet scale (1:75 → 37.795 pt/m), pick nearest by order
        # solve with RANSAC-free approach: try each candidate combination by least squares iterations
        def fit(pp):
            n = len(pp)
            sx = sum(p[0] for p in pp); sy = sum(p[1] for p in pp)
            spx = sum(p[2] for p in pp); spy = sum(p[3] for p in pp)
            sxx = sum(p[0] ** 2 + p[1] ** 2 for p in pp)
            sxp = sum(p[0] * p[2] - p[1] * p[3] for p in pp)
            s = (sxp - (sx * spx - sy * spy) / n) / (sxx - (sx * sx + sy * sy) / n)
            return (spx - s * sx) / n, (spy + s * sy) / n, s
        best = None
        # seed: number 1 of each stair gives two points
        seeds = [p for p in pairs if p[2]]
        import itertools
        for i, j in itertools.combinations(range(len(seeds)), 2):
            if seeds[i][2][0][0] != 1 or seeds[j][2][0][0] != 16:
                continue
            for ci in seeds[i][2]:
                for cj in seeds[j][2]:
                    a, b_, s = fit([(seeds[i][0], seeds[i][1], ci[1], ci[2]), (seeds[j][0], seeds[j][1], cj[1], cj[2])])
                    if not (10 < s < 60):
                        continue
                    pp = []
                    for x, y, same in pairs:
                        if not same:
                            continue
                        c = min(same, key=lambda c: math.hypot(a + s * x - c[1], b_ - s * y - c[2]))
                        if math.hypot(a + s * x - c[1], b_ - s * y - c[2]) < 0.4 * s:
                            pp.append((x, y, c[1], c[2]))
                    if len(pp) < 20:
                        continue
                    a2, b2, s2 = fit(pp)
                    res = max(math.hypot(a2 + s2 * x - px, b2 - s2 * y - py) / s2 for x, y, px, py in pp)
                    if best is None or (len(pp), -res) > (best[0], -best[4]):
                        best = (len(pp), a2, b2, s2, res)
        if best:
            lvd["sheet"] = {"layout": k, "a": round(best[1], 4), "b": round(best[2], 4), "s": round(best[3], 5),
                            "points": best[0], "residualCm": round(best[4] * 100, 1),
                            "note": "px = a + s*x, py = b - s*y in sheet points (y down), local metres x, y"}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))

    # Raw DWG audit (absolute drawing units, unrounded): scripts/verify.ts re-derives the model
    # positions from it (minus the level origin) and checks walls, columns, stalls and ramps.
    audit = {"note": "absolute DWG coordinates (m) of the S1/S2/S3 entities, for scripts/verify.ts", "levels": []}
    for lvd in out["levels"]:
        lv = lvd["id"]
        ox, oy = lvd["origin"]
        cols = []
        for v in col_ins[lv].virtual_entities():
            if v.dxftype() == "LWPOLYLINE" and v.dxf.layer == "30_COLUMNA":
                cols.append(list(rect(wpts(v))))
        walls = []
        for layer in ("A-MUROS", "MUROS", "PS-ARQ-MUROS"):
            for e in polys:
                if e.dxf.layer == layer:
                    pts = wpts(e)
                    if len(pts) >= 3 and in_win(lv, *cen(pts)):
                        walls.append({"layer": layer, "pts": [[round(x, 5), round(y, 5)] for x, y in pts]})
        stalls = []
        for e in msp.query('INSERT[name=="Parqueaderos"]'):
            for v in e.virtual_entities():
                if v.dxftype() == "LWPOLYLINE":
                    x0, y0, x1, y1 = rect(wpts(v))
                    if max(x1 - x0, y1 - y0) > 4.5 and ox < (x0 + x1) / 2 < ox + lvd["width"] and oy < (y0 + y1) / 2 < oy + lvd["depth"]:
                        r5 = [round(q, 5) for q in (x0, y0, x1, y1)]
                        if not any(max(abs(u - v) for u, v in zip(r5, o)) < 0.005 for o in stalls):
                            stalls.append(r5)
        nums = []
        for t in msp.query("MTEXT TEXT"):
            if t.dxf.layer != "X-LINEA 7":
                continue
            s_ = t.plain_text() if t.dxftype() == "MTEXT" else t.dxf.text
            if not re.fullmatch(r"\d{1,2}", s_.strip()):
                continue
            b = ebbox.extents([t])
            cx, cy = (b.extmin.x + b.extmax.x) / 2, (b.extmin.y + b.extmax.y) / 2
            if ox < cx < ox + lvd["width"] and oy < cy < oy + lvd["depth"]:
                nums.append({"n": int(s_.strip()), "at": [round(cx, 5), round(cy, 5)]})
        ramp = None
        for e in polys:
            if e.dxf.layer == "X-253" and e.closed and len(e) == 4:
                pts = wpts(e)
                x0, y0, x1, y1 = rect(pts)
                if in_win(lv, *cen(pts)) and y0 - oy < lvd["depth"] - 1 and y1 - oy <= lvd["depth"] + 0.01:
                    ramp = [round(q, 5) for q in (x0, y0, x1, y1)]
        audit["levels"].append({"id": lv, "origin": [ox, oy], "columns": cols, "walls": walls, "stalls": stalls, "numbers": nums, "ramp": ramp})
    AUDIT.write_text(json.dumps(audit, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {AUDIT} ({AUDIT.stat().st_size} bytes)")
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
    for l in out["levels"]:
        print(l["id"], "z", l["z"], "dx", l["dxFromN1"], "walls", len(l["walls"]), l["wallLayers"], "cols", len(l["columns"]),
              "stalls", len(l["stalls"]), "nums", sorted(s["n"] for s in l["stalls"]) == list(range(1, 25)), "inside", sum(s["numberInside"] for s in l["stalls"]),
              "arrows", len(l["arrows"]), "ramp", l["ramp"], "gate", l["rollingDoor"], "doors", len(l["doors"]), "lifts", len(l["lifts"]),
              "stairs", [s["block"] for s in l["stairs"]], "motos", len(l["motos"]), "sheet", l.get("sheet"))
    print("stray stall blocks", out["strayStallBlocks"], "N1 sheet columns vs DWG block (cm)", out["n1SheetColumnsVsDwgBlockCm"])


if __name__ == "__main__":
    main(*sys.argv[1:4])
