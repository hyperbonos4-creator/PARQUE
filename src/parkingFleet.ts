/**
 * Luxury parking layout for sótanos S1–S3.
 *
 * torre.geometry.json is the tower (N2–N7 and roof): it has no parking cells.
 * nivel1.geometry.json is the ground floor (shops, plazuela): no stalls either.
 * Car stalls and MOTOS bays exist only on S1, S2 and S3 (sotanos.geometry.json /
 * parking.ts): 24 stalls of 5.00 × 2.50 m and two MOTOS labels per level.
 *
 * Pure data (no three.js): occupancy, footprints, wheel-stop and equipment
 * boxes, and the walk audit. src/scene/sotanos/vehicles.ts builds the meshes
 * from these numbers so a wheel's lowest vertex is the level floor.
 */
import { pointInRing, makeCollider, BODY_RADIUS } from "./collision.ts";
import {
  CORE,
  D,
  LEVELS,
  PARKING_DOORS,
  VACIO_S2,
  levelCollision,
  type Level,
  type LevelId,
  type Rect4,
  type Stall,
} from "./parking.ts";

export const STOP_H = 0.1;
export const MIRROR_OUT = 0.07;

/** ALMENDRO3D car8 silhouettes (metres). Footprint stays inside the 5.00 × 2.50 stall. */
export const CAR_SPEC = {
  sedan: { L: 4.55, W: 1.8, H: 1.45, wb: 2.7, r: 0.32, fo: 0.93, gc: 0.17, belt: 0.97, hood: 0.86, trunk: 1.0, nose: 0.62, tail: 0.74, ws: 0.8, roofL: 0.95, rw: 0.62 },
  hatch: { L: 4.26, W: 1.79, H: 1.47, wb: 2.63, r: 0.32, fo: 0.86, gc: 0.16, belt: 0.99, hood: 0.88, trunk: 1.0, nose: 0.64, tail: 0.9, ws: 0.86, roofL: 1.32, rw: 0.26 },
  cuv: { L: 4.3, W: 1.8, H: 1.62, wb: 2.6, r: 0.34, fo: 0.86, gc: 0.21, belt: 1.06, hood: 0.98, trunk: 1.06, nose: 0.72, tail: 0.98, ws: 0.82, roofL: 1.55, rw: 0.3 },
  suv: { L: 4.5, W: 1.86, H: 1.7, wb: 2.68, r: 0.37, fo: 0.9, gc: 0.24, belt: 1.12, hood: 1.04, trunk: 1.12, nose: 0.8, tail: 1.06, ws: 0.8, roofL: 1.95, rw: 0.2 },
} as const;

export type CarKind = keyof typeof CAR_SPEC;
export type CarColor = "carPearl" | "carGraphite" | "carObsidian" | "carTitanium" | "carNight" | "carWine" | "carSlate";
export type MotoColor = "motoBlack" | "motoGraphite" | "motoWine" | "motoBlue" | "motoRed";

const KINDS: CarKind[] = ["sedan", "hatch", "cuv", "suv"];
// (t55) the ALMENDRO3D palette: vinotinto, plata, negro, azul grisáceo, grafito, perla, azul noche
const COLORS: CarColor[] = ["carWine", "carTitanium", "carPearl", "carSlate", "carObsidian", "carTitanium", "carNight", "carPearl", "carGraphite", "carWine"];
const MOTO_COLORS: MotoColor[] = ["motoBlue", "motoBlack", "motoRed", "motoGraphite", "motoWine"];

/** Stalls left empty so the bay reads occupied but not packed (48 / 72 = 67%). */
const FREE: Record<LevelId, number[]> = {
  S1: [2, 5, 8, 11, 14, 18, 21, 24],
  S2: [1, 4, 7, 10, 13, 16, 19, 22, 24],
  S3: [3, 6, 9, 12, 15, 20, 23],
};

/** Free stalls tried first for an EV wallbox (back against a perimeter wall). */
const EV_TRY: Record<LevelId, number[]> = {
  S1: [5, 18, 21, 24, 2, 8, 11, 14],
  S2: [13, 16, 19, 22, 1, 24, 4, 7, 10],
  S3: [12, 9, 15, 20, 23, 6, 3],
};

export interface Pose {
  px: number;
  py: number;
  yaw: number;
  floorY: number;
}

export interface PoseBox extends Pose {
  mat: string;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  /** floor = lowest vertex on the slab; wall = back face on a wall; ceiling = top on the slab soffit. */
  support: "floor" | "wall" | "ceiling" | "paint" | "trim";
  id: string;
  wallGap?: number;
}

export interface CarPlace extends Pose {
  id: string;
  n: number;
  kind: CarKind;
  color: CarColor;
  halfL: number;
  halfW: number;
}

export interface MotoPlace extends Pose {
  id: string;
  color: MotoColor;
  halfL: number;
  halfW: number;
  occupied: boolean;
}

export interface SignSpec {
  id: string;
  lines: string[];
  x: number;
  y: number;
  hz: number;
  nx: number;
  ny: number;
  w: number;
  hgt: number;
  bg: string;
  fg: string;
  hung: boolean;
}

export interface LevelDress {
  cars: CarPlace[];
  motos: MotoPlace[];
  boxes: PoseBox[];
  signs: SignSpec[];
  ledMeters: number;
  freeStalls: number;
  freeMotos: number;
}

const cache = new Map<LevelId, LevelDress>();

const hypot = (x: number, y: number) => Math.hypot(x, y);

function inRect(r: Rect4, x: number, y: number, m = 0) {
  return x >= r[0] - m && x <= r[2] + m && y >= r[1] - m && y <= r[3] + m;
}

function rectPoly(r: Rect4): [number, number][] {
  return [
    [r[0], r[1]],
    [r[2], r[1]],
    [r[2], r[3]],
    [r[0], r[3]],
  ];
}

