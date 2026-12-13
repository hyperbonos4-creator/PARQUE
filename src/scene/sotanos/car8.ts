/**
 * Sculpted cars and motos: a faithful port of the ALMENDRO3D vehicle generators
 * (visionyx.duckdns.org/almendra: Z2 car body, J2 motorbike, Q2 materials), t55.
 *
 *  - Body: a closed loft of rounded-rectangle sections along the car (Fritsch–Carlson monotone
 *    profile for roof/hood/bottom, wheel-arch cut-outs, rounded nose and tail caps).
 *  - Greenhouse: a second loft (glass) with painted roof panel, A/B/C pillars and belt chrome.
 *  - Lamps, grille, skirts, door shut lines, handles: "decals" projected on the body surface,
 *    so they follow its curvature (no boxes stuck on the shell).
 *  - Wheels: lathe tyre, dished rim with 5 double spokes, brake disc, hub cap.
 *  - Moto: torus tyres with spoked rims and disc, fork, frame, finned engine, exhaust, tank,
 *    seat, headlamp, bars, mirrors, side stand; leaned on the stand.
 *
 * Each car's lowest tyre vertex is exactly y = 0 (parkingFleet audits it); x is the nose
 * direction, z the width.
 */
import * as THREE from "three";
import { CAR_SPEC, type CarKind } from "../../parkingFleet.ts";

export interface Part {
  key: string;
  geo: THREE.BufferGeometry;
}

