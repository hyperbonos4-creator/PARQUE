/**
 * (t74) Piezas reutilizables del frente del parque visto desde la entrada principal: lámina
 * ondulada con onda REAL (seno en la geometría, normales suaves, UV en metros), balaustres
 * torneados (torno de revolución, una plantilla clonada por balaustre y fusionada por material),
 * muros helicoidales de escalera, pipetas de gas, sillas y mesas plásticas, canastas de envases,
 * carros de comida en acero inoxidable, banderines, matas colgantes y letreros planos.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { box, clump, cyl, limb, placer, rng } from "./parqueKit.ts";

type V3 = [number, number, number];

/**
 * Lámina ondulada (perfil sinusoidal de paso 7.6 cm y 1.8 cm de altura, como la de zinc común):
 * esquina en origin ([x, altura, y]), ex = dirección a través de la onda, ez = a lo largo de la
 * pendiente (hacia abajo); w x len metros.  UV propias: 1 repetición = 1 m.
 */
export function sheet(put: Put, mat: string, origin: V3, ex: V3, ez: V3, w: number, len: number, amp = 0.009, pitch = 1 / 13) {
  const nu = Math.max(2, Math.ceil(w / pitch) * 6);
  const nv = Math.max(1, Math.ceil(len / 1.2));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const z = (len * j) / nv;
    for (let i = 0; i <= nu; i++) {
      const x = (w * i) / nu;
      pos.push(x, amp * Math.sin((2 * Math.PI * x) / pitch), z);
      uv.push(x, z);
    }
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const c = a + nu + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const X = new THREE.Vector3(...ex).normalize();
  const Z = new THREE.Vector3(...ez).normalize();
  const Y = new THREE.Vector3().crossVectors(Z, X).normalize();
  Z.crossVectors(X, Y).normalize();
  const m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(origin[0], origin[1], origin[2]);
  g.applyMatrix4(m);
  g.userData.uvDone = true;
  put(mat, g);
}

/**
 * Techo de una sola agua sobre un rectángulo en planta (marco local de placer: u a lo largo,
 * v hacia atrás): alero alto en v = v0 (frente) a altura hf, bajo en v = v1 a altura hb.
 */
export function monoRoof(p: Put, mat: string, u0: number, u1: number, v0: number, v1: number, hf: number, hb: number) {
  sheet(p, mat, [u0, hf, v0], [1, 0, 0], [0, hb - hf, v1 - v0], u1 - u0, Math.hypot(v1 - v0, hb - hf));
}

/** Balaustre torneado (perfil de revolución) de alto h, radio máximo r: plantilla. */
export function balusterGeo(h: number, r: number, seg = 8) {
  const prof: Array<[number, number]> = [
    [0.0, 0.0], [0.95, 0.0], [0.95, 0.08], [0.7, 0.11], [0.62, 0.16], [0.85, 0.22], [1.0, 0.36], [0.82, 0.5],
    [0.45, 0.6], [0.4, 0.66], [0.62, 0.72], [0.48, 0.8], [0.55, 0.86], [0.8, 0.9], [0.8, 1.0], [0.0, 1.0],
  ];
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * h)), seg);
  g.computeVertexNormals();
  return g;
}
/** Clona la plantilla en (x, h, y). */
export function at(g: THREE.BufferGeometry, x: number, h: number, y: number) {
  const c = g.clone();
  c.translate(x, h, y);
  return c;
}

/**
 * Muro / banda helicoidal en planta anular [r0, r1] entre los ángulos a0..a1 (centro cx, cy),
 * fondo hb(t) y corona ht(t), t ∈ [0, 1].
 */
