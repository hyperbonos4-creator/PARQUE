/** Warm-white apartment paint: which faces get it (pure plan logic, shared by the builder and verify). */
import { DOOR_HEAD, WINDOW_HEAD, WINDOW_SILL, apartmentAt, ceilingZ, floorZ, glazingSill, openingSill, plan, pointInRingT, roomAt } from "../../torre.ts";
import { X01_BOX } from "../../apto201.ts";
import { X02_BOX } from "../../apto202.ts";
import { X03_BOX } from "../../apto203.ts";
import { APTS_P2 } from "../../aptosP2.ts";
import { type TowerId } from "../../vertical.ts";
import { aptBuiltOf, type AptBuilt } from "../../apartmentDoors.ts";

/** Apto x01: door gaps sit in 0.12 m walls next to perpendicular walls (baño principal): tight band. */
const inBox = (b: typeof X01_BOX, x: number, y: number) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
const inX01 = (x: number, y: number) => inBox(X01_BOX, x, y) || inBox(X02_BOX, x, y) || inBox(X03_BOX, x, y) || APTS_P2.some((a) => inBox(a.box, x, y));

export function inGap(x: number, y: number, doors: AptBuilt[], pad = 0.08) {
  for (const b of doors) {
    const l = b.def.leaves[0];
    const px = l.pivot[0] + b.ux * (l.len / 2);
    const py = l.pivot[1] + b.uy * (l.len / 2);
    if (Math.abs((x - px) * b.ux + (y - py) * b.uy) < l.len / 2 + pad && Math.abs((x - px) * b.nx + (y - py) * b.ny) < (inX01(px, py) ? 0.12 : 0.2)) return true;
  }
  return false;
}

export function isOutdoorName(n: string) {
  return /balc[oó]n|terraza|patio|vacio|vacío/.test(n);
}

export function segHitsRect(x0: number, y0: number, x1: number, y1: number, r: { x0: number; y0: number; x1: number; y1: number }) {
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (x >= r.x0 - 0.04 && x <= r.x1 + 0.04 && y >= r.y0 - 0.04 && y <= r.y1 + 0.04) return true;
  }
  return false;
}

/** Indoor side of an apartment wall (a nearby 'balcón' label must not win through a window). */
export function isIndoorPoint(id: TowerId, x: number, y: number) {
  const apt = apartmentAt(id, x, y);
  if (!apt) return false;
  let indoor: { x: number; y: number } | null = null;
  let idist = 9;
  let outdoor: { x: number; y: number } | null = null;
  let odist = 9;
  for (const r of plan(id).rooms) {
    if (!pointInRingT(r.x, r.y, apt.ring)) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (isOutdoorName(r.name.toLowerCase())) {
      if (d < odist) { odist = d; outdoor = r; }
    } else if (d < idist) { idist = d; indoor = r; }
  }
  if (!indoor) return false;
  if (!outdoor || odist > idist) return true;
  const p = plan(id);
  return [...p.windows, ...p.glazing].some((w) => segHitsRect(x, y, outdoor!.x, outdoor!.y, w));
}

export function isAptPainted(id: TowerId, x: number, y: number) {
  // bath walls get tile on top (further out), so paint goes everywhere indoors
  if (isIndoorPoint(id, x, y)) return true;
  return !!apartmentAt(id, x, y) && !isOutdoorName((roomAt(id, x, y) ?? "").toLowerCase());
}

export function windowAt(id: TowerId, x: number, y: number, axis?: "x" | "y") {
  const hit = (w: { x0: number; y0: number; x1: number; y1: number; axis: "x" | "y" }) =>
    (!axis || w.axis === axis) && x >= w.x0 - 0.06 && x <= w.x1 + 0.06 && y >= w.y0 - 0.06 && y <= w.y1 + 0.06;
  const p = plan(id);
  return p.windows.find(hit) ?? p.glazing.find(hit) ?? null;
}

/**
 * Apto x01: the glazing blocks inside the flat (bedroom → pasillo *U185, bath *U186) are built with
 * the glazing sill / head of index.ts (1.00–2.40 and 1.50–2.10), not as French doors: paint the
 * same bands, or the stucco sill under the glass showed as a pink corridor patch.
 */
function x01Glazing(id: TowerId, w: { x0: number; y0: number; x1: number; y1: number; axis: "x" | "y" }) {
  const inside = (b: typeof X01_BOX) => w.x0 > b.x0 && w.x1 < b.x1 && w.y0 > b.y0 && w.y1 < b.y1;
  if (!inside(X01_BOX) && !inside(X02_BOX) && !inside(X03_BOX) && !APTS_P2.some((a) => inside(a.box))) return null;
  if (!plan(id).glazing.some((g) => g.x0 === w.x0 && g.y0 === w.y0 && g.x1 === w.x1 && g.y1 === w.y1)) return null;
  const sill = glazingSill(w);
  return { sill, head: sill > WINDOW_SILL ? DOOR_HEAD : WINDOW_HEAD };
}
const sillOf = (id: TowerId, w: { x0: number; y0: number; x1: number; y1: number; axis: "x" | "y" }) => x01Glazing(id, w)?.sill ?? openingSill(id, w);
const headOf = (id: TowerId, w: { x0: number; y0: number; x1: number; y1: number; axis: "x" | "y" }) => x01Glazing(id, w)?.head ?? WINDOW_HEAD;

