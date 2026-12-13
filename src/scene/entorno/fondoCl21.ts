import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { BASE_X1 } from "../../site";
import { cafeCuadrada, moto } from "./casetas.ts";
import { farol, palma } from "./mobiliario.ts";
import { CURB_UP, FONDO, FONDO_SPEC, L, PEATONAL, alongY, beam, box, canvasTexture, clump, cyl, parkZ, placer, rng, slab } from "./parqueKit.ts";
import { MATERA_MURALS } from "./filaTexturas.ts";

/**
 * (t73) Fila comercial del fondo de nuestra calle, sobre la Cl. 21 y de frente al parque, modelada
 * como arquitectura: vanos rehundidos con marco, alféizar y vidrio; losas en voladizo; balcones con
 * balaustres individuales; aleros con estructura de madera a la vista y letreros legibles (texturas
 * de canvas en filaTexturas.ts). De norte (esquina, eje de nuestra calle) a sur:
 *   E1 esquina COOPICREDITO · E2 arcoíris · E3 PLANEX / EL TRAPICHE · E4 SAZÓN CASERO VENUS ·
 *   E5 EL BALCÓN DE PIPE · E6 balcones azules (MERCA BARATO).
 * Marco local de cada edificio (placer con a = π/2): u ∈ [−len, 0] a lo largo de la fila (0 = extremo
 * norte = izquierda vista desde el parque), v = salida de la fachada hacia el parque (+v), h = cota.
 * Planta baja 3.5 m, pisos 3.0 m. Sin caras coplanares: los elementos sobresalen ≥ 2 cm.
 */

// materiales que otras piezas del parque usan (casetas, kiosco, carros, materas)
export function fondoMaterials(): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  return {
    pkRojoBal: std("#b3262a", 0.55),
    pkCarro1: std("#c9ccd1", 0.35, { metalness: 0.4 }),
    pkCarro2: std("#7d1d22", 0.35, { metalness: 0.4 }),
    pkTierraMatera: std("#4a3a2a", 1),
    // lámina de zinc ondulada pintada de rojo (techos de las casetas)
    pkLaminaRoja: new THREE.MeshStandardMaterial({
      roughness: 0.5,
      metalness: 0.2,
      map: canvasTexture(128, 32, (g) => {
        for (let x = 0; x < 128; x++) {
          const v = 0.72 + 0.28 * Math.cos((x / 128) * Math.PI * 2 * 8);
          g.fillStyle = "rgb(" + Math.floor(186 * v) + "," + Math.floor(48 * v) + "," + Math.floor(38 * v) + ")";
          g.fillRect(x, 0, 1, 32);
        }
      }),
    }),
  };
}
export const FONDO_MATERIALS = ["pkRojoBal", "pkCarro1", "pkCarro2", "pkTierraMatera", "pkLaminaRoja"];
export const FONDO_TILE: Record<string, number | [number, number]> = { pkLaminaRoja: [0.7, 0.7] };

// ---------------------------------------------------------------- utilidades del marco local
type Hole = [number, number, number, number]; // [u0, u1, h0, h1]
/** espesor del muro de fachada (profundidad de los vanos) */
const T = 0.25;
const GF = 3.5;
const FH = 3.0;

const B = (p: Put, m: string, u0: number, h0: number, v0: number, u1: number, h1: number, v1: number) => p(m, box(u0, h0, v0, u1, h1, v1));

/** Núcleo del edificio: de la fachada (cf) hacia atrás. */
function core(p: Put, m: string, u0: number, u1: number, h0: number, h1: number, cf: number, depth: number) {
  B(p, m, u0, h0, -depth, u1, h1, cf);
}

