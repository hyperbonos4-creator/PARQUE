import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const geom = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/nivel1.geometry.json"), "utf8"),
);

const expected: Record<string, number> = {};
let errors = 0;
const fail = (m: string) => {
  errors++;
  console.error("ERROR", m);
};

if (geom.rooms.length !== 18) fail(`expected 18 locales, got ${geom.rooms.length}`);
const ids = new Set(geom.rooms.map((r: { id: string }) => r.id));
for (let n = 101; n <= 118; n++) if (!ids.has(String(n))) fail(`missing local ${n}`);

for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  a = Math.abs(a) / 2;
  if (Math.abs(a - room.measured) > 0.15) fail(`${room.id} polygon ${a.toFixed(2)} ≠ measured ${room.measured}`);
  if (Math.abs(room.measured - room.area) > 0.2) fail(`${room.id} measured ${room.measured} vs label ${room.area}`);
  expected[room.id] = room.area;
}

if (geom.walls.length < 40) fail(`only ${geom.walls.length} walls`);
const fp = geom.footprint;
if (fp.width < 26 || fp.width > 30) fail(`width ${fp.width}`);
if (fp.depth < 40 || fp.depth > 48) fail(`depth ${fp.depth}`);

const gates = geom.gates as Array<{ id: string; sill: number; mid: number; x0: number; x1: number }>;
const byId = Object.fromEntries(gates.map((g) => [g.id, g]));
for (const [id, sill] of [["S1", -3], ["S2", -6], ["S3", -9]] as Array<[string, number]>) {
  if (!byId[id] || byId[id].sill !== sill) fail(`${id} sill`);
}
if (!(byId.S3.mid < byId.S2.mid && byId.S2.mid < byId.S1.mid)) fail("door order along the rear street");
const g32 = 3 / (byId.S2.mid - byId.S3.mid);
const g21 = 3 / (byId.S1.mid - byId.S2.mid);
console.log(`footprint ${fp.width} x ${fp.depth} m, walls ${geom.walls.length}`);
console.log(`N2 ${geom.upperFloorsN2.width} x ${geom.upperFloorsN2.depth} m`);
console.log(`lot polygon ${geom.lot.propPolygonM2} m² + addition ${geom.lot.additionM2} = ${geom.lot.statedSumM2}`);
console.log(`N1 area polyline ${geom.lot.n1AreaPolyline.area} m², bbox ${geom.lot.n1AreaPolyline.width} x ${geom.lot.n1AreaPolyline.depth}`);
console.log(`rear grade S3→S2 ${(g32 * 100).toFixed(1)}% over ${(byId.S2.mid - byId.S3.mid).toFixed(2)} m`);
console.log(`rear grade S2→S1 ${(g21 * 100).toFixed(1)}% over ${(byId.S1.mid - byId.S2.mid).toFixed(2)} m`);
console.log("locales", Object.keys(expected).sort().join(" "));
if (errors) process.exit(1);
console.log("audit ok");