/** One paint plate: an oriented thin box (centre, along-axis u, length, thickness, absolute z range). */
export interface PaintBox { cx: number; cy: number; ux: number; uy: number; len: number; T: number; z0: number; z1: number }
const aabbPaint = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number): PaintBox =>
  ({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, ux: 1, uy: 0, len: x1 - x0, T: y1 - y0, z0, z1 });

/** Every solid face of a floor that can bound an apartment room: rings with their height bands (relative to the floor). */
export function aptSolids(id: TowerId): Array<{ ring: number[][]; bands: Array<[number, number]>; wall: boolean }> {
  const p = plan(id);
  const H = ceilingZ(id) - floorZ(id) - 0.02;
  const out: Array<{ ring: number[][]; bands: Array<[number, number]>; wall: boolean }> = [];
  for (const w of p.walls) if (!w.railing) out.push({ ring: w.ring, bands: [[0, H]], wall: true });
  for (const o of p.openings) {
    if (o.kind === "open") out.push({ ring: o.ring, bands: [[DOOR_HEAD, H]], wall: false });
    else if (o.kind === "window?") out.push({ ring: o.ring, bands: [[0, WINDOW_SILL], [2.2, H]], wall: false });
  }
  for (const d of p.doors) if (d.gap && apartmentAt(id, ...centroid(d.gap))) out.push({ ring: d.gap, bands: [[DOOR_HEAD, H]], wall: false });
  return out;
}
const centroid = (r: number[][]): [number, number] => [r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length];

/** Warm-white paint on apartment-facing sides of walls, lintels and window sills (façade / corridor stucco is unchanged). */
function aptPaintWalls(add: (b: PaintBox) => void, id: TowerId, z: number) {
  const doors = aptBuiltOf(id);
  const H = ceilingZ(id) - z - 0.02;
  const T = 0.01;
  const SEG = 0.1;
  const solids = aptSolids(id);
  const walls = solids.filter((o) => o.wall);
  for (const sol of solids) {
    const r = sol.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.02) continue;
      const ux = (b[0] - a[0]) / L;
      const uy = (b[1] - a[1]) / L;
      const px = uy;
      const py = -ux;
      const n = Math.max(1, Math.round(L / SEG));
      const sl = L / n;
      const runs: Record<string, Array<[number, number, Array<[number, number]>]>> = {};
      for (let k = 0; k < n; k++) {
        const s0 = k * sl;
        const s1 = (k + 1) * sl;
        const mx = a[0] + ux * ((s0 + s1) / 2);
        const my = a[1] + uy * ((s0 + s1) / 2);
        if (sol.wall && inGap(mx, my, doors, 0.02)) continue;
        for (const s of [1, -1] as const) {
          const qx = mx + s * px * 0.1;
          const qy = my + s * py * 0.1;
          if (pointInRingT(qx, qy, r)) continue;
          if (walls.some((o) => o.ring !== r && pointInRingT(mx + s * px * 0.02, my + s * py * 0.02, o.ring))) continue;
          const reach = Math.min(0.1, Math.max(0.03, L / 2));
          const along = [0, -(s1 - s0) / 2 + 0.01, (s1 - s0) / 2 - 0.01];
          if (!along.some((d) => [0.1, 0.25, 0.3, 0.5, reach].some((o) => isAptPainted(id, mx + ux * d + s * px * o, my + uy * d + s * py * o)))) continue;
          const ax = Math.abs(ux) > 0.9 ? "x" : Math.abs(uy) > 0.9 ? "y" : undefined;
          const win = sol.wall && ax ? (windowAt(id, mx, my, ax) ?? windowAt(id, a[0] + ux * (s0 + 0.02), a[1] + uy * (s0 + 0.02), ax) ?? windowAt(id, a[0] + ux * (s1 - 0.02), a[1] + uy * (s1 - 0.02), ax)) : null;
          // a window drawn inside a solid wall ring (no hole) does not cut that wall's faces
          const winCuts = win && !pointInRingT((win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, r) ? win : null;
          const pieces: Array<[number, number, Array<[number, number]>]> = [];
          if (!winCuts) pieces.push([s0, s1, sol.bands]);
          else {
            const proj = (x: number, y: number) => (x - a[0]) * ux + (y - a[1]) * uy;
            const cs = [proj(winCuts.x0, winCuts.y0), proj(winCuts.x1, winCuts.y1), proj(winCuts.x0, winCuts.y1), proj(winCuts.x1, winCuts.y0)];
            const w0 = Math.max(s0, Math.min(...cs));
            const w1 = Math.min(s1, Math.max(...cs));
            if (w0 > s0 + 0.01) pieces.push([s0, w0, [[0, H]]]);
            const sill = sillOf(id, winCuts);
            if (w1 > w0) pieces.push([w0, w1, [...(sill > 0.08 ? [[0, sill] as [number, number]] : []), [headOf(id, winCuts), H]]]);
            if (s1 > w1 + 0.01) pieces.push([Math.max(w1, s0), s1, [[0, H]]]);
          }
          (runs[s] ??= []).push(...pieces);
        }
      }
      for (const s of [1, -1] as const) {
        const list = runs[s] ?? [];
        const merged: Array<[number, number, Array<[number, number]>]> = [];
        for (const q of list) {
          const last = merged[merged.length - 1];
          if (last && Math.abs(last[1] - q[0]) < 1e-6 && JSON.stringify(last[2]) === JSON.stringify(q[2])) last[1] = q[1];
          else merged.push([q[0], q[1], q[2]]);
        }
        for (const [a0, a1, bands] of merged)
          for (const [h0, h1] of bands) {
            if (h1 - h0 < 0.08 || a1 - a0 < 0.005) continue;
            const cm = (a0 + a1) / 2;
            add({ cx: a[0] + ux * cm + s * px * (T / 2 + 0.003), cy: a[1] + uy * cm + s * py * (T / 2 + 0.003), ux, uy, len: a1 - a0 + 0.008, T, z0: z + h0, z1: z + h1 });
          }
      }
    }
  }
}

