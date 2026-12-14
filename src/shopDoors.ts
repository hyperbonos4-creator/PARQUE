/**
 * Proposed 0.90 m glass doors, one per local (propuesta, no está en el plano).
 * Shared by the scene, the walk collider and scripts/verify.ts.
 */
import raw from "./data/locales.doors.json" with { type: "json" };

export type Rect = { x0: number; y0: number; x1: number; y1: number };

export type ShopDoor = {
  id: string;
  local: string;
  source: string;
  front: [number, number, number, number];
  axis: "x" | "y";
  edge?: string | null;
  bbox: [number, number, number, number];
  hinge: [number, number];
  leafDir: number;
  inward: [number, number];
  width: number;
};

export const SHOP_DOOR_WIDTH = 0.9;
/** Door leaf from the floor to the vitrina transom. */
export const SHOP_DOOR_SILL = 0.02;
export const SHOP_DOOR_HEAD = 2.107;
/** Client, 3-dic-2026: no masonry sill under any vitrina; glass and a slim frame go to N+0.00. */
export const VITRINA_GLASS_BOTTOM = 0;
export const VITRINA_BOTTOM_RAIL = 0.035;
export const SHOP_DOORS: ShopDoor[] = raw.doors as ShopDoor[];

export function doorOnFront(f: Rect): ShopDoor | undefined {
  return SHOP_DOORS.find(
    (d) =>
      Math.abs(d.front[0] - f.x0) < 0.02 &&
      Math.abs(d.front[1] - f.y0) < 0.02 &&
      Math.abs(d.front[2] - f.x1) < 0.02 &&
      Math.abs(d.front[3] - f.y1) < 0.02,
  );
}

/** Shop fronts with a 0.90 m gap at each proposed door (fixed glass stays solid). */
export function gappedFronts(fronts: Rect[]): Rect[] {
  const out: Rect[] = [];
  for (const f of fronts) {
    const d = doorOnFront(f);
    if (!d) {
      out.push(f);
      continue;
    }
    const [dx0, dy0, dx1, dy1] = d.bbox;
    if (d.axis === "x") {
      if (dx0 > f.x0 + 0.02) out.push({ x0: f.x0, y0: f.y0, x1: dx0, y1: f.y1 });
      if (dx1 < f.x1 - 0.02) out.push({ x0: dx1, y0: f.y0, x1: f.x1, y1: f.y1 });
    } else {
      if (dy0 > f.y0 + 0.02) out.push({ x0: f.x0, y0: f.y0, x1: f.x1, y1: dy0 });
      if (dy1 < f.y1 - 0.02) out.push({ x0: f.x0, y0: dy1, x1: f.x1, y1: f.y1 });
    }
  }
  return out;
}

export function shopDoorClosedRect(d: ShopDoor): Rect {
  return { x0: d.bbox[0], y0: d.bbox[1], x1: d.bbox[2], y1: d.bbox[3] };
}

/** Midpoint of the door on the public side, used to test the 2 m auto-open radius. */
export function shopDoorApproach(d: ShopDoor): [number, number] {
  const mx = (d.bbox[0] + d.bbox[2]) / 2;
  const my = (d.bbox[1] + d.bbox[3]) / 2;
  return [mx - d.inward[0] * 0.4, my - d.inward[1] * 0.4];
}