/** Muro de fachada con vanos: cubre [u0,u1]×[h0,h1] entre v0 y v1 salvo los huecos. */
function wallHoles(p: Put, m: string, u0: number, u1: number, h0: number, h1: number, holes: Hole[], v0 = -T, v1 = 0) {
  const xs = [u0, u1];
  for (const o of holes) xs.push(Math.min(u1, Math.max(u0, o[0])), Math.min(u1, Math.max(u0, o[1])));
  const us = [...new Set(xs.map((x) => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
  for (let i = 0; i < us.length - 1; i++) {
    const a = us[i];
    const b = us[i + 1];
    if (b - a < 1e-3) continue;
    const cov = holes.filter((o) => o[0] <= a + 1e-4 && o[1] >= b - 1e-4).sort((x, y) => x[2] - y[2]);
    let cur = h0;
    for (const o of cov) {
      if (o[2] > cur + 1e-4) B(p, m, a, cur, v0, b, Math.min(o[2], h1), v1);
      cur = Math.max(cur, o[3]);
    }
    if (h1 > cur + 1e-4) B(p, m, a, cur, v0, b, h1, v1);
  }
}

type WinOpt = { vf?: number; frame?: string; mull?: number; transom?: number; sill?: string | null; glass?: string; door?: boolean; fw?: number };
/** Ventana o puerta-ventana rehundida: vidrio al fondo del vano, marco con parteluces y alféizar. */
function win(p: Put, u0: number, u1: number, h0: number, h1: number, o: WinOpt = {}) {
  const vf = o.vf ?? 0;
  const fw = o.fw ?? 0.07;
  const fr = o.frame ?? "fMaderaOscura";
  const back = vf - T;
  B(p, o.glass ?? "fVidrio", u0, h0, back, u1, h1, back + 0.06);
  const fv0 = back + 0.04;
  const fv1 = back + 0.13;
  B(p, fr, u0, h0, fv0, u0 + fw, h1, fv1);
  B(p, fr, u1 - fw, h0, fv0, u1, h1, fv1);
  B(p, fr, u0 + fw, h1 - fw, fv0, u1 - fw, h1, fv1);
  B(p, fr, u0 + fw, h0, fv0, u1 - fw, h0 + fw, fv1);
  const n = o.mull ?? 1;
  for (let k = 1; k <= n; k++) {
    const u = u0 + ((u1 - u0) * k) / (n + 1);
    B(p, fr, u - fw * 0.45, h0 + fw, fv0 + 0.01, u + fw * 0.45, h1 - fw, fv1 - 0.01);
  }
  if (o.transom) B(p, fr, u0 + fw, o.transom - fw * 0.4, fv0 + 0.01, u1 - fw, o.transom + fw * 0.4, fv1 - 0.01);
  const sill = o.sill === undefined ? (o.door ? null : "fBlancoLosa") : o.sill;
  if (sill) B(p, sill, u0 - 0.06, h0 - 0.05, back + 0.03, u1 + 0.06, h0 + 0.03, vf + 0.06);
}

/** Losa en voladizo (borde blanco), su cara superior 2 cm sobre el nivel del piso. */
function losa(p: Put, u0: number, u1: number, h: number, proj: number, th = 0.2, m = "fBlancoLosa", vback = -T) {
  B(p, m, u0, h - th, vback, u1, h + 0.02, proj);
}

type RailOpt = { sp?: number; w?: number; hgt?: number; rail?: string; railW?: number; bottom?: boolean };
/**
 * Baranda de balaustres individuales a lo largo de u (axis "u", en v = c) o de v (axis "v", en u = c),
 * de a0 a a1, apoyada en h. mat puede variar por balaustre (arcoíris).
 */
function rail(p: Put, a0: number, a1: number, h: number, c: number, axis: "u" | "v", mat: string | ((i: number) => string), o: RailOpt = {}) {
  const sp = o.sp ?? 0.12;
  const w = o.w ?? 0.035;
  const hg = o.hgt ?? 1.0;
  const rw = o.railW ?? 0.07;
  const rm = o.rail ?? (typeof mat === "string" ? mat : "fBlancoLosa");
  const put = (m: string, x0: number, y0: number, x1: number, y1: number, hh0: number, hh1: number) =>
    axis === "u" ? B(p, m, x0, hh0, c + y0, x1, hh1, c + y1) : B(p, m, c + y0, hh0, x0, c + y1, hh1, x1);
  const lo = Math.min(a0, a1);
  const hi = Math.max(a0, a1);
  if (o.bottom !== false) put(rm, lo, -rw * 0.4, hi, rw * 0.4, h, h + 0.06);
  put(rm, lo, -rw / 2, hi, rw / 2, h + hg - 0.06, h + hg);
  const n = Math.max(1, Math.round((hi - lo) / sp));
  const step = (hi - lo) / n;
  for (let i = 0; i <= n; i++) {
    const a = lo + i * step;
    const m = typeof mat === "string" ? mat : mat(i);
    const ww = i === 0 || i === n ? w * 1.6 : w;
    const x0 = Math.max(lo, a - ww / 2);
    const x1 = Math.min(hi, a + ww / 2);
    put(m, x0, -ww / 2, x1, ww / 2, h + (o.bottom !== false ? 0.06 : 0), h + hg - 0.06);
  }
}

/** Plano de letrero sobre una fachada (frente +v). U invertida: el mundo se refleja en z. */
function plane(p: Put, m: string, u0: number, u1: number, h0: number, h1: number, v: number, uv: [number, number, number, number] = [0, 1, 0, 1], back = false) {
  const g = new THREE.PlaneGeometry(u1 - u0, h1 - h0);
  const a = g.getAttribute("uv");
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i);
    const y = a.getY(i);
    a.setXY(i, uv[0] + (back ? x : 1 - x) * (uv[1] - uv[0]), uv[2] + y * (uv[3] - uv[2]));
  }
  if (back) g.rotateY(Math.PI);
  g.translate((u0 + u1) / 2, (h0 + h1) / 2, v);
  g.userData.uvDone = true;
  p(m, g);
}
/** Franja con textura repetida (banderines) a lo largo de u. */
function strip(p: Put, m: string, u0: number, u1: number, h0: number, h1: number, v: number, rep: number) {
  plane(p, m, u0, u1, h0, h1, v, [0, (u1 - u0) / rep, 0, 1]);
}
/** Tabla/lámina inclinada entre dos aristas horizontales (hA,vA) → (hB,vB) en u0..u1. */
function tilt(p: Put, m: string, u0: number, u1: number, hA: number, vA: number, hB: number, vB: number, th = 0.03) {
  const uc = (u0 + u1) / 2;
  const g = new THREE.BoxGeometry(u1 - u0, Math.hypot(hB - hA, vB - vA), th);
  // eje y de la caja → dirección (0, hB−hA, vB−vA)
  const dir = new THREE.Vector3(0, hB - hA, vB - vA).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  g.translate(uc, (hA + hB) / 2, (vA + vB) / 2);
  p(m, g);
}
/** Ventana lateral (cara norte de la esquina, u = 0 hacia nuestra calle). */
function sideWin(p: Put, u: number, v0: number, v1: number, h0: number, h1: number) {
  B(p, "fVidrio", u, h0, v0, u + 0.03, h1, v1);
  B(p, "fMaderaOscura", u, h0, v0 - 0.07, u + 0.07, h1, v0);
  B(p, "fMaderaOscura", u, h0, v1, u + 0.07, h1, v1 + 0.07);
  B(p, "fMaderaOscura", u, h1, v0 - 0.07, u + 0.07, h1 + 0.07, v1 + 0.07);
  B(p, "fBlancoLosa", u, h0 - 0.06, v0 - 0.1, u + 0.1, h0, v1 + 0.1);
  B(p, "fMaderaOscura", u, h0, (v0 + v1) / 2 - 0.03, u + 0.06, h1, (v0 + v1) / 2 + 0.03);
}
/** Puerta metálica de lámina (persiana o batiente) con marco de aluminio. */
function metalDoor(p: Put, u0: number, u1: number, h0: number, h1: number, m = "fPersianaGris") {
  B(p, m, u0, h0, -T, u1, h1, -T + 0.05);
  B(p, "fAluminio", u0, h0, -T + 0.03, u0 + 0.06, h1, -T + 0.1);
  B(p, "fAluminio", u1 - 0.06, h0, -T + 0.03, u1, h1, -T + 0.1);
  B(p, "fAluminio", u0, h1 - 0.06, -T + 0.03, u1, h1, -T + 0.1);
}

const lv = (b: number, i: number) => (i === 0 ? b : b + GF + FH * (i - 1));

// ---------------------------------------------------------------- E1 esquina COOPICREDITO
function e1(p: Put, len: number, b: number) {
  const D = 12;
  const top = lv(b, 4);
  core(p, "fEstuco", -len, 0, b - 1.5, top, -T, D);
  // planta baja: vitrina y dos puertas metálicas
  const vit: Hole = [-7.4, -4.4, b + 0.45, b + 2.85];
  const d1: Hole = [-3.95, -2.35, b, b + 2.85];
  const d2: Hole = [-1.95, -0.45, b, b + 2.85];
  wallHoles(p, "fEstuco", -len, 0, b, lv(b, 1), [vit, d1, d2]);
  win(p, vit[0], vit[1], vit[2], vit[3], { frame: "fAluminio", mull: 2, fw: 0.06 });
  B(p, "fInterior", vit[0] + 0.1, vit[2] + 0.05, -T - 0.0, vit[1] - 0.1, vit[2] + 0.6, -T + 0.065); // mostrador tras el vidrio
  metalDoor(p, d1[0], d1[1], d1[2], d1[3]);
  metalDoor(p, d2[0], d2[1], d2[2], d2[3]);
  B(p, "pkGris", vit[0] - 0.12, b - 0.1, 0, vit[1] + 0.12, b + 0.4, 0.03);
  // pisos 2–4: puertas-ventana de madera oscura y balcones corridos con antepecho de tablas
  for (let i = 1; i <= 3; i++) {
    const h = lv(b, i);
    const holes: Hole[] = [-6.9, -4.6, -2.3].map((c) => [c - 0.65, c + 0.65, h, h + 2.35] as Hole);
    wallHoles(p, "fEstuco", -len, 0, h, lv(b, i + 1), holes);
    for (const o of holes) win(p, o[0], o[1], o[2], o[3], { door: true, mull: 1, transom: h + 1.95 });
    // ménsulas de madera bajo la losa
    for (const u of [-7.7, -5.75, -3.45, -1.15]) B(p, "fMaderaOscura", u - 0.06, h - 0.5, 0, u + 0.06, h - 0.18, 0.75);
    losa(p, -len + 0.01, -0.86, h, 1.0, 0.18);
    // antepecho cerrado de tablas horizontales con pasamanos (frente y costados)
    B(p, "fTablas", -len + 0.08, h + 0.02, 0.9, -0.92, h + 0.98, 0.95);
    B(p, "fTablas", -len + 0.08, h + 0.02, 0.0, -len + 0.13, h + 0.98, 0.9);
    B(p, "fTablas", -0.97, h + 0.02, 0.0, -0.92, h + 0.98, 0.9);
    B(p, "fMaderaOscura", -len + 0.05, h + 0.98, 0.86, -0.89, h + 1.05, 0.99);
    for (const u of [-len + 0.08, -5.75, -3.45, -0.97]) B(p, "fMaderaOscura", u, h + 0.02, 0.86, u + 0.06, h + 0.98, 0.99);
  }
  // cornisa, antepecho de azotea y remate
  losa(p, -len, 0, top, 0.35, 0.28);
  B(p, "fEstuco", -len, top + 0.02, -0.2, 0, top + 0.55, 0.15);
  B(p, "fBlancoLosa", -len - 0.02, top + 0.55, -0.26, 0.02, top + 0.6, 0.21);
  // letrero vertical angosto en la arista de la esquina
  const s0 = lv(b, 1) + 1.6;
  B(p, "fAluminio", -0.8, s0 - 0.06, 0, -0.08, s0 + 5.46, 0.05);
  plane(p, "sCoopicredito", -0.77, -0.11, s0, s0 + 5.4, 0.075);
  // cara norte (hacia nuestra calle): ventanas
  for (let i = 1; i <= 3; i++) {
    const h = lv(b, i);
    sideWin(p, 0, -3.4, -2.2, h + 0.9, h + 2.3);
    sideWin(p, 0, -7.2, -6.0, h + 0.9, h + 2.3);
    B(p, "fBlancoLosa", 0, h - 0.18, -D, 0.05, h + 0.02, 0); // línea de losa
  }
}

// ---------------------------------------------------------------- E2 arcoíris
function e2(p: Put, len: number, b: number) {
  const D = 11;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const RT = b + 13.3; // remate del volumen de la terraza
  core(p, "fEstuco", -len, 0, b - 1.5, L2, -T, D);
  core(p, "fEstuco", -len, 0, L2, L3, -1.45, D);
  core(p, "fEstuco", -len, 0, L3, RT, -3.25, D);
  // planta baja: persiana metálica azul y entrada entre columnas a franjas de colores
  const sh: Hole = [-6.2, -3.2, b, b + 2.9];
  const en: Hole = [-2.45, -0.75, b, b + 2.7];
  wallHoles(p, "fEstuco", -len, 0, b, L1, [sh, en]);
  B(p, "fPersianaAzul", sh[0], sh[2], -T, sh[1], sh[3], -T + 0.06);
  B(p, "fPersianaAzul", sh[0] - 0.1, sh[3] + 0.04, 0, sh[1] + 0.1, sh[3] + 0.3, 0.2);
  for (const u of [sh[0] - 0.04, sh[1] - 0.04]) B(p, "fAluminio", u, b, -T + 0.04, u + 0.08, sh[3], -T + 0.12);
  win(p, en[0], en[1], en[2], en[3], { door: true, frame: "fAluminio", mull: 1, transom: b + 2.2, fw: 0.06 });
  for (const u of [-2.6, -0.6]) B(p, "fFranjas", u - 0.16, b, 0.02, u + 0.16, L1 - 0.2, 0.34);
  // piso 2: balcón en voladizo con balaustres de colores y franja de banderines bajo la losa
  losa(p, -len + 0.01, -0.01, L1, 1.1, 0.22);
  strip(p, "fBanderines", -len + 0.01, -0.01, L1 - 0.2, L1 - 0.02, 1.106, 1.2);
  const arco = (i: number) => "fArco" + (i % 6);
  rail(p, -len + 0.12, -0.12, L1 + 0.02, 1.02, "u", arco, { sp: 0.12, w: 0.04, rail: "fBlancoLosa" });
  rail(p, 0.08, 0.96, L1 + 0.02, -len + 0.12, "v", arco, { sp: 0.12, w: 0.04, rail: "fBlancoLosa" });
  rail(p, 0.08, 0.96, L1 + 0.02, -0.12, "v", arco, { sp: 0.12, w: 0.04, rail: "fBlancoLosa" });
  const p2: Hole[] = [[-5.7, -4.1, L1, L1 + 2.35], [-2.7, -1.1, L1, L1 + 2.35]];
  wallHoles(p, "fEstuco", -len, 0, L1, L2, p2);
  for (const o of p2) win(p, o[0], o[1], o[2], o[3], { door: true, mull: 1, transom: L1 + 1.95 });
  // piso 3: muro blanco, franja de banderines en el borde de la losa, balcón rehundido
  losa(p, -len + 0.01, -0.01, L2, 0.16, 0.24, "fBlancoLosa", -1.45);
  strip(p, "fBanderines", -len + 0.01, -0.01, L2 - 0.21, L2 - 0.03, 0.166, 1.2);
  const rc: Hole = [-4.9, -1.4, L2, L2 + 2.6];
  wallHoles(p, "fEstuco", -len, 0, L2, L3, [rc, [-6.1, -5.25, L2 + 0.9, L2 + 2.2]], -1.45, 0);
  win(p, -6.1, -5.25, L2 + 0.9, L2 + 2.2, { mull: 0 });
  const dr: Hole = [-4.15, -2.15, L2, L2 + 2.35];
  wallHoles(p, "fEstuco", rc[0], rc[1], L2, rc[3], [dr], -1.45, -1.2);
  win(p, dr[0], dr[1], dr[2], dr[3], { vf: -1.2, door: true, mull: 1, transom: L2 + 1.95 });
  B(p, "fEstuco", rc[0], L2 + 0.02, -0.16, rc[1], L2 + 0.95, -0.01);
  for (let i = 0; i < 6; i++) {
    const a = rc[0] + ((rc[1] - rc[0]) * i) / 6;
    B(p, "fArco" + i, a, L2 + 0.95, -0.18, a + (rc[1] - rc[0]) / 6, L2 + 1.03, 0.01);
  }
  // piso 4: terraza con antepecho, volumen retirado y gran pérgola de listones en voladizo
  losa(p, -len + 0.01, -0.01, L3, 0.16, 0.24, "fBlancoLosa", -3.25);
  B(p, "fTerracota", -len + 0.02, L3 + 0.02, -3.25, -0.02, L3 + 0.05, -0.2);
  B(p, "fEstuco", -len + 0.01, L3 + 0.02, -0.2, -0.01, L3 + 1.05, 0);
  B(p, "fBlancoLosa", -len, L3 + 1.05, -0.24, 0, L3 + 1.1, 0.04);
  const td: Hole = [-5.6, -1.0, L3 + 0.05, L3 + 2.45];
  wallHoles(p, "fEstuco", -len, 0, L3, RT, [td], -3.25, -3.0);
  win(p, td[0], td[1], td[2], td[3], { vf: -3.0, door: true, mull: 2, frame: "fAluminio", fw: 0.06 });
  B(p, "fEstuco", -len, RT, -D, 0, RT + 0.5, -D + 0.2);
  B(p, "fEstuco", -len, RT, -3.45, 0, RT + 0.55, -3.25);
  for (let k = 0; k <= 9; k++) {
    const u = -len + 0.12 + ((len - 0.24) * k) / 9;
    B(p, "fMaderaPergola", u - 0.05, RT - 0.42, -3.45, u + 0.05, RT - 0.2, 1.45);
  }
  for (let v = -3.1; v <= 1.4; v += 0.2) B(p, "fMaderaPergola", -len - 0.08, RT - 0.2, v - 0.035, 0.0, RT - 0.14, v + 0.035);
  B(p, "fMaderaPergola", -len - 0.08, RT - 0.5, 1.37, 0.0, RT - 0.2, 1.47); // viga de borde
  // toldo oscuro inclinado a la izquierda
  tilt(p, "fToldoOscuro", -2.4, -0.15, L3 + 2.75, -3.0, L3 + 2.0, -0.6, 0.03);
  for (const u of [-2.35, -0.2]) p("fAluminio", beam([u, L3 + 2.0, -0.6], [u, L3 + 1.05, -0.6], 0.04));
  // antena parabólica sobre el volumen
  const dish = new THREE.SphereGeometry(0.42, 16, 6, 0, Math.PI * 2, 0, 0.75);
  dish.rotateX(-Math.PI / 2 - 0.5);
  dish.translate(-5.4, RT + 1.05, -5.5);
  p("fParabolica", dish);
  p("fAluminio", cyl(-5.4, -5.7, RT, RT + 0.95, 0.03, 0.03, 6));
  p("fAluminio", beam([-5.4, RT + 1.05, -5.5], [-5.4, RT + 1.25, -4.95], 0.025));
}

// ---------------------------------------------------------------- E3 PLANEX / EL TRAPICHE
function e3(p: Put, len: number, b: number) {
  const D = 12;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const R = b + 12.1; // cumbrera del frontón
  core(p, "fEstuco", -len, 0, b - 1.5, L1, -T, D);
  core(p, "fEstuco", -len, 0, L1, L2, -1.85, D);
  core(p, "fEstuco", -len, 0, L2, L3, -T, D);
  // planta baja: ladrillo a la vista, puerta ancha, banda de madera EL TRAPICHE y cajero
  const dr: Hole = [-5.0, -1.7, b, b + 2.72];
  const atm: Hole = [-6.55, -5.75, b + 0.88, b + 2.32];
  wallHoles(p, "fLadrillo", -len, 0, b, L1, [dr, atm]);
  win(p, dr[0], dr[1], dr[2], dr[3], { door: true, mull: 1, transom: b + 2.15, frame: "fMaderaOscura" });
  B(p, "fMaderaOscura", dr[0] + 0.07, b + 0.07, -T + 0.04, dr[1] - 0.07, b + 0.95, -T + 0.1); // zócalo de las hojas
  B(p, "fAluminio", atm[0], atm[2], -T, atm[1], atm[3], -T + 0.12);
  plane(p, "sCajero", atm[0] + 0.05, atm[1] - 0.05, atm[2] + 0.04, atm[3] - 0.04, -T + 0.145);
  B(p, "fMaderaOscura", -5.0, b + 2.76, 0, -1.7, b + 3.28, 0.07);
  plane(p, "sTrapiche", -4.95, -1.75, b + 2.78, b + 3.26, 0.095);
  // piso 2: terraza rehundida con baranda de barras negras, techo oscuro y pendones
  losa(p, -len + 0.01, -0.01, L1, 0.16, 0.22);
  B(p, "fTerracota", -len + 0.35, L1 + 0.02, -1.85, -0.35, L1 + 0.04, -T);
  B(p, "fEstuco", -len, L1, -1.85, -len + 0.35, L2, 0);
  B(p, "fEstuco", -0.35, L1, -1.85, 0, L2, 0);
  const bk: Hole[] = [[-5.6, -3.9, L1 + 0.02, L1 + 2.3], [-3.2, -1.3, L1 + 0.9, L1 + 2.3]];
  wallHoles(p, "fEstuco", -len + 0.35, -0.35, L1, L2, bk, -1.85, -1.6);
  win(p, bk[0][0], bk[0][1], bk[0][2], bk[0][3], { vf: -1.6, door: true, mull: 1 });
  win(p, bk[1][0], bk[1][1], bk[1][2], bk[1][3], { vf: -1.6, mull: 1 });
  losa(p, -len + 0.01, -0.01, L2, 0.16, 0.22, "fBlancoLosa", -1.85);
  B(p, "fInterior", -len + 0.35, L2 - 0.26, -1.6, -0.35, L2 - 0.22, -0.01);
  rail(p, -len + 0.35, -0.35, L1 + 0.04, -0.06, "u", "fNegro", { sp: 0.11, w: 0.025, railW: 0.045 });
  // pendón vertical PLANEX (izquierda) y pasacalle CASCADAS (derecha)
  B(p, "fNegro", -1.5, L1 + 2.66, 0.02, -0.45, L1 + 2.7, 0.08);
  plane(p, "sPlanex", -1.4, -0.55, L1 + 0.12, L1 + 2.66, 0.06);
  plane(p, "sCascadas", -6.55, -3.95, L1 + 0.08, L1 + 1.22, 0.02);
  // piso 3: muro blanco con ventana de marco de madera y balcón con baranda negra
  const w3: Hole = [-5.7, -4.1, L2 + 0.9, L2 + 2.3];
  const b3: Hole = [-2.9, -1.0, L2 + 0.02, L2 + 2.35];
  wallHoles(p, "fEstuco", -len, 0, L2, L3, [w3, b3]);
  win(p, w3[0], w3[1], w3[2], w3[3], { mull: 1 });
  win(p, b3[0], b3[1], b3[2], b3[3], { door: true, mull: 1, transom: L2 + 1.95 });
  B(p, "fBlancoLosa", -3.2, L2 - 0.12, 0, -0.7, L2 + 0.05, 0.68);
  rail(p, -3.15, -0.75, L2 + 0.05, 0.62, "u", "fNegro", { sp: 0.11, w: 0.025, railW: 0.045 });
  rail(p, 0.02, 0.6, L2 + 0.05, -3.15, "v", "fNegro", { sp: 0.11, w: 0.025, railW: 0.045 });
  rail(p, 0.02, 0.6, L2 + 0.05, -0.75, "v", "fNegro", { sp: 0.11, w: 0.025, railW: 0.045 });
  // frontón con estructura de madera a la vista y alero amplio de teja
  const cu = -len / 2;
  const half = len / 2;
  const s = (R - L3) / half;
  const hAt = (u: number) => R - Math.abs(u - cu) * s;
  const tri = new THREE.Shape([new THREE.Vector2(-len, L3), new THREE.Vector2(0, L3), new THREE.Vector2(cu, R - 0.06)]);
  p("fEstuco", alongY(tri, -D, -0.02));
  const ov = 0.6;
  for (const sg of [-1, 1]) {
    const ue = cu + sg * (half + ov);
    const sh = new THREE.Shape([
      new THREE.Vector2(ue, hAt(ue)),
      new THREE.Vector2(cu, R),
      new THREE.Vector2(cu, R + 0.14),
      new THREE.Vector2(ue, hAt(ue) + 0.14),
    ]);
    p("pkTeja", alongY(sh, -D - 0.3, 1.0));
    const ed = new THREE.Shape([
      new THREE.Vector2(ue, hAt(ue) - 0.1),
      new THREE.Vector2(cu, R - 0.1),
      new THREE.Vector2(cu, R + 0.2),
      new THREE.Vector2(ue, hAt(ue) + 0.2),
    ]);
    p("fTejaBorde", alongY(ed, 1.0, 1.08));
    // par (rafter) delantero bajo la teja y tornapunta desde el pendolón
    p("fMaderaCrema", beam([ue + sg * -0.05, hAt(ue) - 0.12, 0.14], [cu, R - 0.12, 0.14], 0.18, 0.16));
    const um = cu + sg * half * 0.55;
    p("fMaderaCrema", beam([cu + sg * 0.08, L3 + 0.3, 0.14], [um, hAt(um) - 0.2, 0.14], 0.12, 0.12));
    // correas (vigas) a la vista bajo el alero
    for (const f of [0.3, 0.62, 0.95]) {
      const u = cu + sg * (half + ov) * f;
      B(p, "fMaderaCrema", u - 0.06, hAt(u) - 0.2, -0.3, u + 0.06, hAt(u) - 0.02, 0.95);
    }
  }
  B(p, "fMaderaCrema", -len - 0.35, L3 - 0.08, 0.03, 0.35, L3 + 0.2, 0.25); // tirante
  B(p, "fMaderaCrema", cu - 0.09, L3 + 0.2, 0.05, cu + 0.09, R - 0.2, 0.23); // pendolón
}

// ---------------------------------------------------------------- E4 SAZÓN CASERO VENUS
function e4(p: Put, len: number, b: number) {
  const D = 11;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const L4 = lv(b, 4);
  const L5 = lv(b, 5);
  core(p, "fEstucoArena", -len, 0, b - 1.5, L2, -T, D);
  core(p, "fEstucoArena", -len, 0, L2, L3, -2.45, D);
  core(p, "fEstucoArena", -len, 0, L3, L5, -T, D);
  // planta baja: entrada del restaurante, vidriera, letrero flecha y franja FLOTA GRANADA
  const wn: Hole = [-5.0, -3.0, b + 0.6, b + 1.85];
  const en: Hole = [-2.4, -0.6, b, b + 2.15];
  wallHoles(p, "fEstuco", -len, 0, b, L1, [wn, en]);
  win(p, wn[0], wn[1], wn[2], wn[3], { frame: "fAluminio", mull: 1, fw: 0.06 });
  win(p, en[0], en[1], en[2], en[3], { door: true, frame: "fAluminio", mull: 1, fw: 0.06 });
  B(p, "fBlancoLosa", -5.25, b + 1.93, 0, -2.75, b + 2.2, 0.04);
  plane(p, "sFlota", -5.22, -2.78, b + 1.95, b + 2.18, 0.065);
  plane(p, "sCastors", -0.56, -0.08, b + 1.55, b + 1.73, 0.03);
  const ar = new THREE.Shape([
    new THREE.Vector2(-5.45, b + 2.86),
    new THREE.Vector2(-5.0, b + 3.52),
    new THREE.Vector2(-0.55, b + 3.52),
    new THREE.Vector2(-0.1, b + 2.86),
    new THREE.Vector2(-0.55, b + 2.2),
    new THREE.Vector2(-5.0, b + 2.2),
  ]);
  p("fToldoOscuro", alongY(ar, 0.26, 0.32));
  plane(p, "sVenus", -5.0, -0.55, b + 2.24, b + 3.48, 0.345);
  for (const u of [-4.2, -1.3]) B(p, "fNegro", u - 0.03, b + 2.6, 0, u + 0.03, b + 2.66, 0.27);
  // banda de laja en la losa del piso 2 y piso 2 con ventana
  B(p, "fLaja", -len + 0.005, L1 - 0.3, -T, -0.005, L1 + 0.3, 0.06);
  const w2: Hole = [-4.3, -1.2, L1 + 0.85, L1 + 2.45];
  wallHoles(p, "fEstucoArena", -len, 0, L1, L2, [w2]);
  win(p, w2[0], w2[1], w2[2], w2[3], { mull: 2, frame: "fMaderaOscura" });
  // piso 3: terraza-bar rehundida con alero verde, techo de madera, ventilador y cuadros
  B(p, "fLaja", -len + 0.005, L2 - 0.3, -2.45, -0.005, L2 + 0.02, 0.06);
  B(p, "fTerracota", -len + 0.3, L2 + 0.02, -2.45, -0.3, L2 + 0.05, -0.2);
  B(p, "fLaja", -len + 0.3, L2 + 0.02, -0.2, -0.3, L2 + 1.0, 0.06);
  B(p, "fBlancoLosa", -len + 0.3, L2 + 1.0, -0.24, -0.3, L2 + 1.05, 0.09);
  plane(p, "sFotosPlatos", -4.85, -1.25, L2 + 0.42, L2 + 0.87, 0.065);
  plane(p, "sSaborM", -1.13, -0.38, L2 + 0.2, L2 + 0.95, 0.07);
  B(p, "fEstucoArena", -len, L2, -2.45, -len + 0.3, L3, 0);
  B(p, "fEstucoArena", -0.3, L2, -2.45, 0, L3, 0);
  const bd: Hole = [-3.4, -1.6, L2 + 0.05, L2 + 2.35];
  wallHoles(p, "fEstucoArena", -len + 0.3, -0.3, L2, L3, [bd], -2.45, -2.2);
  win(p, bd[0], bd[1], bd[2], bd[3], { vf: -2.2, door: true, mull: 1, frame: "fMaderaOscura" });
  for (let k = 0; k < 3; k++) {
    const u0 = -5.0 + k * 0.55;
    if (k === 2) continue;
    B(p, "fMaderaOscura", u0, L2 + 1.15, -2.2, u0 + 0.48, L2 + 1.55, -2.18);
    plane(p, "sFotosPlatos", u0 + 0.03, u0 + 0.45, L2 + 1.18, L2 + 1.52, -2.155, [k / 4, (k + 1) / 4, 0, 1]);
  }
  B(p, "fMaderaOscura", -0.95, L2 + 1.15, -2.2, -0.45, L2 + 1.55, -2.18);
  plane(p, "sFotosPlatos", -0.92, -0.48, L2 + 1.18, L2 + 1.52, -2.155, [0.5, 0.75, 0, 1]);
  B(p, "fLaja", -len + 0.005, L3 - 0.24, -2.45, -0.005, L3 + 0.3, 0.06);
  B(p, "fMaderaOscura", -len + 0.3, L3 - 0.3, -2.2, -0.3, L3 - 0.24, -0.02);
  p("fNegro", cyl(-2.75, -1.2, L3 - 0.55, L3 - 0.3, 0.015, 0.015, 6));
  p("fNegro", cyl(-2.75, -1.2, L3 - 0.62, L3 - 0.54, 0.09, 0.09, 10));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.3;
    p("fMaderaOscura", beam([-2.75, L3 - 0.58, -1.2], [-2.75 + Math.cos(a) * 0.6, L3 - 0.58, -1.2 + Math.sin(a) * 0.6], 0.12, 0.012));
  }
  tilt(p, "fToldoVerde", -len + 0.3, -0.3, L3 - 0.26, 0.07, L3 - 0.72, 0.85, 0.03);
  B(p, "fToldoVerde", -len + 0.3, L3 - 0.95, 0.84, -0.3, L3 - 0.7, 0.87);
  // pisos 4–5: estuco arena, ventanal oscuro con apliques negros, bandas de laja
  for (const h of [L3, L4]) {
    const o: Hole = [-4.6, -0.9, h + 0.55, h + 2.5];
    wallHoles(p, "fEstucoArena", -len, 0, h, h + FH, [o]);
    win(p, o[0], o[1], o[2], o[3], { mull: 2, frame: "fNegro", fw: 0.08 });
    for (const u of [-5.0, -0.5]) {
      B(p, "fNegro", u - 0.07, h + 1.75, 0, u + 0.07, h + 2.08, 0.16);
      B(p, "fLampara", u - 0.05, h + 1.69, 0.03, u + 0.05, h + 1.75, 0.14);
    }
  }
  B(p, "fLaja", -len + 0.005, L4 - 0.25, -T, -0.005, L4 + 0.25, 0.06);
  B(p, "fLaja", -len, L5 - 0.3, -0.25, 0, L5 + 0.85, 0.06);
  B(p, "fBlancoLosa", -len - 0.02, L5 + 0.85, -0.3, 0.02, L5 + 0.9, 0.1);
}

