/**
 * Every apartment door on Pisos 2–7 (entrance and interior): the same DoorState / E
 * system as N1. Starts closed, swings ~90° toward the DWG open point, and blocks
 * the walker while closed. Stair/emergency doors are excluded (open arrival / fire door).
 */
import type { DoorDef, DoorLeaf } from "./doors.ts";
import { STAIR_CORES, TOWER_IDS, type TowerId } from "./vertical.ts";
import { apartmentAt, furnitureOf, isStairArrivalDoor, plan, pointInRingT, roomAt, type TowerDoor } from "./torre.ts";

const LEAF_THICK = 0.042;
const CLEAR = 0.03;

function unit(dx: number, dy: number): [number, number] {
  const L = Math.hypot(dx, dy) || 1;
  return [dx / L, dy / L];
}

function rectAround(p: [number, number], c: [number, number], len: number, t: number) {
  const q: [number, number] = [p[0] + c[0] * len, p[1] + c[1] * len];
  const h = t / 2;
  const ax = Math.abs(c[0]) >= Math.abs(c[1]);
  return {
    x0: Math.min(p[0], q[0]) - (ax ? 0 : h),
    x1: Math.max(p[0], q[0]) + (ax ? 0 : h),
    y0: Math.min(p[1], q[1]) - (ax ? h : 0),
    y1: Math.max(p[1], q[1]) + (ax ? h : 0),
  };
}

export interface AptBuilt {
  def: DoorDef;
  floor: TowerId;
  src: TowerDoor;
  entry: boolean;
  /** Unit along the closed leaf, hinge → latch. */
  ux: number;
  uy: number;
  /** Unit normal in the swing direction (toward the open leaf). */
  nx: number;
  ny: number;
  /** Wall extents along the normal from the closed line (negative / positive). */
  t0: number;
  t1: number;
}

function wallExtents(d: TowerDoor, hx: number, hy: number, _ux: number, _uy: number, nx: number, ny: number): [number, number] {
  const pts = d.gap ?? [d.hinge, d.closed, d.open];
  let t0 = 0;
  let t1 = 0;
  for (const [x, y] of pts) {
    const t = (x - hx) * nx + (y - hy) * ny;
    t0 = Math.min(t0, t);
    t1 = Math.max(t1, t);
  }
  if (t1 - t0 < 0.06) {
    t0 = Math.min(t0, -0.05);
    t1 = Math.max(t1, 0.05);
  }
  return [t0, t1];
}

/** Largest swing that keeps the open leaf out of walls and furniture. */
function clearSwing(id: TowerId, hx: number, hy: number, ux: number, uy: number, sign: number, len: number): number {
  const walls = plan(id).walls;
  const furn = furnitureOf(id);
  const blocked = (x: number, y: number) => {
    if (walls.some((w) => !w.railing && pointInRingT(x, y, w.ring))) return true;
    return furn.some((f) => x > f.x0 + 0.03 && x < f.x1 - 0.03 && y > f.y0 + 0.03 && y < f.y1 - 0.03);
  };
  const a0 = Math.atan2(uy, ux);
  let ang = (55 * Math.PI) / 180;
  for (let deg = 90; deg >= 55; deg -= 5) {
    const a = a0 + sign * ((deg * Math.PI) / 180);
    const ox = Math.cos(a);
    const oy = Math.sin(a);
    let hit = false;
    for (let i = 2; i <= 8 && !hit; i++) {
      const s = (len * i) / 8;
      for (const k of [0, 0.02, -0.02]) {
        if (blocked(hx + ox * s - oy * k, hy + oy * s + ox * k)) {
          hit = true;
          break;
        }
      }
    }
    if (!hit) return (deg * Math.PI) / 180;
  }
  return ang;
}

function classify(id: TowerId, d: TowerDoor): { entry: boolean; aptId: string | null; room: string | null } {
  const mx = (d.hinge[0] + d.closed[0]) / 2;
  const my = (d.hinge[1] + d.closed[1]) / 2;
  const [ux, uy] = unit(d.closed[0] - d.hinge[0], d.closed[1] - d.hinge[1]);
  const nx = -uy;
  const ny = ux;
  const a = apartmentAt(id, mx + nx * 0.35, my + ny * 0.35);
  const b = apartmentAt(id, mx - nx * 0.35, my - ny * 0.35);
  const entry = Boolean(a) !== Boolean(b);
  const inside = a ?? b;
  const ix = a ? mx + nx * 0.35 : mx - nx * 0.35;
  const iy = a ? my + ny * 0.35 : my - ny * 0.35;
  return { entry, aptId: inside?.id ?? null, room: roomAt(id, ix, iy) };
}

