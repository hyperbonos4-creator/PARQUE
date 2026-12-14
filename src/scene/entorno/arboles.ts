/**
 * (t83) Árboles de sombra tropicales del Parque Principal de Cocorná (fotos Street View ago-2025,
 * vuelta completa al parque): ficus / samanes muy altos (15–25 m), troncos esbeltos a medios
 * (0.3–0.8 m) gris-pardos, a menudo inclinados, multitallo o bifurcados bajo en ramas largas y
 * delgadas casi desnudas que suben alto antes del follaje; copas anchas, irregulares y altas
 * (desde 6–10 m) de muchas hojas pequeñas en masas, con huecos de cielo, que se juntan en un
 * dosel casi continuo. Algunos con base de aletones (contrafuertes) en jardineras de ladrillo.
 *
 * Geometría procedimental propia: ramas recursivas como tubos curvos y adelgazados (transporte
 * paralelo de marcos) con textura y relieve de corteza; follaje en miles de tarjetas de racimo
 * de hojas (textura canvas con transparencia recortada, 3 tonos) orientadas y giradas al azar,
 * con color por vértice (tono y brillo) y normales "de copa" (hacia afuera del centro) para un
 * sombreado suave. Todo fusionado por material (una malla por material para todo el parque).
 * Cada árbol varía con su semilla: no hay dos iguales.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { rng } from "./parqueKit.ts";

type G = CanvasRenderingContext2D;
const V3 = THREE.Vector3;

function canvas(w: number, h: number, draw: (g: G) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  draw(g);
  return c;
}
function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function normalFrom(hc: HTMLCanvasElement, strength: number) {
  const w = hc.width;
  const h = hc.height;
  const src = hc.getContext("2d")!.getImageData(0, 0, w, h).data;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const og = out.getContext("2d")!;
  const img = og.createImageData(w, h);
  const H = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = Math.round(((-dx / l) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((dy / l) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  og.putImageData(img, 0, 0);
  return tex(out, false);
}

/** Racimo de hojas pequeñas (ficus): hojas elípticas puntudas con nervio, ramitas, fondo transparente. */
function leafCluster(seed: number, palette: string[], light: string) {
  const r = rng(seed);
  const S = 256;
  return canvas(S, S, (g) => {
    g.clearRect(0, 0, S, S);
    // ramitas
    g.strokeStyle = "rgba(74,60,44,0.9)";
    g.lineCap = "round";
    const twigs: Array<[number, number]> = [];
    for (let k = 0; k < 5; k++) {
      const a = r() * Math.PI * 2;
      const L = 60 + r() * 50;
      const x1 = S / 2 + Math.cos(a) * L;
      const y1 = S / 2 + Math.sin(a) * L;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(S / 2, S / 2 + 20);
      g.quadraticCurveTo(S / 2 + Math.cos(a) * L * 0.4 + (r() - 0.5) * 20, S / 2 + Math.sin(a) * L * 0.4, x1, y1);
      g.stroke();
      twigs.push([x1, y1]);
    }
    const n = 230;
    for (let i = 0; i < n; i++) {
      // más densas al centro, borde irregular
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.6) * 108;
      const x = S / 2 + Math.cos(a) * d;
      const y = S / 2 + Math.sin(a) * d * 0.92;
      const L = 10 + r() * 8;
      const W = L * (0.38 + r() * 0.12);
      const rot = a + (r() - 0.5) * 1.6;
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      const shade = 1 - (d / 104) * 0.15 - (y / S) * 0.25 + (r() - 0.5) * 0.12;
      g.fillStyle = palette[Math.floor(r() * palette.length)];
      g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(-L / 2, 0);
      g.quadraticCurveTo(-L * 0.1, -W, L / 2, 0);
      g.quadraticCurveTo(-L * 0.1, W, -L / 2, 0);
      g.closePath();
      g.fill();
      // oscurecer / aclarar
      g.fillStyle = shade < 1 ? "rgba(0,0,0," + (1 - shade).toFixed(2) + ")" : "rgba(255,255,220," + (shade - 1).toFixed(2) + ")";
      g.fill();
      // brillo de la hoja (cara lisa) y nervio
      if (r() < 0.45) {
        g.fillStyle = light;
        g.globalAlpha = 0.35;
        g.beginPath();
        g.ellipse(-L * 0.05, -W * 0.25, L * 0.25, W * 0.25, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      g.strokeStyle = "rgba(220,230,170,0.35)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(-L / 2, 0);
      g.lineTo(L / 2, 0);
      g.stroke();
      g.restore();
    }
  });
}

/** Corteza gris-parda con estrías verticales, lenticelas y líquenes (color + altura). */
function bark(height: boolean) {
  const S = 256;
  const r = rng(77);
  return canvas(S, S, (g) => {
    g.fillStyle = height ? "#808080" : "#423d37";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 140; i++) {
      const x = r() * S;
      const w = 2 + r() * 7;
      const y0 = r() * S;
      const L = 40 + r() * 200;
      const k = r();
      g.fillStyle = height ? (k > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.45)") : k > 0.5 ? "rgba(150,142,128,0.35)" : "rgba(40,34,28,0.4)";
      for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) g.fillRect(x + ox, y0 + oy, w, L);
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = height ? "rgba(0,0,0,0.5)" : "rgba(50,42,34,0.55)";
      g.fillRect(r() * S, r() * S, 4 + r() * 6, 1.5);
    }
    if (!height)
      for (let i = 0; i < 28; i++) {
        const x = r() * S;
        const y = r() * S;
        const rr = 6 + r() * 18;
        const grd = g.createRadialGradient(x, y, 0, x, y, rr);
        const c = r() > 0.5 ? "176,182,160" : "150,160,120";
        grd.addColorStop(0, "rgba(" + c + ",0.55)");
        grd.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = grd;
        g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
      }
  });
}

