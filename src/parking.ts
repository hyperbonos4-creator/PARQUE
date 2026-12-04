/**
 * Parking levels (sótanos S1, S2, S3) from the DWG, as extracted by scripts/extract-sotanos.py
 * into src/data/sotanos.geometry.json. Pure data and functions (no three.js), so the scene, the
 * walk collider, main.ts and scripts/verify.ts share the same numbers.
 *
 * Same plan frame as nivel1.geometry.json (+x toward the high end of the rear street, +y toward
 * that street; the rear face is y = D = 44.389). Levels N−3.00 / N−6.00 / N−9.00 (AR_07),
 * 3.00 m floor to floor, slabs 0.22 m (measured on the AR_07 section).
 *
 * Each level is entered from the rear street through its rolling door (PS-ARQ-PUERTAS, 0.15 m,
 * at y = 39.889) and the ramp of the X-253 block between that door and the street face (4.50 m).
 * The street heights at the jambs are Andrea's (t33/t41): S1 1.15 m below its floor (the ramp
 * goes down to the street), S2 1.00 m below, S3 1.06 m above (the ramp goes up to the street).
 * The ramp is a ruled surface: level floor at the door, street profile (rear.ts streetZ) at the face.
 */
import data from "./data/sotanos.geometry.json" with { type: "json" };
import geom from "./data/nivel1.geometry.json" with { type: "json" };
import { gateFaceZ, rearGround, streetZ } from "./rear.ts";
import type { DoorDef, DoorLeaf } from "./doors.ts";
import type { CollisionGeom } from "./collision.ts";

export type LevelId = "S1" | "S2" | "S3";
export type Rect4 = [number, number, number, number];

export const D = geom.footprint.depth;
export const W = geom.footprint.width;
export const SLAB_T = data.slabThickness;
export const FLOOR_TO_FLOOR = data.floorToFloor;
export const LEVEL_IDS: LevelId[] = ["S1", "S2", "S3"];

type RawLevel = (typeof data.levels)[number];

export interface Stall {
  n: number;
  rect: Rect4;
  /** End with the wheel stops (against the wall); the number is painted near the other end. */
  back: "x0" | "x1" | "y0" | "y1";
  numberAt: [number, number];
  stops: Rect4[];
}

export interface Ramp {
  /** Corridor in plan: x0..x1 between the ramp walls, from the door line y0 to the street face y1 = D. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Opening in the street face (DWG door / X-253 block width). */
  gx0: number;
  gx1: number;
  /** Floor of the level at the door. */
  z: number;
  /** Street height at the two jambs (rear.ts). */
  zJamb0: number;
  zJamb1: number;
  run: number;
  /** Signed slopes (rise from the street to the floor over the run) at the jambs and on the axis. */
  slope0: number;
  slope1: number;
  slopeMid: number;
  /** Seen from the street: "sube" (the floor is above the street) or "baja". */
  dir: "sube" | "baja";
  /**
   * Vehicle gate (t47): plane y = gateY where the corridor walls begin (the DWG rolling-door line
   * 39.889 has no walls beside it, so a gate there left walk-around gaps), spanning the clear
   * width gateX0..gateX1 between the walls (S2: the cross wall 0.794–6.329 closes the part of
   * the corridor west of its door).
   */
  gateY: number;
  gateX0: number;
  gateX1: number;
  /**
   * Longitudinal profile (t51/t52): level side to side. Flat landing at the floor from the door
   * line to yLand (the gate line + 0.30 m), then a parabolic vertical curve of length lc, a
   * constant grade, a second curve, and the street face at zFace (street on the opening axis).
   */
  zFace: number;
  yLand: number;
  lc: number;
  /** Signed constant grade of the sloped part (rise toward the street per metre). */
  grade: number;
}

/** Plan offset of a street-wall gate (S3) from the inner wall line D (wall D-0.05..D+0.22). */
export const GATE_IN_WALL = 0.03;
/** Vertical transition curve at each end of the sloped part of the ramps (m). */
export const RAMP_CURVE = 0.6;
/** Landing past the gate line before the slope starts (m). */
export const RAMP_LANDING_PAST_GATE = 0.3;