export function helixWall(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, hb: (t: number) => number, ht: (t: number) => number, n = 40) {
  const pos: number[] = [];
  const P = (r: number, a: number, h: number) => [cx + r * Math.cos(a), h, cy + r * Math.sin(a)];
  const quad = (A: number[], B: number[], C: number[], D: number[]) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const a = a0 + (a1 - a0) * t0;
    const b = a0 + (a1 - a0) * t1;
    // exterior (r1), interior (r0), corona, fondo
    quad(P(r1, a, hb(t0)), P(r1, b, hb(t1)), P(r1, b, ht(t1)), P(r1, a, ht(t0)));
    quad(P(r0, b, hb(t1)), P(r0, a, hb(t0)), P(r0, a, ht(t0)), P(r0, b, ht(t1)));
    quad(P(r1, a, ht(t0)), P(r1, b, ht(t1)), P(r0, b, ht(t1)), P(r0, a, ht(t0)));
    quad(P(r0, a, hb(t0)), P(r0, b, hb(t1)), P(r1, b, hb(t1)), P(r1, a, hb(t0)));
  }
  const ends = (t: number, a: number, s: number) => {
    const A = P(r0, a, hb(t));
    const B = P(r1, a, hb(t));
    const C = P(r1, a, ht(t));
    const D = P(r0, a, ht(t));
    if (s > 0) quad(A, B, C, D);
    else quad(B, A, D, C);
  };
  ends(0, a0, a1 > a0 ? 1 : -1);
  ends(1, a1, a1 > a0 ? -1 : 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // orient: the quads above come out inward for a1 > a0; reverse them so normals point out
  if (a1 > a0) {
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1);
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, x, y, z);
    }
    g.computeVertexNormals();
  }
  return g;
}

/**
 * Letrero plano de ancho w centrado en (cx, cy), de h0 a h1, mirando hacia el ángulo de planta
 * theta (antihorario desde +x).  U invertida porque el mundo se refleja en z (como fondoCl21).
 */
export function signPlane(put: Put, mat: string, cx: number, cy: number, h0: number, h1: number, w: number, theta: number, flipU = true) {
  const g = new THREE.PlaneGeometry(w, h1 - h0);
  if (flipU) {
    const a = g.getAttribute("uv");
    for (let i = 0; i < a.count; i++) a.setX(i, 1 - a.getX(i));
  }
  g.rotateY(Math.PI / 2 - theta);
  g.translate(cx, (h0 + h1) / 2, cy);
  g.userData.uvDone = true;
  put(mat, g);
}

/** Pipeta de gas (cilindro con hombro, collar y válvula). */
export function gas(put: Put, x: number, y: number, h: number, mat: string, big = true) {
  const r = big ? 0.18 : 0.15;
  const H = big ? 0.92 : 0.62;
  put(mat, cyl(x, y, h + 0.04, h + H - r * 0.5, r, r, 14));
  put(mat, cyl(x, y, h + H - r * 0.5, h + H, r * 0.45, r, 14));
  put(mat, cyl(x, y, h, h + 0.05, r * 0.92, r * 0.92, 14, true));
  put("tGasGris", cyl(x, y, h + H, h + H + 0.09, 0.05, 0.05, 8));
  put("tGasGris", cyl(x, y, h + H + 0.02, h + H + 0.14, r * 0.62, r * 0.62, 10, true));
}

