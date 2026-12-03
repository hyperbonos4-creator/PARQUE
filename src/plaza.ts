/**
 * Plazuela (plazoleta) of Nivel 1: layout read off AR_02 (sheet 2, registered on the DWG
 * columns: x = 15.79 + (px − 390)/47.86, y = 17.76 − (py − 622)/48.1 on the 300 dpi crop).
 * Pure data, shared by the scene, the walk collider and scripts/verify.ts.
 */
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Open void over the plazuela (thin overhead line of the sheet): N+4.20 slab edge. */
export const VOID: Rect = { x0: 11.61, y0: 19.26, x1: 20.49, y1: 27.5 };
/** Floor of the plazuela including the covered gallery around the void. */
export const COURT: Rect = { x0: 9.95, y0: 17.95, x1: 21.64, y1: 27.5 };
/** Passage from the park entrance (inner door at y = 1.90) into the plazuela. */
export const PASSAGE: Rect = { x0: 16.56, y0: 1.9, x1: 18.86, y1: 17.95 };
/** Side strips beside the core (stair door on the west, lifts on the east). */
export const CORE_STRIPS: Rect[] = [
  { x0: 9.95, y0: 27.5, x1: 11.62, y1: 30.15 },
  { x0: 20.45, y0: 27.5, x1: 21.64, y1: 30.15 },
];

/** Fountain: outer basin 2.95 m square, inner bowl 1.80 m (AR_02). */
export const FOUNTAIN = { cx: 16.34, cy: 23.47, outer: 1.475, inner: 0.9 };

/** Café tables of the sheet; chairs lists the sides that get one (N, E, S, W). */
export const TABLES: Array<{ x: number; y: number; chairs: string }> = [
  { x: 12.87, y: 25.7, chairs: "NSE" },
  { x: 12.87, y: 22.75, chairs: "NSE" },
  { x: 16.79, y: 26.55, chairs: "SEW" },
  { x: 19.19, y: 26.55, chairs: "SEW" },
  { x: 19.24, y: 23.52, chairs: "NSEW" },
  { x: 17.84, y: 21.02, chairs: "NSEW" },
  { x: 13.87, y: 20.35, chairs: "NEW" },
];

/** Raised planters (brick with a stone coping). */
export const PLANTERS: Rect[] = [
  { x0: 11.5, y0: 19.3, x1: 12.85, y1: 21.1 }, // south-west corner, by the L bench
  { x0: 11.66, y0: 23.3, x1: 12.08, y1: 26.45 }, // strip along the deck
  { x0: 13.8, y0: 26.95, x1: 15.15, y1: 27.45 }, // against the stair wall
  { x0: 17.95, y0: 23.6, x1: 18.55, y1: 24.42 }, // beside the fountain bench
];

/** Benches: wood slats on a laja base (L of the sheet and the one by the fountain). */
export const BENCHES: Rect[] = [
  { x0: 12.85, y0: 19.3, x1: 17.42, y1: 19.75 },
  { x0: 12.85, y0: 19.75, x1: 13.3, y1: 21.1 },
  { x0: 17.0, y0: 24.5, x1: 18.55, y1: 24.95 },
];

/** Timber deck on the west side (rectangle of the sheet). */
export const DECK: Rect = { x0: 12.01, y0: 21.64, x1: 13.71, y1: 26.63 };

function ring(r: Rect, pad = 0): number[][] {
  return [
    [r.x0 - pad, r.y0 - pad],
    [r.x1 + pad, r.y0 - pad],
    [r.x1 + pad, r.y1 + pad],
    [r.x0 - pad, r.y1 + pad],
  ];
}

/** Walk barriers of the furniture (rings in plan metres). */
export function plazaObstacles(): number[][][] {
  const f = FOUNTAIN;
  return [
    ring({ x0: f.cx - f.outer, y0: f.cy - f.outer, x1: f.cx + f.outer, y1: f.cy + f.outer }),
    ...PLANTERS.map((p) => ring(p)),
    ...BENCHES.map((b) => ring(b)),
    ...TABLES.map((t) => ring({ x0: t.x - 0.45, y0: t.y - 0.45, x1: t.x + 0.45, y1: t.y + 0.45 })),
  ];
}
