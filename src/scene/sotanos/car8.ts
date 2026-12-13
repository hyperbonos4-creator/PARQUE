/**
 * Sculpted cars and motos (ALMENDRO3D car8 / vehicles): Fritsch–Carlson lofts,
 * clearcoat paint via vertex colours, double-spoke wheels, torus tyres and a
 * side stand that lands on y = 0.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CAR_SPEC, type CarKind } from "../../parkingFleet.ts";

type Spec = (typeof CAR_SPEC)[CarKind];
export interface Part {
  key: string;
  geo: THREE.BufferGeometry;
}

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

function gridGeo(P: THREE.Vector3[][], closed: boolean) {
  const ni = P.length;
  const nj = P[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const row of P) for (const p of row) pos.push(p.x, p.y, p.z);
  const cen = P.map((row) => {
    const c = new THREE.Vector3();
    row.forEach((p) => c.add(p));
    return c.multiplyScalar(1 / row.length);
  });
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
      O.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2).sub(cen[i]);
      if (N.dot(O) >= 0) idx.push(id(i, j), id(i + 1, j), id(i + 1, (j + 1) % nj), id(i, j), id(i + 1, (j + 1) % nj), id(i, (j + 1) % nj));
      else idx.push(id(i, j), id(i + 1, (j + 1) % nj), id(i + 1, j), id(i, j), id(i, (j + 1) % nj), id(i + 1, (j + 1) % nj));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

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

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

function minYOf(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  let m = Infinity;
  for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i));
  return m;
}

function seat(g: THREE.BufferGeometry, y = 0) {
  g.translate(0, y - minYOf(g), 0);
  return g;
}

/** Lathe tyre + 5 double spokes + brake disc. Lowest vertex is exactly y = 0. */
function wheelPair(axleX: number, axleZ: number, R: number, width: number): Part[] {
  const pts = [
    new THREE.Vector2(R * 0.55, -width * 0.5),
    new THREE.Vector2(R * 0.78, -width * 0.48),
    new THREE.Vector2(R * 0.98, -width * 0.28),
    new THREE.Vector2(R, 0),
    new THREE.Vector2(R * 0.98, width * 0.28),
    new THREE.Vector2(R * 0.78, width * 0.48),
    new THREE.Vector2(R * 0.55, width * 0.5),
  ];
  const tire = new THREE.LatheGeometry(pts, 24);
  tire.rotateX(Math.PI / 2);
  tire.translate(axleX, R, axleZ);
  const disc = new THREE.CylinderGeometry(R * 0.42, R * 0.42, 0.012, 20);
  disc.rotateX(Math.PI / 2);
  disc.translate(axleX, R, axleZ);
  const hub = new THREE.CylinderGeometry(R * 0.14, R * 0.14, width * 0.55, 12);
  hub.rotateX(Math.PI / 2);
  hub.translate(axleX, R, axleZ);
  const spokes: THREE.BufferGeometry[] = [disc, hub];
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      const sp = new THREE.BoxGeometry(0.012, R * 0.5, 0.02);
      sp.translate(0, R * 0.28, s * 0.012);
      sp.rotateZ((i * 2 * Math.PI) / 5 + s * 0.08);
      sp.translate(axleX, R, axleZ);
      spokes.push(sp);
    }
  }
  const dy = -minYOf(tire);
  tire.translate(0, dy, 0);
  for (const g of spokes) g.translate(0, dy, 0);
  const rim = mergeGeometries(spokes, false) ?? disc;
  if (rim !== disc) for (const g of spokes) g.dispose();
  return [
    { key: "tire", geo: tire },
    { key: "rim", geo: rim },
  ];
}