/** Silla plástica blanca Rimax (mirando hacia el ángulo a). */
export function sillaPlastica(put: Put, x: number, y: number, h: number, a: number, mat = "tPlastico") {
  const p = placer(put, x, y, h, a);
  p(mat, box(-0.22, 0.42, -0.23, 0.22, 0.46, 0.23));
  // espaldar inclinado
  const bk = new THREE.BoxGeometry(0.04, 0.42, 0.44);
  bk.rotateZ(0.14);
  bk.translate(-0.25, 0.68, 0);
  p(mat, bk);
  // brazos
  for (const s of [-1, 1]) p(mat, box(-0.24, 0.62, s * 0.23 - 0.02, 0.18, 0.65, s * 0.23 + 0.02));
  for (const s of [-1, 1]) p(mat, box(0.14, 0.46, s * 0.23 - 0.02, 0.18, 0.64, s * 0.23 + 0.02));
  // patas abiertas
  for (const [ix, iy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p(mat, limb([ix * 0.2, 0.44, iy * 0.2], [ix * 0.25, 0, iy * 0.25], 0.025, 0.02, 6));
}
/** Pila de n sillas plásticas. */
export function pilaSillas(put: Put, x: number, y: number, h: number, a: number, n: number) {
  for (let k = 0; k < n; k++) sillaPlastica(put, x - Math.cos(a) * k * 0.02, y - Math.sin(a) * k * 0.02, h + k * 0.075, a);
}
/** Mesa plástica cuadrada, con mantel a cuadros rojo/blanco opcional. */
export function mesaPlastica(put: Put, x: number, y: number, h: number, a: number, mantel: boolean) {
  const p = placer(put, x, y, h, a);
  p("tPlastico", box(-0.4, 0.68, -0.4, 0.4, 0.72, 0.4));
  for (const [ix, iy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p("tPlastico", box(ix * 0.36 - 0.025, 0, iy * 0.36 - 0.025, ix * 0.36 + 0.025, 0.68, iy * 0.36 + 0.025));
  if (mantel) {
    p("tMantel", box(-0.47, 0.72, -0.47, 0.47, 0.735, 0.47));
    for (const s of [-1, 1]) {
      p("tMantel", box(-0.47, 0.5, s * 0.47 - 0.005, 0.47, 0.735, s * 0.47 + 0.005));
      p("tMantel", box(s * 0.47 - 0.005, 0.5, -0.47, s * 0.47 + 0.005, 0.735, 0.47));
    }
  }
}

/** Arrume de canastas plásticas verdes de envases (nx x ny columnas, nz de alto). */
export function canastas(put: Put, x: number, y: number, h: number, a: number, nx: number, ny: number, nz: number, seed: number) {
  const p = placer(put, x, y, h, a);
  const r = rng(seed);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const top = nz - (r() < 0.35 ? 1 : 0);
      for (let k = 0; k < top; k++) {
        const ox = i * 0.47 + (r() - 0.5) * 0.03;
        const oy = j * 0.33 + (r() - 0.5) * 0.03;
        p("tCanasta", box(ox, k * 0.29, oy, ox + 0.45, k * 0.29 + 0.28, oy + 0.31));
        // cuellos de botellas en la canasta de arriba
        if (k === top - 1)
          for (let b = 0; b < 6; b++) p("tBotella", cyl(ox + 0.06 + (b % 3) * 0.16, oy + 0.08 + Math.floor(b / 3) * 0.15, k * 0.29 + 0.2, k * 0.29 + 0.36, 0.022, 0.03, 6));
      }
    }
}

/** Reja verde baja de varillas (de A a B en planta), alto hh. */
export function rejaVerde(put: Put, A: [number, number], B: [number, number], h: number, hh = 1.0) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const n = Math.max(2, Math.round(L / 0.12));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = A[0] + (B[0] - A[0]) * t;
    const y = A[1] + (B[1] - A[1]) * t;
    put("tRejaVerde", cyl(x, y, h, h + hh, 0.012, 0.012, 5));
  }
  for (const hz of [0.1, hh - 0.04, hh * 0.55]) put("tRejaVerde", limb([A[0], h + hz, A[1]], [B[0], h + hz, B[1]], 0.02, 0.02, 5));
  for (const P of [A, B]) put("tRejaVerde", box(P[0] - 0.03, h, P[1] - 0.03, P[0] + 0.03, h + hh + 0.06, P[1] + 0.03));
}

/** Carro de comidas rodante en acero inoxidable con vitrina y plancha (local +x = largo). */
export function carroInox(put: Put, x: number, y: number, h: number, a: number, vitrina = true) {
  const p = placer(put, x, y, h, a);
  p("tInox", box(-0.65, 0.25, -0.32, 0.65, 0.9, 0.32));
  p("tInox", box(-0.68, 0.9, -0.35, 0.68, 0.94, 0.35));
  p("pkHierro", box(-0.5, 0.94, -0.25, 0.1, 0.97, 0.25)); // plancha
  p("tGasGris", box(-0.63, 0.3, 0.321, 0.63, 0.86, 0.33));
  for (const dx of [-0.31, 0.31]) p("pkHierro", box(dx - 0.29, 0.33, 0.33, dx + 0.29, 0.34, 0.335)); // juntas de puertas
  for (const dx of [-0.05, 0.05]) p("tInox", box(dx - 0.01, 0.5, 0.33, dx + 0.01, 0.7, 0.35)); // manijas
  if (vitrina) {
    p("pkVidrioOscuro", box(0.15, 0.94, -0.3, 0.66, 1.32, 0.3));
    p("tInox", box(0.13, 1.32, -0.32, 0.68, 1.35, 0.32));
  }
  for (const ix of [-0.5, 0.5]) for (const iy of [-0.26, 0.26]) {
    const w = new THREE.TorusGeometry(0.1, 0.035, 6, 12);
    w.translate(ix, 0.13, iy);
    p("pkHierro", w);
    p("tInox", box(ix - 0.015, 0.13, iy - 0.015, ix + 0.015, 0.26, iy + 0.015));
  }
  // manija
  p("tInox", limb([-0.66, 0.85, -0.25], [-0.85, 0.95, -0.25], 0.015, 0.015, 6));
  p("tInox", limb([-0.66, 0.85, 0.25], [-0.85, 0.95, 0.25], 0.015, 0.015, 6));
  p("tInox", limb([-0.85, 0.95, -0.25], [-0.85, 0.95, 0.25], 0.015, 0.015, 6));
}

/** Cuerda de banderines triangulares (rojo, amarillo, blanco, azul) colgando entre A y B. */
export function banderines(put: Put, A: V3, B: V3, sag: number, step = 0.24, seed = 0) {
  const L = Math.hypot(B[0] - A[0], B[2] - A[2]);
  const n = Math.max(2, Math.floor(L / step));
  const pt = (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t];
  const mats = ["tBanRojo", "tBanAmarillo", "tBanBlanco", "tBanAzul"];
  put("pkHierro", limb(A, pt(0.5), 0.006, 0.006, 3));
  put("pkHierro", limb(pt(0.5), B, 0.006, 0.006, 3));
  for (let i = 0; i < n; i++) {
    const t0 = (i + 0.1) / n;
    const t1 = (i + 0.9) / n;
    const P = pt(t0);
    const Q = pt(t1);
    const M = pt((t0 + t1) / 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...P, ...Q, M[0], M[1] - step * 0.95, M[2]], 3));
    g.computeVertexNormals();
    put(mats[(i + seed) % 4], g);
  }
}

