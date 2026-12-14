/**
 * Kiosco octogonal de dos pisos del Parque Principal de Cocorná: estado ACTUAL (Street View
 * ago-2025), visto desde la entrada principal de Edificio Parque:
 *  - Primer piso: columnas y muros pañetados en blanco (núcleo de la cafetería con barra, puerta
 *    y ventanas-mostrador), cafetería encerrada por una baranda baja de madera rojiza de
 *    balaustres torneados sobre sardinel de barro, con mesas y sillas plásticas.
 *  - Losa volada delgada verde grisáceo claro con canto pálido (SIN pendón).
 *  - Segundo piso: pies derechos esbeltos ocre / amarillo oliva, baranda de madera rojiza de
 *    balaustres torneados, cielo de tablas de madera oscura con canes y cubierta a ocho aguas
 *    de teja de barro con alero profundo.
 *  - Escalera curva exterior: muro blanco pañetado, huellas de barro, baranda de balaustres
 *    rojos y pasamanos rojo; cuadro pintado en el muro bajo la escalera.
 *  - Al pie de la escalera el puesto de comidas de techo rojo inclinado (carros de acero
 *    inoxidable, pipeta de gas); de ahí arranca la fila de casetas (casetas.ts).
 *  - Junto a la cafetería: sombrillas cuadradas verdes y blancas, mesas de madera, sillas cafés y
 *    una moto negra parqueada.
 * Todo fusionado por material (put); los balaustres son una plantilla torneada clonada.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { JARDIN_K, KIOSK, MOTO_K, PUESTO, TERRAZA_K, beam, box, cyl, ngon, parkZ, prismPlan, sector } from "./parqueKit.ts";
import { cafeCuadrada } from "./casetas.ts";
import { arbusto, at, balusterGeo, gas, helixWall, materaPiso, mesaPlastica, motoDetallada, sheet, signPlane, sillaPlastica } from "./frenteKit.ts";

const OCT = Math.PI / 8;
/** Plataforma, losa del segundo piso, alero. */
export const KZ = parkZ(KIOSK.x + KIOSK.platR) + 0.28;
export const DECK_H = 3.35;
export const EAVE_H = 6.55;
/** Escalera: ángulos de planta (desde +x, antihorario) y radios. */
// (t68) escalera hacia el noroccidente: se ve desde la calle frente a Edificio Parque (Street View)
const ST = { a0: (92 * Math.PI) / 180, a1: (186 * Math.PI) / 180, r0: 6.45, r1: 7.65, n: 19 };
const deg = (d: number) => (d * Math.PI) / 180;

