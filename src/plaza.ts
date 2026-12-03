/**
 * Plazuela (plazoleta) of Nivel 1, straight from the DWG: the block "plazoleta" (layer
 * X-253: floor outlines on X-PISOS, round tables on X-MUEBLES, chairs2, plant blocks) and the
 * VACIO polygon of the Nivel 2 plan (X-AREAS). Numbers come from src/data/nivel1.audit.json,
 * written by scripts/audit-plans.py; scripts/verify.ts checks them to the millimetre.
 * Pure data, shared by the scene, the walk collider and scripts/verify.ts.
 */
import audit from "./data/nivel1.audit.json" with { type: "json" };

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const bboxRect = (b: number[]): Rect => ({ x0: b[0], y0: b[1], x1: b[2], y1: b[3] });
const floor = audit.plazoleta.floor.map((f) => bboxRect(f.bbox));
const near = (r: Rect, x0: number, y0: number) => Math.abs(r.x0 - x0) < 0.005 && Math.abs(r.y0 - y0) < 0.005;
const pick = (x0: number, y0: number): Rect => {
  const r = floor.find((f) => near(f, x0, y0));
  if (!r) throw new Error(`plazoleta outline at ${x0}, ${y0} not in the audit data`);
  return r;
};

/** Open void over the plazuela: edge of the N+4.20 slab (VACIO of the N2 plan). */
export const VOID: Rect = bboxRect(audit.voidN2 as number[]);
/** Paving field of the plazoleta (outer X-PISOS outline). */
export const FIELD: Rect = pick(11.701, 19.311);
/** Floor of the plazuela including the covered gallery around the void (walls of the sheet). */
export const COURT: Rect = { x0: 9.95, y0: 17.95, x1: 21.64, y1: 27.577 };
/** Passage from the park entrance (inner door at y = 1.75–1.90) into the plazuela. */
export const PASSAGE: Rect = { x0: 16.56, y0: 1.9, x1: 18.86, y1: 17.95 };
/** Side strips beside the core (stair door on the west, the gallery on the east). */
export const CORE_STRIPS: Rect[] = [
  { x0: 9.95, y0: 27.577, x1: 11.549, y1: 30.15 },
  { x0: 20.411, y0: 27.577, x1: 21.64, y1: 30.15 },
];

/** Fountain: three nested squares of the sheet (basin, bowl, water). */
const fOuter = pick(14.885, 22.017);
export const FOUNTAIN = {
  cx: (fOuter.x0 + fOuter.x1) / 2,
  cy: (fOuter.y0 + fOuter.y1) / 2,
  outerRect: fOuter,
  bowlRect: pick(15.463, 22.599),
  waterRect: pick(15.613, 22.713),
  /** half sizes, for the walk check */
  outer: Math.max(fOuter.x1 - fOuter.x0, fOuter.y1 - fOuter.y0) / 2,
};

/** Round tables (r = 0.40) with the chairs drawn around each (N, E, S, W). */
export const TABLES: Array<{ x: number; y: number; r: number; chairs: string }> = audit.plazoleta.tables.map((t) => {
  let chairs = "";
  for (const [cx, cy] of audit.plazoleta.chairs) {
    const dx = cx - t.x;
    const dy = cy - t.y;
    if (Math.hypot(dx, dy) > 0.85) continue;
    chairs += Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "N" : "S";
  }
  return { x: t.x, y: t.y, r: t.r, chairs };
});
/** Chair centres exactly as drawn. */
export const CHAIRS: number[][] = audit.plazoleta.chairs;

/** Raised planters: the parts of the outlines that carry the plant blocks. */
const sw = pick(11.734, 19.311); // L: planter + bench
const fb = pick(16.932, 23.741); // L around the fountain corner: planter + bench
export const PLANTERS: Rect[] = [
  { x0: sw.x0, y0: sw.y0, x1: 12.819, y1: sw.y1 },
  pick(11.734, 23.32),
  pick(13.776, 27.08),
  { x0: 17.791, y0: fb.y0, x1: fb.x1, y1: 24.932 },
];

/** Benches: the other arm of each L. */
export const BENCHES: Rect[] = [
  { x0: 12.819, y0: sw.y0, x1: sw.x1, y1: 19.746 },
  { x0: fb.x0, y0: 24.932, x1: fb.x1, y1: fb.y1 },
];

/** Timber deck on the west side. */
export const DECK: Rect = pick(12.013, 21.633);

/** Plant blocks of the sheet (palms, banana, shrubs) with their drawn diameter. */
export const PLANTS: Array<{ kind: string; x: number; y: number; d: number }> = audit.plazoleta.plants;

/** The two U stairs of AR_02 (16 risers, nosings every ~0.30 m, flight divider). */
export const STAIRS = (["core", "east"] as const).map((k) => {
  const s = audit.stairs[k];
  return {
    id: k,
    x0: k === "core" ? 11.651 : 21.157, // inner face of the wall with the door
    x1: s.landingEnd ?? 25.256, // far wall
    y0: s.y0,
    y1: s.y1,
    divider: s.divider as number,
    nosings: s.nosings,
    risers: s.risers,
  };
});
/** Riser height: 16 risers drawn; not dimensioned on the sheets. 3.00 m / 16 (basement storey). */
export const STAIR_RISE = 3.0 / 16;

function ring(r: Rect, pad = 0): number[][] {
  return [
    [r.x0 - pad, r.y0 - pad],
    [r.x1 + pad, r.y0 - pad],
    [r.x1 + pad, r.y1 + pad],
    [r.x0 - pad, r.y1 + pad],
  ];
}