/** Height of a ramp's surface at plan y (independent of x: no cross-fall). */
export function rampProfile(r: Ramp, y: number): number {
  if (y <= r.yLand) return r.z;
  const ls = r.y1 - r.yLand;
  const s = Math.min(y, r.y1) - r.yLand;
  const g = r.grade;
  const lc = r.lc;
  if (s < lc) return r.z + (g * s * s) / (2 * lc);
  if (s > ls - lc) return r.zFace - (g * (ls - s) * (ls - s)) / (2 * lc);
  return r.z + (g * lc) / 2 + g * (s - lc);
}

export interface Level {
  id: LevelId;
  label: string;
  z: number;
  /** Underside of the slab above (clear height = ceiling - z). */
  ceiling: number;
  raw: RawLevel;
  walls: number[][][];
  outline: number[][];
  columns: Rect4[];
  stalls: Stall[];
  motos: [number, number][];
  arrows: number[][][];
  ramp: Ramp;
  lifts: Rect4[];
  /** Holes through the floor slab of this level (stair and lift shafts, the S2 vacío). */
  slabHoles: Rect4[];
  /** Stair flights and the upper landing (not walkable from this level). */
  stairBlocks: Rect4[];
  /**
   * Walls of the sheets missing from the basement DWG layers: south and north walls of the core
   * stair (hatched on AR_01 / AR_02 for S1–S3, same as the N1 DWG walls of the core).
   */
  sheetWalls: number[][][];
  /** Shut containers of the S1 container room (0.58 x 1.08 A-MUROS rectangles, not walls). */
  containers: Rect4[];
  spawn: { x: number; y: number; yaw: number };
  street: { x: number; y: number; yaw: number };
}

const dedupe = (ring: number[][]) => ring.filter((p, i) => i === 0 || p[0] !== ring[i - 1][0] || p[1] !== ring[i - 1][1]).filter((p, i, a) => i < a.length - 1 || p[0] !== a[0][0] || p[1] !== a[0][1]);
const rectOf = (ring: number[][]): Rect4 => [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))];

/** Core shafts (DWG: stair blocks E_piso1a2 / E_tipica and the lift box of PS-ARQ-MUROS), inner faces. */
export const CORE = {
  stair: [11.651, 27.729, 15.801, 30.129] as Rect4,
  lifts: [15.951, 27.729, 20.261, 30.279] as Rect4,
  east: [21.156, 21.459, 25.256, 23.859] as Rect4,
};
/** Core-stair walls of AR_01 / AR_02 (sheet hatch, registration ≤ 1 cm) at the N1 DWG coordinates. */
export const CORE_STAIR_WALLS: Rect4[] = [
  [11.549, 27.577, 15.951, 27.731],
  [11.553, 30.13, 15.802, 30.279],
];
/** S2 "vacio" over the S3 ramp (between MUROS 1.31–1.46 / 5.026–5.176 and A-MUROS y 40.689–40.839). */
export const VACIO_S2: Rect4 = [1.46, 40.839, 5.026, D];