/** yaw 0 keeps local +X / +Z aligned with plan +x / +y. Nose (+X) aims at (cos yaw, sin yaw). */
export function toPlan(x: number, z: number, pose: Pose): [number, number] {
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  return [pose.px + x * c - z * s, pose.py + x * s + z * c];
}

export function cornersOf(halfL: number, halfW: number, pose: Pose): [number, number][] {
  return [
    toPlan(-halfL, -halfW, pose),
    toPlan(halfL, -halfW, pose),
    toPlan(halfL, halfW, pose),
    toPlan(-halfL, halfW, pose),
  ];
}

function boxCorners(b: PoseBox): [number, number][] {
  return [toPlan(b.x0, b.z0, b), toPlan(b.x1, b.z0, b), toPlan(b.x1, b.z1, b), toPlan(b.x0, b.z1, b)];
}

function separated(a: [number, number][], b: [number, number][], slop = 0.002) {
  const polys = [a, b];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const len = hypot(dx, dy) || 1;
      const ax = -dy / len;
      const ay = dx / len;
      let a0 = Infinity;
      let a1 = -Infinity;
      let b0 = Infinity;
      let b1 = -Infinity;
      for (const v of a) {
        const t = v[0] * ax + v[1] * ay;
        a0 = Math.min(a0, t);
        a1 = Math.max(a1, t);
      }
      for (const v of b) {
        const t = v[0] * ax + v[1] * ay;
        b0 = Math.min(b0, t);
        b1 = Math.max(b1, t);
      }
      if (a1 <= b0 + slop || b1 <= a0 + slop) return true;
    }
  }
  return false;
}

export function polysOverlap(a: [number, number][], b: [number, number][]) {
  return !separated(a, b);
}

function pointInPoly(x: number, y: number, poly: number[][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) inside = !inside;
  }
  return inside;
}

function segCross(a: [number, number], b: [number, number], c: [number, number], d: [number, number]) {
  const cross = (p: [number, number], q: [number, number], r: [number, number]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = cross(a, b, c);
  const d2 = cross(a, b, d);
  const d3 = cross(c, d, a);
  const d4 = cross(c, d, b);
  return (d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0);
}

function hitsRing(poly: [number, number][], ring: number[][]) {
  if (ring.length < 3) return false;
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  if (Math.max(...xs) < Math.min(...poly.map((p) => p[0])) || Math.min(...xs) > Math.max(...poly.map((p) => p[0]))) return false;
  if (Math.max(...ys) < Math.min(...poly.map((p) => p[1])) || Math.min(...ys) > Math.max(...poly.map((p) => p[1]))) return false;
  for (const p of poly) if (pointInPoly(p[0], p[1], ring)) return true;
  for (const p of ring) if (pointInPoly(p[0], p[1], poly)) return true;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    for (let j = 0; j < ring.length; j++) {
      const c: [number, number] = [ring[j][0], ring[j][1]];
      const k = ring[(j + 1) % ring.length];
      const d: [number, number] = [k[0], k[1]];
      if (segCross(a, b, c, d)) return true;
    }
  }
  return false;
}

function solidRings(l: Level): number[][][] {
  const rings = [...l.walls, ...l.sheetWalls];
  for (const c of l.containers) rings.push(rectPoly(c).map((p) => [p[0], p[1]]));
  for (const p of l.raw.panels as Rect4[]) rings.push(rectPoly(p).map((q) => [q[0], q[1]]));
  return rings;
}

function stallYaw(back: Stall["back"]) {
  if (back === "x1") return 0;
  if (back === "x0") return Math.PI;
  if (back === "y1") return Math.PI / 2;
  return -Math.PI / 2;
}

function liOf(id: LevelId) {
  return id === "S1" ? 0 : id === "S2" ? 1 : 2;
}

function carsOf(l: Level): CarPlace[] {
  const free = new Set(FREE[l.id]);
  const out: CarPlace[] = [];
  let prev: CarColor | null = null;
  const li = liOf(l.id);
  for (const s of l.stalls) {
    if (free.has(s.n)) {
      prev = null;
      continue;
    }
    const kind = KINDS[(s.n + li) % 4];
    let ci = (s.n * 3 + li * 2) % COLORS.length;
    if (COLORS[ci] === prev) ci = (ci + 1) % COLORS.length;
    const color = COLORS[ci];
    prev = color;
    const spec = CAR_SPEC[kind];
    const [x0, y0, x1, y1] = s.rect;
    out.push({
      id: `${l.id}-car-${s.n}`,
      n: s.n,
      kind,
      color,
      px: (x0 + x1) / 2,
      py: (y0 + y1) / 2,
      yaw: stallYaw(s.back),
      floorY: l.z,
      halfL: spec.L / 2,
      halfW: spec.W / 2 + MIRROR_OUT + 0.02,
    });
  }
  return out;
}

function motoLayout(l: Level): MotoPlace[] {
  const westY = [25.62, 27.2, 28.78];
  const westOcc: Record<LevelId, boolean[]> = {
    S1: [true, true, false],
    S2: [true, false, true],
    S3: [false, true, true],
  };
  const out: MotoPlace[] = [];
  westY.forEach((cy, i) => {
    out.push({
      id: `${l.id}-moto-w${i}`,
      px: 4.82,
      py: cy,
      yaw: 0.35,
      floorY: l.z,
      halfL: 1.05,
      halfW: 0.4,
      occupied: westOcc[l.id][i],
      color: MOTO_COLORS[(i + liOf(l.id)) % MOTO_COLORS.length],
    });
  });
  if (l.id === "S3") {
    const xs = [22.2, 23.15, 24.1];
    const occ = [true, false, true];
    xs.forEach((cx, i) => {
      out.push({
        id: `${l.id}-moto-e${i}`,
        px: cx,
        py: 38.02,
        yaw: Math.PI / 2,
        floorY: l.z,
        halfL: 1.02,
        halfW: 0.42,
        occupied: occ[i],
        color: MOTO_COLORS[(i + 1) % MOTO_COLORS.length],
      });
    });
  } else {
    const xs = [21.58, 22.5, 23.42, 24.34];
    const occ = l.id === "S1" ? [true, true, false, true] : [true, false, true, false];
    xs.forEach((cx, i) => {
      out.push({
        id: `${l.id}-moto-e${i}`,
        px: cx,
        py: 28.92,
        yaw: Math.PI / 2,
        floorY: l.z,
        halfL: 1.05,
        halfW: 0.42,
        occupied: occ[i],
        color: MOTO_COLORS[i % MOTO_COLORS.length],
      });
    });
  }
  return out;
}