// ---------------------------------------------------------------- E5 EL BALCÓN DE PIPE
function e5(p: Put, len: number, b: number) {
  const D = 11;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const RT = b + 13.1;
  core(p, "fEstuco", -len, 0, b - 1.5, L2, -T, D);
  core(p, "fEstuco", -len, 0, L2, L3, -2.05, D);
  core(p, "fEstuco", -len, 0, L3, RT, -3.25, D);
  // planta baja: RESTAURANTE RAÍCES y entrada
  const wn: Hole = [-5.9, -1.9, b + 0.5, b + 2.2];
  const en: Hole = [-1.5, -0.45, b, b + 2.2];
  wallHoles(p, "fEstuco", -len, 0, b, L1, [wn, en]);
  win(p, wn[0], wn[1], wn[2], wn[3], { frame: "fAluminio", mull: 2, fw: 0.06 });
  win(p, en[0], en[1], en[2], en[3], { door: true, frame: "fAluminio", mull: 0, fw: 0.06 });
  plane(p, "sRaices", -5.62, -2.18, b + 2.3, b + 2.84, 0.04);
  // antepecho del piso 2: letrero lima RESTAURANTE «2° Piso»; debajo letrero blanco con logo
  losa(p, -len + 0.01, -0.01, L1, 0.12, 0.2);
  plane(p, "sRestBlanco", -5.25, -1.25, L1 - 0.6, L1 - 0.1, 0.16);
  for (const u of [-4.8, -1.7]) B(p, "fNegro", u - 0.03, L1 - 0.4, 0.12, u + 0.03, L1 - 0.3, 0.155);
  const band: Hole = [-6.2, -0.3, L1 + 1.18, L2 - 0.25];
  wallHoles(p, "fEstuco", -len, 0, L1, L2, [band]);
  win(p, band[0], band[1], band[2], band[3], { mull: 4, frame: "fAluminio", fw: 0.06 });
  B(p, "fBlancoLosa", -len + 0.08, L1 + 0.02, 0.12, -0.08, L1 + 1.22, 0.16);
  plane(p, "sRestLima", -6.26, -0.24, L1 + 0.0, L1 + 1.32, 0.185);
  // piso 3: balcón abierto con vigas de madera naranja a la vista, lámparas colgantes y letrero
  losa(p, -len + 0.01, -0.01, L2, 0.12, 0.2, "fBlancoLosa", -2.05);
  B(p, "fTerracota", -len + 0.3, L2 + 0.02, -2.05, -0.3, L2 + 0.04, -0.02);
  B(p, "fEstuco", -len, L2, -2.05, -len + 0.3, L3, 0);
  B(p, "fEstuco", -0.3, L2, -2.05, 0, L3, 0);
  const dr: Hole = [-4.4, -2.0, L2 + 0.04, L2 + 2.3];
  wallHoles(p, "fEstuco", -len + 0.3, -0.3, L2, L3, [dr], -2.05, -1.8);
  win(p, dr[0], dr[1], dr[2], dr[3], { vf: -1.8, door: true, mull: 1, frame: "fMaderaNaranja" });
  losa(p, -len + 0.01, -0.01, L3, 0.12, 0.2, "fBlancoLosa", -2.05);
  for (let u = -len + 0.55; u < -0.4; u += 0.55) B(p, "fMaderaNaranja", u - 0.06, L3 - 0.44, -1.8, u + 0.06, L3 - 0.2, -0.22);
  B(p, "fMaderaNaranja", -len + 0.3, L3 - 0.74, -0.22, -0.3, L3 - 0.2, 0.04);
  plane(p, "sPipeBar", -5.25, -1.25, L3 - 0.72, L3 - 0.22, 0.065);
  for (const u of [-5.0, -3.25, -1.5]) {
    p("fNegro", cyl(u, -1.0, L3 - 1.0, L3 - 0.44, 0.008, 0.008, 4));
    p("fLampara", cyl(u, -1.0, L3 - 1.18, L3 - 1.0, 0.03, 0.16, 12));
  }
  rail(p, -len + 0.3, -0.3, L2 + 0.04, -0.08, "u", "fNegro", { sp: 0.12, w: 0.025, rail: "fMaderaNaranja", railW: 0.08 });
  // piso 4: terraza con balaustres blancos bajo cubierta de lámina traslúcida sobre columnas
  B(p, "fTerracota", -len + 0.02, L3 + 0.0, -3.25, -0.02, L3 + 0.05, 0.1);
  const cols = [-len + 0.2, -len / 2, -0.2];
  const hL = (v: number) => b + 12.55 + ((v + 3.25) / 4.0) * (12.2 - 12.55);
  for (const u of cols) B(p, "fBlancoLosa", u - 0.11, L3 + 0.05, -0.11, u + 0.11, hL(0) - 0.2, 0.11);
  for (let k = 0; k < cols.length - 1; k++)
    rail(p, cols[k] + 0.11, cols[k + 1] - 0.11, L3 + 0.05, 0, "u", "fBlancoLosa", { sp: 0.15, w: 0.06, railW: 0.11 });
  B(p, "fBlancoLosa", -len, hL(0) - 0.2, -0.13, 0, hL(0) - 0.02, 0.13);
  for (const v of [-2.2, -1.1]) B(p, "fAluminio", -len, hL(v) - 0.1, v - 0.03, 0, hL(v) - 0.02, v + 0.03);
  tilt(p, "fLamina", -len - 0.05, 0.05, b + 12.55, -3.25, b + 12.2, 0.75, 0.02);
  const td: Hole = [-4.8, -1.6, L3 + 0.05, L3 + 2.4];
  wallHoles(p, "fEstuco", -len, 0, L3, RT, [td], -3.25, -3.0);
  win(p, td[0], td[1], td[2], td[3], { vf: -3.0, door: true, mull: 1, frame: "fAluminio", fw: 0.06 });
  B(p, "fEstuco", -len, RT, -3.45, 0, RT + 0.55, -3.0);
  B(p, "fBlancoLosa", -len - 0.02, RT + 0.55, -3.5, 0.02, RT + 0.6, -2.95);
}