/** Mata colgante en matera de barro, suspendida de (x, htop, y) con cadena de largo l. */
export function mataColgante(put: Put, x: number, y: number, htop: number, l: number, seed: number) {
  put("pkHierro", cyl(x, y, htop - l, htop, 0.006, 0.006, 3));
  const hb = htop - l;
  put("pkTerracota", cyl(x, y, hb - 0.22, hb, 0.16, 0.11, 10));
  const r = rng(seed);
  put("pkHoja2", clump(x, hb + 0.02, y, 0.26, seed, 0.6));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + r();
    const d = 0.16 + r() * 0.06;
    const L = 0.25 + r() * 0.35;
    for (let j = 0; j < 3; j++) put(k % 2 ? "pkHoja1" : "pkHoja3", clump(x + Math.cos(a) * (d + j * 0.03), hb - 0.05 - (L * j) / 2.5, y + Math.sin(a) * (d + j * 0.03), 0.07 - j * 0.012, seed + k * 5 + j, 1.1));
  }
}

/** Matera de barro con mata sobre el piso (o un antepecho). */
export function materaPiso(put: Put, x: number, y: number, h: number, s: number, seed: number) {
  put("pkTerracota", cyl(x, y, h, h + 0.32 * s, 0.2 * s, 0.14 * s, 10));
  put(seed % 2 ? "pkHoja2" : "pkArbusto", clump(x, h + 0.42 * s, y, 0.3 * s, seed, 0.8));
}

