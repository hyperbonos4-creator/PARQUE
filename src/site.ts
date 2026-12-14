import geom from "./data/nivel1.geometry.json" with { type: "json" };
import { frontGround, P1 } from "./front.ts";
import { apronZ, sideStairZ, streetZ } from "./rear.ts";

export { ARRIVAL, REAR_CLEARANCES, REAR_END_X, REAR_STREET_PTS, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, STAIR_WIDTH, rearGrades, sideStair, sideStairZ, streetZ } from "./rear.ts";

/** Plan metres. +x high end of the rear street, +y toward that street. N+0 is y = 0. */

export const W = geom.footprint.width;
export const D = geom.footprint.depth;
export const GATES = geom.gates;
const faceN = D;

/**
 * Rectangular model base. Sidewalks only on the long sides (no asphalt); the park street
 * and the rear street are cut to those outer edges. Depth of each street is 9.40 m.
 */
export const SIDE_MARGIN = 2.6;
export const BASE_X0 = -SIDE_MARGIN;
export const BASE_X1 = W + SIDE_MARGIN;
export const FRONT_STREET_Y0 = -9.4;
export const REAR_STREET_DEPTH = 9.4;

export function sampleGround(x: number, y: number): number {
  // Park front: sloped andén, its two steps, the street that follows it and the entrance ramp.
  // Only inside the rectangular base (the street no longer runs out past the side walks).
  const front = frontGround(x, y);
  if (front !== null && x >= BASE_X0 - 0.02 && x <= BASE_X1 + 0.02 && y >= FRONT_STREET_Y0 - 0.02) return front;

  const st = sideStairZ(x, y);
  if (st !== null) return st;
  // vados of the three garage entrances (t51)
  const ap = apronZ(x, y);
  if (ap !== null) return ap;

  // Side walks: west at P-1 (N−1.00, flush with the park andén), east level with N+0.00.
  // They stop where the rear street begins, so the corner reads as a step down to that street.
  const onSide = (x < -0.02 || x > W + 0.02) && x >= BASE_X0 - 0.05 && x <= BASE_X1 + 0.05;
  if (onSide && y >= -0.02 && y <= faceN + 0.25) return x < 0 ? P1.z : 0;

  if (y >= faceN - 0.02 && y <= faceN + REAR_STREET_DEPTH + 0.02 && x >= BASE_X0 - 0.02 && x <= BASE_X1 + 0.02) {
    return streetZ(x);
  }

  if (x >= -0.05 && x <= W + 0.05 && y >= -0.2 && y <= faceN) return 0;

  return 0;
}