function layout(t: Spec) {
  const xN = t.L / 2;
  const xT = -t.L / 2;
  const xF = xN - t.fo;
  const xR = xF - t.wb;
  const xCowl = xF - 0.1;
  const xRoofF = xCowl - t.ws;
  const xRoofR = Math.max(xT + 0.55, xRoofF - t.roofL);
  const halfW = mono([
    [xT, t.W * 0.16],
    [xT + 0.28, t.W * 0.42],
    [xR - 0.15, t.W * 0.5],
    [0, t.W * 0.5],
    [xF + 0.05, t.W * 0.48],
    [xN - 0.22, t.W * 0.36],
    [xN, t.W * 0.14],
  ]);
  const topY = mono([
    [xT, t.gc + 0.12],
    [xT + 0.22, t.tail * 0.78],
    [xRoofR, t.belt],
    [xRoofF, t.belt],
    [xCowl, t.hood],
    [xN - 0.08, t.nose],
    [xN, t.gc + 0.2],
  ]);
  const botY = (x: number) => {
    const arch = (ax: number) => {
      const u = Math.abs(x - ax) / (t.r * 1.2);
      return u < 1 ? t.r * (0.95 + 0.35 * u * u) : t.gc;
    };
    return Math.max(t.gc, arch(xF), arch(xR));
  };
  return { xN, xT, xF, xR, xCowl, xRoofF, xRoofR, halfW, topY, botY };
}

export function buildCar8(kind: CarKind): Part[] {
  const t = CAR_SPEC[kind];
  const L = layout(t);
  const out: Part[] = [];
  const n = 28;
  const rows: THREE.Vector3[][] = [];
  for (let i = 0; i <= n; i++) {
    const x = L.xT + ((L.xN - L.xT) * i) / n;
    const top = Math.max(L.topY(x), L.botY(x) + 0.12);
    const ring = ringRR(Math.max(0.08, L.halfW(x)), top, L.botY(x), 0.07, 0.04, 0.01);
    rows.push(ring.map(([z, y]) => new THREE.Vector3(x, y, z)));
  }
  out.push({ key: "paint", geo: gridGeo(rows, true) });
  const gRows: THREE.Vector3[][] = [];
  const g0 = L.xRoofR;
  const g1 = L.xCowl;
  for (let i = 0; i <= 14; i++) {
    const x = g0 + ((g1 - g0) * i) / 14;
    const u = i / 14;
    const crown = u < 0.15 || u > 0.82 ? 0.02 : 0.06;
    const yb = L.topY(x) - 0.02;
    const h = Math.max(0.12, t.H - yb - 0.02);
    const hw = Math.max(0.12, L.halfW(x) * 0.72);
    const ring = ringGH(hw * 0.92, hw * 0.78, yb, h, crown);
    gRows.push(ring.map(([z, y]) => new THREE.Vector3(x, y, z)));
  }
  out.push({ key: "glass", geo: gridGeo(gRows, true) });
  // painted roof cap and A-pillars so the glass reads as a cabin, not a blob
  const roof: THREE.Vector3[][] = [];
  for (let i = 0; i <= 10; i++) {
    const x = L.xRoofR + ((L.xRoofF - L.xRoofR) * i) / 10;
    const hw = Math.max(0.1, L.halfW(x) * 0.7);
    const y = t.H - 0.03;
    roof.push([
      new THREE.Vector3(x, y, -hw),
      new THREE.Vector3(x, t.H, -hw * 0.4),
      new THREE.Vector3(x, t.H, hw * 0.4),
      new THREE.Vector3(x, y, hw),
    ]);
  }
  out.push({ key: "paint", geo: gridGeo(roof, false) });
  const zP = (side: number) => side * (t.W * 0.5 - 0.04);
  out.push({ key: "trim", geo: box(L.xCowl - 0.03, t.belt - 0.02, zP(1) - 0.02, L.xCowl + 0.03, t.H - 0.08, zP(1) + 0.02) });
  out.push({ key: "trim", geo: box(L.xCowl - 0.03, t.belt - 0.02, zP(-1) - 0.02, L.xCowl + 0.03, t.H - 0.08, zP(-1) + 0.02) });
  // door cuts and handles
  for (const side of [1, -1]) {
    const z = side * (L.halfW(0) - 0.012);
    out.push({ key: "trim", geo: box(L.xR + 0.15, t.belt - 0.01, z - 0.008 * side, L.xF - 0.2, t.belt + 0.012, z) });
    out.push({ key: "trim", geo: box(L.xR + 0.35, t.gc + 0.08, z - 0.008 * side, L.xR + 0.37, t.belt - 0.04, z) });
    out.push({ key: "chrome", geo: box((L.xR + L.xF) / 2, t.belt - 0.16, z - 0.02 * side, (L.xR + L.xF) / 2 + 0.12, t.belt - 0.1, z + 0.012 * side) });
  }
  // mirrors
  const mz = t.W / 2 + 0.055;
  out.push({ key: "paint", geo: box(L.xCowl - 0.02, t.belt + 0.02, mz - 0.08, L.xCowl + 0.14, t.belt + 0.12, mz) });
  out.push({ key: "paint", geo: box(L.xCowl - 0.02, t.belt + 0.02, -mz, L.xCowl + 0.14, t.belt + 0.12, -(mz - 0.08)) });
  out.push({ key: "glass", geo: box(L.xCowl + 0.02, t.belt + 0.04, mz - 0.012, L.xCowl + 0.12, t.belt + 0.1, mz) });
  out.push({ key: "glass", geo: box(L.xCowl + 0.02, t.belt + 0.04, -mz, L.xCowl + 0.12, t.belt + 0.1, -(mz - 0.012)) });
  if (kind === "suv") {
    out.push({ key: "trim", geo: box(L.xRoofR + 0.08, t.H, -(t.W * 0.28), L.xRoofF - 0.05, t.H + 0.025, -(t.W * 0.22)) });
    out.push({ key: "trim", geo: box(L.xRoofR + 0.08, t.H, t.W * 0.22, L.xRoofF - 0.05, t.H + 0.025, t.W * 0.28) });
  }
  // lamps and grille on the nose, plus a tail lamp bar
  const nz = Math.max(0.12, L.halfW(L.xN - 0.12));
  out.push({ key: "lightF", geo: box(L.xN - 0.06, t.nose - 0.08, 0.08, L.xN - 0.01, t.nose + 0.02, nz * 0.85) });
  out.push({ key: "lightF", geo: box(L.xN - 0.06, t.nose - 0.08, -nz * 0.85, L.xN - 0.01, t.nose + 0.02, -0.08) });
  out.push({ key: "trim", geo: box(L.xN - 0.05, t.gc + 0.08, -0.22, L.xN - 0.012, t.nose - 0.1, 0.22) });
  for (let k = 0; k < 3; k++) {
    const y = t.gc + 0.14 + k * 0.06;
    out.push({ key: "chrome", geo: box(L.xN - 0.045, y, -0.18, L.xN - 0.02, y + 0.012, 0.18) });
  }
  out.push({ key: "lightR", geo: box(L.xT + 0.012, t.tail * 0.62, -L.halfW(L.xT + 0.15) * 0.9, L.xT + 0.04, t.tail * 0.82, -0.08) });
  out.push({ key: "lightR", geo: box(L.xT + 0.012, t.tail * 0.62, 0.08, L.xT + 0.04, t.tail * 0.82, L.halfW(L.xT + 0.15) * 0.9) });
  out.push({ key: "plate", geo: box(L.xN - 0.03, t.gc + 0.06, -0.1, L.xN - 0.008, t.gc + 0.18, 0.1) });
  out.push({ key: "plate", geo: box(L.xT + 0.008, t.gc + 0.08, -0.09, L.xT + 0.028, t.gc + 0.2, 0.09) });
  const track = t.W * 0.78;
  for (const axle of [L.xF, L.xR]) for (const side of [1, -1]) out.push(...wheelPair(axle, side * (track / 2), t.r, 0.21));
  return out;
}

