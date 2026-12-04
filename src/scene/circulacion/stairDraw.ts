/**
 * Shared stair drawing: a sloped plastered soffit under each flight, a solid
 * landing slab, and a full guard (top rail, bottom stringer, balusters from
 * the flight/slab up to the rail). Used by the basements, N1→P2 and the tower.
 */
import * as THREE from "three";
import { GUARD_GAP, GUARD_H, type StairCore } from "../../vertical.ts";

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => THREE.BufferGeometry;

/** South edge of a flight: flush with the core on the common stair (open to the vacío). */
export const flightY0 = (c: StairCore) => (c.id === "core" ? c.y0 : c.y0 - 0.02);
export const flightY1 = (c: StairCore) => c.y1 + 0.02;

/** Box along a sloped plan-x / height line, thickness `t` (vertical) and `w` (plan y). */
export function slopedBox(xa: number, za: number, xb: number, zb: number, y: number, t: number, w: number) {
  const g = new THREE.BoxGeometry(1, t, w);
  g.scale(Math.hypot(xb - xa, zb - za), 1, 1);
  g.rotateZ(Math.atan2(zb - za, xb - xa));
  g.translate((xa + xb) / 2, (za + zb) / 2, y);
  return g;
}

/**
 * Solid sloped soffit (losa inclinada) under a flight, top just under the nosing line,
 * plastered underside. `y0`/`y1` are the plan edges of the flight (inside the core).
 */
export function flightSoffit(put: Put, xa: number, za: number, xb: number, zb: number, y0: number, y1: number, thick = 0.2, mat = "concrete") {
  const midY = (y0 + y1) / 2;
  const w = Math.abs(y1 - y0);
  // centre of the slab sits `thick/2` under the nosing line so the top meets the treads
  const g = slopedBox(xa, za - thick / 2, xb, zb - thick / 2, midY, thick, w);
  put(mat, g);
}

/** Thin stone treads sitting on the soffit, plus a small riser face. */
export function stoneTreads(
  put: Put,
  box: Box,
  xs: number[],
  tops: number[],
  y0: number,
  y1: number,
  thick = 0.04,
  mat = "stone",
) {
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = Math.min(xs[i], xs[i + 1]);
    const x1 = Math.max(xs[i], xs[i + 1]);
    const top = tops[i];
    put(mat, box(x0, top - thick, y0, x1, top, y1));
  }
}

/** Solid landing slab with a stone finish and clean edges (no overflow past `y0`/`y1`). */
export function landingSlab(put: Put, box: Box, x0: number, y0: number, x1: number, y1: number, top: number, thick = 0.2, body = "concrete", finish = "stone") {
  put(body, box(x0, top - thick, y0, x1, top - 0.04, y1));
  put(finish, box(x0, top - 0.04, y0, x1, top, y1));
}

/**
 * Full guard along a (possibly sloped) run: top rail at +GUARD_H, bottom stringer
 * just above the nosing/slab, balusters from the nosing to the rail every GUARD_GAP.
 * `za`/`zb` are the nosing (or slab) heights at `xa`/`xb`.
 */
export function guardRun(put: Put, box: Box, xa: number, za: number, xb: number, zb: number, y: number, mat: string) {
  const H = GUARD_H;
  const L = Math.hypot(xb - xa, zb - za);
  if (L < 0.04) return;
  put(mat, slopedBox(xa, za + H, xb, zb + H, y, 0.05, 0.03));
  put("steelBrush", slopedBox(xa, za + 0.06, xb, zb + 0.06, y, 0.04, 0.03));
  const n = Math.max(2, Math.round(L / GUARD_GAP));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = xa + (xb - xa) * t;
    const zt = za + (zb - za) * t;
    put("steelBrush", box(x - 0.008, zt, y - 0.008, x + 0.008, zt + H, y + 0.008));
  }
}

/** Wall-mounted handrail (no balusters) on a real wall, with three brackets. */
export function wallRail(put: Put, box: Box, xa: number, za: number, xb: number, zb: number, y: number, wy: number, mat: string) {
  const H = GUARD_H;
  put(mat, slopedBox(xa, za + H, xb, zb + H, y, 0.04, 0.04));
  for (const t of [0.12, 0.5, 0.88]) {
    const bx = xa + (xb - xa) * t;
    const bz = za + (zb - za) * t + H;
    put("steelBrush", box(bx - 0.01, bz - 0.06, Math.min(y, wy), bx + 0.01, bz - 0.02, Math.max(y, wy)));
  }
}

/** Newel post from a landing/nosing up to the rail. */
export function newel(put: Put, box: Box, x: number, z: number, y0: number, y1: number, mat: string) {
  put(mat, box(x - 0.025, z, y0, x + 0.025, z + GUARD_H + 0.05, y1));
}

