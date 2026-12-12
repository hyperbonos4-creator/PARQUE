import { plan } from "/workspace/PARQUE/src/torre.ts";
const p = plan("P2");
for (const [k, arr] of [["win", p.windows], ["glz", p.glazing]] as any) for (const w of arr) if (w.y0 < 0.5 || w.y1 > 44) console.log(k, w.block, [w.x0,w.y0,w.x1,w.y1].map((v:number)=>v.toFixed(3)).join(","), w.axis);
for (const o of p.openings) { const ys=o.ring.map((q:any)=>q[1]); const xs=o.ring.map((q:any)=>q[0]); if (Math.min(...ys)<0.5||Math.max(...ys)>44) console.log("open", o.kind, Math.min(...xs).toFixed(3), Math.min(...ys).toFixed(3), Math.max(...xs).toFixed(3), Math.max(...ys).toFixed(3)); }