function rampOf(raw: RawLevel, z: number): Ramp {
  const r = raw.ramp as number[];
  const gx0 = r[0];
  const gx1 = r[2];
  // Corridor walls of the DWG (MUROS 0.15 m) on each side of the opening: the nearest thin wall
  // running along the ramp. The S2 corridor is wider than its door (wall at x 5.176, pier
  // 5.026–6.329 on the street face).
  let x0 = -Infinity;
  let x1 = Infinity;
  for (const w of raw.walls) {
    const [a, b, c, d] = rectOf(w.ring);
    if (c - a > 0.3 || d - b < 2 || d < r[1] + 0.5 || b > D - 0.5) continue;
    if (c <= gx0 + 0.01) x0 = Math.max(x0, c);
    if (a >= gx1 - 0.01) x1 = Math.min(x1, a);
  }
  if (!Number.isFinite(x0)) x0 = gx0;
  if (!Number.isFinite(x1)) x1 = gx1;
  // gate line: start of the corridor walls; clear span trimmed by walls crossing that line
  let gateY = r[1];
  for (const w of raw.walls) {
    const [a, b, c, d] = rectOf(w.ring);
    if (c - a > 0.3 || d - b < 2 || d < r[1] + 0.5 || b > D - 0.5) continue;
    if (Math.abs(c - x0) < 0.02 || Math.abs(a - x1) < 0.02) gateY = Math.max(gateY, b);
  }
  gateY += 0.075;
  let gateX0 = x0;
  let gateX1 = x1;
  for (const w of raw.walls) {
    const [a, b, c, d] = rectOf(w.ring);
    if (b > gateY || d < gateY || c <= x0 + 0.01 || a >= x1 - 0.01) continue;
    if (a <= x0 + 0.01) gateX0 = Math.max(gateX0, c);
    else if (c >= x1 - 0.01) gateX1 = Math.min(gateX1, a);
  }
  const run = r[3] - r[1];
  const zJamb0 = streetZ(gx0);
  const zJamb1 = streetZ(gx1);
  const zMid = streetZ((gx0 + gx1) / 2);
  const id = raw.id as "S1" | "S2" | "S3";
  const zFace = gateFaceZ(id);
  let yLand = gateY + RAMP_LANDING_PAST_GATE;
  // (t53) S3 goes DOWN from the street: its gate stands in the street wall, on the level ramp end
  // (zFace), so the drum hides behind the facade head (the opening is 4 m tall there: a gate at
  // the corridor walls showed its housing and bar through it). Its level landing is then the
  // street end (flat in the wall thickness, gate line), and the slope uses the whole DWG run
  // from the floor of the level (1.40 m in 4.50 m instead of 3.30 m).
  if (zMid > z) {
    yLand = r[1];
    gateY = D + GATE_IN_WALL;
    gateX0 = gx0;
    gateX1 = gx1;
  }
  const lc = RAMP_CURVE;
  const grade = (zFace - z) / (r[3] - yLand - lc);
  return {
    x0,
    x1,
    y0: r[1],
    y1: r[3],
    gx0,
    gx1,
    z,
    zJamb0,
    zJamb1,
    run,
    slope0: (z - zJamb0) / run,
    slope1: (z - zJamb1) / run,
    slopeMid: (z - zMid) / run,
    dir: zMid < z ? "sube" : "baja",
    gateY,
    gateX0,
    gateX1,
    zFace,
    yLand,
    lc,
    grade,
  };
}

function build(): Level[] {
  return data.levels.map((raw) => {
    const id = raw.id as LevelId;
    const z = raw.z;
    const ceiling = z + FLOOR_TO_FLOOR - SLAB_T;
    const containers: Rect4[] = [];
    const walls: number[][][] = [];
    for (const w of raw.walls) {
      const r = rectOf(w.ring);
      const ww = r[2] - r[0];
      const hh = r[3] - r[1];
      // S1 container room: three 0.58 x 1.08 boxes drawn in A-MUROS are the shut containers
      if (Math.abs(ww - 0.58) < 0.02 && Math.abs(hh - 1.08) < 0.02) containers.push(r);
      else walls.push(dedupe(w.ring));
    }
    const ramp = rampOf(raw, z);
    const holes: Rect4[] = [CORE.stair, CORE.lifts, CORE.east];
    if (id === "S2") holes.push(VACIO_S2);
    const stairBlocks: Rect4[] = [
      [12.701, 27.729, 15.801, 30.129],
      [11.651, 28.929, 12.701, 30.129],
      [22.156, 21.459, 25.256, 23.859],
      [21.156, 22.659, 22.156, 23.859],
    ];
    const mx = (ramp.gx0 + ramp.gx1) / 2;
    return {
      id,
      label: { S1: "Sótano 1", S2: "Sótano 2", S3: "Sótano 3" }[id],
      z,
      ceiling,
      raw,
      walls,
      outline: dedupe(raw.outline as number[][]),
      columns: raw.columns as Rect4[],
      stalls: raw.stalls.map((s) => ({ n: s.n, rect: s.rect as Rect4, back: s.back as Stall["back"], numberAt: s.numberAt as [number, number], stops: s.stops as Rect4[] })),
      motos: raw.motos as [number, number][],
      arrows: raw.arrows as number[][][],
      ramp,
      lifts: raw.lifts as Rect4[],
      slabHoles: holes,
      stairBlocks,
      sheetWalls: CORE_STAIR_WALLS.map((r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]),
      containers,
      // inside, just past the rolling door, looking into the level (toward -y)
      spawn: { x: mx, y: ramp.y0 - 1.6, yaw: Math.PI },
      // on the rear street in front of the opening, looking in (toward -y)
      street: { x: mx, y: D + 4.2, yaw: Math.PI },
    };
  });
}

