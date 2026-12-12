
import json, math, collections, unicodedata
import numpy as np
from matplotlib.path import Path
from shapely.geometry import box as sbox, Polygon as SP, Point, LineString
from shapely.ops import unary_union
d=json.load(open('src/data/torre.geometry.json'))
ds=json.load(open('/tmp/ds4.json'))
LV=['N2','N3','N4','N5','N6','N7']
NAME={'hab 1':'Habitación 1','hab 2':'Habitación 2','hab 3':'Habitación 3','hab ppl':'Habitación principal','hab 2 ppl':'Habitación 2 · principal','hab 3 ppl':'Habitación 3 · principal','estudio':'Estudio','cocina':'Cocina','sala':'Sala · comedor','comedor':'Comedor','ropas':'Zona de ropas','balcon':'Balcón','patio':'Patio','baño':'Baño'}
SHIFT=5.456
PARTY={'x0':5.174,'x1':5.324,'yGap0':36.985,'yGap1':37.795}
def r3(v): return round(v+0.0,3)
doors=[]; entries=[]; seen=[]
for lv in LV:
  for e in ds.get(lv,[]):
    h=e['hinge']
    if any(abs(h[0]-q[0])<0.03 and abs(h[1]-q[1])<0.03 for q in seen): continue
    ok=[x for x in e['sc'] if x.get('ok')]
    apt=e['apt']; blk=e['block']; ov=None
    if apt=='204':
      if abs(h[0]-5.306)<0.05 and abs(h[1]-37.795)<0.05: ov={'axis':'x','c0':37.699,'c1':37.819,'s0':r3(10.786-SHIFT),'s1':r3(11.586-SHIFT),'hingeAt':'s0','swing':-1}
      elif abs(h[0]-8.486)<0.05 and abs(h[1]-36.819)<0.05: ov={'axis':'y','c0':8.465,'c1':8.585,'s0':35.999,'s1':36.799,'hingeAt':'s1','swing':1}
      elif abs(h[0]-8.486)<0.05 and abs(h[1]-35.478)<0.05: ov={'axis':'y','c0':8.465,'c1':8.585,'s0':35.499,'s1':36.299,'hingeAt':'s0','swing':1}
      elif abs(h[0]-8.488)<0.05 and abs(h[1]-35.402)<0.05: ov={'axis':'y','c0':8.465,'c1':8.585,'s0':34.479,'s1':35.379,'hingeAt':'s1','swing':1}
    if ov is None:
      if not ok: print('UNRESOLVED', lv, apt, blk, h); continue
      x=ok[0]; ov={k:x[k] for k in ['axis','c0','c1','s0','s1','hingeAt','swing']}
      rr=e['r']
      if ov['s1']-ov['s0']>rr+0.12:
        if ov['hingeAt']=='s1': ov['s0']=r3(ov['s1']-round(rr,2))
        else: ov['s1']=r3(ov['s0']+round(rr,2))
      if ov['c1']-ov['c0']>0.17:
        hc=h[1] if ov['axis']=='x' else h[0]
        ov['c0']=r3(hc-0.06); ov['c1']=r3(hc+0.06)
    seen.append(h)
    rec={'apt':apt,'lv':lv,'dwgHinge':[r3(h[0]),r3(h[1])],**ov}
    (entries if blk in ('*U802','*U803','*U804','*U813','*U865','*U880','*U881') else doors).append(rec)
L=d['levels']['N2']
walls=[w['ring'] for w in L['walls'] if not w.get('railing')]
rails=[w for w in L['walls'] if w.get('railing')]
fix=[[[PARTY['x0'],PARTY['yGap0']],[PARTY['x1'],PARTY['yGap0']],[PARTY['x1'],PARTY['yGap1']],[PARTY['x0'],PARTY['yGap1']]]]
G=0.02
def gapring(q):
  if q['axis']=='x': return [[q['s0'],q['c0']],[q['s1'],q['c0']],[q['s1'],q['c1']],[q['s0'],q['c1']]]
  return [[q['c0'],q['s0']],[q['c1'],q['s0']],[q['c1'],q['s1']],[q['c0'],q['s1']]]
