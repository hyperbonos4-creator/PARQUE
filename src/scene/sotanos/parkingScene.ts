/**
 * Geometry of the three basements (S1 N-3.00, S2 N-6.00, S3 N-9.00) from src/parking.ts, i.e.
 * the DWG S1/S2/S3 windows (scripts/extract-sotanos.py): slabs, walls and retaining walls,
 * the 40 columns, the stair and lift cores, the ramps from the rear street, the 24 numbered
 * stalls per level with their wheel stops, the floor arrows and the MOTOS areas, the rolling
 * doors (open), the basement doors (doors.ts system) and the LED fixtures.
 *
 * Every part is put as `<level>@<part>:<material>` (or `S1c@...` for the N1 underside), so
 * createScene can route the meshes into one group per level (cutaway views, visibility).
 */
import * as THREE from "three";
import { CORE, D, GATE_HEAD, LEVELS, PARKING_DOORS, SLAB_T, rampProfile, type Level, type Ramp, type Rect4 } from "../../parking.ts";
import { REAR_STREET_PTS, SIDE_STAIR_WALL_ZONE, sideStairBreaks, sideStairWallCap } from "../../rear.ts";
import type { DoorLeaf } from "../../doors.ts";
import { GUARD_GAP, GUARD_H, RISER, STAIR_CORES, levelPlate, type StairCore } from "../../vertical.ts";

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => THREE.BufferGeometry;

export interface ParkingHelpers {
  box: Box;
  fireLeaf: (put: Put, leaf: DoorLeaf) => void;
  techLeaf: (put: Put, leaf: DoorLeaf) => void;
  exitSign: (x: number, y: number, z: number, nx: number, ny: number, w?: number, h?: number) => THREE.Object3D;
  techSign: (x: number, y: number, z: number, nx: number, ny: number, w?: number, h?: number) => THREE.Object3D;
  chuteSign: (x: number, y: number, z: number, nx: number, ny: number, w?: number, h?: number) => THREE.Object3D;
  /** Plate with text lines: [text, size px, weight] on bg colour (emissive a little). */
  textSign: (lines: Array<[string, number, number?]>, bg: string, fg: string, x: number, y: number, z: number, nx: number, ny: number, w: number, h: number) => THREE.Object3D;
}

/**
 * Handrails of one storey of a U stair (base floor z): wall rails on the outer walls of both
 * flights and along the far landing (the well side: stairEye), 0.90 m over the
 * nosings, on brackets.
 */
export function stairRails(put: Put, box: Box, c: StairCore, z: number, mat: string, R = RISER) {
  const H = GUARD_H;
  const rail = (xa: number, za: number, xb: number, zb: number, y: number) => {
    const g = new THREE.BoxGeometry(1, 0.04, 0.04);
    g.scale(Math.hypot(xb - xa, zb - za), 1, 1);
    g.rotateZ(Math.atan2(zb - za, xb - xa));
    g.translate((xa + xb) / 2, (za + zb) / 2 + H, y);
    put(mat, g);
    for (const t of [0.12, 0.5, 0.88]) {
      const bx = xa + (xb - xa) * t;
      const bz = za + (zb - za) * t + H;
      const wy = Math.abs(y - c.y0) < 0.1 ? c.y0 : Math.abs(y - c.y1) < 0.1 ? c.y1 : y > c.yd ? c.yd + 0.05 : c.yd - 0.05;
      put("steelBrush", box(bx - 0.01, bz - 0.06, Math.min(y, wy), bx + 0.01, bz - 0.02, Math.max(y, wy)));
    }
  };
  rail(c.n0, z + R * 0.5, c.n7, z + 7.5 * R, c.y0 + 0.06);
  rail(c.n7, z + 8.5 * R, c.n0, z + 15.5 * R, c.y1 - 0.06);
  put(mat, box(c.x1 - 0.08, z + 8 * R + H - 0.02, c.y0 + 0.06, c.x1 - 0.04, z + 8 * R + H + 0.02, c.y1 - 0.06));
  // common stair: the south edge (toward the vacío) is open — a continuous baluster rail
  // along flight A, the mid landing and the connection to the void parapet at n0
  if (c.id === "core") {
    const y = c.y0 + 0.04;
    const posts = (xa: number, za: number, xb: number, zb: number, y0t: number) => {
      const L = Math.hypot(xb - xa, zb - za);
      const n = Math.max(2, Math.round(L / GUARD_GAP));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = xa + (xb - xa) * t;
        const zt = za + (zb - za) * t;
        put("steelBrush", box(x - 0.008, y0t, y - 0.008, x + 0.008, zt + H, y + 0.008));
      }
    };
    // flight A, void side (sloped), then mid landing south edge (level)
    rail(c.n0, z + R, c.n7, z + 8 * R, y);
    posts(c.n0, z + R, c.n7, z + 8 * R, z + R);
    put(mat, box(c.n7, z + 8 * R + H - 0.02, y - 0.02, c.x1, z + 8 * R + H + 0.02, y + 0.02));
    posts(c.n7, z + 8 * R, c.x1, z + 8 * R, z + 8 * R);
  }
}

/**
 * Open well ("ojo de escalera", t45): no wall between the two flights. The DWG/AR_01 draw only a
 * line at the divider; the flights stand 0.10 m apart and each inner edge carries a steel
 * balustrade (posts every 0.10 m, top rail 1.05 m over the nosings, bottom stringer), so the
 * flights above and below are seen through the well on every level.
 */
export function stairEye(put: Put, box: Box, c: StairCore, z: number, mat: string, R = RISER) {
  const T = (c.n7 - c.n0) / 7;
  const H = GUARD_H;
  const bar = (xa: number, za: number, xb: number, zb: number, y: number, t: number, m: string) => {
    const g = new THREE.BoxGeometry(1, t, 0.03);
    g.scale(Math.hypot(xb - xa, zb - za), 1, 1);
    g.rotateZ(Math.atan2(zb - za, xb - xa));
    g.translate((xa + xb) / 2, (za + zb) / 2, y);
    put(m, g);
  };
  for (const [ya, up] of [[c.yd - 0.065, true], [c.yd + 0.065, false]] as Array<[number, boolean]>) {
    // nosing line of the flight: A rises east from z, B rises west from z + 1.5
    const zl = (x: number) => (up ? z + ((x - c.n0) / T + 1) * R : z + 8 * R + ((c.n7 - x) / T + 1) * R);
    bar(c.n0, zl(c.n0) + H, c.n7, zl(c.n7) + H, ya, 0.05, mat); // top rail
    bar(c.n0, zl(c.n0) + 0.06, c.n7, zl(c.n7) + 0.06, ya, 0.04, "steelBrush"); // stringer
    for (let x = c.n0 + 0.05; x < c.n7 - 0.02; x += 0.1) {
      const step = Math.floor((x - c.n0) / T);
      const tread = up ? z + (step + 1) * R : z + 8 * R + (7 - step) * R;
      put("steelBrush", box(x - 0.008, tread, ya - 0.008, x + 0.008, zl(x) + H - 0.02, ya + 0.008));
    }
  }
  // newel posts at both ends of the well
  for (const x of [c.n0, c.n7]) put(mat, box(x - 0.025, z + (x === c.n0 ? R : 8 * R), c.yd - 0.09, x + 0.025, z + (x === c.n0 ? R : 8 * R) + H + 0.05, c.yd + 0.09));
}

