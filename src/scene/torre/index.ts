/**
 * Torre de vivienda, Pisos 2–7 and the roof (DWG plans N2–N7 + CUBIERTA, sections AA'/BB'/CC').
 * One group per floor (P2…P7, CUB) so the level navigator and the cutaways can hide the floors
 * above the one being visited. Everything comes from src/torre.ts (torre.geometry.json):
 *  - slab of each floor (0.32 m, N3…N7; Piso 2 stands on the N+4.20 plate of Nivel 1) with the
 *    void, the stair wells and the lift shafts open, brick band on the façade edge;
 *  - every wall of the plan, storey high (floor to the underside of the slab above);
 *  - doors: lintel at 2.10 over each door gap; windows: the MUROS window blocks, sill 0 onto a
 *    balcony or terrace, 1.00 otherwise, head 2.40, brown frame and glass;
 *  - balcony railings (black steel) on the hollow balcony outlines and the N6/N7 parapet line;
 *    the park front of Pisos 2-4 has one wooden balcony per window (fachadas/balcones.ts);
 *  - the void parapet on the three corridor sides; the two stairs continue to Piso 7;
 *  - roof: slab at N+24.00, parapet, stair and lift penthouses.
 */
import * as THREE from "three";
import { WALL_PATCHES_P2 } from "../../wallPatchesP2.ts";
import { LIFT_CARS, LIFT_DOOR_HALF, LIFT_FRONT_Y0, LIFT_FRONT_Y1, STAIR_CORES, TOWER_IDS, ROOF_Z, riserOf, type StairCore, type TowerId } from "../../vertical.ts";
import {
  DOOR_HEAD,
  RAIL_H,
  SHAFTS,
  TOWER_SLAB,
  TOWER_VOID,
  VOID_NORTH,
  WINDOW_HEAD,
  WINDOW_SILL,
  ceilingZ,
  glazingSill,
  nextZ,
  floorZ,
  isParkBalconyRing,
  TERRACE_DIVIDERS,
  TERRACE_DIVIDER_H,
  TERRACE_Y,
  VENTILADEROS,
  exteriorGrilles,
  GRILLE_T,
  ventWallRect,
  PARK_BALCONY_FLOORS,
  isStairArrivalDoor,
  plan,
  pointInRingT,
  slabHoles,
  type TowerPlan,
} from "../../torre.ts";
import { type Put, box, holedPlate, prism } from "../core/geometry.ts";
import { stairEye, stairRails } from "../sotanos/parkingScene.ts";
import { flightY0, landingSlab, solidFlight } from "../circulacion/stairDraw.ts";
import { isParkWindow, parkFront } from "../fachadas/balcones.ts";
import { PILASTER_TOP, piso5Front, setbackPilasters } from "../fachadas/torreFachada.ts";

const FLOOR_ORDER = (id: TowerId) => TOWER_IDS.indexOf(id);
import { buildRoofTiles } from "./cubierta.ts";
import { buildInteriors, interiorGroup } from "./interiores.ts";
import { buildShowroom201 } from "./showroom201.ts";
import { buildShowroom202 } from "./showroom202.ts";
import { buildShowroom203_207 } from "./showroom203_207.ts";
import { buildShowroom208_210 } from "./showroom208_210.ts";
import { buildShowroomP5Front } from "./showroomP5Front.ts";
import { buildShowroomN6Front } from "./showroomN6Front.ts";
import { isSliderWindow208, isTerraceSlider } from "../../balcony208_210.ts";
import { isSliderWindow } from "../../balcony203_207.ts";
import { buildTowerFireDoor } from "./fireDoor.ts";
import { isN6Slider } from "../../balconyN6.ts";
import { isShowroomFloor } from "../../showroomFloors.ts";
import { buildServiceBay, isTowerChuteHatch } from "./servicio.ts";

const put0Roof = (put: Put): Put => (name, geo) => put(`CUB@${name}`, geo);

/** Fine façade detail of a floor, hidden by the low quality tiers (main.ts syncTower). */
export const detailGroup = (id: TowerId) => `${id}d`;
export const TOWER_GROUPS = [...TOWER_IDS, "CUB", ...TOWER_IDS.map(interiorGroup), ...TOWER_IDS.map(detailGroup)] as const;

type Ring = number[][];
const rectArr = (r: { x0: number; y0: number; x1: number; y1: number }) => [r.x0, r.y0, r.x1, r.y1];