/**
 * (t74) Moto de calle (tipo 125 cc) detallada: llantas con rin y radios, horquilla, manubrio con
 * espejos, farola, tanque, sillín, guardabarros, motor con aletas, exhosto cromado, pata lateral
 * (inclinada sobre ella).  Local +x = hacia adelante.
 */
export function motoDetallada(put: Put, x: number, y: number, h: number, a: number, paint = "pkMotoRoja") {
  const p0 = placer(put, x, y, h, a);
  const p: Put = (n, g) => {
    g.rotateX(0.09);
    p0(n, g);
  };
  const wheel = (wx: number) => {
    const tire = new THREE.TorusGeometry(0.28, 0.05, 8, 24);
    tire.translate(wx, 0.33, 0);
    p("pkHierro", tire);
    const rim = new THREE.TorusGeometry(0.22, 0.014, 5, 24);
    rim.translate(wx, 0.33, 0);
    p("tInox", rim);
    const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10);
    hub.rotateX(Math.PI / 2);
    hub.translate(wx, 0.33, 0);
    p("tInox", hub);
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2;
      p("tInox", limb([wx, 0.33, (k % 2 ? 0.03 : -0.03)], [wx + 0.215 * Math.cos(t), 0.33 + 0.215 * Math.sin(t), 0], 0.004, 0.004, 3));
    }
    // disco / tambor de freno
    const drum = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12);
    drum.rotateX(Math.PI / 2);
    drum.translate(wx, 0.33, 0.06);
    p("tGasGris", drum);
  };
  wheel(0.68);
  wheel(-0.62);
  // horquilla y manubrio
  for (const s of [-0.07, 0.07]) p("tInox", limb([0.68, 0.33, s], [0.5, 0.95, s], 0.022, 0.026, 8));
  p("pkHierro", limb([0.5, 0.97, -0.36], [0.5, 0.97, 0.36], 0.014, 0.014, 6));
  for (const s of [-1, 1]) {
    p("pkHierro", limb([0.5, 0.97, s * 0.3], [0.48, 0.97, s * 0.38], 0.02, 0.02, 6));
    p("pkHierro", limb([0.5, 0.98, s * 0.2], [0.44, 1.2, s * 0.26], 0.006, 0.006, 4));
    const m = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10);
    m.rotateZ(Math.PI / 2);
    m.translate(0.44, 1.22, s * 0.27);
    p("pkHierro", m);
  }
  // farola y tablero
  const lamp = new THREE.CylinderGeometry(0.075, 0.065, 0.1, 12);
  lamp.rotateZ(Math.PI / 2);
  lamp.translate(0.6, 0.88, 0);
  p("pkHierro", lamp);
  const lens = new THREE.CircleGeometry(0.06, 12);
  lens.rotateY(Math.PI / 2);
  lens.translate(0.652, 0.88, 0);
  p("tPlastico", lens);
  p("pkHierro", box(0.44, 0.95, -0.07, 0.52, 1.02, 0.07));
  // guardabarros
  const ff = new THREE.TorusGeometry(0.31, 0.06, 4, 10, Math.PI * 0.55);
  ff.scale(1, 1, 0.9);
  ff.rotateZ(Math.PI * 0.2);
  ff.translate(0.68, 0.33, 0);
  p(paint, ff);
  const rf = new THREE.TorusGeometry(0.32, 0.07, 4, 10, Math.PI * 0.5);
  rf.rotateZ(Math.PI * 0.45);
  rf.translate(-0.62, 0.33, 0);
  p(paint, rf);
  // chasis: tubo principal
  p("pkHierro", limb([0.48, 0.88, 0], [0.05, 0.55, 0], 0.03, 0.03, 6));
  p("pkHierro", limb([0.05, 0.55, 0], [-0.62, 0.33, 0], 0.025, 0.025, 6));
  for (const s of [-0.1, 0.1]) p("tInox", limb([-0.62, 0.33, s], [-0.2, 0.42, s], 0.016, 0.016, 5));
  for (const s of [-0.1, 0.1]) p("pkHierro", limb([-0.55, 0.36, s], [-0.42, 0.78, s], 0.025, 0.025, 6)); // amortiguadores
  // tanque (elipsoide)
  const tank = new THREE.SphereGeometry(0.2, 14, 10);
  tank.scale(1.25, 0.62, 0.78);
  tank.translate(0.22, 0.85, 0);
  p(paint, tank);
  // sillín y tapas laterales
  const seat = new THREE.CapsuleGeometry(0.11, 0.42, 4, 10);
  seat.rotateZ(Math.PI / 2);
  seat.scale(1, 0.55, 1);
  seat.translate(-0.24, 0.86, 0);
  p("pkHierro", seat);
  p(paint, box(-0.38, 0.62, -0.13, -0.05, 0.8, 0.13));
  p(paint, box(-0.72, 0.74, -0.08, -0.4, 0.8, 0.08)); // colín
  p("tPlasticoRojo", box(-0.79, 0.72, -0.05, -0.72, 0.8, 0.05)); // stop
  p("pkHierro", box(-0.78, 0.55, -0.1, -0.72, 0.72, 0.1)); // placa / soporte
  p("tPlastico", box(-0.785, 0.56, -0.09, -0.778, 0.68, 0.09));
  // motor con aletas
  p("tGasGris", box(-0.12, 0.3, -0.12, 0.2, 0.55, 0.12));
  for (let k = 0; k < 5; k++) p("tInox", box(0.12, 0.42 + k * 0.035, -0.1, 0.3, 0.435 + k * 0.035, 0.1));
  const cover = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14);
  cover.rotateX(Math.PI / 2);
  cover.translate(0.02, 0.4, 0.14);
  p("tInox", cover);
  // exhosto
  p("tInox", limb([0.24, 0.42, 0.06], [0.1, 0.24, 0.16], 0.022, 0.022, 6));
  p("tInox", limb([0.1, 0.24, 0.16], [-0.35, 0.3, 0.18], 0.022, 0.022, 6));
  p("tInox", limb([-0.35, 0.3, 0.18], [-0.75, 0.42, 0.18], 0.045, 0.05, 10));
  // estribos y pata lateral
  for (const s of [-1, 1]) p("pkHierro", box(-0.02, 0.3, s * 0.12, 0.06, 0.33, s * 0.24));
  p("pkHierro", limb([-0.05, 0.3, -0.12], [-0.15, 0.0, -0.32], 0.012, 0.012, 4));
}

