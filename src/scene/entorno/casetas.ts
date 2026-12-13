/**
 * (t66) Piezas nuevas del Parque Principal de Cocorná según la foto aérea desde el techo:
 *  - La fila recta de 10 casetas / kioscos de venta del borde cercano del parque, paralela a la
 *    fachada: cubículos crema de 2.3 x 2.0 x 2.3 m con frente de persiana o mostrador y techo a
 *    cuatro aguas de teja roja que vuela.
 *  - Mesas de café con sombrilla CUADRADA blanca o verde claro y sillas de madera (calle peatonal).
 *  - El gran círculo blanco pintado en el piso y el arco blanco de microfútbol.
 *  - Motos parqueadas en fila en el borde del parque junto a la calle de la iglesia.
 * Todo va por material a `put` (una malla fusionada por material: sin texturas nuevas pesadas).
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { CASETAS, CIRCLE, GOAL, box, casetaX0, cyl, parkZ, placer } from "./parqueKit.ts";

/** Techo a cuatro aguas sobre el rectángulo [x0,x1]x[y0,y1] a la altura h, cumbrera de alto rise. */
export function hipRoof(x0: number, x1: number, y0: number, y1: number, h: number, rise: number, thick = 0.08) {
  const w = x1 - x0;
  const d = y1 - y0;
  const along = w >= d;
  const half = (along ? d : w) / 2;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // cumbrera
  const r0 = along ? [x0 + half, cy] : [cx, y0 + half];
  const r1 = along ? [x1 - half, cy] : [cx, y1 - half];
  const A = [x0, y0];
  const B = [x1, y0];
  const C = [x1, y1];
  const D = [x0, y1];
  const top = h + rise;
  const pos: number[] = [];
  const tri = (p: number[], hp: number, q: number[], hq: number, r: number[], hr: number) => pos.push(p[0], hp, p[1], q[0], hq, q[1], r[0], hr, r[1]);
  const R0 = along ? r0 : r0;
  const R1 = along ? r1 : r1;
  if (along) {
    // lado y0 (trapecio A B R1 R0), lado y1 (C D R0 R1), testeros
    tri(A, h, R0, top, B, h);
    tri(B, h, R0, top, R1, top);
    tri(C, h, R1, top, D, h);
    tri(D, h, R1, top, R0, top);
    tri(D, h, R0, top, A, h);
    tri(B, h, R1, top, C, h);
  } else {
    tri(B, h, R0, top, C, h);
    tri(C, h, R0, top, R1, top);
    tri(D, h, R1, top, A, h);
    tri(A, h, R1, top, R0, top);
    tri(A, h, R0, top, B, h);
    tri(C, h, R1, top, D, h);
  }
  // cara inferior (alero visto desde abajo) un poco más abajo
  const hb = h - thick;
  tri(A, hb, B, hb, C, hb);
  tri(A, hb, C, hb, D, hb);
  // canto del alero
  for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) {
    tri(p, hb, q, h, q, hb);
    tri(p, hb, p, h, q, h);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Una caseta: frente hacia +y (la Calle 21 / el edificio) en y = fy, de x0 a x0 + w. */
function caseta(put: Put, x0: number, fy: number, open: boolean, tone: number) {
  const { w, d, h } = CASETAS;
  const x1 = x0 + w;
  const by = fy - d;
  const b = parkZ((x0 + x1) / 2) + 0.012;
  const body = tone % 3 === 0 ? "pkCasetaMadera" : "pkCasetaCrema";
  // zócalo y cuerpo
  put("pkConcreto", box(x0 - 0.04, b - 0.6, by - 0.04, x1 + 0.04, b + 0.12, fy + 0.04));
  put(body, box(x0, b + 0.12, by, x1, b + h, fy - 0.06));
  // pies derechos de esquina en madera oscura
  for (const px of [x0, x1 - 0.1]) put("pkMadera", box(px, b + 0.12, fy - 0.12, px + 0.1, b + h, fy));
  // dintel del frente
  put("pkMadera", box(x0, b + h - 0.22, fy - 0.1, x1, b + h, fy));
  if (open) {
    // mostrador abierto: vano oscuro, tablero de madera y toldo
    put("pkInterior", box(x0 + 0.1, b + 1.0, fy - 0.07, x1 - 0.1, b + h - 0.22, fy - 0.05));
    put("pkMadera", box(x0 + 0.1, b + 0.95, fy - 0.1, x1 - 0.1, b + 1.02, fy + 0.25));
    put(body, box(x0 + 0.1, b + 0.12, fy - 0.08, x1 - 0.1, b + 0.95, fy - 0.02));
  } else {
    // persiana metálica cerrada
    put("pkPersiana", box(x0 + 0.1, b + 0.12, fy - 0.08, x1 - 0.1, b + h - 0.22, fy - 0.03));
  }
  // techo a cuatro aguas de teja roja con alero
  const o = 0.32;
  put("pkLaminaRoja", hipRoof(x0 - o, x1 + o, by - o, fy + o, b + h + 0.02, 0.5, 0.03)); // lámina roja ondulada (Street View)
  // pequeño remate de cumbrera
  put("pkRojoBal", box(x0 + d / 2 + o - 0.05, b + h + 0.49, (by + fy) / 2 - 0.05, x1 - d / 2 - o + 0.05, b + h + 0.56, (by + fy) / 2 + 0.05));
}

export function buildCasetas(put: Put) {
  for (let i = 0; i < CASETAS.n; i++) caseta(put, casetaX0(i), CASETAS.front, i % 3 !== 1, i);
}

/** Mesa de café cuadrada con 4 sillas de madera y sombrilla cuadrada (blanca o verde claro). */
export function cafeCuadrada(put: Put, x: number, y: number, h: number, a: number, verde: boolean) {
  const p = placer(put, x, y, h, a);
  p("pkMadera", box(-0.4, 0.72, -0.4, 0.4, 0.76, 0.4));
  p("pkHierro", cyl(0, 0, 0, 0.72, 0.05, 0.05, 6));
  for (let k = 0; k < 4; k++) {
    const q = placer(p, 0, 0, 0, (k * Math.PI) / 2);
    q("pkMaderaClara", box(0.62, 0.44, -0.2, 1.0, 0.48, 0.2));
    q("pkMaderaClara", box(0.96, 0.48, -0.2, 1.0, 0.92, 0.2));
    for (const [ix, iy] of [[0.64, -0.18], [0.64, 0.18], [0.98, -0.18], [0.98, 0.18]]) q("pkMaderaClara", box(ix - 0.02, 0, iy - 0.02, ix + 0.02, 0.44, iy + 0.02));
  }
  p("pkHierro", cyl(0, 0, 0.0, 2.55, 0.025, 0.03, 6));
  const R = 1.35;
  const apex = 2.7;
  const rim = 2.3;
  const m = verde ? "pkSombVerde" : "pkSombBlanca";
  const pos: number[] = [];
  const c = [[-R, -R], [R, -R], [R, R], [-R, R]];
  for (let k = 0; k < 4; k++) {
    const A = c[k];
    const B = c[(k + 1) % 4];
    pos.push(0, apex, 0, B[0], rim, B[1], A[0], rim, A[1]);
    // faldón
    pos.push(A[0], rim, A[1], B[0], rim, B[1], B[0], rim - 0.18, B[1], A[0], rim, A[1], B[0], rim - 0.18, B[1], A[0], rim - 0.18, A[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  p(m, g);
  p(m, cyl(0, 0, apex, apex + 0.1, 0.04, 0.1, 6));
}

/** Gran círculo blanco pintado en el piso de la plaza. */
export function buildCirculo(put: Put) {
  const h = parkZ(CIRCLE.x) + 0.032;
  const ring = new THREE.RingGeometry(CIRCLE.r - 0.12, CIRCLE.r, 64, 1);
  ring.rotateX(-Math.PI / 2);
  ring.translate(CIRCLE.x, h, CIRCLE.y);
  put("pkPintura", ring);
  const dot = new THREE.CircleGeometry(0.15, 16);
  dot.rotateX(-Math.PI / 2);
  dot.translate(CIRCLE.x, h, CIRCLE.y);
  put("pkPintura", dot);
}

/** Arco blanco de microfútbol: boca hacia el occidente (−x), en la esquina cercana izquierda. */
export function buildArco(put: Put) {
  const { x, y, w, h: H, d } = GOAL;
  const h = parkZ(x) + 0.012;
  const r = 0.05;
  const y0 = y - w / 2;
  const y1 = y + w / 2;
  for (const yy of [y0, y1]) {
    put("pkPintura", box(x - r, h, yy - r, x + r, h + H, yy + r));
    put("pkPintura", box(x - r, h, yy - r * 0.6, x + d, h + 0.05, yy + r * 0.6));
    put("pkPintura", box(x + d - 0.03, h, yy - 0.03, x + d + 0.03, h + H * 0.6, yy + 0.03));
  }
  put("pkPintura", box(x - r, h + H - 2 * r, y0 - r, x + r, h + H, y1 + r));
  put("pkPintura", box(x + d - 0.03, h + H * 0.6 - 0.03, y0, x + d + 0.03, h + H * 0.6 + 0.03, y1));
  put("pkPintura", box(x + d - 0.03, h, y0, x + d + 0.03, h + 0.05, y1));
  // malla (plano translúcido) del fondo y techo
  const back = new THREE.PlaneGeometry(w, H * 0.6);
  back.rotateY(-Math.PI / 2);
  back.translate(x + d, h + H * 0.3, y);
  put("pkMalla", back);
  const topNet = new THREE.BufferGeometry();
  topNet.setAttribute("position", new THREE.Float32BufferAttribute([x, h + H, y0, x + d, h + H * 0.6, y0, x + d, h + H * 0.6, y1, x, h + H, y0, x + d, h + H * 0.6, y1, x, h + H, y1], 3));
  topNet.computeVertexNormals();
  put("pkMalla", topNet);
}

/** Moto parqueada (eje a lo largo de a). */
export function moto(put: Put, x: number, y: number, h: number, a: number, tone: number) {
  const p = placer(put, x, y, h, a);
  const paint = ["pkMotoRoja", "pkHierro", "pkMotoAzul", "pkBlanco"][tone % 4];
  for (const wx of [-0.68, 0.68]) {
    const wheel = new THREE.TorusGeometry(0.28, 0.08, 6, 14);
    wheel.translate(wx, 0.36, 0);
    p("pkHierro", wheel);
  }
  p(paint, box(-0.45, 0.5, -0.14, 0.4, 0.78, 0.14)); // tanque / carenado
  p("pkHierro", box(-0.75, 0.74, -0.13, -0.15, 0.84, 0.13)); // sillín
  p("pkConcreto", box(-0.2, 0.3, -0.12, 0.2, 0.55, 0.12)); // motor
  p("pkHierro", box(0.45, 0.4, -0.03, 0.72, 1.0, 0.03)); // horquilla
  p("pkHierro", box(0.62, 1.0, -0.36, 0.68, 1.04, 0.36)); // manubrio
  p(paint, box(-0.85, 0.55, -0.12, -0.55, 0.68, 0.12)); // guardabarro trasero
}
