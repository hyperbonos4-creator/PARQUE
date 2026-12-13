/**
 * Kiosco / glorieta octogonal de dos pisos del Parque Principal de Cocorná (fotos de Street
 * View, t63): plataforma con andén perimetral y mesas, primer piso blanco de pilares cuadrados con
 * antepecho y barra de madera oscura e interior de cafetería en sombra, escalera curva exterior
 * con pasamanos, losa volada blanca, baranda continua de madera con barrotes, pilares y cubierta a
 * ocho aguas en teja de barro con alero generoso.
 */
import type { Put } from "../core/geometry.ts";
import { KIOSK, beam, box, cyl, ngon, parkZ, prismPlan, sector } from "./parqueKit.ts";
import { cafeSet } from "./mobiliario.ts";

const OCT = Math.PI / 8;
/** Plataforma, losa del segundo piso, alero. */
export const KZ = parkZ(KIOSK.x + KIOSK.platR) + 0.28;
export const DECK_H = 3.35;
export const EAVE_H = 6.55;
/** Escalera: ángulos de planta (desde +x, antihorario) y radios. */
// (t68) escalera hacia el noroccidente: se ve desde la calle frente a Edificio Parque (Street View)
const ST = { a0: (92 * Math.PI) / 180, a1: (186 * Math.PI) / 180, r0: 6.45, r1: 7.65, n: 19 };

