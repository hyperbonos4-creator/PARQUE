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
 * The entrance ramp (architect's SketchUp and the outline of 3-dic-2026, evening): it sits
 * ENTIRELY inside the arch recess, between the two jambs, and never reaches the andén. Its
 * low front edge lies on the facade plane (y = 0), flush with the sloped andén: 0.57 m below
 * N+0.00 at the left jamb and 0.44 m at the right one. It is a triangulated warped surface
 * with fold lines from the SketchUp mid-point (17.743, −0.50) on the facade, rising inward to
 * N+0.00 at the back edge.
 *
 * Depth: the client marked that the previous 3.51 m run (taken from the 16.25 % tooltip) went
 * "muy adentro". The back edge is the shallow niche of the SKP, at the DWG door line
 * (y = 1.75, the hatched "rampa de bajada" of AR_02). The door stays at its DWG position.
 * The resulting slopes are steeper than the 16.25 % label: 0.57/1.75 = 32.6 % on the left
 * edge and 0.44/1.75 = 25.1 % on the right. That label is kept only as the architect's
 * figure; it is not applied.
 */
export const RAMP_SLOPE_LABELLED = 0.1625;
/** @deprecated alias of RAMP_SLOPE_LABELLED (the tooltip, not the built slope) */
export const RAMP_SLOPE_DRAWN = RAMP_SLOPE_LABELLED;
/** The DWG draws the inner door on the line y = 1.75 (the hatched "rampa de bajada" recess). */
export const DWG_DOOR_Y = 1.75;
/** Run of the ramp: facade plane → DWG door line. */
export const RAMP_RUN = DWG_DOOR_Y;
export const RAMP = {
  x0: ENTRY.x0,
  x1: ENTRY.x1,
  y0: 0,
  y1: RAMP_RUN,
};
/** Front mid-vertex of the SketchUp triangle (heights only; it lies on the facade plane). */
export const RAMP_MID_X = 17.743;
/** Door stays on the DWG line (the ramp ends there). */
export const DOOR_SHIFT = 0;
/** End of the DWG recess side walls (x 16.41–16.56 and 18.86–19.01, y 0.15–2.90). */
export const RECESS_WALL_Y1 = 2.9;
/** @deprecated old name; the walls are no longer extended past 2.90 */
export const RECESS_WALL_Y0 = RECESS_WALL_Y1;
/** Porcelain floor finish above N+0.00 (same as the interior slab cover). */
export const FLOOR_FINISH = 0.045;
/** Ramp and interior floor use the same material (Andrea's polished porcelain, same UV mapping). */
export const FLOOR_MATERIAL = "plaza";
export const RAMP_MATERIAL = FLOOR_MATERIAL;
/** How far the recess-wall stucco goes into the ramp, so the joint has no gap (≤ 1 cm). */
export const RECESS_WALL_INTO = 0.008;

export type RampPt = { x: number; y: number; z: number };

/** The five vertices of the SketchUp-style triangulation (plan x, plan y, height). */
export function rampCorners(): { fl: RampPt; fm: RampPt; fr: RampPt; bl: RampPt; br: RampPt } {
  return {
    fl: { x: RAMP.x0, y: RAMP.y0, z: sidewalkZ(RAMP.x0) },
    fm: { x: RAMP_MID_X, y: RAMP.y0, z: sidewalkZ(RAMP_MID_X) },
    fr: { x: RAMP.x1, y: RAMP.y0, z: sidewalkZ(RAMP.x1) },
    bl: { x: RAMP.x0, y: RAMP.y1, z: 0 },
    br: { x: RAMP.x1, y: RAMP.y1, z: 0 },
  };
}

function baryH(px: number, py: number, a: RampPt, b: RampPt, c: RampPt): number | null {
  const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  if (Math.abs(d) < 1e-14) return null;
  const u = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) / d;
  const v = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) / d;
  const w = 1 - u - v;
  if (u < -1e-7 || v < -1e-7 || w < -1e-7) return null;
  return u * a.z + v * b.z + w * c.z;
}

/** Ramp walking height: barycentric on the three SketchUp triangles, 0 at the door line. */
export function rampZ(x: number, y: number): number {
  const { fl, fm, fr, bl, br } = rampCorners();
  const h = baryH(x, y, fl, fm, bl) ?? baryH(x, y, fm, fr, br) ?? baryH(x, y, fm, bl, br);
  if (h !== null) return h;
  const xx = Math.min(RAMP.x1, Math.max(RAMP.x0, x));
  const yy = Math.min(RAMP.y1, Math.max(RAMP.y0, y));
  if (xx !== x || yy !== y) return rampZ(xx, yy);
  return 0;
}

/** Visual top of the porcelain (flush with the andén at the facade, with the floor finish at the door). */
export function rampVisualZ(x: number, y: number): number {
  const t = (y - RAMP.y0) / (RAMP.y1 - RAMP.y0);
  const u = Math.min(1, Math.max(0, t));
  return rampZ(x, y) + FLOOR_FINISH * u;
}

/**
 * Bottom of the recess side walls along the inner face: follows the visual ramp within RECESS_WALL_INTO,
 * then the floor finish after the door. No baseboard, no floating strip.
 */
export function recessWallBottom(x: number, y: number): number {
  if (y <= RAMP.y1) return rampVisualZ(x, y);
  return FLOOR_FINISH;
}

/**
 * Vertices of the ramp mesh, in SketchUp triangulation (three triangles, fold lines from the
 * front mid-point). Heights are the visual porcelain surface. Shared by the scene and verify.
 */
export function rampVertices(): Array<[number, number, number]> {
  const { fl, fm, fr, bl, br } = rampCorners();
  const v = (p: RampPt): [number, number, number] => [p.x, rampVisualZ(p.x, p.y), p.y];
  const A = v(fl);
  const M = v(fm);
  const B = v(fr);
  const C = v(bl);
  const D = v(br);
  // three triangles, verts duplicated so the folds stay sharp: FL-FM-BL, FM-FR-BR, FM-BL-BR.
  // World is (x, height, plan y): plan +y = world +Z flips handedness, so each triangle is listed
  // CW in plan to face UP in world. Facing down it was back-face culled from above (t36/t37).
  return [A, C, M, M, D, B, M, C, D];
}

/** Longitudinal slope of the ramp along the line x (positive = rising toward the door). */
export function rampSlopeAt(x: number): number {
  return (rampZ(x, RAMP.y1) - rampZ(x, RAMP.y0)) / (RAMP.y1 - RAMP.y0);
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


/** Colliders of the front (plan rectangles): the west retaining face (DWG recess walls already collide). */
export const FRONT_BARRIERS: Array<{ x0: number; y0: number; x1: number; y1: number }> = [
  // retaining face of the patio west of the facade (the andén there is 1.00 m lower)
  { x0: -0.1, y0: -0.06, x1: FACADE_X0, y1: 0.15 },
];

/** Region where the building barriers apply whatever the ground height (the andén is below N-0.15). */
export const FRONT_SOLID_ZONE = { x0: -3, y0: -3, x1: 29, y1: 4.5 };
