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
import { CASETAS, CIRCLE, GOAL, beam, box, casetaX0, cyl, parkZ, placer, rng } from "./parqueKit.ts";
import { canastas, carroInox, gas, mesaPlastica, pilaSillas, rejaVerde, sheet, signPlane, sillaPlastica } from "./frenteKit.ts";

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

/**
 * (t74) Caseta rústica de la Cra. 20 (Street View 2023/2025 desde la entrada principal): cuerpo
 * bajo de tablas pintadas y gastadas o de lámina, frente abierto con interior oscuro, estantes y
 * mostrador, o persiana metálica oxidada (subida a medias o cerrada), y techo de UNA AGUA en
 * lámina ondulada vieja (onda real en la geometría) que vuela hacia la calle, algunos con
 * remiendos y uno o dos en lámina galvanizada. Medidas, alturas y tonos distintos por caseta.
 */
type CasetaSpec = { x0: number; x1: number; fy: number; by: number; b: number; hf: number; hb: number; roof: string; patch: string | null; wall: string; front: "abierta" | "media" | "cerrada"; sign: string | null };
export function casetaSpecs(): CasetaSpec[] {
  const out: CasetaSpec[] = [];
  const roofs = ["tLaminaOxido", "tLaminaRoja", "tLaminaCafe", "tLaminaOxido", "tLaminaRoja"];
  const walls = ["tTablasCafe", "tTablasAzul", "tTablasCrema", "tTablasVerde", "tTablasCafe", "tTablasCrema"];
  const fronts: CasetaSpec["front"][] = ["abierta", "media", "abierta", "cerrada", "abierta", "media", "abierta", "cerrada", "abierta", "media"];
  for (let i = 0; i < CASETAS.n; i++) {
    const r = rng(7400 + i * 31);
    // la fila va hacia −x: el vecino de la derecha (+x) es la caseta i − 1 (o el puesto de comidas)
    const nextX = i > 0 ? casetaX0(i - 1) : CASETAS.xStart + 0.35;
    const x0 = casetaX0(i) + (r() - 0.5) * 0.3;
    const x1 = Math.min(x0 + CASETAS.w + (r() - 0.35) * 0.6, nextX - 0.35);
    const fy = CASETAS.front + (r() - 0.5) * 0.18;
    const by = fy - CASETAS.d - (r() - 0.5) * 0.3;
    const hf = 2.25 + r() * 0.45;
    out.push({
      x0,
      x1,
      fy,
      by,
      b: parkZ((x0 + x1) / 2) + 0.012,
      hf,
      hb: hf - 0.32 - r() * 0.2,
      roof: i === 2 || i === 5 ? "tLaminaGalv" : roofs[i % roofs.length],
      patch: i === 0 || i === 4 ? "tLaminaGalv" : i === 6 ? "tLaminaOxido" : null,
      wall: i === 4 ? "tLaminaGalv" : walls[i % walls.length],
      front: fronts[i],
      sign: null,
    });
  }
  return out;
}