type V3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Fritsch–Carlson monotone cubic through (x, y) points. */
function mono(pts: number[][]) {
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const d: number[] = [];
  const m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Skin of a grid of rings (rows along the car), outward-facing triangles, smooth normals. */
function gridGeo(P: V3[][], closed: boolean, centre?: (x: number, row: number) => V3) {
  const ni = P.length;
  const nj = P[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const row of P) for (const p of row) pos.push(p.x, p.y, p.z);
  if (!centre) {
    const cen = P.map((row) => {
      const c = new THREE.Vector3();
      row.forEach((p) => c.add(p));
      return c.multiplyScalar(1 / row.length);
    });
    centre = (_x, i) => cen[i];
  }
  const id = (i: number, j: number) => i * nj + (j % nj);
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const N = new THREE.Vector3();
  const O = new THREE.Vector3();
  const jm = closed ? nj : nj - 1;
  for (let i = 0; i < ni - 1; i++) {
    for (let j = 0; j < jm; j++) {
      const a = P[i][j];
      const b = P[i + 1][j];
      const c = P[i + 1][(j + 1) % nj];
      const d = P[i][(j + 1) % nj];
      A.subVectors(c, a);
      B.subVectors(d, b);
      N.crossVectors(A, B);
      O.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2).sub(centre((a.x + c.x) / 2, i));
      if (N.dot(O) >= 0) idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
      else idx.push(id(i, j), id(i + 1, j + 1), id(i + 1, j), id(i, j), id(i, j + 1), id(i + 1, j + 1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Bilinear sampler of a loft: (x along the car, ring parameter u). */
function sampler(rows: V3[][], xs: number[], closed: boolean) {
  const n = rows[0].length;
  const last = rows.length - 1.0001;
  const rowAt = (o: number) => {
    if (o <= xs[0]) return 0;
    if (o >= xs[xs.length - 1]) return xs.length - 1.0001;
    let a = 0;
    while (o > xs[a + 1]) a++;
    return a + (o - xs[a]) / (xs[a + 1] - xs[a]);
  };
  return (o: number, a: number) => {
    const l = Math.min(rowAt(o), last);
    const c = Math.floor(l);
    const h = l - c;
    const u = closed ? ((a % n) + n) % n : Math.max(0, Math.min(n - 1.0001, a));
    const d = Math.floor(u);
    const f = u - d;
    const p = closed ? (d + 1) % n : Math.min(n - 1, d + 1);
    const out = new THREE.Vector3();
    const add = (row: number, j: number, w: number) => out.addScaledVector(rows[Math.min(row, rows.length - 1)][j], w);
    add(c, d, (1 - h) * (1 - f));
    add(c + 1, d, h * (1 - f));
    add(c, p, (1 - h) * f);
    add(c + 1, p, h * f);
    return out;
  };
}

/** Rounded section of the body (half width, top, bottom, top radius, bottom radius, belly bulge). */
function ringRR(hw: number, top: number, bot: number, rt: number, rb: number, bulge: number) {
  rt = Math.max(0.005, Math.min(rt, hw * 0.9, (top - bot) * 0.55));
  rb = Math.max(0.004, Math.min(rb, hw * 0.5, (top - bot) * 0.3));
  const half: number[][] = [];
  for (const a of [-90, -60, -30, 0]) {
    const t = (a * Math.PI) / 180;
    half.push([hw - rb + rb * Math.cos(t), bot + rb + rb * Math.sin(t)]);
  }
  for (const f of [0.25, 0.5, 0.75]) {
    const y = bot + rb + (top - rt - bot - rb) * f;
    half.push([hw + bulge * Math.sin(Math.PI * f), y]);
  }
  for (const a of [0, 22.5, 45, 67.5, 90]) {
    const t = (a * Math.PI) / 180;
    half.push([hw - rt + rt * Math.cos(t), top - rt + rt * Math.sin(t)]);
  }
  const R: number[][] = [[0, bot]];
  for (const p of half) R.push(p);
  R.push([0, top]);
  for (let k = half.length - 1; k >= 0; k--) R.push([-half[k][0], half[k][1]]);
  return R;
}

/** Greenhouse section: flared sides, rounded shoulder and a crowned roof. */
function ringGH(hwB: number, hwT: number, yb: number, h: number, crown: number) {
  const rc = Math.max(0.004, Math.min(0.09, h * 0.45));
  const ys = yb + Math.max(0.001, h - rc);
  const half: number[][] = [];
  for (const f of [0, 0.25, 0.5, 0.75, 1]) half.push([hwB + (hwT - hwB) * f, yb + (ys - yb) * f]);
  for (const a of [22.5, 45, 67.5, 90]) {
    const t = (a * Math.PI) / 180;
    half.push([hwT - rc + rc * Math.cos(t), ys + rc * Math.sin(t)]);
  }
  half.push([(hwT - rc) * 0.5, yb + h + crown * 0.75]);
  half.push([0, yb + h + crown]);
  const R: number[][] = [];
  for (let k = 0; k < half.length; k++) R.push([-half[k][0], half[k][1]]);
  for (let k = half.length - 2; k >= 0; k--) R.push([half[k][0], half[k][1]]);
  return R;
}

/** Offset skin of a loft over a rectangle of its (x, u) domain: lamps, grilles, lines, handles. */
function decal(surf: (x: number, u: number) => V3, axis: (x: number) => V3, x0: number, x1: number, u0: number, u1: number, nx: number, nu: number, off: number) {
  const rows: V3[][] = [];
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    const row: V3[] = [];
    for (let j = 0; j <= nu; j++) {
      const u = u0 + ((u1 - u0) * j) / nu;
      const p = surf(x, u);
      const a = surf(x + 0.001, u).sub(surf(x - 0.001, u));
      const b = surf(x, u + 0.01).sub(surf(x, u - 0.01));
      const n = new THREE.Vector3().crossVectors(a, b);
      if (n.lengthSq() < 1e-14) n.subVectors(p, axis(x));
      n.normalize();
      if (n.dot(tmp.subVectors(p, axis(x))) < 0) n.negate();
      row.push(p.addScaledVector(n, off));
    }
    rows.push(row);
  }
  return gridGeo(rows, false, axis);
}

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** Box of length |a-b| along the segment, section t × n. */
function beam(a: V3, b: V3, t: number, n?: number) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.BoxGeometry(dir.length(), t, n ?? t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

/** Cylinder of radius t along the segment. */
function rod(a: V3, b: V3, t: number, seg = 10) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(t, t, dir.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

function minYOf(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  let m = Infinity;
  for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i));
  return m;
}

/** Reverse the winding and normals of a geometry (so it faces the other way). */
function flip(g: THREE.BufferGeometry) {
  const idx = g.getIndex();
  if (idx) {
    const a = idx.array as Uint16Array | Uint32Array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1];
      a[i + 1] = a[i + 2];
      a[i + 2] = t;
    }
    idx.needsUpdate = true;
  }
  const n = g.getAttribute("normal");
  if (n) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

export function buildCar8(kind: CarKind): Part[] {
  const sp = CAR_SPEC[kind];
  const { L, W, H, wb, r, fo, gc, belt, hood } = sp;
  const out: Part[] = [];
  const e = (key: string, geo: THREE.BufferGeometry) => out.push({ key, geo });
  const notch = kind === "sedan";
  const suvLike = kind === "suv" || kind === "cuv";
  // the rounded nose and tail caps add 5.2 cm at each end: the overall length stays CAR_SPEC.L
  const Lb = L - 0.104;
  const p = -Lb / 2; // tail
  const x = Lb / 2; // nose
  const g = x - fo; // front axle
  const m = g - wb; // rear axle
  const ar = r + 0.075; // wheel arch radius
  const b = g - (suvLike ? 0.5 : 0.62); // base of the windscreen
  const F = b - sp.ws; // front of the roof
  let w: number;
  let T: number;
  if (notch) {
    w = F - sp.roofL;
    T = w - sp.rw;
  } else {
    T = p + 0.1;
    w = T + sp.rw;
  }
  const q = (gc + H) / 2;
  const axis = (s: number) => v3(Math.max(p + 0.9, Math.min(x - 0.9, s)), q * 0.7, 0);
  const prof = notch
    ? [[p, sp.tail], [p + 0.16, sp.trunk - 0.02], [p + 0.45, sp.trunk], [T, belt + 0.01], [b, belt], [b + 0.4, hood + 0.03], [x - 0.45, hood - 0.03], [x - 0.14, hood - 0.14], [x, sp.nose]]
    : [[p, sp.tail], [p + 0.08, belt - 0.01], [T + 0.05, belt], [b, belt], [b + 0.4, hood + 0.03], [x - 0.45, hood - 0.03], [x - 0.14, hood - 0.14], [x, sp.nose]];
  const top = mono(prof);
  const bottom = (s: number) => {
    let d: number = gc;
    const fromNose = x - s;
    const fromTail = s - p;
    if (fromNose < 0.35) d = gc + 0.11 * Math.pow(1 - fromNose / 0.35, 2);
    if (fromTail < 0.3) d = gc + 0.09 * Math.pow(1 - fromTail / 0.3, 2);
    for (const a of [g, m]) {
      const dx = Math.abs(s - a);
      if (dx < ar) d = Math.max(d, r + Math.sqrt(ar * ar - dx * dx));
    }
    return d;
  };
  const halfW = (s: number) => {
    const d = Math.min(x - s, s - p);
    let hw = W / 2;
    if (d < 0.5) {
      const a = 1 - d / 0.5;
      hw -= 0.11 * (1 - Math.sqrt(Math.max(0, 1 - a * a)));
    }
    return hw;
  };
  // stations along the car, denser around the arches and the shut lines
  const pe: number[] = [];
  for (let s = p; s <= x + 1e-6; s += 0.13) pe.push(s);
  pe.push(x);
  for (const a of [g, m]) {
    for (let d = 0; d <= 10; d++) pe.push(a + ar * Math.cos((Math.PI * d) / 10));
    pe.push(a - ar - 0.004, a + ar + 0.004);
  }
  const Me = b - 0.06; // front door shut line
  const ee = (F + w) / 2 + (suvLike ? 0.05 : 0); // B pillar
  const Ie = Math.max(m + ar + 0.05, T + 0.1); // rear door shut line
  [Me, ee, Ie].forEach((s) => pe.push(s - 0.006, s, s + 0.006));
  const ve = [...new Set(pe.map((s) => Math.round(s * 2000) / 2000))].filter((s) => s >= p && s <= x).sort((a, c) => a - c);
  const Ze: number[] = [];
  for (const s of ve) if (!Ze.length || s - Ze[Ze.length - 1] > 0.0035) Ze.push(s);
  const caps = [[0.012, 0.975], [0.026, 0.92], [0.038, 0.8], [0.046, 0.55], [0.05, 0.25], [0.052, 0]];
  const section = (s: number) => ringRR(halfW(s), top(s), bottom(s), suvLike ? 0.14 : 0.12, 0.06, 0.012).map(([z, y]) => v3(s, y, z));
  const rows: V3[][] = [];
  const rx: number[] = [];
  {
    const S = section(p);
    const mid = (top(p) + bottom(p)) / 2;
    for (let i = caps.length - 1; i >= 0; i--) {
      const [dx, k] = caps[i];
      rows.push(S.map((q2) => v3(p - dx, mid + (q2.y - mid) * k, q2.z * k)));
      rx.push(p - dx);
    }
  }
  for (const s of Ze) {
    rows.push(section(s));
    rx.push(s);
  }
  {
    const S = section(x);
    const mid = (top(x) + bottom(x)) / 2;
    for (const [dx, k] of caps) {
      rows.push(S.map((q2) => v3(x + dx, mid + (q2.y - mid) * k, q2.z * k)));
      rx.push(x + dx);
    }
  }
  e("paint", gridGeo(rows, true));
  const body = sampler(rows, rx, true);

  // greenhouse
  const gh = notch
    ? [[T, belt - 0.01], [T + 0.25, belt + 0.16], [w, H - 0.035], [(w + F) / 2, H], [F, H - 0.035], [b - 0.3, belt + 0.2], [b, belt - 0.01]]
    : [[T, belt - 0.01], [T + 0.1, belt + 0.32], [w, H - 0.03], [(w + F) / 2, H], [F, H - 0.035], [b - 0.3, belt + 0.2], [b, belt - 0.01]];
  const ghTop = mono(gh);
  const Wg = W / 2 - (suvLike ? 0.15 : 0.13);
  const Wt = W / 2 - (suvLike ? 0.27 : 0.3);
  const gs: number[] = [];
  for (let s = T; s <= b + 1e-6; s += 0.11) gs.push(s);
  gs.push(b, w, F, ee - 0.045, ee + 0.045, T + 0.003, b - 0.003);
  const gu = [...new Set(gs.map((s) => Math.round(s * 2000) / 2000))].filter((s) => s >= T && s <= b).sort((a, c) => a - c);
  const pt: number[] = [];
  for (const s of gu) if (!pt.length || s - pt[pt.length - 1] > 0.003) pt.push(s);
  const Ve = belt - 0.012;
  const gRows = pt.map((s) => {
    const d = Math.max(0.002, ghTop(s) - Ve);
    const k = Math.min(1, Math.min(s - T, b - s) / 0.25);
    return ringGH(Wg - 0.04 * (1 - k), Wt, Ve, d, 0.025 * Math.min(1, d / 0.3)).map(([z, y]) => v3(s, y, z));
  });
  e("glass", gridGeo(gRows, false));
  const glass = sampler(gRows, pt, false);

  const onBody = (mat: string, x0: number, x1: number, u0: number, u1: number, nx: number, nu: number, off: number) => e(mat, decal(body, axis, x0, x1, u0, u1, nx, nu, Math.max(off * 2, 0.007)));
  const onGlass = (mat: string, x0: number, x1: number, u0: number, u1: number, nx: number, nu: number, off: number) => e(mat, decal(glass, axis, x0, x1, u0, u1, nx, nu, Math.max(off * 2, 0.008)));

  // roof panel, A pillars, C pillars, B pillar bands
  onGlass("paint", F - 0.02, w + 0.02, 4.6, 15.4, 14, 10, 0.006);
  for (const [s, d] of [[3.4, 6.2], [13.8, 16.6]]) {
    onGlass("paint", F - 0.03, b - 0.02, s, d, 12, 3, 0.006);
    onGlass("paint", T + 0.002, w + (notch ? 0.3 : 0.16), notch ? (s < 10 ? 0 : 14) : s, notch ? (s < 10 ? 6.2 : 20) : d, 10, 6, 0.006);
  }
  if (!notch) {
    onGlass("paint", T + 0.001, T + 0.085, 0, 20, 4, 20, 0.006);
    onGlass("lightR", T + 0.085, T + 0.095, 9.3, 10.7, 1, 2, 0.008);
  }
  for (const [s, d] of [[0, 5.2], [14.8, 20]]) onGlass("trim", ee - 0.04, ee + 0.04, s, d, 2, 6, 0.007);
  // chrome belt-line strips
  for (const s of [-1, 1]) e("chrome", box(b - T - 0.25, 0.018, 0.012, (b + T) / 2 - 0.05, belt - 0.004, s * (Wg + 0.004)));
  // headlamps (with eyebrow), tail lamps, grille and intakes
  const ut = x + 0.03;
  const ke = p - 0.03;
  for (const [s, d] of [[7, 10.6], [15.4, 19]]) {
    onBody("lightF", x - 0.24, ut, s, d, 8, 5, 0.004);
    onBody("trim", x - 0.25, ut + 0.004, s - 0.25, s, 6, 1, 0.003);
  }
  for (const [s, d] of [[7.2, 10.2], [15.8, 18.8]]) onBody("lightR", ke, p + (notch ? 0.18 : 0.12), s, d, 8, 4, 0.004);
  onBody("trim", x + 0.038, x + 0.049, 10.6, 15.4, 2, 8, 0.004);
  onBody("trim", x + 0.03, x + 0.047, 1.2, -1.2, 2, 6, 0.004);
  onBody("trim", p - 0.047, p - 0.03, 1.2, -1.2, 2, 6, 0.004);
  // side skirts, door shut lines, handles
  for (const [s, d] of [[2.6, 4.4], [21.6, 23.4]]) onBody("trim", m + ar + 0.02, g - ar - 0.02, s, d, 6, 2, 0.003);
  for (const s of [Me, ee, Ie]) for (const [d, y] of [[4.6, 11.6], [14.4, 21.4]]) onBody("trim", s - 0.004, s + 0.004, d, y, 1, 8, 0.0025);
  for (const s of [ee - 0.2, Ie - 0.22]) for (const d of [7.85, 18.15]) onBody("chrome", s - 0.07, s + 0.07, d - 0.12, d + 0.12, 2, 1, 0.012);
  // number plates (Colombian yellow)
  {
    const yf = (top(x) + bottom(x)) / 2 - 0.1;
    const yr = (top(p) + bottom(p)) / 2 - (notch ? 0.02 : 0.08);
    e("plate", box(0.012, 0.11, 0.42, x + 0.049, yf, 0));
    e("trim", box(0.006, 0.125, 0.44, x + 0.044, yf, 0));
    e("plate", box(0.012, 0.11, 0.33, p - 0.049, yr, 0));
    e("trim", box(0.006, 0.125, 0.35, p - 0.044, yr, 0));
  }
  // door mirrors
  for (const s of [-1, 1]) {
    const mx = b - 0.12;
    const my = belt + 0.1;
    const mz = s * (Wg + 0.13);
    const sph = new THREE.SphereGeometry(1, 10, 6);
    sph.scale(0.075, 0.06, 0.1);
    sph.translate(mx, my, mz);
    e("paint", sph);
    e("trim", beam(v3(mx + 0.02, my - 0.04, s * (Wg + 0.02)), v3(mx, my - 0.02, mz), 0.03, 0.05));
    const mg = new THREE.CircleGeometry(1, 14);
    mg.scale(0.1, 0.05, 1);
    mg.rotateY(-Math.PI / 2);
    mg.translate(mx - 0.091, my, mz);
    e("glass", mg);
  }
  if (suvLike) for (const s of [-1, 1]) e("trim", box(sp.roofL * 0.8, 0.03, 0.03, (F + w) / 2, H + 0.035, s * (Wt - 0.1)));
  else e("trim", box(0.12, 0.04, 0.05, w + 0.12, H + 0.01, 0));

  // wheels: lathe tyre, dished rim, brake disc, hub cap, 5 double spokes, arch liner
  const tw = suvLike ? 0.245 : 0.215;
  const rimR = r * 0.64;
  const tyreProfile = [[rimR, -tw / 2], [r - 0.045, -tw / 2], [r - 0.008, -tw / 2 + 0.03], [r, 0], [r - 0.008, tw / 2 - 0.03], [r - 0.045, tw / 2], [rimR, tw / 2]].map(([a, c]) => new THREE.Vector2(a, c));
  const rimProfile = [[0.05, 0], [rimR * 0.55, -0.012], [rimR - 0.012, -0.03], [rimR, -0.005], [rimR + 0.006, 0.006]].map(([a, c]) => new THREE.Vector2(a, c));
  for (const ax of [g, m]) {
    for (const side of [-1, 1]) {
      const zc = side * (W / 2 - tw / 2 - 0.035);
      const zAt = (d: number) => zc + side * d;
      const tyre = new THREE.LatheGeometry(tyreProfile, 20);
      tyre.rotateX(Math.PI / 2);
      tyre.translate(ax, r, zc);
      e("tire", tyre);
      const rim = new THREE.LatheGeometry(rimProfile, 16);
      rim.rotateX(Math.PI / 2);
      if (side < 0) rim.scale(1, 1, -1);
      rim.translate(ax, r, zAt(tw / 2 - 0.012));
      e("rim", rim);
      const disc = new THREE.CylinderGeometry(rimR - 0.03, rimR - 0.03, 0.02, 14);
      disc.rotateX(Math.PI / 2);
      disc.translate(ax, r, zAt(tw / 2 - 0.06));
      e("trim", disc);
      const hub = new THREE.CylinderGeometry(0.045, 0.05, 0.02, 10);
      hub.rotateX(Math.PI / 2);
      hub.translate(ax, r, zAt(tw / 2));
      e("rim", hub);
      for (let k = 0; k < 10; k++) {
        const a = Math.floor(k / 2) * ((Math.PI * 2) / 5) + (k % 2 ? 0.16 : -0.16) + (ax > 0 ? 0.3 : 0);
        const sk = beam(v3(ax + Math.cos(a) * 0.05, r + Math.sin(a) * 0.05, 0), v3(ax + Math.cos(a) * (rimR - 0.008), r + Math.sin(a) * (rimR - 0.008), 0), 0.028, 0.022);
        sk.translate(0, 0, zAt(tw / 2 - 0.006 - 0.01 * (k % 2)));
        e("rim", sk);
      }
      // dark arch liner (faces down into the arch)
      const liner = new THREE.CylinderGeometry(ar - 0.006, ar - 0.006, W - 0.26, 10, 1, true, Math.PI - 1.3, 2.6);
      liner.rotateX(Math.PI / 2);
      liner.translate(ax, r, 0);
      e("trim", flip(liner));
    }
  }
  return out;
}

/** Modern naked bike (ALMENDRO3D J2): leaned on its side stand, tyres and stand on y = 0, centred on z = 0. */
export function buildMoto8(): Part[] {
  const R = 0.31;
  const xF = 0.69;
  const xR = -0.69;
  const out: Part[] = [];
  const add = (key: string, geo: THREE.BufferGeometry) => out.push({ key, geo });
  for (const mx of [xF, xR]) {
    const tyre = new THREE.TorusGeometry(R - 0.055, 0.055, 10, 28);
    tyre.translate(mx, R, 0);
    add("tire", tyre);
    const rim = new THREE.TorusGeometry(R - 0.105, 0.014, 6, 24);
    rim.translate(mx, R, 0);
    add("rim", rim);
    const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12);
    hub.rotateX(Math.PI / 2);
    hub.translate(mx, R, 0);
    add("rim", hub);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.2;
      add("rim", beam(v3(mx, R, 0), v3(mx + Math.cos(a) * (R - 0.11), R + Math.sin(a) * (R - 0.11), 0), 0.022, 0.012));
    }
    const disc = new THREE.CylinderGeometry(0.12, 0.12, 0.008, 18);
    disc.rotateX(Math.PI / 2);
    disc.translate(mx, R, 0.07);
    add("chrome", disc);
  }
  const head = v3(0.47, 0.96, 0);
  for (const s of [-1, 1]) {
    add("chrome", rod(v3(xF, R, s * 0.075), v3(head.x + 0.02, head.y - 0.02, s * 0.075), 0.022));
    add("trim", rod(v3(-0.12, 0.42, s * 0.085), v3(xR, R, s * 0.085), 0.02));
  }
  add("trim", rod(head, v3(-0.12, 0.44, 0), 0.035));
  add("trim", rod(v3(0.3, 0.85, 0), v3(-0.55, 0.8, 0), 0.025));
  add("trim", rod(v3(-0.12, 0.44, 0), v3(-0.45, 0.8, 0), 0.022));
  add("trim", box(0.36, 0.28, 0.24, 0.05, 0.46, 0));
  for (let k = 0; k < 4; k++) add("chrome", box(0.2, 0.012, 0.25, 0.18, 0.5 + k * 0.045, 0));
  add("chrome", rod(v3(0.2, 0.36, 0.08), v3(-0.25, 0.34, 0.15), 0.028));
  add("chrome", rod(v3(-0.25, 0.34, 0.15), v3(-0.72, 0.56, 0.17), 0.055, 14));
  const tank = new THREE.SphereGeometry(1, 18, 12);
  tank.scale(0.27, 0.13, 0.155);
  tank.rotateZ(-0.12);
  tank.translate(0.2, 0.89, 0);
  add("paint", tank);
  const seatG = new THREE.CapsuleGeometry(0.085, 0.42, 4, 10);
  seatG.rotateZ(Math.PI / 2 - 0.06);
  seatG.scale(1, 0.7, 1.1);
  seatG.translate(-0.22, 0.88, 0);
  add("trim", seatG);
  add("paint", box(0.34, 0.1, 0.16, -0.52, 0.86, 0));
  add("lightR", box(0.03, 0.05, 0.1, -0.7, 0.86, 0));
  const fF = new THREE.TorusGeometry(R + 0.03, 0.025, 4, 12, Math.PI * 0.55);
  fF.scale(1, 1, 3.2);
  fF.rotateZ(Math.PI * 0.18);
  fF.translate(xF, R, 0);
  add("paint", fF);
  const fR = new THREE.TorusGeometry(R + 0.04, 0.025, 4, 12, Math.PI * 0.45);
  fR.scale(1, 1, 3.2);
  fR.rotateZ(Math.PI * 0.5);
  fR.translate(xR, R, 0);
  add("trim", fR);
  const bucket = new THREE.CylinderGeometry(0.085, 0.07, 0.08, 16);
  bucket.rotateZ(Math.PI / 2);
  bucket.translate(0.6, 0.93, 0);
  add("trim", bucket);
  const lens = new THREE.CircleGeometry(0.075, 16);
  lens.rotateY(Math.PI / 2);
  lens.translate(0.642, 0.93, 0);
  add("lightF", lens);
  add("trim", box(0.08, 0.06, 0.14, 0.5, 1.03, 0));
  add("trim", rod(v3(0.44, 1.06, -0.37), v3(0.44, 1.06, 0.37), 0.014));
  for (const s of [-1, 1]) {
    add("trim", rod(v3(0.44, 1.06, s * 0.3), v3(0.44, 1.06, s * 0.38), 0.02));
    add("chrome", rod(v3(0.44, 1.07, s * 0.22), v3(0.4, 1.25, s * 0.27), 0.007));
    add("chrome", box(0.02, 0.05, 0.08, 0.4, 1.26, s * 0.28));
  }
  for (const s of [-1, 1]) add("trim", rod(v3(-0.02, 0.34, s * 0.1), v3(-0.02, 0.34, s * 0.2), 0.012));
  add("plate", box(0.01, 0.12, 0.17, -0.76, 0.74, 0));
  // side stand
  const lean = -0.1;
  const sx = -0.3;
  const sy = sx * Math.tan(lean);
  add("kick", rod(v3(-0.05, 0.38, -0.11), v3(-0.12, sy + 0.01, sx), 0.012));
  for (const p of out) p.geo.rotateX(lean);
  // tyres on y = 0, whole bike centred on z = 0, stand foot exactly on the floor
  let ty = Infinity;
  for (const p of out) if (p.key === "tire") ty = Math.min(ty, minYOf(p.geo));
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of out) {
    const pos = p.geo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      z0 = Math.min(z0, pos.getZ(i));
      z1 = Math.max(z1, pos.getZ(i));
    }
  }
  const zc = (z0 + z1) / 2;
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const p of out) {
    const pos = p.geo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      x0 = Math.min(x0, pos.getX(i));
      x1 = Math.max(x1, pos.getX(i));
    }
  }
  const xc = (x0 + x1) / 2;
  for (const p of out) p.geo.translate(-xc, -ty, -zc);
  for (const p of out) if (p.key === "kick") p.geo.translate(0, -minYOf(p.geo), 0);
  return out;
}