/** Vertical faces of a closed ring between two heights (a band on the slab edge). */
function ringSides(ring: Ring, y0: number, y1: number, out = 0.0) {
  const pos: number[] = [];
  const n = ring.length;
  // signed area: plan +y -> world +z mirrors, so wind like prism() does (faces outward)
  let a = 0;
  for (let i = 0; i < n; i++) a += ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1];
  const pts = a > 0 ? [...ring].reverse() : ring;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    const ex = q[0] - p[0];
    const ey = q[1] - p[1];
    const L = Math.hypot(ex, ey) || 1;
    // outward offset (pts are clockwise in plan): normal = (-ey, ex) / L
    const ox = (-ey / L) * out;
    const oy = (ex / L) * out;
    const A = [p[0] + ox, p[1] + oy];
    const B = [q[0] + ox, q[1] + oy];
    pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Wall with holes (balcony outlines whose inner line does not touch the outer one). */
function holedPrism(ring: Ring, holes: Ring[], y0: number, y1: number) {
  const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.translate(0, 0, y0);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Box along a plan segment a->b, `t` thick (centred), from h0 to h1. */
function segBox(a: number[], b: number[], t: number, h0: number, h1: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(L, h1 - h0, t);
  g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  g.translate((a[0] + b[0]) / 2, (h0 + h1) / 2, (a[1] + b[1]) / 2);
  return g;
}

/** Black steel railing along a->b: top and bottom rails, square balusters every 0.11 m. */
function railing(put: Put, a: number[], b: number[], z: number, h = RAIL_H) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 0.08) return;
  put("frameBlack", segBox(a, b, 0.05, z + h - 0.04, z + h));
  put("frameBlack", segBox(a, b, 0.03, z + 0.08, z + 0.11));
  const n = Math.max(1, Math.round(L / 0.11));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    put("frameBlack", box(x - 0.008, z + 0.11, y - 0.008, x + 0.008, z + h - 0.04, y + 0.008));
  }
}

function bbox(ring: Ring) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of ring) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}

const inSlab = (p: TowerPlan, x: number, y: number) => (p.slab ? pointInRingT(x, y, p.slab) : false);

/** Railing pieces of a railing wall: the sides of its outline that face out of the slab. */
function railingSides(p: TowerPlan, ring: Ring): Array<[number[], number[]]> {
  const r = bbox(ring);
  const inset = 0.025;
  const sides: Array<[number[], number[], number, number]> = [
    [[r.x0, r.y0 + inset], [r.x1, r.y0 + inset], 0, -1],
    [[r.x0, r.y1 - inset], [r.x1, r.y1 - inset], 0, 1],
    [[r.x0 + inset, r.y0], [r.x0 + inset, r.y1], -1, 0],
    [[r.x1 - inset, r.y0], [r.x1 - inset, r.y1], 1, 0],
  ];
  const out: Array<[number[], number[]]> = [];
  for (const [a, b, nx, ny] of sides) {
    const mx = (a[0] + b[0]) / 2 + nx * 0.12;
    const my = (a[1] + b[1]) / 2 + ny * 0.12;
    if (!inSlab(p, mx, my)) out.push([a, b]);
  }
  return out;
}

/** One storey of the U stair (same layout as the basements), base z, riser r. */
function stairStorey(put: Put, c: StairCore, z: number, r: number, mat: string, isTop = false) {
  const T = (c.n7 - c.n0) / 7;
  const strip = c.kind === "emergency" ? "parkYellowPaint" : "steelBrush";
  const sty = (y0: number, y1: number) => ({ y0, y1, body: "concrete", tread: "stone", strip });
  solidFlight(put, box, { x0: c.n0, dir: 1, T, R: r, n: 7, h0: z }, sty(flightY0(c), c.yd - 0.05));
  landingSlab(put, box, c.n7, flightY0(c), c.x1, c.y1 + 0.02, z + 8 * r);
  solidFlight(put, box, { x0: c.n7, dir: -1, T, R: r, n: 7, h0: z + 8 * r }, sty(c.yd + 0.05, c.y1 + 0.02));
  stairEye(put, box, c, z, mat, r, isTop);
  stairRails(put, box, c, z, mat, r);
}