/** Occupied-vehicle footprint. Painted moto cells use the cell half-size; the bike itself is smaller. */
export const BIKE_HALF_L = 1.02;
export const BIKE_HALF_W = 0.4;

function vehiclePolys(cars: CarPlace[], motos: MotoPlace[]) {
  const polys: Array<{ id: string; poly: [number, number][] }> = [];
  for (const c of cars) polys.push({ id: c.id, poly: cornersOf(c.halfL, c.halfW, c) });
  for (const m of motos) if (m.occupied) polys.push({ id: m.id, poly: cornersOf(BIKE_HALF_L, BIKE_HALF_W, m) });
  return polys;
}

function cellPoly(m: MotoPlace) {
  return cornersOf(m.halfL, m.halfW, m);
}

function distPointSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return { d: hypot(px - (ax + t * dx), py - (ay + t * dy)), x: ax + t * dx, y: ay + t * dy };
}

function wallEdges(l: Level) {
  const edges: Array<[number, number, number, number]> = [];
  for (const ring of [...l.walls, ...l.sheetWalls]) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (hypot(b[0] - a[0], b[1] - a[1]) > 0.35) edges.push([a[0], a[1], b[0], b[1]]);
    }
  }
  return edges;
}

function insideWall(l: Level, x: number, y: number) {
  for (const ring of solidRings(l)) if (ring.length >= 3 && pointInPoly(x, y, ring)) return true;
  return false;
}

function forbiddenPoint(l: Level, x: number, y: number) {
  if (!pointInRing(x, y, l.outline)) return true;
  if (insideWall(l, x, y)) return true;
  if (inRect([l.ramp.x0, l.ramp.y0, l.ramp.x1, l.ramp.y1], x, y)) return true;
  if (l.id === "S2" && inRect(VACIO_S2, x, y)) return true;
  if (inRect(CORE.stair, x, y) || inRect(CORE.lifts, x, y) || inRect(CORE.east, x, y)) return true;
  for (const c of l.columns) if (inRect(c, x, y, 0.02)) return true;
  return false;
}

function placeWallbox(l: Level, cars: CarPlace[]): PoseBox[] {
  const free = new Set(FREE[l.id]);
  const order = EV_TRY[l.id];
  const edges = wallEdges(l);
  for (const n of order) {
    if (!free.has(n)) continue;
    const s = l.stalls.find((q) => q.n === n);
    if (!s) continue;
    const [x0, y0, x1, y1] = s.rect;
    const backMid: [number, number] =
      s.back === "x0" ? [x0, (y0 + y1) / 2] : s.back === "x1" ? [x1, (y0 + y1) / 2] : s.back === "y0" ? [(x0 + x1) / 2, y0] : [(x0 + x1) / 2, y1];
    let best: { d: number; x: number; y: number } | null = null;
    for (const e of edges) {
      const hit = distPointSeg(backMid[0], backMid[1], e[0], e[1], e[2], e[3]);
      if (!best || hit.d < best.d) best = { d: hit.d, x: hit.x, y: hit.y };
    }
    if (!best || best.d > 0.4) continue;
    const sx = (x0 + x1) / 2 - best.x;
    const sy = (y0 + y1) / 2 - best.y;
    const sl = hypot(sx, sy) || 1;
    const ix = sx / sl;
    const iy = sy / sl;
    const pose: Pose = { px: best.x, py: best.y, yaw: Math.atan2(iy, ix), floorY: l.z };
    const body: PoseBox = {
      ...pose,
      mat: "parkWallbox",
      x0: 0,
      y0: 1.02,
      z0: -0.11,
      x1: 0.12,
      y1: 1.42,
      z1: 0.11,
      support: "wall",
      id: `${l.id}-ev-${n}`,
      wallGap: best.d < 0.004 ? 0 : 0,
    };
    // gap is from the stall back to the wall; the box origin sits on the wall point
    const gap = distToNearestEdge(best.x, best.y, edges);
    body.wallGap = gap;
    const foot = boxCorners(body);
    const front: [number, number][] = [toPlan(0.12, -0.11, pose), toPlan(0.12, 0.11, pose)];
    if (front.some(([x, y]) => forbiddenPoint(l, x, y))) continue;
    const stops = s.stops.map(rectPoly);
    if (stops.some((p) => polysOverlap(foot, p))) continue;
    if (cars.some((c) => polysOverlap(foot, cornersOf(c.halfL, c.halfW, c)))) continue;
    const led: PoseBox = { ...pose, mat: "parkEvGreen", x0: 0.11, y0: 1.22, z0: -0.06, x1: 0.128, y1: 1.26, z1: 0.06, support: "trim", id: `${l.id}-ev-${n}-led` };
    const led2: PoseBox = { ...pose, mat: "parkEvBlue", x0: 0.11, y0: 1.14, z0: -0.04, x1: 0.126, y1: 1.17, z1: 0.04, support: "trim", id: `${l.id}-ev-${n}-led2` };
    const cable: PoseBox = { ...pose, mat: "carBlack", x0: 0.07, y0: 0, z0: 0.06, x1: 0.09, y1: 1.02, z1: 0.08, support: "floor", id: `${l.id}-ev-${n}-cable` };
    const coil: PoseBox = { ...pose, mat: "carBlack", x0: 0.05, y0: 0, z0: 0.02, x1: 0.14, y1: 0.035, z1: 0.1, support: "floor", id: `${l.id}-ev-${n}-coil` };
    return [body, led, led2, cable, coil];
  }
  return [];
}