export function buildKiosco(put: Put) {
  const { x: cx, y: cy, platR } = KIOSK;
  const P = (r: number, a: number, h: number) => [cx + r * Math.cos(a), h, cy + r * Math.sin(a)];

  // ---- Plataforma octogonal con zócalo de ladrillo y bordillo de piedra.
  put("pkConcreto", prismPlan(ngon(cx, cy, platR), KZ - 2.2, KZ - 0.04));
  put("pkLadrillo", prismPlan(ngon(cx, cy, platR - 0.35), KZ - 0.06, KZ));
  put("pkLadrilloMuro", prismPlan(ngon(cx, cy, platR + 0.03), KZ - 0.62, KZ - 0.035, [ngon(cx, cy, platR - 0.3)]));
  put("pkPiedra", prismPlan(ngon(cx, cy, platR + 0.05), KZ - 2.2, KZ - 0.6));

  // ---- Primer piso: columnas redondas blancas con pedestal de ladrillo y capitel.
  const R1 = 4.6;
  for (let k = 0; k < 8; k++) {
    const [px, , py] = P(R1, OCT + (k * Math.PI) / 4, 0);
    put("pkLadrilloMuro", box(px - 0.27, KZ, py - 0.27, px + 0.27, KZ + 0.34, py + 0.27));
    put("pkConcreto", box(px - 0.3, KZ + 0.34, py - 0.3, px + 0.3, KZ + 0.39, py + 0.3));
    put("tPanete", cyl(px, py, KZ + 0.39, KZ + 2.82, 0.19, 0.2, 16));
    put("tPanete", cyl(px, py, KZ + 2.82, KZ + 3.0, 0.27, 0.21, 16));
  }
  // baranda baja de madera rojiza (balaustres torneados) entre columnas, sobre sardinel de barro;
  // abierta hacia la calle (90°), hacia el puesto de comidas (45°) y atrás (270°)
  const balB = balusterGeo(0.6, 0.042);
  for (let k = 0; k < 8; k++) {
    const mid = ((k + 1) * Math.PI) / 4;
    const md = Math.round((mid * 180) / Math.PI) % 360;
    if (md === 90 || md === 45 || md === 270) continue;
    const A = P(R1, mid - OCT, 0);
    const B = P(R1, mid + OCT, 0);
    const ux = (B[0] - A[0]) / Math.hypot(B[0] - A[0], B[2] - A[2]);
    const uy = (B[2] - A[2]) / Math.hypot(B[0] - A[0], B[2] - A[2]);
    const a0 = [A[0] + ux * 0.27, A[2] + uy * 0.27];
    const b0 = [B[0] - ux * 0.27, B[2] - uy * 0.27];
    put("tTerracotaPiso", wallSeg(a0, b0, KZ, KZ + 0.16, 0.22));
    put("tBaranda", wallSeg(a0, b0, KZ + 0.16, KZ + 0.22, 0.09));
    const L = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
    const n = Math.floor(L / 0.13);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      put("tBaranda", at(balB, a0[0] + (b0[0] - a0[0]) * t, KZ + 0.22, a0[1] + (b0[1] - a0[1]) * t));
    }
    put("tBaranda", wallSeg(a0, b0, KZ + 0.82, KZ + 0.9, 0.14));
  }
  // núcleo pañetado de la cafetería: interior en sombra, muros con puerta y ventanas-mostrador
  const RC = 2.95;
  put("pkInterior", prismPlan(ngon(cx, cy, RC - 0.15), KZ, KZ + 3.0));
  for (let k = 0; k < 8; k++) {
    const mid = ((k + 1) * Math.PI) / 4;
    const md = Math.round((mid * 180) / Math.PI) % 360;
    const A = P(RC, mid - OCT, 0);
    const B = P(RC, mid + OCT, 0);
    const seg = (t0: number, t1: number, h0: number, h1: number, m = "tPanete", th = 0.2) =>
      put(m, wallSeg([A[0] + (B[0] - A[0]) * t0, A[2] + (B[2] - A[2]) * t0], [A[0] + (B[0] - A[0]) * t1, A[2] + (B[2] - A[2]) * t1], h0, h1, th));
    if (md === 90 || md === 135 || md === 0) {
      // ventana-mostrador: antepecho, tablero de madera, dintel
      seg(0, 0.1, KZ, KZ + 3.0);
      seg(0.9, 1, KZ, KZ + 3.0);
      seg(0.1, 0.9, KZ, KZ + 1.0);
      seg(0.08, 0.92, KZ + 1.0, KZ + 1.06, "tBaranda", 0.42);
      seg(0.1, 0.9, KZ + 2.35, KZ + 3.0);
      seg(0.1, 0.9, KZ, KZ + 0.16, "tTerracotaPiso", 0.24);
    } else if (md === 45) {
      // puerta de servicio hacia el puesto de comidas
      seg(0, 0.28, KZ, KZ + 3.0);
      seg(0.72, 1, KZ, KZ + 3.0);
      seg(0.28, 0.72, KZ + 2.15, KZ + 3.0);
    } else {
      seg(0, 1, KZ, KZ + 3.0);
      seg(0.002, 0.998, KZ, KZ + 0.16, "tTerracotaPiso", 0.24);
    }
  }
  // botellas y vitrina detrás de la barra (visibles en la sombra)
  for (const md of [90, 135]) {
    const a = deg(md);
    for (let i = -4; i <= 4; i++) {
      const aa = a + i * 0.09;
      const [bx, , by] = P(RC - 0.35, aa, 0);
      put(i % 3 === 0 ? "tCaja2" : "tBotella", cyl(bx, by, KZ + 1.55, KZ + 1.85, 0.035, 0.035, 6));
    }
    const [sx, , sy] = P(RC - 0.4, a, 0);
    put("tInox", box(sx - 0.5, KZ + 1.5, sy - 0.5, sx + 0.5, KZ + 1.54, sy + 0.5));
  }
  // mesas plásticas y sillas Rimax dentro de la baranda
  [0, 160, 200, 230, 315, 340].forEach((d, i) => {
    const a = deg(d);
    const [tx, , ty] = P(3.75, a, 0);
    mesaPlastica(put, tx, ty, KZ, a, i % 2 === 0);
    sillaPlastica(put, tx + 0.62 * Math.cos(a + 1.57), ty + 0.62 * Math.sin(a + 1.57), KZ, a - 1.57);
    sillaPlastica(put, tx - 0.62 * Math.cos(a + 1.57), ty - 0.62 * Math.sin(a + 1.57), KZ, a + 1.57);
  });

  // ---- Losa volada delgada verde grisáceo claro con canto pálido (estado ago-2025, sin pendón).
  put("tLosaVerdeGris", prismPlan(ngon(cx, cy, 6.03), KZ + 3.0, KZ + 3.3));
  put("tLosaVerdeGris", prismPlan(ngon(cx, cy, 6.13), KZ + 3.02, KZ + 3.32, [ngon(cx, cy, 6.02)]));
  put("tPanete", prismPlan(ngon(cx, cy, 6.16), KZ + 3.32, KZ + 3.37, [ngon(cx, cy, 6.0)]));
  put("tPanete", prismPlan(ngon(cx, cy, 6.16), KZ + 2.97, KZ + 3.02, [ngon(cx, cy, 6.0)]));
  put("pkMadera", prismPlan(ngon(cx, cy, 5.98), KZ + 3.3, KZ + DECK_H - 0.01));

  // ---- Segundo piso: baranda de madera rojiza de balaustres torneados (abierta en el desembarco).
  const RR = 5.82;
  const gap = (a: number) => {
    let d = a - ST.a1 - 0.12;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return Math.abs(d) < 0.14;
  };
  const verts = ngon(cx, cy, RR);
  const hb = KZ + DECK_H;
  const balD = balusterGeo(0.72, 0.048);
  for (let k = 0; k < 8; k++) {
    const A = verts[k];
    const B = verts[(k + 1) % 8];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const n = Math.max(2, Math.round(len / 0.135));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = A[0] + (B[0] - A[0]) * t;
      const y = A[1] + (B[1] - A[1]) * t;
      if (gap(Math.atan2(y - cy, x - cx))) continue;
      put("tBaranda", at(balD, x, hb + 0.1, y));
    }
    const m = 8;
    for (let i = 0; i < m; i++) {
      const xa = A[0] + ((B[0] - A[0]) * i) / m;
      const ya = A[1] + ((B[1] - A[1]) * i) / m;
      const xb = A[0] + ((B[0] - A[0]) * (i + 1)) / m;
      const yb = A[1] + ((B[1] - A[1]) * (i + 1)) / m;
      if (gap(Math.atan2((ya + yb) / 2 - cy, (xa + xb) / 2 - cx))) continue;
      put("tBaranda", beam([xa, hb + 0.87, ya], [xb, hb + 0.87, yb], 0.14, 0.07));
      put("tBaranda", beam([xa, hb + 0.07, ya], [xb, hb + 0.07, yb], 0.08, 0.06));
    }
  }
  // pies derechos esbeltos ocre y viga perimetral del alero
  const RP = 5.62;
  const hE = KZ + EAVE_H;
  for (let k = 0; k < 8; k++) {
    const a = OCT + (k * Math.PI) / 4;
    const [px, , py] = P(RP, a, 0);
    put("tPosteOcre", box(px - 0.075, hb, py - 0.075, px + 0.075, hE - 0.22, py + 0.075));
    put("tPosteOcre", box(px - 0.1, hb, py - 0.1, px + 0.1, hb + 0.12, py + 0.1));
  }
  put("pkMadera", prismPlan(ngon(cx, cy, RP + 0.1), hE - 0.3, hE, [ngon(cx, cy, RP - 0.1)]));

  // ---- Cubierta a ocho aguas: teja de barro (UV por faldón), cielo de tablas oscuras, canes y caballetes.
  const RE = 7.5;
  const rise = 2.9;
  const apex = [cx, hE + rise, cy];
  const ev = ngon(cx, cy, RE);
  const tile: number[] = [];
  const tileUV: number[] = [];
  const ceil: number[] = [];
  const ceilUV: number[] = [];
  const edge: number[] = [];
  const slant = Math.hypot(RE * Math.cos(OCT), rise);
  const TH = 0.14;
  for (let k = 0; k < 8; k++) {
    const A = ev[k];
    const B = ev[(k + 1) % 8];
    const w = Math.hypot(B[0] - A[0], B[1] - A[1]);
    tile.push(A[0], hE, A[1], apex[0], apex[1], apex[2], B[0], hE, B[1]);
    tileUV.push(0, 0, w / 2 / 1.2, slant / 1.2, w / 1.2, 0);
    ceil.push(A[0], hE - TH, A[1], B[0], hE - TH, B[1], apex[0], apex[1] - TH, apex[2]);
    ceilUV.push(0, 0, w / 1.2, 0, w / 2 / 1.2, slant / 1.2);
    edge.push(A[0], hE - TH - 0.04, A[1], B[0], hE - TH - 0.04, B[1], B[0], hE + 0.02, B[1]);
    edge.push(A[0], hE - TH - 0.04, A[1], B[0], hE + 0.02, B[1], A[0], hE + 0.02, A[1]);
  }
  const mk = (pos: number[], uv?: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (uv) {
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.userData.uvDone = true;
    }
    g.computeVertexNormals();
    return g;
  };
  put("pkTeja", mk(tile, tileUV));
  put("tTechoMadera", mk(ceil, ceilUV));
  put("pkMadera", mk(edge));
  // hiladas de teja: pequeños escalones horizontales cada 0.35 m (relieve de la cubierta)
  for (let s = 0.35; s < slant - 0.3; s += 0.35) {
    const f = s / slant;
    const r = RE * (1 - f);
    const h = hE + rise * f;
    put("pkTeja", prismPlan(ngon(cx, cy, r + 0.025), h, h + 0.035, [ngon(cx, cy, r - 0.03)]));
  }
  // caballetes (limatesas) de teja
  for (let k = 0; k < 8; k++) put("pkTerracota", beam([ev[k][0], hE + 0.05, ev[k][1]], [apex[0], apex[1] + 0.05, apex[2]], 0.16, 0.12));
  // canes (vigas del alero) bajo el cielo
  for (let k = 0; k < 16; k++) {
    const a = OCT + (k * Math.PI) / 8;
    const r0 = RP - 0.1;
    const r1 = RE - 0.15;
    const h0 = hE + (rise * (RE - r0)) / RE - TH - 0.02;
    const h1 = hE + (rise * (RE - r1)) / RE - TH - 0.02;
    put("pkMadera", beam(P(r0, a, h0 - 0.08), P(r1, a, h1 - 0.08), 0.1, 0.14));
  }
  put("pkTerracota", cyl(cx, cy, hE + rise - 0.05, hE + rise + 0.3, 0.14, 0.32, 8));
  put("pkHierro", cyl(cx, cy, hE + rise + 0.3, hE + rise + 0.95, 0.03, 0.03, 6));
  put("pkHierro", cyl(cx, cy, hE + rise + 0.55, hE + rise + 0.72, 0.11, 0.11, 8));

  // ---- Escalera curva exterior: macizo pañetado blanco, huellas de barro, muros laterales blancos.
  const rise1 = DECK_H / (ST.n + 1);
  const span = ST.a1 - ST.a0;
  for (let i = 0; i < ST.n; i++) {
    const a = ST.a0 + (span * i) / ST.n;
    const b = ST.a0 + (span * (i + 1)) / ST.n;
    const top = KZ + rise1 * (i + 1);
    put("tPanete", sector(cx, cy, ST.r0, ST.r1, a, b, KZ - 0.05, top - 0.035, 2));
    put("tTerracotaPiso", sector(cx, cy, ST.r0 + 0.1, ST.r1 - 0.1, a - 0.006, b, top - 0.035, top, 2));
    put("pkConcreto", sector(cx, cy, ST.r0 + 0.1, ST.r1 - 0.1, a - 0.008, a + 0.004, top - 0.05, top + 0.005, 1));
  }
  const nose = (t: number) => KZ + rise1 * (1 + t * ST.n);
  const WT = 0.15;
  const wallTop = (t: number) => nose(t) + 0.14;
  put("tPanete", helixWall(cx, cy, ST.r1 - WT, ST.r1, ST.a0, ST.a1, () => KZ - 0.05, wallTop, 48));
  put("tPanete", helixWall(cx, cy, ST.r0, ST.r0 + WT, ST.a0, ST.a1, () => KZ - 0.05, wallTop, 48));
  put("tTerracotaPiso", helixWall(cx, cy, ST.r1 - WT - 0.02, ST.r1 + 0.02, ST.a0, ST.a1, wallTop, (t) => wallTop(t) + 0.04, 48));
  put("tTerracotaPiso", helixWall(cx, cy, ST.r0 - 0.02, ST.r0 + WT + 0.02, ST.a0, ST.a1, wallTop, (t) => wallTop(t) + 0.04, 48));
  // balaustres cortos rojos y pasamanos rojo sobre ambos muros
  const balS = balusterGeo(0.5, 0.04);
  for (const r of [ST.r1 - WT / 2, ST.r0 + WT / 2]) {
    const n = Math.round((Math.abs(span) * r) / 0.11);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const a = ST.a0 + span * t;
      const [x, , y] = P(r, a, 0);
      put("tBarandaRoja", at(balS, x, wallTop(t) + 0.04, y));
    }
    let prev: number[] | null = null;
    const m = 40;
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      const p = P(r, ST.a0 + span * t, wallTop(t) + 0.6);
      if (prev) put("pkRojoBal", beam(prev, p, 0.11, 0.07));
      prev = p;
    }
    const [sx, , sy] = P(r, ST.a0, 0);
    put("tPanete", box(sx - 0.13, KZ - 0.05, sy - 0.13, sx + 0.13, wallTop(0) + 0.72, sy + 0.13));
    put("tTerracotaPiso", box(sx - 0.16, wallTop(0) + 0.72, sy - 0.16, sx + 0.16, wallTop(0) + 0.78, sy + 0.16));
  }
  // desembarco: une la escalera con la losa, columnas blancas y su baranda
  const la0 = ST.a1;
  const la1 = ST.a1 + 0.24;
  put("tPanete", sector(cx, cy, 5.4, ST.r1, la0, la1, KZ + DECK_H - 0.35, KZ + DECK_H - 0.035, 4));
  put("tTerracotaPiso", sector(cx, cy, 5.4, ST.r1 - 0.1, la0 - 0.004, la1, KZ + DECK_H - 0.035, KZ + DECK_H, 4));
  put("tPanete", sector(cx, cy, ST.r1 - WT, ST.r1, la0, la1, KZ + DECK_H - 0.35, KZ + DECK_H + 0.14, 4));
  for (const a of [la0 + 0.05, la1 - 0.04]) {
    const [px, , py] = P(ST.r1 - 0.25, a, 0);
    put("tPanete", cyl(px, py, KZ, KZ + DECK_H - 0.35, 0.16, 0.17, 14));
    put("pkLadrilloMuro", box(px - 0.23, KZ, py - 0.23, px + 0.23, KZ + 0.3, py + 0.23));
  }
  {
    const r = ST.r1 - WT / 2;
    const n = Math.round(((la1 - la0) * r) / 0.11);
    for (let i = 1; i < n; i++) {
      const [x, , y] = P(r, la0 + ((la1 - la0) * i) / n, 0);
      put("tBarandaRoja", at(balS, x, KZ + DECK_H + 0.14, y));
    }
    const A = P(r, la0, KZ + DECK_H + 0.74);
    const B = P(r, (la0 + la1) / 2, KZ + DECK_H + 0.74);
    const C = P(r, la1, KZ + DECK_H + 0.74);
    put("pkRojoBal", beam(A, B, 0.11, 0.07));
    put("pkRojoBal", beam(B, C, 0.11, 0.07));
  }
  // cuadro pintado enmarcado colgado en el muro blanco bajo la escalera (de cara a la calle)
  {
    const a = deg(126);
    const r = ST.r1 + 0.012;
    signPlane(put, "pkMadera", cx + (r - 0.004) * Math.cos(a), cy + (r - 0.004) * Math.sin(a), KZ + 0.5, KZ + 1.08, 0.82, a);
    signPlane(put, "tCuadro", cx + (r + 0.004) * Math.cos(a), cy + (r + 0.004) * Math.sin(a), KZ + 0.55, KZ + 1.03, 0.72, a);
  }

  // ---- (t79) Puesto de comidas al PIE de la escalera: bloque compacto pegado al pie y al muro
  // blanco bajo la escalera, que sigue hacia −x (hacia las casetas). Mostrador bajo de acero
  // inoxidable gris, pipeta de gas delante, techo rojo inclinado de lámina y materas encima.
  {
    const { x0, x1, y0, y1 } = PUESTO;
    const g0 = parkZ((x0 + x1) / 2) + 0.012;
    // mostrador fijo (sin ruedas)
    put("tInox", box(x0 + 0.15, g0, y0 + 0.1, x1 - 0.55, g0 + 0.88, y1 - 0.35));
    put("tInox", box(x0 + 0.08, g0 + 0.88, y0 + 0.04, x1 - 0.48, g0 + 0.93, y1 - 0.28));
    put("tGasGris", box(x0 + 0.17, g0 + 0.12, y1 - 0.35, x1 - 0.57, g0 + 0.84, y1 - 0.34));
    for (const dx of [0.95, 1.9]) put("pkHierro", box(x0 + dx, g0 + 0.12, y1 - 0.34, x0 + dx + 0.01, g0 + 0.84, y1 - 0.335));
    put("pkHierro", box(x0 + 0.15, g0 + 0.93, y0 + 0.25, x0 + 1.05, g0 + 0.96, y1 - 0.5)); // plancha
    // techo rojo inclinado: alto junto a la escalera (y0), bajo hacia la calle
    const hi = g0 + 2.75;
    const lo = g0 + 2.25;
    const yf = y1 + 0.3;
    sheet(put, "tLaminaRoja", [x0 - 0.1, hi, y0 - 0.05], [1, 0, 0], [0, lo - hi, yf - y0 + 0.05], x1 - x0 + 0.25, Math.hypot(yf - y0 + 0.05, lo - hi));
    const hAt = (y: number) => hi + ((lo - hi) * (y - y0 + 0.05)) / (yf - y0 + 0.05);
    for (const xx of [x0, x1 - 0.45]) for (const yy of [y0 + 0.05, y1 - 0.1]) put("pkHierro", cyl(xx, yy, g0, hAt(yy) - 0.02, 0.028, 0.028, 8));
    // materas con plantas sobre el mostrador
    for (const [px, py, sd] of [[x0 + 0.45, y0 + 0.45, 31], [x0 + 1.35, y0 + 0.4, 32], [x1 - 0.85, y0 + 0.5, 33]] as const) materaPiso(put, px, py, g0 + 0.93, 0.8, sd);
    // pipeta de gas delante (lado de la calle)
    gas(put, x1 - 0.25, y1 - 0.1, g0, "tGasBlanco");
    put("tGasGris", beam([x1 - 0.25, g0 + 0.95, y1 - 0.1], [x1 - 0.6, g0 + 0.9, y1 - 0.4], 0.02, 0.02));
  }

  // ---- (t79) Terraza del kiosco: 4 sombrillas cuadradas verde pálido / crema en fila paralela a
  // la calle sobre la cara +x (frente a la fila de la Cl. 21), fuera de la baranda y del alero,
  // con mesas y sillas de madera naranja-café; moto negra delante de la primera.
  TERRAZA_K.ys.forEach((y, i) => {
    cafeCuadrada(put, TERRAZA_K.x, y, parkZ(TERRAZA_K.x) + 0.012, 0, true, { tela: i % 2 ? "tSombCrema" : "tSombPalida", madera: "tMaderaNaranja" });
  });
  motoDetallada(put, MOTO_K.x, MOTO_K.y, parkZ(MOTO_K.x) + 0.012, Math.PI / 2 + 0.15, "pkHierro");
  // jardinera baja verde con arbustos y letrero celeste, hacia la iglesia
  {
    const { x0, y0, x1, y1 } = JARDIN_K;
    const g0 = parkZ((x0 + x1) / 2) + 0.012;
    put("tJardinBorde", box(x0, g0 - 0.3, y0, x1, g0 + 0.38, y1));
    put("tJardinBorde", prismPlan([[x0 - 0.04, y0 - 0.04], [x1 + 0.04, y0 - 0.04], [x1 + 0.04, y1 + 0.04], [x0 - 0.04, y1 + 0.04]], g0 + 0.38, g0 + 0.44, [[[x0 + 0.14, y0 + 0.14], [x1 - 0.14, y0 + 0.14], [x1 - 0.14, y1 - 0.14], [x0 + 0.14, y1 - 0.14]]]));
    put("pkTierra", box(x0 + 0.14, g0 + 0.3, y0 + 0.14, x1 - 0.14, g0 + 0.36, y1 - 0.14));
    arbusto(put, x0 + 0.6, y0 + 0.7, g0 + 0.36, 0.7, 0.42, 51, false);
    arbusto(put, x0 + 1.6, y0 + 1.9, g0 + 0.36, 0.8, 0.45, 52, true);
    arbusto(put, x0 + 0.75, y1 - 0.6, g0 + 0.36, 0.65, 0.4, 53, false, true);
    // letrero celeste sobre dos patas
    const sx = x1 + 0.55;
    const sy = (y0 + y1) / 2;
    for (const dy of [-0.35, 0.35]) put("pkHierro", box(sx - 0.02, g0, sy + dy - 0.02, sx + 0.02, g0 + 0.75, sy + dy + 0.02));
    put("tCeleste", box(sx - 0.03, g0 + 0.7, sy - 0.45, sx + 0.03, g0 + 1.35, sy + 0.45));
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