function caseta(put: Put, s: CasetaSpec, i: number) {
  const { x0, x1, fy, by, b, hf, hb, wall } = s;
  const W = x1 - x0;
  const hAt = (y: number) => hb + ((hf - hb) * (y - by)) / (fy - by); // techo (alero alto al frente)
  // zócalo de concreto
  put("pkConcreto", box(x0 - 0.04, b - 0.6, by - 0.04, x1 + 0.04, b + 0.14, fy + 0.04));
  // muros laterales y posterior (siguiendo la pendiente del techo)
  const side = (x: number) => {
    const g = new THREE.BufferGeometry();
    const yA = by;
    const yB = fy - 0.06;
    const pts = [
      [x - 0.03, b + 0.14, yA], [x + 0.03, b + 0.14, yA], [x + 0.03, b + 0.14, yB], [x - 0.03, b + 0.14, yB],
      [x - 0.03, b + hAt(yA), yA], [x + 0.03, b + hAt(yA), yA], [x + 0.03, b + hAt(yB), yB], [x - 0.03, b + hAt(yB), yB],
    ];
    const f = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0];
    const pos: number[] = [];
    for (const k of f) pos.push(...pts[k]);
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  if (wall === "tLaminaGalv") {
    // caseta forrada en lámina: ondas verticales en los costados
    for (const [x, dir] of [[x0, -1], [x1, 1]] as const) sheet(put, "tLaminaGalv", [x + dir * 0.01, b + hAt(fy - 0.06) - 0.02, fy - 0.06], [0, 0, -1], [0, -1, 0], fy - 0.06 - by, hAt(fy - 0.06) - 0.18);
    put("tLaminaGalv", box(x0, b + 0.14, by, x1, b + hb - 0.02, by + 0.03));
  }
  put(wall, side(x0 + 0.03));
  put(wall, side(x1 - 0.03));
  put(wall, box(x0, b + 0.14, by, x1, b + hb, by + 0.06));
  // interior oscuro
  put("tInteriorCaseta", box(x0 + 0.06, b + 0.14, by + 0.06, x1 - 0.06, b + 0.16, fy - 0.1));
  put("tInteriorCaseta", box(x0 + 0.06, b + 0.14, by + 0.06, x1 - 0.06, b + hb - 0.05, by + 0.08));
  put("tInteriorCaseta", box(x0 + 0.06, b + hb - 0.06, by + 0.06, x1 - 0.06, b + hb - 0.02, fy - 0.08));
  // pies derechos del frente y dintel
  // (t86) pies derechos y dintel 6 mm más gruesos que el forro: sin caras coplanares (parpadeo)
  for (const px of [x0, x1 - 0.09]) put("tMaderaPoste", box(px - 0.006, b + 0.14, fy - 0.106, px + 0.096, b + hf, fy + 0.006));
  put("tMaderaPoste", box(x0 - 0.008, b + hf - 0.2, fy - 0.108, x1 + 0.008, b + hf + 0.004, fy + 0.008));
  const r = rng(900 + i * 17);
  const GOODS = ["tCaja1", "tCaja2", "tCaja3", "tCaja4", "tCaja5", "tCaja6", "tBotella", "tPlastico"];
  const goods = (h: number) => {
    // estante con mercancía menuda (paquetes, frascos, botellas)
    put("pkMaderaClara", box(x0 + 0.1, b + h, by + 0.1, x1 - 0.1, b + h + 0.025, by + 0.42));
    let x = x0 + 0.14;
    while (x < x1 - 0.2) {
      const w = 0.05 + r() * 0.08;
      const hh = 0.08 + r() * 0.14;
      const m = GOODS[Math.floor(r() * GOODS.length)];
      if (m === "tBotella") for (let k = 0; k < 2; k++) put(m, cyl(x + 0.025 + k * 0.045, by + 0.22, b + h + 0.025, b + h + 0.24, 0.018, 0.02, 6));
      else for (let k = 0; k < 2; k++) put(m, box(x, b + h + 0.025, by + 0.13 + k * 0.13, x + w, b + h + 0.025 + hh, by + 0.24 + k * 0.13));
      x += w + 0.015 + r() * 0.03;
    }
  };
  if (s.front === "cerrada") {
    put("tPersianaOxido", box(x0 + 0.09, b + 0.14, fy - 0.09, x1 - 0.09, b + hf - 0.2, fy - 0.05));
    put("pkHierro", box((x0 + x1) / 2 - 0.04, b + 0.2, fy - 0.05, (x0 + x1) / 2 + 0.04, b + 0.3, fy - 0.01)); // candado
  } else {
    const shutterLow = s.front === "media" ? b + 1.55 + r() * 0.2 : b + hf - 0.42;
    put("tPersianaOxido", box(x0 + 0.09, shutterLow, fy - 0.09, x1 - 0.09, b + hf - 0.2, fy - 0.05));
    put("pkHierro", box(x0 + 0.09, shutterLow - 0.03, fy - 0.1, x1 - 0.09, shutterLow, fy - 0.04));
    // mostrador: panel bajo y tablero que sale
    put(wall === "tLaminaGalv" ? "tTablasCrema" : wall, box(x0 + 0.09, b + 0.14, fy - 0.12, x1 - 0.09, b + 0.95, fy - 0.06));
    put("pkMaderaClara", box(x0 + 0.05, b + 0.95, fy - 0.2, x1 - 0.05, b + 1.0, fy + 0.22));
    goods(1.15);
    goods(1.55);
    goods(1.95);
    // mercancía sobre el mostrador: frascos de dulces y una vitrinita
    for (let k = 0; k < 4; k++) {
      const xx = x0 + 0.25 + (k * (W - 0.5)) / 4;
      put("tBotella", cyl(xx, fy - 0.02, b + 1.0, b + 1.2, 0.06, 0.06, 10));
      put(GOODS[(k + i) % 6], cyl(xx, fy - 0.02, b + 1.2, b + 1.24, 0.065, 0.065, 10));
    }

  }
  // techo de una agua en lámina ondulada vieja, vuela 0.65 m hacia la calle
  const oF = 0.6 + r() * 0.15;
  const oB = 0.15;
  const oS = 0.1;
  const slope = (hf - hb) / (fy - by);
  const yF = fy + oF;
  const yB = by - oB;
  const hF = b + hf + 0.04 + slope * oF;
  const hB = b + hb + 0.04 - slope * oB;
  sheet(put, s.roof, [x0 - oS, hF, yF], [1, 0, 0], [0, hB - hF, yB - yF], W + 2 * oS, Math.hypot(yF - yB, hF - hB));
  if (s.patch) {
    const px = x0 + 0.25 + r() * (W - 1.3);
    const t0 = 0.25 + r() * 0.3;
    sheet(put, s.patch, [px, hF + (hB - hF) * t0 + 0.022, yF + (yB - yF) * t0], [1, 0, 0], [0, hB - hF, yB - yF], 0.86, 1.1);
  }
  // correas (bajo el techo) y pies de amigo del alero
  for (const yy of [fy - 0.05, (fy + by) / 2, by + 0.05]) put("tMaderaPoste", box(x0 - oS + 0.05, b + hAt(yy) - 0.03, yy - 0.04, x1 + oS - 0.05, b + hAt(yy) + 0.03, yy + 0.04));
  put("tMaderaPoste", box(x0 - oS + 0.05, hF - 0.06 - 0.03, yF - 0.12, x1 + oS - 0.05, hF - 0.03, yF - 0.06));
  for (const px of [x0 + 0.05, x1 - 0.05]) put("tMaderaPoste", beam([px, b + hf - 0.55, fy - 0.03], [px, hF - 0.08, yF - 0.1], 0.06, 0.06));
  // piedras / ladrillos sobre la lámina (para que no la levante el viento)
  if (i % 3 === 0) put("pkLadrilloMuro", box(x0 + W * 0.3, hF + (hB - hF) * 0.5 + 0.01, (yF + yB) / 2 - 0.1, x0 + W * 0.3 + 0.24, hF + (hB - hF) * 0.5 + 0.1, (yF + yB) / 2 + 0.02));
  if (s.sign) {
    const sw = Math.min(W - 0.3, 1.5);
    signPlane(put, s.sign, (x0 + x1) / 2, fy + 0.012, b + hf - 0.2 - sw / 4 + 0.2, b + hf - 0.2 + 0.2, sw, Math.PI / 2);
  }
}