// ---------------------------------------------------------------- E6 balcones azules
function e6(p: Put, len: number, b: number) {
  const D = 12;
  const L5 = lv(b, 5);
  core(p, "fEstuco", -len, 0, b - 1.5, L5, -T, D);
  const sh: Hole = [-7.4, -0.6, b, b + 2.35];
  wallHoles(p, "fEstuco", -len, 0, b, lv(b, 1), [sh]);
  win(p, sh[0], sh[1], sh[2], sh[3], { door: true, frame: "fAluminio", mull: 3, fw: 0.07 });
  B(p, "fPersianaGris", sh[0] + 0.07, sh[3] - 0.65, -T + 0.07, sh[1] - 0.07, sh[3] - 0.07, -T + 0.12); // persiana a medio subir
  B(p, "fBlancoLosa", -6.1, b + 2.4, 0, -1.9, b + 3.1, 0.04);
  plane(p, "sMerca", -6.03, -1.97, b + 2.44, b + 3.07, 0.07);
  for (let i = 1; i <= 4; i++) {
    const h = lv(b, i);
    const holes: Hole[] = [-6.6, -4.0, -1.4].map((c) => [c - 0.7, c + 0.7, h, h + 2.35] as Hole);
    wallHoles(p, "fEstuco", -len, 0, h, h + FH, holes);
    for (const o of holes) win(p, o[0], o[1], o[2], o[3], { door: true, frame: "fAluminio", mull: 1, fw: 0.06 });
    losa(p, -len + 0.01, -0.01, h, 1.05, 0.26);
    // antepecho de vidrio azul brillante entre parales de aluminio
    const posts = [-len + 0.06, -6.0, -4.0, -2.0, -0.06];
    for (const u of posts) B(p, "fAluminio", u - 0.03, h + 0.02, 0.92, u + 0.03, h + 1.05, 0.99);
    for (let k = 0; k < posts.length - 1; k++) B(p, "fVidrioAzul", posts[k] + 0.03, h + 0.1, 0.94, posts[k + 1] - 0.03, h + 0.99, 0.965);
    B(p, "fAluminio", -len + 0.03, h + 0.99, 0.91, -0.03, h + 1.06, 1.0);
    for (const u of [-len + 0.06, -0.06]) B(p, "fVidrioAzul", u - 0.012, h + 0.1, 0.02, u + 0.012, h + 0.99, 0.92);
  }
  losa(p, -len, 0, L5, 0.35, 0.3);
  B(p, "fTerracota", -len, L5 + 0.02, -0.25, 0, L5 + 1.0, 0.2);
  B(p, "fTerracota", -len - 0.03, L5 + 1.0, -0.3, 0.03, L5 + 1.08, 0.26);
}

