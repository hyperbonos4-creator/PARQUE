/**
 * Parque Principal de Cocorná (t63): cotas compartidas y primitivas del entorno frontal.
 *
 * Marco de construcción igual al resto de la escena: (x, altura, y de planta). x a lo largo de
 * la fachada (+x = oriente, a la izquierda desde los balcones), y < 0 hacia el parque (sur), alturas respecto a
 * N+0.00. Todo lo de aquí está AL FRENTE (y <= −2.11): ninguna edificación toca los costados de
 * Edificio Parque.
 */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { SIDEWALK_PTS, STREET_DROP, STREET_Y, sidewalkZ } from "../../front.ts";
import type { Put } from "../core/geometry.ts";

/** Calle 21 (frente del edificio) sigue la pendiente del andén: −1.35 al occidente, −0.35 al oriente. */
export const stZ = (x: number) => sidewalkZ(x) - STREET_DROP;
/** Bordillo del parque y de los andenes que lo rodean. */
export const CURB_UP = 0.15;
export const parkZ = (x: number) => stZ(x) + CURB_UP;

/** Plan layout (m). Calles de 8 m alrededor del parque, andenes exteriores de 2.5 m. */
export const L = {
  /** Borde norte del parque = bordillo exterior de la Calle 21 actual. */
  parkY1: -9.4,
  parkY0: -54,
  parkX0: -14,
  parkX1: 46,
  /** Carrera 20 (oriente), calle occidental, Calle 20 (sur). */
  stX0: -22,
  stX1: 54,
  stY0: -62,
  walk: 2.5,
  /** Línea norte de todo el entorno (inicio de la Calle 21, junto a la cuneta). */
  northY: STREET_Y,
};

/**
 * (t66) Distribución según la foto aérea tomada desde el techo de Edificio Parque mirando al
 * parque (al sur, y < 0). Desde los balcones la IZQUIERDA es el oriente (+x) y la DERECHA el
 * occidente (−x); la fachada frontal está centrada en x ≈ 17.7.
 *  - Borde cercano: fila de 10 casetas de techo de teja a cuatro aguas (casetas.ts).
 *  - Kiosco detrás de las casetas, un poco a la izquierda del centro (x ≈ 25).
 *  - A la izquierda del kiosco el círculo blanco pintado y, en la esquina cercana izquierda,
 *    el arco de microfútbol.
 *  - Izquierda: calle peatonal (x 46–54) con dos filas de sombrillas de café y, al otro lado,
 *    la fila de edificios comerciales de 3–5 pisos (calleComercial.ts).
 *  - Mitad derecha y detrás del kiosco: árboles grandes en jardineras con reja verde.
 *  - Fondo, de frente a la fachada y detrás de los árboles: la iglesia (hitosParque.ts), con la
 *    Cra. 20 pasando por delante.
 */
export const FACADE_CX = 17.7;

/** Kiosco octogonal de dos pisos: detrás de las casetas, a la izquierda del centro. */
export const KIOSK = { x: 25, y: -25.5, platR: 8.4 };

/**
 * (t74, fotos Street View 2023/2025) Puesto de comidas al PIE de la escalera curva del kiosco
 * (techo rojo inclinado, carros de acero inoxidable, pipeta de gas): de ahí arranca la fila de
 * casetas rústicas, en una sola línea hacia el occidente (−x, calle abajo), con los árboles detrás.
 * Delante y a la izquierda (+x) del kiosco la plaza queda abierta: ninguna caseta.
 */
// (t79) bloque compacto pegado al pie de la escalera (pie en y ≈ −17.85), sin salir a la calle
export const PUESTO = { x0: 22.2, x1: 25.1, y0: -17.85, y1: -16.15 };
/**
 * (t79) Terraza del kiosco: 4 sombrillas cuadradas verde pálido / crema en una sola fila paralela
 * a la calle (eje y) sobre la cara +x del kiosco, frente a la fila de la Cl. 21, fuera de su
 * baranda y de su alero; la primera (mayor y) cerca de la esquina de la cafetería.
 */
export const TERRAZA_K = { x: 34.85, ys: [-20.8, -24.0, -27.2, -30.4], half: 1.35 };
/** Moto negra parqueada delante de la primera sombrilla. */
export const MOTO_K = { x: 34.6, y: -18.3 };
/** Jardinera baja verde con arbustos y letrero celeste, hacia la iglesia. */
export const JARDIN_K = { x0: 34.3, y0: -35.4, x1: 36.6, y1: -32.6 };
/** Casetas: i = 0 junto al puesto y siguiendo hacia −x; frente (hacia la calle del edificio) en front. */
export const CASETAS = { n: 7, w: 2.3, d: 2.0, h: 2.3, pitch: 3.15, front: -15.25, xStart: PUESTO.x0 - 0.35 };
export const casetaX0 = (i: number) => CASETAS.xStart - CASETAS.w - i * CASETAS.pitch;

