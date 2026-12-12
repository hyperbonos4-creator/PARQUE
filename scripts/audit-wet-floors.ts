// Auditoría de cerámica de piso (Luisa 11-dic-2026, «ese piso»): todo polígono de cerámica en 201–210 ortogonal.
import { X01_ROOMS } from "../src/apto201.ts";
import { X02_ROOMS } from "../src/apto202.ts";
import { X03_ROOMS } from "../src/apto203.ts";
import { APTS_P2 } from "../src/aptosP2.ts";
import { wetRings } from "../src/wetTiles.ts";
// Luisa 11-dic-2026 («el piso debe ser el mismo… sin importar cocina»): cocina y ropas van en madera;
// cerámica solo en baños (y balcones exteriores), igual que roomFloors() en interiores.ts
const WET = /baño|bano/i;
const all: Array<[string, any[]]> = [["201", X01_ROOMS], ["202", X02_ROOMS], ["203", X03_ROOMS], ...APTS_P2.map((a) => [a.id, a.rooms] as [string, any[]])];
let bad = 0, total = 0;
const verbose = process.argv.includes("-v");
for (const [id, rooms] of all.sort((a, b) => a[0].localeCompare(b[0]))) {
  for (const r of rooms) {
    if (!WET.test(r.name) && !/balc/i.test(r.name)) continue;
    for (const ring of wetRings(id, r)) {
    total++;
    let diag = 0, shortE = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
      if (dx < 1e-9 && dy < 1e-9) continue;
      if (dx >= 0.01 && dy >= 0.01) diag++;
      else if (Math.max(dx, dy) < 0.1) shortE++;
    }
    const ok = diag === 0 && shortE === 0;
    if (!ok) bad++;
    if (!ok || verbose) console.log(id, r.key, ok ? "ok" : "MAL", "diagonales", diag, "escalones<0.10", shortE, "vértices", ring.length, verbose || !ok ? JSON.stringify(ring) : "");
    }
  }
}
console.log("polígonos de cerámica", total, "con bordes no ortogonales/escalonados", bad);
process.exitCode = bad ? 1 : 0;