export function arbolesMaterials(): Record<string, THREE.Material> {
  const leaf = (c: HTMLCanvasElement) =>
    new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, vertexColors: true });
  return {
    aCorteza: new THREE.MeshStandardMaterial({ map: tex(bark(false)), normalMap: normalFrom(bark(true), 4), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.95, metalness: 0 }),
    aHoja1: leaf(leafCluster(11, ["#2c4a1d", "#355824", "#3d6328", "#2a4519", "#46702e"], "#cfe3a0")),
    aHoja2: leaf(leafCluster(23, ["#3f6a27", "#4b7a2e", "#5a8a36", "#365d22", "#4f7f31"], "#e2f0b0")),
    aHoja3: leaf(leafCluster(37, ["#58772b", "#6a8a33", "#7a9a3c", "#4c6a26", "#839f45"], "#eef5c0")),
    aPalma: new THREE.MeshStandardMaterial({ color: "#5c7d34", roughness: 0.7, side: THREE.DoubleSide }),
    aPalmaSeca: new THREE.MeshStandardMaterial({ color: "#8a7444", roughness: 0.85, side: THREE.DoubleSide }),
  };
}
export const ARBOLES_MATERIALS = ["aCorteza", "aHoja1", "aHoja2", "aHoja3", "aPalma", "aPalmaSeca"];

// ---------------------------------------------------------------- acumuladores
class Acc {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  geo(color = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    if (color) {
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
      g.userData.keepColor = true;
    }
    g.userData.uvDone = true;
    return g;
  }
}

/**
 * Tubo curvo adelgazado por los puntos pts con radios rs (marcos por transporte paralelo).
 * lobes > 0: base con aletones (radio modulado en el ángulo, decae con la altura).
 */