/** Círculo blanco pintado (izquierda del kiosco) y arco de microfútbol (esquina cercana izquierda). */
export const CIRCLE = { x: 39.2, y: -21.5, r: 3.0 };
export const GOAL = { x: 44.2, y: -14.6, w: 3.0, h: 2.0, d: 0.9 };

/** Calle oriental = Cl. 21 (izquierda desde los balcones) y la fila de edificios al otro lado. */
export const PEATONAL = { x0: 46, x1: 54, rowX: 68 };

/** Eje de la calle frente al edificio (entre la cuneta y el bordillo del parque). */
export const STREET_AXIS_Y = (L.northY + L.parkY1) / 2;
/**
 * (t68→t73) Fila comercial del fondo de nuestra calle, de frente al parque sobre la Cl. 21
 * (fondoCl21.ts), de norte a sur (t74: sin el edificio COOPICREDITO, que está al otro lado de la calle):
 * E2 arcoíris, E3 PLANEX / EL TRAPICHE,
 * E4 SAZÓN CASERO VENUS, E5 EL BALCÓN DE PIPE, E6 balcones azules (MERCA BARATO).
 * Anchos (m) y alturas totales sobre el andén (m); la primera arranca en el eje de la calle.
 */
export const FONDO_SPEC = [
  { id: "E2", name: "arcoíris", len: 6.5, floors: 4, height: 13.9 },
  { id: "E3", name: "PLANEX / EL TRAPICHE", len: 7.0, floors: 3, height: 12.1 },
  { id: "E4", name: "SAZÓN CASERO VENUS", len: 5.5, floors: 5, height: 16.4 },
  { id: "E5", name: "EL BALCÓN DE PIPE", len: 6.5, floors: 4, height: 13.7 },
  { id: "E6", name: "balcones azules", len: 8.0, floors: 5, height: 16.6 },
] as const;
const FONDO_LENS = FONDO_SPEC.map((e) => e.len);
export const FONDO = {
  lens: FONDO_LENS,
  /** (t71) la fila arranca en el EJE de nuestra calle (punto de fuga) y sigue hacia el parque (−y). */
  y0: STREET_AXIS_Y,
  y1: STREET_AXIS_Y - FONDO_LENS.reduce((s, v) => s + v, 0),
  /** borde norte de la plazoleta abierta al oriente del edificio. */
  northEnd: 16,
  /** la Cl. 21 y su andén siguen de largo hacia el norte (sin edificios de frente). */
  streetEnd: 70,
};

/**
 * (t86) Esquina del fondo de la Cl. 21 (Street View): la fila termina en HOTEL LAS ACACIAS, cuyo
 * costado (yFin) queda a un andén de 2.5 m con bordillo de la calzada que se abre ahí; esa calzada
 * (prolongación de la calle de la iglesia, y ∈ [stY0, parkY0]) sigue al oriente hasta xRoad, libre de
 * edificaciones, con la casa 3a de la iglesia al otro lado (andén sur hasta BACK_Y).
 */
export const ESQ_CL21 = { yFin: L.parkY0 + L.walk, xAnden: 82, xRoad: 84 };

/**
 * Árboles de sombra tropicales (t83, árboles procedimentales en arboles.ts): x, y, altura,
 * radio de copa. Dosel casi continuo sobre el interior del parque (mitad derecha y detrás del
 * kiosco); cada uno en su jardinera elevada de ladrillo con reja verde.
 */
