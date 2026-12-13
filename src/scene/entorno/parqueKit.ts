/**
 * Parque Principal de Cocorná (t63): cotas compartidas y primitivas del entorno frontal.
 *
 * Marco de construcción igual al resto de la escena: (x, altura, y de planta). x a lo largo de
 * la fachada (+x = oriente, hacia la iglesia), y < 0 hacia el parque (sur), alturas respecto a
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

/** Kiosco octogonal de dos pisos (sector norte-centro-oriente del parque). */
export const KIOSK = { x: 30, y: -30, platR: 8.4 };

/** Ceibas / samanes: x, y, altura, radio de copa. */
export const TREES: Array<[number, number, number, number]> = [
  [-6, -25, 16, 8],
  [-8, -38, 20, 9.5],
  [6, -50, 17, 8],
  [9, -38.5, 17.5, 7.5],
  [40, -47, 18, 8],
  [-10.5, -50.5, 15, 6.5],
];
export const PALMS: Array<[number, number, number]> = [
  [9.5, -14.5, 9.5],
  [25, -14.5, 10.5],
  [22, -47, 9],
  [37, -36, 10],
];

/** Rectangular planting beds (x0, y0, x1, y1). */
export const BEDS: Array<[number, number, number, number]> = [
  [-11, -18, -3, -14],
  [37, -23, 44, -18],
  [13, -45, 19, -41],
];

/** True when a disc of radius rad at (x, y) clears every planter, bed and the kiosk platform. */
export function freeSpot(x: number, y: number, rad: number) {
  for (const [tx, ty, , R] of TREES) {
    const r = Math.min(3.8, Math.max(2.6, R * 0.42));
    if (Math.hypot(x - tx, y - ty) < r + rad) return false;
  }
  for (const [px, py] of PALMS) if (Math.hypot(x - px, y - py) < 1.2 + rad) return false;
  for (const [x0, y0, x1, y1] of BEDS) if (x > x0 - rad && x < x1 + rad && y > y0 - rad && y < y1 + rad) return false;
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
