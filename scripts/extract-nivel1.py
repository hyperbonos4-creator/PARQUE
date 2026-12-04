#!/usr/bin/env python3
"""Extract Nivel 1 walls from the Torre Parque DWG snapshot.

The snapshot JSON and the plotted sheet are not committed. Pass their paths:

    python3 scripts/extract-nivel1.py /path/to/TORRE_PARQUE_SNAPSHOT.json \
        "/path/to/ARQ_EDIFICIO PARQUE 26-06-26-Layout2.pdf"

Writes src/data/nivel1.geometry.json (compact, local metres).

Walls come from every wall layer of the Nivel 1 window, not only A-MUROS:
A-MUROS, MUROS and PS-ARQ-MUROS are solid walls; the 0.15 m rectangles of
PS-ARQ-PUERTAS are the shop fronts (vitrinas), partitions and doors.

The plotted sheet AR_02 (Layout2.pdf) is vector. It is registered to the DWG
frame by the 18 area labels (scale) and by the two 0.70 m shaft squares
(translation). From it the script takes what the snapshot lacks: the 40
columns (0.45 x 0.50 m solid fills) and the two stair walls drawn only as
filled hatches. Needs poppler (pdftotext, pdftocairo).
"""
from __future__ import annotations

import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "nivel1.geometry.json"

# Plan title X positions in model space (metres).
TITLES = [
    ("S3", 30131.2),
    ("S2", 30175.5),
    ("S1", 30227.1),
    ("N1", 30274.5),
    ("N2", 30333.8),
]


def load(path: Path) -> dict:
    with path.open() as f:
        return json.load(f)


def window(name: str) -> tuple[float, float]:
    xs = [x for n, x in TITLES]
    i = [n for n, _ in TITLES].index(name)
    lo = (xs[i - 1] + xs[i]) / 2 if i else xs[i] - 30
    hi = (xs[i] + xs[i + 1]) / 2 if i + 1 < len(xs) else xs[i] + 30
    return lo, hi


def in_plan_band(pts) -> bool:
    cy = sum(p[1] for p in pts) / len(pts)
    return 49995 < cy < 50070


def polys(data, layer: str, lo: float, hi: float):
    out = []
    for e in data["entities"]:
        if e.get("layer") != layer or e.get("kind") != "polyline":
            continue
        pts = e.get("points") or []
        if len(pts) < 3 or not in_plan_band(pts):
            continue
        cx = sum(p[0] for p in pts) / len(pts)
        if lo <= cx < hi:
            out.append(e)
    return out


def bbox(polys_):
    xs, ys = [], []
    for e in polys_:
        for p in e["points"]:
            xs.append(p[0])
            ys.append(p[1])
    return min(xs), min(ys), max(xs), max(ys)


def shoelace(pts) -> float:
    ring = list(pts)
    if ring[0][:2] != ring[-1][:2]:
        ring.append(ring[0])
    a = 0.0
    for i in range(len(ring) - 1):
        a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(a) / 2


def local_ring(pts, x0, y0):
    ring = [[round(p[0] - x0, 3), round(p[1] - y0, 3)] for p in pts]
    if ring[0] == ring[-1]:
        ring = ring[:-1]
    if shoelace([(x, y, 0) for x, y in ring]) < 1e-6 and len(ring) >= 3:
        pass
    # drop duplicate closing if nearly equal
    if len(ring) >= 2:
        dx = ring[0][0] - ring[-1][0]
        dy = ring[0][1] - ring[-1][1]
        if dx * dx + dy * dy < 1e-4:
            ring = ring[:-1]
    return ring


def nearest_label(cx, cy, labels):
    best, bd = None, 1e9
    for lab in labels:
        d = (lab["x"] - cx) ** 2 + (lab["y"] - cy) ** 2
        if d < bd:
            best, bd = lab, d
    return best


# ---------------------------------------------------------------- wall layers

SOLID_LAYERS = ("A-MUROS", "MUROS", "PS-ARQ-MUROS")
FRONT_LAYER = "PS-ARQ-PUERTAS"