rooms_out={}; boxes={}
apts={a.get('id') or ('2'+str(i+1).zfill(2)):a for i,a in enumerate(L['apartments'])}
for aid in ['205','206','207','208','209','210']:
  a=apts[aid]; ring=a['ring']
  xs=[q[0] for q in ring]; ys=[q[1] for q in ring]
  x0,x1,y0,y1=min(xs)-0.05,max(xs)+0.05,min(ys)-0.05,max(ys)+0.05
  boxes[aid]=dict(x0=r3(min(xs)-0.08),y0=r3(min(ys)-0.08),x1=r3(max(xs)+0.08),y1=r3(max(ys)+0.08))
  nx=int((x1-x0)/G)+1; ny=int((y1-y0)/G)+1
  gx,gy=np.meshgrid(x0+G/2+np.arange(nx)*G, y0+G/2+np.arange(ny)*G)
  pts=np.c_[gx.ravel(),gy.ravel()]
  free=Path(ring).contains_points(pts)
  blk=np.zeros(len(pts),bool)
  cand=[w for w in walls+fix if max(q[0] for q in w)>x0 and min(q[0] for q in w)<x1 and max(q[1] for q in w)>y0 and min(q[1] for q in w)<y1]
  cand+=[gapring(q) for q in doors+entries if q['apt']==aid and q['lv'] in ('N2','N3','N4')]
  for g in L['glazing']+L['windows']: cand.append([[g['x0'],g['y0']],[g['x1'],g['y0']],[g['x1'],g['y1']],[g['x0'],g['y1']]])
  for w in rails: cand.append(w['ring'])
  for w in cand: blk|=Path(w).contains_points(pts)
  ok=(free&~blk).reshape(ny,nx)
  labs=[r for r in L['rooms'] if Path(ring).contains_point((r['x'],r['y'])) and r['name'] in NAME]
  own=-np.ones((ny,nx),int); dq=collections.deque()
  for k,r in enumerate(labs):
    i=int((r['y']-y0)/G); j=int((r['x']-x0)/G); best=None
    for di in range(-15,16):
      for dj in range(-15,16):
        ii,jj=i+di,j+dj
        if 0<=ii<ny and 0<=jj<nx and ok[ii,jj] and own[ii,jj]<0 and (best is None or di*di+dj*dj<best[0]): best=(di*di+dj*dj,ii,jj)
    if best: own[best[1],best[2]]=k; dq.append((best[1],best[2]))
  while dq:
    i,j=dq.popleft()
    for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
      ii,jj=i+di,j+dj
      if 0<=ii<ny and 0<=jj<nx and ok[ii,jj] and own[ii,jj]<0: own[ii,jj]=own[i,j]; dq.append((ii,jj))
  out=[]
  for k,r in enumerate(labs):
    ii,jj=np.nonzero(own==k)
    if len(ii)<30: continue
    rects=[]
    for i in sorted(set(ii)):
      row=np.sort(jj[ii==i]); start=prev=row[0]
      for j in list(row[1:])+[None]:
        if j is not None and j==prev+1: prev=j; continue
        rects.append(sbox(x0+start*G,y0+i*G,x0+(prev+1)*G,y0+(i+1)*G))
        if j is not None: start=prev=j
    poly=unary_union(rects).buffer(0.011,join_style=2).buffer(-0.011,join_style=2)
    if poly.geom_type!='Polygon': poly=max(poly.geoms,key=lambda g:g.area)
    poly=poly.simplify(0.015)
    bx=poly.bounds
    out.append(dict(dwg=r['name'],poly=poly,area=len(ii)*G*G,w=bx[2]-bx[0],l=bx[3]-bx[1]))
  for o in out: o['name']=NAME[o['dwg']]
  bans=[o for o in out if o['dwg']=='baño']
  if len(bans)>=2:
    for o in bans:
      o['name']='Baño social'
      for q in doors:
        if q['apt']!=aid or q['lv']!='N2': continue
        g=SP(gapring(q)).buffer(0.05)
        if not g.intersects(o['poly']): continue
        for oo in out:
          if oo is not o and oo['dwg'].startswith('hab') and g.intersects(oo['poly']): o['name']='Baño principal'
    if all(o['name']=='Baño social' for o in bans): bans[-1]['name']='Baño principal'
  elif len(bans)==1: bans[0]['name']='Baño'
  cnt=collections.Counter(o['name'] for o in out); idx=collections.Counter()
  for o in out:
    if cnt[o['name']]>1: idx[o['name']]+=1; o['name']=o['name']+' '+str(idx[o['name']])
  # espacios con fuga (polígono que se sale por un vano sin bloque de puerta): fuera, el HUD usa el texto del plano
  def leaky(o):
    if o['dwg']=='baño' and o['area']>5.0: return True
    return o['dwg'] not in ('sala','comedor') and max(o['w'],o['l'])>6.0
  dropped=[(aid,o['name'],round(o['w'],2),round(o['l'],2)) for o in out if leaky(o)]
  if dropped: print('DROPPED',dropped)
  out=[o for o in out if not leaky(o)]
  bp=[o for o in out if o['name'].startswith('Baño principal ')]
  if len(bp)==2:
    hp=[r for r in labs if 'ppl' in r['name']]
    if hp:
      bp.sort(key=lambda o: o['poly'].distance(Point(hp[0]['x'],hp[0]['y'])))
      bp[0]['name']='Baño principal'; bp[1]['name']='Baño social'
  rooms_out[aid]=out