function buildFloor(put0: Put, id: TowerId) {
  const g = id;
  const put: Put = (name, geo) => put0(`${g}@${name}`, geo);
  const putD: Put = (name, geo) => put0(`${detailGroup(id)}@${name}`, geo);
  const p = plan(id);
  const z = floorZ(id);
  const ceil = ceilingZ(id);
  const holes = slabHoles().map(rectArr);

  // ---- slab (Piso 2: the N+4.20 plate of Nivel 1 + the balcony bits past it)
  if (id === "P2") {
    for (const ring of p.slabExtra) {
      put("slabEdge", prism(ring, z - TOWER_SLAB, z));
    }
  } else if (p.slab) {
    put("slabEdge", holedPlate(p.slab, holes, z - TOWER_SLAB, z - 0.002));
    put("brick", ringSides(p.slab, z - TOWER_SLAB, z, 0.004));
  }
  // floor finish in the apartments (porcelain-like tile), 1.5 cm over the slab
  for (const a of p.apartments) put("tile", prism(a.ring, z, z + 0.015));

  // ---- walls
  for (const w of p.walls) {
    if (w.railing) {
      // park-front balconies of Pisos 2-4: one wooden balcony per window (fachadas/balcones.ts)
      if (PARK_BALCONY_FLOORS.includes(id) && isParkBalconyRing(bbox(w.ring))) continue;
      for (const [a, b] of railingSides(p, w.ring)) railing(put, a, b, z);
      continue;
    }
    if (w.holes?.length) put("stucco", holedPrism(w.ring, w.holes, z, ceil));
    else put("stucco", prism(w.ring, z, ceil));
  }

  // ---- doors: lintel over the gap
  const emergency = STAIR_CORES.find((c) => c.kind === "emergency")!;
  // Skip the DWG fire-door gap: it is a skewed parallelogram larger than the leaf.
  // buildTowerFireDoor draws a tight rectangular opening, lintel and wall to the soffit.
  for (const d of p.doors) if (d.gap && !isStairArrivalDoor(d, emergency)) put("stucco", prism(d.gap, z + DOOR_HEAD, ceil));
  buildTowerFireDoor(put0, id);
  buildServiceBay(put0, id);

  // closets / open passages: lintel; assumed windows (gap on the slab edge without a block): 1.00 – 2.20
  for (const o of p.openings) {
    if (o.kind === "open") put("stucco", prism(o.ring, z + DOOR_HEAD, ceil));
    else if (o.kind === "window?" && isTowerChuteHatch(o)) {
      // trampillas del shut (PS-ARQ-PUERTAS): muro lleno; servicio.ts pone la tolva inoxidable
      put("stucco", prism(o.ring, z, ceil));
    } else if (o.kind === "window?") {
      put("stucco", prism(o.ring, z, z + WINDOW_SILL));
      put("stucco", prism(o.ring, z + 2.2, ceil));
      glassIn(put, o.ring, z + WINDOW_SILL, z + 2.2);
    }
  }

  // ---- windows (MUROS blocks): sill / head / frame / glass
  for (const wd of p.windows) {
    const alongX = wd.axis === "x";
    const mx = (wd.x0 + wd.x1) / 2;
    const my = (wd.y0 + wd.y1) / 2;
    // probe 0.5 m each side across the wall: both on the slab -> it opens onto a balcony / terrace
    const pa = alongX ? [mx, wd.y0 - 0.5] : [wd.x0 - 0.5, my];
    const pb = alongX ? [mx, wd.y1 + 0.5] : [wd.x1 + 0.5, my];
    const balcony = inSlab(p, pa[0], pa[1]) && inSlab(p, pb[0], pb[1]);
    const sill = balcony ? 0 : WINDOW_SILL;
    const ring = [
      [wd.x0, wd.y0],
      [wd.x1, wd.y0],
      [wd.x1, wd.y1],
      [wd.x0, wd.y1],
    ];
    if (sill > 0) put("stucco", prism(ring, z, z + sill));
    put("stucco", prism(ring, z + WINDOW_HEAD, ceil));
    // Apto 201: el vano del balcón lleva la corrediza del showroom (showroom201.ts)
    const slider201 = isShowroomFloor(id) && (wd as { block?: string }).block === "*U176" && Math.abs(mx - 23.37) < 0.3 && Math.abs(my - 44.317) < 0.2;
    const slider202 = isShowroomFloor(id) && (wd as { block?: string }).block === "*U177" && Math.abs(mx - 19.237) < 0.3 && Math.abs(my - 44.317) < 0.2;
    const slider203 = isShowroomFloor(id) && (isSliderWindow(mx, my) || (id === "P5" ? isTerraceSlider(mx, my) : id === "P6" || id === "P7" ? isN6Slider(mx, my) : isSliderWindow208(mx, my)));
    if (!isParkWindow(id, wd) && !slider201 && !slider202 && !slider203) windowFrame(put, wd, z + sill, z + WINDOW_HEAD);
  }
  // rendijas entre el muro de fachada y el vidrio de la zona de ropas (x01–x05, Pisos 2–4): muro lleno + pintura interior
  if (isShowroomFloor(id)) {
    for (const r of WALL_PATCHES_P2) {
      put("stucco", box(r.x0, z, r.y0, r.x1, ceil, r.y1));
      put("aptPaint", box(r.x0 - 0.01, z, r.y0 - 0.012, r.x1 + 0.01, ceil - 0.01, r.y0 - 0.002));
    }
  }
  parkFront(put, id, putD);
  if (id === "P5") piso5Front(put, putD);
  if (FLOOR_ORDER(id) >= FLOOR_ORDER("P5")) setbackPilasters(put, z, nextZ(id));

  // ---- glazing (thin window blocks of the DWG in wall gaps: light wells, court, rear)
  for (const gw of p.glazing ?? []) {
    const sill = glazingSill(gw);
    const head = sill > WINDOW_SILL ? DOOR_HEAD : WINDOW_HEAD;
    const ring = [
      [gw.x0, gw.y0],
      [gw.x1, gw.y0],
      [gw.x1, gw.y1],
      [gw.x0, gw.y1],
    ];
    put("stucco", prism(ring, z, z + sill));
    put("stucco", prism(ring, z + head, ceil));
    windowFrame(put, gw, z + sill, z + head);
  }

  // ---- medianeras: slab-edge walls facing east / west with no window are blind party walls
  // (architect 4-dic-2026): cement-render skin over the full storey, no brick band
  // Piso 5 (Luisa 4-dic-2026): no party-wall panel along the terrace (0-3.30): it stood out past the
  // set-back front as a beige "lámina" over the cornice end and hid the terrace; the terrace
  // parapet ends the side there
  for (const [a, b] of medianeras(p)) {
    const seg = id === "P5" ? clipAboveY(a, b, TERRACE_Y) : [a, b];
    if (seg) put("medianera", segBox(seg[0], seg[1], 0.02, z - TOWER_SLAB - 0.004, nextZ(id) - TOWER_SLAB));
  }
  // ventiladeros: the corridor side is a rendered wall (no grille inside, Luisa 4-dic-2026); the
  // only grille of the building is the exterior one on the west slot, flush with the façade
  for (const v of VENTILADEROS) {
    const r = ventWallRect(v);
    put("stucco", box(r.x0, z, r.y0, r.x1, ceil, r.y1));
    // slab edge of the shaft between the floors (render, as the walls)
    put("stucco", box(r.x0, ceil, r.y0, r.x1, nextZ(id), r.y1));
  }
  for (const g of exteriorGrilles(id)) grille(put, g.a, g.b, z, nextZ(id));
  if (id === "P5") {
    for (const d of TERRACE_DIVIDERS) {
      put("stucco", box(d.x0, z, d.y0, d.x1, z + TERRACE_DIVIDER_H - 0.05, d.y1));
      put("concrete", box(d.x0 - 0.02, z + TERRACE_DIVIDER_H - 0.05, d.y0, d.x1 + 0.02, z + TERRACE_DIVIDER_H, d.y1));
    }
  }

  // ---- void parapet (corridor sides); Piso 2 sits on the N1 upstand (N+4.20 + 0.34)
  {
    const v = TOWER_VOID;
    const h0 = id === "P2" ? z + 0.34 : z;
    const top = z + 1.05;
    put("stucco", box(v.x0, h0, v.y0 - 0.1, v.x1, top, v.y0));
    put("stucco", box(v.x0 - 0.1, h0, v.y0, v.x0, top, v.y1));
    put("stucco", box(v.x1, h0, v.y0, v.x1 + 0.1, top, v.y1));
    const n = VOID_NORTH;
    put("stucco", box(n.x0, h0, n.y0, n.x1, top, n.y1));
    put("concrete", box(n.x0 - 0.02, top, n.y0 - 0.02, n.x1, top + 0.04, n.y1 + 0.02));
    put("concrete", box(v.x0 - 0.12, top, v.y0 - 0.12, v.x1 + 0.12, top + 0.04, v.y0 + 0.02));
    put("concrete", box(v.x0 - 0.12, top, v.y0 + 0.02, v.x0 + 0.02, top + 0.04, v.y1));
    put("concrete", box(v.x1 - 0.02, top, v.y0 + 0.02, v.x1 + 0.12, top + 0.04, v.y1));
    // slab edge of the void in plain render (as the N+4.20 edge over the plazuela)
    if (id !== "P2") {
      put("stucco", box(v.x0, z - TOWER_SLAB - 0.02, v.y0 - 0.1, v.x1, z, v.y0));
      put("stucco", box(v.x0 - 0.1, z - TOWER_SLAB - 0.02, v.y0, v.x0, z, v.y1));
      put("stucco", box(v.x1, z - TOWER_SLAB - 0.02, v.y0, v.x1 + 0.1, z, v.y1));
      put("stucco", box(v.x0, z - TOWER_SLAB - 0.02, v.y1 - 0.02, v.x1, z, v.y1 + 0.1));
    }
  }

  // ---- stairs: the storey from this floor up (Piso 7: closed by a chain, the roof flight is not built)
  for (const c of STAIR_CORES) {
    const mat = c.kind === "emergency" ? "railRed" : "steelBrush";
    if (id !== "P7") stairStorey(put, c, z, riserOf(z), mat, id === "P6");
    else {
      put("steelBrush", box(c.n0 - 0.03, z + 0.03, c.y0 + 0.06, c.n0 + 0.03, z + 0.95, c.y0 + 0.12));
      put("steelBrush", box(c.n0 - 0.03, z + 0.03, c.yd - 0.12, c.n0 + 0.03, z + 0.95, c.yd - 0.06));
      put(mat, box(c.n0 - 0.012, z + 0.86, c.y0 + 0.12, c.n0 + 0.012, z + 0.885, c.yd - 0.12));
    }
  }
  // lift shaft front (north, onto the corridor): wall either side of and between the two
  // landing doors, and over the 2.10 m heads (Luisa 4-dic-2026). Leaves, frames, sill,
  // indicator and call panel are drawn by liftScene on every floor.
  {
    const y0 = LIFT_FRONT_Y0;
    const y1 = LIFT_FRONT_Y1;
    const F = LIFT_DOOR_HALF + 0.1; // 0.56: leaf 0.46 + jamb
    const cxs = LIFT_CARS.map((c) => c.cx).sort((a, b) => a - b);
    const pieces: Array<[number, number]> = [
      [SHAFTS.x0, cxs[0] - F],
      [cxs[0] + F, cxs[1] - F],
      [cxs[1] + F, SHAFTS.x1],
    ];
    for (const [a, b] of pieces) if (b - a > 0.02) put("stucco", box(a, z, y0, b, ceil, y1));
    for (const cx of cxs) put("stucco", box(cx - F, z + DOOR_HEAD, y0, cx + F, ceil, y1));
  }
  // close the shaft top/bottom bands (south of the cars)
  put("stucco", box(SHAFTS.x0, ceil, SHAFTS.y0, SHAFTS.x1, ceil + 0.02, SHAFTS.y0 + 0.15));
}

