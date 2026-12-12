import { plan, pointInRingT } from "../src/torre.ts";
const p = plan("P2");
const a = p.apartments.find((q: any) => q.id === "205")!;
console.log("@@ring", JSON.stringify(a.ring.filter((q: any) => q[1] > 42)));
for (const y of [43.8, 43.9, 44.0, 44.1, 44.2, 44.23, 44.3]) console.log("@@", y, [3.0, 3.5, 4.0, 4.5].map((x) => pointInRingT(x, y, a.ring) ? 1 : 0).join(""), "slab", pointInRingT(3.5, y, p.slab as any) ? 1 : 0, "wall", p.walls.some((w: any) => pointInRingT(3.5, y, w.ring)) ? 1 : 0);