export const TREES: Array<[number, number, number, number]> = [
  [11.5, -37, 22, 11], // el árbol enorme de base con aletones, esquina iglesia / kiosco
  [-4, -20, 17, 8],
  [-8.5, -33.5, 19, 9],
  [1.5, -46.5, 18, 8.5],
  [-9.5, -48, 16, 7],
  [4.5, -27.5, 15, 6.5],
  [33.5, -47.5, 15, 6.5],
  [-0.5, -32.5, 19, 8.5],
  [22, -43, 18, 7.5],
  [-10.5, -41, 17, 7],
];
/** Forma de cada árbol: multitallo, tronco que se bifurca bajo, o tronco grueso con aletones. */
export const TREE_KIND: Array<"multi" | "horqueta" | "aletones"> = ["aletones", "multi", "horqueta", "multi", "horqueta", "multi", "aletones", "horqueta", "multi", "multi"];
/** Semiejes (rx, ry) de la jardinera elevada del árbol i (algunas ovaladas). */
export function planterR(i: number): [number, number] {
  const R = TREES[i][3];
  const r = Math.min(3.8, Math.max(2.6, R * 0.42));
  return i === 1 || i === 4 ? [r, r * 1.22] : [r, r];
}
/** (t74) En el parque real NO hay palmas de cera / reales: lista vacía (forma para freeSpot). */
export const PALMS: Array<[number, number, number]> = [];
/** (t83) La única palma: palma de abanico en jardinera del lado de la Cl. 20 (iglesia). x, y, altura. */
export const FAN_PALM: [number, number, number] = [-6, -52, 5.5];

/** Rectangular planting beds (x0, y0, x1, y1) — jardineras elevadas alargadas de ladrillo. */
export const BEDS: Array<[number, number, number, number]> = [
  [-12.5, -28, -9, -24],
  [15.5, -51.5, 20.5, -48],
  [-3, -40, 1, -37],
];

/** (t83) Elementos del interior / bordes según las fotos (parqueProps.ts). */
/**
 * (t84) Sitios marcados por el cliente (vista cenital, iglesia arriba, Cl. 21 a la izquierda):
 *  1 = donde estaba la cama redonda de borde azul (+x, al norte del kiosco): solo la rectangular.
 *  2 = borde norte, frente a la iglesia: cama redonda de postes rojos con globos y, al lado
 *      iglesia, las letras COCORNÁ mirando hacia la iglesia (a = π: el frente mira a −y).
 *  3 = esquina −x / −y (extremo iglesia, lado opuesto a la Cl. 21): cama redonda verde con la
 *      valla blanca junto al bordillo.
 */
export const LETRAS = { x: 15.4, y: -52.7, a: Math.PI, len: 9.6, d: 1.05 };
export const TRAMPOLINES = {
  cuadrado: { x: 40.5, y: -37.6, w: 3.4, d: 2.4 },
  redondo: { x: 23.2, y: -50.4, R: 1.6 },
  verde: { x: -12.3, y: -52.3, R: 1.45 },
  valla: [-13.85, -53.8, -13.85, -50.4] as [number, number, number, number],
};
export const GRADERIO = { x0: -1.5, x1: 8.5, yFront: -50.9, yBack: -53.9 };
export const PERGOLA = { x: 11.5, y: -28.6, w: 3.0 };
export const VENTAS = { x0: 38.5, x1: 45.6, y0: -53.6, y1: -48.6 };

/**
 * (t83) Puestos de las filas de motos perpendiculares al andén: Cl. 20 (lado iglesia, con el
 * hueco de los conos frente a la iglesia) y calle occidental. Plan (x, y).
 */
export function motoRows() {
  const sur: Array<[number, number]> = [];
  for (let x = L.parkX0 + 0.8; x <= L.parkX1 - 0.8; x += 0.92) {
    if (x > 13.4 && x < 19.6) continue;
    sur.push([x, L.parkY0 - 1.15]);
  }
  const oeste: Array<[number, number]> = [];
  for (let y = L.parkY1 - 3.2; y >= L.parkY0 + 1.2; y -= 0.92) {
    if (y < -28.5 && y > -31.5) continue;
    oeste.push([L.parkX0 - 1.15, y]);
  }
  return { sur, oeste };
}