/** The part of a->b with y >= y0 (null when none, or shorter than 5 cm). */
function clipAboveY(a: number[], b: number[], y0: number): [number[], number[]] | null {
  if (a[1] >= y0 && b[1] >= y0) return [a, b];
  if (a[1] < y0 && b[1] < y0) return null;
  const t = (y0 - a[1]) / (b[1] - a[1]);
  const m = [a[0] + (b[0] - a[0]) * t, y0];
  const seg: [number[], number[]] = a[1] < y0 ? [m, b] : [a, m];
  return Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) < 0.05 ? null : seg;
}

/**
 * The one grille design of the building (black steel, as the balcony railings): frame posts at
 * both ends, three rails, flat bars every 0.11 m; along the plan segment a->b, GRILLE_T thick,
 * from h0 to h1 (stacked floor to floor it reads as one grille up the façade).
 */
function grille(put: Put, a: number[], b: number[], h0: number, h1: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / L;
  const uy = (b[1] - a[1]) / L;
  const at = (s: number) => [a[0] + ux * s, a[1] + uy * s];
  put("frameBlack", segBox(at(0), at(0.05), GRILLE_T, h0, h1));
  put("frameBlack", segBox(at(L - 0.05), at(L), GRILLE_T, h0, h1));
  for (const h of [h0 + 0.05, (h0 + h1) / 2, h1 - 0.05]) put("frameBlack", segBox(a, b, GRILLE_T - 0.01, h - 0.025, h + 0.025));
  const n = Math.max(2, Math.round(L / 0.11));
  for (let i = 1; i < n; i++) put("frameBlack", segBox(at((L * i) / n - 0.008), at((L * i) / n + 0.008), 0.024, h0, h1));
}

