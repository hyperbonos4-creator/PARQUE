import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { barrierRings, makeCollider, pointInRing, type CollisionGeom } from "../src/collision.ts";
import { FOUNTAIN, plazaObstacles } from "../src/plaza.ts";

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

if (geom.walls.length < 60) fail(`only ${geom.walls.length} walls (A-MUROS alone has 55; the other wall layers must be merged)`);
if (geom.columns?.length !== 40) fail(`expected 40 columns from sheet AR_02, got ${geom.columns?.length}`);

// Registration of the geometry against the plotted sheet (two control points).
const reg = geom.registration;
if (!reg) fail("no sheet registration");
else {
  for (const c of reg.control) if (c.residualCm > 10) fail(`control ${c.dwg} residual ${c.residualCm} cm > 10 cm`);
  for (const r of reg.roomCheck) if (r.centroidCm > 10) fail(`local ${r.id} sheet fill off by ${r.centroidCm} cm`);
  if (reg.roomCheck.length !== 18) fail(`room check covers ${reg.roomCheck.length} locales`);
}

// Every edge of every local's area polygon must sit within 25 cm of a barrier.
const rings = barrierRings(geom as CollisionGeom);
const segDist = (px: number, py: number, a: number[], b: number[]) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
};
let openEdges = 0;
let edgeCount = 0;
for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    let worst = 0;
    for (let j = 0; j <= n; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / n;
      const y = a[1] + ((b[1] - a[1]) * j) / n;
      let best = Infinity;
      for (const r of rings) for (let k = 0; k < r.length; k++) best = Math.min(best, segDist(x, y, r[k], r[(k + 1) % r.length]));
      worst = Math.max(worst, best);
    }
    edgeCount++;
    if (worst > 0.25) {
      openEdges++;
      fail(`local ${room.id} edge ${i} is ${worst.toFixed(2)} m from any wall`);
    }
  }
}

// Walk-mode collision: nobody leaves a local, the two doors stay passable.
const collider = makeCollider({ ...(geom as CollisionGeom), obstacles: plazaObstacles() });
const flat = () => 0.4;
let escapes = 0;
for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  const [sx, sy] = room.label as number[];
  for (let k = 0; k < 24; k++) {
    const ang = (k / 24) * Math.PI * 2;
    let p = { x: sx, y: sy };
    for (let step = 0; step < 120; step++) p = collider.move(p.x, p.y, Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, flat);
    if (!pointInRing(p.x, p.y, poly)) {
      // Allow ending on the wall line itself (within the body radius of the polygon).
      let d = Infinity;
      for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p.x, p.y, poly[i], poly[(i + 1) % poly.length]));
      if (d > 0.2) {
        escapes++;
        fail(`walk escapes local ${room.id} heading ${(ang * 57.3).toFixed(0)}° to (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
      }
    }
  }
}
const walkPath = (pts: number[][]) => {
  let p = { x: pts[0][0], y: pts[0][1] };
  for (let i = 1; i < pts.length; i++) {
    for (let step = 0; step < 400; step++) {
      const dx = pts[i][0] - p.x;
      const dy = pts[i][1] - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.05) break;
      const m = Math.min(0.2, d);
      p = collider.move(p.x, p.y, (dx / d) * m, (dy / d) * m, flat);
    }
  }
  return p;
};
// Park entrance -> passage -> plazuela, round the bench and the café table to the fountain.
const fromPark = walkPath([[17.7, -3], [17.9, 19.95], [16.6, 20.3], [16.3, 21.4]]);
if (Math.hypot(fromPark.x - 16.3, fromPark.y - 21.4) > 0.3) fail(`park entrance blocked, stopped at ${fromPark.x.toFixed(2)}, ${fromPark.y.toFixed(2)}`);
const fromRear = walkPath([[19.28, 43.9], [19.28, 33.5], [21.05, 31.2], [21.05, 25.5], [19, 25]]);
if (Math.hypot(fromRear.x - 19, fromRear.y - 25) > 0.3) fail(`rear entrance blocked, stopped at ${fromRear.x.toFixed(2)}, ${fromRear.y.toFixed(2)}`);
const intoFountain = walkPath([[16.3, 21.4], [FOUNTAIN.cx, FOUNTAIN.cy]]);
if (intoFountain.y > FOUNTAIN.cy - FOUNTAIN.outer - 0.2) fail(`walked into the fountain to ${intoFountain.y.toFixed(2)}`);
const through101 = walkPath([[13, -3], [13, 7]]);
if (through101.y > -0.1) fail(`walked through the 101 shop front to ${through101.y.toFixed(2)}`);
console.log(
  `walls ${geom.walls.length} (${Object.entries(geom.wallLayers).map(([k, v]) => `${k} ${v}`).join(", ")}), fronts ${geom.fronts.length}, columns ${geom.columns.length}`,
);
console.log(`room edges ${edgeCount}, open ${openEdges}; walk escapes ${escapes} of ${geom.rooms.length * 24} rays; collider segments ${collider.segmentCount}`);
console.log(
  `sheet registration: labels ≤ ${reg?.labelResidualCm} cm, control ${reg?.control.map((c: { residualCm: number }) => c.residualCm + " cm").join(" / ")}, rooms ≤ ${Math.max(...(reg?.roomCheck ?? []).map((r: { centroidCm: number }) => r.centroidCm))} cm`,
);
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
