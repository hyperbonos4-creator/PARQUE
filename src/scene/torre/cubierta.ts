/**
 * Roof N. CUBIERTA +24.00 (Luisa 4-dic-2026): clay canal-tile roof sloping inward to the central
 * void, which stays open. Structure slab at +24.00 (holes: the void and the ventiladeros); four tile
 * planes (src/torre.ts roofFacets) with the valleys on the diagonals; a box gutter round the void
 * with a downpipe in each corner; the outer perimeter walls rise with the roof and finish 0.25 m
 * over the tiles with a brick coping; stair and lift penthouses as before.
 */
import * as THREE from "three";
import { FLOOR_Z, STAIR_CORES, ROOF_Z, TOWER_IDS } from "../../vertical.ts";
import {
  ROOF_GUTTER_RECT,
  ROOF_TILE_Z0,
  SHAFTS,
  TOWER_SLAB,
  TOWER_VOID,
  VENTILADEROS,
  plan,
  roofFacets,
  roofTileZ,
} from "../../torre.ts";
import { type Put, box, holedPlate } from "../core/geometry.ts";

/** Tile texture repeat: one canvas tile = 1.6 m x 1.6 m (8 canal tiles across, 4 courses). */
const TILE_REPEAT = 1.6;
/** Perimeter wall: thickness and height over the tiles. */
const WALL_T = 0.15;
const WALL_OVER = 0.25;

