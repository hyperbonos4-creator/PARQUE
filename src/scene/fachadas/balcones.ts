/**
 * Park-front balconies and windows of Pisos 2-4 (Luisa 4-dic-2026, render fachada parque):
 *  - every window is a tall French window, dark wood frame with a grid of mullions (3 x 4);
 *  - Pisos 3-4: each window has its own small cantilevered balcony (plan outline, 1.00 m deep);
 *    Piso 2: one shared balcony along the three windows (N2 plan, 10.63-25.05; three siblings).
 *    Every balcony: a thin
 *    terracotta slab with a moulded edge, a brown WOOD railing of turned balusters with a top
 *    handrail whose sides flare outward toward the front, and a small potted plant at each end;
 *  - white wall between balconies with a small wall sconce (up / down glow) between windows.
 * Plan frame: x along the front, y = 0 the outer face of the front wall, balconies at y < 0
 * (world z = plan y, the park side is -z).
 */
import * as THREE from "three";
import type { Rect } from "../../collision.ts";
import { RAIL_H, WINDOW_HEAD, floorZ, parkBalconies, parkWindows } from "../../torre.ts";
import type { TowerId } from "../../vertical.ts";
import { type Put, box, extrudeZ } from "../core/geometry.ts";
import { lightCard, shrub } from "./detalles.ts";
import { isSliderWindow208 } from "../../balcony208_210.ts";
import { isShowroomFloor } from "../../showroomFloors.ts";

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

function woodRailing(put: Put, b: Rect, z: number, putD: Put) {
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
      putD("woodDark", g);
    }
  }
}

/**
 * Matera compacta (radio de tiesto 0,10 m). El follaje del arbusto cabe en 0,12 m:
 * las tarjetas miden como máximo 2,1·r de ancho y se desplazan 0,3·r, así que el
 * alcance es ≈ 1,05·r + 0,3·r = 0,11 m con r = 0,08.
 */
function pot(put: Put, x: number, y: number, z: number, seed: number) {
  const prof = [[0, 0], [0.06, 0], [0.08, 0.03], [0.1, 0.16], [0.105, 0.18], [0.09, 0.18]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(prof, 14);
  g.translate(x, z, y);
  put("pot", g);
  put("soil", new THREE.CylinderGeometry(0.09, 0.09, 0.015, 12).translate(x, z + 0.16, y));
  shrub(put, x, y, z + 0.17, 0.08, 0.22, seed % 2 === 0, seed);
}

/**
 * Esquina muro–extremo, lejos de los balaustres.
 * Eje de la baranda frontal: y = y0+0,05; radio del balaustre 0,024 → cara interna y0+0,074.
 * Eje lateral en el muro: x0+0,14 (entra 0,14 m); cara interna x0+0,164.
 * Holgura 8 cm y envolvente 0,15 m (tiesto 0,105 + follaje ≤ 0,12): el centro queda en
 * x0+0,394 / y1−0,18, a 0,60 m de la baranda frontal y pegado al muro.
 */
function cornerPots(putD: Put, b: Rect, z: number, seed: number) {
  const y = b.y1 - 0.18;
  pot(putD, b.x0 + 0.394, y, z, seed);
  pot(putD, b.x1 - 0.394, y, z, seed + 1);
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
function sconce(put: Put, x: number, h: number, putD: Put) {
  const f = -0.012;
  put("lamp", box(x - 0.05, h - 0.12, f - 0.08, x + 0.05, h + 0.12, f));
  put("glow", box(x - 0.04, h + 0.12, f - 0.07, x + 0.04, h + 0.13, f - 0.01));
  put("glow", box(x - 0.04, h - 0.13, f - 0.07, x + 0.04, h - 0.12, f - 0.01));
  lightCard(putD, "wash", x, h + 0.6, f - 0.004, 0.55, 1.1, "z");
  lightCard(putD, "wash", x, h - 0.6, f - 0.004, 0.55, 1.1, "z");
}

/** French window with a dark wood frame and a 3 x 4 grid (render), centred in the wall. */
function gridWindow(put: Put, putD: Put, x0: number, x1: number, y0: number, y1: number, h0: number, h1: number) {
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
      putD("woodDark", box(a + 0.02, h - 0.016, c - 0.02, b - 0.02, h + 0.016, c + 0.02)); // glazing bars
    }
  }
  B(x0 + F, h0 + 0.1, x1 - F, h1 - F, "glazing", 0.016);
}