/** True when a disc of radius rad at (x, y) clears every planter, bed, caseta, the circle and the kiosk platform. */
export function freeSpot(x: number, y: number, rad: number) {
  for (let i = 0; i < TREES.length; i++) {
    const [tx, ty] = TREES[i];
    const [rx, ry] = planterR(i);
    if (Math.hypot((x - tx) / (rx + rad + 0.1), (y - ty) / (ry + rad + 0.1)) < 1) return false;
  }
  for (const [px, py] of PALMS) if (Math.hypot(x - px, y - py) < 1.2 + rad) return false;
  if (Math.hypot(x - FAN_PALM[0], y - FAN_PALM[1]) < 1.4 + rad) return false;
  const inR = (x0: number, y0: number, x1: number, y1: number) => x > x0 - rad && x < x1 + rad && y > y0 - rad && y < y1 + rad;
  if (inR(LETRAS.x - LETRAS.len / 2, LETRAS.y - LETRAS.d / 2 - 0.3, LETRAS.x + LETRAS.len / 2, LETRAS.y + LETRAS.d / 2 + 0.3)) return false;
  for (const t of [TRAMPOLINES.redondo, TRAMPOLINES.verde]) if (Math.hypot(x - t.x, y - t.y) < t.R + 0.3 + rad) return false;
  const tr = TRAMPOLINES.cuadrado;
  if (inR(tr.x - tr.w / 2 - 0.3, tr.y - tr.d / 2 - 0.3, tr.x + tr.w / 2 + 0.3, tr.y + tr.d / 2 + 0.3)) return false;
  const tv = TRAMPOLINES.valla;
  if (inR(Math.min(tv[0], tv[2]) - 0.4, Math.min(tv[1], tv[3]), Math.max(tv[0], tv[2]) + 0.4, Math.max(tv[1], tv[3]))) return false;
  if (inR(GRADERIO.x0 - 0.3, GRADERIO.yBack, GRADERIO.x1 + 0.3, GRADERIO.yFront + 0.3)) return false;
  if (inR(PERGOLA.x - PERGOLA.w / 2 - 0.9, PERGOLA.y - PERGOLA.w / 2 - 0.9, PERGOLA.x + PERGOLA.w / 2 + 0.9, PERGOLA.y + PERGOLA.w / 2 + 0.9)) return false;
  if (inR(VENTAS.x0, VENTAS.y0, VENTAS.x1, VENTAS.y1)) return false;
  for (const [x0, y0, x1, y1] of BEDS) if (x > x0 - rad && x < x1 + rad && y > y0 - rad && y < y1 + rad) return false;
  const cx0 = casetaX0(CASETAS.n - 1) - 0.5;
  const cx1 = casetaX0(0) + CASETAS.w + 0.5;
  if (x > cx0 - rad && x < cx1 + rad && y > CASETAS.front - CASETAS.d - 0.6 - rad && y < CASETAS.front + 0.6 + rad) return false;
  if (x > TERRAZA_K.x - TERRAZA_K.half - 1 - rad && x < TERRAZA_K.x + TERRAZA_K.half + 1 + rad && y > TERRAZA_K.ys[3] - 2 - rad && y < TERRAZA_K.ys[0] + 2 + rad) return false;
  if (x > JARDIN_K.x0 - rad && x < JARDIN_K.x1 + rad && y > JARDIN_K.y0 - rad && y < JARDIN_K.y1 + rad) return false;
  if (x > PUESTO.x0 - 0.4 - rad && x < PUESTO.x1 + 0.4 + rad && y > PUESTO.y0 - rad && y < PUESTO.y1 + 0.4 + rad) return false;
  if (Math.hypot(x - CIRCLE.x, y - CIRCLE.y) < CIRCLE.r + 0.3 + rad) return false;
  if (x > GOAL.x - GOAL.d - 1 - rad && y > GOAL.y - GOAL.w / 2 - 0.5 - rad && y < GOAL.y + GOAL.w / 2 + 0.5 + rad) return false;
  return Math.hypot(x - KIOSK.x, y - KIOSK.y) > KIOSK.platR + rad;
}

/** x positions where the slope changes (the street profile is piecewise linear). */
export function profileXs(xa: number, xb: number, step = 0) {
  const xs = [xa, xb, ...SIDEWALK_PTS.map((p) => p[0]).filter((x) => x > xa + 1e-6 && x < xb - 1e-6)];
  if (step > 0) for (let x = xa + step; x < xb - 1e-6; x += step) xs.push(x);
  return [...new Set(xs.map((v) => Math.round(v * 1e5) / 1e5))].sort((a, b) => a - b);
}

/** Slab whose top follows the street profile (+lift), thick, across plan y in [y0, y1]. */
export function slab(put: Put, mat: string, xa: number, xb: number, y0: number, y1: number, lift: number, thick: number) {
  const xs = profileXs(xa, xb);
  const top = (x: number) => stZ(x) + lift;
  const s = new THREE.Shape();
  s.moveTo(xs[0], top(xs[0]) - thick);
  s.lineTo(xs[xs.length - 1], top(xs[xs.length - 1]) - thick);
  for (let i = xs.length - 1; i >= 0; i--) s.lineTo(xs[i], top(xs[i]));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.translate(0, 0, y0);
  put(mat, g);
}

export function box(x0: number, h0: number, y0: number, x1: number, h1: number, y1: number) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(h1 - h0), Math.abs(y1 - y0));
  g.translate((x0 + x1) / 2, (h0 + h1) / 2, (y0 + y1) / 2);
  return g;
}

