/**
 * Cotas compartidas del Nivel 1 (losa, cielo, alzado AR_06) y el anillo de la losa.
 */
import audit from "../../data/nivel1.audit.json";
import geom from "../../data/nivel1.geometry.json";
import { ENTRY, RAMP } from "../../front.ts";
import { sideStair } from "../../site";
import { LIFT_FRONT_Y0, STAIR_CORES } from "../../vertical.ts";

const SLAB = geom.levels.slab;

const SOFFIT = geom.levels.soffit;

/** Height of the toilet cubicle partitions (SketchUp piso 1: 3.00 m). */
const TOILET_WALL = 3.0;

/** Park front heights, read off the FACHADA FRONTAL vectors (sheet AR_06), see audit JSON. */
const EL = audit.elevationAR06;

const PARK = {
  storeHead: EL.vitrinaHead, // 3.503: head of the vitrinas = underside of the band
  glassTop: EL.vitrinaGlassTop,
  glassBottom: EL.vitrinaBottom,
  transom: EL.transom as [number, number],
  windowSpring: EL.windowSpring,
  entrySpring: EL.windowSpring, // the entry arch springs at the same line (2.302)
  wainscot: EL.pierWainscot, // 1.001 on every pier
  band0: EL.bandBottom,
  band1: EL.bandTop,
  lantern: EL.lanternBracket,
  sill: 0.45, // unused by the front since the audit (vitrinas reach the floor on AR_06)
};

/** Vertical prism. Ring is plan [x, y]; world Z = plan y. Faces wound outward. */
/**
 * N1 floor plate with the entrance ramp cut out: the ramp climbs from the andén to N+0.00 through the
 * arch and the vestibule (to RAMP.y1), so there is no slab under it. The DWG ring is otherwise untouched.
 */
/** Rear edge of the N1 plate: the street face of the retaining wall (estructura.ts wallY1). */
const REAR_PLATE_EDGE = +(geom.footprint.depth + 0.22).toFixed(4);
const SLAB_RING: number[][] = (() => {
  const out: number[][] = [];
  for (const p of geom.slab as number[][]) {
    out.push(p);
    if (p[0] === 25.85 && p[1] === 0.0) out.push([ENTRY.x1, 0.0], [ENTRY.x1, RAMP.y1], [ENTRY.x0, RAMP.y1], [ENTRY.x0, 0.0]);
  }
  // Rear side stair (video-t40): no slab over its 1.00 m cut, which is below N+0.00. The plate
  // stops at the top riser and at the back of the cut; the east end wall closes the corner.
  const i0 = out.findIndex((p) => p[0] === 19.473 && p[1] === 44.724);
  const i1 = out.findIndex((p) => p[0] === 26.202 && p[1] === 41.583);
  if (i0 >= 0 && i1 > i0) {
    const [ax, ay] = out[i0];
    const [bx, by] = out[i0 + 1];
    const yl = ay + ((by - ay) * (sideStair.xTop - ax)) / (bx - ax);
    out.splice(i0 + 1, i1 - i0 - 1, [sideStair.xTop, yl], [sideStair.xTop, sideStair.y0], [26.25, sideStair.y0]);
  }
  // (Luisa 4-dic-2026) Rear terrace: the DWG plate edge ran up to 1.1 m past the retaining wall
  // (y 45.51 at the west end), a bare tiled strip sticking out over and past the hanging planters.
  // The plate now stops at the street face of the wall (D + 0.22); outside it only the planters
  // and their brick corbels (fachadas/posterior.ts), whose outer face is the edge.
  const yMax = REAR_PLATE_EDGE;
  const clipped: number[][] = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i];
    const q = out[(i + 1) % out.length];
    if (p[1] <= yMax) clipped.push(p);
    if (p[1] <= yMax !== q[1] <= yMax) {
      const t = (yMax - p[1]) / (q[1] - p[1]);
      clipped.push([+(p[0] + (q[0] - p[0]) * t).toFixed(4), yMax]);
    }
  }
  return clipped;
})();

/** Openings of the N1 plate: each stair well past its floor landing, and the two lift shafts. */
const N1_FLOOR_HOLES: number[][] = [
  // (t47) the core well opens 3 cm into its walls: the paving and slab edges hide behind the
  // stucco lining of the well (buildStairs); before, slab, stone and wall met in one plane
  // (z-fighting) with a grey slab band between the N1 wall and the S1 wall
  ...STAIR_CORES.map((c) => {
    // Open from the door wall (x0), not from n0: the plaza porcelain + floor reflector between
    // the door and the first nosing read as a white slab from the plazuela until you walked in.
    const pad = c.id === "core" ? 0.03 : 0;
    return [c.x0, c.y0 - pad, c.x1 + pad, c.y1 + pad];
  }),
  [15.951, 27.729, 20.261, LIFT_FRONT_Y0],
];

export { SLAB, SOFFIT, TOILET_WALL, EL, PARK, SLAB_RING, N1_FLOOR_HOLES, REAR_PLATE_EDGE };
