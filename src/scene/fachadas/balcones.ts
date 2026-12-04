/**
 * Park-front balconies and windows of Pisos 2-4 (Luisa 4-dic-2026, render fachada parque):
 *  - every window is a tall French window, dark wood frame with a grid of mullions (3 x 4);
 *  - each window has its own small cantilevered balcony (plan outline, 1.00 m deep): a thin
 *    terracotta slab with a moulded edge, a brown WOOD railing of turned balusters with a top
 *    handrail whose sides flare outward toward the front, and a small potted plant at each end;
 *  - white wall between balconies with a small wall sconce (up / down glow) between windows.
 * Plan frame: x along the front, y = 0 the outer face of the front wall, balconies at y < 0
 * (world z = plan y, the park side is -z).
 */
import * as THREE from "three";
import type { Rect } from "../../collision";
import { RAIL_H, WINDOW_HEAD, floorZ, parkBalconies, parkWindows } from "../../torre.ts";
import type { TowerId } from "../../vertical.ts";
import { type Put, box } from "../core/geometry.ts";
import { lightCard, shrub } from "./detalles.ts";

/** Railing line: from the wall (inset `w` from the slab side) to the front (inset `f`), eased. */
function railPath(b: Rect): number[][] {
  const wIn = 0.14; // at the wall
  const fIn = 0.05; // at the front corners: the sides flare outward
  const back = b.y1 - 0.02;
  const front = b.y0 + 0.05;
  const side = (x0: number, sgn: number) => {
    const pts: number[][] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const e = t * t; // curve: straight off the wall, opening toward the front
      pts.push([x0 + sgn * (wIn + (fIn - wIn) * e), back + (front - back) * t]);
    }
    return pts;
  };
  const left = side(b.x0, 1);
  const right = side(b.x1, -1).reverse();
  return [...left, ...right];
}

function segBox(a: number[], b: number[], t: number, h0: number, h1: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(L + t * 0.5, h1 - h0, t);
  g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  g.translate((a[0] + b[0]) / 2, (h0 + h1) / 2, (a[1] + b[1]) / 2);
  return g;
}

/** Turned wooden baluster (lathe: base, belly, neck). */
const BALUSTER = (() => {
  const h = RAIL_H - 0.15;
  const prof = [
    [0.0, 0], [0.022, 0], [0.022, 0.05], [0.014, 0.08], [0.024, 0.3], [0.016, 0.52], [0.013, h - 0.08], [0.02, h - 0.05], [0.02, h], [0.0, h],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(prof, 8);
})();

function woodRailing(put: Put, b: Rect, z: number) {
  const path = railPath(b);
  const z0 = z + 0.1;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const c = path[i + 1];
    put("woodDark", segBox(a, c, 0.075, z + RAIL_H - 0.055, z + RAIL_H)); // handrail
    put("woodDark", segBox(a, c, 0.05, z + 0.06, z0)); // bottom rail
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n = Math.max(1, Math.round(L / 0.11));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const g = BALUSTER.clone();
      g.translate(a[0] + (c[0] - a[0]) * t, z0, a[1] + (c[1] - a[1]) * t);
      put("woodDark", g);
    }
  }
}

/** Small terracotta pot with a leafy plant (render: one at each end of the balcony). */
function pot(put: Put, x: number, y: number, z: number, seed: number) {
  const prof = [[0, 0], [0.1, 0], [0.13, 0.04], [0.15, 0.26], [0.165, 0.28], [0.14, 0.28]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(prof, 14);
  g.translate(x, z, y);
  put("pot", g);
  put("soil", new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12).translate(x, z + 0.25, y));
  shrub(put, x, y, z + 0.26, 0.2, 0.42, seed % 2 === 0, seed);
}