/** Solid prism over a plan polygon [[x, y], …] (any winding), from h0 to h1. */
export function prismPlan(pts: number[][], h0: number, h1: number, holes: number[][][] = []) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false, curveSegments: 6 });
  // shape (x, y) -> plan (x, y); extrusion -> height (rotateX(+90°) sends z to -height)
  g.rotateX(Math.PI / 2);
  g.translate(0, h1, 0);
  return g;
}

/** Regular polygon in plan (vertices at rot + k·2π/n). */
export function ngon(cx: number, cy: number, r: number, n = 8, rot = Math.PI / 8) {
  const out: number[][] = [];
  for (let k = 0; k < n; k++) {
    const a = rot + (k * 2 * Math.PI) / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/** Annular sector in plan, solid from h0 to h1. */
export function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, h0: number, h1: number, seg = 4) {
  const pts: number[][] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + ((a1 - a0) * i) / seg;
    pts.push([cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]);
  }
  for (let i = seg; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / seg;
    pts.push([cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)]);
  }
  return prismPlan(pts, h0, h1);
}

/** Box-section member from a to b ([x, h, y]), w x d section. */
export function beam(a: number[], b: number[], w: number, d = w) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  const g = new THREE.BoxGeometry(w, Math.max(len, 1e-4), d);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** Round member from a to b, radius r0 at a and r1 at b. */
export function limb(a: number[], b: number[], r0: number, r1: number, seg = 7) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, Math.max(len, 1e-4), seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** Vertical cylinder / n-gon prism (vertices at plan angles thetaStart-based, see three). */
export function cyl(x: number, y: number, h0: number, h1: number, rTop: number, rBot: number, seg = 12, open = false, thetaStart = 0) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h1 - h0, seg, 1, open, thetaStart);
  g.translate(x, (h0 + h1) / 2, y);
  return g;
}

/**
 * Put that places a local object: local +x points along plan angle a (CCW from +x), local
 * build z (= local plan y) along a + 90°, origin at plan (x, y) and height h.
 */
export function placer(put: Put, x: number, y: number, h: number, a: number): Put {
  return (n, g) => {
    g.rotateY(-a);
    g.translate(x, h, y);
    put(n, g);
  };
}

/** Arch outline (rectangle + half circle) in a 2D frame (u across, v up). */
export function archShape(u0: number, u1: number, v0: number, spring: number) {
  const r = (u1 - u0) / 2;
  const s = new THREE.Shape();
  s.moveTo(u0, v0);
  s.lineTo(u1, v0);
  s.lineTo(u1, spring);
  s.absarc((u0 + u1) / 2, spring, r, 0, Math.PI, false);
  s.lineTo(u0, v0);
  return s;
}
export function archPath(u0: number, u1: number, v0: number, spring: number) {
  const r = (u1 - u0) / 2;
  const p = new THREE.Path();
  p.moveTo(u0, v0);
  p.lineTo(u1, v0);
  p.lineTo(u1, spring);
  p.absarc((u0 + u1) / 2, spring, r, 0, Math.PI, false);
  p.lineTo(u0, v0);
  return p;
}

/** Extrude a shape drawn in (x, height) along plan y from y0 to y1 (facades facing ±y). */
export function alongY(s: THREE.Shape, y0: number, y1: number) {
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, y0);
  return g;
}
/** Extrude a shape drawn in (−plan y, height) along plan x from x0 to x1 (facades facing ±x). */
export function alongX(s: THREE.Shape, x0: number, x1: number) {
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 14 });
  g.rotateY(Math.PI / 2);
  g.translate(x0, 0, 0);
  return g;
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(i: number, j: number) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** Smooth value noise in [0, 1]. */
export function noise2(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j);
  const b = hash2(i + 1, j);
  const c = hash2(i, j + 1);
  const d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, oct = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  let n = 0;
  for (let k = 0; k < oct; k++) {
    s += amp * noise2(x * f, y * f);
    n += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return s / n;
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Irregular foliage clump: smooth-shaded, flattened, noise-displaced icosahedron. */
export function clump(x: number, h: number, y: number, r: number, seed: number, flat = 0.72) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, 1);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const k = 0.78 + 0.44 * noise2(vx * 0.9 + seed * 3.1, vz * 0.9 + vy * 0.7 + seed);
    p.setXYZ(i, vx * k, vy * k * flat, vz * k);
  }
  g.computeVertexNormals();
  g.translate(x, h, y);
  return g;
}

/** Canvas texture (browser only). */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
