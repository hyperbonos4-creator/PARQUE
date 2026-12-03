/**
 * The park front as the architect's SketchUp (3-dic-2026) describes it: the building stands
 * on the slope of the park, so the andén (sidewalk) along the 16.22 m facade falls 1.00 m
 * from P-0 (right, plan x = 25.75, level with the N+0.00 floor) to P-1 (left, N-1.00), with a
 * two-step edge toward the street that follows the same slope. At the entrance arch the gap
 * to the floor is 0.57 m at the left jamb and 0.44 m at the right jamb (the SketchUp has a
 * warped ramp there, "pendiente 16,25%"). Pure data and height functions shared by the scene,
 * the walk mode and `npm run verify` (no imports on purpose, runs under node).
 *
 * Plan frame: x along the facade (the plan x of nivel1.geometry.json), y toward the interior
 * (the park is at y < 0), heights in metres relative to the interior floor N+0.00.
 */

/** Facade ends (outer faces of the front walls, DWG = SketchUp). */
export const FACADE_X0 = 9.726;
export const FACADE_X1 = 25.75;

/** Horizontal run between P-1 and P-0 as dimensioned in the architect's SketchUp. */
export const SIDEWALK_RUN = 16.22;
export const SIDEWALK_DROP = 1.0;

/** P-0: high end, meets the building floor; P-1: low end, 1.00 m lower. */
export const P0 = { x: FACADE_X1, z: 0 };
export const P1 = { x: FACADE_X1 - SIDEWALK_RUN, z: -SIDEWALK_DROP };

/** Entrance arch (AR_06, 2.30 m between the jambs) and the heights the SketchUp gives there. */
export const ENTRY = { x0: 16.56, x1: 18.86, gapLeft: 0.57, gapRight: 0.44 };

/** Andén surface along the facade (piecewise linear through the SketchUp's own points). */
export const SIDEWALK_PTS: Array<[number, number]> = [
  [P1.x, P1.z],
  [ENTRY.x0, -ENTRY.gapLeft],
  [ENTRY.x1, -ENTRY.gapRight],
  [P0.x, P0.z],
];

/** Andén depth (to the VIAS line), two steps toward the street, street below the second step. */
export const ANDEN_Y = -1.81;
export const STEPS = 2;
export const STEP_RISER = 0.175;
export const STEP_TREAD = 0.3;
export const STREET_DROP = STEPS * STEP_RISER;
/** y where the street begins: one tread (between the two risers), then the street surface. */
export const STREET_Y = ANDEN_Y - (STEPS - 1) * STEP_TREAD;
/** The andén slab runs from the west street to just past the east corner. */
export const ANDEN_X0 = -2.6;
export const ANDEN_X1 = FACADE_X1 + 2.2;

/** Sidewalk height at plan x (flat at P-1 level to the west of P-1 and at N+0.00 east of P-0). */
export function sidewalkZ(x: number): number {
  const pts = SIDEWALK_PTS;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [xa, za] = pts[i - 1];
      const [xb, zb] = pts[i];
      return za + ((x - xa) / (xb - xa)) * (zb - za);
    }
  }
  return pts[pts.length - 1][1];
}

/** Slope (rise per metre along +x) of the andén at x. */
export function sidewalkSlope(x: number): number {
  const e = 0.01;
  return (sidewalkZ(x + e) - sidewalkZ(x - e)) / (2 * e);
}

/**
 * The entrance ramp: a warped wedge from the andén edge (flush with the sidewalk, y = ANDEN_Y)
 * to the door threshold at N+0.00. The run follows from the SketchUp's 16.25 % on the 0.57 m
 * (left) side; on the right side the same run gives a gentler slope for 0.44 m.
 */
export const RAMP_SLOPE_DRAWN = 0.1625;
export const RAMP = {
  x0: ENTRY.x0,
  x1: ENTRY.x1,
  y0: ANDEN_Y,
  y1: ANDEN_Y + ENTRY.gapLeft / RAMP_SLOPE_DRAWN,
  /** lateral curbs (bordillos) outside the opening, in front of the facade only */
  curbW: 0.12,
  curbH: 0.1,
};

/** Ramp surface height; z at the toe equals the andén, 0 at the threshold. */
export function rampZ(x: number, y: number): number {
  const t = (y - RAMP.y0) / (RAMP.y1 - RAMP.y0);
  return sidewalkZ(x) * (1 - Math.min(1, Math.max(0, t)));
}

/** Longitudinal slope of the ramp along the line x (positive = rising toward the door). */
export function rampSlopeAt(x: number): number {
  return -sidewalkZ(x) / (RAMP.y1 - RAMP.y0);
}

export const inRamp = (x: number, y: number) => x >= RAMP.x0 && x <= RAMP.x1 && y >= RAMP.y0 && y <= RAMP.y1;

/**
 * Ground height of the park-front strip, or null when (x, y) is not in it. Covers the whole
 * strip in front of the facade (andén, two steps, street) and the ramp.
 */
export function frontGround(x: number, y: number): number | null {
  if (x < -30 || x > 60) return null;
  if (inRamp(x, y)) return rampZ(x, y);
  if (y > 0 || y < -30) return null;
  const s = sidewalkZ(x);
  if (y >= ANDEN_Y) return s;
  if (y >= ANDEN_Y - STEP_TREAD) return s - STEP_RISER;
  return s - STREET_DROP;
}

/** Colliders of the front (plan rectangles): the west retaining face and the ramp curbs. */
export const FRONT_BARRIERS: Array<{ x0: number; y0: number; x1: number; y1: number }> = [
  // retaining face of the patio west of the facade (the andén there is 1.00 m lower)
  { x0: -0.1, y0: -0.06, x1: FACADE_X0, y1: 0.15 },
  // ramp curbs
  { x0: RAMP.x0 - RAMP.curbW, y0: RAMP.y0, x1: RAMP.x0, y1: 0 },
  { x0: RAMP.x1, y0: RAMP.y0, x1: RAMP.x1 + RAMP.curbW, y1: 0 },
];

/** Region where the building barriers apply whatever the ground height (the andén is below N-0.15). */
export const FRONT_SOLID_ZONE = { x0: -3, y0: -3, x1: 29, y1: 2.5 };
