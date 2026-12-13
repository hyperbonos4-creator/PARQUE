/**
 * Shared stair drawing for the basements, N1→P2 and the tower (both U stairs, every floor).
 *
 *  - solidFlight: ONE monolithic stepped concrete flight (one extruded zigzag profile: solid risers,
 *    treads, smooth sloped soffit underneath), a stone tread plate with a small nosing overhang on
 *    each step and an optional anti-slip / nosing strip. No gaps, no loose boards over a plank.
 *  - landingSlab: solid landing with a stone finish.
 *  - the railing: ONE data model (RailSeg / NewelPost) shared by the renderer and scripts/verify.ts.
 *    Every rail follows ONE flight's pitch (or is level on a landing), ends on a post or a wall
 *    bracket and never crosses another rail; one post per floor at the stair eye, shared by the
 *    flight that arrives and the flight that leaves.
 */
import * as THREE from "three";
import { FLOOR_Z, GUARD_H, N1_P2_FLIGHT1, N1_P2_FLIGHT2, n1p2Start, n1p2Tread1, n1p2Tread2, riserOf, type StairCore } from "../../vertical.ts";

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => THREE.BufferGeometry;

/** South edge of a flight: flush with the core on the common stair (open to the vacío). */
export const flightY0 = (c: StairCore) => (c.id === "core" ? c.y0 : c.y0 - 0.02);
export const flightY1 = (c: StairCore) => c.y1 + 0.02;

/** Vertical depth of the waist slab under the notches of the steps (concrete soffit). */
export const FLIGHT_WAIST = 0.15;
/** Stone tread plate thickness and nosing overhang over the riser. */
export const TREAD_PLATE = 0.03;
export const TREAD_NOSE = 0.02;

/** One straight flight of equal steps: `n` treads from the first riser at `x0`, rising towards `dir`. */
export interface Flight {
  x0: number;
  dir: 1 | -1;
  T: number;
  R: number;
  n: number;
  /** height of the surface the first riser rises from (floor or landing) */
  h0: number;
}
/** Nosing line (top-front edge of every tread) at plan x. */
export const nosingAt = (f: Flight, x: number) => f.h0 + f.R + (f.dir * (x - f.x0) * f.R) / f.T;
/** Top of the tread under plan x (clamped to the flight). */
export function treadTopAt(f: Flight, x: number) {
  const i = Math.min(f.n, Math.max(1, Math.floor((f.dir * (x - f.x0)) / f.T + 1e-6) + 1));
  return f.h0 + i * f.R;
}
export const flightEndX = (f: Flight) => f.x0 + f.dir * f.n * f.T;