def key(n):
  s=unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower()
  return '_'.join(t for t in ''.join(ch if ch.isalnum() else ' ' for ch in s).split())
Lh=['/**',
' * Aptos 204–210 (Piso 2 y sus columnas en P3–P7). Luisa 11-dic-2026: «valida todos y cada uno de los',
' * aptos del 203 hasta el 210 … que queden realmente como lo indica el plano».',
' *',
' * GENERADO por scripts/gen-aptos-p2.py desde src/data/torre.geometry.json (DWG «ARQ_EDIFICIO PARQUE',
' * TORRE PLANEX.dwg», plantas N2–N7: A-MUROS, PS-ARQ-PUERTAS, ventanas, textos de espacios).',
' *  - Puertas: el vano libre que deja A-MUROS junto a cada bloque de puerta (bisagra ±6 cm), de jamba a',
' *    jamba; la hoja abre hacia el lado del arco del plano. Incluye las variantes de P5–P7.',
' *  - Espacios: polígono de cara a cara de muro del N2 (los vanos cierran cada espacio; espacios abiertos',
' *    entre sí, p. ej. cocina–sala, se reparten por recorrido desde el texto del plano).',
' *  - 204 = planta del 203 trasladada 5,456 m al occidente: mismos huecos de A-MUROS (medianera con el 205',
' *    junto al baño principal y muro del baño social recortado) y misma cama de la hab 3.',
' *',
' * Solo datos (sin imports de valor) para que torre.ts y doorOpenings.ts lo usen sin ciclos.',
' */',
'import type { X01Door, X01Room } from "./apto201.ts";','',
'export interface AptP2 { id: string; box: { x0: number; y0: number; x1: number; y1: number }; netArea: number; rooms: X01Room[] }','',
'export const APTS_P2: AptP2[] = [']
lines=Lh; summary={}
for aid,out in rooms_out.items():
  rr=[]
  for o in out:
    poly=o['poly']; ring=[[round(x,3),round(y,3)] for x,y in list(poly.exterior.coords)[:-1]]
    lp=poly.representative_point(); best=None
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
      it=LineString([(lp.x,lp.y),(lp.x+dx*8,lp.y+dy*8)]).intersection(poly.exterior)
      ptsI=[it] if it.geom_type=='Point' else list(getattr(it,'geoms',[]))
      for q in ptsI:
        if q.geom_type!='Point': continue
        dd=math.hypot(q.x-lp.x,q.y-lp.y)
        if dd>0.05 and (best is None or dd<best[0]): best=(dd,q.x,q.y,-dx,-dy)
    sx,sy,snx,sny=(best[1],best[2],best[3],best[4]) if best else (lp.x,lp.y,1,0)
    rr.append('      { key: "%s", name: "%s", dwg: "%s", ring: %s, w: %.2f, l: %.2f, area: %.2f, sign: { x: %.3f, y: %.3f, nx: %d, ny: %d }, label: [%.3f, %.3f] },'%(key(o['name']),o['name'],o['dwg'],json.dumps(ring),o['w'],o['l'],o['area'],sx,sy,snx,sny,lp.x,lp.y))
  net=sum(o['area'] for o in out)
  summary[aid]=dict(net=round(net,2),sheet=apts[aid]['sheetArea'],rooms=[(o['name'],round(o['w'],2),round(o['l'],2),round(o['area'],2)) for o in out])
  lines.append('  { id: "%s", box: %s, netArea: %.2f, rooms: ['%(aid,json.dumps(boxes[aid]).replace('"',''),net))
  lines+=rr; lines.append('  ] },')
