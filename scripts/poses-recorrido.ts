/** Camera poses for the stair + piso 1 walkthrough. */
import { writeFileSync } from "node:fs";
import { makeCollider } from "../src/collision.ts";
import { aptBuiltOf } from "../src/apartmentDoors.ts";
import { type FloorId } from "../src/vertical.ts";
import { apartments, floorZ, furnitureOf, plan, pointInRingT, towerCollision } from "../src/torre.ts";

interface Pose {
  file: string;
  level: FloorId;
  x: number;
  y: number;
  h: number;
  yaw: number;
  pitch: number;
  open?: string;
}

const poses: Pose[] = [];
const stair = (
  file: string,
  level: FloorId,
  x: number,
  y: number,
  h: number,
  yaw: number,
  pitch = -0.35,
) => poses.push({ file, level, x, y, h, yaw, pitch });

// Common stair, door-side landing, looking up the flight (east).
for (const [level, h] of [
  ["S3", -9],
  ["S2", -6],
  ["S1", -3],
  ["N1", 0],
  ["P2", 4.2],
  ["P4", 10.8],
  ["P7", 20.7],
] as const) {
  stair(`escalera-comun-${level}`, level, 12.15, 28.25, h, Math.PI / 2, level === "P7" ? -0.05 : -0.4);
}
stair("escalera-comun-rellano-p2", "P2", 15.35, 29.35, 4.2 + 1.65, -Math.PI / 2, -0.25);
// Emergency stair, same idea.
for (const [level, h] of [
  ["S3", -9],
  ["S1", -3],
  ["N1", 0],
  ["P2", 4.2],
  ["P5", 14.1],
  ["P7", 20.7],
] as const) {
  stair(`escalera-emergencia-${level}`, level, 21.55, 21.95, h, Math.PI / 2, -0.4);
}

const id = "P2";
const col = makeCollider(towerCollision(id));
col.setOpen(aptBuiltOf(id).map((b) => b.def.id));
const z = floorZ(id);
const place = (x: number, y: number) => col.pushOut(x, y, z);
const furn = furnitureOf(id);
for (const a of apartments(id)) {
  const inside = (x: number, y: number) => pointInRingT(x, y, a.ring);
  const beds = furn.filter((f) => f.kind === "bed" && inside((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2));
  const bed = beds.sort((p, q) => q.x1 - q.x0 + q.y1 - q.y0 - (p.x1 - p.x0 + p.y1 - p.y0))[0];
  if (bed) {
    const cx = (bed.x0 + bed.x1) / 2;
    const cy = (bed.y0 + bed.y1) / 2;
    const longX = bed.x1 - bed.x0 >= bed.y1 - bed.y0;
    const fx = longX ? cx : bed.x1 + 1.3;
    const fy = longX ? bed.y1 + 1.3 : cy;
    const p = place(fx, fy);
    if (inside(p.x, p.y)) {
      poses.push({
        file: `${a.id}-hab`,
        level: id,
        x: +p.x.toFixed(3),
        y: +p.y.toFixed(3),
        h: z,
        yaw: Math.atan2(cx - p.x, cy - p.y),
        pitch: -0.18,
      });
    }
  }
  const bath = furn.find((f) => (f.kind === "wc" || f.kind === "basin") && inside((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2));
  if (bath) {
    const cx = (bath.x0 + bath.x1) / 2;
    const cy = (bath.y0 + bath.y1) / 2;
    const p = place(cx + 1.1, cy + 0.4);
    if (inside(p.x, p.y)) {
      poses.push({
        file: `${a.id}-bano`,
        level: id,
        x: +p.x.toFixed(3),
        y: +p.y.toFixed(3),
        h: z,
        yaw: Math.atan2(cx - p.x, cy - p.y),
        pitch: -0.22,
      });
    }
  }
}
// French windows: stand inside, 1.4 m back, looking at the pane.
for (const w of plan(id).windows) {
  const mx = (w.x0 + w.x1) / 2;
  const my = (w.y0 + w.y1) / 2;
  const apt = apartments(id).find((a) => pointInRingT(mx, my + 1.2, a.ring) || pointInRingT(mx, my - 1.2, a.ring));
  if (!apt) continue;
  const into = pointInRingT(mx, my + 1.2, apt.ring) ? 1 : -1;
  const p = place(mx, my + into * 1.45);
  if (!pointInRingT(p.x, p.y, apt.ring)) continue;
  poses.push({
    file: `${apt.id}-vidrio`,
    level: id,
    x: +p.x.toFixed(3),
    y: +p.y.toFixed(3),
    h: z,
    yaw: into > 0 ? Math.PI : 0,
    pitch: -0.02,
  });
}
// One entry door, open, seen from the corridor side.
const entry = aptBuiltOf(id).find((b) => b.entry);
if (entry) {
  const l = entry.def.leaves[0];
  const mx = l.pivot[0] + entry.ux * l.len * 0.4;
  const my = l.pivot[1] + entry.uy * l.len * 0.4;
  const x = mx - entry.nx * 1.15;
  const y = my - entry.ny * 1.15;
  const p = place(x, y);
  poses.push({
    file: "puerta-abierta",
    level: id,
    x: +p.x.toFixed(3),
    y: +p.y.toFixed(3),
    h: z,
    yaw: Math.atan2(mx - p.x, my - p.y),
    pitch: -0.08,
    open: entry.def.id,
  });
}
writeFileSync("/tmp/poses-recorrido.json", JSON.stringify(poses, null, 2));
console.log("poses", poses.length);