def point_in_ring(x, y, ring) -> bool:
    inside = False
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % n]
        if (y1 > y) != (y2 > y):
            t = (y - y1) / (y2 - y1)
            if x < x1 + t * (x2 - x1):
                inside = not inside
    return inside


def seg_dist(px, py, a, b) -> float:
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy
    t = 0.0 if l2 < 1e-12 else max(0.0, min(1.0, ((px - a[0]) * dx + (py - a[1]) * dy) / l2))
    return math.hypot(px - a[0] - t * dx, py - a[1] - t * dy)


def ring_dist(px, py, ring) -> float:
    if point_in_ring(px, py, ring):
        return 0.0
    return min(seg_dist(px, py, ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring)))


def clean_ring(ring):
    out = []
    for p in ring:
        if not out or abs(out[-1][0] - p[0]) > 1e-3 or abs(out[-1][1] - p[1]) > 1e-3:
            out.append(p)
    if len(out) > 1 and abs(out[0][0] - out[-1][0]) < 1e-3 and abs(out[0][1] - out[-1][1]) < 1e-3:
        out.pop()
    return out


def ring_key(ring):
    return tuple(sorted((round(x, 2), round(y, 2)) for x, y in ring))


def rect_of(ring):
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return min(xs), min(ys), max(xs), max(ys)


def classify_fronts(data, lo, hi, x0, y0, depth):
    """PS-ARQ-PUERTAS rectangles: shop fronts, partitions, doors, leaves."""
    fronts, partitions, doors, leaves = [], [], [], []
    for e in polys(data, FRONT_LAYER, lo, hi):
        ring = clean_ring(local_ring(e["points"], x0, y0))
        if len(ring) < 3:
            continue
        rx0, ry0, rx1, ry1 = rect_of(ring)
        w, h = rx1 - rx0, ry1 - ry0
        length, thick = max(w, h), min(w, h)
        item = {
            "x0": round(rx0, 3), "y0": round(ry0, 3), "x1": round(rx1, 3), "y1": round(ry1, 3),
            "axis": "x" if w >= h else "y",
        }
        if length <= 1.05 and thick < 0.12:
            leaves.append(item)  # door leaves drawn open; no collision
        elif thick < 0.13:
            partitions.append(item)  # 0.10 m toilet partitions
        elif (ry0 < 0.2 or ry1 > depth - 1.3) and item["axis"] == "x":
            # Park front (y = 0) and rear arcade (y = D - 1.15) are dressed by parkOpenings / rearBays.
            item["edge"] = "park" if ry0 < 0.2 else "rear"
            fronts.append(item)
        elif abs(rx0 - 16.56) < 0.05 and abs(ry0 - 1.75) < 0.05:
            item["id"] = "acceso-parque"
            doors.append(item)
        else:
            fronts.append(item)
    for f in fronts:
        if f.get("edge") == "rear" and 2.0 < f["x1"] - f["x0"] < 2.6:
            f["edge"] = "rear-door"
    door_rear = [f for f in fronts if f.get("edge") == "rear-door"]
    for f in door_rear:
        fronts.remove(f)
        doors.append({**{k: v for k, v in f.items() if k != "edge"}, "id": "acceso-posterior"})
    return fronts, partitions, doors, leaves


# ------------------------------------------------------------ plotted sheet

WORD_RE = re.compile(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]+)<')
PATH_RE = re.compile(r"<path ([^>]*)/>")
ATTR_RE = re.compile(r'([\w-]+)="([^"]*)"')
BLACK = "rgb(0%, 0%, 0%)"
WALL_BROWN = "rgb(45.489502%, 36.862183%, 23.921204%)"
FLOOR_FILL = "rgb(94.117737%, 94.117737%, 92.547607%)"


