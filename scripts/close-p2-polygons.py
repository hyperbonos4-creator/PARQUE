# Cierra a mano los 4 espacios del Piso 2 sin polígono automático (Luisa 11-dic-2026, etapa 1 de detalles):
#  208 y 209 baño social (cara a cara de A-MUROS), 210 estudio + pasillo (franja oeste, se parte en y 11,60),
#  205 cocina (zona abierta del mesón/isla, x 2,318–4,62 × y 39,739–41,84) y baño principal de la hab 2 ·
#  principal (cuarto sin rótulo en el DWG, 1,30 × 2,70, al que solo se entra por la hoja *U de la hab 2).
# Edita src/aptosP2.ts en sitio (idempotente: no hace nada si ya están).
import json, re, numpy as np
from matplotlib.path import Path
from shapely.geometry import box as sbox, Polygon as SP
from shapely.ops import unary_union
F='src/aptosP2.ts'
src=open(F).read()
if 'key: "estudio"' in src.split('export const P2_DOORS')[0]:
  print('ya cerrados'); raise SystemExit
d=json.load(open('src/data/torre.geometry.json'))
L=d['levels']['N2']
walls=[w['ring'] for w in L['walls'] if not w.get('railing')]
aring={a.get('id'):a['ring'] for a in L['apartments']}
def ring_of(aid,key):
  blk=re.search(r'\{ id: "'+aid+r'".*?\n  \] \}',src,re.S).group(0)
  m=re.search(r'key: "'+key+r'".*?ring: (\[\[.*?\]\]), w:',blk)
  return json.loads(m.group(1))
G=0.01
def free_poly(aid,lim):
  x0,y0,x1,y1=lim
  nx=int((x1-x0)/G); ny=int((y1-y0)/G)
  gx,gy=np.meshgrid(x0+G/2+np.arange(nx)*G, y0+G/2+np.arange(ny)*G)
  pts=np.c_[gx.ravel(),gy.ravel()]
  free=Path(aring[aid]).contains_points(pts)
  for w in walls: free&=~Path(w).contains_points(pts)
  free=free.reshape(ny,nx)
  rows=[]
  for j in range(ny):
    i=0
    while i<nx:
      if free[j,i]:
        k=i
        while k+1<nx and free[j,k+1]: k+=1
        rows.append(sbox(x0+i*G,y0+j*G,x0+(k+1)*G,y0+(j+1)*G)); i=k+1
      else: i+=1
  p=unary_union(rows)
  if p.geom_type!='Polygon': p=max(p.geoms,key=lambda g:g.area)
  return p.simplify(0.006)
def R(v): return round(v+0.0,3)
def line(key,name,dwg,p,sign,label):
  c=[[R(x),R(y)] for x,y in list(p.exterior.coords)[:-1]]
  b=p.bounds
  return '      { key: "%s", name: "%s", dwg: "%s", ring: %s, w: %.2f, l: %.2f, area: %.2f, sign: { x: %.3f, y: %.3f, nx: %d, ny: %d }, label: [%.3f, %.3f] },' % (key,name,dwg,json.dumps(c).replace(',',', ').replace(',  ',', '),b[2]-b[0],b[3]-b[1],p.area,sign[0],sign[1],sign[2],sign[3],label[0],label[1])
new={}
b208=free_poly('208',(10.0,10.539,11.592,12.939)); new['208']=[line('bano_social','Baño social','baño',b208,(11.592,11.3,-1,0),(10.88,11.74))]
b209=free_poly('209',(15.861,10.539,17.261,12.939)); new['209']=[line('bano_social','Baño social','baño',b209,(17.261,11.3,-1,0),(16.56,11.74))]
# 210: franja oeste x 21,71–23,311 de la cocina (y 8,33) al muro del baño principal (y 19,794)
strip=free_poly('210',(21.71,8.0,23.311,19.794))
for k in ['cocina','comedor']: strip=strip.difference(SP(ring_of('210',k)).buffer(0))
strip=strip.difference(SP(ring_of('210','bano_social')).buffer(0.0))
strip=strip.difference(sbox(22.81,13.464,23.4,16.004))
if strip.geom_type!='Polygon': strip=max(strip.geoms,key=lambda g:g.area)
est=strip.intersection(sbox(0,0,99,11.6)); pas=strip.intersection(sbox(0,11.6,99,99))
for q in (est,pas): assert q.geom_type=='Polygon', q.geom_type
new['210']=[line('estudio','Estudio','estudio',est.simplify(0.006),(23.05,9.763,0,1),(22.5,10.75)), line('pasillo','Pasillo','(circulación)',pas.simplify(0.006),(22.81,15.2,-1,0),(22.3,16.8))]
# 205
h2=SP(ring_of('205','habitacion_2_principal')).buffer(0); sala=SP(ring_of('205','sala_comedor')).buffer(0)
ens=h2.intersection(sbox(-1,30,1.55,33.617)); h2n=h2.difference(ens)
if h2n.geom_type!='Polygon': h2n=max(h2n.geoms,key=lambda g:g.area)
coc=sala.intersection(sbox(2.318,39.739,4.62,41.84)); salan=sala.difference(coc)
new['205']=[line('bano_principal','Baño principal','(sin rótulo)',ens.simplify(0.004),(1.498,32.2,-1,0),(0.86,32.2)), line('cocina','Cocina','cocina',coc,(3.25,39.739,0,1),(3.3,40.75))]
rep={'205':{'habitacion_2_principal':(h2n.simplify(0.004),'Habitación 2 · principal','hab 2 ppl',(2.248,33.699,0,1),(2.248,35.1)),'sala_comedor':(salan,'Sala · comedor','sala',(5.178,35.829,-1,0),(4.678,35.829))}}
def area_of(l): return float(re.search(r'area: ([\d.]+)',l).group(1))
for aid in new:
  m=re.search(r'(\{ id: "'+aid+r'", box: \{[^}]*\}, netArea: )([\d.]+)(, rooms: \[\n)(.*?)(\n  \] \},)',src,re.S)
  body=m.group(4).split('\n')
  for k,(p,name,dwg,sg,lb) in rep.get(aid,{}).items():
    body=[line(k,name,dwg,p,sg,lb) if ('key: "%s"'%k) in l else l for l in body]
  body+=new[aid]
  net=sum(area_of(l) for l in body)
  src=src[:m.start()]+m.group(1)+'%.2f'%net+m.group(3)+'\n'.join(body)+m.group(5)+src[m.end():]
  print(aid,'net',round(net,2),[ (re.search(r'key: "(\w+)"',l).group(1),area_of(l)) for l in body[-3:]])
src=src.replace(" * Solo datos (sin imports de valor)", " *  - Cerrados a mano (scripts/close-p2-polygons.py): baño social de 208 y 209, estudio + pasillo del\n *    210, cocina abierta y baño principal (sin rótulo en el DWG) de la hab 2 · principal del 205.\n *\n * Solo datos (sin imports de valor)",1)
open(F,'w').write(src)
