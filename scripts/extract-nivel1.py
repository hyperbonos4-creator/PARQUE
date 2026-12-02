#!/usr/bin/env python3
"""Extract Nivel 1 walls from the Torre Parque DWG snapshot.

The snapshot JSON is not committed. Pass its path:

    python3 scripts/extract-nivel1.py /path/to/TORRE_PARQUE_SNAPSHOT.json

Writes src/data/nivel1.geometry.json (compact, local metres).
"""
from __future__ import annotations

import json
import sys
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
    for e in n1:
        ring = local_ring(e["points"], x0, y0)
        if len(ring) >= 3 and shoelace([(a, b, 0) for a, b in ring]) > 0.002:
            walls.append(ring)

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
    cur = 0.0
    for a, b in merged:
        if a - cur > 0.6:
            park.append({"x0": round(cur, 3), "x1": round(a, 3), "width": round(a - cur, 3)})
        cur = max(cur, b)
    # The central pedestrian door is the ~2.3 m opening; wider gaps are storefronts.
    for op in park:
        op["kind"] = "entry" if 1.8 < op["width"] < 3.2 else "store"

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
            "plazoleta": [14.36, 21.41],
            "escalera": [13.11, 28.65],
            "ascensores": [16.66, 28.83],
        },
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(geom, separators=(",", ":")))
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
    print(f"N1 walls {len(walls)}  footprint {width:.2f} x {depth:.2f}")
    print(f"N2 footprint {nx1-nx0:.2f} x {ny1-ny0:.2f}")
    print(f"rooms {len(rooms)} lot {prop_area} area-poly {area_poly}")
    print(f"grade S3-S2 {grade_32:.1%} over {run_32:.2f} m; S2-S1 {grade_21:.1%} over {run_21:.2f} m")
    for g in gates:
        print(f"  {g['id']} x {g['x0']:.2f}-{g['x1']:.2f} mid {g['mid']:.2f}")
    print("bays", [(b['kind'], round(b['x1']-b['x0'],2)) for b in bays])
    print("park", [(o['kind'], o['width']) for o in park])


if __name__ == "__main__":
    main()