/**
 * (t74) Arbusto ornamental pequeño de matera (0.5–0.9 m): cientos de hojas pequeñas (tarjetas
 * de hoja plegadas por la nervadura, 6–12 cm) en copa densa, con variación de verdes (y algunas
 * hojas vino / amarillentas tipo croto), tallitos y, si flores, racimos de florecitas rojas.
 */
export function arbusto(put: Put, x: number, y: number, h: number, H: number, R: number, seed: number, flores: boolean, croto = false) {
  const r = rng(seed);
  const greens = croto ? ["tHoja2", "tHoja3", "tHojaAmarilla", "tHojaVino", "tHoja1"] : ["tHoja1", "tHoja2", "tHoja3", "tHoja4", "tHoja2"];
  const acc: Record<string, number[]> = {};
  const push = (m: string, ...v: number[]) => (acc[m] ??= []).push(...v);
  const cyH = h + H * 0.52;
  const ry = H * 0.5;
  const n = Math.round(1000 * (R / 0.35) * (H / 0.7));
  const dir = new THREE.Vector3();
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const leaf = (px: number, py: number, pz: number, d: THREE.Vector3, L: number, W: number, m: string) => {
    X.crossVectors(d, up);
    if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
    X.normalize().applyAxisAngle(d, (r() - 0.5) * 1.6);
    Y.crossVectors(X, d).normalize();
    const f = W * 0.18;
    const P = (lx: number, ly: number, lz: number) => [px + X.x * lx + Y.x * ly + d.x * lz, py + X.y * lx + Y.y * ly + d.y * lz, pz + X.z * lx + Y.z * ly + d.z * lz];
    const B = P(0, 0, 0);
    const Lp = P(-W / 2, -f, L * 0.42);
    const Rp = P(W / 2, -f, L * 0.42);
    const T = P(0, -f * 0.4, L);
    push(m, ...B, ...Lp, ...T, ...B, ...T, ...Rp);
  };
  // tallitos desde la base
  for (let k = 0; k < 7; k++) {
    const a = r() * Math.PI * 2;
    const d = R * (0.3 + r() * 0.4);
    put("tTallo", limb([x, h, y], [x + Math.cos(a) * d * 0.6, cyH - ry * 0.3, y + Math.sin(a) * d * 0.6], 0.01, 0.005, 4));
  }
  for (let i = 0; i < n; i++) {
    // punto en la copa (elipsoide), más denso hacia la superficie
    dir.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (dir.lengthSq() > 1 || dir.lengthSq() < 0.01) {
      i--;
      continue;
    }
    dir.normalize();
    if (dir.y < -0.55) dir.y = -0.55 + r() * 0.2;
    const s = 0.4 + 0.6 * Math.sqrt(r());
    const px = x + dir.x * R * s;
    const py = cyH + dir.y * ry * s;
    const pz = y + dir.z * R * s;
    // la hoja apunta hacia afuera y un poco arriba, con caída
    const d = new THREE.Vector3(dir.x + (r() - 0.5) * 0.6, dir.y * 0.5 + 0.35 + (r() - 0.5) * 0.6, dir.z + (r() - 0.5) * 0.6).normalize();
    const L = 0.07 + r() * 0.06;
    const m = greens[Math.floor(r() * greens.length)];
    leaf(px - d.x * L * 0.4, py - d.y * L * 0.4, pz - d.z * L * 0.4, d, L, L * (croto ? 0.42 : 0.6), m);
  }
  if (flores) {
    const nf = Math.round(16 * (R / 0.35));
    for (let i = 0; i < nf; i++) {
      dir.set(r() * 2 - 1, r() * 0.9 + 0.1, r() * 2 - 1).normalize();
      const cx = x + dir.x * R * 0.98;
      const cy = cyH + dir.y * ry * 0.98;
      const cz = y + dir.z * R * 0.98;
      const nrm = new THREE.Vector3(dir.x, dir.y + 0.4, dir.z).normalize();
      const np = 5 + Math.floor(r() * 3);
      for (let k = 0; k < np; k++) {
        // florecita: 5 pétalos cortos alrededor del centro
        const ox = (r() - 0.5) * 0.06;
        const oz = (r() - 0.5) * 0.06;
        const fx = cx + ox;
        const fy = cy + (r() - 0.5) * 0.03;
        const fz = cz + oz;
        for (let p = 0; p < 5; p++) {
          const a0 = (p / 5) * Math.PI * 2 + r();
          X.set(Math.cos(a0), 0, Math.sin(a0));
          X.sub(nrm.clone().multiplyScalar(X.dot(nrm))).normalize();
          const pd = X.clone().add(nrm.clone().multiplyScalar(0.25)).normalize();
          leaf(fx, fy, fz, pd, 0.016, 0.014, "tFlorRoja");
        }
        push("tFlorCentro", fx, fy + 0.006, fz, fx + 0.004, fy + 0.006, fz + 0.006, fx + 0.007, fy + 0.006, fz - 0.003);
      }
    }
  }
  for (const [m, pos] of Object.entries(acc)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    put(m, g);
  }
}
