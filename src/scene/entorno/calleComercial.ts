/**
 * (t66) Fila de edificios comerciales de 3–5 pisos al otro lado de la calle peatonal oriental
 * (a la IZQUIERDA del parque visto desde los balcones), con balcones de madera, fachadas blancas,
 * de ladrillo o crema y letreros comerciales, mirando al parque (cara −x). Empiezan más allá de la
 * Calle 21 (y < −11): nada queda pegado a los costados de Edificio Parque.
 * También el bloque genérico de fachada (coloniales junto a la iglesia, edificio amarillo del fondo).
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { FONDO, L, PEATONAL, alongX, box, parkZ, placer } from "./parqueKit.ts";
import { cafeCuadrada } from "./casetas.ts";

export type Bloque = {
  /** extremos a lo largo de la fachada y plano de fachada (frente hacia +y). */
  x0: number;
  x1: number;
  fy: number;
  depth: number;
  /** cota del andén al pie. */
  b: number;
  floors: number;
  floorH?: number;
  wall: string;
  accent: string;
  roof: "teja" | "plana";
  balcony: "corrido" | "ventana" | "ninguno";
  sign?: string;
  bay?: number;
  shops?: boolean;
  /** primer piso con balcones (por defecto 1 = todos los pisos altos). */
  balconyFrom?: number;
};

/** Edificación de fachada plana con frente hacia +y (usar placer() para otras orientaciones). */
export function bloque(put: Put, o: Bloque) {
  const { x0, x1, fy, depth, b, floors, wall, accent } = o;
  const FH = o.floorH ?? 3.0;
  const by = fy - depth;
  const top = b + floors * FH + 0.4;
  put(wall, box(x0, b - 1.5, by, x1, top, fy));
  // zócalo
  put("pkGris", box(x0, b - 1.5, fy, x1, b + 0.5, fy + 0.05));
  // entrepisos
  for (let f = 1; f < floors; f++) put("pkBlanco", box(x0, b + f * FH - 0.12, fy, x1, b + f * FH + 0.06, fy + 0.1));
  const bay = o.bay ?? 2.7;
  const n = Math.max(1, Math.floor((x1 - x0 - 0.4) / bay));
  const cxs: number[] = [];
  for (let i = 0; i < n; i++) cxs.push(x0 + (x1 - x0 - n * bay) / 2 + (i + 0.5) * bay);
  // planta baja: locales con vano oscuro, persiana a medio subir y letrero
  for (const cx of cxs) {
    if (o.shops !== false) {
      put("pkInterior", box(cx - 1.0, b + 0.5, fy - 0.03, cx + 1.0, b + 2.6, fy + 0.02));
      put("pkPersiana", box(cx - 1.0, b + 1.9, fy + 0.02, cx + 1.0, b + 2.6, fy + 0.05));
      put(accent, box(cx - 1.12, b + 0.5, fy, cx - 1.0, b + 2.72, fy + 0.08));
      put(accent, box(cx + 1.0, b + 0.5, fy, cx + 1.12, b + 2.72, fy + 0.08));
    } else {
      put(accent, box(cx - 0.6, b + 0.5, fy - 0.02, cx + 0.6, b + 2.6, fy + 0.05));
    }
  }
  if (o.sign) put(o.sign, box(x0 + 0.4, b + 2.72, fy, x1 - 0.4, b + 2.95, fy + 0.12));
  // pisos altos: puertas-ventana con marco de madera y balcón
  for (let f = 1; f < floors; f++) {
    const h = b + f * FH;
    for (const cx of cxs) {
      put(accent, box(cx - 0.62, h + 0.1, fy - 0.02, cx + 0.62, h + 2.35, fy + 0.04));
      put("pkVidrioOscuro", box(cx - 0.48, h + 0.9, fy + 0.04, cx + 0.48, h + 2.2, fy + 0.055));
      if (o.balcony === "ventana" && f >= (o.balconyFrom ?? 1)) rail(put, cx - 0.95, cx + 0.95, h, fy, accent);
    }
    if (o.balcony === "corrido" && f >= (o.balconyFrom ?? 1)) rail(put, x0 + 0.35, x1 - 0.35, h, fy, accent);
  }
  // remate
  if (o.roof === "teja") {
    const e = 0.85;
    const ym = (fy + by) / 2;
    const s = new THREE.Shape();
    s.moveTo(-(fy + e), top - 0.1);
    s.lineTo(-ym, top + 2.0);
    s.lineTo(-(by - e), top - 0.1);
    s.lineTo(-(by - e), top + 0.12);
    s.lineTo(-ym, top + 2.22);
    s.lineTo(-(fy + e), top + 0.12);
    put("pkTeja", alongX(s, x0 - 0.3, x1 + 0.3));
    const gable = new THREE.Shape();
    gable.moveTo(-fy, top);
    gable.lineTo(-ym, top + 1.95);
    gable.lineTo(-by, top);
    put(wall, alongX(gable, x0, x1));
    for (let x = x0 + 0.3; x < x1; x += 1.0) put("pkMadera", box(x - 0.05, top - 0.22, fy, x + 0.05, top - 0.05, fy + 0.8));
  } else {
    put("pkBlanco", box(x0 - 0.05, top, fy - 0.25, x1 + 0.05, top + 0.9, fy + 0.08));
    put("pkConcreto", box(x0, top, by, x1, top + 0.15, fy - 0.25));
  }
}