/** Segmental arch of the Piso 3 windows (render + AR_06: arched heads on the middle floor). */
export const N3_ARCH = { rise: 0.45 };
function archFn(x0: number, x1: number, head: number) {
  const c = x1 - x0;
  const h = N3_ARCH.rise;
  const R = (c * c) / 4 / (2 * h) + h / 2;
  const cx = (x0 + x1) / 2;
  const spring = head - h;
  const at = (x: number) => spring + Math.sqrt(Math.max(0, R * R - (x - cx) * (x - cx))) - (R - h);
  return { R, cx, spring, at };
}

/** Arched French window: stucco infill over the arch, wood frame on the curve, clipped grid, brick ring. */
function archedWindow(put: Put, putD: Put, x0: number, x1: number, y0: number, y1: number, h0: number, head: number) {
  const { spring, at } = archFn(x0, x1, head);
  const N = 24;
  const xsAt = (i: number) => x0 + ((x1 - x0) * i) / N;
  // infill between the rectangular opening head and the arch, across the wall
  const inf = new THREE.Shape();
  inf.moveTo(x0, spring);
  inf.lineTo(x0, head + 0.001);
  inf.lineTo(x1, head + 0.001);
  inf.lineTo(x1, spring);
  for (let i = N - 1; i >= 1; i--) inf.lineTo(xsAt(i), at(xsAt(i)));
  inf.lineTo(x0, spring);
  put("stucco", extrudeZ(inf, y0 - 0.001, y1 + 0.001, 1));
  const c = (y0 + y1) / 2;
  const F = 0.07;
  const t = 0.08;
  const B = (a: number, q0: number, b: number, q1: number, mat = "woodDark", th = t) => put(mat, box(a, q0, c - th / 2, b, q1, c + th / 2));
  B(x0, h0, x0 + F, spring);
  B(x1 - F, h0, x1, spring);
  B(x0 + F, h0, x1 - F, h0 + 0.1);
  // curved head: short frame pieces along the arch, and a brick ring proud of the face
  for (let i = 0; i < N; i++) {
    const a = [xsAt(i), at(xsAt(i))];
    const b = [xsAt(i + 1), at(xsAt(i + 1))];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const piece = (w: number, d0: number, d1: number, off: number, mat: string) => {
      const g = new THREE.BoxGeometry(L + 0.01, w, d1 - d0);
      g.translate(0, -w / 2 + off, 0);
      g.rotateZ(ang);
      g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (d0 + d1) / 2);
      put(mat, g);
    };
    piece(F, c - t / 2, c + t / 2, 0, "woodDark");
    piece(0.12, y0 - 0.025, y0 + 0.01, 0.12, "brick");
  }
  // brick jamb strips continuing the ring down to the spring line
  put("brick", box(x0 - 0.12, spring - 0.3, y0 - 0.025, x0, spring + 0.02, y0 + 0.01));
  put("brick", box(x1, spring - 0.3, y0 - 0.025, x1 + 0.12, spring + 0.02, y0 + 0.01));
  // grid: 2 stiles, 3 glazing bars per leaf, clipped under the arch
  const cols = 3;
  const rows = 4;
  for (let i = 1; i < cols; i++) {
    const x = x0 + ((x1 - x0) * i) / cols;
    B(x - 0.035, h0 + 0.1, x + 0.035, at(x) - 0.02);
  }
  for (let j = 1; j < rows; j++) {
    const h = h0 + 0.1 + ((spring - h0 - 0.1) * j) / rows;
    for (let i = 0; i < cols; i++) {
      const a = x0 + ((x1 - x0) * i) / cols;
      const b = x0 + ((x1 - x0) * (i + 1)) / cols;
      putD("woodDark", box(a + 0.02, h - 0.016, c - 0.02, b - 0.02, h + 0.016, c + 0.02));
    }
  }
  // glass: rectangle + arched top
  const gl = new THREE.Shape();
  gl.moveTo(x0 + F, h0 + 0.1);
  gl.lineTo(x1 - F, h0 + 0.1);
  for (let i = N; i >= 0; i--) {
    const x = x0 + F + ((x1 - x0 - 2 * F) * i) / N;
    gl.lineTo(x, at(x) - F);
  }
  gl.lineTo(x0 + F, h0 + 0.1);
  put("glazing", extrudeZ(gl, c - 0.008, c + 0.008, 1));
}

/**
 * Piso 3 con corrediza: solo la parte en arco de la ventana (sobre el arranque): relleno de muro sobre el arco,
 * marco curvo de madera oscura, anillo y jambas de ladrillo, montantes de la cuadrícula y vidrio del arco.
 * La hoja fija + la móvil (balconySliderFacade.ts) ocupan el rectángulo hasta el arranque.
 */
