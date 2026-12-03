import geom from "./data/nivel1.geometry.json";
import { frontGround, P1 } from "./front.ts";

/** Plan metres. +x high end of the rear street, +y toward that street. N+0 is y = 0. */

export const W = geom.footprint.width;
export const D = geom.footprint.depth;
export const GATES = geom.gates;
const grade21 = geom.rearGrade.s2ToS1;

/** Rear-street elevation. Piecewise through the three door sills. */
export function streetZ(x: number): number {
  const [s3, s2, s1] = GATES;
  if (x <= s3.mid) return s3.sill;
  if (x <= s2.mid) {
    const t = (x - s3.mid) / (s2.mid - s3.mid);
    return s3.sill + t * (s2.sill - s3.sill);
  }
  if (x <= s1.mid) {
    const t = (x - s2.mid) / (s1.mid - s2.mid);
    return s2.sill + t * (s1.sill - s2.sill);
  }
  return s1.sill + grade21 * (x - s1.mid);
}

const faceN = D;
const bay = geom.rearBays.find((b) => b.kind === "door") ?? geom.rearBays[3];
const stairX0 = bay.x0;
const stairX1 = bay.x1;
const stairStreet = -streetZ((stairX0 + stairX1) / 2);
export const STAIR_STEPS = Math.max(8, Math.round(stairStreet / 0.167));
export const STAIR_RISER = stairStreet / STAIR_STEPS;
export const STAIR_TREAD = 0.28;
const landY0 = faceN + 0.15;
const landY1 = landY0 + 1.35;
const stepY0 = landY1;
const stepY1 = landY1 + STAIR_STEPS * STAIR_TREAD;

export const entrance = {
  x0: stairX0,
  x1: stairX1,
  landY0,
  landY1,
  stepY0,
  stepY1,
  drop: stairStreet,
  cx: (stairX0 + stairX1) / 2,
};

function inSpan(v: number, a: number, b: number) {
  return v >= a && v <= b;
}

export function sampleGround(x: number, y: number): number {
  // Park front: sloped andén, its two steps, the street that follows it and the entrance ramp.
  const front = frontGround(x, y);
  if (front !== null) return front;

  if (inSpan(x, entrance.x0 - 0.2, entrance.x1 + 0.2)) {
    if (inSpan(y, landY0 - 0.05, landY1)) return 0;
    if (inSpan(y, stepY0, stepY1 + 0.02)) {
      const i = Math.min(STAIR_STEPS - 1, Math.max(0, Math.floor((y - stepY0) / STAIR_TREAD)));
      return -STAIR_RISER * (i + 1);
    }
  }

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