function distToNearestEdge(x: number, y: number, edges: Array<[number, number, number, number]>) {
  let d = Infinity;
  for (const e of edges) d = Math.min(d, distPointSeg(x, y, e[0], e[1], e[2], e[3]).d);
  return d;
}

function placeCabinets(l: Level, cars: CarPlace[], motos: MotoPlace[]): PoseBox[] {
  const edges = wallEdges(l);
  const doorPts = PARKING_DOORS.filter((d) => d.id.startsWith(l.id)).map((d) => d.center);
  const zebra: Rect4 = [16.15, 30.38, 20.2, 31.28];
  const blocks: [number, number][][] = [
    ...cars.map((c) => cornersOf(c.halfL, c.halfW, c)),
    ...motos.map(cellPoly),
    ...l.stalls.map((s) => rectPoly(s.rect)),
    rectPoly(zebra),
    rectPoly([l.ramp.x0, l.ramp.y0, l.ramp.x1, l.ramp.y1]),
  ];
  const cands: Array<{ score: number; box: PoseBox }> = [];
  for (const e of edges) {
    const len = hypot(e[2] - e[0], e[3] - e[1]);
    if (len < 1.1) continue;
    const mx = (e[0] + e[2]) / 2;
    const my = (e[1] + e[3]) / 2;
    if (my > D - 0.4) continue;
    const dx = (e[2] - e[0]) / len;
    const dy = (e[3] - e[1]) / len;
    const nx = -dy;
    const ny = dx;
    for (const sign of [1, -1]) {
      const ix = nx * sign;
      const iy = ny * sign;
      const px = mx + ix * 0.22;
      const py = my + iy * 0.22;
      if (forbiddenPoint(l, px, py)) continue;
      if (doorPts.some((d) => hypot(d[0] - mx, d[1] - my) < 1.25)) continue;
      const pose: Pose = { px: mx, py: my, yaw: Math.atan2(iy, ix), floorY: l.z };
      const box: PoseBox = {
        ...pose,
        mat: "parkExt",
        x0: 0,
        y0: 0,
        z0: -0.16,
        x1: 0.16,
        y1: 0.74,
        z1: 0.16,
        support: "floor",
        id: `${l.id}-ext`,
      };
      const foot = boxCorners(box);
      const front: [number, number][] = [toPlan(0.16, -0.16, pose), toPlan(0.16, 0.16, pose)];
      if (front.some(([x, y]) => forbiddenPoint(l, x, y))) continue;
      if (blocks.some((b) => polysOverlap(foot, b))) continue;
      let score = len;
      score -= hypot(mx - 18.1, my - 29.2) * 0.15;
      if (inRect(zebra, mx, my, 0.8)) score -= 8;
      cands.push({ score, box });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  const picked: PoseBox[] = [];
  for (const c of cands) {
    if (picked.length >= 2) break;
    const foot = boxCorners(c.box);
    if (picked.some((p) => hypot(p.px - c.box.px, p.py - c.box.py) < 7)) continue;
    if (picked.some((p) => polysOverlap(foot, boxCorners(p)))) continue;
    picked.push({ ...c.box, id: `${l.id}-ext-${picked.length}` });
  }
  const dressed: PoseBox[] = [];
  for (const cab of picked) {
    dressed.push(cab);
    dressed.push({ ...cab, mat: "parkExtGlass", x0: 0.15, y0: 0.28, z0: -0.1, x1: 0.168, y1: 0.62, z1: 0.1, support: "trim", id: `${cab.id}-door` });
    dressed.push({ ...cab, mat: "carPlate", x0: 0.15, y0: 0.64, z0: -0.08, x1: 0.162, y1: 0.7, z1: 0.08, support: "trim", id: `${cab.id}-label` });
  }
  return dressed;
}

function stopBoxes(l: Level): PoseBox[] {
  const out: PoseBox[] = [];
  for (const s of l.stalls) {
    for (let i = 0; i < s.stops.length; i++) {
      const st = s.stops[i];
      const pose: Pose = { px: 0, py: 0, yaw: 0, floorY: l.z };
      out.push({
        ...pose,
        mat: "parkStop",
        x0: st[0],
        y0: 0,
        z0: st[1],
        x1: st[2],
        y1: STOP_H,
        z1: st[3],
        support: "floor",
        id: `${l.id}-stop-${s.n}-${i}`,
      });
      const inset = 0.012;
      let x0 = st[0];
      let z0 = st[1];
      let x1 = st[2];
      let z1 = st[3];
      if (s.back === "y1") z1 = st[1] + inset;
      else if (s.back === "y0") z0 = st[3] - inset;
      else if (s.back === "x1") x1 = st[0] + inset;
      else x0 = st[2] - inset;
      out.push({
        ...pose,
        mat: "parkStopBand",
        x0,
        y0: 0.045,
        z0,
        x1,
        y1: 0.082,
        z1,
        support: "trim",
        id: `${l.id}-stopband-${s.n}-${i}`,
      });
    }
  }
  return out;
}

function nearStair(c: Rect4) {
  return [CORE.stair, CORE.east].some((k) => c[2] > k[0] - 1.4 && c[0] < k[2] + 1.4 && c[3] > k[1] - 1.4 && c[1] < k[3] + 1.4);
}

function onRampCol(l: Level, c: Rect4) {
  const r = l.ramp;
  if (c[2] > r.x0 + 0.01 && c[0] < r.x1 - 0.01 && c[3] > r.y0 + 0.01) return true;
  // (t64) columns at the edge of a lower level's ramp corridor (S2 over the double-height S3
  // ramp): their plinth / guards / gold band showed through the corridor wall lining
  return LEVELS.some((o) => o.z < l.z - 0.5 && c[2] > o.ramp.x0 - 0.05 && c[0] < o.ramp.x1 + 0.05 && c[3] > o.ramp.y0 + 0.01);
}

function plinths(l: Level, cars: CarPlace[]): PoseBox[] {
  const out: PoseBox[] = [];
  const carPolys = cars.map((c) => cornersOf(c.halfL, c.halfW, c));
  let i = 0;
  for (const c of l.columns) {
    if (nearStair(c) || onRampCol(l, c)) continue;
    const o = 0.01;
    const pose: Pose = { px: 0, py: 0, yaw: 0, floorY: l.z };
    const plinth: PoseBox = {
      ...pose,
      mat: "parkPlinth",
      x0: c[0] - o,
      y0: 0,
      z0: c[1] - o,
      x1: c[2] + o,
      y1: 0.08,
      z1: c[3] + o,
      support: "floor",
      id: `${l.id}-plinth-${i}`,
    };
    if (carPolys.some((p) => polysOverlap(boxCorners(plinth), p))) {
      i++;
      continue;
    }
    out.push(plinth);
    // Thin L (25 × 8 mm) on each arris, 8 mm proud — not a post standing off the face.
    const e = 0.025;
    const t = 0.008;
    const g0 = 0.08;
    const g1 = 0.88;
    const corners: Array<[number, number]> = [
      [c[0], c[1]],
      [c[2], c[1]],
      [c[0], c[3]],
      [c[2], c[3]],
    ];
    const signs: Array<[number, number]> = [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    corners.forEach(([x, y], k) => {
      const [sx, sy] = signs[k];
      out.push({
        ...pose,
        mat: "parkGuard",
        x0: Math.min(x - sx * t, x + sx * e),
        y0: g0,
        z0: Math.min(y, y + sy * t),
        x1: Math.max(x - sx * t, x + sx * e),
        y1: g1,
        z1: Math.max(y, y + sy * t),
        support: "trim",
        id: `${l.id}-guard-${i}-${k}a`,
      });
      out.push({
        ...pose,
        mat: "parkGuard",
        x0: Math.min(x, x + sx * t),
        y0: g0,
        z0: Math.min(y - sy * t, y + sy * e),
        x1: Math.max(x, x + sx * t),
        y1: g1,
        z1: Math.max(y - sy * t, y + sy * e),
        support: "trim",
        id: `${l.id}-guard-${i}-${k}b`,
      });
    });
    const band: Array<[number, number, number, number]> = [
      // (t59) 8 mm proud (was 3 mm): at 10–25 m the column's polygonOffset pulled the column
      // face in front of the 3 mm band and the "raya" vanished from far away
      [c[0] - 0.008, c[1] - 0.008, c[2] + 0.008, c[1] + 0.008],
      [c[0] - 0.008, c[3] - 0.008, c[2] + 0.008, c[3] + 0.008],
      [c[0] - 0.008, c[1], c[0] + 0.008, c[3]],
      [c[2] - 0.008, c[1], c[2] + 0.008, c[3]],
    ];
    band.forEach((leg, k) => {
      out.push({ ...pose, mat: "parkGold", x0: leg[0], y0: 0.9, z0: leg[1], x1: leg[2], y1: 0.918, z1: leg[3], support: "trim", id: `${l.id}-gold-${i}-${k}` });
    });
    i++;
  }
  return out;
}

const SPINES: Record<LevelId, Array<[number, number, number, number]>> = {
  S1: [
    [7.45, 24.0, 7.45, 38.2],
    [18.9, 3.4, 18.9, 26.35],
    [18.9, 31.4, 18.9, 38.5],
    [6.6, 26.1, 20.5, 26.1],
    [8.2, 33.75, 17.0, 33.75],
    [13.15, 24.8, 13.15, 32.2],
  ],
  S2: [
    [8.35, 31.45, 8.35, 38.6],
    [18.75, 3.4, 18.75, 26.35],
    [14.0, 24.9, 14.0, 36.6],
    [6.4, 26.05, 20.4, 26.05],
    [11.0, 33.95, 17.2, 33.95],
  ],
  S3: [
    [3.25, 32.2, 3.25, 38.4],
    [7.55, 24.2, 7.55, 37.6],
    [18.45, 3.5, 18.45, 26.3],
    [18.45, 31.4, 18.45, 37.6],
    [6.3, 26.0, 20.2, 26.0],
    [13.9, 33.9, 17.4, 33.9],
  ],
};

function aboveRamp(l: Level, x: number, y: number) {
  const i = ["S1", "S2", "S3"].indexOf(l.id);
  if (i <= 0) return false;
  const up = LEVELS[i - 1].ramp;
  return x > up.x0 - 0.15 && x < up.x1 + 0.15 && y > up.y0 - 0.15;
}

function laneBlocked(l: Level, x: number, y: number, motos: MotoPlace[]) {
  if (!pointInRing(x, y, l.outline)) return true;
  if (inRect([l.ramp.x0, l.ramp.y0, l.ramp.x1, D], x, y, 0.05)) return true;
  if (l.id === "S2" && inRect(VACIO_S2, x, y, 0.1)) return true;
  if (inRect(CORE.stair, x, y, 0.25) || inRect(CORE.lifts, x, y, 0.25) || inRect(CORE.east, x, y, 0.2)) return true;
  if (aboveRamp(l, x, y)) return true;
  for (const c of l.columns) if (inRect(c, x, y, 0.34)) return true;
  for (const s of l.stalls) if (inRect(s.rect, x, y, 0.02)) return true;
  for (const ring of l.walls) if (pointInPoly(x, y, ring)) return true;
  for (const m of motos) {
    const dx = x - m.px;
    const dy = y - m.py;
    const c = Math.cos(m.yaw);
    const s = Math.sin(m.yaw);
    const lx = dx * c + dy * s;
    const lz = -dx * s + dy * c;
    if (Math.abs(lx) <= m.halfL + 0.15 && Math.abs(lz) <= m.halfW + 0.15) return true;
  }
  return false;
}

function laneRuns(l: Level, motos: MotoPlace[]) {
  const runs: Array<[number, number, number, number]> = [];
  for (const spine of SPINES[l.id]) {
    const [x0, y0, x1, y1] = spine;
    const len = hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.ceil(len / 0.3));
    const at = (i: number) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n] as [number, number];
    let start: number | null = null;
    for (let i = 0; i <= n; i++) {
      const [x, y] = at(i);
      const bad = laneBlocked(l, x, y, motos);
      if (!bad && start === null) start = i;
      if ((bad || i === n) && start !== null) {
        const end = bad ? i - 1 : i;
        if (end - start >= 4) {
          const a = at(start);
          const b = at(end);
          runs.push([a[0], a[1], b[0], b[1]]);
        }
        start = null;
      }
    }
  }
  return runs;
}

function laneBoxes(l: Level, runs: Array<[number, number, number, number]>): PoseBox[] {
  const clear = l.ceiling - l.z;
  const out: PoseBox[] = [];
  runs.forEach((run, i) => {
    const alongY = Math.abs(run[3] - run[1]) > Math.abs(run[2] - run[0]);
    const len = hypot(run[2] - run[0], run[3] - run[1]);
    const pose: Pose = {
      px: (run[0] + run[2]) / 2,
      py: (run[1] + run[3]) / 2,
      yaw: alongY ? Math.PI / 2 : 0,
      floorY: l.z,
    };
    out.push({ ...pose, mat: "parkDuct", x0: -len / 2, y0: clear - 0.05, z0: -0.17, x1: len / 2, y1: clear, z1: 0.17, support: "ceiling", id: `${l.id}-duct-${i}` });
    out.push({ ...pose, mat: "parkHousing", x0: -len / 2, y0: clear - 0.09, z0: -0.07, x1: len / 2, y1: clear - 0.05, z1: 0.07, support: "trim", id: `${l.id}-house-${i}` });
    out.push({ ...pose, mat: "parkLedLane", x0: -len / 2 + 0.02, y0: clear - 0.105, z0: -0.035, x1: len / 2 - 0.02, y1: clear - 0.09, z1: 0.035, support: "trim", id: `${l.id}-led-${i}` });
  });
  return out;
}

function zebraBoxes(l: Level): PoseBox[] {
  const out: PoseBox[] = [];
  const y0 = 30.48;
  const y1 = 31.12;
  for (let x = 16.35, k = 0; x < 19.95; x += 0.72, k++) {
    const rect: Rect4 = [x, y0, x + 0.36, y1];
    if (l.columns.some((c) => polysOverlap(rectPoly(rect), rectPoly(c)))) continue;
    out.push({
      px: 0,
      py: 0,
      yaw: 0,
      floorY: l.z,
      mat: "parkLine",
      x0: rect[0],
      y0: 0.005,
      z0: rect[1],
      x1: rect[2],
      y1: 0.009,
      z1: rect[3],
      support: "paint",
      id: `${l.id}-zebra-${k}`,
    });
  }
  return out;
}

function motoLines(l: Level, motos: MotoPlace[]): PoseBox[] {
  const out: PoseBox[] = [];
  for (const m of motos) {
    const edges: Array<[number, number, number, number]> = [
      [-m.halfL, -m.halfW, m.halfL, -m.halfW + 0.045],
      [-m.halfL, m.halfW - 0.045, m.halfL, m.halfW],
      [-m.halfL, -m.halfW, -m.halfL + 0.045, m.halfW],
      [m.halfL - 0.045, -m.halfW, m.halfL, m.halfW],
    ];
    edges.forEach((e, i) => {
      out.push({
        px: m.px,
        py: m.py,
        yaw: m.yaw,
        floorY: l.z,
        mat: "parkLine",
        x0: e[0],
        y0: 0.005,
        z0: e[1],
        x1: e[2],
        y1: 0.009,
        z1: e[3],
        support: "paint",
        id: `${m.id}-line-${i}`,
      });
    });
  }
  return out;
}

function signsOf(l: Level, cars: CarPlace[]): SignSpec[] {
  const r = l.ramp;
  const name = l.id === "S1" ? "SÓTANO 1" : l.id === "S2" ? "SÓTANO 2" : "SÓTANO 3";
  const signs: SignSpec[] = [
    { id: `${l.id}-asc`, lines: ["ASCENSOR"], x: 18.1, y: 31.05, hz: 2.46, nx: 0, ny: 1, w: 1.15, hgt: 0.26, bg: "#14171c", fg: "#f3ecdf", hung: true },
    { id: `${l.id}-sal-n`, lines: ["SALIDA"], x: 18.85, y: 24.55, hz: 2.46, nx: 0, ny: 1, w: 0.92, hgt: 0.24, bg: "#14171c", fg: "#f4f6f8", hung: true },
    { id: `${l.id}-sal-s`, lines: ["SALIDA"], x: 18.85, y: 24.55, hz: 2.46, nx: 0, ny: -1, w: 0.92, hgt: 0.24, bg: "#14171c", fg: "#f4f6f8", hung: false },
    { id: `${l.id}-nivel`, lines: [name, "PARQUEADEROS"], x: (r.gx0 + r.gx1) / 2, y: r.y0 - 1.7, hz: 2.42, nx: 0, ny: 1, w: 1.35, hgt: 0.4, bg: "#1c1916", fg: "#e6d3a8", hung: true },
  ];
  let best: Rect4 | null = null;
  let bestD = Infinity;
  for (const c of l.columns) {
    if (nearStair(c) || onRampCol(l, c)) continue;
    const cx = (c[0] + c[2]) / 2;
    const cy = (c[1] + c[3]) / 2;
    const d = hypot(cx - 14, cy - 33);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  if (best && bestD < 8) {
    signs.push({
      id: `${l.id}-col-plate`,
      lines: [l.id],
      x: (best[0] + best[2]) / 2,
      y: best[1] - 0.012,
      hz: 1.42,
      nx: 0,
      ny: -1,
      w: 0.32,
      hgt: 0.16,
      bg: "#2a2724",
      fg: "#e4cc96",
      hung: false,
    });
  }
  return signs.filter((s) => !cars.some((c) => pointInPoly(s.x, s.y, cornersOf(c.halfL, c.halfW, c))));
}

function hangers(l: Level, signs: SignSpec[]): PoseBox[] {
  const clear = l.ceiling - l.z;
  return signs
    .filter((s) => s.hung)
    .map((s) => ({
      mat: "parkHousing",
      x0: s.x - 0.012,
      y0: s.hz + s.hgt / 2,
      z0: s.y - 0.012,
      x1: s.x + 0.012,
      y1: clear,
      z1: s.y + 0.012,
      px: 0,
      py: 0,
      yaw: 0,
      floorY: l.z,
      support: "ceiling" as const,
      id: `${s.id}-rod`,
    }));
}

export function dressLevel(l: Level): LevelDress {
  const hit = cache.get(l.id);
  if (hit) return hit;
  const cars = carsOf(l);
  const motos = motoLayout(l);
  const runs = laneRuns(l, motos);
  const boxes = [
    ...stopBoxes(l),
    ...plinths(l, cars),
    ...placeCabinets(l, cars, motos),
    ...placeWallbox(l, cars),
    ...laneBoxes(l, runs),
    ...zebraBoxes(l),
    ...motoLines(l, motos),
  ];
  const signs = signsOf(l, cars);
  boxes.push(...hangers(l, signs));
  const ledMeters = runs.reduce((s, r) => s + hypot(r[2] - r[0], r[3] - r[1]), 0);
  const d: LevelDress = {
    cars,
    motos,
    boxes,
    signs,
    ledMeters,
    freeStalls: FREE[l.id].length,
    freeMotos: motos.filter((m) => !m.occupied).length,
  };
  cache.set(l.id, d);
  return d;
}

export function allDress() {
  return LEVELS.map(dressLevel);
}

function obstacleRings(d: LevelDress): number[][][] {
  const rings: number[][][] = [];
  for (const c of d.cars) rings.push(cornersOf(c.halfL, c.halfW, c));
  for (const m of d.motos) if (m.occupied) rings.push(cornersOf(BIKE_HALF_L, BIKE_HALF_W, m));
  for (const b of d.boxes) {
    if (b.support !== "floor" && b.support !== "wall") continue;
    if (b.mat === "parkStop" || b.mat === "parkPlinth" || b.mat === "parkExt" || b.mat === "parkWallbox" || b.id.includes("cable") || b.id.includes("coil")) rings.push(boxCorners(b));
  }
  return rings;
}

function walkLevel(l: Level, d: LevelDress): string[] {
  const errors: string[] = [];
  if (Math.abs(BODY_RADIUS - 0.28) > 1e-9) errors.push(`BODY_RADIUS is ${BODY_RADIUS}, expected 0.28`);
  const col = makeCollider({ ...levelCollision(l), obstacles: obstacleRings(d) });
  const feet = () => l.z + 1;
  const STEP = 0.34;
  const xMin = -0.4;
  const yMin = -0.4;
  const nx = Math.ceil(29 / STEP);
  const ny = Math.ceil(45.2 / STEP);
  const at = (ix: number, iy: number) => [xMin + ix * STEP, yMin + iy * STEP] as [number, number];
  const idOf = (ix: number, iy: number) => iy * nx + ix;
  const free = new Uint8Array(nx * ny);
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const [x, y] = at(ix, iy);
      const inside = pointInRing(x, y, l.outline) || inRect([l.ramp.x0, l.ramp.y0 - 0.4, l.ramp.x1, D + 0.2], x, y);
      if (!inside) continue;
      const p = col.pushOut(x, y, feet());
      if (p.ok && hypot(p.x - x, p.y - y) < 0.025) free[idOf(ix, iy)] = 1;
    }
  }
  const r = l.ramp;
  const seeds: Array<[number, number]> = [
    [(r.gateX0 + r.gateX1) / 2, r.gateY - 0.65],
    [(r.x0 + r.x1) / 2, r.y0 - 0.85],
    [l.spawn.x, l.spawn.y],
  ];
  let start = -1;
  for (const [sx, sy] of seeds) {
    let best = -1;
    let bestD = 1.15;
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        if (!free[idOf(ix, iy)]) continue;
        const [x, y] = at(ix, iy);
        const dist = hypot(x - sx, y - sy);
        if (dist < bestD) {
          bestD = dist;
          best = idOf(ix, iy);
        }
      }
    }
    if (best >= 0) {
      start = best;
      break;
    }
  }
  if (start < 0) {
    errors.push(`${l.id}: ramp landing is not walkable`);
    return errors;
  }
  const seen = new Uint8Array(nx * ny);
  const q: number[] = [start];
  seen[start] = 1;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  let qh = 0;
  while (qh < q.length) {
    const cur = q[qh++];
    const ix = cur % nx;
    const iy = Math.floor(cur / nx);
    const [x, y] = at(ix, iy);
    for (const [dx, dy] of dirs) {
      const jx = ix + dx;
      const jy = iy + dy;
      if (jx < 0 || jy < 0 || jx >= nx || jy >= ny) continue;
      const id = idOf(jx, jy);
      if (!free[id] || seen[id]) continue;
      const [tx, ty] = at(jx, jy);
      const p = col.move(x, y, tx - x, ty - y, feet);
      if (hypot(p.x - tx, p.y - ty) < 0.09) {
        seen[id] = 1;
        q.push(id);
      }
    }
  }
  const reached = (gx: number, gy: number, rad: number) => {
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        if (!seen[idOf(ix, iy)]) continue;
        const [x, y] = at(ix, iy);
        if (hypot(x - gx, y - gy) <= rad) return true;
      }
    }
    return false;
  };
  if (!reached(18.1, 30.95, 1.05)) errors.push(`${l.id}: ramp does not reach the lift lobby`);
  for (const door of PARKING_DOORS.filter((d0) => d0.id.startsWith(l.id) && d0.kind === "fire")) {
    if (!reached(door.center[0], door.center[1], 1.35)) errors.push(`${l.id}: ramp does not reach ${door.id}`);
  }
  return errors;
}

