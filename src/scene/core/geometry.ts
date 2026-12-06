/**
 * Primitivas de geometría compartidas (cajas, prismas, arcos, tubos…) y el tipo `Put` con el
 * que cada constructor entrega sus piezas por material. Sin cotas propias: solo formas.
 */
import * as THREE from "three";
import { SIDEWALK_PTS, sidewalkZ } from "../../front.ts";

type Put = (n: string, g: THREE.BufferGeometry) => void;

type Bucket = Map<string, THREE.BufferGeometry[]>;

const pending: THREE.Object3D[] = [];

/** Non-indexed, flat normals, world-space box-projected UVs (tile metres per texture repeat). */
function sanitize(geo: THREE.BufferGeometry, tileSize: number | [number, number]) {
  const keepUV = Boolean(geo.userData.uvDone);
  const g = geo.getIndex() ? geo.toNonIndexed() : geo;
  const [tu, tv] = typeof tileSize === "number" ? [tileSize, tileSize] : tileSize;
  const tile = tu;
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  if (keepUV) {
    if (!geo.userData.keepColor) g.deleteAttribute("color");
    return g;
  }
  const uv = new Float32Array(pos.count * 2);
  if (tile > 0) {
    for (let i = 0; i < pos.count; i++) {
      const ax = Math.abs(nor.getX(i));
      const ay = Math.abs(nor.getY(i));
      const az = Math.abs(nor.getZ(i));
      let u: number;
      let v: number;
      if (ay >= ax && ay >= az) {
        u = pos.getX(i);
        v = pos.getZ(i);
      } else if (ax >= az) {
        u = pos.getZ(i);
        v = pos.getY(i);
      } else {
        u = pos.getX(i);
        v = pos.getY(i);
      }
      uv[i * 2] = u / tu;
      uv[i * 2 + 1] = v / tv;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.deleteAttribute("color");
  return g;
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const geo = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return geo;
}

function signedArea(ring: number[][]) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function prism(ring: number[][], y0: number, y1: number) {
  let pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
    ? ring.slice(0, -1)
    : ring.slice();
  // Plan +y maps to world +Z, which mirrors the handedness: clockwise plan rings face outward.
  if (signedArea(pts) > 0) pts = pts.reverse();
  const n = pts.length;
  const pos: number[] = [];
  const push = (x: number, y: number, z: number) => pos.push(x, y, z);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    push(a[0], y0, a[1]);
    push(b[0], y0, b[1]);
    push(b[0], y1, b[1]);
    push(a[0], y0, a[1]);
    push(b[0], y1, b[1]);
    push(a[0], y1, a[1]);
  }
  // Caps: triangulate properly (rings can be concave).
  const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const cw = !THREE.ShapeUtils.isClockWise(contour);
  for (const t of tris) {
    const [i0, i1, i2] = cw ? t : [t[0], t[2], t[1]];
    push(pts[i0][0], y1, pts[i0][1]);
    push(pts[i1][0], y1, pts[i1][1]);
    push(pts[i2][0], y1, pts[i2][1]);
    push(pts[i0][0], y0, pts[i0][1]);
    push(pts[i2][0], y0, pts[i2][1]);
    push(pts[i1][0], y0, pts[i1][1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

const rectRing = (r: { x0: number; y0: number; x1: number; y1: number }) => [
  [r.x0, r.y0],
  [r.x1, r.y0],
  [r.x1, r.y1],
  [r.x0, r.y1],
];

/** Shape in the XY plane (x, height) extruded along +Z from z0 to z1. */
function extrudeZ(shape: THREE.Shape, z0: number, z1: number, segments = 18) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: segments });
  geo.translate(0, 0, z0);
  return geo;
}

function archShape(x0: number, x1: number, y0: number, spring: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.lineTo(x1, y0);
  s.lineTo(x1, spring);
  s.absarc(cx, spring, r, 0, Math.PI, false);
  s.lineTo(x0, y0);
  return s;
}

/** Wall panel above an arched opening (between the arch and the slab). */
function spandrel(x0: number, x1: number, spring: number, top: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, spring);
  s.lineTo(x0, top);
  s.lineTo(x1, top);
  s.lineTo(x1, spring);
  s.absarc(cx, spring, r, 0, Math.PI, false);
  return s;
}

/** Brick surround: jambs and voussoir ring around an arched opening. */
function archSurround(x0: number, x1: number, spring: number, ring: number, base = 0.02) {
  const r = (x1 - x0) / 2;
  const R = r + ring;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - R, base);
  s.lineTo(cx - r, base);
  s.lineTo(cx - r, spring);
  s.absarc(cx, spring, r, Math.PI, 0, true);
  s.lineTo(cx + r, base);
  s.lineTo(cx + R, base);
  s.lineTo(cx + R, spring);
  s.absarc(cx, spring, R, 0, Math.PI, false);
  s.lineTo(cx - R, base);
  return s;
}

/** Deterministic PRNG (mulberry32) so the brick pattern is the same on every load. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInRingLocal(x: number, y: number, ring: number[][]) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Discreet bronze plate with the shop number (the renders show no commercial signs). */