/** Front entrance ramp area of N1 (front.ts ENTRY / RAMP): the S1 ceiling has a drop there. */
export interface FrontRampCut {
  x0: number;
  x1: number;
  y1: number;
  bottom: number;
}

/** Material names of the basements (created in parkingMaterials). */
export const PARK_TILE: Record<string, number | [number, number]> = {
  parkFloor: 3.0,
  parkSlab: 2.4,
  parkWall: 2.4,
  parkRamp: 1.2,
  hazard: 0.42,
};
export const PARK_SHADOWLESS = ["parkLine", "parkNum", "parkLed", "parkYellowPaint", "parkGroove"];

/** Hinge of every basement door leaf: plan x, plan y, sign, length, base yaw, floor height. */
export const PARK_HINGES: Record<string, [number, number, number, number, number, number]> = Object.fromEntries(
  PARKING_DOORS.filter((d) => d.kind !== "gate").flatMap((d) => {
    const z = LEVELS.find((l) => d.id.startsWith(l.id))!.z;
    return d.leaves.map((l) => [l.id, [l.pivot[0], l.pivot[1], l.sign, l.len, l.baseYaw, z]]);
  }),
);

export function parkingMaterials(concrete: { map: THREE.Texture; normalMap: THREE.Texture }): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const conc = (color: string, roughness: number, normal: number) =>
    std(color, roughness, { map: concrete.map, normalMap: concrete.normalMap, normalScale: new THREE.Vector2(normal, normal) });
  const lift = (m: THREE.MeshStandardMaterial, r: number, g: number, b: number) => {
    m.color.setRGB(r, g, b);
    return m;
  };
  return {
    // Polished (troweled + sealed) concrete floor: the concrete set, lighter and satin.
    parkFloor: lift(conc("#ffffff", 0.36, 0.25), 1.18, 1.17, 1.15),
    // Raw cast concrete: slab undersides, ramp sides, retaining walls below the paint.
    parkSlab: lift(conc("#ffffff", 0.9, 0.6), 1.12, 1.12, 1.1),
    // Broom-finished concrete of the ramps (rougher, darker).
    parkRamp: lift(conc("#ffffff", 0.95, 1.2), 0.9, 0.9, 0.88),
    // Painted walls and columns (white vinyl over concrete).
    parkWall: lift(conc("#ffffff", 0.8, 0.25), 1.45, 1.45, 1.43),
    parkCol: std("#f1f0ec", 0.75),
    parkCap: std("#3b3d40", 0.9),
    hazard: std("#ffffff", 0.6, { map: hazardTex() }),
    // rolling steel gate of the ramp corridors (t47): galvanised slats
    gateSteel: std("#a9b0b6", 0.42, { metalness: 0.55 }),
    parkLine: std("#f7f7f2", 0.55, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    parkYellowPaint: std("#f2c200", 0.55, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    parkGroove: std("#6a6c6d", 0.95, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    parkYellow: std("#f2c200", 0.6),
    parkNum: std("#ffffff", 0.55, { map: numberAtlas(), transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    parkLed: std("#ffffff", 0.4, { emissive: "#f4f7ff", emissiveIntensity: 2.2 }),
    parkHousing: std("#7b8086", 0.45, { metalness: 0.6 }),
    binGreen: std("#2f6b3a", 0.55),
    stainlessP: std("#c9ccd0", 0.28, { metalness: 0.8 }),
    // light-grey painted steel of the cuartos técnicos front (S2)
    techGrille: std("#a7adb3", 0.5, { metalness: 0.45 }),
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  return { c, g };
}

/** Yellow / black 45° safety stripes (one 0.42 m tile). */
function hazardTex() {
  const { c, g } = canvas(256, 256);
  g.fillStyle = "#f2c200";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#1b1b1b";
  for (let k = -2; k < 4; k++) {
    g.beginPath();
    g.moveTo(k * 128, 0);
    g.lineTo(k * 128 + 64, 0);
    g.lineTo(k * 128 + 64 + 256, 256);
    g.lineTo(k * 128 + 256, 256);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Cells of the floor-paint atlas: 8 x 4 cells of 128 px; numbers 1–24, then "MOTOS" (4 cells wide). */
const ATLAS_COLS = 8;
const ATLAS_ROWS = 4;
function numberAtlas() {
  const cell = 128;
  const { c, g } = canvas(cell * ATLAS_COLS, cell * ATLAS_ROWS);
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 96px Arial, Helvetica, sans-serif";
  for (let n = 1; n <= 24; n++) {
    const i = n - 1;
    g.fillText(String(n), (i % ATLAS_COLS) * cell + cell / 2, Math.floor(i / ATLAS_COLS) * cell + cell / 2 + 4);
  }
  g.font = "700 100px Arial, Helvetica, sans-serif";
  g.fillText("MOTOS", 2 * cell, 3 * cell + cell / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = true;
  return t;
}
/** UV rect [u0, v0, u1, v1] of an atlas cell run (row 0 at the top of the canvas). */
function atlasUV(index: number, span = 1): [number, number, number, number] {
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const u0 = col / ATLAS_COLS;
  const u1 = (col + span) / ATLAS_COLS;
  const v1 = 1 - row / ATLAS_ROWS;
  const v0 = 1 - (row + 1) / ATLAS_ROWS;
  return [u0, v0, u1, v1];
}

/** Flat upward quad (plan corners in order a b c d around) at height h with optional UVs. */
function flatPoly(pts: number[][], h: number, uv?: number[][]) {
  const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const pos: number[] = [];
  const uvs: number[] = [];
  for (const t of tris) {
    let [i0, i1, i2] = t;
    // normal (b-a) x (c-a) in the (x, h, plan y) frame: y component = (c.x-a.x)(b.y-a.y) - (b.x-a.x)(c.y-a.y)
    const a = pts[i0];
    const b = pts[i1];
    const c = pts[i2];
    const ny = (c[0] - a[0]) * (b[1] - a[1]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (ny < 0) [i1, i2] = [i2, i1];
    for (const i of [i0, i1, i2]) {
      pos.push(pts[i][0], h, pts[i][1]);
      if (uv) uvs.push(uv[i][0], uv[i][1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (uv) {
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.userData.uvDone = true;
  }
  g.computeVertexNormals();
  return g;
}

/** Plan quad centred at c, `up` = reading direction (unit), size w x h, textured with an atlas rect. */
function paintText(c: [number, number], up: [number, number], w: number, h: number, z: number, r: [number, number, number, number]) {
  const right: [number, number] = [up[1], -up[0]];
  const p = (sx: number, sy: number) => [c[0] + right[0] * sx * (w / 2) + up[0] * sy * (h / 2), c[1] + right[1] * sx * (w / 2) + up[1] * sy * (h / 2)];
  return flatPoly([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], z, [
    [r[0], r[1]],
    [r[2], r[1]],
    [r[2], r[3]],
    [r[0], r[3]],
  ]);
}

/** Insert a rectangular notch into a ring along a horizontal edge at yEdge (notch depth to yIn). */
function notch(ring: number[][], yEdge: number, x0: number, x1: number, yIn: number) {
  const out: number[][] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    out.push(a);
    if (Math.abs(a[1] - yEdge) < 0.02 && Math.abs(b[1] - yEdge) < 0.02 && Math.min(a[0], b[0]) < x0 && Math.max(a[0], b[0]) > x1) {
      const fw = b[0] > a[0];
      const pts = [
        [x0, yEdge],
        [x0, yIn],
        [x1, yIn],
        [x1, yEdge],
      ];
      out.push(...(fw ? pts : pts.reverse()));
    }
  }
  return out;
}

const ringPath = (r: Rect4, P: typeof THREE.Path | typeof THREE.Shape) => {
  const p = new P();
  p.moveTo(r[0], -r[1]);
  p.lineTo(r[2], -r[1]);
  p.lineTo(r[2], -r[3]);
  p.lineTo(r[0], -r[3]);
  p.closePath();
  return p;
};

/** Horizontal slab: plan ring with rectangular holes, from h0 to h1. */
function slab(ring: number[][], holes: Rect4[], h0: number, h1: number) {
  const s = new THREE.Shape();
  ring.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
  s.closePath();
  for (const h of holes) s.holes.push(ringPath(h, THREE.Path));
  const g = new THREE.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false });
  g.translate(0, 0, h0);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Closed solid between two height fields over a plan rectangle (top and bottom surfaces). */
function warpedSolid(xs: number[], ys: number[], top: (x: number, y: number) => number, bottom: (x: number, y: number) => number) {
  const pos: number[] = [];
  const tri = (a: number[], b: number[], c: number[], up: boolean) => {
    // ensure orientation: normal y sign for horizontal-ish faces, else outward via `up` flag reused
    const ny = (c[0] - a[0]) * (b[2] - a[2]) - (b[0] - a[0]) * (c[2] - a[2]);
    const flip = up ? ny < 0 : ny > 0;
    for (const p of flip ? [a, c, b] : [a, b, c]) pos.push(p[0], p[1], p[2]);
  };
  const quad = (a: number[], b: number[], c: number[], d: number[], up: boolean) => {
    tri(a, b, c, up);
    tri(a, c, d, up);
  };
  for (let i = 0; i + 1 < xs.length; i++)
    for (let j = 0; j + 1 < ys.length; j++) {
      const [x0, x1, y0, y1] = [xs[i], xs[i + 1], ys[j], ys[j + 1]];
      quad([x0, top(x0, y0), y0], [x1, top(x1, y0), y0], [x1, top(x1, y1), y1], [x0, top(x0, y1), y1], true);
      quad([x0, bottom(x0, y0), y0], [x1, bottom(x1, y0), y0], [x1, bottom(x1, y1), y1], [x0, bottom(x0, y1), y1], false);
    }
  // side faces (vertical): explicit outward winding
  const side = (a: number[], b: number[], out: [number, number]) => {
    // a, b plan points along the edge; quad (a bottom, b bottom, b top, a top)
    const A0 = [a[0], bottom(a[0], a[1]), a[1]];
    const B0 = [b[0], bottom(b[0], b[1]), b[1]];
    const B1 = [b[0], top(b[0], b[1]), b[1]];
    const A1 = [a[0], top(a[0], a[1]), a[1]];
    const e = [B0[0] - A0[0], 0, B0[2] - A0[2]];
    // n = e x v = (e.y*v.z - e.z*v.y, ., e.x*v.y - e.y*v.x) = (-e.z, 0, e.x)
    const n: [number, number] = [-e[2], e[0]];
    const ok = n[0] * out[0] + n[1] * out[1] > 0;
    const t = ok ? [A0, B0, B1, A1] : [B0, A0, A1, B1];
    for (const p of [t[0], t[1], t[2], t[0], t[2], t[3]]) pos.push(p[0], p[1], p[2]);
  };
  const X0 = xs[0];
  const X1 = xs[xs.length - 1];
  const Y0 = ys[0];
  const Y1 = ys[ys.length - 1];
  for (let i = 0; i + 1 < xs.length; i++) {
    side([xs[i], Y0], [xs[i + 1], Y0], [0, -1]);
    side([xs[i], Y1], [xs[i + 1], Y1], [0, 1]);
  }
  for (let j = 0; j + 1 < ys.length; j++) {
    side([X0, ys[j]], [X0, ys[j + 1]], [-1, 0]);
    side([X1, ys[j]], [X1, ys[j + 1]], [1, 0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Part of a ring with y <= yc (below = true) or y >= yc (Sutherland–Hodgman, one half-plane). */
function clipRingY(ring: number[][], yc: number, below: boolean): number[][] {
  const inside = (p: number[]) => (below ? p[1] <= yc + 1e-9 : p[1] >= yc - 1e-9);
  const out: number[][] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) {
      const t = (yc - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, yc]);
    }
  }
  // drop repeated points
  return out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6;
  });
}

function prismRing(box: Box, ring: number[][], h0: number, h1: number) {
  // walls are rectangles or open polylines of thin rects: use the bbox of each 4-point ring,
  // otherwise extrude the polygon
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const r: Rect4 = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const area = Math.abs(ring.reduce((s, p, i) => {
    const q = ring[(i + 1) % ring.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
  if (Math.abs(area - (r[2] - r[0]) * (r[3] - r[1])) < 1e-3) return box(r[0], h0, r[1], r[2], h1, r[3]);
  const s = new THREE.Shape();
  ring.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false });
  g.translate(0, 0, h0);
  g.rotateX(-Math.PI / 2);
  return g;
}

const inRect = (r: Rect4, x: number, y: number, m = 0) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m;
function inRing(ring: number[][], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Ramp surface height of a level (as parking.rampZ, without the corridor test). */
/** Plan y samples of a ramp profile between ya and yb: its breakpoints plus 10 cm steps on the curves. */
function profileYs(r: Ramp, ya: number, yb: number): number[] {
  const ys = [ya, yb, r.yLand, r.yLand + r.lc, r.y1 - r.lc, r.y1];
  for (let y = r.yLand; y < r.y1; y += 0.05) ys.push(y);
  return [...new Set(ys.filter((y) => y >= ya - 1e-9 && y <= yb + 1e-9).map((y) => Math.round(y * 1e6) / 1e6))].sort((a, b) => a - b);
}

function rampTop(l: Level, _x: number, y: number) {
  return rampProfile(l.ramp, y); // (t51) level side to side
}

/** Vehicle gates built by buildParking: ceiling height (clip plane) and full travel (m). */
export const PARK_GATES: Record<string, { top: number; lift: number }> = {};

export function buildParking(put0: Put, H: ParkingHelpers, front: FrontRampCut, pending: Array<[string, THREE.Object3D]>) {
  const { box } = H;
  for (const l of LEVELS) {
    const put: Put = (n, g) => put0(`${l.id}@${n}`, g);
    const z = l.z;
    const top = l.ceiling;
    const r = l.ramp;

    // ---------------------------------------------------------------- floor slab (+ finish)
    let ring = l.outline.map((p) => [...p]);
    ring = notch(ring, D, r.x0, r.x1, r.y0);
    if (l.id === "S2") ring = notch(ring, D, 1.46, 5.026, 40.839);
    // S3 is the bottom of both stairs: its floor runs under them (only the lift pits are open)
    const holes: Rect4[] = l.id === "S3" ? [CORE.lifts] : [CORE.stair, CORE.lifts, CORE.east];
    put("floor:parkFloor", slab(ring, holes, z - 0.02, z));
    put("slab:parkSlab", slab(ring, holes, z - SLAB_T, z - 0.02));

    // ---------------------------------------------------------------- walls (DWG), full height
    // Street-face walls under the opening of a higher level: the ceiling-high wall would stand up
    // through that level's ramp / apron (a beige ledge with a dark cap between the sidewalk and
    // the ramp, t44). There its top follows the street minus the ramp slab.
    const above = LEVELS.filter((o) => o.z > z).map((o) => o.ramp);
    const SZ = SIDE_STAIR_WALL_ZONE;
    for (const w0 of [...l.walls, ...l.sheetWalls]) {
      let w = w0;
      // S1 under the rear side stair (t45): the part of the wall in the stair strip follows the
      // underside of the treads, so no wall stands up through the stair
      if (l.id === "S1" && Math.max(...w.map((p) => p[1])) > SZ.y0 && Math.min(...w.map((p) => p[0])) < SZ.x1 && Math.max(...w.map((p) => p[0])) > SZ.x0) {
        const inside = clipRingY(w, SZ.y0, false);
        const xs = inside.map((p) => p[0]);
        const ys = inside.map((p) => p[1]);
        const [ix0, iy0, ix1, iy1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        const cuts = [...new Set([ix0, ix1, ...sideStairBreaks(), SZ.x0, SZ.x1].filter((x) => x >= ix0 && x <= ix1))].sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i++) {
          const cap = sideStairWallCap((cuts[i] + cuts[i + 1]) / 2);
          const h1 = cap === null ? top : Math.min(top, cap);
          put("walls:parkWall", box(cuts[i], z - SLAB_T, iy0, cuts[i + 1], h1, iy1));
        }
        const rest = clipRingY(w, SZ.y0, true);
        if (rest.length < 3) continue;
        w = rest;
      }
      const [wx0, wy0, wx1, wy1] = [Math.min(...w.map((p) => p[0])), Math.min(...w.map((p) => p[1])), Math.max(...w.map((p) => p[0])), Math.max(...w.map((p) => p[1]))];
      const cutBy = above.filter((o) => wy1 > D - 0.01 && w.length === 4 && o.x0 < wx1 && o.x1 > wx0);
      if (cutBy.length) {
        const xs = [...new Set([wx0, wx1, ...cutBy.flatMap((o) => [o.x0, o.x1, ...REAR_STREET_PTS.map((q) => q[0]).filter((x) => x > o.x0 && x < o.x1)])])]
          .filter((x) => x >= wx0 && x <= wx1)
          .sort((a, b) => a - b);
        const capAt = (x: number) => {
          const o = cutBy.find((q) => x >= q.x0 - 1e-6 && x <= q.x1 + 1e-6);
          return o ? Math.min(top, o.zFace - SLAB_T - 0.005) : top;
        };
        for (let i = 0; i + 1 < xs.length; i++) {
          const xa = xs[i];
          const xb = xs[i + 1];
          const inCut = cutBy.some((o) => xa >= o.x0 - 1e-6 && xb <= o.x1 + 1e-6);
          if (inCut) put("walls:parkWall", warpedSolid([xa, xb], [wy0, wy1], (x) => capAt(x), () => z - SLAB_T));
          else {
            put("walls:parkWall", box(xa, z - SLAB_T, wy0, xb, top, wy1));
            put("caps:parkCap", box(xa, top, wy0, xb, top + 0.002, wy1));
          }
        }
        continue;
      }
      put("walls:parkWall", prismRing(box, w, z - SLAB_T, top));
      // dark cut face on top (hidden under the slab above; reads as a plan in the cutaways)
      put("caps:parkCap", prismRing(box, w, top, top + 0.002));
    }

    // ---------------------------------------------------------------- columns + safety band
    // (Luisa, dic-2026) no hazard band on the columns built into the stair enclosures: there it
    // only showed as thin yellow/black strips at the corners of the stair walls. The free
    // parking columns keep theirs.
    const nearStair = (c: number[]) => STAIR_CORES.some((k) => c[2] > k.x0 - 0.45 && c[0] < k.x1 + 0.45 && c[3] > k.y0 - 0.45 && c[1] < k.y1 + 0.45);
    for (const c of l.columns) {
      const band = !nearStair(c);
      // S1 columns at the back of the rear side-stair cut stop under the stair (t45: one stood
      // flush with the stucco of the cut and showed through it)
      const caps = l.id === "S1" && c[3] > SZ.y0 ? [c[0], (c[0] + c[2]) / 2, c[2]].map(sideStairWallCap).filter((v): v is number => v !== null) : [];
      const ctop = caps.length ? Math.min(top, ...caps) : top;
      // (t46) a column standing partly over the ramp (S2: 5.025–5.475 over the corridor that
      // starts at 5.175) goes down to the ramp surface, following its slope, instead of
      // stopping at the floor level in the air
      const onRamp = c[2] > r.x0 + 0.01 && c[0] < r.x1 - 0.01 && c[3] > r.y0 + 0.01 && rampTop(l, (c[0] + c[2]) / 2, c[3]) < z - 0.01;
      if (onRamp) {
        const base = (x: number, y: number) => Math.min(z, rampTop(l, x, y)) - (r.dir === "sube" ? 0.01 : 0);
        const cys = Array.from({ length: 5 }, (_, i) => c[1] + ((c[3] - c[1]) * i) / 4);
        put("cols:parkCol", warpedSolid([c[0], c[2]], cys, () => ctop, (x, y) => base(x, y) - 0.05));
        const hys = Array.from({ length: 5 }, (_, i) => c[1] - 0.006 + ((c[3] - c[1] + 0.012) * i) / 4);
        if (band) put("cols:hazard", warpedSolid([c[0] - 0.006, c[2] + 0.006], hys, (x, y) => base(x, y) + 1.0, (x, y) => base(x, y) - 0.05));
      } else {
        put("cols:parkCol", box(c[0], z, c[1], c[2], ctop, c[3]));
        if (band) put("cols:hazard", box(c[0] - 0.006, z, c[1] - 0.006, c[2] + 0.006, z + 1.0, c[3] + 0.006));
      }
      if (ctop === top) put("caps:parkCap", box(c[0], top, c[1], c[2], top + 0.002, c[3]));
    }

    // ---------------------------------------------------------------- stalls: lines, stops, numbers
    const LW = 0.1;
    const hp = z + 0.004;
    for (const s of l.stalls) {
      const [x0, y0, x1, y1] = s.rect;
      const alongY = s.back === "y0" || s.back === "y1";
      if (alongY) {
        put("paint:parkLine", flatPoly([[x0 - LW / 2, y0], [x0 + LW / 2, y0], [x0 + LW / 2, y1], [x0 - LW / 2, y1]], hp));
        put("paint:parkLine", flatPoly([[x1 - LW / 2, y0], [x1 + LW / 2, y0], [x1 + LW / 2, y1], [x1 - LW / 2, y1]], hp));
        const yb = s.back === "y1" ? y1 - LW : y0;
        put("paint:parkLine", flatPoly([[x0, yb], [x1, yb], [x1, yb + LW], [x0, yb + LW]], hp));
      } else {
        put("paint:parkLine", flatPoly([[x0, y0 - LW / 2], [x1, y0 - LW / 2], [x1, y0 + LW / 2], [x0, y0 + LW / 2]], hp));
        put("paint:parkLine", flatPoly([[x0, y1 - LW / 2], [x1, y1 - LW / 2], [x1, y1 + LW / 2], [x0, y1 + LW / 2]], hp));
        const xb = s.back === "x1" ? x1 - LW : x0;
        put("paint:parkLine", flatPoly([[xb, y0], [xb + LW, y0], [xb + LW, y1], [xb, y1]], hp));
      }
      for (const st of s.stops) put("stops:parkYellow", box(st[0], z, st[1], st[2], z + 0.12, st[3]));
      const up: [number, number] = { x0: [-1, 0], x1: [1, 0], y0: [0, -1], y1: [0, 1] }[s.back] as [number, number];
      put("nums:parkNum", paintText(s.numberAt, up, 1.0, 1.0, z + 0.006, atlasUV(s.n - 1)));
    }
    for (const m of l.motos) put("nums:parkNum", paintText(m, [0, 1], 2.0, 0.5, z + 0.006, atlasUV(24, 4)));
    for (const a of l.arrows) put("paint:parkLine", flatPoly(a, z + 0.005));

    // ---------------------------------------------------------------- ramp to the rear street
    // (t51/t52) level side to side: one profile along y, flat landing through the gate line,
    // parabolic vertical curves top and bottom, constant grade between (parking.ts rampProfile)
    const bx = [r.x0, r.x1];
    const ys = profileYs(r, r.y0, r.y1);
    const up = r.dir === "baja"; // street above the floor (S3): solid fill under the ramp
    put(
      "ramp:parkRamp",
      warpedSolid(bx, ys, (x, y) => rampTop(l, x, y), up ? () => z - SLAB_T : (x, y) => rampTop(l, x, y) - SLAB_T + 0.003), // 3 mm: the flat landing's underside is not coplanar with the wall feet
    );
    // the ramp end in the thickness of the street wall: level at zFace; the vado outside
    // (scene.ts) starts at the outer face D + 0.22
    put("ramp:parkRamp", box(r.gx0, r.zFace - SLAB_T, r.y1, r.gx1, r.zFace, D + 0.22));
    // anti-slip grooves across the sloped part (every 0.15 m, 2.5 cm, painted dark into the broom finish)
    for (let y = r.yLand + 0.1; y < r.y1 - 0.08; y += 0.15) {
      put("ramp:parkGroove", warpedSolid([r.x0 + 0.16, r.x1 - 0.16], [y, y + 0.025], (_x, yy) => rampTop(l, 0, yy) + 0.002, (_x, yy) => rampTop(l, 0, yy) - 0.004));
    }
    // yellow curb stripes along both ramp walls
    for (const xe of [r.x0, r.x1 - 0.12]) {
      const g = warpedSolid([xe, xe + 0.12], ys, (x, y) => rampTop(l, x, y) + 0.004, (x, y) => rampTop(l, x, y) - 0.01);
      put("ramp:parkYellowPaint", g);
    }
    // corridor walls carried down to the ramp underside (the DWG walls stop at the floor)
    for (const w of l.walls) {
      const xs = w.map((p) => p[0]);
      const yy = w.map((p) => p[1]);
      const wx0 = Math.min(...xs);
      const wx1 = Math.max(...xs);
      const wy0 = Math.min(...yy);
      const wy1 = Math.max(...yy);
      // (t53) only the corridor walls themselves (running along y): the long rear wall of S1 ends
      // at the corridor too, and hung a 0.6 m band across the S2 and S3 street openings
      const touches = (Math.abs(wx1 - r.x0) < 0.02 || Math.abs(wx0 - r.x1) < 0.02) && wy1 > r.y0 + 0.5 && wy1 - wy0 > wx1 - wx0;
      if (!touches) continue;
      // (t45) the downstand follows the ramp underside: a rectangular wall hanging 1 m under the
      // slab over the last stalls of the level below read as a floating wall
      const ya = Math.max(wy0, r.y0);
      if (ya >= wy1 - 0.01) continue;
      const lowest = Math.min(rampTop(l, wx0, wy1), rampTop(l, wx1, wy1)) - SLAB_T;
      if (lowest >= z - SLAB_T - 0.005) continue;
      const wys = profileYs(r, ya, wy1);
      put("walls:parkSlab", warpedSolid([wx0, wx1], wys, () => z - SLAB_T, (x, y) => Math.min(z - SLAB_T, rampTop(l, x, y) - SLAB_T)));
    }

    // ---------------------------------------------------------------- vehicle gate (t47)
    // (t46: the rolling-door housing, posts, bottom bar and hazard strip of the DWG door line are
    // gone; the street openings are Andrea's plain rectangles.) A rolling steel gate closes the
    // ramp corridor wall to wall where its walls begin (parking.ts Ramp.gateY): the curtain runs
    // 4 cm into both walls, its bottom bar sits on the flat landing; it rolls up into its housing (t49). E opens/closes it (doors.ts).
    {
      const gput: Put = (n, g) => put0(`${l.id}@${l.id}-gate:${n}`, g);
      const gy = r.gateY;
      const ga = r.gateX0 - 0.04;
      const gb = r.gateX1 + 0.04;
      const gxs = Array.from({ length: 9 }, (_, i) => ga + ((gb - ga) * i) / 8);
      // (t51) the gate line lies on the level landing: the floor is flat and horizontal there, so the
      // bottom bar is straight and closes flush on the floor across the whole width
      const foot = (_x: number) => rampTop(l, 0, gy);
      const hi = Math.max(...gxs.map(foot));
      const lo = Math.min(...gxs.map(foot));
      // (t49) the gate is visible: steel drum housing under the slab on the parking side of the
      // head, guide rails on both jambs; open, the curtain rolls into the housing (clipped at its
      // underside) and the bottom bar stays just below it (~9 cm)
      const inWall = gy > D;
      if (!inWall) {
        const HB = top - 0.45; // underside of the housing
        put("gate:parkHousing", box(r.gateX0 - 0.1, HB, gy - 0.42, r.gateX1 + 0.1, top - 0.003, gy + 0.06)); // 3 mm under the slab: its top is not coplanar with wall tops
        for (const [xa, xb] of [[r.gateX0 - 0.03, r.gateX0 + 0.06], [r.gateX1 - 0.06, r.gateX1 + 0.03]]) {
          put("gate:steelFire", box(xa, lo - 0.05, gy - 0.05, xb, HB, gy - 0.03));
          put("gate:steelFire", box(xa, lo - 0.05, gy + 0.03, xb, HB, gy + 0.05));
        }
        PARK_GATES[`${l.id}-gate`] = { top: HB, lift: HB - 0.09 - (hi + lo) / 2 };
      } else {
        // (t53) S3: the gate runs in the street wall (guides in the jambs) and rolls up into a drum
        // on the inner face of the wall ABOVE the opening head: from the street the opening is a
        // clean rectangle (no housing, no bar at the head); from inside the drum is seen over it.
        const head = GATE_HEAD[l.id];
        const ceil = Math.min(head + 0.6, ...LEVELS.map((o) => o.z - SLAB_T).filter((v) => v > head)) - 0.003; // under the slab above the head
        const hTop = Math.min(ceil, head + 0.45);
        put("gate:parkHousing", box(r.gateX0 - 0.1, head + 0.003, D - 0.05 - 0.42, r.gateX1 + 0.1, hTop, D - 0.05));
        for (const [xa, xb] of [[r.gateX0 - 0.03, r.gateX0 + 0.02], [r.gateX1 - 0.02, r.gateX1 + 0.03]]) {
          put("gate:steelFire", box(xa, lo - 0.05, gy - 0.05, xb, head, gy - 0.03));
          put("gate:steelFire", box(xa, lo - 0.05, gy + 0.03, xb, head, gy + 0.05));
        }
        // (Luisa, dic-2026) the open S3 gate disappeared completely into the wall and the opening
        // read as a void with no gate: like S1/S2, open it stops with its hazard bottom bar just
        // under the head, and a steel head channel ties the two guides across the opening.
        put("gate:steelFire", box(r.gateX0 - 0.03, head - 0.05, gy - 0.05, r.gateX1 + 0.03, head, gy + 0.05));
        PARK_GATES[`${l.id}-gate`] = { top: head - 0.05, lift: head - 0.14 - lo };
      }
      const HB = inWall ? GATE_HEAD[l.id] : top - 0.45;
      // rubber seal, hazard-striped bottom bar, slats (ribbed) on a backing sheet
      gput("steelFire", warpedSolid(gxs, [gy - 0.02, gy + 0.02], (x) => foot(x) + 0.015, (x) => foot(x)));
      gput("hazard", warpedSolid(gxs, [gy - 0.035, gy + 0.035], (x) => foot(x) + 0.12, (x) => foot(x) + 0.015));
      gput("gateSteel", warpedSolid(gxs, [gy - 0.012, gy + 0.012], () => HB + 0.05, (x) => foot(x) + 0.12));
      for (let hz = hi + 0.12 + 0.02; hz < HB + 0.05; hz += 0.1) gput("gateSteel", box(ga, hz, gy - 0.024, gb, Math.min(HB + 0.05, hz + 0.075), gy + 0.024));
    }

    // ---------------------------------------------------------------- stairs (U, 16 x 0.1875)
    // The storey z..z+3 of both U stairs (src/vertical.ts STAIR_CORES); the flights hang
    // (0.25 m slab) over the flight of the storey below. Escalera común (core): concrete and
    // brushed-steel rails; escalera de emergencia (east): red rails, yellow nosings, exit signs.
    const R = RISER;
    for (const c of STAIR_CORES) {
      const T = (c.n7 - c.n0) / 7;
      const em = c.kind === "emergency";
      // (t47) flights and landing run 2 cm into the enclosure walls: no slit between the
      // stringer side and the wall seen from the landing above
      const yA: [number, number] = [c.y0 - 0.02, c.yd - 0.05];
      const yB: [number, number] = [c.yd + 0.05, c.y1 + 0.02];
      for (let i = 1; i <= 7; i++) {
        const xa = c.n0 + (i - 1) * T;
        put("stair:parkSlab", box(xa, z + i * R - 0.25, yA[0], xa + T, z + i * R, yA[1]));
        if (em) put("stair:parkYellowPaint", box(xa, z + i * R, yA[0] + 0.05, xa + 0.05, z + i * R + 0.003, yA[1] - 0.05));
      }
      put("stair:parkSlab", box(c.n7, z + 8 * R - 0.25, c.y0 - 0.02, c.x1 + 0.02, z + 8 * R, c.y1 + 0.02));
      for (let j = 9; j <= 15; j++) {
        const xb = c.n7 - (j - 8) * T;
        put("stair:parkSlab", box(xb, z + j * R - 0.25, yB[0], xb + T, z + j * R, yB[1]));
        if (em) put("stair:parkYellowPaint", box(xb + T - 0.05, z + j * R, yB[0] + 0.05, xb + T, z + j * R + 0.003, yB[1] - 0.05));
      }
      // floor landing on the door side (S1/S2: inside the slab hole; S3 has a full floor)
      if (l.id !== "S3") put("stair:parkFloor", box(c.x0, z - SLAB_T, c.y0, c.n0, z, c.yd - 0.05));
      // landing of the floor above (band B) — S1: the N1 plate
      if (l.id !== "S1") put("stair:parkFloor", box(c.x0, z + 16 * R - SLAB_T, c.yd - 0.05, c.n0, z + 16 * R, c.y1));
      // open well between the flights (no divider wall): balustrades on both inner edges
      stairEye(put, box, c, z, em ? "railRed" : "steelBrush");
      // S3: the space under the first flight back is closed
      if (l.id === "S3") put("stair:parkWall", box(c.x0, z, c.yd - 0.05, c.n0, z + 2.75, c.yd + 0.05));
      stairRails(put, box, c, z, em ? "railRed" : "steelBrush");
      // bulkhead lights: floor landing and mid landing
      put("stair:parkLed", box(c.x0 + 0.02, z + 2.35, c.y0 + 0.35, c.x0 + 0.06, z + 2.45, c.y0 + 0.75));
      put("stair:parkLed", box(c.x1 - 0.06, z + 1.5 + 2.2, (c.y0 + c.y1) / 2 - 0.2, c.x1 - 0.02, z + 1.5 + 2.3, (c.y0 + c.y1) / 2 + 0.2));
      // level plate on the wall of the floor landing (band B side wall, facing the door)
      const name = l.id;
      const lines: Array<[string, number, number?]> = em
        ? [[name, 150, 800], ["SALIDA ↑ NIVEL 1", 46, 700], ["Escalera de emergencia", 34, 500]]
        : [[name, 150, 800], ["↑ Nivel 1 · Plazoleta", 44, 700], [l.id === "S3" ? "Escalera común" : "↓ " + (l.id === "S1" ? "S2 · S3" : "S3"), 38, 500]];
      const lp = levelPlate(c, l.id);
      pending.push([l.id, H.textSign(lines, em ? "#00843d" : "#2b3440", "#ffffff", lp.x, lp.h, lp.y, 1, 0, lp.w, lp.hgt)]);
    }

    // ---------------------------------------------------------------- lift landing doors (north face)
    for (const lf of l.lifts) {
      const cx = (lf[0] + lf[2]) / 2;
      const y1 = 30.279;
      // landing door leaves: animated with the car (main.ts)
      put("lifts:metal", box(cx - 0.56, z, y1 - 0.01, cx - 0.48, z + 2.2, y1 + 0.03));
      put("lifts:metal", box(cx + 0.48, z, y1 - 0.01, cx + 0.56, z + 2.2, y1 + 0.03));
      put("lifts:metal", box(cx - 0.56, z + 2.1, y1 - 0.01, cx + 0.56, z + 2.2, y1 + 0.03));
      put("lifts:parkWall", box(cx - 0.56, z + 2.2, y1 - 0.15, cx + 0.56, top, y1));
    }
    // lift pit at the bottom level (closes the shafts seen from above)
    if (l.id === "S3") put("lifts:metal", box(CORE.lifts[0], z - 1.4, CORE.lifts[1], CORE.lifts[2], z - 1.38, CORE.lifts[3]));
    // wall pieces of the shaft front either side of the two landing doors
    const cxs = l.lifts.map((lf) => (lf[0] + lf[2]) / 2).sort((a, b) => a - b);
    const pieces: Array<[number, number]> = [[CORE.lifts[0], cxs[0] - 0.56], [cxs[0] + 0.56, cxs[1] - 0.56], [cxs[1] + 0.56, CORE.lifts[2]]];
    for (const [a, b] of pieces) if (b - a > 0.02) put("lifts:parkWall", box(a, z, 30.129, b, top, 30.279));

    // ---------------------------------------------------------------- S1 shut containers, S2 panel
    for (const c of l.containers) {
      put("bins:binGreen", box(c[0] + 0.02, z, c[1] + 0.02, c[2] - 0.02, z + 1.05, c[3] - 0.02));
      put("bins:metal", box(c[0], z + 1.05, c[1], c[2], z + 1.1, c[3]));
    }
    // S2: the 3.10 m line of PS-ARQ-PUERTAS on the west face of the "cuartos técnicos" (AR_01,
    // between the MOTOS bay and the emergency stair) — no door block, so a louvred light-grey
    // steel front: frame, three ventilated panels (the middle pair are the doors, handle and
    // sign), wall over the 2.40 m head. It was a plain black 2.40 m slab (t45 "¿esa pared negra?").
    for (const p of l.raw.panels as Rect4[]) {
      const alongY = p[3] - p[1] > p[2] - p[0];
      if (!alongY) continue;
      const [x0, x1] = [p[0], p[2]];
      const [y0, y1] = [p[1], p[3]];
      const HD = 2.4;
      put("panel:parkHousing", box(x0, z, y0, x1, z + HD, y0 + 0.06));
      put("panel:parkHousing", box(x0, z, y1 - 0.06, x1, z + HD, y1));
      put("panel:parkHousing", box(x0, z + HD - 0.06, y0, x1, z + HD, y1));
      const n = 3;
      const pw = (y1 - y0 - 0.12) / n;
      for (let k = 0; k < n; k++) {
        const a = y0 + 0.06 + k * pw;
        const b = a + pw;
        put("panel:techGrille", box(x0 + 0.03, z + 0.02, a + 0.01, x1 - 0.03, z + HD - 0.06, b - 0.01));
        if (k > 0) put("panel:parkHousing", box(x0, z, a - 0.02, x1, z + HD - 0.06, a + 0.02));
        // louvres on the parking face (west, -x)
        for (let hz = z + 0.25; hz < z + HD - 0.25; hz += 0.09) {
          if (hz > z + 0.85 && hz < z + 1.55 && k !== 0) continue; // plain mid rail on the doors
          put("panel:parkHousing", box(x0 - 0.012, hz, a + 0.08, x0 + 0.03, hz + 0.03, b - 0.08));
        }
      }
      // pull handles of the double door (middle panel)
      const m = y0 + 0.06 + 1.5 * pw;
      put("panel:stainlessP", box(x0 - 0.05, z + 0.95, m - 0.35, x0 - 0.03, z + 1.25, m - 0.33));
      put("panel:parkWall", box(x0, z + HD, y0, x1, top, y1));
      pending.push([l.id, H.techSign(x0 - 0.016, z + HD + 0.15, m, -1, 0, 0.54, 0.2)]);
    }

    // ---------------------------------------------------------------- doors (doors.ts system)
    for (const d of PARKING_DOORS.filter((q) => q.id.startsWith(l.id) && q.kind !== "gate")) {
      for (const leaf of d.leaves) {
        const lput: Put = (n, g) => put0(`${l.id}@${leaf.id}:${n}`, g);
        if (d.kind === "fire") H.fireLeaf(lput, leaf);
        else H.techLeaf(lput, leaf);
      }
      // steel frame + wall over the head
      const x0 = Math.min(...d.leaves.map((q) => q.rect.x0)) - 0.045;
      const x1 = Math.max(...d.leaves.map((q) => q.rect.x1)) + 0.045;
      const y0 = Math.min(...d.leaves.map((q) => q.rect.y0));
      const y1 = Math.max(...d.leaves.map((q) => q.rect.y1));
      put("doors:steelFire", box(x0, z, y0 - 0.05, x1, z + 2.16, y0));
      put("doors:steelFire", box(x0, z, y1, x1, z + 2.16, y1 + 0.05));
      put("doors:steelFire", box(x0, z + 2.1, y0, x1, z + 2.16, y1));
      put("doors:parkWall", box(x0 + 0.01, z + 2.16, y0 - 0.05, x1 - 0.01, top, y1 + 0.05));
      const cy = (y0 + y1) / 2;
      const common = d.kind === "fire" && d.id.endsWith("-fire-1"); // escalera común (core)
      if (common) pending.push([l.id, H.textSign([["ESCALERA", 84, 800], ["Nivel 1 · Plazoleta ↑", 40, 600]], "#2b3440", "#ffffff", x0 - 0.03, z + 2.4, cy, -1, 0, 0.5, 0.2)]);
      else if (d.kind === "fire") pending.push([l.id, H.exitSign(x0 - 0.03, z + 2.4, cy, -1, 0, 0.46, 0.2)]);
      else if (d.id.endsWith("-shuts")) pending.push([l.id, H.chuteSign(x0 - 0.016, z + 2.4, cy, -1, 0, 0.56, 0.2)]);
      else pending.push([l.id, H.techSign(x0 - 0.016, z + 2.4, cy, -1, 0, 0.54, 0.2)]);
    }

    // ---------------------------------------------------------------- LED battens on the ceiling
    for (let x = 1.9; x < 27.5; x += 3.6) {
      for (let y = 1.6; y < 44; y += 3.4) {
        if (!inRing(l.outline, x, y)) continue;
        if ([CORE.stair, CORE.lifts, CORE.east].some((h) => inRect(h, x, y, 0.8))) continue;
        // under the ramp of the level above the slab hangs lower than the ceiling
        if (above.some((o) => inRect([o.x0, o.y0, o.x1, D], x, y, 0.8))) continue;
        if (l.columns.some((c) => inRect(c, x, y, 0.9))) continue;
        if (l.walls.some((w) => {
          const xs = w.map((p) => p[0]);
          const yy = w.map((p) => p[1]);
          return inRect([Math.min(...xs), Math.min(...yy), Math.max(...xs), Math.max(...yy)], x, y, 0.75);
        })) continue;
        if (l.id === "S2" && inRect([1.46, 40.839, 5.026, D], x, y, 0.3)) continue;
        put("led:parkHousing", box(x - 0.62, top - 0.05, y - 0.06, x + 0.62, top, y + 0.06));
        put("led:parkLed", box(x - 0.6, top - 0.075, y - 0.04, x + 0.6, top - 0.05, y + 0.04));
      }
    }
  }

  // ------------------------------------------------------------------ S1 ceiling = N1 underside
  {
    const l = LEVELS[0];
    let ring = l.outline.map((p) => [...p]);
    ring = notch(ring, 0, front.x0, front.x1, front.y1);
    // rear side stair of N1 (video-t40): cut below N+0.00 at x 21.858.. east, y 43.239..D
    const i = ring.findIndex((p) => p[0] === 26.18 && p[1] === D);
    if (i >= 0) ring.splice(i, 1, [21.858, D], [21.858, 43.239], [26.147, 43.239]);
    // (t47) stair holes 3 cm (core) / 1 cm (east) larger than the wells: the slab edge sits
    // behind the stucco lining of the well (scene.ts) instead of coplanar with the paving edge
    const grow = (r: Rect4, d: number): Rect4 => [r[0], r[1] - d, r[2] + d, r[3] + d];
    const g = slab(ring, [grow(CORE.stair, 0.03), CORE.lifts, grow(CORE.east, 0.01)], -SLAB_T, -0.005);
    put0("S1c@ceil:parkSlab", g);
    // drop under the front entrance ramp (the ramp fill stops at front.bottom)
    put0("S1c@ceil:parkSlab", box(front.x0 - 0.15, front.bottom - SLAB_T, 0, front.x1 + 0.15, front.bottom, front.y1 + 0.15));
  }
}

export const PARK_LEVEL_GROUPS = ["S1", "S1c", "S2", "S3"] as const;
