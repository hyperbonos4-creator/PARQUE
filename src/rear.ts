/** Rear street and side stair (pure: no JSON or three.js, so verify and collision can import it). */

/**
 * Rear street after Andrea's SketchUp of the rear (screenshots t33, 3-dic-2026; the shared
 * parque.skp has no street, stair or basements, so the dimensions are read from her views):
 * - the facade ends 4.92 m past S1 (x = 21.257 + 4.92 = 26.177, the DWG east wall);
 * - street 1.70 m below N+0.00 at that end (the rise of the side stair);
 * - 1.15 m below the S1 floor (N−3.00) at its jamb x = 17.256;
 * - 1.00 m below the S2 floor (N−6.00) at its jamb x = 6.329 (1.30 m pier to S3);
 * - 1.06 m above the S3 floor (N−9.00) at x = 1.459.
 * Straight between those points; flat landing past the east end; same grade past x = 1.459.
 */
export const REAR_END_X = 21.257 + 4.92;
export const REAR_STREET_PTS: Array<[number, number]> = [
  [1.459, -9.0 + 1.06],
  [6.329, -6.0 - 1.0],
  [17.256, -3.0 - 1.15],
  [REAR_END_X, -1.7],
];
export const REAR_CLEARANCES = { S1: 1.15, S2: 1.0, S3: 1.06, stair: 1.7 };

/** Rear-street elevation along x (plan metres). */
export function streetZ(x: number): number {
  const P = REAR_STREET_PTS;
  if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
  if (x <= P[0][0]) {
    const g = (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]);
    return P[0][1] - g * (P[0][0] - x);
  }
  for (let i = 1; i < P.length; i++) {
    if (x <= P[i][0]) {
      const t = (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
      return P[i - 1][1] + t * (P[i][1] - P[i - 1][1]);
    }
  }
  return P[P.length - 1][1];
}

/** Grade (rise per metre toward +x) of each straight piece of the rear street. */
export function rearGrades(): number[] {
  const P = REAR_STREET_PTS;
  return P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0]));
}

/** Street face line of the rear (plan y = footprint depth of nivel1.geometry.json; verify checks it). */
export const REAR_FACE_Y = 44.389;
const faceN = REAR_FACE_Y;
/**
 * Side stair of the rear (Andrea's SketchUp): it runs SIDEWAYS along the street face of the
 * retaining wall, from the street at the east end of the facade (x = 26.177, N−1.70) up toward
 * −x to a 1.00 m landing at N+0.00 that opens onto the terrace. 10 risers of 0.17 m (1.70 m),
 * 9 treads of 0.28 m, 1.00 m wide (the DWG rear steps are 1.00 m wide).
 */
export const STAIR_STEPS = 10;
export const STAIR_RISER = 1.7 / STAIR_STEPS;
export const STAIR_TREAD = 0.28;
export const STAIR_WIDTH = 1.0;
const stairFoot = REAR_END_X;
const stairTop = stairFoot - (STAIR_STEPS - 1) * STAIR_TREAD;
export const sideStair = {
  /** x of the top riser (landing edge) and of the bottom riser (street). */
  xTop: stairTop,
  xFoot: stairFoot,
  landX0: stairTop - 1.0,
  landX1: stairTop,
  /** plan y: from the street face of the retaining wall outward. */
  y0: faceN + 0.22,
  y1: faceN + 0.22 + STAIR_WIDTH,
  rise: 1.7,
};

/** Height of the side stair at (x, y), or null outside it. */
export function sideStairZ(x: number, y: number): number | null {
  const s = sideStair;
  if (y < faceN - 0.05 || y > s.y1 || x < s.landX0 || x > s.xFoot) return null;
  if (x <= s.xTop) return 0; // landing at N+0.00 (also over the wall top to the terrace)
  if (y < s.y0) return null;
  const i = Math.min(STAIR_STEPS - 1, Math.floor((x - s.xTop) / STAIR_TREAD) + 1);
  return -STAIR_RISER * i;
}

