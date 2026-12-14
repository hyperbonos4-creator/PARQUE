/**
 * Mobiliario y vegetación del Parque Principal de Cocorná (t63): mesas de café con sombrilla
 * octogonal blanca / verde pastel, faroles coloniales negros, bancas, canecas, jardineras con
 * pretil de ladrillo y la reja metálica verde baja de arcos. (t83) Los árboles del parque son
 * procedimentales (arboles.ts): aquí ya no hay árboles ni palmas de bolas.
 * Todo se entrega por material a `put` (una malla fusionada por material).
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { beam, box, clump, cyl, placer, prismPlan, rng, sector } from "./parqueKit.ts";

/** Mesa cuadrada de madera oscura, 4 sillas y sombrilla octogonal (paneles blanco / verde). */
export function cafeSet(put: Put, x: number, y: number, h: number, a: number, variant = 0, scale = 1) {
  const p = placer(put, x, y, h, a);
  const s = scale;
  p("pkMadera", box(-0.42 * s, 0.72, -0.42 * s, 0.42 * s, 0.76, 0.42 * s));
  for (const [ix, iy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p("pkMadera", box(ix * 0.36 * s - 0.03, 0, iy * 0.36 * s - 0.03, ix * 0.36 * s + 0.03, 0.72, iy * 0.36 * s + 0.03));
  for (let k = 0; k < 4; k++) {
    const q = placer(p, 0, 0, 0, (k * Math.PI) / 2);
    const d = 0.8 * s;
    q("pkMadera", box(d - 0.21, 0.44, -0.21, d + 0.21, 0.48, 0.21));
    q("pkMadera", box(d + 0.17, 0.48, -0.21, d + 0.21, 0.92, 0.21));
    for (const [ix, iy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q("pkHierro", box(d + ix * 0.18 - 0.015, 0, iy * 0.18 - 0.015, d + ix * 0.18 + 0.015, 0.44, iy * 0.18 + 0.015));
  }
  // sombrilla
  p("pkHierro", cyl(0, 0, 0.0, 2.62, 0.025, 0.03, 6));
  p("pkConcreto", cyl(0, 0, 0.0, 0.08, 0.22, 0.24, 8));
  const R = 1.45 * s;
  const apex = 2.72;
  const rim = 2.28;
  for (let k = 0; k < 8; k++) {
    const a0 = (k * Math.PI) / 4;
    const a1 = ((k + 1) * Math.PI) / 4;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, apex, 0, R * Math.cos(a1), rim, R * Math.sin(a1), R * Math.cos(a0), rim, R * Math.sin(a0)], 3),
    );
    g.computeVertexNormals();
    p((k + variant) % 2 ? "pkSombVerde" : "pkSombBlanca", g);
    // faldón (valance)
    const v = new THREE.BufferGeometry();
    const A = [R * Math.cos(a0), R * Math.sin(a0)];
    const B = [R * Math.cos(a1), R * Math.sin(a1)];
    v.setAttribute("position", new THREE.Float32BufferAttribute([A[0], rim, A[1], B[0], rim, B[1], B[0], rim - 0.16, B[1], A[0], rim, A[1], B[0], rim - 0.16, B[1], A[0], rim - 0.16, A[1]], 3));
    v.computeVertexNormals();
    p((k + variant) % 2 ? "pkSombVerde" : "pkSombBlanca", v);
  }
  p("pkSombBlanca", cyl(0, 0, apex, apex + 0.12, 0.05, 0.12, 8));
}

/** Farol colonial negro de poste con linterna encendida. */
export function farol(put: Put, x: number, y: number, h: number) {
  put("pkHierro", cyl(x, y, h, h + 0.55, 0.11, 0.16, 8));
  put("pkHierro", cyl(x, y, h + 0.55, h + 3.35, 0.05, 0.065, 8));
  put("pkHierro", cyl(x, y, h + 3.35, h + 3.45, 0.16, 0.08, 4, false, Math.PI / 4));
  put("glow", box(x - 0.15, h + 3.45, y - 0.15, x + 0.15, h + 3.9, y + 0.15));
  for (const [ix, iy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put("pkHierro", box(x + ix * 0.16 - 0.02, h + 3.43, y + iy * 0.16 - 0.02, x + ix * 0.16 + 0.02, h + 3.92, y + iy * 0.16 + 0.02));
  put("pkHierro", cyl(x, y, h + 3.9, h + 4.15, 0.02, 0.26, 4, false, Math.PI / 4));
  put("pkHierro", cyl(x, y, h + 4.15, h + 4.28, 0.035, 0.035, 6));
}

/** Banca de listones de madera con patas de hierro (local +x a lo largo del asiento). */
export function banca(put: Put, x: number, y: number, h: number, a: number) {
  const p = placer(put, x, y, h, a);
  for (const z of [-0.2, -0.05, 0.1]) p("pkMadera", box(-0.9, 0.43, z - 0.06, 0.9, 0.47, z + 0.06));
  for (const hh of [0.62, 0.78]) p("pkMadera", box(-0.9, hh, 0.22, 0.9, hh + 0.1, 0.25));
  for (const lx of [-0.75, 0.75]) {
    p("pkHierro", box(lx - 0.03, 0, -0.26, lx + 0.03, 0.43, -0.2));
    p("pkHierro", box(lx - 0.03, 0, 0.17, lx + 0.03, 0.9, 0.23));
    p("pkHierro", box(lx - 0.03, 0.38, -0.26, lx + 0.03, 0.43, 0.23));
  }
}

export function caneca(put: Put, x: number, y: number, h: number) {
  put("pkReja", cyl(x, y, h, h + 0.85, 0.24, 0.22, 10));
  put("pkHierro", cyl(x, y, h + 0.85, h + 0.9, 0.26, 0.26, 10));
}

/** Reja verde baja con arcos, siguiendo una polilínea cerrada en planta a la altura h. */
function reja(put: Put, pts: number[][], h: number) {
  const top = h + 0.55;
  for (let k = 0; k < pts.length; k++) {
    const A = pts[k];
    const B = pts[(k + 1) % pts.length];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (len < 1e-3) continue;
    const n = Math.max(1, Math.round(len / 0.3));
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    put("pkReja", beam([A[0], top, A[1]], [B[0], top, B[1]], 0.035, 0.025));
    put("pkReja", beam([A[0], h + 0.12, A[1]], [B[0], h + 0.12, B[1]], 0.025, 0.02));
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const x = A[0] + (B[0] - A[0]) * t0;
      const y = A[1] + (B[1] - A[1]) * t0;
      put("pkReja", box(x - 0.016, h, y - 0.016, x + 0.016, top + 0.06, y + 0.016));
      // arco entre barrotes
      const tm = (i + 0.5) / n;
      const mx = A[0] + (B[0] - A[0]) * tm;
      const my = A[1] + (B[1] - A[1]) * tm;
      const arc = new THREE.TorusGeometry(len / n / 2, 0.011, 3, 8, Math.PI);
      arc.rotateY(-ang);
      arc.translate(mx, h + 0.3, my);
      put("pkReja", arc);
    }
  }
}

/** Jardinera circular con pretil de ladrillo, tierra con prado y reja verde de arcos. */
export function jardineraCircular(put: Put, x: number, y: number, h: number, r: number) {
  put("pkLadrilloMuro", sector(x, y, r - 0.24, r, 0, Math.PI * 2, h - 0.6, h + 0.42, 40));
  put("pkConcreto", sector(x, y, r - 0.27, r + 0.03, 0, Math.PI * 2, h + 0.42, h + 0.47, 40));
  put("pkCesped", cyl(x, y, h - 0.6, h + 0.36, r - 0.24, r - 0.24, 28));
  const ring: number[][] = [];
  const n = Math.max(12, Math.round((2 * Math.PI * r) / 1.2));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    ring.push([x + (r - 0.12) * Math.cos(a), y + (r - 0.12) * Math.sin(a)]);
  }
  reja(put, ring, h + 0.47);
}

/** Jardinera rectangular con pretil, arbustos y reja. */
export function jardineraRect(put: Put, x0: number, y0: number, x1: number, y1: number, h: number, seed: number) {
  const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const inner = [[x0 + 0.24, y0 + 0.24], [x1 - 0.24, y0 + 0.24], [x1 - 0.24, y1 - 0.24], [x0 + 0.24, y1 - 0.24]];
  put("pkLadrilloMuro", prismPlan(ring, h - 0.6, h + 0.42, [inner]));
  put("pkConcreto", prismPlan([[x0 - 0.03, y0 - 0.03], [x1 + 0.03, y0 - 0.03], [x1 + 0.03, y1 + 0.03], [x0 - 0.03, y1 + 0.03]], h + 0.42, h + 0.47, [inner]));
  put("pkCesped", prismPlan(inner, h - 0.6, h + 0.36));
  reja(put, ring.map((p, i) => [p[0] + (i === 0 || i === 3 ? 0.12 : -0.12), p[1] + (i < 2 ? 0.12 : -0.12)]), h + 0.47);
  const r = rng(seed);
  const nx = Math.max(1, Math.round((x1 - x0) / 1.4));
  for (let i = 0; i < nx; i++) {
    const cx = x0 + ((i + 0.5) * (x1 - x0)) / nx;
    const cy = (y0 + y1) / 2 + (r() - 0.5) * (y1 - y0 - 1.4) * 0.6;
    const rr = 0.55 + r() * 0.35;
    put(r() > 0.5 ? "pkArbusto" : "pkHoja2", clump(cx, h + 0.36 + rr * 0.55, cy, rr, seed + i, 0.8));
    if (r() > 0.55) put("pkFlor", clump(cx + 0.4, h + 0.55, cy + 0.2, 0.28, seed + i + 50, 0.8));
  }
}