const BUILDERS = [e1, e2, e3, e4, e5, e6];

function edificiosFondo(put0: Put) {
  const b = parkZ(PEATONAL.rowX) + 0.05;
  let y = FONDO.y0;
  FONDO_SPEC.forEach((e, i) => {
    BUILDERS[i](placer(put0, PEATONAL.rowX, y, 0, Math.PI / 2), e.len, b);
    y -= e.len;
  });
}

// ---------------------------------------------------------------- zona peatonal delante de la fila
/** Sombrilla cuadrada grande (3 m) con mástil de madera, mesa de madera y cuatro sillas. */
function sombrilla(put: Put, x: number, y: number, h: number, verde: boolean, seed: number) {
  const r = rng(seed);
  put("pkGris", box(x - 0.25, h, y - 0.25, x + 0.25, h + 0.12, y + 0.25));
  put("pkMaderaClara", cyl(x, y, h + 0.12, h + 2.75, 0.045, 0.055, 8));
  const tela = verde ? "fSombVerde" : "fSombBlanca";
  const c = new THREE.ConeGeometry(1.5 * Math.SQRT2, 0.5, 4, 1, true);
  c.rotateY(Math.PI / 4);
  c.translate(x, h + 2.68, y);
  put(tela, c);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (dx) put(tela, box(x + dx * 1.49 - 0.01, h + 2.3, y - 1.5, x + dx * 1.49 + 0.01, h + 2.43, y + 1.5));
    else put(tela, box(x - 1.5, h + 2.3, y + dy * 1.49 - 0.01, x + 1.5, h + 2.43, y + dy * 1.49 + 0.01));
  }
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
    put("pkMaderaClara", beam([x, h + 2.2, y], [x + dx * 1.45, h + 2.42, y + dy * 1.45], 0.03));
  put("pkMaderaClara", cyl(x, y, h + 2.85, h + 2.95, 0.06, 0.06, 8));
  // mesa
  put("pkMadera", box(x - 0.45, h + 0.72, y - 0.45, x + 0.45, h + 0.77, y + 0.45));
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
    put("pkMadera", box(x + dx * 0.38 - 0.03, h, y + dy * 0.38 - 0.03, x + dx * 0.38 + 0.03, h + 0.72, y + dy * 0.38 + 0.03));
  const colores = ["fSillaAmarilla", "fSillaVerde", "fSillaAzul", "fSillaRoja"];
  for (let k = 0; k < 4; k++) {
    const m = r() < 0.4 ? colores[Math.floor(r() * 4)] : "pkMadera";
    const a = (k * Math.PI) / 2 + (r() - 0.5) * 0.25;
    const q = placer(put, x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72, h, a);
    q(m, box(-0.2, 0.43, -0.2, 0.2, 0.47, 0.2));
    q(m, box(0.17, 0.47, -0.2, 0.21, 0.9, 0.2));
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q(m, box(dx * 0.17 - 0.02, 0, dy * 0.17 - 0.02, dx * 0.17 + 0.02, 0.43, dy * 0.17 + 0.02));
  }
}