function tube(acc: Acc, pts: THREE.Vector3[], rs: number[], sides: number, lobes = 0, lobeH = 0, lobeAmp = 0, seed = 0) {
  const n = pts.length;
  const T: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    T.push(new V3().subVectors(b, a).normalize());
  }
  let N = new V3(0, 0, 1);
  if (Math.abs(T[0].dot(N)) > 0.9) N.set(1, 0, 0);
  N = new V3().crossVectors(T[0], N).cross(T[0]).normalize();
  const rings: THREE.Vector3[][] = [];
  const norms: THREE.Vector3[][] = [];
  const vs: number[] = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const ax = new V3().crossVectors(T[i - 1], T[i]);
      const ang = Math.asin(Math.min(1, ax.length()));
      if (ang > 1e-5) N.applyAxisAngle(ax.normalize(), ang);
      s += pts[i].distanceTo(pts[i - 1]);
    }
    vs.push(s);
    const B = new V3().crossVectors(T[i], N).normalize();
    const ring: THREE.Vector3[] = [];
    const nr: THREE.Vector3[] = [];
    for (let k = 0; k <= sides; k++) {
      const th = (k / sides) * Math.PI * 2;
      let rr = rs[i];
      if (lobes > 0 && s < lobeH) {
        const f = Math.pow(1 - s / lobeH, 2.2);
        const lobe = Math.pow(Math.max(0, Math.cos(th * lobes + seed)), 3);
        rr *= 1 + lobeAmp * f * lobe;
      }
      const dir = new V3().copy(N).multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th));
      ring.push(new V3().copy(pts[i]).addScaledVector(dir, rr));
      nr.push(dir);
    }
    rings.push(ring);
    norms.push(nr);
  }
  const uRep = Math.max(1, Math.round((2 * Math.PI * rs[0]) / 0.45));
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < sides; k++) {
      const quad = [
        [i, k],
        [i + 1, k],
        [i + 1, k + 1],
        [i, k],
        [i + 1, k + 1],
        [i, k + 1],
      ];
      for (const [a, b] of quad) {
        const p = rings[a][b];
        const q = norms[a][b];
        acc.pos.push(p.x, p.y, p.z);
        acc.nor.push(q.x, q.y, q.z);
        acc.uv.push((b / sides) * uRep, vs[a] / 1.1);
      }
    }
}

export type TreeKind = "multi" | "horqueta" | "aletones";
export interface TreeSpec {
  x: number;
  y: number;
  /** cota de la base (tierra de la jardinera) */
  g0: number;
  H: number;
  R: number;
  seed: number;
  kind: TreeKind;
}

interface Ctx {
  r: () => number;
  bark: Acc;
  leaves: Acc[];
  spec: TreeSpec;
  crown: THREE.Vector3;
  cards: number;
}

/** Inserta una tarjeta de racimo de hojas en p (tamaño s). */
function card(ctx: Ctx, p: THREE.Vector3, s: number) {
  const { r } = ctx;
  const out = new V3().subVectors(p, ctx.crown);
  out.y *= 1.6;
  out.normalize();
  // orientación: mezcla de hacia afuera y aleatoria
  const n = new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(0.8).add(out).normalize();
  const tmp = Math.abs(n.y) < 0.95 ? new V3(0, 1, 0) : new V3(1, 0, 0);
  const a = new V3().crossVectors(tmp, n).normalize();
  const b = new V3().crossVectors(n, a).normalize();
  const spin = r() * Math.PI * 2;
  const A = new V3().copy(a).multiplyScalar(Math.cos(spin)).addScaledVector(b, Math.sin(spin));
  const Bv = new V3().crossVectors(n, A);
  const h = s / 2;
  const c = [
    [-h, -h, 0, 0],
    [h, -h, 1, 0],
    [h, h, 1, 1],
    [-h, h, 0, 1],
  ];
  const vn = new V3().copy(out).multiplyScalar(0.75).add(new V3(0, 0.45, 0)).addScaledVector(n, 0.25).normalize();
  // tono: más oscuro abajo / adentro, aleatorio
  const depth = Math.min(1, p.distanceTo(ctx.crown) / (ctx.spec.R * 0.9));
  const hgt = (p.y - ctx.crown.y) / (ctx.spec.R * 0.6);
  const br = (0.62 + 0.3 * depth + 0.12 * Math.max(-1, Math.min(1, hgt))) * (0.85 + r() * 0.3);
  const hue = (r() - 0.5) * 0.12;
  const col = [br * (1 + hue), br, br * (1 - hue * 0.6)];
  const acc = ctx.leaves[Math.floor(r() * 3)];
  for (const k of [0, 1, 2, 0, 2, 3]) {
    const [u, v, tu, tv] = c[k];
    acc.pos.push(p.x + A.x * u + Bv.x * v, p.y + A.y * u + Bv.y * v, p.z + A.z * u + Bv.z * v);
    acc.nor.push(vn.x, vn.y, vn.z);
    acc.uv.push(tu, tv);
    acc.col.push(col[0], col[1], col[2]);
  }
  ctx.cards++;
}