export interface FleetReport {
  ok: boolean;
  errors: string[];
  cars: number;
  freeStalls: number;
  motos: number;
  freeMotos: number;
  stalls: number;
  motoCells: number;
  wallboxes: number;
  extinguishers: number;
  ledMeters: number;
  occupancy: number;
}

export function auditFleet(): FleetReport {
  const errors: string[] = [];
  let cars = 0;
  let freeStalls = 0;
  let motos = 0;
  let freeMotos = 0;
  let wallboxes = 0;
  let extinguishers = 0;
  let ledMeters = 0;
  const stalls = LEVELS.reduce((s, l) => s + l.stalls.length, 0);
  let motoCells = 0;
  for (const l of LEVELS) {
    const d = dressLevel(l);
    cars += d.cars.length;
    freeStalls += d.freeStalls;
    motoCells += d.motos.length;
    motos += d.motos.filter((m) => m.occupied).length;
    freeMotos += d.freeMotos;
    ledMeters += d.ledMeters;
    wallboxes += d.boxes.filter((b) => b.mat === "parkWallbox").length;
    extinguishers += d.boxes.filter((b) => b.mat === "parkExt" && b.support === "floor").length;
    if (d.ledMeters < 18) errors.push(`${l.id}: only ${d.ledMeters.toFixed(1)} m of lane LEDs`);
    if (!d.boxes.some((b) => b.mat === "parkWallbox")) errors.push(`${l.id}: missing EV wallbox`);
    if (d.boxes.filter((b) => b.id.includes("-ext-") && b.mat === "parkExt" && b.support === "floor").length < 2 && d.boxes.filter((b) => b.mat === "parkExt" && b.support === "floor").length < 2) {
      errors.push(`${l.id}: expected 2 extinguisher cabinets`);
    }
    const veh = vehiclePolys(d.cars, d.motos);
    const solids = [...solidRings(l), ...l.columns.map((c) => rectPoly(c).map((p) => [p[0], p[1]]))];
    const ramp = rectPoly([l.ramp.x0, l.ramp.y0, l.ramp.x1, l.ramp.y1]);
    for (const v of veh) {
      if (solids.some((ring) => hitsRing(v.poly, ring))) errors.push(`${v.id} overlaps a wall or column`);
      if (hitsRing(v.poly, ramp)) errors.push(`${v.id} overlaps the ramp`);
      for (const s of l.stalls) {
        const stall = d.cars.find((c) => c.id === `${l.id}-car-${s.n}`);
        if (stall && v.id === stall.id && v.poly.some((p) => p[0] < s.rect[0] - 0.02 || p[0] > s.rect[2] + 0.02 || p[1] < s.rect[1] - 0.02 || p[1] > s.rect[3] + 0.02)) {
          errors.push(`${v.id} leaves its stall`);
        }
      }
    }
    for (let i = 0; i < veh.length; i++) {
      for (let j = i + 1; j < veh.length; j++) {
        if (polysOverlap(veh[i].poly, veh[j].poly)) errors.push(`${veh[i].id} overlaps ${veh[j].id}`);
      }
    }
    for (const m of d.motos) {
      const cell = cellPoly(m);
      if (solids.some((ring) => hitsRing(cell, ring))) errors.push(`${m.id} cell overlaps a wall or column`);
      if (hitsRing(cell, ramp)) errors.push(`${m.id} cell overlaps the ramp`);
      if (l.stalls.some((s) => polysOverlap(cell, rectPoly(s.rect)))) errors.push(`${m.id} cell overlaps a stall`);
      if (m.occupied && (BIKE_HALF_L > m.halfL + 1e-6 || BIKE_HALF_W > m.halfW + 1e-6)) errors.push(`${m.id} bike larger than its cell`);
    }
    for (const b of d.boxes) {
      if (b.y0 < -1e-4) errors.push(`${b.id} dips below the floor (local y0 ${b.y0})`);
      if (b.support === "floor" && Math.abs(b.y0) > 1e-6) errors.push(`${b.id} floor contact is not on the slab`);
      if (b.support === "ceiling" && Math.abs(b.floorY + b.y1 - l.ceiling) > 1e-3) errors.push(`${b.id} does not meet the ceiling`);
      if (b.support === "wall" && (b.wallGap ?? 1) > 0.02) errors.push(`${b.id} wall gap ${(b.wallGap ?? 1).toFixed(3)} m`);
    }
    if (!d.signs.some((s) => s.lines[0] === "ASCENSOR")) errors.push(`${l.id}: missing ASCENSOR sign`);
    if (!d.signs.some((s) => s.lines[0] === "SALIDA")) errors.push(`${l.id}: missing SALIDA sign`);
    errors.push(...walkLevel(l, d));
  }
  const occ = stalls === 0 ? 0 : cars / stalls;
  if (occ < 0.6 || occ > 0.7) errors.push(`car occupancy ${(occ * 100).toFixed(1)}% is outside 60–70%`);
  const mocc = motoCells === 0 ? 0 : motos / motoCells;
  if (mocc < 0.55 || mocc > 0.75) errors.push(`moto occupancy ${(mocc * 100).toFixed(1)}% is outside a natural mix`);
  if (wallboxes < 2 || wallboxes > 3) errors.push(`expected 2–3 wallboxes, got ${wallboxes}`);
  return {
    ok: errors.length === 0,
    errors,
    cars,
    freeStalls,
    motos,
    freeMotos,
    stalls,
    motoCells,
    wallboxes,
    extinguishers,
    ledMeters,
    occupancy: occ,
  };
}