export function buildCasetas(put: Put) {
  const specs = casetaSpecs();
  specs.forEach((s, i) => caseta(put, s, i));
  const g = (x: number) => parkZ(x) + 0.012;
  // canastas verdes de envases arrumadas detrás de una reja verde (casetas 1 y 2)
  {
    const a = specs[2];
    const c = specs[1];
    const yR = Math.max(a.fy, c.fy) + 1.05;
    rejaVerde(put, [a.x0 + 0.1, yR], [c.x1 - 0.1, yR], g(a.x0), 1.0);
    rejaVerde(put, [a.x0 + 0.1, yR], [a.x0 + 0.1, a.fy + 0.1], g(a.x0), 1.0);
    rejaVerde(put, [c.x1 - 0.1, yR], [c.x1 - 0.1, c.fy + 0.1], g(c.x1), 1.0);
    canastas(put, a.x0 + 0.25, a.fy + 0.3, g(a.x0), 0, 3, 2, 4, 11);
    canastas(put, c.x0 + 0.3, c.fy + 0.3, g(c.x0), 0, 2, 2, 5, 12);
  }
  // carro de comidas en acero inoxidable y pipetas de gas (naranja y blancas)
  {
    const s = specs[3];
    carroInox(put, (s.x0 + s.x1) / 2, s.fy + 0.75, g(s.x0), 0, true);
    gas(put, s.x1 + 0.12, s.fy + 0.35, g(s.x1), "tGasNaranja");
    gas(put, s.x0 - 0.15, s.fy + 0.3, g(s.x0), "tGasBlanco");
    gas(put, specs[0].x0 - 0.18, specs[0].fy + 0.25, g(specs[0].x0), "tGasNaranja", false);
  }
  // sillas plásticas blancas arrumadas
  pilaSillas(put, specs[4].x0 - 0.3, specs[4].fy + 0.45, g(specs[4].x0), -Math.PI / 2, 6);
  // a la derecha (occidente, al final de la fila): mesas plásticas con mantel a cuadros rojo y blanco
  const s5 = specs[5];
  const s6 = specs[6];
  for (const [x, y, a] of [[(s5.x0 + s5.x1) / 2, s5.fy + 0.9, 0], [(s6.x0 + s6.x1) / 2, s6.fy + 0.9, -0.1], [s6.x0 - 1.3, s6.fy - 0.4, 0.12]] as const) {
    mesaPlastica(put, x, y, g(x), a, true);
    sillaPlastica(put, x + 0.7, y, g(x), Math.PI + a);
    sillaPlastica(put, x - 0.7, y, g(x), a);
    sillaPlastica(put, x, y + 0.7, g(x), -Math.PI / 2 + a);
  }
}