/** Thin cantilever slab (Piso 2 only: the N3/N4 balconies are part of the floor slab) and the moulded terracotta edge. */
function balconySlab(put: Put, b: Rect, z: number, own: boolean) {
  if (own) {
    put("slabEdge", box(b.x0, z - 0.2, b.y0, b.x1, z - 0.02, b.y1));
    put("tile", box(b.x0, z - 0.02, b.y0, b.x1, z, b.y1));
  }
  // moulding: a proud lip under the floor line and a smaller fillet below it, on the three free sides
  const lip = (d: number, h0: number, h1: number) => {
    put("brick", box(b.x0 - d, h0, b.y0 - d, b.x1 + d, h1, b.y0 + 0.06)); // front
    put("brick", box(b.x0 - d, h0, b.y0 - d, b.x0 + 0.06, h1, b.y1)); // sides
    put("brick", box(b.x1 - 0.06, h0, b.y0 - d, b.x1 + d, h1, b.y1));
  };
  lip(0.04, z - 0.07, z + 0.005);
  lip(0.02, z - 0.2, z - 0.07);
  lip(0.005, z - 0.26, z - 0.2);
}

/** Small up/down wall sconce: dark body, glowing slots top and bottom, two light washes. */
function sconce(put: Put, x: number, h: number) {
  const f = -0.012;
  put("lamp", box(x - 0.05, h - 0.12, f - 0.08, x + 0.05, h + 0.12, f));
  put("glow", box(x - 0.04, h + 0.12, f - 0.07, x + 0.04, h + 0.13, f - 0.01));
  put("glow", box(x - 0.04, h - 0.13, f - 0.07, x + 0.04, h - 0.12, f - 0.01));
  lightCard(put, "wash", x, h + 0.6, f - 0.004, 0.55, 1.1, "z");
  lightCard(put, "wash", x, h - 0.6, f - 0.004, 0.55, 1.1, "z");
}

/** French window with a dark wood frame and a 3 x 4 grid (render), centred in the wall. */
function gridWindow(put: Put, x0: number, x1: number, y0: number, y1: number, h0: number, h1: number) {
  const c = (y0 + y1) / 2;
  const F = 0.07;
  const t = 0.08;
  const B = (a: number, q0: number, b: number, q1: number, mat = "woodDark", th = t) => put(mat, box(a, q0, c - th / 2, b, q1, c + th / 2));
  B(x0, h0, x0 + F, h1);
  B(x1 - F, h0, x1, h1);
  B(x0 + F, h1 - F, x1 - F, h1);
  B(x0 + F, h0, x1 - F, h0 + 0.1);
  const cols = 3;
  const rows = 4;
  for (let i = 1; i < cols; i++) {
    const x = x0 + ((x1 - x0) * i) / cols;
    B(x - 0.035, h0 + 0.1, x + 0.035, h1 - F); // leaf stiles
  }
  for (let i = 0; i < cols; i++) {
    const a = x0 + ((x1 - x0) * i) / cols;
    const b = x0 + ((x1 - x0) * (i + 1)) / cols;
    for (let j = 1; j < rows; j++) {
      const h = h0 + 0.1 + ((h1 - F - h0 - 0.1) * j) / rows;
      B(a + 0.02, h - 0.016, b - 0.02, h + 0.016, "woodDark", 0.04); // glazing bars
    }
  }
  B(x0 + F, h0 + 0.1, x1 - F, h1 - F, "glass", 0.012);
}

/** Park front of one floor: grid windows, per-window balconies, sconces. `put` is the floor group. */
export function parkFront(put: Put, id: TowerId) {
  const bs = parkBalconies(id);
  if (!bs.length) return;
  const z = floorZ(id);
  for (const w of parkWindows(id)) gridWindow(put, w.x0, w.x1, w.y0, w.y1, z, z + WINDOW_HEAD);
  bs.forEach((b, i) => {
    balconySlab(put, b, z, id === "P2");
    woodRailing(put, b, z);
    pot(put, b.x0 + 0.3, b.y0 + 0.28, z, i * 2 + 1);
    pot(put, b.x1 - 0.3, b.y0 + 0.28, z, i * 2 + 2);
  });
  // sconces: between neighbouring balconies and just outside the two end ones
  const xs = [bs[0].x0 - 0.45, ...bs.slice(1).map((b, i) => (bs[i].x1 + b.x0) / 2), bs[bs.length - 1].x1 + 0.45];
  for (const x of xs) sconce(put, x, z + 1.75);
}

export function isParkWindow(id: TowerId, w: { x0: number; y0: number; axis: string }) {
  return parkBalconies(id).length > 0 && parkWindows(id).some((p) => p.x0 === w.x0 && p.y0 === w.y0 && p.axis === w.axis);
}