export function buildKiosco(put: Put) {
  const { x: cx, y: cy, platR } = KIOSK;
  const P = (r: number, a: number, h: number) => [cx + r * Math.cos(a), h, cy + r * Math.sin(a)];

  // Plataforma octogonal (andén perimetral) que sale del terreno en pendiente, con bordillo.
  put("pkConcreto", prismPlan(ngon(cx, cy, platR), KZ - 2.2, KZ - 0.04));
  put("pkLadrillo", prismPlan(ngon(cx, cy, platR - 0.35), KZ - 0.06, KZ));
  put("pkPiedra", prismPlan(ngon(cx, cy, platR + 0.02), KZ - 2.2, KZ - 0.5));

  // Primer piso: 8 pilares cuadrados blancos en los vértices, antepecho en 4 lados alternos.
  const R1 = 4.6;
  for (let k = 0; k < 8; k++) {
    const a = OCT + (k * Math.PI) / 4;
    const [px, , py] = P(R1, a, 0);
    put("pkBlanco", box(px - 0.22, KZ, py - 0.22, px + 0.22, KZ + 3.0, py + 0.22));
    put("pkBlanco", box(px - 0.3, KZ, py - 0.3, px + 0.3, KZ + 0.35, py + 0.3));
  }
  for (let k = 0; k < 8; k++) {
    const mid = (k * Math.PI) / 4; // edge centre
    if (k % 2 === 0) continue; // openings at E, N, W, S (paths)
    const a = mid - Math.PI / 8;
    const b = mid + Math.PI / 8;
    const A = P(R1, a, KZ);
    const B = P(R1, b, KZ);
    const u = [B[0] - A[0], B[2] - A[2]];
    const len = Math.hypot(u[0], u[1]);
    const ux = u[0] / len;
    const uy = u[1] / len;
    const a0 = [A[0] + ux * 0.22, A[2] + uy * 0.22];
    const b0 = [B[0] - ux * 0.22, B[2] - uy * 0.22];
    put("pkBlanco", wallSeg(a0, b0, KZ, KZ + 0.95, 0.2));
    put("pkMadera", wallSeg(a0, b0, KZ + 0.95, KZ + 1.04, 0.34));
  }
  // Interior oscuro de cafetería (núcleo octogonal en sombra) con barra.
  put("pkInterior", prismPlan(ngon(cx, cy, 3.1), KZ, KZ + 3.0));
  put("pkMadera", prismPlan(ngon(cx, cy, 3.45), KZ, KZ + 1.05, [ngon(cx, cy, 3.1)]));
  put("pkMadera", prismPlan(ngon(cx, cy, 3.6), KZ + 1.05, KZ + 1.11, [ngon(cx, cy, 3.1)]));

  // Losa volada del segundo piso (blanca) con cornisa.
  put("pkBlanco", prismPlan(ngon(cx, cy, 6.05), KZ + 3.0, KZ + DECK_H));
  put("pkBlanco", prismPlan(ngon(cx, cy, 6.18), KZ + 3.18, KZ + 3.3));
  put("pkMadera", prismPlan(ngon(cx, cy, 5.95), KZ + DECK_H, KZ + DECK_H + 0.04));

  // Baranda de madera con barrotes, abierta en el desembarco de la escalera.
  const RR = 5.82;
  const gap = (a: number) => {
    let d = a - ST.a1 - 0.12;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return Math.abs(d) < 0.14;
  };
  const verts = ngon(cx, cy, RR);
  const hb = KZ + DECK_H + 0.04;
  for (let k = 0; k < 8; k++) {
    const A = verts[k];
    const B = verts[(k + 1) % 8];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const n = Math.max(2, Math.round(len / 0.14));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = A[0] + (B[0] - A[0]) * t;
      const y = A[1] + (B[1] - A[1]) * t;
      if (gap(Math.atan2(y - cy, x - cx))) continue;
      put("pkMadera", box(x - 0.022, hb + 0.08, y - 0.022, x + 0.022, hb + 0.92, y + 0.022));
    }
    // rails split into short spans so the gap can be left open
    const m = 8;
    for (let i = 0; i < m; i++) {
      const t0 = i / m;
      const t1 = (i + 1) / m;
      const xa = A[0] + (B[0] - A[0]) * t0;
      const ya = A[1] + (B[1] - A[1]) * t0;
      const xb = A[0] + (B[0] - A[0]) * t1;
      const yb = A[1] + (B[1] - A[1]) * t1;
      if (gap(Math.atan2((ya + yb) / 2 - cy, (xa + xb) / 2 - cx))) continue;
      put("pkMadera", beam([xa, hb + 0.97, ya], [xb, hb + 0.97, yb], 0.1, 0.07));
      put("pkMadera", beam([xa, hb + 0.08, ya], [xb, hb + 0.08, yb], 0.06, 0.06));
    }
  }

  // Pilares del segundo piso y cubierta octogonal a ocho aguas en teja de barro.
  for (let k = 0; k < 8; k++) {
    const [px, , py] = P(5.62, OCT + (k * Math.PI) / 4, 0);
    put("pkMadera", box(px - 0.1, hb, py - 0.1, px + 0.1, KZ + EAVE_H, py + 0.1));
  }
  const thetaStart = Math.PI / 2 - OCT; // three: vertex 0 at plan angle 90° − thetaStart
  put("pkMadera", cyl(cx, cy, KZ + EAVE_H - 0.3, KZ + EAVE_H, 5.75, 5.75, 8, false, thetaStart));
  put("pkTeja", cyl(cx, cy, KZ + EAVE_H, KZ + EAVE_H + 3.1, 0.25, 7.5, 8, false, thetaStart));
  put("pkMadera", cyl(cx, cy, KZ + EAVE_H - 0.06, KZ + EAVE_H + 0.02, 7.45, 7.45, 8, false, thetaStart));
  put("pkTeja", cyl(cx, cy, KZ + EAVE_H + 3.1, KZ + EAVE_H + 3.35, 0.16, 0.3, 8, false, thetaStart));
  put("pkHierro", cyl(cx, cy, KZ + EAVE_H + 3.35, KZ + EAVE_H + 4.0, 0.03, 0.03, 6));
  put("pkHierro", cyl(cx, cy, KZ + EAVE_H + 3.62, KZ + EAVE_H + 3.82, 0.12, 0.12, 8));

  // Escalera curva exterior: peldaños macizos en ladrillo con huella de concreto, pasamanos.
  const rise = DECK_H / (ST.n + 1);
  for (let i = 0; i < ST.n; i++) {
    const a = ST.a0 + ((ST.a1 - ST.a0) * i) / ST.n;
    const b = ST.a0 + ((ST.a1 - ST.a0) * (i + 1)) / ST.n;
    const top = KZ + rise * (i + 1);
    put("pkLadrilloMuro", sector(cx, cy, ST.r0, ST.r1, a, b, KZ - 0.05, top - 0.03, 2));
    put("pkConcreto", sector(cx, cy, ST.r0 - 0.02, ST.r1 + 0.03, a - 0.004, b + 0.004, top - 0.03, top, 2));
  }
  // desembarco: une la escalera con la losa
  const la0 = ST.a1;
  const la1 = ST.a1 + 0.24;
  put("pkBlanco", sector(cx, cy, 5.4, ST.r1, la0, la1, KZ + DECK_H - 0.35, KZ + DECK_H, 4));
  // dos columnas blancas bajo el desembarco
  for (const a of [la0 + 0.05, la1 - 0.04]) {
    const [px, , py] = P(ST.r1 - 0.25, a, 0);
    put("pkBlanco", box(px - 0.15, KZ, py - 0.15, px + 0.15, KZ + DECK_H - 0.35, py + 0.15));
  }
  // baranda de balaustres rojos y blancos a ambos lados (Street View), pasamanos blanco
  for (const r of [ST.r0 + 0.08, ST.r1 - 0.08]) {
    let prev: number[] | null = null;
    for (let i = 0; i <= ST.n; i++) {
      const a = ST.a0 + ((ST.a1 - ST.a0) * i) / ST.n;
      const h = KZ + rise * Math.max(1, i) + 0.92;
      const p = P(r, a, h);
      if (prev) put("pkBlanco", beam(prev, p, 0.1, 0.08));
      prev = p;
      for (const t of i < ST.n ? [0.25, 0.75] : []) {
        const aa = a + ((ST.a1 - ST.a0) / ST.n) * t;
        const hh = KZ + rise * (i + 1);
        const q0 = P(r, aa, hh - 0.03);
        put(t < 0.5 ? "pkRojoBal" : "pkBlanco", cyl(q0[0], q0[2], hh - 0.03, hh + 0.84, 0.035, 0.05, 6));
      }
    }
  }
  // outer railing of the landing
  {
    const n = 4;
    let prev: number[] | null = null;
    for (let i = 0; i <= n; i++) {
      const a = la0 + ((la1 - la0) * i) / n;
      const p = P(ST.r1 - 0.06, a, KZ + DECK_H + 0.95);
      put(i % 2 ? "pkRojoBal" : "pkBlanco", beam([p[0], KZ + DECK_H, p[2]], p, 0.07));
      if (prev) put("pkBlanco", beam(prev, p, 0.1, 0.08));
      prev = p;
    }
  }

  // Mesas con sombrilla sobre el andén perimetral del kiosco.
  for (const deg of [20, 250, 300]) {
    const a = (deg * Math.PI) / 180;
    cafeSet(put, cx + 7.0 * Math.cos(a), cy + 7.0 * Math.sin(a), KZ, a, deg === 225 ? 1 : 0, 0.92);
  }
}

/** Straight wall segment in plan from a to b (plan points), thickness t, heights h0..h1. */
function wallSeg(a: number[], b: number[], h0: number, h1: number, t: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (t / 2);
  const ny = (dx / len) * (t / 2);
  return prismPlan(
    [
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
    ],
    h0,
    h1,
  );
}