function pathFrom(ctx: Ctx, p0: THREE.Vector3, d0: THREE.Vector3, len: number, curl: number, up: number, segLen = 0.7) {
  const { r } = ctx;
  const nseg = Math.max(2, Math.round(len / segLen));
  const pts = [p0.clone()];
  const d = d0.clone();
  const p = p0.clone();
  const wob = new V3();
  for (let i = 0; i < nseg; i++) {
    wob.set(r() * 2 - 1, (r() * 2 - 1) * 0.5, r() * 2 - 1).multiplyScalar(curl);
    d.add(wob).add(new V3(0, up, 0)).normalize();
    p.addScaledVector(d, len / nseg);
    pts.push(p.clone());
  }
  return pts;
}

/** Rama recursiva. level 0 = tallo, máx 3. */
function branch(ctx: Ctx, p0: THREE.Vector3, d0: THREE.Vector3, len: number, r0: number, level: number) {
  const { r, spec } = ctx;
  const curl = [0.05, 0.1, 0.16, 0.22][level];
  const up = [0.03, 0.05, 0.02, -0.02][level];
  const pts = pathFrom(ctx, p0, d0, len, curl * (level > 1 ? 2 : 1), up, [0.6, 1.0, 1.8, 10][level]);
  const taper = [0.62, 0.45, 0.35, 0.25][level];
  const rs = pts.map((_, i) => r0 * (1 - (1 - taper) * (i / (pts.length - 1))));
  const sides = [9, 6, 4, 3][level];
  if (level === 0 && spec.kind === "aletones") tube(ctx.bark, pts, rs, sides + 4, 5, 2.2, 1.1, spec.seed);
  else tube(ctx.bark, pts, rs, sides);
  const crownBase = spec.g0 + Math.max(6, spec.H * 0.38);
  if (level >= 3 || len < 0.9) {
    // hojas a lo largo del último tramo y en la punta
    const k = 10 + Math.floor(r() * 5);
    for (let j = 0; j < k; j++) {
      const t = 0.35 + 0.65 * r();
      const i = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
      const p = pts[i].clone().add(new V3((r() - 0.5) * 1.3, (r() - 0.3) * 0.9, (r() - 0.5) * 1.3));
      if (p.y < crownBase - 1) continue;
      card(ctx, p, 0.8 + r() * 0.6);
    }
    return;
  }
  const nChild = [4, 3, 3][level] + Math.floor(r() * 2);
  const tMin = level === 0 ? (spec.kind === "multi" ? 0.55 : 0.75) : 0.35;
  for (let j = 0; j < nChild; j++) {
    const t = tMin + (1 - tMin) * ((j + r() * 0.8) / nChild);
    const i = Math.min(pts.length - 2, Math.max(1, Math.round(t * (pts.length - 1))));
    const p = pts[i];
    const pd = new V3().subVectors(pts[i + 1], pts[i - 1]).normalize();
    // girar alrededor de un eje perpendicular aleatorio
    const perp = new V3().crossVectors(pd, new V3(r() - 0.5, r() - 0.5, r() - 0.5)).normalize();
    const ang = [0.55, 0.7, 0.8][level] * (0.6 + r() * 0.7);
    const d = pd.clone().applyAxisAngle(perp, ang);
    // abrir hacia afuera del eje del árbol y subir
    const radial = new V3(p.x - spec.x, 0, p.z - spec.y);
    if (radial.lengthSq() > 1e-4) d.addScaledVector(radial.normalize(), [0.35, 0.3, 0.15][level]);
    d.y += [0.25, 0.12, 0.0][level];
    if (d.y < -0.15) d.y = -0.15;
    d.normalize();
    const rem = len * (1 - t);
    const cl = [Math.max(spec.H * 0.32, rem * 1.1), len * (0.45 + r() * 0.2), len * (0.45 + r() * 0.25)][level] * (0.75 + r() * 0.4);
    branch(ctx, p, d, cl, Math.max(0.025, rs[i] * (0.62 + r() * 0.12)), level + 1);
  }
  // la punta del tallo / rama sigue (líder)
  if (level < 2) {
    const tip = pts[pts.length - 1];
    const td = new V3().subVectors(tip, pts[pts.length - 2]).normalize();
    branch(ctx, tip, td, len * 0.5, rs[rs.length - 1], level + 1);
  }
}

