import geom from "./data/nivel1.geometry.json";
import { frontGround, P1 } from "./front.ts";
import { apronZ, sideStairZ, streetZ } from "./rear.ts";

export { ARRIVAL, REAR_CLEARANCES, REAR_END_X, REAR_STREET_PTS, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, STAIR_WIDTH, rearGrades, sideStair, sideStairZ, streetZ } from "./rear.ts";

/** Plan metres. +x high end of the rear street, +y toward that street. N+0 is y = 0. */

export const W = geom.footprint.width;
export const D = geom.footprint.depth;
export const GATES = geom.gates;
const faceN = D;

export function sampleGround(x: number, y: number): number {
  // Park front: sloped andén, its two steps, the street that follows it and the entrance ramp.
  const front = frontGround(x, y);
  if (front !== null) return front;

  const st = sideStairZ(x, y);
  if (st !== null) return st;
  // vados of the three garage entrances (t51)
  const ap = apronZ(x, y);
  if (ap !== null) return ap;

  if (y >= faceN - 0.02 && y < faceN + 26 && x > -14 && x < W + 14) {
    let z = streetZ(Math.min(W, Math.max(0, x)));
    if (x < 0) z = streetZ(0);
    if (x > W) z = streetZ(W) + (x - W) * 0.02;
    const bank = faceN + 11;
    if (y > bank) {
      const t = Math.min(1, (y - bank) / 10);
      z += t * t * 3;
    }
    return z;
  }

  if (x >= -0.05 && x <= W + 0.05 && y >= -0.2 && y <= faceN) return 0;

  // Low-end cross street: at the park corner it is level with P-1 (N-1.00, SketchUp 3-dic) and
  // reaches the 0.86 m below the park of section AA toward the rear.
  if (x < -0.15 && x > -16 && y > -8 && y < faceN + 2) {
    const ramp = Math.min(1, Math.max(0, (y + 1.2) / 8));
    return P1.z + (-0.86 - P1.z) * ramp;
  }

  // Park street (asphalt 0.35 m below the andén, renders) beyond the curb at y = -1.95.
  if (y < 0.3 && y > -30 && x > -18 && x < W + 18) return y < -1.97 ? -0.35 : 0;
  if (x > W && x < W + 16 && y > -8 && y < faceN + 6) return 0;

  return streetZ(Math.min(W, Math.max(0, x))) * 0.15;
}