function buildAll(): AptBuilt[] {
  const out: AptBuilt[] = [];
  for (const id of TOWER_IDS) {
    let n = 0;
    for (const d of plan(id).doors) {
      if (STAIR_CORES.some((c) => isStairArrivalDoor(d, c))) continue;
      const [ux, uy] = unit(d.closed[0] - d.hinge[0], d.closed[1] - d.hinge[1]);
      const cLen = Math.hypot(d.closed[0] - d.hinge[0], d.closed[1] - d.hinge[1]);
      const len = Math.max(0.42, Math.min(d.r || cLen, cLen) - CLEAR);
            const cross = ux * (d.open[1] - d.hinge[1]) - uy * (d.open[0] - d.hinge[0]);
      const sign = cross > 0 ? 1 : -1;
      const nx = sign > 0 ? -uy : uy;
      const ny = sign > 0 ? ux : -ux;
      // swing normal should point toward the open leaf
      const toward = (d.open[0] - d.hinge[0]) * nx + (d.open[1] - d.hinge[1]) * ny;
      const sx = toward >= 0 ? nx : -nx;
      const sy = toward >= 0 ? ny : -ny;
      const pivot: [number, number] = [d.hinge[0] + ux * 0.02, d.hinge[1] + uy * 0.02];
      const phi = Math.atan2(uy, ux);
      const swing = d.swing ?? clearSwing(id, pivot[0], pivot[1], ux, uy, sign, len);
      const leafId = `${id}-apt-${n}`;
      const info = classify(id, d);
      const entry = d.entry ?? info.entry;
      const { aptId, room } = info;
      const kind = entry ? ("aptEntry" as const) : ("aptInner" as const);
      const roomBit = d.room ? d.room : room && !/escalera|vacio|vacío|shut|tecnico/i.test(room) ? room : "interior";
      const label = entry ? `Apto ${aptId ?? id} · acceso` : `Apto ${aptId ?? id} · ${roomBit}`;
      const leaf: DoorLeaf = {
        id: leafId,
        pivot,
        baseYaw: -phi,
        sign,
        len,
        rect: rectAround(pivot, [ux, uy], len, LEAF_THICK),
        height: 2.1,
        swing,
      };
      const [t0, t1] = wallExtents(d, pivot[0], pivot[1], ux, uy, sx, sy);
      out.push({
        def: {
          id: leafId,
          kind,
          label,
          leaves: [leaf],
          center: [pivot[0] + ux * (len / 2), pivot[1] + uy * (len / 2)],
        },
        floor: id,
        src: d,
        entry,
        ux,
        uy,
        nx: sx,
        ny: sy,
        t0,
        t1,
      });
      n++;
    }
  }
  return out;
}

let cache: AptBuilt[] | null = null;
export const aptBuilt = (): AptBuilt[] => (cache ??= buildAll());
export const APT_DOORS: () => DoorDef[] = () => aptBuilt().map((b) => b.def);
export function aptDoorsOf(id: TowerId): DoorDef[] {
  return aptBuilt().filter((b) => b.floor === id).map((b) => b.def);
}
export function aptBuiltOf(id: TowerId): AptBuilt[] {
  return aptBuilt().filter((b) => b.floor === id);
}
export const APT_LEAF_TO_DOOR: () => Record<string, string> = () =>
  Object.fromEntries(aptBuilt().flatMap((b) => b.def.leaves.map((l) => [l.id, b.def.id])));

export function aptDoorHinges(zOf: (id: TowerId) => number): Record<string, [number, number, number, number, number, number, number]> {
  return Object.fromEntries(
    aptBuilt().flatMap((b) =>
      b.def.leaves.map((l) => [l.id, [l.pivot[0], l.pivot[1], l.sign, l.len, l.baseYaw, zOf(b.floor), l.swing ?? Math.PI / 2] as [number, number, number, number, number, number, number]]),
    ),
  );
}

export function aptLeavesOf(id: TowerId): Array<{ id: string; x0: number; y0: number; x1: number; y1: number }> {
  return aptDoorsOf(id).flatMap((d) => d.leaves.map((l) => ({ id: d.id, ...l.rect })));
}

/** Closed-leaf sector (hinge → closed, plus the 90° swing toward the open point), for furniture clearance. */
export function aptSwingHits(
  b: AptBuilt,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  inset = 0.04,
): boolean {
  const ix0 = x0 + inset;
  const iy0 = y0 + inset;
  const ix1 = x1 - inset;
  const iy1 = y1 - inset;
  if (ix1 <= ix0 || iy1 <= iy0) return false;
  const inside = (x: number, y: number) => x >= ix0 && x <= ix1 && y >= iy0 && y <= iy1;
  const l = b.def.leaves[0];
  const hx = l.pivot[0];
  const hy = l.pivot[1];
  const a0 = Math.atan2(b.uy, b.ux);
  const a1 = a0 + b.def.leaves[0].sign * (l.swing ?? Math.PI / 2);
  const len = l.len + 0.04;
  if (inside(hx, hy)) return true;
  for (let i = 0; i <= 8; i++) {
    const a = a0 + (a1 - a0) * (i / 8);
    if (inside(hx + Math.cos(a) * len, hy + Math.sin(a) * len)) return true;
  }
  return false;
}