/** Closed prism from a polygon in (plan x, height), extruded along plan y from y0 to y1. */
export function xzPrism(pts: Array<[number, number]>, y0: number, y1: number) {
  const shape = new THREE.Shape(pts.map(([x, h]) => new THREE.Vector2(x, h)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, y0);
  return g;
}

export interface FlightStyle {
  y0: number;
  y1: number;
  /** concrete of the body (risers, waist) and of the stone tread plates */
  body: string;
  tread: string;
  /** nosing / anti-slip strip (yellow on the emergency stair, dark on the common one) */
  strip?: string;
}

/**
 * Monolithic stepped flight. The profile is one polygon: zigzag top (each tread top lowered by the
 * plate thickness), vertical end faces and a straight sloped soffit parallel to the nosing line
 * (waist `FLIGHT_WAIST` under the notches). The stone plates sit on the treads and overhang the riser.
 */
export function solidFlight(put: Put, box: Box, f: Flight, st: FlightStyle) {
  const X = (s: number) => f.x0 + f.dir * s;
  const top = (i: number) => f.h0 + i * f.R;
  const pts: Array<[number, number]> = [[X(0), f.h0 - FLIGHT_WAIST]];
  for (let i = 1; i <= f.n; i++) {
    pts.push([X((i - 1) * f.T), top(i) - TREAD_PLATE]);
    pts.push([X(i * f.T), top(i) - TREAD_PLATE]);
  }
  pts.push([X(f.n * f.T), top(f.n) - FLIGHT_WAIST]);
  put(st.body, xzPrism(pts, st.y0, st.y1));
  for (let i = 1; i <= f.n; i++) {
    const xf = X((i - 1) * f.T) - f.dir * TREAD_NOSE;
    const xb = X(i * f.T);
    put(st.tread, box(Math.min(xf, xb), top(i) - TREAD_PLATE, st.y0, Math.max(xf, xb), top(i), st.y1));
    if (st.strip) {
      const xs = xf + f.dir * 0.005;
      const xe = xf + f.dir * 0.05;
      put(st.strip, box(Math.min(xs, xe), top(i), st.y0 + 0.05, Math.max(xs, xe), top(i) + 0.003, st.y1 - 0.05));
    }
  }
}

/** Solid landing slab with a stone finish and clean edges (no overflow past `y0`/`y1`). */
export function landingSlab(put: Put, box: Box, x0: number, y0: number, x1: number, y1: number, top: number, thick = FLIGHT_WAIST + 0.19, body = "concrete", finish = "stone") {
  put(body, box(x0, top - thick, y0, x1, top - TREAD_PLATE, y1));
  put(finish, box(x0, top - TREAD_PLATE, y0, x1, top, y1));
}

// ---------------------------------------------------------------------------------------------
// Railing of the U stairs (Luisa 4-dic-2026, again 11-dic-2026: doubled posts, crossed rails).
// Plan (DWG AR_01/AR_02 and the tower sheets): two flights per storey around a 0.10 m eye at
// y = yd, flight A rising east from the floor landing (x ≤ n0) to the mid landing (x ≥ n7),
// flight B rising west back to the floor landing of the storey above.
// ---------------------------------------------------------------------------------------------
export type V3 = [number, number, number]; // plan x, plan y, height
export interface RailSeg {
  a: V3;
  b: V3;
  kind: "eye" | "wall" | "guard";
  /** what each end rests on */
  endA: "newel" | "wall" | "rail";
  endB: "newel" | "wall" | "rail";
  /** flight whose treads the balusters stand on (none: level, standing on `a[2] - GUARD_H`) */
  flight?: Flight;
}
export interface NewelPost {
  x: number;
  y: number;
  z0: number;
  z1: number;
  /** half sizes in plan (default: the eye post, 0.035 x 0.05) */
  hx?: number;
  hy?: number;
  /** false: the post exists (rails end on it) but another piece of the stair draws it (one post per floor) */
  draw: boolean;
}
export interface StairCoreLike {
  id: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  n0: number;
  n7: number;
  yd: number;
}
/** Eye rails sit over the inner edge of each flight (flights stop 0.05 either side of yd). */
export const EYE_OFF = 0.06;
export const WALL_RAIL_H = 0.9;
export const RAIL_T = 0.05;
const POST_TOP = 0.03;

interface PlanIn {
  A: Flight;
  B: Flight;
  /** height of the mid landing, and of the floor the flights start from / arrive at */
  zLand: number;
  zFloor: number;
  zTopFloor: number;
  /** the storey's top post (the floor above) is drawn by this plan */
  drawTop: boolean;
  /**
   * Common stair on the tower floors (Piso 2 up): there is NO wall on the north side of the well
   * (the landing opens into the corridor, torre.ts openCommonArrival), so flight B, its landing and
   * the corridor slab edge are open drops (Luisa 13-dic-2026: "escaleras incompletas") → balustrade.
   */
  openNorth?: boolean;
}

/** Offset (m) of the corridor-edge guard over the slab, north of the well (the slab edge is c.y1). */
export const EDGE_OFF = 0.04;

function buildPlan(c: StairCoreLike, p: PlanIn): { rails: RailSeg[]; newels: NewelPost[] } {
  const H = GUARD_H;
  const { A, B } = p;
  const yA = c.yd - EYE_OFF;
  const yB = c.yd + EYE_OFF;
  const rails: RailSeg[] = [];
  const newels: NewelPost[] = [];
  const aStart = Math.max(A.x0, c.n0);
  const bEnd = Math.max(flightEndX(B), c.n0);
  const eyeA: RailSeg = { a: [aStart, yA, nosingAt(A, aStart) + H], b: [c.n7, yA, nosingAt(A, c.n7) + H], kind: "eye", endA: "newel", endB: "newel", flight: A };
  const eyeB: RailSeg = { a: [c.n7, yB, nosingAt(B, c.n7) + H], b: [bEnd, yB, nosingAt(B, bEnd) + H], kind: "eye", endA: "newel", endB: "newel", flight: B };
  rails.push(eyeA, eyeB);
  // ONE post per floor at the eye (foot of A / top of B), one at the mid landing
  newels.push({ x: c.n0, y: c.yd, z0: p.zFloor, z1: eyeA.a[2] + POST_TOP, draw: true });
  newels.push({ x: c.n7, y: c.yd, z0: p.zLand, z1: eyeB.a[2] + POST_TOP, draw: true });
  const topPost: NewelPost = { x: c.n0, y: c.yd, z0: p.zTopFloor, z1: p.zTopFloor + H + POST_TOP, draw: p.drawTop };
  newels.push(topPost);
  const xTop = bEnd;
  // wall rails: south wall along flight A, round the mid landing, north wall along flight B
  const ys = c.y0 + 0.06;
  const yn = c.y1 - 0.06;
  const xf = c.x1 - 0.06;
  const hLand = p.zLand + WALL_RAIL_H;
  const open = c.id === "core"; // common stair: south edge open to the vacío → guard, not wall rail
  if (open) {
    const hG = p.zLand + H;
    const sA: RailSeg = { a: [A.x0, ys, nosingAt(A, A.x0) + H], b: [c.n7, ys, nosingAt(A, c.n7) + H], kind: "guard", endA: "newel", endB: "rail", flight: A };
    rails.push(sA);
    newels.push({ x: A.x0, y: ys, z0: p.zFloor, z1: sA.a[2] + POST_TOP, hx: 0.03, hy: 0.03, draw: true });
    rails.push({ a: [c.n7, ys, hG], b: [xf, ys, hG], kind: "guard", endA: "rail", endB: "wall" });
    rails.push({ a: [xf, ys + 0.06, hLand], b: [xf, yn, hLand], kind: "wall", endA: "wall", endB: p.openNorth ? "wall" : "rail" });
  } else {
    rails.push({ a: [A.x0, ys, nosingAt(A, A.x0) + WALL_RAIL_H], b: [c.n7, ys, nosingAt(A, c.n7) + WALL_RAIL_H], kind: "wall", endA: "wall", endB: "rail" });
    rails.push({ a: [c.n7, ys, hLand], b: [xf, ys, hLand], kind: "wall", endA: "rail", endB: "rail" });
    rails.push({ a: [xf, ys, hLand], b: [xf, yn, hLand], kind: "wall", endA: "rail", endB: "rail" });
  }
  if (open && p.openNorth) {
    // north side open: ONE guard line on the slab edge of the corridor (y = c.y1 + EDGE_OFF: the treads and the
    // landing reach c.y1 + 0.02, so the balusters stand on them): along the landing and flight B (balusters on
    // the treads) and, level, along the corridor edge of the well. Everything ends on posts (one per floor).
    const yG = c.y1 + EDGE_OFF;
    const hGn = p.zLand + H;
    const hB0g = nosingAt(B, c.n7) + H;
    rails.push({ a: [xf, yG, hGn], b: [c.n7, yG, hGn], kind: "guard", endA: "wall", endB: "newel" });
    rails.push({ a: [c.n7, yG, hB0g], b: [xTop, yG, nosingAt(B, xTop) + H], kind: "guard", endA: "newel", endB: "newel", flight: B });
    newels.push({ x: c.n7, y: yG, z0: p.zLand, z1: hB0g + POST_TOP, hx: 0.03, hy: 0.03, draw: true });
    // top of flight B = foot of the corridor edge: one post per floor (the floor above is drawn by the storey
    // above, or by this one for the last storey); the floor of this storey is drawn here
    const edge = (zf: number) => {
      rails.push({ a: [c.n0, yG, zf + H], b: [c.x1, yG, zf + H], kind: "guard", endA: "newel", endB: "wall" });
    };
    if (p.zFloor > 0) {
      newels.push({ x: c.n0, y: yG, z0: p.zFloor, z1: p.zFloor + H + POST_TOP, hx: 0.03, hy: 0.03, draw: true });
      edge(p.zFloor);
    }
    newels.push({ x: c.n0, y: yG, z0: p.zTopFloor, z1: p.zTopFloor + H + POST_TOP, hx: 0.03, hy: 0.03, draw: p.drawTop });
    if (p.drawTop) edge(p.zTopFloor);
    return { rails, newels };
  }
  rails.push({ a: [xf, yn, hLand], b: [c.n7, yn, hLand], kind: "wall", endA: "rail", endB: "rail" });
  const hB0 = nosingAt(B, c.n7) + WALL_RAIL_H;
  rails.push({ a: [c.n7, yn, hLand], b: [c.n7, yn, hB0], kind: "wall", endA: "rail", endB: "rail" }); // gooseneck
  rails.push({ a: [c.n7, yn, hB0], b: [xTop, yn, nosingAt(B, xTop) + WALL_RAIL_H], kind: "wall", endA: "rail", endB: "wall" });
  return { rails, newels };
}

/** Railing of one storey of the U stair: base floor z, riser r, `isTop` = the floor above has no storey of its own. */
export function stairRailPlan(c: StairCoreLike, z: number, r: number, isTop = false): { rails: RailSeg[]; newels: NewelPost[] } {
  const T = (c.n7 - c.n0) / 7;
  return buildPlan(c, {
    A: { x0: c.n0, dir: 1, T, R: r, n: 7, h0: z },
    B: { x0: c.n7, dir: -1, T, R: r, n: 7, h0: z + 8 * r },
    zLand: z + 8 * r,
    zFloor: z,
    zTopFloor: z + 16 * r,
    drawTop: isTop,
    openNorth: z > FLOOR_Z.P2 - 0.5,
  });
}

/** The two flights of N1 → Piso 2 (23 risers of 4.20 / 23, one U turn, treads of 0.25) and the Piso 2 floor height. */
export function n1p2Flights(c: StairCore): { f1: Flight; f2: Flight; zP2: number } {
  const R = riserOf(0);
  return {
    f1: { x0: n1p2Start(c), dir: 1, T: n1p2Tread1(c), R, n: N1_P2_FLIGHT1, h0: 0 },
    f2: { x0: c.n7, dir: -1, T: n1p2Tread2(c), R, n: N1_P2_FLIGHT2, h0: (N1_P2_FLIGHT1 + 1) * R },
    zP2: (N1_P2_FLIGHT1 + N1_P2_FLIGHT2 + 2) * R,
  };
}

/** Railing of the N1 → Piso 2 stair: same model; flight 2 ends on n0, whose post belongs to the Piso 2 storey (one post, shared). */
export function n1p2RailPlan(c: StairCore): { rails: RailSeg[]; newels: NewelPost[] } {
  const { f1, f2, zP2 } = n1p2Flights(c);
  return buildPlan(c, { A: f1, B: f2, zLand: f2.h0, zFloor: f1.h0, zTopFloor: zP2, drawTop: false, openNorth: true });
}

/** Render a rail plan: eye guards with balusters on the treads, wall rails on brackets, posts. */
export function drawRailPlan(put: Put, box: Box, c: StairCoreLike, plan: { rails: RailSeg[]; newels: NewelPost[] }, mat: string) {
  for (const s of plan.rails) {
    const [ax, ay, az] = s.a;
    const [bx, by, bz] = s.b;
    const L = Math.hypot(bx - ax, by - ay, bz - az);
    if (L < 0.01) continue;
    const t = s.kind === "wall" ? 0.04 : RAIL_T;
    const g = new THREE.BoxGeometry(L, t, t);
    const dir = new THREE.Vector3(bx - ax, bz - az, by - ay).normalize();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir));
    g.translate((ax + bx) / 2, (az + bz) / 2, (ay + by) / 2);
    put(mat, g);
    const horiz = Math.hypot(bx - ax, by - ay);
    if (s.kind === "wall") {
      // brackets to the wall every ~0.9 m
      const n = Math.max(1, Math.round(horiz / 0.9));
      for (let i = 0; i <= n; i++) {
        if (horiz < 0.05) break;
        const k = (i + 0.5) / (n + 1);
        const x = ax + (bx - ax) * k;
        const y = ay + (by - ay) * k;
        const h = az + (bz - az) * k;
        const wy = Math.abs(y - c.y0) < 0.1 ? c.y0 : Math.abs(y - c.y1) < 0.1 ? c.y1 : y;
        const wx = Math.abs(x - c.x1) < 0.1 ? c.x1 : x;
        put("steelBrush", box(Math.min(x, wx) - 0.01, h - 0.06, Math.min(y, wy) - 0.01, Math.max(x, wx) + 0.01, h - 0.02, Math.max(y, wy) + 0.01));
      }
    } else {
      // balusters (same material as the rail) standing on the treads, or on the landing, up to the rail
      const n = Math.max(2, Math.round(horiz / 0.11));
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const x = ax + (bx - ax) * k;
        const y = ay + (by - ay) * k;
        const h = az + (bz - az) * k;
        const foot = s.flight ? treadTopAt(s.flight, x) : az - GUARD_H;
        put(mat, box(x - 0.008, foot, y - 0.008, x + 0.008, h - RAIL_T / 2, y + 0.008));
      }
    }
  }
  for (const p of plan.newels) {
    if (!p.draw) continue;
    const hx = p.hx ?? 0.035;
    const hy = p.hy ?? 0.05;
    put(mat, box(p.x - hx, p.z0, p.y - hy, p.x + hx, p.z1, p.y + hy));
  }
}

/** Railing of one storey (basements, tower). */
export function drawStairRailing(put: Put, box: Box, c: StairCoreLike, z: number, r: number, mat: string, isTop = false) {
  drawRailPlan(put, box, c, stairRailPlan(c, z, r, isTop), mat);
}