/**
 * Finishes of the architect's references (Andrea, 3-dic-2026): bistro sets, umbrellas, rolling
 * pots and the commercial porcelain floor. Table and chair positions stay as drawn in the DWG.
 */
/** Table style per entry of TABLES: walnut square on a black pedestal (photo 4) or round cream (photo 3). */
export const TABLE_STYLES: Array<"square" | "round"> = ["square", "square", "round", "round", "round", "square", "square"];
/** Side of the square walnut tops; the DWG round table (r = 0.40) keeps its 0.80 m footprint. */
export const SQUARE_TABLE = 0.74;
/** Large cream market umbrellas; `pole` = a free-standing pole between two tables (else through a table). */
export const UMBRELLAS: Array<{ x: number; y: number; r: number; pole: boolean }> = [
  { x: TABLES[1].x, y: TABLES[1].y, r: 1.7, pole: false },
  { x: TABLES[0].x, y: TABLES[0].y, r: 1.7, pole: false },
  // Free pole between the two south tables; radius kept clear of the south wall lanterns.
  { x: (TABLES[2].x + TABLES[5].x) / 2, y: 25.95, r: 1.3, pole: true },
];
/** Large terracotta pots on rolling stands, staggered along the passage (path stays >= 1.4 m wide). */
export const POTS: Array<{ x: number; y: number; r: number }> = [
  { x: 17.0, y: 4.6, r: 0.38 },
  { x: 18.4, y: 9.6, r: 0.38 },
  { x: 17.0, y: 12.0, r: 0.38 },
  { x: 18.4, y: 14.2, r: 0.38 },
];
/** Commercial porcelain: rectified 80 x 80 cm, 3 mm joint, 2.4 m texture repeat; storefront strip width. */
export const PORCELAIN = { tile: 0.8, jointMm: 3, repeat: 2.4, border: 0.28, fieldLine: 0.1 };
/** Sage inlay: a 45° diamond ring around the fountain (outer half-diagonal, band width). */
export const INLAY = { cx: FOUNTAIN.cx, cy: FOUNTAIN.cy, outer: 3.9, width: 0.45 };

/** Walk barriers of the furniture, the stair flights and the toilet fixtures (plan rings). */
export function plazaObstacles(): number[][][] {
  const f = FOUNTAIN.outerRect;
  const out = [
    ring(f),
    ...PLANTERS.map((p) => ring(p)),
    ...BENCHES.map((b) => ring(b)),
    ...TABLES.map((t) => ring({ x0: t.x - t.r, y0: t.y - t.r, x1: t.x + t.r, y1: t.y + t.r })),
  ];
  for (const s of STAIRS) out.push(ring({ x0: s.nosings[0], y0: s.y0, x1: s.x1, y1: s.y1 }));
  // the upper landing of each U sits at +3.00 above the start landing
  for (const s of STAIRS) out.push(ring({ x0: s.x0, y0: s.divider, x1: s.nosings[0], y1: s.y1 }));
  for (const w of audit.fixtures.wc) out.push(ring({ x0: w.bbox[0], y0: w.bbox[1], x1: w.bbox[2], y1: Math.min(w.bbox[3], 27.624) }));
  for (const c of audit.fixtures.counter) out.push(ring({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] }));
  for (const r of TECH_RACKS) out.push(ring(r));
  for (const p of POTS) out.push(ring({ x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }));
  for (const u of UMBRELLAS) if (u.pole) out.push(ring({ x0: u.x - 0.14, y0: u.y - 0.14, x1: u.x + 0.14, y1: u.y + 0.14 }));
  return out;
}

/**
 * Cuarto técnico next to the bathrooms (DWG double door *U829, client 3-dic-2026).
 * Interior is the DWG pocket: west partition 24.035, east wall ~25.548, door at
 * y = 26.077, north wall 27.624. Two 0.60 × 0.50 m 42U racks sit against the
 * north wall, clear of the leaves drawn open 90° (tips at y = 26.84).
 */
export const TECH_ROOM: Rect = { x0: 24.035, y0: 26.077, x1: 25.54, y1: 27.624 };
export const TECH_RACKS: Rect[] = [
  { x0: 24.157, y0: 27.124, x1: 24.757, y1: 27.624 },
  { x0: 24.817, y0: 27.124, x1: 25.417, y1: 27.624 },
];

/** Drop extraction leftovers that sit in a door opening (the *U829 door line). */
export function walkablePartitions(partitions: Rect[]): Rect[] {
  const doors = audit.doors as Array<{ bbox: number[] }>;
  return partitions.filter((p) => {
    const hit = doors.filter((d) => p.x0 < d.bbox[2] && p.x1 > d.bbox[0] && p.y0 < d.bbox[3] && p.y1 > d.bbox[1]);
    if (!hit.length) return true;
    const u0 = Math.min(...hit.map((d) => d.bbox[0]));
    const u1 = Math.min(...hit.map((d) => d.bbox[1]));
    const u2 = Math.max(...hit.map((d) => d.bbox[2]));
    const u3 = Math.max(...hit.map((d) => d.bbox[3]));
    const inOpening = p.x0 >= u0 - 0.02 && p.x1 <= u2 + 0.02 && p.y0 >= u1 - 0.02 && p.y1 <= u3 + 0.11;
    return !inOpening;
  });
}