function archTransom(put: Put, putD: Put, x0: number, x1: number, y0: number, y1: number, head: number) {
  const { spring, at } = archFn(x0, x1, head);
  const N = 24;
  const xsAt = (i: number) => x0 + ((x1 - x0) * i) / N;
  const inf = new THREE.Shape();
  inf.moveTo(x0, spring);
  inf.lineTo(x0, head + 0.001);
  inf.lineTo(x1, head + 0.001);
  inf.lineTo(x1, spring);
  for (let i = N - 1; i >= 1; i--) inf.lineTo(xsAt(i), at(xsAt(i)));
  inf.lineTo(x0, spring);
  put("stucco", extrudeZ(inf, y0 - 0.001, y1 + 0.001, 1));
  const c = (y0 + y1) / 2;
  const F = 0.07;
  const t = 0.08;
  for (let i = 0; i < N; i++) {
    const a = [xsAt(i), at(xsAt(i))];
    const b = [xsAt(i + 1), at(xsAt(i + 1))];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const piece = (w: number, d0: number, d1: number, off: number, mat: string) => {
      const g = new THREE.BoxGeometry(L + 0.01, w, d1 - d0);
      g.translate(0, -w / 2 + off, 0);
      g.rotateZ(ang);
      g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (d0 + d1) / 2);
      put(mat, g);
    };
    piece(F, c - t / 2, c + t / 2, 0, "woodDark");
    piece(0.12, y0 - 0.025, y0 + 0.01, 0.12, "brick");
  }
  put("brick", box(x0 - 0.12, spring - 0.3, y0 - 0.025, x0, spring + 0.02, y0 + 0.01));
  put("brick", box(x1, spring - 0.3, y0 - 0.025, x1 + 0.12, spring + 0.02, y0 + 0.01));
  for (let i = 1; i < 3; i++) {
    const x = x0 + ((x1 - x0) * i) / 3;
    put("woodDark", box(x - 0.035, spring, c - t / 2, x + 0.035, at(x) - 0.02, c + t / 2));
  }
  const gl = new THREE.Shape();
  gl.moveTo(x0 + F, spring);
  gl.lineTo(x1 - F, spring);
  for (let i = N; i >= 0; i--) {
    const x = x0 + F + ((x1 - x0 - 2 * F) * i) / N;
    gl.lineTo(x, Math.max(spring, at(x) - F));
  }
  gl.lineTo(x0 + F, spring);
  put("glazing", extrudeZ(gl, c - 0.008, c + 0.008, 1));
  void putD;
}

/** Park front of one floor: grid windows, per-window balconies, sconces. `put` is the floor group. */
export function parkFront(put: Put, id: TowerId, putD: Put = put) {
  const bs = parkBalconies(id);
  if (!bs.length) return;
  const z = floorZ(id);
  for (const w of parkWindows(id)) {
    // Piso 2 (208/209/210): el vano lleva la corrediza negra de 2 hojas del showroom; sin la ventana café
    // cuadriculada detrás (Luisa 11-dic-2026: «abre y sigue ese marco café, deja solo una»)
    // Pisos 3/4 igual (Luisa 12-dic-2026: las 3 plantas iguales). Piso 3: el arco, su marco curvo, el anillo de
    // ladrillo y el vidrio del arco quedan fijos aquí; la corrediza (showroom208_210) llega al arranque del arco
    if (isShowroomFloor(id) && isSliderWindow208((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2)) {
      if (id === "P3") archTransom(put, putD, w.x0, w.x1, w.y0, w.y1, z + WINDOW_HEAD);
      continue;
    }
    if (id === "P3") archedWindow(put, putD, w.x0, w.x1, w.y0, w.y1, z, z + WINDOW_HEAD);
    else gridWindow(put, putD, w.x0, w.x1, w.y0, w.y1, z, z + WINDOW_HEAD);
  }
  bs.forEach((b, i) => {
    balconySlab(put, b, z, id === "P2");
    woodRailing(put, b, z, putD);
    cornerPots(putD, b, z, i * 2 + 1);
  });
  // sconces: between neighbouring windows and just outside the two end balconies
  const ws = parkWindows(id);
  const xs = [bs[0].x0 - 0.45, ...ws.slice(1).map((w, i) => (ws[i].x1 + w.x0) / 2), bs[bs.length - 1].x1 + 0.45];
  for (const x of xs) sconce(put, x, z + 1.75, putD);
}

export function isParkWindow(id: TowerId, w: { x0: number; y0: number; axis: string }) {
  return parkBalconies(id).length > 0 && parkWindows(id).some((p) => p.x0 === w.x0 && p.y0 === w.y0 && p.axis === w.axis);
}