/** Matera cuadrada grande de concreto pintada con un mural distinto en cada una. */
function matera(put: Put, x: number, y: number, h: number, i: number) {
  const s = 0.65;
  const g = new THREE.BoxGeometry(2 * s, 0.9, 2 * s);
  g.translate(x, h + 0.45, y);
  g.userData.uvDone = true;
  put("fMatera" + (i % MATERA_MURALS), g);
  put("fConcretoMatera", box(x - s - 0.03, h + 0.9, y - s - 0.03, x + s + 0.03, h + 0.96, y + s + 0.03));
  put("pkTierraMatera", box(x - s + 0.05, h + 0.9, y - s + 0.05, x + s - 0.05, h + 0.97, y + s - 0.05));
  if (i % 2 === 0) palma(put, x, y, h + 0.95, 2.0 + (i % 3) * 0.4, 900 + i * 7);
  else {
    for (let k = 0; k < 4; k++) {
      const ox = ((k % 2) - 0.5) * 0.55;
      const oy = (Math.floor(k / 2) - 0.5) * 0.55;
      put(k % 2 ? "pkHoja2" : "pkArbusto", clump(x + ox, h + 1.3 + (k % 3) * 0.1, y + oy, 0.4, 700 + i * 5 + k, 0.85));
      put("fFlorRoja", clump(x + ox * 1.1, h + 1.6 + (k % 2) * 0.12, y + oy * 1.1, 0.14, 300 + i * 9 + k, 0.8));
    }
  }
}

