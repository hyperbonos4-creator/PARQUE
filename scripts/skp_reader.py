"""Minimal reader for the SketchUp 2021+ model.dat (tagged TLV) container.
Reverse-engineered here: tag u16 + length u32 + payload, nested. Extracts layers, materials,
component definitions with vertices / edges / faces / instances."""
import struct, sys, json
from collections import defaultdict
sys.setrecursionlimit(100000)
import zipfile, io, os
_SKP = os.environ.get('SKP', '/workspace/parque-skp/parque.skp')
_raw = open(_SKP, 'rb').read()
D = zipfile.ZipFile(io.BytesIO(_raw[_raw.find(b'PK\x03\x04'):])).read('model.dat')

def seq(a, b):
    out = []; p = a
    while p < b:
        if p + 6 > b: return None
        t, n = struct.unpack_from('<HI', D, p)
        if p + 6 + n > b: return None
        out.append((t, p + 6, p + 6 + n)); p += 6 + n
    return out

def kids(s, e):
    return seq(s, e) or []

def first(s, e, tag):
    for t, a, b in kids(s, e):
        if t == tag: return a, b
    return None

def all_(s, e, tag):
    return [(a, b) for t, a, b in kids(s, e) if t == tag]

def entid(s, e):
    """id bytes of an entity: 0x5dc -> 0x5de payload (directly or under 0x7d0)."""
    f = first(s, e, 0x5dc) or (first(*first(s, e, 0x7d0), 0x5dc) if first(s, e, 0x7d0) else None)
    if not f: return None
    g = first(*f, 0x5de)
    return D[g[0]:g[1]] if g else None

def drawprops(s, e):
    f = first(s, e, 0x7d0)
    if not f: return None, None
    m = first(*f, 0x7d1); l = first(*f, 0x7d2)
    return (D[m[0]:m[1]] if m else None), (D[l[0]:l[1]] if l else None)

def dbl(a, n): return struct.unpack_from('<%dd' % n, D, a)
def text(ab): return D[ab[0]:ab[1]].decode('utf-8', 'replace')

top = seq(0, len(D))[0]
root = {t: (a, b) for t, a, b in kids(top[1], top[2])}

# ---- layers (0x1f8 -> 0x3a98 -> ... 0x3c8c entries, name 0x3c8d)
layers = {}
def scan(s, e, tag, fn, depth=0):
    for t, a, b in kids(s, e):
        if t == tag: fn(a, b)
        elif depth < 6: scan(a, b, tag, fn, depth + 1)
def lay(a, b):
    i = entid(a, b); n = first(a, b, 0x3c8d)
    if n: layers[i] = text(n)
scan(*root[0x1f8], 0x3c8c, lay)
# ---- materials (0x1f7 -> 0x32c8 entries, name 0x32cc)
mats = {}
def mat(a, b):
    i = entid(a, b); n = first(a, b, 0x32cc)
    if n: mats[i] = text(n)
scan(*root[0x1f7], 0x32c8, mat)
scan(*root[0x1f8], 0x32c8, mat)

