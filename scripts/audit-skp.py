"""SketchUp audit (parque.skp, SketchUp 2021 container): reads the file with the reverse-
engineered TLV reader (scripts/skp_reader.py, no SDK needed), takes the 3D 'piso 1' group
(the N1 massing) and writes derived numbers only to src/data/skp.audit.json.
Usage: SKP=/path/parque.skp python scripts/audit-skp.py   (the .skp is NOT in the repo)."""
import json, os, sys
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(__file__))
from skp_reader import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
G = json.load(open(os.path.join(HERE, '../src/data/nivel1.geometry.json')))

def loops_world(ent, f, X):
    out = []
    for uses in f['loops']:
        pts = []
        for eid, rev in uses:
            e = ent['edges_by_id'].get(eid)
            if not e: break
            p = ent['verts'].get(e[1] if rev else e[0])
            if p is None: break
            pts.append(tuple(c * IN for c in apply(X, p)))
        if len(pts) >= 3: out.append(np.array(pts))
    return out

r = entities(*rootent)
levels = []
p1 = None
for idx, ins in enumerate(r['inst']):
    nm = defs[ins['def']]['name']; t = [c * IN for c in ins['xf'][9:12]]
    if nm.startswith('piso') and t[2] > 5: levels.append((round(t[2], 3), nm))
    if nm == 'piso 1' and t[2] > 5: p1 = (ins, t)
levels.sort()
ins, O = p1
faces = []
def cb(ent, X, path, layer):
    for f in ent['faces']:
        for L in [loops_world(ent, f, X)]:
            if L: faces.append([lp - np.array(O) for lp in L])
xf = ins['xf']
flatten(cb, ents_of(ins['def']), (xf[0:9], tuple(xf[9:12])), ('piso 1',))
def normal(P):
    n = np.zeros(3)
    for i in range(len(P)): n += np.cross(P[i], P[(i + 1) % len(P)])
    return n / (np.linalg.norm(n) or 1)
tops = []; heights = {}
front = []
for L in faces:
    n = normal(L[0])
    if abs(n[2]) > 0.99 and 3.9 < L[0][0][2] < 4.1: tops.append(Polygon(L[0][:, :2]).buffer(0))
    if abs(n[2]) < 0.01:
        z = round(float(L[0][:, 2].max()), 3); heights[z] = heights.get(z, 0) + 1
        if abs(n[1]) > 0.9 and L[0][:, 1].max() < 0.2: front.append([round(float(L[0][:, 0].min()), 3), round(float(L[0][:, 0].max()), 3)])
T = unary_union(tops)
U = unary_union([Polygon(w).buffer(0) for w in G['walls']])
missing = []
for w in G['walls']:
    P = Polygon(w).buffer(0)
    cov = P.intersection(T).area / P.area
    if cov < 0.95: missing.append({'bbox': [round(v, 3) for v in P.bounds], 'covered': round(cov, 2)})
piers = sorted({tuple(p) for p in front})
out = {
    'source': 'parque.skp (SketchUp 21.1.279, saved 2026-12-02 13:36 UTC-5; imports ARQ_EDIFICIO PARQUE 26-06-26.dwg)',
    'levelsZ': [[round(z - levels[0][0], 3), n] for z, n in levels],
    'n1FloorToFloor': round(levels[1][0] - levels[0][0], 3),
    'n1WallHeights': {str(k): v for k, v in sorted(heights.items())},
    'wallArea': {'dwg': round(U.area, 2), 'skpTops': round(T.area, 2), 'overlap': round(U.intersection(T).area, 2)},
    'dwgWallsNotInSkp': missing,
    'frontPiers': [list(p) for p in piers],
    'toiletPartitionHeight': 3.0,
    'materialsOnFaces': 'none (all faces default white)',
    'registration': 'identity: SKP piso 1 local frame = nivel1.geometry.json frame (origin 607.52, 5.81, 9.20 m in the SKP)',
}
json.dump(out, open(os.path.join(HERE, '../src/data/skp.audit.json'), 'w'), indent=1)
print(json.dumps({k: out[k] for k in ('levelsZ', 'n1FloorToFloor', 'n1WallHeights', 'wallArea', 'frontPiers')}))