def svg_paths(svg: str):
    body = svg[svg.find("</defs>"):]
    for raw in PATH_RE.findall(body):
        at = dict(ATTR_RE.findall(raw))
        m = [float(v) for v in re.findall(r"-?[\d.]+", at.get("transform", "matrix(1,0,0,1,0,0)"))]
        toks = re.findall(r"[MLCZ]|-?[\d.]+", at.get("d", ""))
        rings, cur, cmd, i = [], [], None, 0
        while i < len(toks):
            t = toks[i]
            if t in "MLCZ":
                cmd = t
                i += 1
                if t in "MZ" and cur:
                    rings.append(cur)
                    cur = []
                continue
            if cmd in ("M", "L"):
                X, Y = float(toks[i]), float(toks[i + 1])
                i += 2
            else:  # C: keep the end point
                X, Y = float(toks[i + 4]), float(toks[i + 5])
                i += 6
            cur.append((m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]))
        if cur:
            rings.append(cur)
        fill = at.get("fill", "none")
        yield ("F", fill) if fill != "none" else ("S", at.get("stroke")), rings


def fit_scale(pairs):
    """px = a + s*x, py = b - s*y, least squares over (x, y, px, py)."""
    n = len(pairs)
    sx = sum(p[0] for p in pairs)
    sy = sum(p[1] for p in pairs)
    spx = sum(p[2] for p in pairs)
    spy = sum(p[3] for p in pairs)
    sxx = sum(p[0] * p[0] + p[1] * p[1] for p in pairs)
    sxp = sum(p[0] * p[2] - p[1] * p[3] for p in pairs)
    # minimise sum (a + s x - px)^2 + (b - s y - py)^2
    s = (sxp - (sx * spx - sy * spy) / n) / (sxx - (sx * sx + sy * sy) / n)
    a = (spx - s * sx) / n
    b = (spy + s * sy) / n
    res = [math.hypot(a + s * x - px, b - s * y - py) / s for x, y, px, py in pairs]
    return a, b, s, res