/** Tablero de menú (caballete A) con la carta a ambos lados. */
function menuBoard(put: Put, x: number, y: number, h: number) {
  const p = placer(put, x, y, h, 0);
  for (const sg of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.6, 1.0, 0.03);
    g.rotateZ(0);
    g.rotateX(sg * 0.18);
    g.translate(0, 0.5, sg * 0.1);
    p("pkMadera", g);
  }
  const q = placer(put, x, y, h, Math.PI / 2);
  const mk = (sg: number) => {
    const g = new THREE.PlaneGeometry(0.5, 0.75);
    const a = g.getAttribute("uv");
    for (let i = 0; i < a.count; i++) a.setX(i, 1 - a.getX(i));
    g.translate(0, 0, 0.018);
    g.rotateX(-0.18);
    if (sg < 0) g.rotateY(Math.PI);
    g.translate(0, 0.52, 0);
    g.userData.uvDone = true;
    return g;
  };
  // placas sobre las dos caras (plano local rotado para mirar ±x del caballete)
  const g1 = mk(1);
  g1.translate(0, 0, 0.1);
  q("sMenu", g1);
  const g2 = mk(-1);
  g2.translate(0, 0, -0.1);
  q("sMenu", g2);
}

export function buildFondoCl21(put: Put) {
  // piso: Cl. 21 (x 46–54) y su andén oriental siguen al norte de nuestra calle; al oriente del
  // edificio, entre su lote y la Cl. 21, solo andén / plazoleta abierta (sin edificaciones)
  slab(put, "pkAdoquin", PEATONAL.x0, PEATONAL.x1, L.northY, FONDO.streetEnd, 0, 0.55);
  slab(put, "andenTile", PEATONAL.x1, PEATONAL.rowX, L.northY - 0.3, FONDO.streetEnd, CURB_UP, 0.7);
  slab(put, "pkConcreto", PEATONAL.x0 - 0.3, PEATONAL.x0, FONDO.northEnd, FONDO.streetEnd, CURB_UP, 0.7);
  slab(put, "andenTile", BASE_X1 + 0.1, PEATONAL.x0, L.northY, FONDO.northEnd, CURB_UP, 0.7);
  slab(put, "pkConcreto", BASE_X1 + 0.1, PEATONAL.x0, L.northY - 0.3, L.northY, CURB_UP, 0.7);
  edificiosFondo(put);
  // zona peatonal amplia delante de la fila: sombrillas grandes alternando blanco / verde claro,
  // materas pintadas con murales, motos parqueadas, tablero de menú y faroles
  const hzA = parkZ(PEATONAL.rowX) + 0.005;
  let k = 0;
  for (let yy = FONDO.y0 - 2.0; yy > FONDO.y1 + 1.5; yy -= 3.75) {
    sombrilla(put, PEATONAL.rowX - 4.3, yy, hzA, k % 2 === 1, 4100 + k);
    k++;
  }
  let m = 0;
  for (let yy = FONDO.y0 - 3.9; yy > FONDO.y1 + 1.0; yy -= 5.6) matera(put, PEATONAL.rowX - 7.6, yy, hzA - 0.005, m++);
  for (const yy of [FONDO.y0 - 9.0, FONDO.y0 - 21.0, FONDO.y0 - 33.0]) farol(put, PEATONAL.rowX - 9.3, yy, hzA);
  const yE4 = FONDO.y0 - (FONDO.lens[0] + FONDO.lens[1] + FONDO.lens[2]) - FONDO.lens[3] / 2;
  menuBoard(put, PEATONAL.rowX - 1.7, yE4 + 1.2, hzA);
  // motos sobre el andén frente a la fila (una enduro azul)
  for (let i = 0; i < 5; i++) moto(put, PEATONAL.x1 + 1.6, FONDO.y0 - 14 - i * 1.15, hzA, Math.PI / 2 + 0.08 * (i % 2), i === 2 ? 2 : i % 2 ? 1 : 0);
  // motos y carros parqueados sobre la Cl. 21 (lado del parque/edificio)
  const hz = parkZ(50) - CURB_UP + 0.005;
  for (let i = 0; i < 6; i++) moto(put, PEATONAL.x0 + 1.0, FONDO.y0 - 3 - i * 1.1, hz, 0.05 * (i % 2), i + 1);
  carro(put, PEATONAL.x0 + 1.2, 13.4, hz, Math.PI / 2, "pkCarro1");
  carro(put, PEATONAL.x0 + 1.2, FONDO.y0 - 11.5, hz, Math.PI / 2, "pkCarro2");
  carro(put, PEATONAL.x1 - 1.4, FONDO.y0 - 7, hz, Math.PI / 2, "pkCarro1");
  // del lado de nuestro edificio, mesas de café con sombrillas blancas en la plazoleta
  for (const x of [34.5, 38.5, 42.5]) cafeCuadrada(put, x, 0.6, parkZ(x) + 0.012, 0, false);
}

/** Carro sencillo parqueado (eje a lo largo de a). */
function carro(put: Put, x: number, y: number, h: number, a: number, m: string) {
  const p = placer(put, x, y, h, a);
  p(m, box(-2.05, 0.32, -0.85, 2.05, 0.95, 0.85));
  p(m, box(-1.0, 0.95, -0.78, 0.95, 1.45, 0.78));
  p("pkVidrioOscuro", box(-0.95, 0.98, -0.8, 0.9, 1.4, 0.8));
  for (const wx of [-1.35, 1.35])
    for (const wz of [-0.8, 0.8]) {
      const w = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14);
      w.rotateX(Math.PI / 2);
      w.translate(wx, 0.32, wz);
      p("pkHierro", w);
    }
}