/** Mesa de café cuadrada con 4 sillas de madera y sombrilla cuadrada (blanca o verde claro). */
export function cafeCuadrada(put: Put, x: number, y: number, h: number, a: number, verde: boolean, o: { tela?: string; madera?: string } = {}) {
  const p = placer(put, x, y, h, a);
  p(o.madera ?? "pkMadera", box(-0.4, 0.72, -0.4, 0.4, 0.76, 0.4));
  p("pkHierro", cyl(0, 0, 0, 0.72, 0.05, 0.05, 6));
  for (let k = 0; k < 4; k++) {
    const q = placer(p, 0, 0, 0, (k * Math.PI) / 2);
    q(o.madera ?? "pkMaderaClara", box(0.62, 0.44, -0.2, 1.0, 0.48, 0.2));
    q(o.madera ?? "pkMaderaClara", box(0.96, 0.48, -0.2, 1.0, 0.92, 0.2));
    for (const [ix, iy] of [[0.64, -0.18], [0.64, 0.18], [0.98, -0.18], [0.98, 0.18]]) q(o.madera ?? "pkMaderaClara", box(ix - 0.02, 0, iy - 0.02, ix + 0.02, 0.44, iy + 0.02));
  }
  p("pkHierro", cyl(0, 0, 0.0, 2.55, 0.025, 0.03, 6));
  const R = 1.35;
  const apex = 2.7;
  const rim = 2.3;
  const m = o.tela ?? (verde ? "pkSombVerde" : "pkSombBlanca");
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