def sheet_extract(pdf: Path, data, lo, hi, x0, y0, walls, rooms, shafts):
    with tempfile.TemporaryDirectory() as tmp:
        words_path = Path(tmp) / "w.html"
        svg_path = Path(tmp) / "s.svg"
        subprocess.run(["pdftotext", "-bbox", str(pdf), str(words_path)], check=True)
        subprocess.run(["pdftocairo", "-svg", str(pdf), str(svg_path)], check=True)
        words = WORD_RE.findall(words_path.read_text())
        svg = svg_path.read_text()

    # 1. Scale from the 18 area labels (same text, same place in DWG and sheet).
    dwg_area = {}
    for t in data["texts"]:
        tx = (t.get("text") or "").strip()
        p = t["points"][0]
        if lo < p[0] < hi and 50000 < p[1] < 50060 and tx.startswith("A:"):
            dwg_area[tx] = (p[0] - x0, p[1] - y0)
    pairs = []
    for xa, ya, xb, yb, w in words:
        if w in dwg_area:
            x, y = dwg_area[w]
            pairs.append((x, y, (float(xa) + float(xb)) / 2, (float(ya) + float(yb)) / 2))
    a, b, s, text_res = fit_scale(pairs)

    def to_local(px, py):  # sheet pt -> text frame metres
        return (px - a) / s, (b - py) / s

    paths = list(svg_paths(svg))

    # 2. Translation of the drawn geometry from the two 0.70 m shaft squares.
    #    In the sheet the geometry sits (-0.93, +0.18) m off the labels;
    #    the snapshot keeps labels and geometry in one frame.
    squares = []
    for (kind, color), rings in paths:
        if kind != "S" or color != BLACK:
            continue
        for r in rings:
            L = [to_local(*q) for q in r]
            rx0, ry0, rx1, ry1 = rect_of(L)
            if 0.6 < rx1 - rx0 < 0.8 and 0.6 < ry1 - ry0 < 0.8:
                squares.append(((rx0 + rx1) / 2, (ry0 + ry1) / 2))
    ctrl = []
    for cx, cy in shafts:
        best = min(squares, key=lambda q: math.hypot(q[0] - cx + 0.93, q[1] - cy - 0.18))
        ctrl.append({"dwg": [round(cx, 3), round(cy, 3)], "sheet": [round(best[0], 3), round(best[1], 3)]})
    DX = sum(c["sheet"][0] - c["dwg"][0] for c in ctrl) / len(ctrl)
    DY = sum(c["sheet"][1] - c["dwg"][1] for c in ctrl) / len(ctrl)
    for c in ctrl:
        c["residualCm"] = round(100 * math.hypot(c["sheet"][0] - DX - c["dwg"][0], c["sheet"][1] - DY - c["dwg"][1]), 2)

    def geo(px, py):  # sheet pt -> DWG local metres (geometry frame)
        lx, ly = to_local(px, py)
        return lx - DX, ly - DY

    # 3. Independent check: printed floor fill of each local vs its area polygon.
    room_acc = {r["id"]: [0.0, 0.0, 0.0] for r in rooms}
    for (kind, color), rings in paths:
        if kind != "F" or color != FLOOR_FILL:
            continue
        for r in rings:
            L = [geo(*q) for q in r]
            if len(L) < 3:
                continue
            area = 0.0
            cx = cy = 0.0
            for i in range(len(L)):
                x1, y1 = L[i]
                x2, y2 = L[(i + 1) % len(L)]
                c = x1 * y2 - x2 * y1
                area += c
                cx += (x1 + x2) * c
                cy += (y1 + y2) * c
            if abs(area) < 1e-6:
                continue
            cx /= 3 * area
            cy /= 3 * area
            for rm in rooms:
                if point_in_ring(cx, cy, rm["polygon"]):
                    acc = room_acc[rm["id"]]
                    acc[0] += abs(area) / 2
                    acc[1] += cx * abs(area) / 2
                    acc[2] += cy * abs(area) / 2
                    break
    room_check = []
    for rm in rooms:
        A, sx_, sy_ = room_acc[rm["id"]]
        poly = rm["polygon"]
        pa = shoelace([(p[0], p[1], 0) for p in poly])
        pcx = pcy = 0.0
        ring = poly + [poly[0]]
        sa = 0.0
        for i in range(len(poly)):
            c = ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
            sa += c
            pcx += (ring[i][0] + ring[i + 1][0]) * c
            pcy += (ring[i][1] + ring[i + 1][1]) * c
        pcx /= 3 * sa
        pcy /= 3 * sa
        if A > 0:
            room_check.append({
                "id": rm["id"],
                "sheetArea": round(A, 2),
                "polygonArea": round(pa, 2),
                "centroidCm": round(100 * math.hypot(sx_ / A - pcx, sy_ / A - pcy), 1),
            })

    # 4. Columns: solid black fills of about 0.45 x 0.50 m.
    pieces = []
    for (kind, color), rings in paths:
        if kind != "F" or color != BLACK:
            continue
        for r in rings:
            L = [geo(*q) for q in r]
            if len(L) < 3:
                continue
            bx = rect_of(L)
            if -3 < bx[0] and bx[2] < 31 and -3 < bx[1] and bx[3] < 48 and bx[2] - bx[0] < 1.2 and bx[3] - bx[1] < 1.2:
                pieces.append([*bx, shoelace([(p[0], p[1], 0) for p in L])])
    clusters = []
    for p in pieces:
        hit = None
        for c in clusters:
            if p[0] <= c[2] + 0.005 and p[2] >= c[0] - 0.005 and p[1] <= c[3] + 0.005 and p[3] >= c[1] - 0.005:
                hit = c
                break
        if hit:
            hit[0], hit[1] = min(hit[0], p[0]), min(hit[1], p[1])
            hit[2], hit[3] = max(hit[2], p[2]), max(hit[3], p[3])
            hit[4] += p[4]
        else:
            clusters.append(list(p))
    columns = []
    seen = set()
    for c in clusters:
        w, h = c[2] - c[0], c[3] - c[1]
        if 0.3 < w < 1.1 and 0.3 < h < 0.7 and c[4] > 0.8 * w * h:
            key = (round((c[0] + c[2]) / 2, 2), round((c[1] + c[3]) / 2, 2))
            if key in seen:
                continue
            seen.add(key)
            columns.append([round(c[0], 3), round(c[1], 3), round(c[2], 3), round(c[3], 3)])
    columns.sort(key=lambda c: (c[1], c[0]))

    # 5. Wall hatches that no snapshot wall covers (the stair box).
    loose = []
    brown = []
    for (kind, color), rings in paths:
        if kind != "F" or color != WALL_BROWN:
            continue
        for r in rings:
            L = [geo(*q) for q in r]
            if len(L) < 3:
                continue
            bx = rect_of(L)
            cx, cy = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2
            if not (-1 < cx < 29 and -1 < cy < 46):
                continue
            brown.append(L)
            if min(ring_dist(cx, cy, w) for w in walls) > 0.06:
                loose.append(list(bx))
    extra = []
    for p in loose:
        hit = None
        for c in extra:
            if p[0] <= c[2] + 0.02 and p[2] >= c[0] - 0.02 and p[1] <= c[3] + 0.02 and p[3] >= c[1] - 0.02:
                hit = c
                break
        if hit:
            hit[0], hit[1] = min(hit[0], p[0]), min(hit[1], p[1])
            hit[2], hit[3] = max(hit[2], p[2]), max(hit[3], p[3])
        else:
            extra.append(list(p))
    extra_walls = []
    for c in extra:
        w, h = c[2] - c[0], c[3] - c[1]
        if max(w, h) > 1.0 and 0.08 < min(w, h) < 0.4:
            extra_walls.append([[round(c[0], 3), round(c[1], 3)], [round(c[2], 3), round(c[1], 3)],
                                [round(c[2], 3), round(c[3], 3)], [round(c[0], 3), round(c[3], 3)]])

    reg = {
        "sheet": pdf.name,
        "note": "px = a + s*(x + dx), py = b - s*(y + dy) in sheet points (y down). Scale from the 18 area labels; dx, dy from the two 0.70 m shaft squares (SHUT DE BASURA).",
        "a": round(a, 4), "b": round(b, 4), "s": round(s, 5),
        "dx": round(DX, 4), "dy": round(DY, 4),
        "labelResidualCm": round(100 * max(text_res), 2),
        "control": ctrl,
        "roomCheck": room_check,
    }
    return reg, columns, extra_walls, brown


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: extract-nivel1.py SNAPSHOT.json")
    src = Path(sys.argv[1])
    data = load(src)

    n1_lo, n1_hi = window("N1")
    n1 = polys(data, "A-MUROS", n1_lo, n1_hi)
    x0, y0, x1, y1 = bbox(n1)
    width = x1 - x0
    depth = y1 - y0

    n2 = polys(data, "A-MUROS", *window("N2"))
    nx0, ny0, nx1, ny1 = bbox(n2)

    walls = []
    wall_layers = {}
    seen = set()
    for layer in SOLID_LAYERS:
        for e in polys(data, layer, n1_lo, n1_hi):
            ring = clean_ring(local_ring(e["points"], x0, y0))
            if len(ring) < 3 or shoelace([(a, b, 0) for a, b in ring]) <= 0.002:
                continue
            key = ring_key(ring)
            if key in seen:
                continue
            seen.add(key)
            walls.append(ring)
            wall_layers[layer] = wall_layers.get(layer, 0) + 1
    amuros_walls = [w for w in walls[: wall_layers.get("A-MUROS", 0)]]
    shafts = []
    for ring in amuros_walls:
        rx0, ry0, rx1, ry1 = rect_of(ring)
        if 0.6 < rx1 - rx0 < 0.8 and 0.6 < ry1 - ry0 < 0.8:
            shafts.append(((rx0 + rx1) / 2, (ry0 + ry1) / 2))

    # Room polygons + labels
    labels = []
    areas = []
    for t in data["texts"]:
        tx = (t.get("text") or "").replace("\n", " ").strip()
        pt = t["points"][0]
        if not (n1_lo < pt[0] < n1_hi and 50005 < pt[1] < 50056):
            continue
        lx, ly = pt[0] - x0, pt[1] - y0
        if tx.startswith("LOCAL "):
            labels.append({"id": tx.split()[1], "x": round(lx, 2), "y": round(ly, 2), "agro": False})
        elif tx.startswith("A:") and "m" in tx:
            num = tx.split("A:")[1].split("m")[0].replace(",", ".")
            areas.append({"area": float(num), "x": lx, "y": ly})
        elif tx == "AGROPECUARIA":
            # mark nearest local later
            labels.append({"id": "_agro", "x": round(lx, 2), "y": round(ly, 2)})

    rooms = []
    for e in polys(data, "PS-ARQ-ÁREAS NO IMPRIME", n1_lo, n1_hi):
        ring = local_ring(e["points"], x0, y0)
        if len(ring) < 3:
            continue
        a = shoelace([(p[0] + x0, p[1] + y0, 0) for p in ring])
        if a < 8:
            continue
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        lab = nearest_label(cx, cy, [L for L in labels if not L["id"].startswith("_")])
        # area text nearest the centroid
        best_a, bd = None, 1e9
        for ar in areas:
            d = (ar["x"] - cx) ** 2 + (ar["y"] - cy) ** 2
            if d < bd:
                best_a, bd = ar, d
        rooms.append(
            {
                "id": lab["id"] if lab else "?",
                "area": round(best_a["area"], 2) if best_a else round(a, 2),
                "measured": round(a, 2),
                "label": [round(cx, 2), round(cy, 2)],
                "polygon": ring,
            }
        )
    agro_pts = [(L["x"], L["y"]) for L in labels if L["id"] == "_agro"]
    for r in rooms:
        r["agro"] = any((r["label"][0] - ax) ** 2 + (r["label"][1] - ay) ** 2 < 16 for ax, ay in agro_pts)
    rooms.sort(key=lambda r: r["id"])

    fronts, partitions, doors, leaves = classify_fronts(data, n1_lo, n1_hi, x0, y0, depth)

    registration, columns, sheet_walls = None, [], []
    if len(sys.argv) > 2:
        rect_ring = lambda f: [[f["x0"], f["y0"]], [f["x1"], f["y0"]], [f["x1"], f["y1"]], [f["x0"], f["y1"]]]
        known = walls + [rect_ring(f) for f in fronts + partitions]
        registration, columns, sheet_walls, brown = sheet_extract(
            Path(sys.argv[2]), data, n1_lo, n1_hi, x0, y0, known, rooms, shafts
        )
        for ring in sheet_walls:
            walls.append(ring)
        wall_layers["AR_02 (hatch)"] = len(sheet_walls)
        # Door-layer rectangles the sheet hatches as wall are masonry, not glass.
        promoted = 0
        for group in (fronts, partitions):
            for f in list(group):
                if f.get("edge"):
                    continue
                n = 9
                hits = 0
                for i in range(n):
                    t = (i + 0.5) / n
                    if f["axis"] == "x":
                        px, py = f["x0"] + t * (f["x1"] - f["x0"]), (f["y0"] + f["y1"]) / 2
                    else:
                        px, py = (f["x0"] + f["x1"]) / 2, f["y0"] + t * (f["y1"] - f["y0"])
                    if any(point_in_ring(px, py, L) for L in brown):
                        hits += 1
                if hits >= 6:
                    group.remove(f)
                    walls.append(rect_ring(f))
                    promoted += 1
        wall_layers["PS-ARQ-PUERTAS (hatched)"] = promoted
    else:
        print("warning: no sheet PDF given; columns and stair walls are left out")

    # Slab outline: the N1 area polyline (X-AREAS); excludes the open corner west of 101.
    slab = None
    for e in data["entities"]:
        if e.get("layer") != "X-AREAS" or e.get("kind") != "polyline":
            continue
        pts = e["points"]
        cx = sum(p[0] for p in pts) / len(pts)
        if n1_lo < cx < n1_hi and len(pts) > 10:
            slab = clean_ring(local_ring(pts, x0, y0))
            break

    def door_on(plan: str) -> dict:
        lo, hi = window(plan)
        px0, py0, px1, py1 = bbox(polys(data, "A-MUROS", lo, hi))
        # door header is the wide, thin PS-ARQ-PUERTAS polyline near the north edge
        best = None
        for e in polys(data, "PS-ARQ-PUERTAS", lo, hi):
            xs = [p[0] for p in e["points"]]
            ys = [p[1] for p in e["points"]]
            w, h = max(xs) - min(xs), max(ys) - min(ys)
            if w > 2.5 and h < 0.4 and max(ys) > py1 - 6:
                rel = min(xs) - px0
                best = {
                    "x0": round(rel, 3),
                    "x1": round(max(xs) - px0, 3),
                    "width": round(w, 3),
                    "mid": round((min(xs) + max(xs)) / 2 - px0, 3),
                    "planY": round(min(ys) - py0, 3),
                }
        if not best:
            raise SystemExit(f"no door on {plan}")
        return best

    s3, s2, s1 = door_on("S3"), door_on("S2"), door_on("S1")
    # N1 and the basements share the same outer width; offsets are from each plan's own min X.
    gates = [
        {**s3, "id": "S3", "sill": -9.0, "head": -3.5},
        {**s2, "id": "S2", "sill": -6.0, "head": -3.35},
        {**s1, "id": "S1", "sill": -3.0, "head": -0.45, "ramp": True},
    ]
    run_32 = s2["mid"] - s3["mid"]
    run_21 = s1["mid"] - s2["mid"]
    grade_32 = 3.0 / run_32
    grade_21 = 3.0 / run_21

    # Rear arcade bays: wide thin door-layer bars on the N1 north edge.
    bays = []
    for e in polys(data, "PS-ARQ-PUERTAS", n1_lo, n1_hi):
        xs = [p[0] - x0 for p in e["points"]]
        ys = [p[1] - y0 for p in e["points"]]
        w, h = max(xs) - min(xs), max(ys) - min(ys)
        if w > 1.8 and h < 0.35 and min(ys) > depth - 6:
            bays.append({"x0": round(min(xs), 3), "x1": round(max(xs), 3), "y": round(min(ys), 3)})
    bays.sort(key=lambda b: b["x0"])
    for b in bays:
        b["kind"] = "door" if (b["x1"] - b["x0"]) < 2.8 else "arch"

    # Park-front openings: gaps in A-MUROS along y≈0.
    south = []
    for ring in walls:
        ys = [p[1] for p in ring]
        xs = [p[0] for p in ring]
        if min(ys) < 0.25:
            south.append((min(xs), max(xs)))
    south.sort()
    merged = []
    for a, b in south:
        if not merged or a > merged[-1][1] + 0.08:
            merged.append([a, b])
        else:
            merged[-1][1] = max(merged[-1][1], b)
    park = []
    # The park front starts at the west wall of 101; west of it the plan is open ground.
    cur = merged[0][1] if merged else 0.0
    for a, b in merged[1:]:
        if a - cur > 0.6:
            park.append({"x0": round(cur, 3), "x1": round(a, 3), "width": round(a - cur, 3)})
        cur = max(cur, b)
    # The central pedestrian door is the ~2.3 m opening; ~1.1 m gaps are the arched
    # windows of the elevation (AR_06); the wide ones are shop fronts.
    for op in park:
        w = op["width"]
        op["kind"] = "entry" if 1.8 < w < 3.2 else ("window" if w < 1.6 else "store")

    # Lot polygon (the copy drawn beside the plans, area 910.57).
    prop_area = None
    for e in data["entities"]:
        if e.get("layer") != "C-PROP-LINE" or e.get("kind") != "polyline":
            continue
        pts = e["points"]
        if not pts or abs(min(p[0] for p in pts) - 29956) > 8:
            continue
        prop_area = round(shoelace(pts), 2)
        break

    area_poly = None
    for e in data["entities"]:
        if e.get("layer") != "X-AREAS" or e.get("kind") != "polyline":
            continue
        pts = e["points"]
        cx = sum(p[0] for p in pts) / len(pts)
        if n1_lo < cx < n1_hi and len(pts) > 10:
            area_poly = {
                "area": round(shoelace(pts), 2),
                "width": round(max(p[0] for p in pts) - min(p[0] for p in pts), 2),
                "depth": round(max(p[1] for p in pts) - min(p[1] for p in pts), 2),
            }
            break

    geom = {
        "units": "m",
        "note": "Local frame: origin at the minimum corner of Nivel 1 A-MUROS. +x toward the high end of the rear street (sheet right). +y toward the rear street (sheet top). N+0.00 is the architectural datum, not survey Z.",
        "origin": {"x": round(x0, 3), "y": round(y0, 3)},
        "footprint": {
            "width": round(width, 3),
            "depth": round(depth, 3),
            "wallCount": len(walls),
        },
        "upperFloorsN2": {
            "width": round(nx1 - nx0, 3),
            "depth": round(ny1 - ny0, 3),
        },
        "lot": {
            "propPolygonM2": prop_area,
            "additionM2": 59.97,
            "statedSumM2": round((prop_area or 910.57) + 59.97, 2),
            "n1AreaPolyline": area_poly,
        },
        "levels": {"n0": 0, "slab": 4.2, "slabThickness": 0.32, "soffit": 3.88},
        "walls": walls,
        "wallLayers": wall_layers,
        "fronts": fronts,
        "partitions": partitions,
        "doors": doors,
        "leaves": leaves,
        "columns": columns,
        "slab": slab,
        "rooms": rooms,
        "parkOpenings": park,
        "rearBays": bays,
        "gates": gates,
        "rearGrade": {
            "s3ToS2": round(grade_32, 4),
            "s2ToS1": round(grade_21, 4),
            "runS3S2": round(run_32, 3),
            "runS2S1": round(run_21, 3),
            "method": "Piecewise straight profile through the three door centres at their sills. Extended past S1 with the S2–S1 grade, and held at N−9 from the low corner to S3.",
        },
        "landmarks": {
            # Sheet positions in the geometry frame (labels shifted by the sheet offset).
            "plazoleta": [15.29, 21.23],
            "escalera": [13.65, 28.9],
            "ascensores": [18.1, 28.9],
            "fuente": [16.34, 23.47],
        },
        "registration": registration,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(geom, separators=(",", ":")))
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
    print(f"N1 walls {len(walls)} {wall_layers}  footprint {width:.2f} x {depth:.2f}")
    print(f"fronts {len(fronts)} partitions {len(partitions)} doors {len(doors)} leaves {len(leaves)} columns {len(columns)}")
    if registration:
        print(f"registration s={registration['s']} dx={registration['dx']} dy={registration['dy']} labels<= {registration['labelResidualCm']} cm")
        for c in registration["control"]:
            print(f"  control {c['dwg']} -> {c['residualCm']} cm")
        worst = max(registration["roomCheck"], key=lambda r: r["centroidCm"])
        print(f"  rooms checked {len(registration['roomCheck'])}, worst centroid {worst['id']} {worst['centroidCm']} cm")
    print(f"N2 footprint {nx1-nx0:.2f} x {ny1-ny0:.2f}")
    print(f"rooms {len(rooms)} lot {prop_area} area-poly {area_poly}")
    print(f"grade S3-S2 {grade_32:.1%} over {run_32:.2f} m; S2-S1 {grade_21:.1%} over {run_21:.2f} m")
    for g in gates:
        print(f"  {g['id']} x {g['x0']:.2f}-{g['x1']:.2f} mid {g['mid']:.2f}")
    print("bays", [(b['kind'], round(b['x1']-b['x0'],2)) for b in bays])
    print("park", [(o['kind'], o['width']) for o in park])


if __name__ == "__main__":
    main()
