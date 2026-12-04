/** Dump DWG stair blocks and the model's stair (from stairSurfaces / stairRailPlan) for plan-vs-model plots. */
import { readFileSync, writeFileSync } from "node:fs";
import { STAIR_CORES, stairSurfaces, FLOOR_Z, riserOf } from "../src/vertical.ts";
import { stairRailPlan } from "../src/scene/circulacion/stairDraw.ts";
import { plan } from "../src/torre.ts";
import { CORE_STAIR_WALLS } from "../src/parking.ts";
const sot = JSON.parse(readFileSync("src/data/sotanos.geometry.json", "utf8"));
const out: Record<string, unknown> = {};
for (const c of STAIR_CORES) {
  const blk = sot.levels[0].stairs.find((s: { bbox: number[] }) => Math.abs(s.bbox[0] - c.x0) < 0.2 || (s.bbox[0] < c.x0 + 0.2 && s.bbox[2] > c.x1 - 0.2));
  const z = FLOOR_Z.P3;
  const r = riserOf(z);
  // model nosings: x where the walked height steps, per lane, within the P3 storey
  const prof = (y: number) => {
    const pts: Array<[number, number]> = [];
    for (let x = c.x0 + 0.01; x < c.x1 - 0.005; x += 0.005) {
      const s = stairSurfaces(c, x, y).filter((h) => h > z - 0.01 && h < z + 16 * r - 0.01);
      pts.push([x, s.length ? Math.max(...s) - z : NaN]);
    }
    return pts;
  };
  const yA = (c.y0 + c.yd) / 2;
  const yB = (c.yd + c.y1) / 2;
  const walls = plan("P3").walls.filter((w) => w.ring.some((q) => q[0] > c.x0 - 0.8 && q[0] < c.x1 + 0.8 && q[1] > c.y0 - 0.8 && q[1] < c.y1 + 0.8)).map((w) => w.ring);
  if (c.id === "core") for (const [a, b, cc, dd] of CORE_STAIR_WALLS) walls.push([[a, b], [cc, b], [cc, dd], [a, dd]]);
  out[c.id] = { core: [c.x0, c.y0, c.x1, c.y1], yd: c.yd, n0: c.n0, n7: c.n7, riser: r, block: blk, laneA: prof(yA), laneB: prof(yB), rails: stairRailPlan(c, z, r), walls };
}
writeFileSync(process.argv[2] ?? "/tmp/stairs.json", JSON.stringify(out));
