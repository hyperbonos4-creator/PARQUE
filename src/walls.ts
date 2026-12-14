/**
 * Every wall volume of Nivel 1, with its source in the DWG. scene.ts builds the stucco walls
 * from this list and scripts/verify.ts checks that each piece maps to a DWG wall, column,
 * partition, lift shaft or waste-chute leaf, so nothing that is not in the drawing (plinths,
 * brick stubs, zócalo panels) can appear as a wall. Client 3-dic-2026: only the project walls,
 * in plain stucco. Pure data, no three.js.
 */
import geom from "./data/nivel1.geometry.json" with { type: "json" };
import audit from "./data/nivel1.audit.json" with { type: "json" };

export const SLAB_TOP = geom.levels.slab;
export const SOFFIT_Y = geom.levels.soffit;
/** Height of the toilet-block partitions (SketchUp piso 1: 3.00 m). */
export const TOILET_WALL_H = 3.0;

type R = { x0: number; y0: number; x1: number; y1: number };

export type WallSource = "A-MUROS" | "MUROS" | "PS-ARQ-MUROS" | "AR_02 (hatch)" | "PS-ARQ-PUERTAS (hatched)" | "column" | "partition" | "lift shaft" | "waste chute";

export interface WallPiece {
  source: WallSource;
  /** Index of the DWG entity in its list (geom.walls, geom.columns, geom.partitions, audit.lifts, geom.leaves). */
  index: number;
  ring: number[][];
  y0: number;
  y1: number;
}

const rectRing = (r: R): number[][] => [
  [r.x0, r.y0],
  [r.x1, r.y0],
  [r.x1, r.y1],
  [r.x0, r.y1],
];

/** True if the rectangle lies inside the union of a DWG door block (a double door is two blocks). */
export function inDoorBlock(r: R) {
  const hit = audit.doors.filter((d) => r.x0 < d.bbox[2] && r.x1 > d.bbox[0] && r.y0 < d.bbox[3] && r.y1 > d.bbox[1]);
  if (!hit.length) return false;
  const u = [Math.min(...hit.map((d) => d.bbox[0])), Math.min(...hit.map((d) => d.bbox[1])), Math.max(...hit.map((d) => d.bbox[2])), Math.max(...hit.map((d) => d.bbox[3]))];
  return r.x0 >= u[0] - 0.02 && r.x1 <= u[2] + 0.02 && r.y0 >= u[1] - 0.02 && r.y1 <= u[3] + 0.11;
}

export const inToiletBlock = (r: R) => r.x0 > 21.8 && r.x1 < 25.6 && r.y0 > 26.0 && r.y1 < 27.7;

/** The 0.50 m hatches on the north face of the two 0.70 m waste-chute shafts. */
export function isChuteLeaf(l: { x0: number; y0: number; x1: number; y1: number; axis: string }) {
  return l.axis === "x" && l.y0 > 25.0 && l.y1 < 25.2 && l.x0 > 23 && l.x1 < 25;
}

/** The lift shaft piece boxes: [index, x0, x1, y0, y1, z0, z1] either side of and over each car door. */
export function liftPieces(): Array<{ index: number; ring: number[][]; y0: number; y1: number }> {
  const out: Array<{ index: number; ring: number[][]; y0: number; y1: number }> = [];
  audit.lifts.forEach((l, index) => {
    const cx = (l.bbox[0] + l.bbox[2]) / 2;
    const sx0 = cx < 18.2 ? 15.951 : 18.331;
    const sx1 = cx < 18.2 ? 18.181 : 20.261;
    const y0 = 30.13;
    const y1 = 30.279;
    out.push({ index, ring: rectRing({ x0: sx0, y0, x1: cx - 0.56, y1 }), y0: 0, y1: SLAB_TOP });
    out.push({ index, ring: rectRing({ x0: cx + 0.56, y0, x1: sx1, y1 }), y0: 0, y1: SLAB_TOP });
    out.push({ index, ring: rectRing({ x0: cx - 0.56, y0, x1: cx + 0.56, y1 }), y0: 2.2, y1: SLAB_TOP });
  });
  return out;
}

export function wallPieces(): WallPiece[] {
  const out: WallPiece[] = [];
  const layers: WallSource[] = [];
  for (const [name, n] of Object.entries(geom.wallLayers as Record<string, number>)) for (let i = 0; i < n; i++) layers.push(name as WallSource);
  geom.walls.forEach((ring, index) => out.push({ source: layers[index], index, ring, y0: 0, y1: SLAB_TOP }));
  geom.columns.forEach((c, index) => {
    // A column standing in a park shop opening sits just behind the continuous glass (render).
    const inShop = c[1] < 0.05 && geom.parkOpenings.some((o) => o.kind === "store" && c[0] > o.x0 && c[2] < o.x1);
    out.push({ source: "column", index, ring: rectRing({ x0: c[0], y0: inShop ? 0.12 : c[1], x1: c[2], y1: c[3] }), y0: 0, y1: SOFFIT_Y });
  });
  // Door-block "partitions" (the extraction kept one across the cuarto-técnico door) are not walls.
  geom.partitions.forEach((p, index) => {
    if (inDoorBlock(p)) return;
    out.push({ source: "partition", index, ring: rectRing(p), y0: 0, y1: inToiletBlock(p) ? TOILET_WALL_H : 2.2 });
  });
  for (const p of liftPieces()) out.push({ source: "lift shaft", ...p });
  geom.leaves.forEach((l, index) => {
    if (isChuteLeaf(l)) out.push({ source: "waste chute", index, ring: rectRing(l), y0: 0, y1: SLAB_TOP });
  });
  return out;
}
