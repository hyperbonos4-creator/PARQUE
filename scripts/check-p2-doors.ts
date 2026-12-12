
import { plan, apartments, roomAt, furnitureOf, towerCollision } from "../src/torre.ts";
import { pointInRingT } from "../src/torre.ts";
const ids = ["P2","P3","P4","P5","P6","P7"] as const;
let bad = 0;
for (const id of ids) {
  const p = plan(id);
  const apts = apartments(id).filter(a => +a.id.slice(1) >= 1);
  for (const a of apts) {
    const ds = p.doors.filter(d => pointInRingT((d.hinge[0]+d.closed[0])/2, (d.hinge[1]+d.closed[1])/2, a.ring) || [[0.2,0],[-0.2,0],[0,0.2],[0,-0.2]].some(([dx,dy]) => pointInRingT((d.hinge[0]+d.closed[0])/2+dx,(d.hinge[1]+d.closed[1])/2+dy,a.ring)));
    const ent = ds.filter(d => d.entry);
    const leaf = (d: any) => Math.hypot(d.closed[0]-d.hinge[0], d.closed[1]-d.hinge[1]);
    const short = ds.filter(d => leaf(d) < 0.7);
    const entW = ent.map(leaf).map(v => v.toFixed(2)).join(",");
    if (id === "P2" || short.length || !ent.length || ent.some(d => leaf(d) < 0.8)) {
      console.log(id, a.id, "entry", entW || "NONE", "doors", ds.length, "short", short.map(d => leaf(d).toFixed(2) + "@" + d.hinge.join("/")).join(" "));
      if (short.length || !ent.length || ent.some(d => leaf(d) < 0.8)) bad++;
    }
  }
}
// beds vs closets overlap on P2
for (const f of furnitureOf("P2")) if (f.kind === "bed") {
  const ov = furnitureOf("P2").filter(g => g !== f && g.kind === "closet" && f.x0 < g.x1 - 0.02 && f.x1 > g.x0 + 0.02 && f.y0 < g.y1 - 0.02 && f.y1 > g.y0 + 0.02);
  if (ov.length) console.log("BED/CLOSET overlap", f.room, f.x0.toFixed(2), f.y0.toFixed(2), f.x1.toFixed(2), f.y1.toFixed(2));
}
console.log("bad", bad);
