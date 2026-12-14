#!/usr/bin/env python3
"""Check the modelled Nivel 1 columns against the structural block in the DWG.

    dwg2dxf -y -o parque.dxf "ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg"   # LibreDWG (git master)
    python3 scripts/check-columns-dwg.py parque.dxf

The DWG holds the structural engineer's columns as the block "columnas" (layer 30_COLUMNA,
hatch 40_HS_COL), inserted once per floor on layer "X- PROYECCION 1". The JSON snapshot only
keeps the insert points, not the block geometry, so this reads the converted DXF.
Needs ezdxf and numpy.
"""
import json
import os
import sys

import ezdxf
import numpy as np
from ezdxf import recover

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = np.array([30260.778, 50008.594])  # Nivel 1 local origin (scripts/extract-nivel1.py)

doc, _ = recover.readfile(sys.argv[1])
block = doc.blocks.get("columnas")
rects = []
for e in block.query("LWPOLYLINE"):
    if e.dxf.layer != "30_COLUMNA":
        continue
    p = np.array([(x, y) for x, y, *_ in e.get_points()])
    rects.append([*p.min(0), *p.max(0)])
rects = np.array(rects)
mine = np.array(json.load(open(os.path.join(ROOT, "src", "data", "nivel1.geometry.json")))["columns"])
mc = np.c_[(mine[:, 0] + mine[:, 2]) / 2, (mine[:, 1] + mine[:, 3]) / 2]

best = None
for ins in doc.modelspace().query("INSERT"):
    if ins.dxf.name != "columnas":
        continue
    off = np.array([ins.dxf.insert.x, ins.dxf.insert.y])
    c = np.c_[(rects[:, 0] + rects[:, 2]) / 2, (rects[:, 1] + rects[:, 3]) / 2] + off - ORIGIN
    d = np.sqrt(((c[:, None] - mc[None]) ** 2).sum(-1)).min(1)
    if best is None or np.median(d) < np.median(best[1]):
        best = (off, d, c)
off, d, c = best
sizes = sorted({(round(r[2] - r[0], 2), round(r[3] - r[1], 2)) for r in rects})
print(f"block 'columnas': {len(rects)} columns, sizes {sizes}")
print(f"modelled: {len(mine)} columns; Nivel 1 insert at {off.round(2).tolist()}")
print(f"centre distance: median {np.median(d) * 1000:.1f} mm, max {d.max() * 1000:.1f} mm")
sys.exit(0 if len(rects) == len(mine) and d.max() < 0.01 else 1)