def entities(s, e):
    """Parse a 0x1388 container."""
    out = {'verts': {}, 'edges': [], 'faces': [], 'inst': []}
    v = first(s, e, 0x1389)
    if v:
        for a, b in all_(*v, 0x9c4):
            i = entid(a, b); p = first(a, b, 0x9c5)
            if p and p[1] - p[0] == 24: out['verts'][i] = dbl(p[0], 3)
    ed = first(s, e, 0x138a)
    edges_by_id = {}
    if ed:
        for a, b in all_(*ed, 0xbb8):
            i = entid(a, b); m, l = drawprops(a, b)
            v0 = first(a, b, 0xbb9); v1 = first(a, b, 0xbba)
            rec = (D[v0[0]:v0[1]], D[v1[0]:v1[1]], l)
            out['edges'].append(rec); edges_by_id[i] = rec
    fa = first(s, e, 0x138b)
    if fa:
        for a, b in all_(*fa, 0xdac):
            m, l = drawprops(a, b)
            pl = first(a, b, 0xdad)
            loops = []
            lp = first(a, b, 0xdae)
            if lp:
                for la, lb in all_(*lp, 0x1194):
                    uses = []
                    for ua, ub in (all_(*first(la, lb, 0x1195), 0xfa0) if first(la, lb, 0x1195) else []):
                        er = first(ua, ub, 0xfa1); rv = first(ua, ub, 0xfa2)
                        uses.append((D[er[0]:er[1]], D[rv[0]] if rv else 0))
                    loops.append(uses)
            out['faces'].append({'mat': m, 'layer': l, 'plane': dbl(pl[0], 4) if pl and pl[1]-pl[0] == 32 else None, 'loops': loops})
    ins = first(s, e, 0x138c)
    if ins:
        for a, b in all_(*ins, 0x1964):
            m, l = drawprops(a, b)
            tr = first(a, b, 0x1966); df = first(a, b, 0x1967)
            out['inst'].append({'layer': l, 'mat': m, 'xf': dbl(tr[0], 13) if tr and tr[1]-tr[0] == 104 else None,
                                'def': D[df[0]:df[1]] if df else None, 'raw1967': D[df[0]:df[1]] if df else None})
    out['edges_by_id'] = edges_by_id
    return out

defs = {}
g = root[0x1f9]
def walkdefs(s, e, depth=0):
    for t, a, b in kids(s, e):
        if t == 0x157c:
            ent = first(a, b, 0x1388)
            name = first(a, b, 0x157e)
            guid = first(a, b, 0x157d)
            did = entid(*ent) if ent else None
            defs[did] = {'name': text(name) if name else '', 'guid': D[guid[0]:guid[1]] if guid else None, 'ent': ent}
        elif depth < 4: walkdefs(a, b, depth + 1)
walkdefs(*g)
rootent = first(*root[0x1f6], 0x1388)

IN = 0.0254
def mul(A, B):
    # A,B: (R 3x3 as column vectors list of 9: x-axis, y-axis, z-axis), t
    Ra, ta = A; Rb, tb = B
    def ap(R, v): return (R[0]*v[0] + R[3]*v[1] + R[6]*v[2], R[1]*v[0] + R[4]*v[1] + R[7]*v[2], R[2]*v[0] + R[5]*v[1] + R[8]*v[2])
    cols = [ap(Ra, Rb[0:3]), ap(Ra, Rb[3:6]), ap(Ra, Rb[6:9])]
    R = cols[0] + cols[1] + cols[2]
    t = tuple(x + y for x, y in zip(ap(Ra, tb), ta))
    return R, t
def apply(X, v):
    R, t = X
    return (R[0]*v[0] + R[3]*v[1] + R[6]*v[2] + t[0], R[1]*v[0] + R[4]*v[1] + R[7]*v[2] + t[1], R[2]*v[0] + R[5]*v[1] + R[8]*v[2] + t[2])
I = ((1,0,0,0,1,0,0,0,1), (0,0,0))
_cache = {}
def ents_of(did):
    if did not in _cache:
        dd = defs.get(did)
        _cache[did] = entities(*dd['ent']) if dd and dd['ent'] else None
    return _cache[did]

def flatten(cb, ent=None, X=I, path=(), layer=None, depth=0):
    if ent is None: ent = entities(*rootent)
    cb(ent, X, path, layer)
    for ins in ent['inst']:
        if not ins['xf']: continue
        xf = ins['xf']
        sc = xf[12] if xf[12] else 1.0
        Y = mul(X, (xf[0:9], tuple(c / sc for c in xf[9:12])))
        sub = ents_of(ins['def'])
        if sub is None: continue
        lname = layers.get(ins['layer'], layer)
        flatten(cb, sub, Y, path + (defs[ins['def']]['name'],), lname if lname and lname != 'Layer0' else layer, depth + 1)
