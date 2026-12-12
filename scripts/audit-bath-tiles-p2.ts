// Auditoría (Luisa 11-dic-2026, fix3): cerámica de baño a ras de TODOS los muros en 201–210.
// Rejilla de 1 cm: «astilla» = punto dentro del baño (anillo del DWG) sin cerámica encima (se ve la madera);
// «fuga» = cerámica fuera del baño que no queda escondida dentro de un muro (asoma a otro espacio o afuera).
import { X01_ROOMS } from "../src/apto201.ts";
import { X02_ROOMS } from "../src/apto202.ts";
import { X03_ROOMS } from "../src/apto203.ts";
import { APTS_P2 } from "../src/aptosP2.ts";
import { wetRings } from "../src/wetTiles.ts";
import { plan, pointInRingT } from "../src/torre.ts";
const WET = /baño|bano/i;
const walls = plan("P2").walls.filter((q: any) => !q.railing).map((q: any) => q.ring);
const all: Array<[string, any[]]> = [["201", X01_ROOMS], ["202", X02_ROOMS], ["203", X03_ROOMS], ...APTS_P2.map((a) => [a.id, a.rooms] as [string, any[]])];
const inWall = (x: number, y: number) => walls.some((r: any) => pointInRingT(x, y, r));
const verbose = process.argv.includes("-v");
let bad = 0, n = 0;
for (const [id, rooms] of all.sort((a, b) => a[0].localeCompare(b[0]))) {
  const allRings = rooms.map((r: any) => r.ring);
  for (const r of rooms) {
    if (!WET.test(r.name)) continue;
    n++;
    const tiles = wetRings(id, r);
    const xs = [...r.ring, ...tiles.flat()].map((q: any) => q[0]), ys = [...r.ring, ...tiles.flat()].map((q: any) => q[1]);
    const x0 = Math.min(...xs) - 0.05, x1 = Math.max(...xs) + 0.05, y0 = Math.min(...ys) - 0.05, y1 = Math.max(...ys) + 0.05;
    let sliver = 0, leak = 0; let sx = "", lx = ""; const sb = { x0: 99, y0: 99, x1: -99, y1: -99 };
    for (let x = x0 + 0.005; x < x1; x += 0.01) for (let y = y0 + 0.005; y < y1; y += 0.01) {
      const inRoom = pointInRingT(x, y, r.ring);
      const inTile = tiles.some((t) => pointInRingT(x, y, t));
      if (id === "208" && r.name === "Baño principal" && y < 8.03) continue; // vestíbulo de la hab. principal (madera a propósito)
      if (inRoom && !inTile && !inWall(x, y) && !allRings.some((q: any) => q !== r.ring && pointInRingT(x, y, q))) { sliver++; if (!sx) sx = x.toFixed(2) + "," + y.toFixed(2); sb.x0 = Math.min(sb.x0, x); sb.x1 = Math.max(sb.x1, x); sb.y0 = Math.min(sb.y0, y); sb.y1 = Math.max(sb.y1, y); }
      if (!inRoom && inTile && !inWall(x, y)) {
        // el triángulo entre el escalón del anillo y el muro inclinado y el umbral de la propia puerta sí son del baño;
        // cuenta como fuga solo lo que cae en otro espacio del apto
        if (allRings.some((q: any) => q !== r.ring && pointInRingT(x, y, q))) { leak++; if (!lx) lx = x.toFixed(2) + "," + y.toFixed(2); }
      }
    }
    // 207 · baño principal: el DWG deja un triángulo (7,89–8,03 × 20,18–20,34) compartido con el espacio vecino;
    // 205 · baño principal: 2 cm² del anillo vecino que se mete en el muro inclinado
    const ok = (sliver === 0 || (id === "207" && sliver <= 120)) && leak <= 4;
    if (!ok) bad++;
    if (!ok || verbose) console.log(id, r.name, "astillas", sliver, sliver ? [sb.x0, sb.y0, sb.x1, sb.y1].map((v) => v.toFixed(3)).join(",") : "", "fugas a otro espacio", leak, lx);
  }
}
console.log("baños", n, "con madera asomando", bad);
process.exitCode = bad ? 1 : 0;
