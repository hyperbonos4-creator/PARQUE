
import { furnitureOf, towerCollision, pointInRingT, plan } from "../src/torre.ts";
import { APTS_P2 } from "../src/aptosP2.ts";
import { X03_ROOMS } from "../src/apto203.ts";
const f = furnitureOf("P2").filter(g => g.x0 < 7 && g.x1 > 3.9 && g.y0 < 20.5 && g.y1 > 17.8);
console.log(JSON.stringify(f.map(g => [g.kind, +g.x0.toFixed(2), +g.y0.toFixed(2), +g.x1.toFixed(2), +g.y1.toFixed(2)])));
const col = towerCollision("P2");
const rings = [...col.walls, ...col.obstacles.filter(r => r !== plan("P2").slab)];
for (const a of [{ id: "203", rooms: X03_ROOMS }, ...APTS_P2]) {
  const b = a.rooms.find(r => r.key === "balcon");
  if (!b) { console.log(a.id, "sin balcón"); continue; }
  const xs = b.ring.map(q => q[0]), ys = b.ring.map(q => q[1]);
  let tot = 0, blocked = 0;
  for (let x = Math.min(...xs) + 0.2; x < Math.max(...xs) - 0.2; x += 0.1) for (let y = Math.min(...ys) + 0.15; y < Math.max(...ys) - 0.15; y += 0.1) {
    if (!pointInRingT(x, y, b.ring)) continue; tot++;
    if (rings.some(r => pointInRingT(x, y, r))) blocked++;
  }
  const slab = plan("P2").slab; 
  console.log(a.id, "balcón muestras", tot, "bloqueadas", blocked);
}