/** Slab-edge segments (offset 2 cm out) facing ±x, ≥ 1.5 m long, with no window along them. */
export function medianeras(p: TowerPlan): Array<[number[], number[]]> {
  const ring = p.slab;
  if (!ring) return [];
  const wins = [...p.windows, ...(p.glazing ?? []), ...p.openings.filter((o) => o.kind !== "door").map((o) => bbox(o.ring))];
  const out: Array<[number[], number[]]> = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1.5) continue;
    let nx = (b[1] - a[1]) / L;
    let ny = -(b[0] - a[0]) / L;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    if (inSlab(p, mx + nx * 0.2, my + ny * 0.2)) {
      nx = -nx;
      ny = -ny;
    }
    if (Math.abs(nx) < 0.9) continue;
    const x0 = Math.min(a[0], b[0]) - 0.4;
    const x1 = Math.max(a[0], b[0]) + 0.4;
    const y0 = Math.min(a[1], b[1]);
    const y1 = Math.max(a[1], b[1]);
    if (wins.some((w) => w.x1 > x0 && w.x0 < x1 && w.y1 > y0 && w.y0 < y1)) continue;
    out.push([
      [a[0] + nx * 0.012, a[1] + ny * 0.012],
      [b[0] + nx * 0.012, b[1] + ny * 0.012],
    ]);
  }
  return out;
}