function tileSurface(put: Put) {
  for (const f of roofFacets()) {
    const contour = f.ring.map((p) => new THREE.Vector2(p[0], p[1]));
    const holes = f.holes.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
    const tris = THREE.ShapeUtils.triangulateShape(contour, holes);
    const pts = [...contour, ...holes.flat()];
    const pos: number[] = [];
    const uv: number[] = [];
    // u across the slope (along the eave), v down the slope
    const [dx, dy] = f.down;
    const ux = -dy;
    const uy = dx;
    for (const t of tris) {
      const vs = t.map((i) => pts[i]);
      // face up: plan (x, y) -> world (x, z = y) flips handedness, so wind clockwise in plan
      const cross = (vs[1].x - vs[0].x) * (vs[2].y - vs[0].y) - (vs[1].y - vs[0].y) * (vs[2].x - vs[0].x);
      const order = cross > 0 ? [0, 2, 1] : [0, 1, 2];
      for (const k of order) {
        const p = vs[k];
        pos.push(p.x, roofTileZ(p.x, p.y), p.y);
        uv.push((p.x * ux + p.y * uy) / TILE_REPEAT, (p.x * dx + p.y * dy) / TILE_REPEAT);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    g.userData.uvDone = true;
    put("roofTile", g);
  }
}

/** Box from a plan segment, `t` thick toward the inward normal (nx, ny), top sloping hA -> hB. */
function slopedWall(a: number[], b: number[], nx: number, ny: number, t: number, base: number, hA: number, hB: number, band = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(L, 1, t);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const top = pos.getY(i) > 0;
    const s = (x + L / 2) / L;
    const h = hA + (hB - hA) * s;
    pos.setY(i, top ? h : band > 0 ? h - band : base);
  }
  g.computeVertexNormals();
  g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  g.translate((a[0] + b[0]) / 2 + (nx * t) / 2, 0, (a[1] + b[1]) / 2 + (ny * t) / 2);
  return g;
}

function perimeter(put: Put) {
  const ring = plan("P7").slab;
  if (!ring) return;
  let area = 0;
  for (let i = 0; i < ring.length; i++) area += ring[i][0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * ring[i][1];
  const s = area > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const L = Math.hypot(ex, ey);
    if (L < 0.02) continue;
    const nx = (-ey / L) * s;
    const ny = (ex / L) * s;
    // one piece where the roof edge is straight along the wall (inside one plane), else 0.6 m pieces
    const hz = (t: number) => roofTileZ(a[0] + ex * t + nx * WALL_T, a[1] + ey * t + ny * WALL_T);
    const straight = [0.25, 0.5, 0.75].every((t) => Math.abs(hz(t) - (hz(0) + (hz(1) - hz(0)) * t)) < 0.003);
    const n = straight ? 1 : Math.max(1, Math.ceil(L / 0.6));
    for (let k = 0; k < n; k++) {
      const p = [a[0] + (ex * k) / n, a[1] + (ey * k) / n];
      const q = [a[0] + (ex * (k + 1)) / n, a[1] + (ey * (k + 1)) / n];
      // top over the tiles at the inner face of the wall
      const hp = roofTileZ(p[0] + nx * WALL_T, p[1] + ny * WALL_T) + WALL_OVER;
      const hq = roofTileZ(q[0] + nx * WALL_T, q[1] + ny * WALL_T) + WALL_OVER;
      put("stucco", slopedWall(p, q, nx, ny, WALL_T, ROOF_Z, hp - 0.06, hq - 0.06));
      // brick coping, 3 cm proud outside
      const po = [p[0] - nx * 0.03, p[1] - ny * 0.03];
      const qo = [q[0] - nx * 0.03, q[1] - ny * 0.03];
      put("brick", slopedWall(po, qo, nx, ny, WALL_T + 0.06, 0, hp, hq, 0.06));
    }
  }
}

function gutter(put: Put) {
  const V = TOWER_VOID;
  const I = ROOF_GUTTER_RECT;
  const z = ROOF_Z;
  const z0 = ROOF_TILE_Z0;
  // gutter floor (zinc) between the void edge and the tile eave, lip on the void edge
  const strips: Array<[number, number, number, number]> = [
    [I.x0, I.y0, I.x1, V.y0],
    [I.x0, V.y1, I.x1, I.y1],
    [I.x0, V.y0, V.x0, V.y1],
    [V.x1, V.y0, I.x1, V.y1],
  ];
  for (const [x0, y0, x1, y1] of strips) put("metal", box(x0, z + 0.02, y0, x1, z + 0.04, y1));
  // void-side lip (stucco upstand with concrete cap) and the eave fascia under the tiles
  const lip = 0.08;
  put("stucco", box(V.x0 - lip, z, V.y0 - lip, V.x1 + lip, z + 0.16, V.y0));
  put("stucco", box(V.x0 - lip, z, V.y1, V.x1 + lip, z + 0.16, V.y1 + lip));
  put("stucco", box(V.x0 - lip, z, V.y0, V.x0, z + 0.16, V.y1));
  put("stucco", box(V.x1, z, V.y0, V.x1 + lip, z + 0.16, V.y1));
  put("brick", box(I.x0, z, I.y0, I.x1, z0, I.y0 + 0.04));
  put("brick", box(I.x0, z, I.y1 - 0.04, I.x1, z0, I.y1));
  put("brick", box(I.x0, z, I.y0, I.x0 + 0.04, z0, I.y1));
  put("brick", box(I.x1 - 0.04, z, I.y0, I.x1, z0, I.y1));
  // tile ends along the eave: half-round noses, every 0.2 m
  const nose = (x: number, y: number, rotY: number) => {
    const g = new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8, 1, false, Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2);
    g.rotateY(rotY);
    g.translate(x, z0, y);
    put("pot", g);
  };
  for (let x = I.x0 + 0.1; x < I.x1 - 0.05; x += 0.2) {
    nose(x, I.y0 - 0.04, 0);
    nose(x, I.y1 + 0.04, 0);
  }
  for (let y = I.y0 + 0.1; y < I.y1 - 0.05; y += 0.2) {
    nose(I.x0 - 0.04, y, Math.PI / 2);
    nose(I.x1 + 0.04, y, Math.PI / 2);
  }
  // downpipes (Luisa 4-dic-2026: no loose black post by the stair): two, in the south corners of
  // the void (away from the stair core), against the slab edges, clamped at every floor
  for (const [x, y] of [[V.x0 + 0.056, V.y0 + 0.056], [V.x1 - 0.056, V.y0 + 0.056]]) {
    // painted in the wall colour (they do not read as black posts)
    put("stucco", new THREE.CylinderGeometry(0.05, 0.05, z - 4.54, 10).translate(x, (z + 4.54) / 2, y));
    for (const id of TOWER_IDS) {
      const h = FLOOR_Z[id] + 1.2;
      put("stucco", box(x - 0.06, h, y - 0.06, x + 0.06, h + 0.04, y + 0.06));
    }
  }
}