// ---------------------------------------------------------------------------------------------
// Rebuilt U-stair railing (Luisa 4-dic-2026, "¿estas escaleras coinciden con los planos?").
// One data model shared by the renderer and verify: every rail follows ONE flight's pitch (or
// is level on a landing), ends on a newel or on a wall bracket/return, and never crosses
// another rail. Plan (DWG AR_01/AR_02 and the tower sheets): two flights of 8 risers per storey
// around a 0.10 m eye at y = yd, flight A rising east from the floor landing (x ≤ n0) to the
// mid landing (x ≥ n7), flight B rising west back to the floor landing of the storey above.
// ---------------------------------------------------------------------------------------------
export type V3 = [number, number, number]; // plan x, plan y, height
export interface RailSeg {
  a: V3;
  b: V3;
  kind: "eye" | "wall" | "guard";
  /** what each end rests on */
  endA: "newel" | "wall" | "rail";
  endB: "newel" | "wall" | "rail";
}
export interface NewelPost {
  x: number;
  y: number;
  z0: number;
  z1: number;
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
export const EYE_OFF = 0.065;
export const WALL_RAIL_H = 0.9;
export function stairRailPlan(c: StairCoreLike, z: number, r: number): { rails: RailSeg[]; newels: NewelPost[] } {
  const H = GUARD_H;
  const yA = c.yd - EYE_OFF;
  const yB = c.yd + EYE_OFF;
  const rails: RailSeg[] = [];
  const newels: NewelPost[] = [];
  // eye guards, one per flight
  rails.push({ a: [c.n0, yA, z + r + H], b: [c.n7, yA, z + 8 * r + H], kind: "eye", endA: "newel", endB: "newel" });
  rails.push({ a: [c.n7, yB, z + 9 * r + H], b: [c.n0, yB, z + 16 * r + H], kind: "eye", endA: "newel", endB: "newel" });
  newels.push({ x: c.n0, y: yA, z0: z, z1: z + r + H + 0.03 }); // bottom of flight A (floor landing)
  newels.push({ x: c.n7, y: c.yd, z0: z + 8 * r, z1: z + 9 * r + H + 0.03 }); // mid landing, both flights
  newels.push({ x: c.n0, y: yB, z0: z + 16 * r, z1: z + 16 * r + H + 0.03 }); // top of flight B (floor above)
  // wall rails: south wall along flight A, round the mid landing, north wall along flight B
  const ys = c.y0 + 0.06;
  const yn = c.y1 - 0.06;
  const xf = c.x1 - 0.06;
  const hL = z + 8 * r + WALL_RAIL_H;
  const open = c.id === "core"; // common stair: south edge open to the vacío → guard, not wall rail
  if (open) {
    // full 1.05 m guard on the vacío side of flight A and of the mid landing
    const hG = z + 8 * r + H;
    rails.push({ a: [c.n0, ys, z + r + H], b: [c.n7, ys, hG], kind: "guard", endA: "wall", endB: "rail" });
    rails.push({ a: [c.n7, ys, hG], b: [xf, ys, hG], kind: "guard", endA: "rail", endB: "wall" });
    rails.push({ a: [xf, ys + 0.06, hL], b: [xf, yn, hL], kind: "wall", endA: "wall", endB: "rail" });
  } else {
    rails.push({ a: [c.n0, ys, z + r + WALL_RAIL_H], b: [c.n7, ys, hL], kind: "wall", endA: "wall", endB: "rail" });
    rails.push({ a: [c.n7, ys, hL], b: [xf, ys, hL], kind: "wall", endA: "rail", endB: "rail" });
    rails.push({ a: [xf, ys, hL], b: [xf, yn, hL], kind: "wall", endA: "rail", endB: "rail" });
  }
  rails.push({ a: [xf, yn, hL], b: [c.n7, yn, hL], kind: "wall", endA: "rail", endB: "rail" });
  rails.push({ a: [c.n7, yn, hL], b: [c.n7, yn, z + 9 * r + WALL_RAIL_H], kind: "wall", endA: "rail", endB: "rail" }); // gooseneck
  rails.push({ a: [c.n7, yn, z + 9 * r + WALL_RAIL_H], b: [c.n0, yn, z + 16 * r + WALL_RAIL_H], kind: "wall", endA: "rail", endB: "wall" });
  return { rails, newels };
}

/** Render the rail plan: eye guards with balusters on the flight, wall rails on brackets. */
export function drawStairRailing(put: Put, box: Box, c: StairCoreLike, z: number, r: number, mat: string) {
  const { rails, newels } = stairRailPlan(c, z, r);
  const T = (c.n7 - c.n0) / 7;
  for (const s of rails) {
    const [ax, ay, az] = s.a;
    const [bx, by, bz] = s.b;
    const L = Math.hypot(bx - ax, by - ay, bz - az);
    if (L < 0.01) continue;
    const t = s.kind === "wall" ? 0.04 : 0.05;
    const g = new THREE.BoxGeometry(L, t, t);
    // orient the unit-x box along a->b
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
      // balusters standing on the treads (or the landing) under the rail, and a bottom stringer
      const n = Math.max(2, Math.round(horiz / 0.11));
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const x = ax + (bx - ax) * k;
        const y = ay + (by - ay) * k;
        const h = az + (bz - az) * k;
        const foot = h - GUARD_H - 0.0;
        let tread = foot;
        if (Math.abs(by - ay) < 1e-6 && Math.abs(bx - ax) > 0.1 && Math.abs(bz - az) > 0.1) {
          // flight: stand on the tread under this x
          const step = Math.min(6, Math.max(0, Math.floor((x - c.n0) / T)));
          const asc = (bz - az) * (bx - ax) > 0; // rises with x → flight A
          const rr = Math.abs(bz - az) / 7;
          tread = asc ? az - GUARD_H + step * rr : bz - GUARD_H - (step + 1) * rr;
        }
        put("steelBrush", box(x - 0.008, tread, y - 0.008, x + 0.008, h - 0.02, y + 0.008));
      }
      const g2 = new THREE.BoxGeometry(L, 0.035, 0.03);
      g2.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir));
      g2.translate((ax + bx) / 2, (az + bz) / 2 - GUARD_H + 0.07, (ay + by) / 2);
      put("steelBrush", g2);
    }
  }
  for (const p of newels) put(mat, box(p.x - 0.03, p.z0, p.y - 0.03, p.x + 0.03, p.z1, p.y + 0.03));
}