export const LEVELS: Level[] = build();
export const LEVEL_BY_ID: Record<LevelId, Level> = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<LevelId, Level>;

/** Height of the ramp surface of a level at (x, y), or null outside its corridor. */
export function rampZ(l: Level, x: number, y: number): number | null {
  const r = l.ramp;
  if (x < r.x0 - 0.01 || x > r.x1 + 0.01 || y < r.y0 || y > r.y1 + 0.3) return null;
  return rampProfile(r, y);
}

/** Floor height of a level at (x, y) (its slab, or its ramp). */
export function levelGround(l: Level, x: number, y: number): number {
  const rz = rampZ(l, x, y);
  if (rz !== null) return rz;
  if (y > D + 0.05) return rearGround(x, y);
  return l.z;
}

/** True if (x, y) is in the street opening of the level's ramp (the walk enters / leaves there). */
export function inOpening(l: Level, x: number, margin = 0.25) {
  return x > l.ramp.gx0 + margin && x < l.ramp.gx1 - margin;
}

/** Level whose rear opening contains x (the walk switches to it when it crosses the face line). */
export function openingAt(x: number): Level | null {
  return LEVELS.find((l) => inOpening(l, x)) ?? null;
}

const ringOf = (r: Rect4) => [
  [r[0], r[1]],
  [r[2], r[1]],
  [r[2], r[3]],
  [r[0], r[3]],
];

/**
 * Collision barriers of a level: its DWG walls, the 40 columns, the outline (open at the
 * ramp opening) and the containers (stairs and lifts: src/vertical.ts).
 */
export function levelBarriers(l: Level): number[][][] {
  // The stair wells, the lift fronts (landing doors) and the cars are handled by the walker of
  // src/vertical.ts (stairs between the levels, lifts that move): not barriers of the level.
  const out: number[][][] = [...l.walls, ...l.sheetWalls, ...l.containers.map(ringOf), ...lowHeadroom(l).map(ringOf)];
  // outline as open segments, cut at the opening on the rear face
  const o = l.outline;
  for (let i = 0; i < o.length; i++) {
    const a = o[i];
    const b = o[(i + 1) % o.length];
    if (Math.abs(a[1] - D) < 0.02 && Math.abs(b[1] - D) < 0.02) {
      const xa = Math.min(a[0], b[0]);
      const xb = Math.max(a[0], b[0]);
      if (xa < l.ramp.x0) out.push([[xa, D], [l.ramp.x0, D], [xa, D]]);
      if (xb > l.ramp.x1) out.push([[l.ramp.x1, D], [xb, D], [l.ramp.x1, D]]);
      continue;
    }
    out.push([a, b, a]);
  }
  return out;
}

/**
 * Walk level after a step: from the rear street (N1 frame, `onStreet` = the ground in front of
 * the face is the street) into the basement whose opening contains x when the walker crosses
 * the street face, and back to N1 once past the face again (0.15 m hysteresis).
 */
export function nextWalkLevel(level: "N1" | LevelId, x: number, y: number, onStreet: boolean): "N1" | LevelId {
  if (level === "N1") {
    if (onStreet && y < D + 0.05 && y > D - 1) return openingAt(x)?.id ?? "N1";
    return "N1";
  }
  return y > D + 0.1 ? "N1" : level;
}

/** Clear height a person needs under the ramp slab of the level above (walk barrier below it). */
export const MIN_HEADROOM = 2.0;

/**
 * Part of a level under the ramp of the level above where the ramp underside comes lower than
 * MIN_HEADROOM over the floor (the S1 ramp hangs into S2, the S2 ramp into S3).
 */
