# Planta de cada apto con el recorrido BFS (scripts/walk-bfs-p2.ts -> /tmp/bfs-p2.json)
import json, sys
from PIL import Image, ImageDraw
data = json.load(open('/tmp/bfs-p2.json'))
S = 60
for a in data:
    W, Hh = a['nx'], a['ny']
    img = Image.new('RGB', (int(W*a['H']*S), int(Hh*a['H']*S)), 'white')
    d = ImageDraw.Draw(img)
    X0, Y0, H = a['X0'], a['Y0'], a['H']
    T = lambda x, y: ((x - X0) * S, (Y0 + Hh*H - y) * S)
    for j in range(Hh):
        for i in range(W):
            k = j*W+i
            c = None
            if a['comfy'][k]: c = (150, 230, 150)
            elif a['reach'][k]: c = (250, 220, 120)
            elif a['free'][k]: c = (250, 140, 140)
            if c:
                x, y = T(X0 + i*H, Y0 + (j+1)*H)
                d.rectangle([x, y, x + H*S, y + H*S], fill=c)
    import re
    for r in a['rooms']:
        ring = r.get('tile') or r['ring']
        wet = re.search('baño|bano|ropas|cocina', r['name'], re.I)
        d.polygon([T(*q) for q in r['ring']], outline=(120,120,255))
        if wet: d.polygon([T(*q) for q in ring], outline=(0,140,200), width=3)
        cx = sum(q[0] for q in r['ring'])/len(r['ring']); cy = sum(q[1] for q in r['ring'])/len(r['ring'])
        d.text(T(cx, cy), r['name'][:14], fill=(0,0,120))
    for s in a['segs']:
        d.line([T(s[0], s[1]), T(s[2], s[3])], fill=(0,0,0), width=2)
    # 1 m grid ticks
    import math
    for gx in range(math.ceil(X0), int(X0+W*H)+1):
        d.text(T(gx, Y0+0.1), str(gx), fill=(200,0,0))
    for gy in range(math.ceil(Y0), int(Y0+Hh*H)+1):
        d.text(T(X0+0.05, gy), str(gy), fill=(200,0,0))
    img.save('/workspace/PARQUE-entrega/bfs/bfs-%s.png' % a['id'])
print('ok')