function glassIn(put: Put, ring: Ring, h0: number, h1: number) {
  const r = bbox(ring);
  const alongX = r.x1 - r.x0 >= r.y1 - r.y0;
  const wd = { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, axis: alongX ? "x" : "y" } as const;
  windowFrame(put, wd, h0, h1);
}

/** Brown frame (renders: wood-brown carpentry) and glass, centred in the wall. */
function windowFrame(put: Put, wd: { x0: number; y0: number; x1: number; y1: number; axis: "x" | "y" }, h0: number, h1: number) {
  const alongX = wd.axis === "x";
  const a0 = alongX ? wd.x0 : wd.y0;
  const a1 = alongX ? wd.x1 : wd.y1;
  const c = alongX ? (wd.y0 + wd.y1) / 2 : (wd.x0 + wd.x1) / 2;
  const F = 0.06;
  const t = 0.07;
  const B = (p0: number, q0: number, p1: number, q1: number, mat: string, th = t) =>
    put(mat, alongX ? box(p0, q0, c - th / 2, p1, q1, c + th / 2) : box(c - th / 2, q0, p0, c + th / 2, q1, p1));
  B(a0, h0, a0 + F, h1, "frame");
  B(a1 - F, h0, a1, h1, "frame");
  B(a0 + F, h1 - F, a1 - F, h1, "frame");
  B(a0 + F, h0, a1 - F, h0 + F, "frame");
  const w = a1 - a0;
  if (w > 1.3) {
    const m = (a0 + a1) / 2;
    B(m - 0.03, h0 + F, m + 0.03, h1 - F, "frame");
  }
  B(a0 + F, h0 + F, a1 - F, h1 - F, "glazing", 0.012);
}

export function buildTower(put: Put) {
  for (const id of TOWER_IDS) {
    buildFloor(put, id);
    buildInteriors(put, id);
    // Pisos 2, 3 y 4: misma planta interior (DWG) → el mismo showroom, una sola fuente por piso
    if (isShowroomFloor(id)) {
      buildShowroom201(put, id);
      buildShowroom202(put, id);
      buildShowroom203_207(put, id);
      buildShowroom208_210(put, id);
      if (id === "P5") buildShowroomP5Front(put);
      if (id === "P6" || id === "P7") buildShowroomN6Front(put, id);
    }
  }
  buildRoofTiles(put);
  setbackPilasters(put0Roof(put), ROOF_Z, PILASTER_TOP);
}