export function buildRoofTiles(put0: Put) {
  const put: Put = (name, geo) => put0(`CUB@${name}`, geo);
  const top = plan("P7");
  const z = ROOF_Z;
  if (!top.slab) return;
  const r = (q: { x0: number; y0: number; x1: number; y1: number }) => [q.x0, q.y0, q.x1, q.y1];
  put("roof", holedPlate(top.slab, [r(TOWER_VOID), ...VENTILADEROS.map((v) => r(v.hole))], z - TOWER_SLAB, z));
  put("brick", ringBand(top.slab, z - TOWER_SLAB, z));
  tileSurface(put);
  perimeter(put);
  gutter(put);
  // ventiladeros: open to the sky, a 0.6 m stucco curb round them over the tiles
  for (const v of VENTILADEROS) {
    const h = v.hole;
    const zt = Math.max(roofTileZ(h.x0, h.y0), roofTileZ(h.x1, h.y1), roofTileZ(h.x0, h.y1), roofTileZ(h.x1, h.y0)) + 0.3;
    put("stucco", box(h.x0 - 0.1, z, h.y0 - 0.1, h.x1 + 0.1, zt, h.y0));
    put("stucco", box(h.x0 - 0.1, z, h.y1, h.x1 + 0.1, zt, h.y1 + 0.1));
    put("stucco", box(h.x0 - 0.1, z, h.y0, h.x0, zt, h.y1));
    put("stucco", box(h.x1, z, h.y0, h.x1 + 0.1, zt, h.y1));
    put("concrete", box(h.x0 - 0.12, zt, h.y0 - 0.12, h.x1 + 0.12, zt + 0.04, h.y1 + 0.12));
  }
  // penthouses: the two stairs and the lift overrun, standing clear of the tiles
  const hut = (x0: number, y0: number, x1: number, y1: number, h0: number) => {
    const hi = Math.max(roofTileZ(x0, y0), roofTileZ(x1, y0), roofTileZ(x0, y1), roofTileZ(x1, y1)) - z;
    const h = Math.max(h0, hi + 1.2);
    put("stucco", box(x0, z, y0, x1, z + h, y0 + 0.15));
    put("stucco", box(x0, z, y1 - 0.15, x1, z + h, y1));
    put("stucco", box(x0, z, y0 + 0.15, x0 + 0.15, z + h, y1 - 0.15));
    put("stucco", box(x1 - 0.15, z, y0 + 0.15, x1, z + h, y1 - 0.15));
    put("roof", box(x0 - 0.1, z + h, y0 - 0.1, x1 + 0.1, z + h + 0.18, y1 + 0.1));
    put("brick", box(x0 - 0.1, z + h, y0 - 0.1, x1 + 0.1, z + h + 0.06, y1 + 0.1));
  };
  for (const c of STAIR_CORES) hut(c.x0 - 0.15, c.y0 - 0.15, c.x1 + 0.15, c.y1 + 0.15, 2.7);
  hut(SHAFTS.x0 - 0.15, SHAFTS.y0 - 0.15, SHAFTS.x1 + 0.15, SHAFTS.y1 + 0.15, 1.8);
}

/** Vertical band on the slab edge (outward faces). */
function ringBand(ring: number[][], y0: number, y1: number) {
  const pos: number[] = [];
  let a = 0;
  for (let i = 0; i < ring.length; i++) a += ring[i][0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * ring[i][1];
  const pts = a > 0 ? [...ring].reverse() : ring;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const ox = (-(q[1] - p[1]) / L) * 0.004;
    const oy = ((q[0] - p[0]) / L) * 0.004;
    const A = [p[0] + ox, p[1] + oy];
    const B = [q[0] + ox, q[1] + oy];
    pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Height of the front perimeter wall top (set-back front, y = 3.30): the pilasters end there. */
export const frontWallTop = (y: number) => roofTileZ(17.7, y + WALL_T) + WALL_OVER;
