/**
 * Walk-mode collision for Nivel 1. Pure functions, no three.js, so
 * scripts/verify.ts can run the same code under node.
 *
 * Barriers: every wall ring, the shop fronts (vitrinas) and partitions of
 * PS-ARQ-PUERTAS, and the 40 columns of the sheet. The two pedestrian doors
 * (park and rear) stay open so the walk can enter the plazoleta.
 * Proposed shop doors leave a 0.90 m gap in the glass; the leaf is a barrier until it opens.
 */
import { sideStair } from "./rear.ts";

export type Ring = number[][];

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface CollisionGeom {
  footprint: { width: number; depth: number };
  walls: Ring[];
  fronts: Rect[];
  partitions: Rect[];
  columns: number[][];
  gates: Array<{ x0: number; x1: number; sill: number; head: number }>;
  /** Extra barriers: plazuela furniture (fountain, planters, benches, tables). */
  obstacles?: Ring[];
  /** Proposed shop-door leaves; solid while closed, skipped when their id is in setOpen. */
  doorLeaves?: Array<Rect & { id: string }>;
  /** The building barriers apply here whatever the ground height (the park-front andén is below N-0.15). */
  solidZone?: Rect;
  /** Feet heights where the barriers apply (default: Nivel 1, N−0.15 to N+4.05); the tower floors pass their own storey. */
  feetBand?: [number, number];
}

type Seg = [number, number, number, number];

export const BODY_RADIUS = 0.28;
const MAX_STEP = 0.07;
/** Contact skin: bodies are resolved to BODY_RADIUS + SKIN, penetration tested at BODY_RADIUS. */
export const SKIN = 0.002;

function rectRing(r: Rect): Ring {
  return [
    [r.x0, r.y0],
    [r.x1, r.y0],
    [r.x1, r.y1],
    [r.x0, r.y1],
  ];
}

export function barrierRings(g: CollisionGeom): Ring[] {
  return [
    ...g.walls,
    ...g.fronts.map(rectRing),
    ...g.partitions.map(rectRing),
    ...g.columns.map((c) => rectRing({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] })),
    ...(g.obstacles ?? []),
  ];
}

