import { EXT, X1, Y1, gates, rearGap, streetZ } from "./data/plan";

/** Plan metres. Returns the walking surface, architectural N+0 at 0. */

const faceN = Y1 + EXT;
const landY0 = faceN;
const landY1 = faceN + 1.45;
const cx = (rearGap.x0 + rearGap.x1) / 2;
const drop = -streetZ(cx);
export const STAIR_STEPS = Math.max(8, Math.round(drop / 0.165));
export const STAIR_RISER = drop / STAIR_STEPS;
export const STAIR_TREAD = 0.29;
const stepY0 = landY1;
const stepY1 = landY1 + STAIR_STEPS * STAIR_TREAD;

export const entrance = {
  x0: rearGap.x0 + 0.08,
  x1: rearGap.x1 - 0.08,
  landY0,
  landY1,
  stepY0,
  stepY1,
  drop,
  cx,
};

function inSpan(v: number, a: number, b: number) {
  return v >= a && v <= b;
}

/** Local dip so the S3 sill sits at N−9 while the profile at that x is a little higher. */
function s3Pad(x: number, y: number, base: number): number {
  const g = gates.S3;
  if (y < faceN - 0.2 || y > faceN + 7.2) return base;
  const half = g.width / 2 + 0.7;
  const dx = Math.abs(x - g.x);
  if (dx > half) return base;
  const along = Math.min(1, Math.max(0, (y - faceN) / 6.2));
  const across = dx / half;
  const influence = (1 - along) * (1 - across * 0.35);
  return base * (1 - influence) + g.sill * influence;
}

export function sampleGround(x: number, y: number): number {
  if (inSpan(x, entrance.x0 - 0.15, entrance.x1 + 0.15)) {
    if (inSpan(y, landY0 - 0.05, landY1)) return 0;
    if (inSpan(y, stepY0, stepY1 + 0.02)) {
      const i = Math.min(STAIR_STEPS - 1, Math.max(0, Math.floor((y - stepY0) / STAIR_TREAD)));
      return -STAIR_RISER * (i + 1);
    }
  }

  const northFace = Y1 + EXT;

  // Posterior sidewalk and road. Checked before the building floor so the
  // retaining wall is not buried under a pad at N+0.
  if (y >= northFace - 0.02 && y < northFace + 24 && x > -12 && x < X1 + 14) {
    let z = x <= 0 ? -9 + x * 0.05 : x >= X1 ? 0 : streetZ(x);
    z = s3Pad(x, y, z);
    const bank = northFace + 10.5;
    if (y > bank) {
      const t = Math.min(1, (y - bank) / 10);
      z += t * t * 3.2;
    }
    return z;
  }

  // Inside the shell the floor is N+0.
  if (x >= -0.05 && x <= X1 + 0.05 && y >= -0.15 && y <= Y1 - 0.02) return 0;

  // West end street, about 0.86 m below the park, with a ramp up to the plaza.
  if (x < -0.15 && x > -16 && y > -6 && y < Y1 + 3) {
    const ramp = Math.min(1, Math.max(0, (y + 1.5) / 8.5));
    return -0.86 * ramp;
  }

  // East end street and the park plaza sit at N+0.
  if (y < 0.2 && y > -28 && x > -18 && x < X1 + 18) return 0;
  if (x > X1 && x < X1 + 18 && y > -6 && y < Y1 + 8) return 0;

  // Far ground: a soft echo of the same fall, so the cut reads as a hillside.
  const zx = streetZ(Math.min(X1, Math.max(0, x)));
  return zx * 0.22;
}