/** Put wrapper that lifts everything it receives by dy (objects modelled on a flat base). */
function lifted(put: Put, dy: number): Put {
  return (n, g) => {
    g.translate(0, dy, 0);
    put(n, g);
  };
}

/** x breakpoints of the andén profile inside [xa, xb]. */
function profileXs(xa: number, xb: number) {
  return [xa, ...SIDEWALK_PTS.map((p) => p[0]).filter((x) => x > xa + 1e-6 && x < xb - 1e-6), xb];
}

/**
 * Slab whose top follows the andén (minus `drop`, plus `lift`), `thick` thick, across plan y in
 * [y0, y1]. The profile is a polygon in (x, height) extruded along y.
 */
function slopedSlab(put: Put, mat: string, xa: number, xb: number, y0: number, y1: number, drop: number, thick: number, lift = 0) {
  const xs = profileXs(xa, xb);
  const top = (x: number) => sidewalkZ(x) - drop + lift;
  const s = new THREE.Shape();
  s.moveTo(xs[0], top(xs[0]) - thick);
  s.lineTo(xs[xs.length - 1], top(xs[xs.length - 1]) - thick);
  for (let i = xs.length - 1; i >= 0; i--) s.lineTo(xs[i], top(xs[i]));
  put(mat, extrudeZ(s, y0, y1, 1));
}

/** Plinth between the andén and N+0.00: top at 0, bottom `into` below the andén. */
function plinth(put: Put, mat: string, xa: number, xb: number, y0: number, y1: number, into = 0.06) {
  const xs = profileXs(xa, xb);
  const s = new THREE.Shape();
  s.moveTo(xs[0], sidewalkZ(xs[0]) - into);
  s.lineTo(xs[xs.length - 1], sidewalkZ(xs[xs.length - 1]) - into);
  s.lineTo(xs[xs.length - 1], 0);
  s.lineTo(xs[0], 0);
  put(mat, extrudeZ(s, y0, y1, 1));
}

/** Put wrapper that rotates geometry about Y (plan frame) and moves it to (x, z). */
function placed(put: Put, x: number, z: number, angle: number): Put {
  return (n, g) => {
    g.rotateY(angle);
    g.translate(x, 0, z);
    put(n, g);
  };
}

const frac = (v: number) => v - Math.floor(v);

/** Thin cylinder between two points. */
function rod(put: Put, mat: string, a: number[], b: number[], r: number) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L = dir.length();
  if (L < 1e-6) return;
  const g = new THREE.CylinderGeometry(r * 0.8, r, L, 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  put(mat, g);
}

/** Tube along a polyline (rattan bands and ribs). */
function tube(put: Put, mat: string, pts: number[][], r: number, segs = 14) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
  put(mat, new THREE.TubeGeometry(curve, segs, r, 5, false));
}

/** Rectangle minus rectangular holes, as a list of rectangles (grid cells merged along x). */
function rectMinusHoles(r: number[], holes: number[][]): number[][] {
  const hs = holes.filter((h) => h[0] < r[2] && h[2] > r[0] && h[1] < r[3] && h[3] > r[1]);
  if (!hs.length) return [r];
  const xs = [...new Set([r[0], r[2], ...hs.flatMap((h) => [h[0], h[2]]).filter((v) => v > r[0] && v < r[2])])].sort((a, b) => a - b);
  const ys = [...new Set([r[1], r[3], ...hs.flatMap((h) => [h[1], h[3]]).filter((v) => v > r[1] && v < r[3])])].sort((a, b) => a - b);
  const out: number[][] = [];
  for (let j = 0; j + 1 < ys.length; j++) {
    let run: number[] | null = null;
    for (let i = 0; i + 1 < xs.length; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cy = (ys[j] + ys[j + 1]) / 2;
      const holed = hs.some((h) => cx > h[0] && cx < h[2] && cy > h[1] && cy < h[3]);
      if (holed) {
        if (run) out.push(run);
        run = null;
      } else if (run) run[2] = xs[i + 1];
      else run = [xs[i], ys[j], xs[i + 1], ys[j + 1]];
    }
    if (run) out.push(run);
  }
  return out;
}

/** Vertical wall prism (plan ring extruded in world y) with polygonal holes cut through. */
function holedPrism(ring: number[][], holes: number[][][], y0: number, y1: number) {
  const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
  for (const h of holes) {
    if (h.length < 3) continue;
    shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))));
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.translate(0, 0, y0);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Horizontal plate over a plan ring with rectangular holes, y0..y1 (world up). */
function holedPlate(ring: number[][], holes: number[][], y0: number, y1: number) {
  const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
  for (const [x0, a0, x1, a1] of holes) {
    const h = new THREE.Path();
    h.moveTo(x0, -a0);
    h.lineTo(x0, -a1);
    h.lineTo(x1, -a1);
    h.lineTo(x1, -a0);
    h.closePath();
    shape.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.translate(0, 0, y0);
  g.rotateX(-Math.PI / 2);
  return g;
}

export { pending, sanitize, box, prism, holedPrism, rectRing, extrudeZ, archShape, spandrel, archSurround, rng, pointInRingLocal, lifted, slopedSlab, plinth, placed, frac, rod, tube, rectMinusHoles, holedPlate };
export type { Put, Bucket };