/** Modern bike: torus tyres, chrome fork, finned engine, sculpted tank, leaned stand on the floor. */
export function buildMoto8(): Part[] {
  const out: Part[] = [];
  const add = (key: string, geo: THREE.BufferGeometry) => out.push({ key, geo });
  const R = 0.31;
  const xF = 0.66;
  const xR = -0.66;
  const tyre = (x: number, tube: number) => {
    const g = new THREE.TorusGeometry(R - tube, tube, 12, 24);
    g.translate(x, R, 0);
    return seat(g);
  };
  add("tire", tyre(xF, 0.042));
  add("tire", tyre(xR, 0.048));
  const rimOf = (x: number) => {
    const rim = new THREE.TorusGeometry(0.2, 0.012, 8, 20);
    rim.translate(x, R, 0);
    const hub = new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12);
    hub.rotateX(Math.PI / 2);
    hub.translate(x, R, 0);
    const spokes: THREE.BufferGeometry[] = [rim, hub];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.BoxGeometry(0.01, 0.18, 0.012);
      s.translate(0, 0.1, 0);
      s.rotateZ((i * Math.PI) / 3);
      s.translate(x, R, 0);
      spokes.push(s);
    }
    const disc = new THREE.CylinderGeometry(0.11, 0.11, 0.008, 16);
    disc.rotateX(Math.PI / 2);
    disc.translate(x, R, 0.02);
    spokes.push(disc);
    const merged = mergeGeometries(spokes, false);
    return merged ?? rim;
  };
  add("rim", rimOf(xF));
  add("rim", rimOf(xR));
  // chrome fork, raked back
  for (const z of [-0.04, 0.04]) {
    const fork = new THREE.CylinderGeometry(0.016, 0.018, 0.55, 8);
    fork.translate(0, 0.27, 0);
    fork.rotateZ(-0.28);
    fork.translate(xF - 0.02, R * 0.15, z);
    add("chrome", fork);
  }
  add("chrome", box(xR - 0.05, 0.22, -0.025, -0.05, 0.32, 0.025));
  add("trim", box(-0.2, 0.28, -0.06, 0.18, 0.42, 0.06));
  // engine block + 4 chrome fins
  add("trim", box(-0.16, 0.22, -0.1, 0.16, 0.46, 0.1));
  for (let k = 0; k < 4; k++) {
    const y = 0.26 + k * 0.045;
    add("chrome", box(-0.1, y, 0.1, 0.08, y + 0.012, 0.13));
  }
  const ex1 = new THREE.CylinderGeometry(0.02, 0.022, 0.28, 8);
  ex1.rotateZ(Math.PI / 2);
  ex1.translate(-0.22, 0.2, 0.12);
  add("chrome", ex1);
  const ex2 = new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8);
  ex2.rotateZ(Math.PI / 2.4);
  ex2.translate(-0.42, 0.26, 0.12);
  add("chrome", ex2);
  const tank = new THREE.SphereGeometry(0.16, 16, 12);
  tank.scale(1.35, 0.72, 0.85);
  tank.translate(0.12, 0.72, 0.01);
  add("paint", tank);
  const seatGeo = new THREE.CapsuleGeometry(0.07, 0.28, 4, 8);
  seatGeo.rotateZ(Math.PI / 2);
  seatGeo.translate(-0.22, 0.68, 0);
  add("trim", seatGeo);
  add("paint", box(-0.55, 0.58, -0.07, -0.32, 0.7, 0.08));
  const fender = new THREE.TorusGeometry(R * 0.72, 0.02, 6, 12, Math.PI * 0.7);
  fender.rotateZ(Math.PI * 0.15);
  fender.translate(xF, R + 0.02, 0);
  add("paint", fender);
  const lamp = new THREE.CylinderGeometry(0.045, 0.05, 0.06, 12);
  lamp.rotateZ(Math.PI / 2);
  lamp.translate(0.42, 0.78, 0);
  add("lightF", lamp);
  add("lightF", box(0.44, 0.74, -0.04, 0.47, 0.82, 0.04));
  add("trim", box(0.28, 0.7, -0.06, 0.4, 0.78, 0.06));
  add("chrome", box(0.5, 0.92, -0.28, 0.62, 0.96, 0.28));
  add("trim", box(0.36, 0.78, -0.02, 0.55, 0.96, 0.02));
  add("chrome", box(0.58, 0.98, -0.1, 0.66, 1.02, 0.1));
  for (const side of [1, -1]) {
    add("chrome", box(0.48, 0.9, side * 0.08, 0.56, 0.94, side * 0.22));
  }
  add("lightR", box(-0.56, 0.62, -0.04, -0.5, 0.7, 0.05));
  add("plate", box(-0.5, 0.48, -0.05, -0.47, 0.58, 0.05));
  // side stand, leaned, then dropped so the foot is exactly on the floor
  const stand = box(-0.012, 0, -0.012, 0.012, 0.42, 0.012);
  stand.translate(0, 0.21, 0);
  stand.rotateX(-0.14);
  stand.translate(-0.12, 0, -0.08);
  seat(stand);
  add("kick", stand);
  return out;
}