/** Árbol de sombra tropical completo; devuelve el número de tarjetas de hojas. */
export function arbolTropical(put: Put, spec: TreeSpec) {
  const r = rng(spec.seed);
  const ctx: Ctx = {
    r,
    bark: new Acc(),
    leaves: [new Acc(), new Acc(), new Acc()],
    spec,
    crown: new V3(spec.x, spec.g0 + spec.H * 0.68, spec.y),
    cards: 0,
  };
  const base = new V3(spec.x, spec.g0 - 0.15, spec.y);
  const lean = new V3(r() - 0.5, 0, r() - 0.5).normalize();
  const leanAmt = 0.08 + r() * 0.18;
  const s = spec.H / 20;
  if (spec.kind === "multi") {
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r();
      const d = new V3(Math.cos(a) * (0.18 + r() * 0.15), 1, Math.sin(a) * (0.18 + r() * 0.15)).addScaledVector(lean, leanAmt).normalize();
      const p = base.clone().add(new V3(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15));
      branch(ctx, p, d, spec.H * (0.45 + r() * 0.15), (0.17 + r() * 0.1) * s, 0);
    }
  } else if (spec.kind === "horqueta") {
    // tronco corto que se bifurca bajo en ramas largas y delgadas
    const d = new V3(0, 1, 0).addScaledVector(lean, leanAmt).normalize();
    const L = 2.2 + r() * 1.8;
    const pts = pathFrom(ctx, base, d, L, 0.04, 0.02);
    const r0 = (0.32 + r() * 0.1) * s;
    tube(ctx.bark, pts, pts.map((_, i) => r0 * (1 - 0.18 * (i / (pts.length - 1)))), 12);
    const top = pts[pts.length - 1];
    const n = 3 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r();
      const dd = new V3(Math.cos(a) * (0.3 + r() * 0.2), 1, Math.sin(a) * (0.3 + r() * 0.2)).addScaledVector(lean, leanAmt * 0.6).normalize();
      branch(ctx, top.clone().addScaledVector(dd, -0.2), dd, spec.H * (0.42 + r() * 0.15), r0 * 0.62, 0);
    }
  } else {
    // tronco grueso con aletones que se abre a 6–8 m en varias ramas largas
    const d = new V3(0, 1, 0).addScaledVector(lean, leanAmt * 0.5).normalize();
    const L = 6 + r() * 2;
    const pts = pathFrom(ctx, base, d, L, 0.03, 0.01, 0.6);
    const r0 = (0.6 + r() * 0.12) * s;
    tube(ctx.bark, pts, pts.map((_, i) => r0 * (1 - 0.3 * (i / (pts.length - 1)))), 14, 5, 2.4, 1.0, spec.seed);
    const top = pts[pts.length - 1];
    const n = 4 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r();
      const dd = new V3(Math.cos(a) * (0.45 + r() * 0.25), 1, Math.sin(a) * (0.45 + r() * 0.25)).normalize();
      branch(ctx, top.clone().addScaledVector(dd, -0.4), dd, spec.H * (0.45 + r() * 0.12), r0 * 0.55, 0);
    }
  }
  put("aCorteza", ctx.bark.geo());
  ctx.leaves.forEach((a, i) => {
    if (a.pos.length) put("aHoja" + (i + 1), a.geo(true));
  });
  return ctx.cards;
}

/**
 * Palma de abanico (una sola, en jardinera del lado de la Cl. 20): estípite con anillos y
 * corona de hojas palmeadas plisadas, algunas secas colgando.
 */