/** Balcón de madera volado 0.9 m con baranda de barrotes. */
function rail(put: Put, xa: number, xb: number, h: number, fy: number, m: string) {
  put(m, box(xa, h - 0.12, fy, xb, h + 0.04, fy + 0.9));
  put(m, box(xa, h + 0.95, fy + 0.84, xb, h + 1.04, fy + 0.92));
  put(m, box(xa, h + 0.14, fy + 0.85, xb, h + 0.2, fy + 0.9));
  for (let x = xa; x <= xb + 1e-6; x += 0.24) put(m, box(x - 0.022, h + 0.04, fy + 0.86, x + 0.022, h + 0.95, fy + 0.9));
  for (const x of [xa, xb]) put(m, box(x - 0.04, h + 0.04, fy, x + 0.04, h + 1.04, fy + 0.92));
}

/** Fachadas de la fila oriental: [largo, pisos, muro, acento, techo, balcón, letrero]. */
const ROW: Array<[number, number, string, string, Bloque["roof"], Bloque["balcony"], string]> = [
  [7.0, 5, "pkBlanco", "pkMaderaClara", "plana", "corrido", "pkLetrero3"],
  [5.0, 3, "pkCremaFachada", "pkRojoColonial", "teja", "ventana", "pkLetrero1"],
  [6.0, 4, "pkLadrilloMuro", "pkMadera", "plana", "corrido", "pkLetrero2"],
  [5.5, 4, "pkBlanco", "pkRojoColonial", "teja", "corrido", "pkLetrero3"],
  [6.5, 5, "pkBlanco", "pkMadera", "plana", "ventana", "pkLetrero1"],
  [5.0, 3, "pkCremaFachada", "pkMadera", "teja", "corrido", "pkLetrero2"],
];
/** Fila oriental frente al parque: sigue al sur de la fila del fondo de nuestra calle (fondoCl21.ts) hasta la Calle 20. */
export const ROW_Y0 = FONDO.y1;
export const ROW_Y1 = ROW_Y0 - ROW.reduce((s, r) => s + r[0], 0);

export function buildCalleComercial(put: Put) {
  const b = parkZ(PEATONAL.rowX) + 0.05;
  // la fila mira al parque (−x): bloque local con frente +y rotado; local x → plan −y
  let y = ROW_Y0;
  ROW.forEach(([len, floors, wall, accent, roof, balcony, sign], i) => {
    const p = placer(put, PEATONAL.rowX, y, 0, Math.PI / 2);
    // placer(a = π/2) = rotateY(−π/2): (x, z) → (−z, x): local x → plan +y (x negativos hacia el fondo), frente +y → −x
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 10 + (i % 3), b, floors, wall, accent, roof, balcony, sign, bay: 2.6 });
    y -= len;
  });
  // dos filas de mesas con sombrillas cuadradas verde claro / blancas a lo largo de la peatonal
  const xs = [PEATONAL.x0 + 2.2, PEATONAL.x1 - 2.0];
  xs.forEach((x, r) => {
    let k = 0;
    for (let yy = ROW_Y0 - 1.5; yy > L.parkY0 + 1.6; yy -= 3.3) {
      cafeCuadrada(put, x, yy, parkZ(x) - 0.15 + 0.005, (k % 2) * 0.25, (k + r) % 4 !== 3);
      k++;
    }
  });
}
