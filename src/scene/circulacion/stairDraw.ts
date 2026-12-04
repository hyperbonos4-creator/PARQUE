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