export function lowHeadroom(l: Level): Rect4[] {
  const i = LEVEL_IDS.indexOf(l.id);
  if (i <= 0) return [];
  const up = LEVELS[i - 1];
  const r = up.ramp;
  if (r.dir !== "sube") return [];
  // first y where the ramp underside comes below l.z + MIN_HEADROOM (the profile falls monotonically)
  const lim = l.z + MIN_HEADROOM + SLAB_T;
  if (r.zFace >= lim) return [];
  let y = r.y0;
  while (y < r.y1 && rampProfile(r, y) >= lim) y += 0.01;
  return [[r.x0, y, r.x1, D]];
}

/** Lowest clear height under the ramp of the level above (metres), or null if none. */
export function minHeadroom(l: Level): number | null {
  const i = LEVEL_IDS.indexOf(l.id);
  if (i <= 0) return null;
  const up = LEVELS[i - 1];
  if (up.ramp.dir !== "sube") return null;
  return up.ramp.zFace - SLAB_T - l.z;
}

/** Walk collider input of a level (collision.ts): its own barriers, columns, gate and doors. */
export function levelCollision(l: Level): CollisionGeom {
  return {
    footprint: { width: W, depth: D },
    walls: levelBarriers(l),
    fronts: [],
    partitions: [],
    columns: l.columns,
    gates: [{ x0: l.ramp.gx0, x1: l.ramp.gx1, sill: l.z, head: GATE_HEAD[l.id] }],
    solidZone: { x0: -6, y0: -6, x1: W + 6, y1: D + 0.3 },
    doorLeaves: PARKING_DOORS.filter((d) => d.id.startsWith(l.id)).flatMap((d) => d.leaves.map((q) => ({ id: d.id, ...q.rect }))),
  };
}

/** Head of the three street openings (nivel1.geometry.json gates). */
export const GATE_HEAD: Record<LevelId, number> = Object.fromEntries(geom.gates.map((g) => [g.id, g.head])) as Record<LevelId, number>;

/** Stall under (x, y) on a level, if any. */
export function stallAt(l: Level, x: number, y: number): Stall | null {
  return l.stalls.find((s) => x >= s.rect[0] && x <= s.rect[2] && y >= s.rect[1] && y <= s.rect[3]) ?? null;
}

/** Stall counts per level as drawn (24 numbered 5.00 x 2.50 stalls each) and the MOTOS areas. */
export const STALL_COUNTS: Record<LevelId, number> = Object.fromEntries(LEVELS.map((l) => [l.id, l.stalls.length])) as Record<LevelId, number>;

// ------------------------------------------------------------------ doors of the basements
/**
 * Hinged doors of the sótanos, from the DWG door blocks (PS-ARQ-PUERTAS): the closed leaf
 * rectangle and the swing quadrant of each insert. Same door system as Nivel 1 (doors.ts):
 * closed at load, E opens/closes, 90° in 0.6 s, a barrier while closed.
 *  - *U833 (1.00 m): the doors of both stairs on every level (steel, "SALIDA DE EMERGENCIA");
 *  - *U832 + *U831 (2 x 0.85 m, S1): container room of the waste chutes ("CONTENEDORES SHUT");
 *  - *U830 (0.90 m, S1): cuarto técnico.
 */
