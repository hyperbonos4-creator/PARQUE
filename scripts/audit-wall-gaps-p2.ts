/** Continuidad de muros junto a cada ventana/vidrio del Piso 2: a 5 y 12 cm de cada jamba debe haber muro. */
import { plan, pointInRingT, apartmentAt } from "../src/torre.ts";
import { WALL_PATCHES_P2 } from "../src/wallPatchesP2.ts";
const p = plan("P2");
const solids = [...p.walls.filter((w) => !w.railing).map((w) => w.ring), ...p.openings.map((o) => o.ring), ...p.doors.filter((d) => d.gap).map((d) => d.gap!),
  ...WALL_PATCHES_P2.map((r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]])];
const wins = [...p.windows, ...p.glazing];
const segD = (x: number, y: number, r: number[][]) => { let m = 9; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; };
const inSolid = (x: number, y: number) => solids.some((r) => pointInRingT(x, y, r) || segD(x, y, r) < 0.012);
let bad = 0;
for (const w of wins) {
  const ax = w.axis === "x";
  const c = ax ? (w.y0 + w.y1) / 2 : (w.x0 + w.x1) / 2;
  const apt = (apartmentAt("P2", ax ? (w.x0 + w.x1) / 2 : c + 0.3, ax ? c + 0.3 : (w.y0 + w.y1) / 2) ?? apartmentAt("P2", ax ? (w.x0 + w.x1) / 2 : c - 0.3, ax ? c - 0.3 : (w.y0 + w.y1) / 2)) as any;
  if (!apt) continue;
  for (const [end, s] of [[ax ? w.x0 : w.y0, -1], [ax ? w.x1 : w.y1, 1]] as const) {
    for (const d of [0.05, 0.12]) {
      const u = end + s * d;
      const x = ax ? u : c, y = ax ? c : u;
      const inWin = wins.some((q) => q !== w && x >= q.x0 - 0.01 && x <= q.x1 + 0.01 && y >= q.y0 - 0.01 && y <= q.y1 + 0.01);
      if (!inWin && !inSolid(x, y)) { bad++; console.log("hueco", apt.id, (w as any).block, x.toFixed(3), y.toFixed(3)); break; }
    }
  }
}
console.log(bad ? bad + " huecos" : "0 huecos junto a ventanas");