export function makeCollider(g: CollisionGeom) {
  const segs: Seg[] = [];
  for (const ring of barrierRings(g)) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 > 1e-8) segs.push([a[0], a[1], b[0], b[1]]);
    }
  }
  const doorSegs: Array<{ id: string; seg: Seg }> = [];
  for (const r of g.doorLeaves ?? []) {
    const ring = rectRing(r);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 > 1e-8) doorSegs.push({ id: r.id, seg: [a[0], a[1], b[0], b[1]] });
    }
  }
  let openDoors = new Set<string>();
  const setOpen = (ids: Iterable<string>) => {
    openDoors = new Set(ids);
  };

  const D = g.footprint.depth;

  // Uniform grid so each step only tests nearby segments.
  const CELL = 1;
  const grid = new Map<string, Seg[]>();
  for (const s of segs) {
    const x0 = Math.floor((Math.min(s[0], s[2]) - BODY_RADIUS) / CELL);
    const x1 = Math.floor((Math.max(s[0], s[2]) + BODY_RADIUS) / CELL);
    const y0 = Math.floor((Math.min(s[1], s[3]) - BODY_RADIUS) / CELL);
    const y1 = Math.floor((Math.max(s[1], s[3]) + BODY_RADIUS) / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iy = y0; iy <= y1; iy++) {
        const k = `${ix},${iy}`;
        const list = grid.get(k);
        if (list) list.push(s);
        else grid.set(k, [s]);
      }
    }
  }

  // Virtual barriers of the rear (pure segments, so they slide like any wall; t46 replaced the
  // old position snaps, which threw the walker 0.15–0.45 m back and forth at the railing):
  // - the retaining line along the rear face y = D below N+0.20, open at the garage openings
  //   (below their head) and over the foot landing of the side stair;
  // - the east end wall of the side-stair cut below N−0.20.
  function rearSegs(feet: number): Seg[] {
    const out: Seg[] = [];
    if (feet < 0.2) {
      const gaps: Array<[number, number]> = g.gates.filter((d) => feet < d.head - 0.15).map((d) => [d.x0 + 0.2, d.x1 - 0.2]);
      gaps.push([sideStair.footX0 + 0.1, sideStair.xFoot - 0.1]);
      gaps.sort((a, b) => a[0] - b[0]);
      let x = -40;
      for (const [a, b] of gaps) {
        if (a > x) out.push([x, D, a, D]);
        x = Math.max(x, b);
      }
      out.push([x, D, 60, D]);
    }
    if (feet < -0.2) out.push([sideStair.xFoot, sideStair.y0, sideStair.xFoot, D + 0.3]);
    return out;
  }

  /**
   * Push a body of radius BODY_RADIUS out of every barrier: deepest contact first, resolved
   * along its normal to the radius plus a small skin, repeated until nothing penetrates. The
   * result for a body pressed against walls is a fixed point (same input -> same position every
   * frame): smooth sliding along walls and corners, no back-and-forth correction.
   */
  function pushOut(x: number, y: number, feet: number) {
    let cx = x;
    let cy = y;
    const zone = g.solidZone;
    const inZone = zone !== undefined && cx >= zone.x0 && cx <= zone.x1 && cy >= zone.y0 && cy <= zone.y1;
    const solid = g.feetBand ? feet >= g.feetBand[0] && feet <= g.feetBand[1] : (feet > -0.15 || inZone) && feet < 4.05;
    const extra = rearSegs(feet);
    let ok = false;
    for (let iter = 0; iter < 12; iter++) {
      let best: [number, number, number] | null = null; // depth, nx, ny (unit normal) at the deepest contact
      let bpx = 0;
      let bpy = 0;
      const test = (ax: number, ay: number, bx: number, by: number) => {
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / len2));
        const px = ax + dx * t;
        const py = ay + dy * t;
        const ox = cx - px;
        const oy = cy - py;
        const dist = Math.hypot(ox, oy);
        if (dist >= BODY_RADIUS || dist < 1e-9) return;
        const depth = BODY_RADIUS - dist;
        if (!best || depth > best[0]) {
          best = [depth, ox / dist, oy / dist];
          bpx = px;
          bpy = py;
        }
      };
      if (solid) {
        for (const sg of grid.get(`${Math.floor(cx / CELL)},${Math.floor(cy / CELL)}`) ?? []) test(...sg);
        for (const { id, seg } of doorSegs) if (!openDoors.has(id)) test(...seg);
      }
      for (const sg of extra) test(...sg);
      if (!best) {
        ok = true;
        break;
      }
      const [, nx, ny] = best as [number, number, number];
      cx = bpx + nx * (BODY_RADIUS + SKIN);
      cy = bpy + ny * (BODY_RADIUS + SKIN);
    }
    /** ok = false: still touching after the iterations (tight concave corner); the caller keeps
     * its previous position instead of hopping between the faces */
    return { x: cx, y: cy, ok };
  }

  /** Unit normals (pointing out of the barrier) of every contact within the radius + 2 cm. */
  function contacts(x: number, y: number, feet: number): Array<[number, number]> {
    const zone = g.solidZone;
    const inZone = zone !== undefined && x >= zone.x0 && x <= zone.x1 && y >= zone.y0 && y <= zone.y1;
    const solid = g.feetBand ? feet >= g.feetBand[0] && feet <= g.feetBand[1] : (feet > -0.15 || inZone) && feet < 4.05;
    const out: Array<[number, number]> = [];
    const test = (ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const ox = x - (ax + dx * t);
      const oy = y - (ay + dy * t);
      const d = Math.hypot(ox, oy);
      if (d < BODY_RADIUS + 0.02 && d > 1e-9) out.push([ox / d, oy / d]);
    };
    if (solid) {
      for (const sg of grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) test(...sg);
      for (const { id, seg } of doorSegs) if (!openDoors.has(id)) test(...seg);
    }
    for (const sg of rearSegs(feet)) test(...sg);
    return out;
  }

  /** Move from (x, y) by (mx, my) in sub-steps no longer than MAX_STEP, so thin walls cannot be skipped. */
  function move(x: number, y: number, mx: number, my: number, feetAt: (x: number, y: number) => number) {
    const dist = Math.hypot(mx, my);
    const n = Math.max(1, Math.ceil(dist / MAX_STEP));
    let cx = x;
    let cy = y;
    for (let i = 0; i < n; i++) {
      const next = pushOut(cx + mx / n, cy + my / n, feetAt(cx, cy));
      cx = next.x;
      cy = next.y;
    }
    return { x: cx, y: cy };
  }

  /**
   * Line of sight in plan: true if the segment (x0,y0)-(x1,y1) crosses no wall, front, partition,
   * column or obstacle. The last 0.12 m before the target are ignored, so a door that sits in
   * a wall opening is not hidden by the wall ends beside it. Doors themselves never block.
   */
  function lineClear(x0: number, y0: number, x1: number, y1: number) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1e-6) return true;
    const k = Math.max(0, L - 0.12) / L;
    const ex = x0 + (x1 - x0) * k;
    const ey = y0 + (y1 - y0) * k;
    const cross = (ax: number, ay: number, bx: number, by: number) => {
      const d1 = (ex - x0) * (ay - y0) - (ey - y0) * (ax - x0);
      const d2 = (ex - x0) * (by - y0) - (ey - y0) * (bx - x0);
      const d3 = (bx - ax) * (y0 - ay) - (by - ay) * (x0 - ax);
      const d4 = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax);
      return d1 * d2 < 0 && d3 * d4 < 0;
    };
    for (const [ax, ay, bx, by] of segs) if (cross(ax, ay, bx, by)) return false;
    return true;
  }

  return { move, pushOut, contacts, setOpen, lineClear, segmentCount: segs.length };
}

export function pointInRing(x: number, y: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