lines.append('];'); lines.append('')
def roomname(q):
  if q['lv'] in ('N5','N6','N7') and q['apt'] in ('208','209','210'):
    LL=d['levels'][q['lv']]; cm=(q['c0']+q['c1'])/2; sm=(q['s0']+q['s1'])/2
    pt=(sm,cm+q['swing']*0.6) if q['axis']=='x' else (cm+q['swing']*0.6,sm)
    rs=sorted([r for r in LL['rooms'] if r['name'] in NAME],key=lambda r:math.hypot(r['x']-pt[0],r['y']-pt[1]))
    return NAME[rs[0]['name']] if rs else 'puerta'
  if q['apt']=='204':
    return {'hab1':'Habitación 1','hab2':'Habitación 2'}.get('', None) or roomname204(q)
  cm=(q['c0']+q['c1'])/2; sm=(q['s0']+q['s1'])/2
  for off in (0.45,0.3,0.6,0.8):
    pt=(sm,cm+q['swing']*off) if q['axis']=='x' else (cm+q['swing']*off,sm)
    for o in rooms_out.get(q['apt'],[]):
      if o['poly'].buffer(0.03).contains(Point(pt)): return o['name']
  return 'puerta'
def roomname204(q):
  # 204 = 203 trasladado: mismos nombres que apto203.ts
  cm=(q['c0']+q['c1'])/2; sm=(q['s0']+q['s1'])/2
  x,y=((sm,cm+q['swing']*0.45) if q['axis']=='x' else (cm+q['swing']*0.45,sm))
  x+=SHIFT
  R203=[('Habitación 1',10.786,32.079,12.802,35.379),('Habitación 2',14.041,32.079,16.096,35.379),('Baño social',14.041,35.499,16.096,36.799),('Baño principal',10.786,35.499,12.186,37.699),('Habitación 3 · principal',10.786,37.819,13.921,41.339),('Zona de ropas',10.786,41.459,11.981,43.254)]
  for n,a0,b0,a1,b1 in R203:
    if a0-0.05<x<a1+0.05 and b0-0.05<y<b1+0.05: return n
  return 'puerta'
def drec(q,room):
  return '  { dwgHinge: %s, axis: "%s", c0: %s, c1: %s, s0: %s, s1: %s, hingeAt: "%s", swing: %d, room: "%s", apt: "%s" }, // %s'%(json.dumps(q['dwgHinge']),q['axis'],q['c0'],q['c1'],q['s0'],q['s1'],q['hingeAt'],q['swing'],room,q['apt'],'vano %.2f m (desde %s)'%(q['s1']-q['s0'],q['lv']))
lines.append('/** Puertas interiores de los aptos 204–210 en sus vanos de A-MUROS (todas las variantes de P2–P7). */')
lines.append('export const P2_DOORS: Array<X01Door & { apt: string }> = [')
dl=[]
for q in doors:
  nm=roomname(q); dl.append((q['apt'],q['lv'],nm,round(q['s1']-q['s0'],3))); lines.append(drec(q,nm))
lines.append('];'); lines.append('')
lines.append('/** Puertas de acceso de los aptos 204–210: hoja completa en el vano libre, abre hacia el apartamento. */')
lines.append('export const P2_ENTRIES: Array<X01Door & { apt: string }> = [')
for q in entries: lines.append(drec(q,'acceso'))
lines.append('];'); lines.append('')
lines.append('/** 204: medianera con el 205 (hueco de 0,80 m junto al baño principal) y muro del baño social recortado. */')
lines.append('export const X04_PARTY_WALL = { x0: %s, x1: %s, yGap0: %s, yGap1: %s };'%(PARTY['x0'],PARTY['x1'],PARTY['yGap0'],PARTY['yGap1']))
lines.append('export const X04_BATH_WALL = { x0: 8.465, xCut: %s, x1: %s };'%(r3(14.737-SHIFT),r3(16.096-SHIFT)))
lines.append('/** Cama de la hab 3 · principal del 204: la del plano pisaba el clóset; va contra el muro de la cocina. */')
lines.append('export const X04_BEDS: Array<{ room: "hab3"; at: [number, number]; rect: { x0: number; y0: number; x1: number; y1: number } }> = [')
lines.append('  { room: "hab3", at: [%s, 39.975], rect: { x0: %s, y0: 38.78, x1: %s, y1: 40.28 } },'%(r3(12.92-SHIFT),r3(11.921-SHIFT),r3(13.921-SHIFT)))
lines.append('];')
open('src/aptosP2.ts','w').write('\n'.join(lines)+'\n')
json.dump(dict(summary=summary,doors=dl,entries=[(q['apt'],q['lv'],round(q['s1']-q['s0'],3)) for q in entries]),open('/workspace/PARQUE-work/p2audit/summary.json','w'),ensure_ascii=False,indent=0)
for aid,s in summary.items(): print(aid,s['net'],s['sheet'],[(n,w,l,a) for n,w,l,a in s['rooms']])
print('doors',len(doors),'entries',len(entries))
for x in dl: print('door',x)