function paintWindowReveals(add: (b: PaintBox) => void, id: TowerId, z: number) {
  const put = (_m: string, b: PaintBox) => add(b);
  const box = aabbPaint;
  const p = plan(id);
  const ceil = ceilingZ(id);
  const T = 0.016;
  for (const w of [...p.windows, ...p.glazing]) {
    const alongX = w.axis === "x";
    const midX = (w.x0 + w.x1) / 2;
    const midY = (w.y0 + w.y1) / 2;
    const sill = sillOf(id, w);
    const HEAD = headOf(id, w);
    for (const s of [-1, 1] as const) {
      const qx = midX + (alongX ? 0 : s * 0.5);
      const qy = midY + (alongX ? s * 0.5 : 0);
      if (!isIndoorPoint(id, qx, qy)) continue;
      if (alongX) {
        const face = s > 0 ? w.y1 + 0.004 : w.y0 - 0.004 - T;
        const y0 = face;
        const y1 = face + T;
        put("aptPaint", box(w.x0 - 0.02, z + HEAD - 0.01, y0, w.x1 + 0.02, ceil, y1));
        if (sill > 0.08) put("aptPaint", box(w.x0 - 0.02, z, y0, w.x1 + 0.02, z + sill + 0.01, y1));
        put("aptPaint", box(w.x0 - 0.07, z + Math.max(0, sill - 0.01), y0, w.x0 + 0.03, z + HEAD + 0.02, y1));
        put("aptPaint", box(w.x1 - 0.03, z + Math.max(0, sill - 0.01), y0, w.x1 + 0.07, z + HEAD + 0.02, y1));
      } else {
        const face = s > 0 ? w.x1 + 0.004 : w.x0 - 0.004 - T;
        const x0 = face;
        const x1 = face + T;
        put("aptPaint", box(x0, z + HEAD - 0.01, w.y0 - 0.02, x1, ceil, w.y1 + 0.02));
        if (sill > 0.08) put("aptPaint", box(x0, z, w.y0 - 0.02, x1, z + sill + 0.01, w.y1 + 0.02));
        put("aptPaint", box(x0, z + Math.max(0, sill - 0.01), w.y0 - 0.07, x1, z + HEAD + 0.02, w.y0 + 0.03));
        put("aptPaint", box(x0, z + Math.max(0, sill - 0.01), w.y1 - 0.03, x1, z + HEAD + 0.02, w.y1 + 0.07));
      }
      // jambs, sill and head of the opening itself (the reveal depth), warm white
      const lo = z;
      const hi = ceil;
      if (alongX) {
        put("aptPaint", box(w.x0 - 0.004, lo, w.y0 - 0.002, w.x0 + 0.035, hi, w.y1 + 0.002));
        put("aptPaint", box(w.x1 - 0.035, lo, w.y0 - 0.002, w.x1 + 0.004, hi, w.y1 + 0.002));
      } else {
        put("aptPaint", box(w.x0 - 0.002, lo, w.y0 - 0.004, w.x1 + 0.002, hi, w.y0 + 0.035));
        put("aptPaint", box(w.x0 - 0.002, lo, w.y1 - 0.035, w.x1 + 0.002, hi, w.y1 + 0.004));
      }
    }
  }
}

/** All warm-white paint plates of a floor (used by the builder and by verify's coverage sweep). */
export function aptPaintPieces(id: TowerId): PaintBox[] {
  const out: PaintBox[] = [];
  const z = floorZ(id);
  aptPaintWalls((b) => out.push(b), id, z);
  paintWindowReveals((b) => out.push(b), id, z);
  return out;
}