function parkingDoors(): DoorDef[] {
  const out: DoorDef[] = [];
  for (const l of LEVELS) {
    const leaves: Array<{ leaf: DoorLeaf; block: string }> = [];
    for (const d of l.raw.doors) {
      if (!d.leafRect) continue;
      const sw = d.swing as Rect4;
      const lr = d.leafRect as Rect4;
      const h = d.hinge as [number, number];
      const vertical = lr[3] - lr[1] > lr[2] - lr[0];
      const len = vertical ? sw[3] - sw[1] : sw[2] - sw[0];
      const scx = (sw[0] + sw[2]) / 2;
      const scy = (sw[1] + sw[3]) / 2;
      const c: [number, number] = vertical ? [0, Math.sign(scy - h[1])] : [Math.sign(scx - h[0]), 0];
      const o: [number, number] = vertical ? [Math.sign(scx - h[0]), 0] : [0, Math.sign(scy - h[1])];
      const pivot: [number, number] = vertical ? [(lr[0] + lr[2]) / 2, h[1]] : [h[0], (lr[1] + lr[3]) / 2];
      const sign = c[0] * o[1] - c[1] * o[0] > 0 ? 1 : -1;
      const q: [number, number] = [pivot[0] + c[0] * len, pivot[1] + c[1] * len];
      const t = 0.03;
      const rect = {
        x0: Math.min(pivot[0], q[0]) - (c[0] === 0 ? t : 0),
        x1: Math.max(pivot[0], q[0]) + (c[0] === 0 ? t : 0),
        y0: Math.min(pivot[1], q[1]) - (c[1] === 0 ? t : 0),
        y1: Math.max(pivot[1], q[1]) + (c[1] === 0 ? t : 0),
      };
      leaves.push({ block: d.block, leaf: { id: "", pivot, baseYaw: -Math.atan2(c[1], c[0]), sign, len, rect, height: 2.1 } });
    }
    let fire = 0;
    const stair = leaves.filter((q) => q.block === "*U833").sort((a, b) => a.leaf.pivot[0] - b.leaf.pivot[0]);
    for (const q of stair) {
      const id = `${l.id}-fire-${++fire}`;
      q.leaf.id = id;
      out.push({ id, kind: "fire", label: fire === 1 ? `Escalera común · Nivel 1 / sótanos (${l.id})` : `Escalera de emergencia · salida (${l.id})`, leaves: [q.leaf], center: [(q.leaf.rect.x0 + q.leaf.rect.x1) / 2, (q.leaf.rect.y0 + q.leaf.rect.y1) / 2] });
    }
    const dbl = leaves.filter((q) => q.block === "*U832" || q.block === "*U831").sort((a, b) => a.leaf.pivot[1] - b.leaf.pivot[1]);
    if (dbl.length === 2) {
      const id = `${l.id}-shuts`;
      dbl.forEach((q, i) => (q.leaf.id = `${id}-${"ab"[i]}`));
      const cx = dbl.reduce((s, q) => s + (q.leaf.rect.x0 + q.leaf.rect.x1) / 2, 0) / 2;
      const cy = dbl.reduce((s, q) => s + (q.leaf.rect.y0 + q.leaf.rect.y1) / 2, 0) / 2;
      out.push({ id, kind: "tech", label: `Cuarto de contenedores de los shuts (${l.id})`, leaves: dbl.map((q) => q.leaf), center: [cx, cy] });
    }
    // vehicle gate of the ramp corridor (t47): a rolling steel gate, E opens/closes it
    {
      const r = rampOf(l.raw, l.z);
      const id = `${l.id}-gate`;
      const rect = { x0: r.gateX0 - 0.03, x1: r.gateX1 + 0.03, y0: r.gateY - 0.03, y1: r.gateY + 0.03 };
      out.push({ id, kind: "gate", label: `Portón vehicular (${l.id})`, leaves: [{ id, pivot: [r.gateX0, r.gateY], baseYaw: 0, sign: 1, len: r.gateX1 - r.gateX0, rect, height: 2.6 }], center: [(r.gateX0 + r.gateX1) / 2, r.gateY] });
    }
    for (const q of leaves.filter((q) => q.block === "*U830")) {
      const id = `${l.id}-tech`;
      q.leaf.id = id;
      out.push({ id, kind: "tech", label: `Cuarto técnico (${l.id})`, leaves: [q.leaf], center: [(q.leaf.rect.x0 + q.leaf.rect.x1) / 2, (q.leaf.rect.y0 + q.leaf.rect.y1) / 2] });
    }
  }
  return out;
}

export const PARKING_DOORS: DoorDef[] = parkingDoors();
/** Level of each basement door id. */
export const DOOR_LEVEL: Record<string, LevelId> = Object.fromEntries(PARKING_DOORS.map((d) => [d.id, d.id.slice(0, 2) as LevelId]));
export const PARKING_LEAF_TO_DOOR: Record<string, string> = Object.fromEntries(PARKING_DOORS.flatMap((d) => d.leaves.map((l) => [l.id, d.id])));
