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
 * Side stair of the rear, as Andrea's SketchUp shows it in the video of 3-dic-2026 (video-t40,
 * 0:46–0:50, closest view at 0:47) and in the dimensioned view t33-2 (scale 4.92 m). In her words
 * the stair "va sobre la fachada del edificio … no está sobre el andén ni sobre la calle, sino
 * que nos retrasamos aquí un metro": it runs SIDEWAYS in a 1.00 m strip set back behind the
 * street face line (between the rear storefront piers, y = D − 1.00, and that line, y = D),
 * cut into the terrace. At the east end (x = 26.177, street N−1.70) a FOOT LANDING of 1.08 m sits
 * one riser above the street and is entered from it; from there 9 more risers climb toward −x
 * over 8 treads of 0.30 m (2.40 m) and the last reaches the terrace N+0.00 at x ≈ 22.70 (3.48 m
 * from the end, measured in t33-2). 10 risers × 0.17 m = 1.70 m (9 steps counted at 0:47). No
 * metal railing: the street side is the solid flank of the stair, flush with the treads.
 */
export const STAIR_STEPS = 10;
export const STAIR_RISER = 1.7 / STAIR_STEPS;
export const STAIR_TREAD = 0.3;
export const STAIR_WIDTH = 1.0;
/** Set-back of the stair behind the street face line (Andrea, video-t40 0:46). */
export const STAIR_SETBACK = 1.0;
/** Foot landing at the corner (video-t40 0:47; 1.08 m measured on t33-2 at 4.92 m scale). */
export const FOOT_LANDING = 1.08;
const stairFoot = REAR_END_X;
const footLand0 = stairFoot - FOOT_LANDING;
const stairTop = footLand0 - (STAIR_STEPS - 2) * STAIR_TREAD;
export const sideStair = {
  /** x of the top riser (terrace edge) and of the east end of the foot landing. */
  xTop: stairTop,
  xFoot: stairFoot,
  /** foot landing (one riser above the street) */
  footX0: footLand0,
  footZ: -1.7 + STAIR_RISER,
  /** arrival on the terrace (N+0.00) just past the top riser, kept clear */
  landX0: stairTop - 1.0,
  landX1: stairTop,
  /** plan y: the 1.00 m strip behind the street face line. */
  y0: faceN - STAIR_SETBACK,
  y1: faceN,
  /** outer face of the solid flank (the retaining wall line) */
  yOut: faceN + 0.22,
  rise: 1.7,
};
/**
 * Clear passage from the top of the stair onto the terrace (video-t40: an empty gap in the
 * terrace parapet, no gate, planter or railing). The terrace railing and its planter end 1.15 m
 * before the top riser; past the riser there is only the stair.
 */
export const ARRIVAL = { x0: sideStair.landX0 - 0.15, x1: sideStair.xFoot + 0.3 };

/** Height of the side stair at (x, y), or null outside it (the terrace beyond xTop is N+0.00). */
export function sideStairZ(x: number, y: number): number | null {
  const s = sideStair;
  if (y < s.y0 || y > s.yOut || x <= s.xTop || x > s.xFoot) return null;
  if (x >= s.footX0) return s.footZ; // foot landing
  const i = Math.min(STAIR_STEPS - 2, Math.floor((x - s.xTop) / STAIR_TREAD) + 1);
  return -STAIR_RISER * i;
}