export function palmaAbanico(put: Put, x: number, y: number, g0: number, H: number, seed: number) {
  const r = rng(seed);
  const acc = new Acc();
  const lean = new V3(r() - 0.5, 0, r() - 0.5).normalize().multiplyScalar(0.06);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new V3(x + lean.x * t * H, g0 + t * H, y + lean.z * t * H));
  }
  tube(acc, pts, pts.map((_, i) => 0.22 - 0.05 * (i / 12) + (i % 2 ? 0.012 : 0)), 10);
  put("aCorteza", acc.geo());
  const top = pts[pts.length - 1];
  const nl = 16 + Math.floor(r() * 5);
  for (let k = 0; k < nl; k++) {
    const a = (k / nl) * Math.PI * 2 + r() * 0.3;
    const seca = k % 6 === 0;
    const el = seca ? -0.9 - r() * 0.4 : -0.1 + r() * 0.9;
    const dir = new V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const petL = 0.9 + r() * 0.5;
    const pEnd = top.clone().addScaledVector(dir, petL);
    const pg = new THREE.CylinderGeometry(0.015, 0.03, petL, 4);
    pg.translate(0, petL / 2, 0);
    pg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir));
    pg.translate(top.x, top.y, top.z);
    put(seca ? "aPalmaSeca" : "aPalma", pg);
    // abanico plisado: segmentos radiales alternados arriba/abajo
    const R = 0.75 + r() * 0.3;
    const nseg = 22;
    const side = new V3().crossVectors(dir, new V3(0, 1, 0)).normalize();
    if (side.lengthSq() < 0.5) side.set(1, 0, 0);
    const upv = new V3().crossVectors(side, dir).normalize();
    const pos: number[] = [];
    for (let i = 0; i < nseg; i++) {
      const t0 = -1.2 + (2.4 * i) / nseg;
      const t1 = -1.2 + (2.4 * (i + 1)) / nseg;
      const P = (t: number, rr: number, z: number) => {
        const v = new V3().copy(dir).multiplyScalar(Math.cos(t) * rr).addScaledVector(side, Math.sin(t) * rr).addScaledVector(upv, z - rr * rr * (seca ? 0.6 : 0.18));
        return [pEnd.x + v.x, pEnd.y + v.y, pEnd.z + v.z];
      };
      const z = i % 2 ? 0.05 : -0.05;
      pos.push(...pEnd.toArray(), ...P(t0, R, z), ...P(t1, R, -z));
      // puntas partidas
      pos.push(...P(t0, R, z), ...P((t0 + t1) / 2, R * 1.12, 0), ...P(t1, R, -z));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    put(seca ? "aPalmaSeca" : "aPalma", g);
  }
}

/**
 * Cubresuelo de jardinera: tarjetas bajas de hojas casi horizontales sobre la tierra (elipse de
 * semiejes ax, ay, o rectángulo si rect), dejando libre el hueco del tronco.
 */
export function cubresuelo(put: Put, x: number, y: number, g: number, ax: number, ay: number, hueco: number, seed: number, rect = false) {
  const r = rng(seed);
  const leaves = [new Acc(), new Acc(), new Acc()];
  const n = Math.round(Math.min(700, Math.PI * ax * ay * 24));
  const ctx: Ctx = { r, bark: new Acc(), leaves, spec: { x, y, g0: g, H: 1, R: Math.max(ax, ay), seed, kind: "multi" }, crown: new V3(x, g - 2, y), cards: 0 };
  for (let i = 0; i < n; i++) {
    let px: number;
    let py: number;
    if (rect) {
      px = x + (r() * 2 - 1) * ax;
      py = y + (r() * 2 - 1) * ay;
    } else {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      px = x + Math.cos(a) * ax * d;
      py = y + Math.sin(a) * ay * d;
    }
    if (Math.hypot(px - x, py - y) < hueco) continue;
    card(ctx, new V3(px, g + 0.08 + r() * 0.16, py), 0.4 + r() * 0.35);
  }
  leaves.forEach((a, i) => {
    if (a.pos.length) put("aHoja" + (i + 1), a.geo(true));
  });
}
