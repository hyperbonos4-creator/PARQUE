import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const GATES_OPEN = ["S1-gate", "S2-gate", "S3-gate"];
import { LIFT_KEYS, applyLanding, cabVerb, landingText, landingVerb } from "../src/app/liftAim.ts";
import { DOORS, DOOR_BY_ID, DoorState, GATE_SECONDS, LEAF_TO_DOOR, SWING_SECONDS, pickDoor } from "../src/doors.ts";
import { wallPieces } from "../src/walls.ts";
import { aptPaintPieces, aptSolids, inGap as aptInGap, isIndoorPoint as aptIndoor } from "../src/scene/torre/aptPaint.ts";
import { ceilingZ as ceilingZOf, roomAt as towerRoomAt, WINDOW_HEAD as T_WIN_HEAD, openingSill, pointInRingT } from "../src/torre.ts";
import { EDGE_OFF, n1p2RailPlan, stairRailPlan } from "../src/scene/circulacion/stairDraw.ts";
import { barrierRings, makeCollider, pointInRing, type CollisionGeom } from "../src/collision.ts";
import { ANDEN_Y, ENTRY, FACADE_X0, FACADE_X1, FRONT_BARRIERS, FRONT_SOLID_ZONE, P0, P1, RAMP, DOOR_SHIFT, DWG_DOOR_Y, FLOOR_MATERIAL, RAMP_MATERIAL, RAMP_MID_X, RAMP_SLOPE_LABELLED, RECESS_WALL_INTO, frontGround, rampCorners, rampSlopeAt, rampVertices, rampVisualZ, rampZ, recessWallBottom, SIDEWALK_RUN, STEPS, STEP_RISER, STREET_DROP, sidewalkSlope, sidewalkZ } from "../src/front.ts";
import { APRON_Y0, APRON_Y1, ASPHALT_RISE, SIDEWALK_RISE, SIDE_STAIR_WALL_ZONE, apronWings, apronZ, rearGround, sideStairWallCap } from "../src/rear.ts";
import { ARRIVAL, REAR_CLEARANCES, STAIR_SETBACK, REAR_END_X, REAR_FACE_Y, REAR_STREET_PTS, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, rearGrades, sideStair, sideStairZ, streetZ } from "../src/rear.ts";
import { SHOP_DOORS, SHOP_DOOR_WIDTH, VITRINA_GLASS_BOTTOM, VITRINA_BOTTOM_RAIL, gappedFronts } from "../src/shopDoors.ts";
import { CORE, D as PD, W as PW, FLOOR_TO_FLOOR, GATE_HEAD, LEVELS, MIN_HEADROOM, PARKING_DOORS, SLAB_T, STALL_COUNTS, levelBarriers, levelCollision, levelGround, lowHeadroom, minHeadroom, nextWalkLevel, rampZ as parkRampZ, type Rect4 } from "../src/parking.ts";
import { CORE_STAIR_WALLS } from "../src/parking.ts";
import { FLOORS, FLOOR_Z, GUARD_H, HEADROOM_MIN, LIFT_ACCEL, LIFT_BUTTONS, LIFT_DOOR_SECONDS, LIFT_PRESS_CLOSE, LIFT_CARS, LIFT_DOOR_HALF, LIFT_FRONT_Y0, LIFT_FRONT_Y1, LIFT_SPEED, n1p2Start, n1p2Top, n1p2Tread1, n1p2Tread2, stairHeadroom, LiftSim, RISER, ROOF_Z, STAIR_CORES, TOWER_IDS, coreAt, coreSegs, groundOf, isTower, levelOfHeight, levelPlate, riserOf, stairSurfaces, walkFrame, walkMove, type FloorId, type WalkerEnv, type WalkerState } from "../src/vertical.ts";
import { TOWER_FIRE_DOORS } from "../src/towerDoors.ts";
import { APT_DOORS, aptBuilt, aptDoorsOf, aptSwingHits } from "../src/apartmentDoors.ts";
import { PARK_BALCONY_FLOORS, ROOF_GUTTER_RECT, TERRACE_DIVIDERS, TERRACE_DIVIDER_H, VENTILADEROS, exteriorGrilles, ventWallRect, isStairArrivalDoor, isStairDoorWall, roofFacets, roofTileZ, TERRACE_PARAPET_H, TERRACE_Y, VOID_NORTH, floorZ as floorZOf, terraceParapet, TOWER_LOBBY, TOWER_SLAB, TOWER_VOID, apartmentAt, apartments, furnitureOf, parkBalconies, parkWindows, plan as towerPlan, slabHoles, towerCollision } from "../src/torre.ts";
import { CASA_DER, CASA_IZQ, CHURCH, NAVE, SAN_MIGUEL } from "../src/scene/entorno/hitosParque.ts";
import * as THREE from "three";
import { REMATE_SPEC, REMATE_Y0, REMATE_Y1 } from "../src/scene/entorno/remateCl21.ts";
import { buildParqueCocorna } from "../src/scene/entorno/parqueCocorna.ts";
import { buildFondoCl21, carro } from "../src/scene/entorno/fondoCl21.ts";
import { cafeCuadrada } from "../src/scene/entorno/casetas.ts";
import { camioneta } from "../src/scene/entorno/parqueProps.ts";
import { buildSidewalk } from "../src/scene/fachadas/parque.ts";
import { BASE_X1 } from "../src/site.ts";
import { coplanarAudit } from "./coplanar.ts";
import { SHOWROOM_BEDS, SHOWROOM_STANDS, buildShowroom201 } from "../src/scene/torre/showroom201.ts";
import { buildShowroom202 } from "../src/scene/torre/showroom202.ts";
import { buildShowroom203_207 } from "../src/scene/torre/showroom203_207.ts";
import { buildShowroom208_210 } from "../src/scene/torre/showroom208_210.ts";
import { buildShowroomP5Front } from "../src/scene/torre/showroomP5Front.ts";
import { buildShowroomN6Front } from "../src/scene/torre/showroomN6Front.ts";
import { isShowroomFloor } from "../src/showroomFloors.ts";
import { BEDS, CASETAS, CIRCLE, ESQ_CL21, FACADE_CX, FAN_PALM, LETRAS, TRAMPOLINES, FONDO, FONDO_SPEC, GOAL, KIOSK, L as PK, PALMS, PEATONAL, PUESTO, TERRAZA_K, MOTO_K, STREET_AXIS_Y, TREES, TREE_KIND, casetaX0, freeSpot, motoRows, parkZ, planterR, stZ } from "../src/scene/entorno/parqueKit.ts";
import { arbolTropical } from "../src/scene/entorno/arboles.ts";
import { ROW_Y0, ROW_Y1 } from "../src/scene/entorno/calleComercial.ts";
import { BENCHES, CHAIRS, COURT, DECK, FIELD, FOUNTAIN, INLAY, PASSAGE, PLANTERS, STAIRS, TABLES, TABLE_STYLES, UMBRELLAS, VOID, TECH_ROOM, TECH_RACKS, plazaObstacles, walkablePartitions } from "../src/plaza.ts";

// Source-level checks: the scene builders (src/scene/**, formerly src/scene.ts) and the app
// (src/main.ts + src/app/**, formerly src/main.ts) are read as one text each, so the checks do
// not depend on how the code is split into modules.
const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), "../src");
function tsFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? tsFiles(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []))
    .sort();
}
/** Scene builders: everything under src/scene except the basement/lift/garden/texture modules (own checks). */
const SCENE_OWN = ["sotanos/parkingScene.ts", "circulacion/liftScene.ts", "garden.ts", "textures.ts"].map((f) => join(SRC_DIR, "scene", f));
let sceneSrcCache: string | null = null;
function sceneSource() {
  sceneSrcCache ??= tsFiles(join(SRC_DIR, "scene"))
    .filter((f) => !SCENE_OWN.includes(f))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  return sceneSrcCache;
}
let appSrcCache: string | null = null;
function appSource() {
  appSrcCache ??= [join(SRC_DIR, "main.ts"), ...tsFiles(join(SRC_DIR, "app"))].map((f) => readFileSync(f, "utf8")).join("\n");
  return appSrcCache;
}

const geom = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/nivel1.geometry.json"), "utf8"),
);

const expected: Record<string, number> = {};
let errors = 0;
const fail = (m: string) => {
  errors++;
  console.error("ERROR", m);
};

if (geom.rooms.length !== 18) fail(`expected 18 locales, got ${geom.rooms.length}`);
const ids = new Set(geom.rooms.map((r: { id: string }) => r.id));
for (let n = 101; n <= 118; n++) if (!ids.has(String(n))) fail(`missing local ${n}`);

for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  a = Math.abs(a) / 2;
  if (Math.abs(a - room.measured) > 0.15) fail(`${room.id} polygon ${a.toFixed(2)} ≠ measured ${room.measured}`);
  if (Math.abs(room.measured - room.area) > 0.2) fail(`${room.id} measured ${room.measured} vs label ${room.area}`);
  expected[room.id] = room.area;
}

if (geom.walls.length < 60) fail(`only ${geom.walls.length} walls (A-MUROS alone has 55; the other wall layers must be merged)`);
if (geom.columns?.length !== 40) fail(`expected 40 columns from sheet AR_02, got ${geom.columns?.length}`);

// Registration of the geometry against the plotted sheet (two control points).
const reg = geom.registration;
if (!reg) fail("no sheet registration");
else {
  for (const c of reg.control) if (c.residualCm > 10) fail(`control ${c.dwg} residual ${c.residualCm} cm > 10 cm`);
  for (const r of reg.roomCheck) if (r.centroidCm > 10) fail(`local ${r.id} sheet fill off by ${r.centroidCm} cm`);
  if (reg.roomCheck.length !== 18) fail(`room check covers ${reg.roomCheck.length} locales`);
}

// Every edge of every local's area polygon must sit within 25 cm of a barrier.
const rings = barrierRings(geom as CollisionGeom);
const segDist = (px: number, py: number, a: number[], b: number[]) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
};
let openEdges = 0;
let edgeCount = 0;
for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    let worst = 0;
    for (let j = 0; j <= n; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / n;
      const y = a[1] + ((b[1] - a[1]) * j) / n;
      let best = Infinity;
      for (const r of rings) for (let k = 0; k < r.length; k++) best = Math.min(best, segDist(x, y, r[k], r[(k + 1) % r.length]));
      worst = Math.max(worst, best);
    }
    edgeCount++;
    if (worst > 0.25) {
      openEdges++;
      fail(`local ${room.id} edge ${i} is ${worst.toFixed(2)} m from any wall`);
    }
  }
}

// Walk-mode collision: nobody leaves a local, the two doors stay passable.
const W_REAR = geom.footprint.width;
const collider = makeCollider({ ...(geom as CollisionGeom), fronts: gappedFronts(geom.fronts), partitions: walkablePartitions((geom as CollisionGeom).partitions), obstacles: [...plazaObstacles(), ...FRONT_BARRIERS.map((r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]] as Array<[number, number]>)], solidZone: FRONT_SOLID_ZONE, doorLeaves: DOORS.flatMap((d) => d.leaves.map((l) => ({ id: d.id, ...l.rect }))) });
const flat = () => 0.4;
let escapes = 0;
for (const room of geom.rooms) {
  const poly = room.polygon as number[][];
  const [sx, sy] = room.label as number[];
  for (let k = 0; k < 24; k++) {
    const ang = (k / 24) * Math.PI * 2;
    let p = { x: sx, y: sy };
    for (let step = 0; step < 120; step++) p = collider.move(p.x, p.y, Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, flat);
    if (!pointInRing(p.x, p.y, poly)) {
      // Allow ending on the wall line itself (within the body radius of the polygon).
      let d = Infinity;
      for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p.x, p.y, poly[i], poly[(i + 1) % poly.length]));
      if (d > 0.2) {
        escapes++;
        fail(`walk escapes local ${room.id} heading ${(ang * 57.3).toFixed(0)}° to (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
      }
    }
  }
}
const walkPath = (pts: number[][]) => {
  let p = { x: pts[0][0], y: pts[0][1] };
  for (let i = 1; i < pts.length; i++) {
    for (let step = 0; step < 400; step++) {
      const dx = pts[i][0] - p.x;
      const dy = pts[i][1] - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.05) break;
      const m = Math.min(0.2, d);
      p = collider.move(p.x, p.y, (dx / d) * m, (dy / d) * m, flat);
    }
  }
  return p;
};
// Park entrance -> passage -> plazuela, round the bench and the café table to the fountain.
const parkShut = walkPath([[17.7, -3], [17.9, 19.95]]);
if (parkShut.y > RAMP.y1 + 0.1) fail(`closed park door did not block the walker (y=${parkShut.y.toFixed(2)})`);
collider.setOpen(["park", "rear"]);
const fromPark = walkPath([[17.7, -3], [17.9, 19.95], [16.6, 20.3], [16.3, 21.4]]);
if (Math.hypot(fromPark.x - 16.3, fromPark.y - 21.4) > 0.3) fail(`park entrance blocked, stopped at ${fromPark.x.toFixed(2)}, ${fromPark.y.toFixed(2)}`);
const fromRear = walkPath([[19.28, 43.9], [19.28, 33.5], [21.05, 31.2], [21.05, 25.5], [19, 25]]);
if (Math.hypot(fromRear.x - 19, fromRear.y - 25) > 0.3) fail(`rear entrance blocked, stopped at ${fromRear.x.toFixed(2)}, ${fromRear.y.toFixed(2)}`);
collider.setOpen([]);
const intoFountain = walkPath([[16.3, 21.4], [FOUNTAIN.cx, FOUNTAIN.cy]]);
if (intoFountain.y > FOUNTAIN.cy - FOUNTAIN.outer - 0.2) fail(`walked into the fountain to ${intoFountain.y.toFixed(2)}`);
const through101 = walkPath([[13, -3], [13, 7]]);
if (through101.y > -0.1) fail(`walked through the 101 shop front to ${through101.y.toFixed(2)}`);
console.log(
  `walls ${geom.walls.length} (${Object.entries(geom.wallLayers).map(([k, v]) => `${k} ${v}`).join(", ")}), fronts ${geom.fronts.length}, columns ${geom.columns.length}`,
);
console.log(`room edges ${edgeCount}, open ${openEdges}; walk escapes ${escapes} of ${geom.rooms.length * 24} rays; collider segments ${collider.segmentCount}`);
console.log(
  `sheet registration: labels ≤ ${reg?.labelResidualCm} cm, control ${reg?.control.map((c: { residualCm: number }) => c.residualCm + " cm").join(" / ")}, rooms ≤ ${Math.max(...(reg?.roomCheck ?? []).map((r: { centroidCm: number }) => r.centroidCm))} cm`,
);
const fp = geom.footprint;
if (fp.width < 26 || fp.width > 30) fail(`width ${fp.width}`);
if (fp.depth < 40 || fp.depth > 48) fail(`depth ${fp.depth}`);

const gates = geom.gates as Array<{ id: string; sill: number; mid: number; x0: number; x1: number }>;
const byId = Object.fromEntries(gates.map((g) => [g.id, g]));
for (const [id, sill] of [["S1", -3], ["S2", -6], ["S3", -9]] as Array<[string, number]>) {
  if (!byId[id] || byId[id].sill !== sill) fail(`${id} sill`);
}
if (!(byId.S3.mid < byId.S2.mid && byId.S2.mid < byId.S1.mid)) fail("door order along the rear street");
const g32 = 3 / (byId.S2.mid - byId.S3.mid);
const g21 = 3 / (byId.S1.mid - byId.S2.mid);
console.log(`footprint ${fp.width} x ${fp.depth} m, walls ${geom.walls.length}`);
console.log(`N2 ${geom.upperFloorsN2.width} x ${geom.upperFloorsN2.depth} m`);
console.log(`lot polygon ${geom.lot.propPolygonM2} m² + addition ${geom.lot.additionM2} = ${geom.lot.statedSumM2}`);
console.log(`N1 area polyline ${geom.lot.n1AreaPolyline.area} m², bbox ${geom.lot.n1AreaPolyline.width} x ${geom.lot.n1AreaPolyline.depth}`);
console.log(`rear grade S3→S2 ${(g32 * 100).toFixed(1)}% over ${(byId.S2.mid - byId.S3.mid).toFixed(2)} m`);
console.log(`rear grade S2→S1 ${(g21 * 100).toFixed(1)}% over ${(byId.S1.mid - byId.S2.mid).toFixed(2)} m`);
console.log("locales", Object.keys(expected).sort().join(" "));

// ---------------------------------------------------------------------------------------
// Plan audit (docs/auditoria-planos.md): every measurement taken off the DWG / AR_02 / AR_06
// by scripts/audit-plans.py, checked against what the model builds. Tolerance 1 cm.
// ---------------------------------------------------------------------------------------
const audit = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/nivel1.audit.json"), "utf8"));
const TOL = 0.01;
let checks = 0;
const near = (label: string, model: number, plan: number, tol = TOL) => {
  checks++;
  if (!(Math.abs(model - plan) <= tol)) fail(`${label}: model ${model.toFixed(3)} vs plan ${plan.toFixed(3)} (Δ ${((model - plan) * 100).toFixed(1)} cm)`);
};
const nearRect = (label: string, r: { x0: number; y0: number; x1: number; y1: number }, b: number[]) => {
  near(`${label} x0`, r.x0, b[0]);
  near(`${label} y0`, r.y0, b[1]);
  near(`${label} x1`, r.x1, b[2]);
  near(`${label} y1`, r.y1, b[3]);
};
const bboxOf = (ring: number[][]) => [
  Math.min(...ring.map((p) => p[0])),
  Math.min(...ring.map((p) => p[1])),
  Math.max(...ring.map((p) => p[0])),
  Math.max(...ring.map((p) => p[1])),
];

// 1. Walls: every wall polyline of the DWG Nivel 1 (A-MUROS, MUROS, PS-ARQ-MUROS) is in the model.
const modelWalls = (geom.walls as number[][][]).map(bboxOf);
let wallWorst = 0;
for (const w of audit.walls as Array<{ layer: string; bbox: number[] }>) {
  const d = Math.min(...modelWalls.map((m) => Math.max(...m.map((v, i) => Math.abs(v - w.bbox[i])))));
  wallWorst = Math.max(wallWorst, d);
  checks++;
  if (d > TOL) fail(`DWG wall ${w.layer} [${w.bbox.join(", ")}] missing from the model (Δ ${(d * 100).toFixed(1)} cm)`);
}
if (audit.walls.length !== 67) fail(`expected 67 DWG wall polylines in Nivel 1, got ${audit.walls.length}`);

// 2. Plazoleta block.
const floorAt = (x0: number, y0: number) => {
  const f = (audit.plazoleta.floor as Array<{ bbox: number[] }>).find((q) => Math.abs(q.bbox[0] - x0) < 0.005 && Math.abs(q.bbox[1] - y0) < 0.005);
  if (!f) throw new Error(`no outline at ${x0},${y0}`);
  return f.bbox;
};
nearRect("vacío N2", VOID, audit.voidN2);
near("vacío N2 = línea de proyección N1", VOID.x1, audit.voidEdgeLineX);
nearRect("campo de piso plazoleta", FIELD, floorAt(11.701, 19.311));
nearRect("fuente, vaso exterior", FOUNTAIN.outerRect, floorAt(14.885, 22.017));
nearRect("fuente, taza", FOUNTAIN.bowlRect, floorAt(15.463, 22.599));
nearRect("fuente, espejo de agua", FOUNTAIN.waterRect, floorAt(15.613, 22.713));
nearRect("deck", DECK, floorAt(12.013, 21.633));
const sw = floorAt(11.734, 19.311);
const fb = floorAt(16.932, 23.741);
nearRect("jardinera SO", PLANTERS[0], [sw[0], sw[1], 12.819, sw[3]]);
nearRect("jardinera franja", PLANTERS[1], floorAt(11.734, 23.32));
nearRect("jardinera escalera", PLANTERS[2], floorAt(13.776, 27.08));
nearRect("jardinera fuente", PLANTERS[3], [17.791, fb[1], fb[2], 24.932]);
nearRect("banca L", BENCHES[0], [12.819, sw[1], sw[2], 19.746]);
nearRect("banca fuente", BENCHES[1], [fb[0], 24.932, fb[2], fb[3]]);
if (TABLES.length !== 7) fail(`expected 7 tables, got ${TABLES.length}`);
for (const [i, t] of (audit.plazoleta.tables as Array<{ x: number; y: number; r: number }>).entries()) {
  near(`mesa ${i + 1} x`, TABLES[i].x, t.x);
  near(`mesa ${i + 1} y`, TABLES[i].y, t.y);
  near(`mesa ${i + 1} radio`, TABLES[i].r, 0.4);
}
if (CHAIRS.length !== 24) fail(`expected 24 chairs, got ${CHAIRS.length}`);
const chairsBySide = TABLES.reduce((n, t) => n + t.chairs.length, 0);
if (chairsBySide !== 24) fail(`every chair must belong to a table (${chairsBySide} of 24)`);
checks += 2;

// 3. Doors: 10 door blocks; widths of the openings and leaves as drawn.
const doors = audit.doors as Array<{ bbox: number[]; leafOpen: number[]; jambs: number[][] }>;
if (doors.length !== 10) fail(`expected 10 door blocks, got ${doors.length}`);
const leafLen = (d: { leafOpen: number[] }) => Math.max(d.leafOpen[2] - d.leafOpen[0], d.leafOpen[3] - d.leafOpen[1]);
const doorAt = (x: number, y: number) => doors.find((d) => d.bbox[0] <= x && x <= d.bbox[2] && d.bbox[1] <= y && y <= d.bbox[3])!;
near("acceso parque, hoja izq.", leafLen(doorAt(17.0, 1.8)), 1.03);
near("acceso parque, hoja der.", leafLen(doorAt(18.4, 1.8)), 1.04);
near("acceso parque, vano", doorAt(18.4, 1.8).bbox[2] - doorAt(17.0, 1.8).bbox[0], 2.3);
near("acceso posterior, vano", doorAt(19.8, 43.3).bbox[2] - doorAt(18.6, 43.3).bbox[0], 2.3);
near("puerta escalera núcleo, vano", doorAt(11.1, 28.2).bbox[3] - doorAt(11.1, 28.2).bbox[1], 1.0);
near("puerta escalera oriental, vano", doorAt(20.6, 22.0).bbox[3] - doorAt(20.6, 22.0).bbox[1], 1.0);
near("puerta baño 1, vano", doorAt(22.2, 26.5).bbox[2] - doorAt(22.2, 26.5).bbox[0], 0.802);
near("puerta baño 2, vano", doorAt(23.3, 26.5).bbox[2] - doorAt(23.3, 26.5).bbox[0], 0.803);
near("cuartos técnicos, vano doble", doorAt(25.2, 26.5).bbox[2] - doorAt(24.4, 26.5).bbox[0], 1.527);
// nothing of the extraction may stand in a door opening as a wall (scene.ts skips these)
const inDoor = (r: { x0: number; y0: number; x1: number; y1: number }) =>
  {
    // inside the union of the door blocks it overlaps (a double door is two blocks)
    const hit = doors.filter((d) => r.x0 < d.bbox[2] && r.x1 > d.bbox[0] && r.y0 < d.bbox[3] && r.y1 > d.bbox[1]);
    if (!hit.length) return false;
    const u = [Math.min(...hit.map((d) => d.bbox[0])), Math.min(...hit.map((d) => d.bbox[1])), Math.max(...hit.map((d) => d.bbox[2])), Math.max(...hit.map((d) => d.bbox[3]))];
    return r.x0 >= u[0] - 0.02 && r.x1 <= u[2] + 0.02 && r.y0 >= u[1] - 0.02 && r.y1 <= u[3] + 0.11;
  };
const tecnico = (geom.partitions as Array<{ x0: number; y0: number; x1: number; y1: number }>).filter((p) => p.y0 > 26 && p.y0 < 26.2 && p.x0 > 24);
checks++;
if (!tecnico.every(inDoor)) fail("the cuarto-técnico door line would be built as a wall");

// 4. Toilets.
const fx = audit.fixtures;
if (fx.wc.length !== 2) fail(`expected 2 WCs, got ${fx.wc.length}`);
near("sanitario 1 eje x", (fx.wc[0].bbox[0] + fx.wc[0].bbox[2]) / 2, 22.342);
near("sanitario 2 eje x", (fx.wc[1].bbox[0] + fx.wc[1].bbox[2]) / 2, 23.406);
near("sanitario fondo", fx.wc[0].bbox[3] - fx.wc[0].bbox[1], 0.958);
near("mesón lavamanos largo", fx.counter[0][2] - fx.counter[0][0], 1.173);
near("mesón lavamanos fondo", fx.counter[0][3] - fx.counter[0][1], 0.6);
near("eje lavamanos 1", fx.axes[0], 22.187);
near("eje lavamanos 2", fx.axes[1], 22.628);

// 5. Stairs: 16 risers, 8 nosing lines per flight every ~0.30 m, two 1.20 m flights.
for (const s of STAIRS) {
  if (s.nosings.length !== 8) fail(`${s.id} stair: ${s.nosings.length} nosing lines`);
  for (let i = 1; i < s.nosings.length; i++) near(`${s.id} huella ${i}`, s.nosings[i] - s.nosings[i - 1], 0.3, 0.005);
  near(`${s.id} tramo 1 ancho`, s.divider - s.y0, 1.2);
  near(`${s.id} tramo 2 ancho`, s.y1 - s.divider, 1.2);
}

// 6. Lifts: two cars, car doors on the NORTH face, centred at 17.213 / 19.293.
const lifts = audit.lifts as Array<{ bbox: number[] }>;
near("ascensor 1 eje", (lifts[0].bbox[0] + lifts[0].bbox[2]) / 2, 17.213);
near("ascensor 2 eje", (lifts[1].bbox[0] + lifts[1].bbox[2]) / 2, 19.293);

// 7. Entrance ramp hatch and rear steps.
nearRect("rampa de acceso (hatch)", { x0: audit.entryRamp[0], y0: audit.entryRamp[1], x1: audit.entryRamp[2], y1: audit.entryRamp[3] }, [16.56, 0, 18.86, 1.75]);
if (audit.rearSteps.length !== 8) fail(`expected 8 rear steps, got ${audit.rearSteps.length}`);
checks++;

// 8. Front elevation AR_06: internal consistency of the heights the façade is built from.
const el = audit.elevationAR06;
near("escala AR_06 (pt/m)", el.scalePtPerM, 25.283, 0.01);
checks++;
if (!(el.vitrinaBottom < el.transom[0] && el.transom[1] < el.vitrinaGlassTop && el.vitrinaGlassTop < el.vitrinaHead)) fail("AR_06 vitrina heights out of order");
if (!(el.vitrinaHead <= el.bandBottom && el.bandTop <= el.slab)) fail("AR_06 band heights out of order");

// Client 3-dic-2026: no masonry sill under any vitrina; glass bottom at N+0.00, slim frame.
checks++;
if (VITRINA_GLASS_BOTTOM !== 0) fail(`vitrina glass bottom should be N+0.00, got ${VITRINA_GLASS_BOTTOM}`);
checks++;
if (VITRINA_BOTTOM_RAIL <= 0 || VITRINA_BOTTOM_RAIL > 0.05) fail(`vitrina bottom rail ${VITRINA_BOTTOM_RAIL} should be a slim frame at the floor`);
console.log("vitrinas: vidrio a N+0.00, sin antepecho de ladrillo (decisión del cliente 3-dic-2026)");

// Two *U805 stair doors (core + east) stay at the DWG openings; both are emergency exits.
const stairDoors = (audit.doors as Array<{ block: string; bbox: number[]; leafOpen: number[] }>).filter((d) => d.block === "*U805");
checks++;
if (stairDoors.length !== 2) fail(`expected 2 stair doors (*U805), got ${stairDoors.length}`);
for (const d of stairDoors) {
  const w = Math.max(d.leafOpen[2] - d.leafOpen[0], d.leafOpen[3] - d.leafOpen[1]);
  checks++;
  if (Math.abs(w - 0.9) > 0.02) fail(`stair door leaf width ${w}, expected 0.90 m from the DWG`);
}
console.log("puertas de escalera (salida de emergencia, acero): 2, vano 0,90 m como en el DWG");

// Waste-chute shafts: the two 0.70 m squares next to the lavamanos, with 0.50 m north hatches.
const chuteHatches = (geom.leaves as Array<{ x0: number; y0: number; x1: number; y1: number; axis: string }>).filter(
  (l) => l.axis === "x" && l.y0 > 25.0 && l.y1 < 25.2 && l.x0 > 23 && l.x1 < 25,
);
checks++;
if (chuteHatches.length !== 2) fail(`expected 2 waste-chute hatches, got ${chuteHatches.length}`);
for (const h of chuteHatches) {
  checks++;
  if (Math.abs(h.x1 - h.x0 - 0.5) > 0.01) fail(`chute hatch width ${h.x1 - h.x0}, expected 0.50 m`);
}
console.log("shuts de basura (definido por el cliente 3-dic-2026): 2 ductos 0,70 m, trampillas 0,50 m");

// Cuarto técnico (client 3-dic-2026): double *U829 steel door, racks inside the DWG pocket.
const techDoors = (audit.doors as Array<{ block: string; bbox: number[]; leafOpen: number[] }>).filter((d) => d.block === "*U829");
checks++;
if (techDoors.length !== 2) fail(`expected 2 cuarto-técnico door blocks (*U829), got ${techDoors.length}`);
const techVano = Math.max(...techDoors.map((d) => d.bbox[2])) - Math.min(...techDoors.map((d) => d.bbox[0]));
near("cuarto técnico, vano doble", techVano, 1.527);
checks++;
if (TECH_RACKS.length !== 2) fail(`expected 2 network racks, got ${TECH_RACKS.length}`);
for (const r of TECH_RACKS) {
  checks++;
  if (r.x0 < TECH_ROOM.x0 - 1e-6 || r.x1 > TECH_ROOM.x1 + 1e-6 || r.y0 < TECH_ROOM.y0 - 1e-6 || r.y1 > TECH_ROOM.y1 + 1e-6) {
    fail(`rack ${r.x0},${r.y0}-${r.x1},${r.y1} is outside the DWG cuarto técnico`);
  }
  checks++;
  if (Math.abs(r.x1 - r.x0 - 0.6) > 0.02) fail(`rack width ${r.x1 - r.x0}, expected 0.60 m`);
  checks++;
  if (r.y0 < 26.84) fail("rack intersects the *U829 leaves drawn open at y = 26.84");
}
// The leftover door-line partition must not block the walk into the room.
collider.setOpen([]);
const shut = collider.move(24.42, 25.85, 0, 1.15, flat);
checks++;
if (shut.y > 26.3) fail(`closed cuarto técnico door did not block the walker (y=${shut.y.toFixed(3)})`);
collider.setOpen(["tech"]);
const enter = collider.move(24.42, 25.85, 0, 1.15, flat);
collider.setOpen([]);
checks++;
if (enter.y < 26.2) fail(`could not walk into the cuarto técnico (y=${enter.y.toFixed(3)})`);
// Racks are solid: a step from in front of the west rack must not pass through it.
const rack = TECH_RACKS[0];
const midX = (rack.x0 + rack.x1) / 2;
const blocked = collider.move(midX, rack.y0 - 0.55, 0, 1.0, flat);
checks++;
if (blocked.y > rack.y0 - 0.2) fail(`walk went through the network rack (y=${blocked.y.toFixed(3)})`);
console.log("cuarto técnico (definido por el cliente 3-dic-2026): puerta doble *U829 de acero, 2 racks 42U, colisión");


// Acabados comerciales (referencia Andrea 3-dic-2026): porcelanato, mobiliario, macetas y sombrillas.
// The DWG footprints and positions of tables, chairs, planters and benches must not move.
checks++;
if (TABLES.length !== 7 || CHAIRS.length !== audit.plazoleta.chairs.length || TABLE_STYLES.length !== TABLES.length) fail("tables/chairs/styles no longer match the DWG");
checks++;
if (PLANTERS.length !== 4 || BENCHES.length !== 2) fail("planter/bench count changed from the DWG");
// Umbrellas stay inside the plazuela court, clear of the south wall lanterns (y 27.5, 0.2 m deep).
for (const u of UMBRELLAS) {
  checks++;
  if (u.x - u.r < COURT.x0 || u.x + u.r > COURT.x1 || u.y - u.r < COURT.y0 || u.y + u.r > COURT.y1 - 0.2) fail(`umbrella ${u.x.toFixed(2)},${u.y.toFixed(2)} r ${u.r} leaves the plazuela`);
}
// Sage inlay (diamond around the fountain) must stay inside the paving field.
checks++;
if (INLAY.cx - INLAY.outer < FIELD.x0 || INLAY.cx + INLAY.outer > FIELD.x1 || INLAY.cy - INLAY.outer < FIELD.y0 || INLAY.cy + INLAY.outer > FIELD.y1) fail("sage inlay leaves the paving field");
// The pasaje corridor stays empty (client 3-dic-2026): no furniture, pots or plants of ours inside it.
for (const ring of plazaObstacles()) {
  checks++;
  const xs = ring.map((q) => q[0]);
  const ys = ring.map((q) => q[1]);
  if (Math.max(...xs) > PASSAGE.x0 && Math.min(...xs) < PASSAGE.x1 && Math.max(...ys) > PASSAGE.y0 && Math.min(...ys) < PASSAGE.y1) fail("an obstacle (pot/furniture) stands in the pasaje corridor");
}
for (const u of UMBRELLAS.filter((q) => q.pole)) {
  checks++;
  const out = collider.move(u.x - 0.7, u.y, 1.4, 0, flat);
  if (out.x > u.x - 0.1) fail(`walk went through the umbrella pole (x=${out.x.toFixed(3)})`);
}
for (const t of TABLES) {
  checks++;
  const out = collider.move(t.x - t.r - 0.7, t.y, 1.4, 0, flat);
  if (out.x > t.x - t.r + 0.1) fail(`walk went through table ${t.x},${t.y}`);
}
// New finishes are documented with their source.
{
  const mat = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../docs/materiales.json"), "utf8"));
  const text = JSON.stringify(mat);
  for (const k of ["porcelano_comercial", "porcelano_borde", "porcelano_salvia", "mobiliario_ratan", "mobiliario_nogal", "mobiliario_roble", "concreto_claro_mobiliario", "lona_crema", "plantas_delicadas", "puertas_banos", "muros_reales"]) {
    checks++;
    if (!(k in mat)) fail(`docs/materiales.json lacks ${k}`);
  }
  checks++;
  if (!text.includes("referencia Andrea 3-dic-2026")) fail("materiales.json: missing 'referencia Andrea 3-dic-2026' source");
}
console.log(`acabados comerciales (referencia Andrea 3-dic-2026): porcelanato pulido, ${TABLES.length} mesas bistró, ${CHAIRS.length} sillas de ratán, ${UMBRELLAS.length} sombrillas, pasaje vacío, colisión`);


// Locale access doors: the DWG still has no door block on any shop front (confirmed below).
// Each local has exactly one proposed 0.90 m door (propuesta, no está en el plano).
type Front = { x0: number; y0: number; x1: number; y1: number; axis: string; edge?: string };
const shopFronts = (geom.fronts as Front[]).filter((f) => !f.edge);
for (const f of shopFronts) {
  checks++;
  const hit = doors.filter((d) => d.bbox[0] < f.x1 - 0.01 && d.bbox[2] > f.x0 + 0.01 && d.bbox[1] < f.y1 - 0.01 && d.bbox[3] > f.y0 + 0.01);
  if (hit.length) fail(`front ${f.x0},${f.y0} has a DWG door block — the proposed doors must not overwrite a plan door`);
}
const locales = (geom.rooms as Array<{ id: string }>).map((r) => r.id).sort((a, b) => Number(a) - Number(b));
for (const id of locales) {
  checks++;
  const mine = SHOP_DOORS.filter((d) => d.local === id);
  if (mine.length !== 1) fail(`local ${id} should have exactly one proposed door, got ${mine.length}`);
  else if (Math.abs(mine[0].width - SHOP_DOOR_WIDTH) > 0.001) fail(`local ${id} door width ${mine[0].width}, expected ${SHOP_DOOR_WIDTH}`);
  else if (mine[0].source !== "propuesta, no está en el plano") fail(`local ${id} door is not marked as propuesta`);
}
// Proposed doors must stay clear of the main park access arches (16.56–18.86).
for (const d of SHOP_DOORS) {
  checks++;
  const [x0, y0, x1, y1] = d.bbox;
  if (x0 < 18.86 - 0.01 && x1 > 16.56 + 0.01 && y0 < 1.95 && y1 > -0.1) fail(`proposed door of ${d.local} touches the park entry arch`);
}
// Walker can enter local 101 through its proposed door when the leaf is open, and is blocked when closed.
{
  const d = SHOP_DOORS.find((q) => q.local === "101")!;
  const midY = (d.bbox[1] + d.bbox[3]) / 2;
  collider.setOpen([]);
  const closed = collider.move(17.2, midY, -2.0, 0, () => 0.4);
  checks++;
  if (closed.x < 16.56) fail(`closed door of 101 did not block the walker (x=${closed.x})`);
  collider.setOpen([d.id]);
  const opened = collider.move(17.2, midY, -2.0, 0, () => 0.4);
  checks++;
  if (opened.x > 16.2) fail(`open door of 101 did not let the walker in (x=${opened.x})`);
  collider.setOpen([]);
  console.log(`puertas propuestas (0,90 m, no están en el plano): ${SHOP_DOORS.map((q) => q.local).join(", ")}`);
}

// ---------------------------------------------------------------- one door system (client 3-dic-2026)
{
  const want: Record<string, number> = { park: 1, rear: 1, tech: 1, fire: 2, bath: 2, shop: 18 };
  const got: Record<string, number> = {};
  for (const d of DOORS) got[d.kind] = (got[d.kind] ?? 0) + 1;
  checks++;
  if (JSON.stringify(Object.entries(got).sort()) !== JSON.stringify(Object.entries(want).sort())) fail(`door kinds ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  // all closed at load, nothing opens by itself
  const st = new DoorState();
  checks++;
  if (st.openIds().length || Object.values(st.amounts()).some((a) => a !== 0)) fail("a door is not closed at load");
  const srcMain = appSource();
  checks++;
  if (!/KeyE/.test(srcMain) || !/pickDoor/.test(srcMain)) fail("main.ts: E does not toggle the aimed door");
  checks++;
  if (/auto-?open|autoOpen|openNear|proximity/i.test(srcMain)) fail("main.ts still mentions door auto-open by proximity");
  // E toggles: a full swing takes SWING_SECONDS, then it closes again the same way
  st.toggle("fire-1");
  st.update(SWING_SECONDS * 0.4);
  checks++;
  if (st.isOpen("fire-1") || st.amount("fire-1") <= 0 || st.amount("fire-1") >= 1) fail("door swing is not progressive");
  st.update(SWING_SECONDS * 0.7);
  checks++;
  if (!st.isOpen("fire-1") || st.amount("fire-1") !== 1) fail("door did not finish opening within 0.6 s");
  st.toggle("fire-1");
  st.update(SWING_SECONDS + 0.01);
  checks++;
  if (st.isOpen("fire-1") || st.amount("fire-1") !== 0) fail("door did not close with the second E");
  // closed doors block the walker, open doors let him through (every door, either side)
  const thinDir = (r: { x0: number; y0: number; x1: number; y1: number }) => (r.x1 - r.x0 < r.y1 - r.y0 ? [1, 0] : [0, 1]);
  for (const d of DOORS) {
    for (const l of d.leaves) {
      const cx = (l.rect.x0 + l.rect.x1) / 2;
      const cy = (l.rect.y0 + l.rect.y1) / 2;
      const [dx, dy] = thinDir(l.rect);
      let passesOpen = false;
      for (const sgn of [-1, 1]) {
        collider.setOpen([]);
        const a = collider.move(cx - dx * sgn * 0.7, cy - dy * sgn * 0.7, dx * sgn * 1.4, dy * sgn * 1.4, flat);
        checks++;
        const crossed = sgn * ((a.x - cx) * dx + (a.y - cy) * dy) > 0.1;
        if (crossed && d.kind !== "park") fail(`closed door ${d.id}/${l.id} did not block the walker (${sgn > 0 ? "+" : "-"})`);
        collider.setOpen([d.id]);
        const b = collider.move(cx - dx * sgn * 0.7, cy - dy * sgn * 0.7, dx * sgn * 1.4, dy * sgn * 1.4, flat);
        if (sgn * ((b.x - cx) * dx + (b.y - cy) * dy) > 0.1) passesOpen = true;
      }
      collider.setOpen([]);
      checks++;
      if (!passesOpen && d.kind !== "park") fail(`open door ${d.id}/${l.id} does not let the walker through`);
    }
  }
  // (t49) double doors meet in the middle: leaves to the centre (≤ 5 mm joint) + astragal
  for (const d of DOORS) {
    if (d.leaves.length !== 2 || d.kind === "park") continue;
    const tips = d.leaves.map((l) => [l.pivot[0] + Math.cos(-l.baseYaw) * l.len, l.pivot[1] + Math.sin(-l.baseYaw) * l.len]);
    const gap = Math.hypot(tips[0][0] - tips[1][0], tips[0][1] - tips[1][1]);
    checks++;
    if (gap > 0.005 || !d.leaves.some((l) => l.astragal)) fail(`puerta doble ${d.id}: rendija de ${(gap * 1000).toFixed(1)} mm entre hojas cerradas o sin tapajuntas`);
  }
  // aiming: crosshair door wins, nearest within 2 m otherwise, never through a wall
  const f1 = DOOR_BY_ID["fire-1"];
  const [fx, fy] = f1.center;
  const clear = () => true;
  checks++;
  if (pickDoor(fx, fy + 1.0, null, clear) !== "fire-1" && pickDoor(fx, fy - 1.0, null, clear) !== "fire-1") fail("pickDoor did not find the door within 2 m");
  checks++;
  if (pickDoor(fx, fy + 9, null, clear) !== null) fail("pickDoor picked a door 9 m away");
  checks++;
  if (pickDoor(fx, fy + 1.0, { id: "fire-2", px: 21.1, py: 22.4, dist: 2.5 }, clear) !== "fire-2") fail("the aimed door must win over the nearest one");
  checks++;
  if (pickDoor(fx, fy + 1.0, null, () => false) !== null) fail("pickDoor ignored the line-of-sight test");
  // t75: E acts on what the crosshair looks at. A door behind the walker is never taken by distance, and the
  // lifts have their own targets and prompts (never an apartment door)
  checks++;
  if (pickDoor(fx, fy + 1.4, null, clear, undefined, { dx: 0, dy: 1 }) !== null || pickDoor(fx, fy - 1.4, null, clear, undefined, { dx: 0, dy: -1 }) !== null) fail("pickDoor takes a door behind the walker");
  checks++;
  if (pickDoor(fx, fy + 1.4, null, clear, undefined, { dx: 0, dy: -1 }) !== "fire-1" && pickDoor(fx, fy - 1.4, null, clear, undefined, { dx: 0, dy: 1 }) !== "fire-1") fail("pickDoor lost the door the walker looks at");
  {
    const sim = new LiftSim(LIFT_CARS[0], "P7");
    checks++;
    if (landingVerb(sim, "P7") !== "open" || landingVerb(sim, "P3") !== "call") fail("ascensor: verbo del rellano (abrir en su piso, llamar en otro)");
    applyLanding(sim, "P7");
    sim.step(LIFT_DOOR_SECONDS + 0.1);
    checks++;
    if (sim.state !== "open" || landingVerb(sim, "P7") !== "close" || cabVerb(sim) !== "close") fail("ascensor: E en el rellano / cabina no abre y luego cierra las puertas");
    sim.press("P3");
    for (let t = 0; t < LIFT_PRESS_CLOSE + 0.1; t += 0.05) sim.step(0.05);
    checks++;
    if (sim.state !== "closing" && sim.state !== "closed") fail("ascensor: pulsar un piso con las puertas abiertas no las cierra");
    checks++;
    if (landingVerb(sim, "P3") !== "wait" || !/ascensor A/.test(landingText(sim, "P3"))) fail("ascensor: texto del rellano");
    // the car keys cover every stop exactly once and match the panel labels
    checks++;
    const keyed = Object.values(LIFT_KEYS);
    if (keyed.length !== FLOORS.length || new Set(keyed).size !== FLOORS.length || !FLOORS.every((f) => keyed.includes(f.id))) fail("ascensor: las teclas de la cabina no cubren cada piso una vez");
    checks++;
    if (!LIFT_BUTTONS.every((b) => b.floor === null || (/^\d$/.test(b.label) ? LIFT_KEYS[b.label] === b.floor : true))) fail("ascensor: tecla distinta de la etiqueta del botón");
    // source: one aim ray over doors + lift targets (nearest wins); every landing of every car has its aim plane
    const liftSrc75 = readFileSync(join(SRC_DIR, "scene/circulacion/liftScene.ts"), "utf8");
    checks++;
    if (!/action: "landing"/.test(liftSrc75) || !/for \(const f of FLOORS\)/.test(liftSrc75)) fail("ascensor: los rellanos no tienen plano de puntería (todos los pisos y los dos ascensores)");
    checks++;
    if (!/function findAim/.test(srcMain) || !/intersectObjects\(\[[^;]*liftTargets/.test(srcMain) || /function liftAction|findDoor\(\)/.test(srcMain)) fail("main.ts: la puntería de E no une puertas y ascensores en un solo rayo");
  }
  checks++;
  if (collider.lineClear(24.42, 25.0, 24.42, 27.0)) fail("lineClear passes through the closed cuarto técnico door");
  checks++;
  if (LEAF_TO_DOOR["leafL"] !== "park" || LEAF_TO_DOOR["leafR"] !== "park") fail("park double door leaves are not one door");
  console.log(`puertas: ${DOORS.length} con el mismo sistema (E, giro ${SWING_SECONDS} s), todas cerradas al cargar, bloquean cerradas y dejan pasar abiertas`);
}

// ---------------------------------------------------------------- walls: only what the DWG draws
{
  const pieces = wallPieces();
  const lists: Record<string, number> = { column: geom.columns.length, partition: geom.partitions.length, "waste chute": geom.leaves.length, "lift shaft": audit.lifts.length };
  let n = 0;
  for (const w of pieces) {
    checks++;
    n++;
    if (["A-MUROS", "MUROS", "PS-ARQ-MUROS", "AR_02 (hatch)", "PS-ARQ-PUERTAS (hatched)"].includes(w.source)) {
      const ring = geom.walls[w.index];
      if (!ring || JSON.stringify(ring) !== JSON.stringify(w.ring)) fail(`wall piece ${w.source}#${w.index} is not the DWG polygon`);
    } else if (w.source in lists) {
      if (!(w.index >= 0 && w.index < lists[w.source])) fail(`wall piece ${w.source}#${w.index} has no DWG entity`);
    } else fail(`wall piece with unknown source ${w.source}`);
  }
  const used = new Set(pieces.filter((w) => w.source !== "column" && w.source !== "partition" && w.source !== "waste chute" && w.source !== "lift shaft").map((w) => w.index));
  checks++;
  if (used.size !== geom.walls.length) fail(`${geom.walls.length - used.size} DWG walls are not built`);
  const srcScene = sceneSource();
  checks++;
  if (!srcScene.includes("for (const w of wallPieces())") || !srcScene.includes('put("stucco", prism(w.ring, w.y0, w.y1))')) fail("scene.ts does not build the walls from the DWG registry");
  checks++;
  if (/put\("zocalo"/.test(srcScene) || /wallDressing|murete/i.test(srcScene)) fail("scene.ts still builds a zócalo / murete that is not a DWG wall");
  console.log(`muros: ${n} piezas, todas con entidad en el DWG (revoque liso); sin zócalos ni muretes de ladrillo/laja en la plazuela`);
}
// N2 balcony bays centred on the entry axis (AR_06 symmetric jambs ±1.001 at pt 2006.4).
const EL6 = audit.elevationAR06;
checks++;
const mid = (EL6.n2BayOffsets[2] + EL6.n2BayOffsets[3]) / 2;
if (Math.abs(mid) > 0.001) fail(`N2 middle bay not centred on the entry axis (${mid})`);
checks++;
const ent = (geom.parkOpenings as Array<{ x0: number; x1: number; kind: string }>).find((o) => o.kind === "entry")!;
if (Math.abs((ent.x0 + ent.x1) / 2 - 17.71) > 0.01) fail("entry axis moved");

// SketchUp (parque.skp, 2-dic-2026): derived numbers in src/data/skp.audit.json.
const skp = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/skp.audit.json"), "utf8"));
checks++;
if (Math.abs(skp.n1FloorToFloor - geom.levels.slab) > 0.01) fail(`N1 floor-to-floor: SKP ${skp.n1FloorToFloor} vs model ${geom.levels.slab}`);
checks++;
if (skp.toiletPartitionHeight !== 3.0) fail("toilet partitions: SKP height changed");
// front piers: SKP vs DWG (DWG governs; differences are listed, not applied)
const dwgPiers: Array<[number, number]> = [];
{
  const ops = [...(geom.parkOpenings as Array<{ x0: number; x1: number }>)].sort((p, q) => p.x0 - q.x0);
  for (let i = 0; i + 1 < ops.length; i++) dwgPiers.push([ops[i].x1, ops[i + 1].x0]);
}
const skpPierDeltas = dwgPiers.map(([a, b]) => {
  const best = (skp.frontPiers as number[][]).reduce((m, p) => (Math.abs(p[0] - a) + Math.abs(p[1] - b) < Math.abs(m[0] - a) + Math.abs(m[1] - b) ? p : m));
  checks++;
  return `${a.toFixed(3)}–${b.toFixed(3)} → SKP ${best[0].toFixed(3)}–${best[1].toFixed(3)} (Δ ${((best[0] - a) * 100).toFixed(1)} / ${((best[1] - b) * 100).toFixed(1)} cm)`;
});
console.log(`SKP pilares fachada parque (DWG → SKP): ${skpPierDeltas.join("; ")}`);


// Terreno real del frente (arquitecta, SketchUp 3-dic-2026): andén inclinado P-0 → P-1, 2 escalones, rampa de acceso.
{
  const near = (a: number, b: number, tol: number, what: string) => {
    checks++;
    if (Math.abs(a - b) > tol) fail(`frente: ${what}: ${a.toFixed(4)} vs ${b.toFixed(4)}`);
  };
  near(sidewalkZ(P0.x), 0, 1e-9, "P-0 en N+0.00");
  near(sidewalkZ(P1.x), -1.0, 1e-9, "P-1 en N-1.00");
  near(P0.z - P1.z, 1.0, 1e-9, "desnivel P-0/P-1 = 1.00 m");
  near(P0.x - P1.x, SIDEWALK_RUN, 1e-6, "recorrido P-0 → P-1 = 16.22 m");
  near(FACADE_X1 - FACADE_X0, 16.024, 0.01, "fachada del parque 16.02 m (DWG)");
  near(-sidewalkZ(ENTRY.x0), ENTRY.gapLeft, 1e-9, "hueco en la jamba izquierda 0.57");
  near(-sidewalkZ(ENTRY.x1), ENTRY.gapRight, 1e-9, "hueco en la jamba derecha 0.44");
  // the SKP midpoint (17.743, -0.50) lies on the profile
  near(sidewalkZ(17.743), -0.5, 0.01, "punto medio SKP (17.743, -0.50)");
  // monotone andén, slope ≈ 6.2 % on average
  let prev = -2;
  for (let x = P1.x; x <= P0.x; x += 0.05) {
    checks++;
    const z = sidewalkZ(x);
    if (z < prev - 1e-9) fail(`frente: andén no monótono en x=${x.toFixed(2)}`);
    prev = z;
  }
  near(sidewalkSlope(12) * 100, 6.17, 1.5, "pendiente media del andén (6.2 %)");
  // two steps: andén, riser, tread, riser, street
  const xs = 21;
  near(frontGround(xs, ANDEN_Y + 0.05)! - frontGround(xs, ANDEN_Y - 0.05)!, STEP_RISER, 1e-9, "contrahuella 1");
  near(frontGround(xs, ANDEN_Y - 0.15)! - frontGround(xs, ANDEN_Y - 0.5)!, STREET_DROP - STEP_RISER, 1e-9, "contrahuella 2");
  near(STREET_DROP, STEPS * STEP_RISER, 1e-9, "2 escalones = 0.35 m");
  // ramp: ends at the DWG door (y = 1.75). Real slopes 32.6 % / 25.1 % (NOT the 16.25 % label).
  const run = RAMP.y1 - RAMP.y0;
  const slopeL = ENTRY.gapLeft / run;
  const slopeR = ENTRY.gapRight / run;
  near(run, DWG_DOOR_Y, 1e-9, "recorrido de la rampa = 1.75 m (puerta del DWG)");
  near(RAMP.y0, 0, 1e-9, "borde bajo de la rampa en el plano de fachada (y = 0)");
  near(rampSlopeAt(RAMP.x0), slopeL, 5e-4, "pendiente real rampa lado 0.57");
  near(rampSlopeAt(RAMP.x1), slopeR, 5e-4, "pendiente real rampa lado 0.44");
  near(rampZ(RAMP.x0, RAMP.y0), sidewalkZ(RAMP.x0), 1e-9, "rampa empalma con el andén (izq.)");
  near(rampZ(RAMP.x1, RAMP.y0), sidewalkZ(RAMP.x1), 1e-9, "rampa empalma con el andén (der.)");
  near(rampZ(RAMP.x0, RAMP.y1), 0, 1e-9, "rampa llega a N+0.00 en la puerta (izq.)");
  near(rampZ(RAMP.x1, RAMP.y1), 0, 1e-9, "rampa llega a N+0.00 en la puerta (der.)");
  // SketchUp triangulation: front-left, front-mid (17.743, -0.50), front-right, back corners at the door
  const c = rampCorners();
  near(c.fm.x, RAMP_MID_X, 1e-9, "vértice medio SKP en x");
  near(c.fm.z, -0.5, 0.01, "vértice medio SKP en z");
  near(c.fl.z, -ENTRY.gapLeft, 1e-9, "vértice delantero izquierdo −0.57");
  near(c.fr.z, -ENTRY.gapRight, 1e-9, "vértice delantero derecho −0.44");
  near(c.bl.y, RAMP.y1, 1e-9, "vértice trasero izquierdo en la puerta");
  near(c.br.y, RAMP.y1, 1e-9, "vértice trasero derecho en la puerta");
  near(c.bl.z, 0, 1e-9, "vértice trasero izquierdo a N+0.00");
  checks++;
  if (rampVertices().length !== 9) fail("frente: la rampa no tiene las 3 caras trianguladas del SKP");
  // NTC 4143: the built slope (not the 16.25 % label) against the adequate maximum for this run
  const ntcMax = run <= 1.5 ? 0.12 : run <= 3 ? 0.10 : run <= 6 ? 0.08 : 0.06;
  checks++;
  if (slopeL <= ntcMax) fail("frente: la rampa ya cumple NTC 4143, actualizar auditoría §12");
  checks++;
  if (Math.abs(RAMP_SLOPE_LABELLED - 0.1625) > 1e-9) fail("frente: se perdió la cota 16,25 % de la arquitecta (solo de referencia)");
  // walking: from the street through the main door the ground never jumps more than a riser, and
  // along the ramp (and into the vestibule) by less than the slope allows per 5 cm
  for (const x of [16.8, 17.71, 18.6]) {
    let last = frontGround(x, -6) ?? 0;
    for (let y = -6; y <= 4; y += 0.05) {
      const g = frontGround(x, y) ?? 0;
      checks++;
      if (Math.abs(g - last) > STEP_RISER + 0.01) fail(`frente: salto de ${(g - last).toFixed(3)} m en x=${x}, y=${y.toFixed(2)}`);
      if (y > RAMP.y0 + 0.01 && y <= RAMP.y1 + 0.05 && Math.abs(g - last) > slopeL * 0.05 + 0.003) fail(`frente: salto en la rampa/umbral x=${x}, y=${y.toFixed(2)}`);
      last = g;
    }
  }
  // collision: the plinth and the facade stop the walker, the arch and the ramp let him in
  const gnd = (x: number, y: number) => (frontGround(x, y) ?? 0) + 0.4;
  const west = collider.move(5, -1.4, 0, 1.2, gnd);
  checks++;
  if (west.y > -0.05) fail(`frente: se atravesó el muro de contención oeste (y=${west.y.toFixed(3)})`);
  const shop = collider.move(21.5, -1.2, 0, 1.4, gnd);
  checks++;
  if (shop.y > -0.05) fail(`frente: se atravesó la vitrina/zócalo (y=${shop.y.toFixed(3)})`);
  collider.setOpen(["park"]);
  let wx = 17.71;
  let wy = -3.5;
  for (let i = 0; i < 80 && wy < 3; i++) {
    const n = collider.move(wx, wy, 0, 0.1, gnd);
    wx = n.x;
    wy = n.y;
  }
  collider.setOpen([]);
  checks++;
  if (wy < 2.9) fail(`frente: no se puede entrar por la rampa con la puerta abierta (y=${wy.toFixed(2)})`);
  // the recess walls close the sides: from the andén a step toward the jamb return stops at the wall
  const wall = collider.move(RAMP.x0 - 0.6, RAMP.y1 - 0.4, 0.6, 0, gnd);
  checks++;
  if (wall.x > RAMP.x0 - 0.1) fail("frente: el muro lateral de la nicho no frena");

  // t36/t37: the porcelain must face UP (front faces), with finite UVs/normals and a bounding sphere.
  {
    const vs = rampVertices();
    for (let i = 0; i < vs.length; i += 3) {
      const [a, b, c] = [vs[i], vs[i + 1], vs[i + 2]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const ny = u[2] * w[0] - u[0] * w[2];
      const nx = u[1] * w[2] - u[2] * w[1];
      const nz = u[0] * w[1] - u[1] * w[0];
      const len = Math.hypot(nx, ny, nz);
      checks++;
      if (!(len > 1e-6) || ny / len < 0.8) fail(`frente: triángulo ${i / 3} de la rampa no mira hacia arriba (ny=${(ny / len).toFixed(2)}): se ve el sótano`);
      for (const p of [a, b, c]) {
        checks++;
        // box-projected UVs for an up-facing face are (x, plan y) / tile
        if (!p.every(Number.isFinite)) fail("frente: vértice/UV no finito en la rampa");
      }
    }
    // line of sight from the andén (eye 1.60 m) into the arch: every ray reaching the recess is
    // stopped by the ramp or by its solid fill before it gets below N−0.60
    // fill down to N−0.62, then the S1 ceiling drop under it (parkingScene.ts) down to N−0.84
    const FILL_BOTTOM = -0.62;
    let leaks = 0;
    for (const ex of [14, 16, 17.7, 19.5, 22]) {
      for (const dist of [0.5, 2, 5, 10, 20]) {
        const e = [ex, sidewalkZ(ex) + 1.6, -dist];
        for (let tx = RAMP.x0 + 0.02; tx < RAMP.x1; tx += 0.2) {
          for (let ty = 0.02; ty < RAMP.y1; ty += 0.2) {
            const t = [tx, -0.6 - 0.01, ty];
            // march from the eye to the target point below the ramp
            let blocked = false;
            for (let s = 0; s <= 1; s += 0.002) {
              const x = e[0] + (t[0] - e[0]) * s, h = e[1] + (t[1] - e[1]) * s, y = e[2] + (t[2] - e[2]) * s;
              if (x >= RAMP.x0 && x <= RAMP.x1 && y >= 0 && y <= RAMP.y1 && h < rampVisualZ(x, y) && h > FILL_BOTTOM) { blocked = true; break; }
              if (y < 0 && h < sidewalkZ(x)) { blocked = true; break; }
            }
            checks++;
            if (!blocked) leaks++;
          }
        }
      }
    }
    if (leaks) fail(`frente: ${leaks} visuales desde el andén llegan bajo la rampa (hueco al sótano)`);
    const src = sceneSource();
    checks++;
    if (!/RAMP_FILL_BOTTOM = -0\.62/.test(src) || !/put\("concrete", box\(RAMP\.x0 - 0\.02, RAMP_FILL_BOTTOM/.test(src)) fail("frente: falta el relleno macizo bajo la rampa");
    const psrc = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/sotanos/parkingScene.ts"), "utf8");
    checks++;
    // (main, t54) the S1 soffit is one continuous slab under the entrance ramp (no notch, no hole to the sky)
    if (!/S1c@ceil:parkSlab/.test(psrc) || /ring = notch\(ring, 0, front\.x0/.test(psrc)) fail("frente: la losa de techo de S1 bajo la rampa del ingreso debe ser continua (sin muesca)");
    checks++;
    if (!/g\.computeBoundingSphere\(\);\s*put\(RAMP_MATERIAL/.test(src)) fail("frente: la rampa no recalcula su bounding sphere");
  }
  // The ramp is entirely inside the arch recess: no vertex outside the jambs or in front of the facade plane
  for (const v of rampVertices()) {
    checks++;
    if (v[0] < ENTRY.x0 - 1e-9 || v[0] > ENTRY.x1 + 1e-9 || v[2] < -1e-9 || v[2] > RAMP.y1 + 1e-9) fail(`frente: vértice de la rampa fuera del arco (${v.map((n) => n.toFixed(3)).join(", ")})`);
  }
  // The andén is continuous in front of the arch (no cut, no ramp): same height as the profile, 2 steps intact
  for (let x = ENTRY.x0 - 0.5; x <= ENTRY.x1 + 0.5; x += 0.1) {
    for (const y of [-0.01, -0.5, -1.2, ANDEN_Y + 0.01]) {
      checks++;
      if (Math.abs(frontGround(x, y)! - sidewalkZ(x)) > 1e-9) fail(`frente: el andén no es continuo frente al arco (x=${x.toFixed(2)}, y=${y})`);
    }
    checks++;
    if (Math.abs(frontGround(x, ANDEN_Y - 0.1)! - (sidewalkZ(x) - STEP_RISER)) > 1e-9) fail(`frente: escalones cortados frente al arco (x=${x.toFixed(2)})`);
  }
  // the ramp front edge is flush with the andén on the facade plane, the door stands at the end of the ramp
  near(frontGround(ENTRY.x0 + 0.01, -0.001)!, frontGround(ENTRY.x0 + 0.01, 0.001)!, 0.005, "rampa a ras del andén en el plano de fachada");
  const parkDoor = DOOR_BY_ID["park"];
  const leafY = parkDoor.leaves[0].pivot[1];
  near(leafY, DWG_DOOR_Y + (1.864 - 1.75), 0.01, "puerta del parque en su posición del DWG (y = 1.86)");
  near(DOOR_SHIFT, 0, 1e-9, "la puerta no se desplazó del DWG");
  near(RAMP.y1, DWG_DOOR_Y, 1e-9, "la rampa termina en la puerta del DWG");
  // wall base follows the ramp edge within 1 cm, no floating skirting
  for (const x of [ENTRY.x0, ENTRY.x1]) {
    for (let y = 0; y <= RAMP.y1 + 1e-9; y += 0.05) {
      checks++;
      const gap = recessWallBottom(x, y) - rampVisualZ(x, y);
      if (Math.abs(gap) > 0.01) fail(`frente: el muro no sigue el borde de la rampa (${(gap * 100).toFixed(1)} cm) en x=${x}, y=${y.toFixed(2)}`);
      checks++;
      if (recessWallBottom(x, y) - rampVisualZ(x, y) > RECESS_WALL_INTO + 1e-9) fail(`frente: queda un zócalo flotando sobre la rampa en x=${x}, y=${y.toFixed(2)}`);
    }
  }
  // ramp = interior floor material (same texture, scale and joints), no extra finish
  checks++;
  if (RAMP_MATERIAL !== FLOOR_MATERIAL) fail("frente: la rampa no usa el material del piso interior");
  {
    const sceneSrc = sceneSource();
    checks++;
    if (!/put\(RAMP_MATERIAL,/.test(sceneSrc) || !/put\(FLOOR_MATERIAL, holedPlate\(SLAB_RING/.test(sceneSrc)) fail("frente: scene.ts no construye la rampa/piso con RAMP_MATERIAL/FLOOR_MATERIAL");
    checks++;
    if (/rampGrip|rampCurbs/.test(sceneSrc)) fail("frente: quedó el acabado antideslizante o los bordillos de la rampa");
    checks++;
    if (!/slopedSlab\(put, "andenTile", ANDEN_X0, ANDEN_X1, ANDEN_Y, 0, 0, 0\.35\)/.test(sceneSrc)) fail("frente: el andén ya no es una sola pieza continua");
    checks++;
    if (!/slopedRecessWall\(put/.test(sceneSrc) || !/recessWallBottom/.test(sceneSrc)) fail("frente: los muros del nicho no bajan con la rampa");
    checks++;
    if (/box\(a, -0\.7, 0\.0, b, 0\.0/.test(sceneSrc)) fail("frente: quedó una franja horizontal (zócalo) sobre la rampa");
  }
  // walk: along the andén, turn into the arch, up the ramp, through the open door, no jumps
  {
    collider.setOpen(["park"]);
    let p = { x: 12, y: -1.0 };
    const path: Array<[number, number]> = [[17.7, -1.0], [17.7, 5.0]];
    let last = frontGround(p.x, p.y) ?? 0;
    for (const [tx, ty] of path) {
      for (let i = 0; i < 300; i++) {
        const dx = tx - p.x;
        const dy = ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.05) break;
        const m = Math.min(0.05, d);
        p = collider.move(p.x, p.y, (dx / d) * m, (dy / d) * m, gnd);
        const g = frontGround(p.x, p.y) ?? 0;
        checks++;
        if (Math.abs(g - last) > slopeL * 0.05 + 0.003) fail(`frente: salto de suelo al recorrer andén → rampa → puerta (x=${p.x.toFixed(2)}, y=${p.y.toFixed(2)})`);
        last = g;
      }
    }
    collider.setOpen([]);
    checks++;
    if (p.y < 4.9) fail(`frente: el recorrido andén → rampa → puerta se detuvo en y=${p.y.toFixed(2)}`);
  }
  console.log(
    `frente: P-0 N+0.00 / P-1 N−1.00 en ${SIDEWALK_RUN} m (${(sidewalkSlope(12) * 100).toFixed(1)} %), hueco jambas ${ENTRY.gapLeft}/${ENTRY.gapRight}, rampa ${(slopeL * 100).toFixed(1)} %/${(slopeR * 100).toFixed(1)} % en ${run.toFixed(2)} m (cota de la arquitecta ${ (RAMP_SLOPE_LABELLED * 100).toFixed(2) } %, no aplicada); NTC 4143 nivel adecuado: máx ${(ntcMax * 100).toFixed(0)} % (NO cumple, ver auditoría §12)`,
  );
}

// ---- Rear (t33): steep street from Andrea's SketchUp, side stair along the wall, dark voids
{
  const nearR = (a: number, b: number, tol: number, label: string) => {
    checks++;
    if (!(Math.abs(a - b) <= tol)) fail(`${label}: ${a.toFixed(3)} vs ${b.toFixed(3)}`);
  };
  const D = geom.footprint.depth;
  checks++;
  if (Math.abs(REAR_FACE_Y - D) > 1e-9) fail(`posterior: REAR_FACE_Y ${REAR_FACE_Y} ≠ profundidad ${D}`);
  const gate = (id: string) => geom.gates.find((g: { id: string }) => g.id === id);
  const S1 = gate("S1"), S2 = gate("S2"), S3 = gate("S3");
  nearR(S1.sill - streetZ(S1.x0), REAR_CLEARANCES.S1, 1e-9, "posterior: calle 1,15 m bajo el piso de S1 (N−3) en su jamba");
  nearR(S2.sill - streetZ(S2.x0), REAR_CLEARANCES.S2, 1e-9, "posterior: calle 1,00 m bajo el piso de S2 (N−6) en su jamba");
  nearR(streetZ(S3.x0) - S3.sill, REAR_CLEARANCES.S3, 1e-9, "posterior: calle 1,06 m sobre el piso de S3 (N−9)");
  nearR(-streetZ(REAR_END_X), REAR_CLEARANCES.stair, 1e-9, "posterior: calle a N−1,70 al pie de la escalera");
  nearR(REAR_END_X - S1.x1, 4.92, 1e-6, "posterior: 4,92 m del extremo a S1");
  nearR(S1.x0 - S2.x1, 6.93, 0.005, "posterior: 6,93 m entre S1 y S2");
  nearR(S2.x0 - S3.x1, 1.3, 0.005, "posterior: 1,30 m entre S2 y S3");
  nearR(S3.width, 3.57, 0.005, "posterior: S3 de 3,57 m");
  for (const g of [S1, S2]) nearR(g.width, 4.0, 0.005, `posterior: ${g.id} de 4,00 m`);
  // monotonic: the street always falls toward −x
  for (let x = -2; x < W_REAR; x += 0.25) {
    checks++;
    if (streetZ(x + 0.25) < streetZ(x) - 1e-9) fail(`posterior: la calle sube hacia −x en x=${x}`);
  }
  // side stair: 10 x 0.17 = 1.70, along the wall (parallel to the facade), not toward the street
  nearR(STAIR_STEPS * STAIR_RISER, 1.7, 1e-9, "posterior: escalera de 1,70 m");
  checks++;
  if (STAIR_RISER > 0.18 || STAIR_TREAD < 0.28) fail("posterior: contrahuella/huella fuera de norma");
  checks++;
  if (sideStair.y1 > D + 1e-9 || D - sideStair.y0 !== STAIR_SETBACK || sideStair.xFoot - sideStair.xTop < 2) fail("posterior: la escalera no va de lado, retrasada 1,00 m detrás del paramento (video-t40 0:46)");
  nearR(sideStair.xFoot, REAR_END_X, 1e-9, "posterior: pie de la escalera en el extremo de la fachada");
  // video-t40 0:47: landing at the FOOT (corner), one riser over the street; flight of 8 treads
  nearR(sideStair.xFoot - sideStair.footX0, 1.08, 1e-9, "posterior: descanso de 1,08 m al pie, en la esquina");
  nearR(sideStair.footZ - streetZ(REAR_END_X), STAIR_RISER, 1e-9, "posterior: descanso del pie una contrahuella sobre la calle");
  nearR(sideStair.footX0 - sideStair.xTop, (STAIR_STEPS - 2) * STAIR_TREAD, 1e-9, "posterior: tramo de 8 huellas");
  nearR(REAR_END_X - sideStair.xTop, 3.48, 0.03, "posterior: llegada a N+0.00 a 3,48 m del extremo (t33-2)");
  nearR(sideStairZ(sideStair.xFoot - 0.3, D - 0.5) ?? 99, sideStair.footZ, 1e-9, "posterior: el pie es descanso, no escalón");
  checks++;
  if (sideStairZ(sideStair.xTop + 1, D + 0.5) !== null) fail("posterior: la escalera sale al andén/calle (debe ir detrás del paramento)");
  const scn = sceneSource();
  const stairAt = scn.indexOf("function buildStair(");
  const stairEnd = Math.min(...["\nfunction ", "\nexport "].map((k) => scn.indexOf(k, stairAt + 10)).filter((i) => i > 0));
  const stairSrc = scn.slice(stairAt, stairEnd);
  checks++;
  if (/"lamp"/.test(stairSrc)) fail("posterior: la escalera no lleva baranda metálica (video-t40)");
  // walk: street → foot landing → up the flight → terrace → along the terrace (−x)
  const rg = (x: number, y: number) => sideStairZ(x, y) ?? (y >= D - 0.02 ? streetZ(Math.min(W_REAR, Math.max(0, x))) : 0);
  const fx = REAR_END_X - 0.4;
  const path: number[][] = [[10, D + 3], [fx, D + 3], [fx, D + 0.8], [fx, D - 0.55], [sideStair.xTop - 0.6, D - 0.55], [sideStair.xTop - 4, D - 0.55]];
  let p = { x: path[0][0], y: path[0][1] };
  let last = rg(p.x, p.y);
  let maxJump = 0, entry = 0;
  for (let i = 1; i < path.length; i++) {
    for (let k = 0; k < 500; k++) {
      const dx = path[i][0] - p.x, dy = path[i][1] - p.y, d = Math.hypot(dx, dy);
      if (d < 0.05) break;
      const m = Math.min(0.1, d);
      p = collider.move(p.x, p.y, (dx / d) * m, (dy / d) * m, rg);
      const z = rg(p.x, p.y);
      if (i === 3) entry = Math.max(entry, Math.abs(z - last));
      else if (i > 3) maxJump = Math.max(maxJump, Math.abs(z - last));
      last = z;
    }
    checks++;
    if (Math.hypot(p.x - path[i][0], p.y - path[i][1]) > 0.3) fail(`posterior: recorrido calle → escalera → terraza bloqueado en (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) hacia ${path[i]}`);
  }
  checks++;
  if (maxJump > STAIR_RISER + 0.01) fail(`posterior: salto de ${maxJump.toFixed(2)} m en el recorrido de la escalera`);
  checks++;
  if (entry > 0.3) fail(`posterior: escalón de ${entry.toFixed(2)} m de la calle al descanso`);
  // t40 "tapaste la entrada": empty gap ≥ 1.00 m at the arrival (no railing run or planter there)
  checks++;
  if (!/cuts\.push\(\[ARRIVAL\.x0, ARRIVAL\.x1\]\)/.test(scn)) fail("posterior: la baranda/jardinera de la terraza no se abre en la llegada de la escalera");
  checks++;
  if (sideStair.xTop - ARRIVAL.x0 < 1.0 || ARRIVAL.x1 < sideStair.xFoot) fail("posterior: paso libre escalera → terraza < 1,00 m");
  // from the street the flight cannot be entered sideways (solid flank)
  const side = collider.move(sideStair.xTop + 1, D + 2.2, 0, -2.2, rg);
  checks++;
  if (side.y < D) fail("posterior: se entra a la escalera por el costado desde la calle");
  // no shutters, no perpendicular stair
  const src = sceneSource();
  checks++;
  if (/put\("shutter"/.test(src) || /landY1 \+ STAIR_STEPS/.test(src)) fail("posterior: quedaron cortinas o la escalera perpendicular");
  const gr = rearGrades().map((v) => (v * 100).toFixed(1));
  console.log(`posterior: calle ${REAR_STREET_PTS.map(([x, z]) => `${x.toFixed(2)}→${z.toFixed(2)}`).join(", ")} (pendientes ${gr.join(" / ")} %), escalera lateral ${STAIR_STEPS} × ${STAIR_RISER.toFixed(3)} m, huella ${STAIR_TREAD}, descanso al pie 1,08 m, retrasada 1,00 m, llegada N+0.00 libre, salto máx ${maxJump.toFixed(2)} m (entrada ${entry.toFixed(2)} m)`);
}

// ---------------------------------------------------------------- sótanos S1–S3 (DWG plantas S1/S2/S3, AR_07)
{
  const audS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/sotanos.audit.json"), "utf8"));
  const dataS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/data/sotanos.geometry.json"), "utf8"));
  const TOL = 0.02;
  const lines: string[] = [];
  // elevations (AR_07: N−3.00 / N−6.00 / N−9.00, 3.00 floor to floor, slab 0.22)
  const wantZ: Record<string, number> = { S1: -3, S2: -6, S3: -9 };
  checks++;
  if (FLOOR_TO_FLOOR !== 3 || Math.abs(SLAB_T - 0.22) > 1e-9) fail(`sótanos: entrepiso ${FLOOR_TO_FLOOR} / losa ${SLAB_T} (AR_07: 3.00 / 0.22)`);
  for (const l of LEVELS) {
    checks++;
    if (l.z !== wantZ[l.id]) fail(`${l.id}: nivel ${l.z}, AR_07 ${wantZ[l.id]}`);
    checks++;
    if (Math.abs(l.ceiling - (l.z + 2.78)) > 1e-9) fail(`${l.id}: altura libre ${(l.ceiling - l.z).toFixed(2)} ≠ 2.78`);
    const gate = geom.gates.find((g: { id: string }) => g.id === l.id);
    checks++;
    if (!gate || gate.sill !== l.z) fail(`${l.id}: umbral de la puerta ${gate?.sill} ≠ piso ${l.z}`);
  }
  for (const a of audS.levels) {
    const l = LEVELS.find((q) => q.id === a.id)!;
    const [ox, oy] = a.origin;
    const loc = (p: number[]) => [p[0] - ox, p[1] - oy];
    // columns: model (scene) vs the DWG block, and vs the 40 columns of the AR_02 sheet (independent)
    let colWorst = 0;
    checks++;
    if (l.columns.length !== 40 || a.columns.length !== 40) fail(`${l.id}: ${l.columns.length} columnas (DWG ${a.columns.length}), esperadas 40`);
    for (const c of a.columns) {
      const [x0, y0] = loc([c[0], c[1]]);
      const [x1, y1] = loc([c[2], c[3]]);
      const d = Math.min(...l.columns.map((m) => Math.max(Math.abs(m[0] - x0), Math.abs(m[1] - y0), Math.abs(m[2] - x1), Math.abs(m[3] - y1))));
      colWorst = Math.max(colWorst, d);
      checks++;
      if (d > TOL) fail(`${l.id}: columna DWG ${x0.toFixed(3)},${y0.toFixed(3)} desplazada ${(d * 100).toFixed(1)} cm en el modelo`);
    }
    let sheetWorst = 0;
    for (const c of geom.columns as number[][]) {
      const d = Math.min(...l.columns.map((m) => Math.hypot((m[0] + m[2]) / 2 - (c[0] + c[2]) / 2, (m[1] + m[3]) / 2 - (c[1] + c[3]) / 2)));
      sheetWorst = Math.max(sheetWorst, d);
      checks++;
      if (d > TOL) fail(`${l.id}: columna de la lámina AR_02 sin par en el sótano (${(d * 100).toFixed(1)} cm)`);
    }
    // walls: every DWG wall ring (A-MUROS, MUROS, PS-ARQ-MUROS) is in the model, vertex by vertex
    const modelRings = [...l.walls, ...l.containers.map((r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]])];
    let wallWorstS = 0;
    let wallsOk = 0;
    for (const w of a.walls) {
      const pts = (w.pts as number[][]).map(loc);
      let best = Infinity;
      for (const m of modelRings) {
        const d = Math.max(...pts.map((p) => Math.min(...m.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))));
        best = Math.min(best, d);
      }
      checks++;
      if (best > TOL) fail(`${l.id}: muro ${w.layer} del DWG (${pts[0].map((v: number) => v.toFixed(2)).join(",")}) a ${(best * 100).toFixed(1)} cm del modelo`);
      else wallsOk++;
      wallWorstS = Math.max(wallWorstS, best);
    }
    // stalls: 24, 5.00 x 2.50, the DWG rectangles and numbers 1–24 inside them
    checks++;
    if (l.stalls.length !== 24 || STALL_COUNTS[l.id] !== 24 || a.stalls.length !== 24) fail(`${l.id}: ${l.stalls.length} parqueaderos (DWG ${a.stalls.length}), esperados 24`);
    const ns = l.stalls.map((q) => q.n).sort((p, q) => p - q);
    checks++;
    if (ns.join(",") !== Array.from({ length: 24 }, (_, i) => i + 1).join(",")) fail(`${l.id}: numeración ${ns.join(",")}`);
    let stallWorst = 0;
    for (const st of l.stalls) {
      const [x0, y0, x1, y1] = st.rect;
      const dims = [x1 - x0, y1 - y0].sort((p, q) => p - q);
      checks++;
      if (Math.abs(dims[0] - 2.5) > 0.01 || Math.abs(dims[1] - 5.0) > 0.01) fail(`${l.id}-${st.n}: ${dims[1].toFixed(2)} x ${dims[0].toFixed(2)} ≠ 5.00 x 2.50`);
      const d = Math.min(...a.stalls.map((r: number[]) => Math.max(Math.abs(r[0] - ox - x0), Math.abs(r[1] - oy - y0), Math.abs(r[2] - ox - x1), Math.abs(r[3] - oy - y1))));
      stallWorst = Math.max(stallWorst, d);
      checks++;
      if (d > TOL) fail(`${l.id}-${st.n}: rectángulo a ${(d * 100).toFixed(1)} cm del DWG`);
      const num = a.numbers.find((q: { n: number; at: number[] }) => q.n === st.n && Math.hypot(q.at[0] - ox - st.numberAt[0], q.at[1] - oy - st.numberAt[1]) < TOL);
      checks++;
      if (!num) fail(`${l.id}-${st.n}: el número pintado no está donde el texto del DWG`);
      checks++;
      if (!(st.numberAt[0] > x0 && st.numberAt[0] < x1 && st.numberAt[1] > y0 && st.numberAt[1] < y1)) fail(`${l.id}-${st.n}: número fuera del cajón`);
      // a stall must not be crossed by a column or a wall (2 cm tolerance)
      for (const c of l.columns) {
        const ix = Math.min(x1, c[2]) - Math.max(x0, c[0]);
        const iy = Math.min(y1, c[3]) - Math.max(y0, c[1]);
        checks++;
        if (ix > TOL && iy > TOL) fail(`${l.id}-${st.n}: una columna invade el cajón (${(ix * 100).toFixed(0)} x ${(iy * 100).toFixed(0)} cm)`);
      }
    }
    for (let i = 0; i < l.stalls.length; i++)
      for (let j = i + 1; j < l.stalls.length; j++) {
        const p = l.stalls[i].rect;
        const q = l.stalls[j].rect;
        checks++;
        if (Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > TOL && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > TOL) fail(`${l.id}: cajones ${l.stalls[i].n} y ${l.stalls[j].n} se traslapan`);
      }
    checks++;
    if (l.motos.length !== 2) fail(`${l.id}: ${l.motos.length} zonas MOTOS (DWG 2)`);
    // ramp: DWG X-253 rectangle (4.50 m from the rolling door to the street face)
    const r = l.ramp;
    const ar = a.ramp as number[];
    const rd = Math.max(Math.abs(ar[0] - ox - r.gx0), Math.abs(ar[1] - oy - r.y0), Math.abs(ar[2] - ox - r.gx1), Math.abs(ar[3] - oy - r.y1));
    checks++;
    if (rd > TOL) fail(`${l.id}: rampa a ${(rd * 100).toFixed(1)} cm del DWG`);
    checks++;
    if (Math.abs(r.run - 4.5) > 0.011) fail(`${l.id}: rampa de ${r.run.toFixed(3)} m (DWG 4.50)`);
    // sheet registration (AR_01 / AR_02 tread numbers): ≤ 2 cm
    const sh = dataS.levels.find((q: { id: string }) => q.id === l.id).sheet;
    checks++;
    if (!sh || sh.points < 20 || sh.residualCm > 2) fail(`${l.id}: registro con la lámina ${JSON.stringify(sh)}`);
    lines.push(`${l.id} ${l.z.toFixed(2)}: columnas 40 (DWG ≤ ${(colWorst * 100).toFixed(1)} cm, lámina AR_02 ≤ ${(sheetWorst * 100).toFixed(1)} cm), muros ${wallsOk}/${a.walls.length} (≤ ${(wallWorstS * 100).toFixed(1)} cm), cajones 24 (≤ ${(stallWorst * 100).toFixed(1)} cm), registro lámina AR_0${sh.layout} ${sh.residualCm} cm`);
  }
  // ramp profiles: street (rear.ts) → floor over the 4.50 m of the DWG, continuous both ends
  const wantStreet: Record<string, [number, string]> = { S1: [-1.15, "sube"], S2: [-1.0, "sube"], S3: [1.06, "baja"] };
  for (const l of LEVELS) {
    const r = l.ramp;
    const [rel, dir] = wantStreet[l.id];
    const zLow = l.id === "S3" ? r.zJamb0 : Math.min(r.zJamb0, r.zJamb1);
    checks++;
    if (Math.abs(zLow - l.z - rel) > 0.011) fail(`${l.id}: calle en la jamba ${(zLow - l.z).toFixed(2)} m respecto al piso (esperado ${rel})`);
    checks++;
    if (r.dir !== dir) fail(`${l.id}: la rampa ${r.dir} desde la calle (esperado ${dir})`);
    // (t51/t52) level side to side, floor → street face on the opening axis, continuous slope
    // (no kink: vertical curves at both ends), flat landing through the gate line
    let maxSlope = 0;
    let maxCross = 0;
    let maxKink = 0;
    let prevS: number | null = null;
    for (let y = r.y0; y <= r.y1 + 1e-9; y += 0.05) {
      const zs = [];
      for (let x = r.x0 + 0.01; x < r.x1; x += 0.1) zs.push(parkRampZ(l, x, y));
      checks++;
      if (zs.some((v) => v === null)) { fail(`${l.id}: rampa sin superficie en y ${y.toFixed(2)}`); continue; }
      maxCross = Math.max(maxCross, Math.max(...(zs as number[])) - Math.min(...(zs as number[])));
      const zn = parkRampZ(l, r.x0 + 0.5, Math.min(r.y1, y + 0.05))!;
      const s = (zn - zs[0]!) / 0.05;
      if (y + 0.05 <= r.y1 + 1e-9) {
        maxSlope = Math.max(maxSlope, Math.abs(s));
        if (prevS !== null) maxKink = Math.max(maxKink, Math.abs(s - prevS));
        prevS = s;
      }
    }
    checks++;
    if (maxCross > 1e-9) fail(`${l.id}: la rampa tiene pendiente transversal (${(maxCross * 100).toFixed(2)} cm de lado a lado)`);
    checks++;
    if (maxKink > Math.abs(r.grade) * 0.05 / r.lc + 1e-6) fail(`${l.id}: quiebre en el perfil de la rampa (${(maxKink * 100).toFixed(1)} % en 5 cm)`);
    checks++;
    if (Math.abs(parkRampZ(l, r.x0 + 0.1, r.y0)! - l.z) > 1e-9 || Math.abs(parkRampZ(l, r.x0 + 0.1, r.y1)! - r.zFace) > 1e-9 || Math.abs(r.zFace - streetZ((r.gx0 + r.gx1) / 2)) > 1e-3) fail(`${l.id}: la rampa no empalma piso ${l.z} → calle en el eje ${r.zFace.toFixed(3)}`);
    // the gate line is level side to side, so the bottom bar is straight. S1/S2 have a 0.30 m
    // landing at the floor through the gate. S3 uses the whole 4.50 m as slope (t53), and the
    // gate sits on that run: the bar follows the ramp height at gateY (no cross slope).
    const onSlope = r.dir === "baja";
    const midX = (r.gateX0 + r.gateX1) / 2;
    const gz = r.gateY > PD ? r.zFace : onSlope ? parkRampZ(l, midX, r.gateY) : l.z;
    const dys = onSlope ? [0] : [-0.15, 0, 0.15];
    for (const dy of dys) {
      const yy = Math.min(r.y1, r.gateY + dy);
      for (const x of [r.gateX0 + 0.01, midX, r.gateX1 - 0.01]) {
        checks++;
        const zz = r.gateY > PD ? rearGround(x, r.gateY) : parkRampZ(l, Math.min(r.x1 - 0.01, Math.max(r.x0 + 0.01, x)), yy);
        if (zz === null || gz === null || Math.abs(zz - gz) > 1e-9) fail(`${l.id}: el piso no está a nivel en la línea del portón (x ${x.toFixed(2)}, y ${yy.toFixed(2)}: ${zz})`);
      }
    }
    // vado: level against the wall across the opening, at the asphalt on the curb line, at the
    // sidewalk on the wing ends; continuous with the ramp end
    {
      const [w0, w1] = apronWings(l.id as "S1" | "S2" | "S3");
      const sw = (x: number) => streetZ(x) + SIDEWALK_RISE;
      const pts: Array<[number, number, number, string]> = [
        [r.gx0 + 0.01, APRON_Y0 + 1e-6, r.zFace, "pie del muro (jamba 0)"],
        [r.gx1 - 0.01, APRON_Y0 + 1e-6, r.zFace, "pie del muro (jamba 1)"],
        [(r.gx0 + r.gx1) / 2, APRON_Y1 - 1e-6, streetZ((r.gx0 + r.gx1) / 2) + ASPHALT_RISE, "línea de bordillo"],
        [r.gx0 - w0 + 1e-6, APRON_Y0 + 0.5, sw(r.gx0 - w0), "extremo del ala 0"],
        [r.gx1 + w1 - 1e-6, APRON_Y0 + 0.5, sw(r.gx1 + w1), "extremo del ala 1"],
      ];
      for (const [x, y, want, what] of pts) {
        checks++;
        const got = apronZ(x, y);
        if (got === null || Math.abs(got - want) > 2e-3) fail(`${l.id}: vado no empalma en ${what} (${got?.toFixed(3)} ≠ ${want.toFixed(3)})`);
      }
    }
    lines.push(`${l.id} rampa ${r.dir} desde la calle, ${r.run.toFixed(2)} m, ancho puerta ${(r.gx1 - r.gx0).toFixed(2)} m: piso ${l.z.toFixed(2)} → cara a la calle ${r.zFace.toFixed(2)} (calle ${r.zJamb0.toFixed(2)} / ${r.zJamb1.toFixed(2)} en las jambas, absorbida en el vado); a nivel de lado a lado (0.00 cm); descanso plano ${(r.yLand - r.y0).toFixed(2)} m desde el piso + curvas verticales de ${r.lc.toFixed(2)} m; pendiente constante ${(Math.abs(r.grade) * 100).toFixed(1)} % (media ${((Math.abs(r.zFace - l.z) / r.run) * 100).toFixed(1)} %), máx medida ${(maxSlope * 100).toFixed(1)} %`);
  }
  // headroom under the ramp of the level above: walk barrier where it is below MIN_HEADROOM
  for (const l of LEVELS) {
    const h = minHeadroom(l);
    if (h === null) continue;
    const lo = lowHeadroom(l);
    checks++;
    if (h < MIN_HEADROOM && !lo.length) fail(`${l.id}: altura libre ${h.toFixed(2)} m bajo la rampa de arriba sin barrera`);
    lines.push(`${l.id}: altura libre mínima bajo la rampa del nivel de arriba ${h.toFixed(2)} m (zona < ${MIN_HEADROOM} m cerrada al recorrido: ${lo.map((q) => q.map((v) => v.toFixed(2)).join(" ")).join("; ") || "—"})`);
  }
  // walk: from the rear street through each opening, along its ramp, into the level and back
  const N1ground = (x: number, y: number) => (y >= PD - 0.02 ? streetZ(Math.min(PW, Math.max(0, x))) : 0);
  const cols = Object.fromEntries(LEVELS.map((l) => [l.id, makeCollider(levelCollision(l))]));
  // the vehicle gates start open (doors.ts), as in the app
  for (const c of Object.values(cols)) c.setOpen(GATES_OPEN);
  const walkSim = (x0: number, y0: number, dy: number, steps: number) => {
    let x = x0;
    let y = y0;
    let level: string = "N1";
    let maxJump = 0;
    let prev = N1ground(x, y);
    const seen = new Set<string>();
    for (let i = 0; i < steps; i++) {
      const lv = LEVELS.find((q) => q.id === level);
      const ground = (px: number, py: number) => (lv ? levelGround(lv, px, py) : N1ground(px, py));
      const c = lv ? cols[lv.id] : collider;
      const n = c.move(x, y, 0, dy, (px, py) => ground(px, py) + 0.4);
      x = n.x;
      y = n.y;
      level = nextWalkLevel(level as "N1", x, y, prev < -0.3);
      const lv2 = LEVELS.find((q) => q.id === level);
      const g = lv2 ? levelGround(lv2, x, y) : N1ground(x, y);
      maxJump = Math.max(maxJump, Math.abs(g - prev));
      prev = g;
      seen.add(level);
    }
    return { x, y, level, ground: prev, maxJump, seen };
  };
  for (const l of LEVELS) {
    const mx = (l.ramp.gx0 + l.ramp.gx1) / 2;
    const inn = walkSim(mx, PD + 4, -0.15, 70);
    checks++;
    if (inn.level !== l.id || inn.y > l.ramp.y0 - 1 || Math.abs(inn.ground - l.z) > 1e-9) fail(`${l.id}: el recorrido desde la calle no llega al nivel (${inn.level} y=${inn.y.toFixed(2)} piso ${inn.ground.toFixed(2)})`);
    checks++;
    if (inn.maxJump > 0.07) fail(`${l.id}: salto de ${inn.maxJump.toFixed(3)} m en la rampa`);
    // and back out to the street
    let x = inn.x;
    let y = inn.y;
    let level: string = l.id;
    for (let i = 0; i < 70; i++) {
      const lv = LEVELS.find((q) => q.id === level);
      const c = lv ? cols[lv.id] : collider;
      const n = c.move(x, y, 0, 0.15, (px, py) => (lv ? levelGround(lv, px, py) : N1ground(px, py)) + 0.4);
      x = n.x;
      y = n.y;
      level = nextWalkLevel(level as "N1", x, y, N1ground(x, PD + 0.1) < -0.3);
    }
    checks++;
    if (level !== "N1" || y < PD + 1) fail(`${l.id}: no se puede salir a la calle (${level} y=${y.toFixed(2)})`);
    lines.push(`${l.id}: recorrido calle → rampa → ${l.label} ${l.z.toFixed(2)} y regreso, salto máx ${inn.maxJump.toFixed(3)} m por paso de 0,15 m`);
    // inside the level the walker cannot leave through the face except by its own opening
    for (const other of LEVELS) {
      if (other.id === l.id) continue;
      const ox = (other.ramp.gx0 + other.ramp.gx1) / 2;
      let px = ox;
      let py = 37;
      for (let i = 0; i < 70; i++) {
        const n = cols[l.id].move(px, py, 0, 0.15, (qx, qy) => levelGround(l, qx, qy) + 0.4);
        px = n.x;
        py = n.y;
      }
      checks++;
      if (py > PD - 0.1) fail(`${l.id}: el muro posterior deja salir por la puerta de ${other.id}`);
    }
  }
  // street walls between the openings stay closed from the street
  for (const x of [13, 24]) {
    const out = walkSim(x, PD + 3, -0.15, 50);
    checks++;
    if (out.y < PD) fail(`posterior: desde la calle se entra por el muro en x ${x}`);
  }
  // columns, walls, the lift fronts and the stair flights block the walk on every level
  for (const l of LEVELS) {
    const c = cols[l.id];
    const g = (x: number, y: number) => levelGround(l, x, y) + 0.4;
    for (const col of l.columns.filter((q) => q[1] > 1 && q[3] < PD - 1).slice(0, 12)) {
      const cy = (col[1] + col[3]) / 2;
      const n = c.move(col[0] - 0.6, cy, 1.4, 0, g);
      checks++;
      if (n.x > col[0] - 0.2) fail(`${l.id}: se atraviesa la columna en ${col[0].toFixed(2)},${cy.toFixed(2)}`);
    }
    // (the lift fronts are walker barriers now: see "escaleras y ascensores" below)
    checks++;
    if (!levelBarriers(l).length) fail(`${l.id}: sin barreras`);
  }
  // basement doors: same system (E, 0.6 s), closed at load, block closed and pass open
  const want: Record<string, number> = { "S1:fire": 2, "S1:tech": 2, "S2:fire": 2, "S3:fire": 2, "S1:gate": 1, "S2:gate": 1, "S3:gate": 1 };
  const got: Record<string, number> = {};
  for (const d of PARKING_DOORS) got[`${d.id.slice(0, 2)}:${d.kind}`] = (got[`${d.id.slice(0, 2)}:${d.kind}`] ?? 0) + 1;
  checks++;
  if (JSON.stringify(Object.entries(got).sort()) !== JSON.stringify(Object.entries(want).sort())) fail(`puertas de sótano ${JSON.stringify(got)}, esperadas ${JSON.stringify(want)}`);
  const stP = new DoorState(PARKING_DOORS);
  checks++;
  if (stP.openIds().some((id) => !id.endsWith("-gate"))) fail("una puerta de sótano no arranca cerrada");
  // (t47) vehicle gates: open at load, E closes in GATE_SECONDS, blocked until fully open again
  checks++;
  if (["S1-gate", "S2-gate", "S3-gate"].some((id) => !stP.isOpen(id))) fail("portón vehicular: no arranca abierto");
  stP.toggle("S2-gate");
  stP.update(1.0);
  checks++;
  if (stP.isOpen("S2-gate") || stP.amount("S2-gate") <= 0 || stP.amount("S2-gate") >= 1) fail("portón vehicular: el cierre no es progresivo");
  stP.update(GATE_SECONDS);
  stP.toggle("S2-gate");
  stP.update(GATE_SECONDS * 0.9);
  checks++;
  if (stP.isOpen("S2-gate")) fail("portón vehicular: deja pasar antes de abrir del todo");
  stP.update(GATE_SECONDS * 0.2);
  checks++;
  if (!stP.isOpen("S2-gate")) fail("portón vehicular: no termina de abrir");
  for (const l of LEVELS) {
    const r = l.ramp;
    // the closed gate spans wall to wall: a walker at either jamb cannot squeeze past
    const c = cols[l.id];
    c.setOpen([]);
    for (const x of [r.gateX0 + 0.3, (r.gateX0 + r.gateX1) / 2, r.gateX1 - 0.3]) {
      const m = c.move(x, r.gateY - 0.8, 0, 1.6, () => l.z);
      checks++;
      if (m.y > r.gateY) fail(`portón ${l.id} cerrado: se pasa en x ${x.toFixed(2)}`);
    }
    const inWall = (px: number) => l.walls.some((w) => {
      const xs = w.map((p) => p[0]);
      const ys = w.map((p) => p[1]);
      return px >= Math.min(...xs) - 0.02 && px <= Math.max(...xs) + 0.02 && r.gateY >= Math.min(...ys) && r.gateY <= Math.max(...ys);
    });
    checks++;
    // Every gate, S3 included, sits wall to wall at the start of the ramp corridor (S1/S2 style).
    if (!inWall(r.gateX0 - 0.05) || !inWall(r.gateX1 + 0.05)) fail(`portón ${l.id}: no queda entre muros (${r.gateX0.toFixed(3)}–${r.gateX1.toFixed(3)} en y ${r.gateY.toFixed(3)})`);
    lines.push(`portón ${l.id}: enrollable de acero ${(r.gateX1 - r.gateX0).toFixed(2)} m de muro a muro en y ${r.gateY.toFixed(3)}, abierto al cargar, E en ${GATE_SECONDS} s, cerrado bloquea`);
  }
  for (const d of PARKING_DOORS) {
    const l = LEVELS.find((q) => d.id.startsWith(q.id))!;
    const c = cols[l.id];
    const g = () => l.z + 0.4;
    for (const leaf of d.leaves) {
      const cx = (leaf.rect.x0 + leaf.rect.x1) / 2;
      const cy = (leaf.rect.y0 + leaf.rect.y1) / 2;
      const [dx, dy] = leaf.rect.x1 - leaf.rect.x0 < leaf.rect.y1 - leaf.rect.y0 ? [1, 0] : [0, 1];
      // from the public (west) side into the room / stair
      c.setOpen([]);
      const a = c.move(cx - dx * 0.7, cy - dy * 0.7, dx * 1.4, dy * 1.4, g);
      checks++;
      if ((a.x - cx) * dx + (a.y - cy) * dy > 0.1) fail(`puerta ${d.id}/${leaf.id} cerrada no bloquea`);
      c.setOpen([d.id]);
      const b = c.move(cx - dx * 0.7, cy - dy * 0.7, dx * 1.4, dy * 1.4, g);
      checks++;
      if ((b.x - cx) * dx + (b.y - cy) * dy < 0.1) fail(`puerta ${d.id}/${leaf.id} abierta no deja pasar`);
      c.setOpen([]);
    }
    checks++;
    if (pickDoor(d.center[0] - 1.0, d.center[1], null, () => true, PARKING_DOORS.filter((q) => q.id.startsWith(l.id))) !== d.id) fail(`E no encuentra la puerta ${d.id} a 1 m`);
  }
  // scene: the openings lead into the levels (no dark void boxes), basements built and routed
  const scnS = sceneSource();
  {
    // (t46) plain rectangular street openings (Andrea): no housing / posts / bar / hazard strip at
    // the DWG door line, no protruding lintel, head and sill pieces not overlapping the sides
    const pksS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/sotanos/parkingScene.ts"), "utf8");
    checks++;
    if (/door:parkHousing|door:hazard/.test(pksS) || /put\("concrete", box\(g\.x0 - 0\.12/.test(scnS) || /wallPiece\(g\.x0 - 0\.08/.test(scnS))
      fail("posterior: siguen cajas/dinteles sobre los vanos vehiculares (deben ser vanos limpios)");
    // (t46) every column standing over a ramp goes down to the ramp surface (no floating base)
    for (const l of LEVELS) {
      const r = l.ramp;
      for (const c of l.columns) {
        const over = c[2] > r.x0 + 0.01 && c[0] < r.x1 - 0.01 && c[3] > r.y0 + 0.01;
        if (!over) continue;
        const t = Math.max(0, (c[3] - r.y0) / (r.y1 - r.y0));
        const zr = l.z + (Math.min(r.zJamb0, r.zJamb1) - l.z) * t;
        checks++;
        if (zr < l.z - 0.01 && !/put\("cols:parkCol", warpedSolid\(\[c\[0\], c\[2\]\], cys/.test(pksS)) fail(`${l.id}: columna ${c.join(",")} flota sobre la rampa`);
        if (zr < l.z - 0.01) lines.push(`columna ${l.id} (${c[0].toFixed(2)}–${c[2].toFixed(2)}, ${c[1].toFixed(2)}–${c[3].toFixed(2)}) sobre la rampa: baja hasta la rampa siguiendo la pendiente (hasta ${(l.z - zr).toFixed(2)} m bajo el piso)`);
      }
    }
    // (t48) depth: near plane 0.10, coplanar materials in fixed polygonOffset layers (main.ts),
    // zscan hook + scripts/zscan.mjs (headless: 0 visible coplanar overlaps)
    const mainS = appSource();
    checks++;
    // (t63) far 1000 for the Cocorná mountains (≈390 m); the near plane 0.10 is what keeps the depth precision
    if (!/PerspectiveCamera\(48, window\.innerWidth \/ window\.innerHeight, 0\.1, (400|1000)\)/.test(mainS) || !/const Z_LAYERS/.test(mainS) || !/zscan: \(minArea/.test(mainS))
      fail("z-fighting: falta el plano cercano 0.10, las capas de profundidad o el escaneo zscan");
  }
  checks++;
  if (/put\("dark", box\(g\.x0/.test(scnS) || !/buildParking\(put/.test(scnS)) fail("posterior: los vanos siguen tapados con cajas oscuras o no se construyen los sótanos");
  checks++;
  if (GATE_HEAD.S1 !== -0.45 || GATE_HEAD.S2 !== -3.35 || GATE_HEAD.S3 !== -3.5) fail(`dinteles de las puertas ${JSON.stringify(GATE_HEAD)}`);
  void CORE;
  for (const s of lines) console.log(`sótanos: ${s}`);
  console.log(`sótanos: parqueaderos S1 ${STALL_COUNTS.S1} · S2 ${STALL_COUNTS.S2} · S3 ${STALL_COUNTS.S3} = ${STALL_COUNTS.S1 + STALL_COUNTS.S2 + STALL_COUNTS.S3} (+ 2 zonas de motos por nivel); puertas ${PARKING_DOORS.length} con el mismo sistema`);
  void (null as unknown as Rect4);
}

// ------------------------------------------------------------------ escaleras y ascensores (src/vertical.ts)
{
  const lines: string[] = [];
  const cols = Object.fromEntries([...LEVELS.map((l) => [l.id, makeCollider(levelCollision(l))]), ...TOWER_IDS.map((id) => [id, makeCollider(towerCollision(id))])]) as Record<Exclude<FloorId, "N1">, ReturnType<typeof makeCollider>>;
  for (const c of Object.values(cols)) c.setOpen(GATES_OPEN);
  const open = new Set<string>();
  const lifts = LIFT_CARS.map((c) => new LiftSim(c, "N1"));
  const env: WalkerEnv = {
    n1: collider,
    levels: cols,
    n1Ground: (x, y) => (y > PD ? streetZ(Math.min(PW, Math.max(0, x))) : 0),
    levelGround: (l, x, y) => (isTower(l) ? FLOOR_Z[l] : levelGround(LEVELS.find((q) => q.id === l)!, x, y)),
    nextLevel: (l, x, y, h) => (isTower(l) ? l : nextWalkLevel(l, x, y, h < -0.3)),
    doorOpen: (id) => open.has(id),
    lifts,
  };
  const setDoors = () => {
    collider.setOpen(open);
    for (const c of Object.values(cols)) c.setOpen(open);
  };
  // the DWG nosings: 8 lines 0.30 m apart (7 treads per flight), 16 risers per 3.00 m storey
  for (const c of STAIR_CORES) {
    const T = (c.n7 - c.n0) / 7;
    checks++;
    if (Math.abs(T - 0.3) > 0.003) fail(`${c.name}: huella ${T.toFixed(3)} ≠ 0,30 del DWG`);
    checks++;
    if (Math.abs(RISER * 16 - FLOOR_TO_FLOOR) > 1e-9) fail(`${c.name}: 16 contrahuellas no suman ${FLOOR_TO_FLOOR}`);
    // stair profile along the walking line: no step larger than one riser, 16 risers per storey
    for (const base of [-9, -6, -3]) {
      const path: Array<[number, number]> = [];
      for (let x = c.n0 - 0.3; x <= c.x1 - 0.2; x += 0.02) path.push([x, (c.y0 + c.yd) / 2]);
      for (let x = c.x1 - 0.2; x >= c.n0 - 0.3; x -= 0.02) path.push([x, (c.yd + c.y1) / 2]);
      let h = base;
      let maxStep = 0;
      let rises = 0;
      for (const [x, y] of path) {
        const s = stairSurfaces(c, x, y);
        const g = s.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a));
        const dh = g - h;
        if (Math.abs(dh) > 1e-9) rises++;
        maxStep = Math.max(maxStep, Math.abs(dh));
        h = g;
      }
      checks++;
      if (maxStep > RISER + 1e-9) fail(`${c.name}: salto de ${maxStep.toFixed(3)} m en el tramo desde ${base}`);
      checks++;
      if (Math.abs(h - (base + 3)) > 1e-9 || rises !== 16) fail(`${c.name}: el tramo desde ${base} llega a ${h} con ${rises} contrahuellas (esperado ${base + 3}, 16)`);
    }
  }
  // the core-stair walls of the sheets on every basement (same as the N1 DWG walls)
  const n1Walls = (geom as { walls: number[][][] }).walls.map((w) => [Math.min(...w.map((p) => p[0])), Math.min(...w.map((p) => p[1])), Math.max(...w.map((p) => p[0])), Math.max(...w.map((p) => p[1]))]);
  for (const r of CORE_STAIR_WALLS) {
    checks++;
    if (!n1Walls.some((q) => q.every((v, i) => Math.abs(v - r[i]) < 0.002))) fail(`muro del núcleo de escalera ${r} no coincide con N1 (DWG)`);
    for (const l of LEVELS) {
      checks++;
      if (!l.sheetWalls.some((w) => Math.abs(w[0][0] - r[0]) < 1e-9 && Math.abs(w[0][1] - r[1]) < 1e-9)) fail(`${l.id}: falta el muro del núcleo ${r}`);
    }
  }
  // walk both stairs from the plazoleta down to S3 and back up (doors open), like the keys do
  const goTo = (st: WalkerState, x: number, y: number, track: number[], onStep?: () => void) => {
    for (let i = 0; i < 400; i++) {
      const dx = x - st.x;
      const dy = y - st.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.05) return true;
      const k = Math.min(0.15, d) / d;
      const h0 = st.h;
      walkMove(env, st, dx * k, dy * k);
      track.push(Math.abs(st.h - h0));
      onStep?.();
    }
    return false;
  };
  for (const c of STAIR_CORES) {
    for (const f of FLOORS) open.add(c.doorId[f.id]);
    setDoors();
    const yA = (c.y0 + c.yd) / 2 + 0.05;
    const yB = (c.yd + c.y1) / 2 + 0.05;
    const xl = c.x0 + 0.33; // N1 landing of lane A (before N1 -> Piso 2) / basement landings
    const xr = c.x1 - 0.45;
    const st: WalkerState = { x: c.x0 - 0.9, y: (c.gapN1[0] + c.gapN1[1]) / 2, h: 0, level: "N1" };
    const track: number[] = [];
    let ok = goTo(st, xl, yA, track);
    for (let k = 0; k < 3 && ok; k++) ok = goTo(st, xl, yB, track) && goTo(st, xr, yB, track) && goTo(st, xr, yA, track) && goTo(st, xl, yA, track);
    checks++;
    if (!ok || st.level !== "S3" || Math.abs(st.h + 9) > 1e-9) fail(`${c.name}: no baja de la plazoleta a S3 (${st.level} ${st.h.toFixed(2)})`);
    ok = goTo(st, c.x0 - 0.9, (c.gapB[0] + c.gapB[1]) / 2, track);
    checks++;
    if (!ok || st.level !== "S3" || Math.abs(st.h + 9) > 1e-9) fail(`${c.name}: no sale por la puerta de S3`);
    ok = goTo(st, xl, yA, track);
    for (let k = 0; k < 3 && ok; k++) ok = goTo(st, xr, yA, track) && goTo(st, xr, yB, track) && goTo(st, xl, yB, track) && goTo(st, xl, yA, track);
    checks++;
    if (!ok || st.level !== "N1" || Math.abs(st.h) > 1e-9) fail(`${c.name}: no sube de S3 a la plazoleta (${st.level} ${st.h.toFixed(2)})`);
    const maxJump = Math.max(...track);
    checks++;
    if (maxJump > RISER + 1e-9) fail(`${c.name}: salto de ${maxJump.toFixed(3)} m al caminar`);
    // the tower: N1 → piso 7 on foot (N1 → P2 one U turn, 16 risers per tower storey), out onto
    // the corridor of P2 and P7 and back down; headroom sampled at every walker position
    const upTrack: number[] = [];
    let walkHead = Infinity;
    const go = (x: number, y: number) =>
      goTo(st, x, y, upTrack, () => {
        const k = coreAt(st.x, st.y);
        if (k) walkHead = Math.min(walkHead, stairHeadroom(k, st.x, st.y, st.h));
      });
    const xlT = c.n0 - 0.4; // Piso 2+ landings (lane A door side)
    const xN1 = n1p2Start(c) - 0.3; // N1 landing of lane A, before the first riser
    const xP2 = n1p2Top(c) - 0.08; // Piso 2 floor of lane B, past the top riser
    const yExit = c.kind === "emergency" ? (c.gapT[0] + c.gapT[1]) / 2 : (c.y0 + c.yd) / 2;
    ok = go(xN1, yA) && go(xr, yA) && go(xr, yB) && go(xP2, yB) && go(xP2, yA) && go(xlT, yA);
    checks++;
    if (!ok || st.level !== "P2" || Math.abs(st.h - FLOOR_Z.P2) > 1e-9) fail(`${c.name}: no sube de N1 al piso 2 (${st.level} ${st.h.toFixed(2)})`);
    ok = go(c.x0 + 0.35, yExit) && go(c.x0 - 0.9, yExit);
    checks++;
    if (!ok || st.level !== "P2" || Math.abs(st.h - FLOOR_Z.P2) > 1e-9) fail(`${c.name}: no sale al corredor del piso 2 (${st.x.toFixed(2)}, ${st.level} ${st.h.toFixed(2)})`);
    ok = go(c.x0 + 0.35, yExit) && go(xP2, yExit) && go(xP2, yA) && go(xlT, yA);
    for (let k = 0; k < TOWER_IDS.length - 1 && ok; k++) ok = go(xr, yA) && go(xr, yB) && go(xlT, yB) && go(xlT, yA);
    checks++;
    if (!ok || st.level !== "P7" || Math.abs(st.h - FLOOR_Z.P7) > 1e-9) fail(`${c.name}: no sube de N1 al piso 7 (${st.level} ${st.h.toFixed(2)})`);
    ok = goTo(st, c.x0 - 0.9, (c.gapT[0] + c.gapT[1]) / 2, upTrack);
    checks++;
    if (!ok || st.level !== "P7" || Math.abs(st.h - FLOOR_Z.P7) > 1e-9) fail(`${c.name}: no sale al corredor del piso 7 (${st.x.toFixed(2)}, ${st.level} ${st.h.toFixed(2)})`);
    ok = goTo(st, xlT, yA, upTrack);
    goTo(st, xlT, yB, upTrack); // the chain at the top: no flight above piso 7
    checks++;
    if (st.h !== FLOOR_Z.P7) fail(`${c.name}: se sube por encima del piso 7`);
    ok = goTo(st, xlT, yA, upTrack);
    for (let k = 0; k < TOWER_IDS.length - 1 && ok; k++) ok = go(xlT, yB) && go(xr, yB) && go(xr, yA) && go(xlT, yA);
    ok = ok && go(xP2, yA) && go(xP2, yB) && go(xr, yB) && go(xr, yA) && go(xN1, yA);
    checks++;
    if (!ok || st.level !== "N1" || Math.abs(st.h) > 1e-9) fail(`${c.name}: no baja del piso 7 a N1 (${st.level} ${st.h.toFixed(2)})`);
    checks++;
    if (walkHead < HEADROOM_MIN) fail(`${c.name}: al caminar la escalera la altura libre baja a ${walkHead.toFixed(2)} m (mín. ${HEADROOM_MIN})`);
    const upJump = Math.max(...upTrack);
    checks++;
    if (upJump > Math.max(riserOf(0), riserOf(FLOOR_Z.P2)) + 1e-9) fail(`${c.name}: salto de ${upJump.toFixed(3)} m en la torre`);
    // N1 -> Piso 2: 23 risers between 0.17 and 0.18 (sección BB', arquitecta 4-dic-2026)
    {
      const ks = new Set<number>();
      for (let x = c.x0 + 0.02; x < c.x1 - 0.02; x += 0.02)
        for (const y of [(c.y0 + c.yd) / 2, (c.yd + c.y1) / 2]) for (const sv of stairSurfaces(c, x, y)) if (sv > 1e-6 && sv < FLOOR_Z.P2 + 1e-6) ks.add(Math.round(sv / riserOf(0)));
      checks++;
      if (ks.size !== 23 || riserOf(0) < 0.17 || riserOf(0) > 0.185) fail(`${c.name}: N1 → piso 2 con ${ks.size} contrahuellas de ${riserOf(0).toFixed(4)} (sección: 23 de ≈ 0,18)`);
    }
    // each door, closed, keeps the walker out of the well (tower floors: open vano, no leaf in the DWG)
    for (const f of FLOORS.filter((q) => !isTower(q.id))) {
      open.clear();
      setDoors();
      const gap = f.id === "N1" ? c.gapN1 : c.gapB;
      const s2: WalkerState = { x: c.x0 - 0.9, y: (gap[0] + gap[1]) / 2, h: f.z, level: f.id };
      goTo(s2, c.x0 + 0.6, s2.y, []);
      checks++;
      if (s2.x > c.x0 - 0.1) fail(`${c.name}: la puerta cerrada de ${f.id} no bloquea`);
    }
    lines.push(`${c.name} (${c.kind === "emergency" ? "a la entrada de los baños" : "junto a los ascensores"}): plazoleta → S1 → S2 → S3 y regreso a pie, 3 × 16 contrahuellas de ${RISER.toFixed(4)} m, huella ${((c.n7 - c.n0) / 7).toFixed(3)} m, salto máx ${maxJump.toFixed(4)} m; puertas cerradas bloquean; N1 → piso 7 y regreso (N1→P2 23 × ${riserOf(0).toFixed(4)} en una U: 11 + 10 huellas de 0,227 / 0,21, descanso N+2,19 y llegada exacta a n0, altura libre caminando ≥ ${walkHead.toFixed(2)} m; ${c.kind === "emergency" ? "sale al corredor del P2 por la puerta cortafuego" : "sale al corredor del P2 a campo abierto (sin puerta ni muro)"}; pisos 16 × ${riserOf(FLOOR_Z.P2).toFixed(4)} m), sale al corredor del P7, cadena arriba`);
    open.clear();
    setDoors();
  }
  checks++;
  if (coreAt(13, 29) === null || levelOfHeight(-4.5) !== "S1" || levelOfHeight(-1.5) !== "N1") fail("núcleos / niveles por altura");
  // lifts: every stop exact, smooth (≤ speed, ≤ accel), doors open on arrival
  for (const target of ["S3", "S1", "S2", "N1", "P7", "P3", "S3"] as FloorId[]) {
    const L = new LiftSim(LIFT_CARS[0], "N1");
    if (target === "N1") L.z = FLOOR_Z.S3;
    L.press(target);
    let t = 0;
    let vmax = 0;
    let amax = 0;
    let v0 = 0;
    while ((L.at() !== target || L.state !== "open") && t < 60) {
      L.step(0.02);
      t += 0.02;
      vmax = Math.max(vmax, L.v);
      // (the levelling stop from the 6 cm/s creep speed to 0 is not counted)
      if (L.state === "moving") amax = Math.max(amax, Math.abs(L.v - v0) / 0.02);
      v0 = L.v;
    }
    checks++;
    if (L.at() !== target || L.z !== FLOOR_Z[target] || L.door !== 1) fail(`ascensor: no para en ${target} (z ${L.z}, puerta ${L.door})`);
    checks++;
    if (vmax > LIFT_SPEED + 1e-9 || amax > LIFT_ACCEL * 1.01 + 1e-9) fail(`ascensor: velocidad ${vmax} / aceleración ${amax}`);
  }
  // ride: call at N1, walk in, press S3, ride down, walk out at S3; closed landing doors block on every level
  {
    const L = lifts[0];
    const c = L.car;
    const st: WalkerState = { x: c.cx, y: 31.4, h: 0, level: "N1" };
    const tick = (s: number) => {
      for (let t = 0; t < s; t += 0.05) {
        L.hold = Math.abs(st.x - c.cx) < 0.6 && st.y > c.y1 - 0.3 && st.y < 30.65;
        for (const q of lifts) q.step(0.05);
        walkMove(env, st, 0, 0);
        if (env.lifts.some((q) => st.x > q.car.x0 && st.x < q.car.x1 && st.y > q.car.y0 && st.y < 30.279)) {
          st.h = groundOf(env, st.level, st.x, st.y, st.h);
          st.level = levelOfHeight(st.h);
        }
      }
    };
    for (const f of FLOORS) {
      const s2: WalkerState = { x: c.cx, y: 31.4, h: f.z, level: f.id };
      goTo(s2, c.cx, 29.0, []);
      checks++;
      if (s2.y < 30.279 && !(L.at() === f.id && L.door > 0.85)) fail(`ascensor: se entra al foso en ${f.id} con la puerta cerrada`);
    }
    L.press("N1");
    tick(3);
    goTo(st, c.cx, 29.0, []);
    checks++;
    if (st.y > 29.2) fail("ascensor: no se entra a la cabina abierta en N1");
    L.press("S3");
    let hmax = 0;
    for (let t = 0; t < 20; t += 0.5) {
      const h0 = st.h;
      tick(0.5);
      hmax = Math.max(hmax, Math.abs(st.h - h0));
    }
    checks++;
    if (st.level !== "S3" || st.h !== -9 || L.at() !== "S3") fail(`ascensor: el viaje a S3 deja al caminante en ${st.level} ${st.h}`);
    L.open(); // E / ◀▶ inside the car
    tick(2);
    goTo(st, c.cx, 31.6, []);
    checks++;
    if (st.y < 31.5 || st.level !== "S3" || st.h !== -9) fail(`ascensor: no se sale en S3 (${st.y.toFixed(2)}, ${st.level}, ${st.h})`);
    tick(10);
    goTo(st, c.cx, 29.0, []);
    checks++;
    if (st.y < 30.279) fail("ascensor: con la cabina cerrada se entra al foso en S3");
    lines.push(`ascensores ${LIFT_CARS.map((q) => q.id).join(" y ")}: paradas ${FLOORS.map((f) => f.label).join(" · ")} , ${LIFT_SPEED} m/s, ${LIFT_ACCEL} m/s², puertas 2 × 0,46 m; viaje N1 → S3 con el caminante adentro; puertas de piso cerradas bloquean el foso en los ${FLOORS.length} niveles`);
  }
  // scene: N1 plate open over the wells and shafts; S3 floor under the stairs; no static landing leaves
  const scn = sceneSource();
  const pks = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/sotanos/parkingScene.ts"), "utf8");
  // ---------------------------------------------------------------- t45 (owner review, 3-dic-2026)
  {
    const rearSrc = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/circulacion/liftScene.ts"), "utf8");
    // 1. open well: no wall between the flights, no paving/plate over the wells, headroom
    checks++;
    if (/stair:parkWall", box\(c\.n0/.test(pks) || /put\("stucco", box\(n\[0\], -0\.25, s\.divider/.test(scn) || !/stairEye\(put, box, c, z/.test(pks) || !/n1ToP2\(put, core/.test(scn))
      fail("escaleras: muro divisorio entre tramos (debe ser ojo abierto con baranda)");
    checks++;
    if (!/STAIR_CORES\.map\(\(c\) => \(c\.id === "core" \? \[c\.n0, c\.y0 - 0\.03, c\.x1 \+ 0\.03, c\.y1 \+ 0\.03\] : \[c\.n0, c\.y0, c\.x1, c\.y1\]\)\)/.test(scn) || !/rectMinusHoles\(\[x0, y0, x1, y1\], N1_FLOOR_HOLES\)/.test(scn) || /put\("stone", box\(-0\.02, -0\.06, -0\.02, ENTRY\.x0/.test(scn))
      fail("escaleras: el piso N1 (adoquín/piedra) tapa el pozo de las escaleras o de los ascensores");
    checks++;
    if (!/holes: Rect4\[\] = l\.id === "S3" \? \[CORE\.lifts\] : \[CORE\.stair, CORE\.lifts, CORE\.east\]/.test(pks) || !/slab\(ring, \[grow\(CORE\.stair, 0\.03\), CORE\.lifts, grow\(CORE\.east, 0\.01\)\]/.test(pks))
      fail("escaleras: losas de S1/S2 o cielo de S1 sin el vano de las escaleras");
    // headroom (Luisa 4-dic-2026: ≥ 2.10 m over every nosing and landing, both stairs, every storey):
    // the whole well sampled every 2 cm, every walkable surface, the slab / flight above 0.32 deep;
    // the eye (1.65) never reaches a ceiling; the top storey under the roof slab
    let minHead = Infinity;
    let minHeadN1P2 = Infinity;
    let at = "";
    for (const c of STAIR_CORES) {
      for (let x = c.x0 + 0.01; x < c.x1; x += 0.02)
        for (const y of [c.y0 + 0.05, (c.y0 + c.yd) / 2, c.yd - 0.06, c.yd + 0.06, (c.yd + c.y1) / 2, c.y1 - 0.05]) {
          for (const h of stairSurfaces(c, x, y)) {
            let hd = stairHeadroom(c, x, y, h);
            if (!Number.isFinite(hd)) hd = ROOF_Z - TOWER_SLAB - h;
            if (h > -1e-6 && h < FLOOR_Z.P2 - 1e-6) minHeadN1P2 = Math.min(minHeadN1P2, hd);
            if (hd < minHead) {
              minHead = hd;
              at = `${c.id} x ${x.toFixed(2)} y ${y.toFixed(2)} h ${h.toFixed(2)}`;
            }
          }
        }
    }
    checks++;
    if (minHead < HEADROOM_MIN) fail(`escaleras: altura libre ${minHead.toFixed(2)} m (< ${HEADROOM_MIN}) en ${at}`);
    checks++;
    if (minHeadN1P2 < HEADROOM_MIN) fail(`escaleras N1 → piso 2: altura libre ${minHeadN1P2.toFixed(2)} m`);
    checks++;
    if (minHead < 1.65 + 0.3) fail("escaleras: la cámara (ojo 1.65) atraviesa una losa");
    // no slit in the Piso 2 plate around the stair: the hole edge of lane B on the flight edge and
    // the top riser on the slab edge; the wells end on the plate (nothing to fall through at x ≤ n0)
    {
      const est = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/nivel1/estructura.ts"), "utf8");
      checks++;
      if (!/h\.moveTo\(c\.n0, -c\.y0\);/.test(est) || !/h\.lineTo\(c\.n0, -c\.y1\);/.test(est) || /n1p2Top|N1_P2_LANDING/.test(est.slice(est.indexOf("(torre) the two stairs"), est.indexOf("(torre) the two stairs") + 700))) fail("escaleras N1 → piso 2: rendija entre la losa del piso 2 y el último tramo");
      for (const c of STAIR_CORES) {
        // every point of the well at the floor heights of N1 / P2 is floor or stair (no hole to the level below)
        for (let x = c.x0 + 0.02; x < c.n0; x += 0.02)
          for (let y = c.y0 + 0.02; y < c.y1; y += 0.1) {
            const ss = stairSurfaces(c, x, y);
            checks++;
            if (!ss.some((v) => v > FLOOR_Z.P2 - 0.6 && v < FLOOR_Z.P2 + 1e-6)) fail(`escaleras ${c.id}: hueco en el piso 2 junto a la escalera (${x.toFixed(2)}, ${y.toFixed(2)})`);
            checks++;
            if (!ss.some((v) => v > -1e-6 && v < 0.6)) fail(`escaleras ${c.id}: hueco en N1 junto a la escalera (${x.toFixed(2)}, ${y.toFixed(2)})`);
          }
      }
    }
    lines.push(`ojo de escalera abierto (sin muro divisorio, baranda a ambos lados), losas y piso N1 abiertos sobre los dos pozos; altura libre mínima ${minHead.toFixed(2)} m sobre huellas y descansos (≥ ${HEADROOM_MIN}, ambas escaleras, N1 → piso 2: ${minHeadN1P2.toFixed(2)} m); la cámara no atraviesa losas; sin huecos en N1 / P2 junto a la escalera`);
    // 3. signs never in a door path: level plates on the wall beside / over the door, flat
    for (const c of STAIR_CORES)
      for (const lvl of ["S1", "S2", "S3"] as const) {
        const lp = levelPlate(c, lvl);
        const below = lp.h - lp.hgt / 2 < FLOOR_Z[lvl] + 2.1;
        const inGap = lp.y + lp.w / 2 > c.gapB[0] && lp.y - lp.w / 2 < c.gapB[1];
        checks++;
        if ((below && inGap) || Math.abs(lp.x - c.x0) > 0.03) fail(`${c.name} ${lvl}: el letrero de nivel invade la puerta (y ${lp.y.toFixed(2)}, h ${lp.h.toFixed(2)})`);
        checks++;
        if (lp.y - lp.w / 2 < c.y0 || lp.y + lp.w / 2 > c.y1) fail(`${c.name} ${lvl}: letrero fuera del muro`);
      }
    checks++;
    if (/\(c\.y0 \+ c\.yd\) \/ 2 \+ 0\.05, 1, 0, 0\.5, 0\.5/.test(pks)) fail("escaleras: letrero de nivel en el vano de la puerta");
    lines.push("letreros de nivel planos en el muro, fuera del vano de las puertas (S1/S2 al lado, S3 sobre el dintel)");
    // 2. lift: car sill, returns and fascia up to the landing wall; landing sill on every stop
    checks++;
    if (!/const front = LIFT_FRONT_Y0 - 0\.004;/.test(rearSrc) || !/landing sill in the wall opening/.test(rearSrc)) fail("ascensor: queda vacío entre la cabina y el muro de piso");
    for (const c of LIFT_CARS) {
      checks++;
      if (c.y1 > 30.129 || 30.129 - c.y1 > 0.2) fail(`ascensor ${c.id}: frente de cabina ${c.y1} vs muro 30.129`);
    }
    // 4/5. S2 cuartos técnicos front (not a black slab); no rectangular downstand under the ramps
    checks++;
    if (/panel:steelFire/.test(pks) || !/panel:techGrille/.test(pks)) fail("S2: el frente de cuartos técnicos es una placa negra");
    checks++;
    if (/put\("walls:parkSlab", box\(wx0, lo/.test(pks)) fail("sótanos: muro colgante rectangular bajo la rampa del nivel superior");
    // 6. rear double door: no post in the clear opening
    checks++;
    if (!/jc > lx0 \+ 0\.05 && jc < lx1 - 0\.05\) continue;/.test(scn)) fail("puerta posterior: queda el parral central");
    // 7. out of the rear door onto the terrace: stays on N1 at N+0.00
    {
      open.add("rear");
      setDoors();
      const r = DOOR_BY_ID.rear;
      const cx = (r.leaves[0].rect.x0 + r.leaves[r.leaves.length - 1].rect.x1) / 2;
      const env2: WalkerEnv = { ...env, n1Ground: (x, y) => sideStairZ(x, y) ?? (y > PD ? streetZ(Math.min(PW, Math.max(0, x))) : 0) };
      const st: WalkerState = { x: cx, y: 42.6, h: 0, level: "N1" };
      let lowest = 0;
      for (let i = 0; i < 40; i++) {
        walkMove(env2, st, 0, 0.05);
        lowest = Math.min(lowest, st.h);
      }
      checks++;
      if (st.level !== "N1" || lowest < -0.01 || st.y < 43.5) fail(`puerta posterior: al salir a la terraza el caminante cae (${st.level}, h ${lowest.toFixed(2)}, y ${st.y.toFixed(2)})`);
      // walk along the terrace to the side stair and down to the street, and back up
      const path: Array<[number, number]> = [[cx, 43.9], [sideStair.xTop - 0.4, 43.9], [sideStair.footX0 + 0.5, 43.9], [sideStair.xFoot - 0.45, 43.9]];
      let maxDh = 0;
      for (const [x, y] of path) {
        for (let i = 0; i < 200 && Math.hypot(x - st.x, y - st.y) > 0.03; i++) {
          const d = Math.hypot(x - st.x, y - st.y);
          const k = Math.min(0.05, d) / d;
          const h0 = st.h;
          walkMove(env2, st, (x - st.x) * k, (y - st.y) * k);
          maxDh = Math.max(maxDh, Math.abs(st.h - h0));
        }
      }
      checks++;
      if (Math.abs(st.x - (sideStair.xFoot - 0.45)) > 0.1 || Math.abs(st.h - sideStair.footZ) > 0.01 || st.level !== "N1") fail(`escalera posterior: no se baja de la terraza al descanso (${st.x.toFixed(2)}, h ${st.h.toFixed(2)}, ${st.level})`);
      checks++;
      if (maxDh > STAIR_RISER + 1e-6) fail(`escalera posterior: salto ${maxDh.toFixed(3)} m`);
      open.delete("rear");
      setDoors();
      lines.push(`puerta posterior abierta → terraza N+0.00 sin caer (más bajo ${lowest.toFixed(2)}), terraza → escalera lateral → descanso N${sideStair.footZ.toFixed(2)}, salto máx ${maxDh.toFixed(3)} m`);
    }
    // t46: no jitter pressing into walls / railings; smooth sliding; same at 30, 60, 144 fps
    {
      const env3: WalkerEnv = { ...env, n1Ground: (x, y) => sideStairZ(x, y) ?? (y > PD ? streetZ(Math.min(PW, Math.max(0, x))) : 0) };
      const cases: Array<{ name: string; level: FloorId; x: number; y: number; h: number; dir: number }> = [
        { name: "muro este de S1", level: "S1", x: 24.6, y: 12.0, h: -3, dir: Math.PI / 2 },
        { name: "baranda de la terraza posterior", level: "N1", x: 15.2, y: 43.7, h: 0, dir: 0 },
        { name: "muro de la escalera común (S2)", level: "S2", x: 13.0, y: 26.6, h: -6, dir: 0 },
      ];
      let worstN = 0;
      let flips = 0;
      let worstSlide = 0;
      const rows: string[] = [];
      for (const cs of cases)
        for (const fps of [30, 60, 144])
          for (const da of [0, 0.5, -0.5, 1.0, -1.0]) {
            const dt = 1 / fps;
            const st: WalkerState = { x: cs.x, y: cs.y, h: cs.h, level: cs.level };
            const v = { vx: 0, vy: 0 };
            const a = cs.dir + da;
            const ix = Math.sin(a);
            const iy = Math.cos(a);
            // 1 s to reach the wall, then 2 s pressed against it
            for (let t = 0; t < 1; t += dt) walkFrame(env3, st, v, dt, ix, iy, 3.2);
            // jitter = second difference of the position (a camera shaking back and forth has a
            // large one every frame; resting or sliding along a wall has ~0)
            const P: Array<[number, number]> = [[st.x, st.y]];
            for (let t = 0; t < 2; t += dt) {
              walkFrame(env3, st, v, dt, ix, iy, 3.2);
              P.push([st.x, st.y]);
            }
            const sp: number[] = [];
            const n0 = worstN;
            const f0 = flips;
            for (let i = 1; i + 1 < P.length; i++) {
              const ax = P[i + 1][0] - 2 * P[i][0] + P[i - 1][0];
              const ay = P[i + 1][1] - 2 * P[i][1] + P[i - 1][1];
              const d0 = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]];
              const d1 = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]];
              // resting against the wall: any residual motion is shake
              if (i * dt > 1 && Math.hypot(...d0) < 0.0005 && Math.hypot(...d1) < 0.0005) worstN = Math.max(worstN, Math.hypot(ax, ay));
              if (Math.hypot(...d0) > 1e-7 && Math.hypot(...d1) > 1e-7 && d0[0] * d1[0] + d0[1] * d1[1] < 0) {
                flips++;
              }
              sp.push(Math.hypot(...d1) / dt);
            }
            // sliding: stutters = speed drops by half for one frame and comes back
            for (let i = 1; i + 1 < sp.length; i++) if (sp[i - 1] > 0.2 && sp[i] < 0.5 * sp[i - 1] && sp[i + 1] > 0.8 * sp[i - 1]) worstSlide++;
            if (fps === 60 && da === 0) rows.push(`${cs.name} (${st.x.toFixed(2)}, ${st.y.toFixed(2)})`);
          }
      checks++;
      if (worstN > 1e-5) fail(`colisión: el caminante tiembla contra el muro (${(worstN * 1000).toFixed(3)} mm por cuadro²)`);
      checks++;
      if (flips > 0) fail(`colisión: ${flips} vaivenes al deslizar contra un muro`);
      checks++;
      if (worstSlide > 0) fail(`colisión: ${worstSlide} tirones al deslizar`);
      lines.push(`colisión: empujando 2 s contra ${rows.join(", ")} a 0°, ±29°, ±57° y 30/60/144 fps: sacudida máx ${(worstN * 1000).toFixed(4)} mm/cuadro², ${flips} vaivenes, ${worstSlide} tirones al deslizar`);
    }
    // 8. no basement wall stands up through the side stair
    for (const l of LEVELS.filter((q) => q.id === "S1")) {
      for (const w of [...l.walls, ...l.sheetWalls]) {
        const xs = w.map((p) => p[0]);
        const ys = w.map((p) => p[1]);
        if (Math.max(...ys) <= SIDE_STAIR_WALL_ZONE.y0 || Math.min(...xs) >= SIDE_STAIR_WALL_ZONE.x1 || Math.max(...xs) <= SIDE_STAIR_WALL_ZONE.x0) continue;
        for (let x = Math.max(Math.min(...xs), sideStair.xTop + 0.01); x < Math.min(Math.max(...xs), sideStair.xFoot); x += 0.05) {
          const cap = sideStairWallCap(x);
          const tread = sideStairZ(x, sideStair.y0 + 0.5);
          checks++;
          if (cap === null || tread === null || cap > tread - 0.04) fail(`escalera posterior: muro de S1 sobre la huella en x ${x.toFixed(2)} (${cap} vs ${tread})`);
        }
      }
    }
    checks++;
    if (!/sideStairWallCap\(/.test(pks)) fail("escalera posterior: los muros de S1 no se recortan bajo la escalera");
    lines.push("muros de S1 bajo la escalera posterior recortados a la cara inferior de las huellas (paso libre calle ↔ terraza)");
  }
  checks++;
  if (!/N1_FLOOR_HOLES/.test(scn) || /put\("stainless", box\(cx - 0\.48/.test(scn) || /lifts:stainlessP/.test(pks)) fail("escena: losa N1 sin vanos de escaleras/ascensores o puertas de piso estáticas");
  checks++;
  if (!/l\.id === "S3" \? \[CORE\.lifts\]/.test(pks)) fail("escena: S3 sin piso bajo las escaleras");
  // ------------------------------------------------------------------ torre: pisos 2–7 y cubierta (src/torre.ts, DWG N2–N7, CUB)
  {
    const lines: string[] = [];
    const area = (r: number[][]) => Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2);
    // levels from FC_COTAS: N+4.20, then 3.30 storeys, roof N+24.00
    TOWER_IDS.forEach((id, i) => {
      checks++;
      if (Math.abs(FLOOR_Z[id] - (4.2 + 3.3 * i)) > 1e-9) fail(`torre: ${id} en ${FLOOR_Z[id]} (corte: ${4.2 + 3.3 * i})`);
    });
    checks++;
    if (ROOF_Z !== 24 || TOWER_SLAB !== 0.32) fail(`torre: cubierta ${ROOF_Z} / losa ${TOWER_SLAB}`);
    const holes = slabHoles();
    for (const id of TOWER_IDS) {
      const p = towerPlan(id);
      const apts = apartments(id);
      checks++;
      if (apts.length !== 10) fail(`torre ${id}: ${apts.length} apartamentos (planta: 10)`);
      checks++;
      if (new Set(apts.map((a) => a.id)).size !== apts.length || apts.some((a) => a.id[0] !== id[1])) fail(`torre ${id}: numeración ${apts.map((a) => a.id).join(",")}`);
      let worst = 0;
      for (const a of apts) if (a.sheetArea) worst = Math.max(worst, Math.abs(a.area - a.sheetArea) / a.sheetArea);
      checks++;
      if (worst > 0.06) fail(`torre ${id}: área de apartamento difiere ${(worst * 100).toFixed(1)} % de la lámina`);
      checks++;
      if (!p.slab || p.walls.length < 100 || p.doors.length < 60) fail(`torre ${id}: losa ${!!p.slab}, muros ${p.walls.length}, puertas ${p.doors.length}`);
      const slabA = p.slab ? area(p.slab) : 0;
      // the void, the wells and the shafts are inside the slab; the lobby is corridor (not an apartment)
      for (const h of holes) {
        checks++;
        if (p.slab && ![[h.x0, h.y0], [h.x1, h.y1]].every(([x, y]) => pointInRing(x - Math.sign(x - (h.x0 + h.x1) / 2) * 0.05, y - Math.sign(y - (h.y0 + h.y1) / 2) * 0.05, p.slab as number[][]))) fail(`torre ${id}: vano de losa ${JSON.stringify(h)} fuera de la planta`);
      }
      checks++;
      if (apartmentAt(id, TOWER_LOBBY.x, TOWER_LOBBY.y)) fail(`torre ${id}: el vestíbulo cae dentro de un apartamento`);
      const col = cols[id];
      const pz = FLOOR_Z[id];
      col.setOpen([...GATES_OPEN, ...aptDoorsOf(id).map((d) => d.id)]);
      const q = col.pushOut(TOWER_LOBBY.x, TOWER_LOBBY.y, pz);
      checks++;
      if (Math.hypot(q.x - TOWER_LOBBY.x, q.y - TOWER_LOBBY.y) > 1e-6) fail(`torre ${id}: el vestíbulo choca con un muro`);
      // walk from the lobby toward the void: the parapet stops the walker before the edge
      const st: WalkerState = { x: TOWER_LOBBY.x, y: TOWER_LOBBY.y, h: pz, level: id };
      goTo(st, (TOWER_VOID.x0 + TOWER_VOID.x1) / 2, (TOWER_VOID.y0 + TOWER_VOID.y1) / 2, []);
      checks++;
      if (st.y < TOWER_VOID.y1 || st.h !== pz || st.level !== id) fail(`torre ${id}: se cae al vacío (${st.x.toFixed(2)}, ${st.y.toFixed(2)}, ${st.h})`);
      // every door gap is passable (rect inside the wall, hinge → closed leaf)
      const gaps = p.doors.filter((d) => d.gap).length;
      checks++;
      if (gaps < p.doors.length - 2) fail(`torre ${id}: ${p.doors.length - gaps} puertas sin vano`);
      // hito 2: every apartment reachable on foot from the lobby (doors open, furniture and windows
    // block): flood fill on a 0.25 m grid of free walker positions
    {
      const S = 0.25;
      const nx = Math.ceil(PW / S) + 1;
      const ny = Math.ceil(PD / S) + 1;
      const free = (i: number, j: number) => {
        const x = i * S;
        const y = j * S;
        const q = col.pushOut(x, y, pz);
        return Math.hypot(q.x - x, q.y - y) < 1e-4;
      };
      const seen = new Uint8Array(nx * ny);
      let i0 = Math.round(TOWER_LOBBY.x / S);
      let j0 = Math.round(TOWER_LOBBY.y / S);
      search: for (let rr = 0; rr < 4; rr++)
        for (let di = -rr; di <= rr; di++)
          for (let dj = -rr; dj <= rr; dj++)
            if (free(i0 + di, j0 + dj)) {
              i0 += di;
              j0 += dj;
              break search;
            }
      const stack = [[i0, j0]];
      seen[j0 * nx + i0] = 1;
      const reached = new Set<string>();
      let inVoid = 0;
      while (stack.length) {
        const [i, j] = stack.pop()!;
        const x = i * S;
        const y = j * S;
        const a = apartmentAt(id, x, y);
        if (a) reached.add(a.id);
        if (x > TOWER_VOID.x0 && x < TOWER_VOID.x1 && y > TOWER_VOID.y0 && y < TOWER_VOID.y1) inVoid++;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a2 = i + di;
          const b2 = j + dj;
          if (a2 < 0 || b2 < 0 || a2 >= nx || b2 >= ny || seen[b2 * nx + a2]) continue;
          seen[b2 * nx + a2] = 1;
          if (free(a2, b2)) stack.push([a2, b2]);
        }
      }
      checks++;
      if (reached.size !== apts.length || inVoid) fail(`torre ${id}: desde el vestíbulo se llega a ${reached.size}/${apts.length} apartamentos (${[...reached].sort().join(",")}), ${inVoid} puntos en el vacío`);
    }
    col.setOpen(GATES_OPEN);
    const furn = furnitureOf(id);
    const nOf = (k: string) => furn.filter((f) => f.kind === k).length;
    checks++;
    if (nOf("wc") < 10 || nOf("bed") < 10 || nOf("counter") < 10 || nOf("closet") < 5 || (p.glazing ?? []).length < 25) fail(`torre ${id}: muebles WC ${nOf("wc")}, camas ${nOf("bed")}, mesones ${nOf("counter")}, closets ${nOf("closet")}, ventanas en vanos ${(p.glazing ?? []).length}`);
    checks++;
    if (p.openings.some((o) => o.kind === "open")) fail(`torre ${id}: quedan vanos abiertos sin ventana ni puerta`);
    lines.push(`${id}: interiores: ${p.doors.filter((d) => d.gap).length} puertas con hoja y marco, ${(p.glazing ?? []).length} ventanas en vanos (patios, vacío, posterior), WC ${nOf("wc")}, lavamanos ${nOf("basin")}, duchas ${nOf("showerScreen")}, camas ${nOf("bed")}, sofás ${nOf("sofa")}, neveras ${nOf("fridge")}, estufas ${nOf("cooktop")}, mesones ${nOf("counter")}, muebles de baño ${nOf("vanity")}, closets ${nOf("closet")}, sillas ${nOf("chair")}; los 10 apartamentos se recorren a pie desde el vestíbulo`);
    lines.push(`${id} ${fmtTower(pz)}: ${apts.length} apartamentos (${apts.map((a) => a.id).join(" ")}), losa ${slabA.toFixed(1)} m², ${p.walls.length} muros, ${p.windows.length} ventanas, ${p.doors.length} puertas, Δ área vs lámina ≤ ${(worst * 100).toFixed(1)} %; vestíbulo libre, baranda del vacío detiene al caminante`);
    }
    // lift stops: buttons 2–7 enabled
    checks++;
    if (!TOWER_IDS.every((id) => LIFT_BUTTONS.some((b) => b.floor === id))) fail("torre: botones 2–7 del ascensor desactivados");
    // integration: scene, navigator, presets
    const root = join(dirname(fileURLToPath(import.meta.url)), "..");
    const ui = readFileSync(join(root, "src/app/ui.ts"), "utf8");
    const pre = readFileSync(join(root, "src/app/presets.ts"), "utf8");
    const scnT = readFileSync(join(root, "src/scene/index.ts"), "utf8");
    checks++;
    if (!/buildTower\(put\)/.test(scnT) || !/TOWER_GROUPS/.test(scnT)) fail("torre: la escena no construye la torre");
    checks++;
    if (/future: true/.test(ui) || !/id: `P\$\{n\}`/.test(ui)) fail("torre: pisos 2–7 no habilitados en el navegador");
    checks++;
    if (!/id: `piso-\$\{id\}`/.test(pre) || !/towerCut: id/.test(pre)) fail("torre: faltan las vistas Piso 2–7");
    // park front (Luisa 4-dic-2026): Piso 2 one SHARED balcony (N2 plan 10.63-25.05, three
    // siblings); Pisos 3-4 one balcony per window; all 1.00 m deep and covering their windows
    {
      const out: string[] = [];
      for (const id of PARK_BALCONY_FLOORS) {
        const ws = parkWindows(id);
        const bs = parkBalconies(id);
        const want = id === "P2" ? 1 : ws.length;
        checks++;
        if (ws.length !== 3 || bs.length !== want) fail(`torre: ${id} fachada parque: ${ws.length} ventanas / ${bs.length} balcones (esperado ${want})`);
        for (const [i, w] of ws.entries()) {
          const b = bs.find((q) => q.x0 <= w.x0 + 0.01 && q.x1 >= w.x1 - 0.01);
          checks++;
          if (!b) fail(`torre: ${id} ventana ${i + 1} sin su balcón`);
        }
        for (const [i, b] of bs.entries()) {
          checks++;
          if (Math.abs(-b.y0 - 1.0) > 0.01) fail(`torre: ${id} balcón ${i + 1} fondo ${(-b.y0).toFixed(2)} ≠ 1.00`);
        }
        if (id === "P2") {
          checks++;
          if (bs[0] && (Math.abs(bs[0].x0 - 10.63) > 0.01 || Math.abs(bs[0].x1 - 25.05) > 0.01)) fail(`torre: P2 balcón compartido ${bs[0].x0}–${bs[0].x1} ≠ 10.63–25.05`);
          const cg = towerCollision(id);
          checks++;
          if (cg.obstacles.some((r) => pointInRing(15.75, -0.5, r) && !(r.length > 20))) fail("torre: P2 balcón compartido cortado entre ventanas");
        } else {
          for (let i = 1; i < bs.length; i++) {
            checks++;
            if (bs[i].x0 - bs[i - 1].x1 < 0.5) fail(`torre: ${id} balcones ${i}/${i + 1} no separados`);
          }
        }
        out.push(`${id} ${bs.map((b) => `${b.x0.toFixed(2)}–${b.x1.toFixed(2)}`).join(" / ")}`);
      }
      const park = readFileSync(join(root, "src/scene/fachadas/parque.ts"), "utf8");
      checks++;
      if (/put\("brick", box\(X0, PARK\.band0/.test(park) || !/put\("stucco", box\(X0, PARK\.band0/.test(park)) fail("fachada parque: la franja sobre N1 debe ser revoque blanco");
      lines.push(`fachada parque: balcones de madera (1.00 m): P2 uno compartido (plano N2), P3–P4 uno por ventana (plano N3/N4): ${out.join(" · ")}; franja blanca N+3.50–4.00 y cornisa terracota 4.00–4.20 (AR_06)`);
    }
    // milestone 3: tile cornice N+14.10, Piso 5 terrace parapet, N3 arches, pilasters, detail tier
    {
      const par = terraceParapet("P5");
      checks++;
      if (!par.length) fail("torre: P5 sin antepecho de terraza");
      const front = par.find((q) => q.every((p) => p[1] < 0.2));
      checks++;
      if (!front || Math.abs(Math.max(...front.map((p) => p[0])) - Math.min(...front.map((p) => p[0]))) < 15) fail("torre: antepecho P5 no cubre el frente");
      const cg = towerCollision("P5");
      checks++;
      if (!cg.obstacles.some((r) => pointInRing(17.7, 0.07, r))) fail("torre: el antepecho de la terraza P5 no detiene al caminante");
      checks++;
      if (Math.abs(floorZOf("P5") + TERRACE_PARAPET_H - 15.18) > 0.01) fail("torre: antepecho P5 ≠ N+15.18 (AR_06)");
      const tf = readFileSync(join(root, "src/scene/fachadas/torreFachada.ts"), "utf8");
      const bal = readFileSync(join(root, "src/scene/fachadas/balcones.ts"), "utf8");
      const mainSrc = readFileSync(join(root, "src/main.ts"), "utf8");
      const scn2 = readFileSync(join(root, "src/scene/index.ts"), "utf8");
      checks++;
      if (!/tileTop/.test(tf) || !/putD\("pot", g\)/.test(tf)) fail("torre: falta la cornisa de teja");
      checks++;
      if (!/id === "P3"\) archedWindow/.test(bal)) fail("torre: ventanas del P3 sin arco");
      checks++;
      if (!/DETAIL_MAX_TIER/.test(mainSrc) || !/!detail \|\| quality\.tier <= DETAIL_MAX_TIER/.test(mainSrc)) fail("torre: el detalle fino no depende del nivel de calidad");
      lines.push(`fachada parque arriba: cornisa de teja N+14.10 (vuelo 0.45, 0.18 a cada lado), antepecho terraza P5 hasta N+${(floorZOf("P5") + TERRACE_PARAPET_H).toFixed(2)} (${par.length} tramos, retroceso y = ${TERRACE_Y}), ventanas del P3 en arco rebajado, 2 pilastras de ladrillo P5→cubierta; balaustres/tejas/materas/apliques fuera desde calidad "baja"`);
    }
    // Luisa 4-dic-2026 (3rd–5th): common stair open to the corridor; emergency stair enclosed
    // with its door, no slot; void parapet meets the stair; lift landings have a front wall;
    // drops of more than 0.50 m have a rail ≥ 1.00 m and block the walker
    {
      const idxSrc = readFileSync(join(root, "src/scene/torre/index.ts"), "utf8");
      const liftSrc = readFileSync(join(root, "src/scene/circulacion/liftScene.ts"), "utf8");
      const railSrc = readFileSync(join(root, "src/scene/sotanos/parkingScene.ts"), "utf8");
      for (const id of TOWER_IDS) {
        const p = towerPlan(id);
        const tc = towerCollision(id);
        const inWall = (x: number, y: number) => tc.walls.some((w) => pointInRing(x, y, w));
        for (const c of STAIR_CORES) {
          if (c.kind === "normal") {
            checks++;
            if (p.doors.some((d) => isStairArrivalDoor(d, c))) fail(`torre: ${id} ${c.name}: sigue la puerta en la llegada (debe abrir al corredor)`);
            checks++;
            if (p.walls.some((w) => isStairDoorWall(w, c))) fail(`torre: ${id} ${c.name}: sigue el muro de la puerta en la llegada`);
            const y = (c.y0 + c.yd) / 2;
            checks++;
            if (inWall(c.x0 + 0.2, y) || inWall(c.x0, y) || inWall(c.x0 - 0.2, y))
              fail(`torre: ${id} ${c.name}: muro entre la llegada de la escalera y el corredor`);
          } else {
            const door = p.doors.find((d) => isStairArrivalDoor(d, c));
            const wall = p.walls.find((w) => isStairDoorWall(w, c));
            checks++;
            if (!door || !wall) fail(`torre: ${id} ${c.name}: falta la puerta o el recinto de la escalera de emergencia`);
            if (door && wall) {
              const yWall = Math.max(...wall.ring.map((q) => q[1]));
              const yGap = Math.min(...(door.gap ?? [door.closed]).map((q) => q[1]));
              checks++;
              if (yGap - yWall > 0.015) fail(`torre: ${id} ${c.name}: rendija de ${((yGap - yWall) * 100).toFixed(0)} cm entre el muro y el marco de la puerta`);
            }
            const yDoor = (c.gapT[0] + c.gapT[1]) / 2;
            checks++;
            if (inWall(c.x0 - 0.25, yDoor)) fail(`torre: ${id} ${c.name}: el vano de la puerta de emergencia está tapado`);
          }
        }
      }
      // void parapet meets the south face of the common stair (no slot under the flights)
      const core = STAIR_CORES.find((c) => c.id === "core")!;
      checks++;
      if (Math.abs(VOID_NORTH.y1 - core.y0) > 0.01 || VOID_NORTH.y0 > TOWER_VOID.y1 + 0.01)
        fail("torre: el antepecho del vacío no empata con la escalera común (rendija en la losa)");
      for (const id of TOWER_IDS) {
        const inObs = (x: number, y: number) => towerCollision(id).obstacles.some((r) => pointInRing(x, y, r));
        checks++;
        if (!inObs((VOID_NORTH.x0 + VOID_NORTH.x1) / 2, (VOID_NORTH.y0 + VOID_NORTH.y1) / 2))
          fail(`torre: ${id} el antepecho norte del vacío no bloquea al caminante`);
      }
      // lift shaft front on every tower floor (walls + frames + call housing)
      checks++;
      if (!/LIFT_FRONT_Y0/.test(idxSrc) || !/cxs\[0\] - F/.test(idxSrc)) fail("torre: el frente de los ascensores no tiene muro en los pisos 2–7");
      checks++;
      if (!/isTower\(f\.id\)/.test(liftSrc) || !/wx - 0\.07/.test(liftSrc)) fail("torre: los rellanos de los ascensores sin marco o botonera");
      // rails ≥ 1.05 on the void-facing flights
      checks++;
      if (GUARD_H < 1.0 || !/c\.id === "core"/.test(readFileSync(join(root, "src/scene/circulacion/stairDraw.ts"), "utf8")) || !/drawStairRailing/.test(railSrc))
        fail("torre: faltan barandas de 1,05 m en el lado abierto de la escalera hacia el vacío");
      checks++;
      if (LIFT_DOOR_HALF < 0.45 || LIFT_DOOR_HALF > 0.5) fail(`torre: hoja de ascensor ${LIFT_DOOR_HALF * 2} m (debe ser 0,90–1,00)`);
      // landings reachable from the lobby; closed doors keep the walker out of the shaft (N1 and P2–P7)
      for (const id of (["N1", ...TOWER_IDS] as FloorId[])) {
        const z = FLOOR_Z[id];
        for (const car of LIFT_CARS) {
          const st: WalkerState = { x: TOWER_LOBBY.x, y: TOWER_LOBBY.y, h: z, level: id };
          const ok = goTo(st, car.cx, LIFT_FRONT_Y1 + 0.45, []);
          checks++;
          if (!ok || st.level !== id || Math.abs(st.h - z) > 1e-6)
            fail(`torre: ${id} no se llega al rellano del ascensor ${car.id} (${st.x.toFixed(2)}, ${st.y.toFixed(2)})`);
          goTo(st, car.cx, (car.y0 + car.y1) / 2, []);
          checks++;
          if (st.y < LIFT_FRONT_Y0) fail(`torre: ${id} se entra al hueco del ascensor ${car.id} (y ${st.y.toFixed(2)})`);
        }
      }
      // mid landings / flights of the common stair: walker blocked at the void-facing edge
      const coreC = STAIR_CORES.find((c) => c.id === "core")!;
      for (const id of TOWER_IDS) {
        const z = FLOOR_Z[id];
        const midZ = z + 8 * riserOf(z);
        const st: WalkerState = { x: (coreC.n7 + coreC.x1) / 2, y: coreC.yd, h: midZ, level: id };
        goTo(st, st.x, coreC.y0 - 0.8, []);
        checks++;
        if (st.y < coreC.y0) fail(`torre: ${id} se cae del descanso de la escalera común al vacío (y ${st.y.toFixed(2)})`);
      }
      {
        const midZ = 11 * riserOf(0);
        const st: WalkerState = { x: (coreC.n7 + coreC.x1) / 2, y: coreC.yd, h: midZ, level: "N1" };
        goTo(st, st.x, coreC.y0 - 0.8, []);
        checks++;
        if (st.y < coreC.y0) fail(`torre: N1 se cae del descanso N1→P2 al vacío (y ${st.y.toFixed(2)})`);
      }
    }
    // Luisa 4-dic-2026 (6th): emergency fire doors closed + interactive; stair soffits / guards
    {
      const fireSrc = readFileSync(join(root, "src/scene/torre/fireDoor.ts"), "utf8");
      const drawSrc = readFileSync(join(root, "src/scene/circulacion/stairDraw.ts"), "utf8");
      const railSrc = readFileSync(join(root, "src/scene/sotanos/parkingScene.ts"), "utf8");
      const n1Src = readFileSync(join(root, "src/scene/nivel1/estructura.ts"), "utf8");
      const scnSrc = readFileSync(join(root, "src/scene/index.ts"), "utf8");
      checks++;
      if (TOWER_FIRE_DOORS.length !== TOWER_IDS.length) fail("torre: faltan puertas cortafuego de la escalera de emergencia en algún piso");
      checks++;
      if (!/DOOR_HEAD \+ 0\.06/.test(fireSrc) || !/fireLeaf\(lput/.test(fireSrc)) fail("torre: la puerta de emergencia no tiene dintel hasta la losa o no usa el sistema de puertas");
      checks++;
      if (!/TOWER_FIRE_DOORS/.test(readFileSync(join(root, "src/main.ts"), "utf8")) || !/towerFireHinges/.test(scnSrc))
        fail("torre: las puertas de emergencia no están en el sistema E / DoorState");
      checks++;
      if (!/solidFlight/.test(drawSrc) || !/drawStairRailing/.test(railSrc) || !/drawRailPlan/.test(n1Src))
        fail("torre: faltan la losa inclinada de los tramos o las barandas completas (pasamanos + balaustres + zócalo)");
      checks++;
      if (!/flightY0/.test(drawSrc) || !/c\.id === "core" \? c\.y0/.test(drawSrc))
        fail("torre: la escalera común se sale del núcleo (hacia el vacío)");
      // door closed blocks the corridor; open lets the walker through (every tower floor)
      const em = STAIR_CORES.find((c) => c.kind === "emergency")!;
      const yD = (em.gapT[0] + em.gapT[1]) / 2;
      for (const id of TOWER_IDS) {
        const z = FLOOR_Z[id];
        const doorId = em.doorId[id];
        checks++;
        if (!doorId || !TOWER_FIRE_DOORS.some((d) => d.id === doorId)) fail(`torre: ${id} sin id de puerta de emergencia`);
        // closed
        const closed = new Set<string>();
        env.doorOpen = (q) => closed.has(q);
        for (const col of Object.values(cols)) col.setOpen(closed);
        const st: WalkerState = { x: em.x0 - 0.9, y: yD, h: z, level: id };
        goTo(st, em.x0 + 0.5, yD, []);
        checks++;
        if (st.x > em.x0 + 0.05) fail(`torre: ${id} la puerta de emergencia cerrada no bloquea el vano`);
        // open
        const opened = new Set([doorId]);
        env.doorOpen = (q) => opened.has(q);
        for (const col of Object.values(cols)) col.setOpen(opened);
        const st2: WalkerState = { x: em.x0 - 0.9, y: yD, h: z, level: id };
        const ok = goTo(st2, em.x0 + 0.45, yD, []);
        checks++;
        if (!ok || st2.x < em.x0 + 0.2) fail(`torre: ${id} la puerta de emergencia abierta no deja pasar`);
      }
      env.doorOpen = (q) => open.has(q);
      setDoors();
    }

    // Luisa 4-dic-2026 (PAR-6): every apartment door is interactive, starts closed,
    // and furniture stays out of the swing / the walk path through the opening.
    {
      const aptSrc = readFileSync(join(root, "src/scene/core/doorLeaves.ts"), "utf8");
      const intSrc = readFileSync(join(root, "src/scene/torre/interiores.ts"), "utf8");
      const mainSrc = readFileSync(join(root, "src/main.ts"), "utf8");
      const scn2 = readFileSync(join(root, "src/scene/index.ts"), "utf8");
      checks++;
      if (!/function aptLeaf/.test(aptSrc) || !/aptLeaf\(lput/.test(intSrc)) fail("torre: las puertas de apartamento no tienen hoja de paneles / manija (aptLeaf)");
      checks++;
      if (!/APT_DOORS/.test(mainSrc) || !/aptDoorHinges/.test(scn2)) fail("torre: las puertas de apartamento no están en el sistema E / DoorState");
      const all = APT_DOORS();
      for (const id of TOWER_IDS) {
        const expected = towerPlan(id).doors.filter((d) => !STAIR_CORES.some((c) => isStairArrivalDoor(d, c))).length;
        const got = aptDoorsOf(id);
        checks++;
        if (got.length !== expected || got.length < 60) fail(`torre: ${id} puertas de apartamento ${got.length} (esperadas ${expected})`);
        checks++;
        if (got.some((d) => d.kind !== "aptEntry" && d.kind !== "aptInner")) fail(`torre: ${id} una puerta de apto no es aptEntry/aptInner`);
        const entries = got.filter((d) => d.kind === "aptEntry");
        checks++;
        if (entries.length !== 10) fail(`torre: ${id} ${entries.length} puertas de acceso (10 aptos)`);
        const d0 = entries[0];
        const l0 = d0.leaves[0];
        const built = aptBuilt().find((b) => b.def.id === d0.id)!;
        const hx = l0.pivot[0];
        const hy = l0.pivot[1];
        const midX = hx + built.ux * (l0.len * 0.5);
        const midY = hy + built.uy * (l0.len * 0.5);
        const aIn = apartmentAt(id, midX + built.nx * 0.4, midY + built.ny * 0.4);
        const signN = aIn ? 1 : -1;
        const outX = midX - built.nx * 0.9 * signN;
        const outY = midY - built.ny * 0.9 * signN;
        const inX = midX + built.nx * 0.55 * signN;
        const inY = midY + built.ny * 0.55 * signN;
        const z = FLOOR_Z[id];
        const closed = new Set<string>();
        env.doorOpen = (q) => closed.has(q);
        for (const col of Object.values(cols)) col.setOpen(closed);
        const st: WalkerState = { x: outX, y: outY, h: z, level: id };
        goTo(st, inX, inY, []);
        checks++;
        if (Math.hypot(st.x - inX, st.y - inY) < 0.35) fail(`torre: ${id} la puerta de acceso ${d0.id} cerrada no bloquea el vano`);
        const opened = new Set([d0.id]);
        env.doorOpen = (q) => opened.has(q);
        for (const col of Object.values(cols)) col.setOpen(opened);
        const st2: WalkerState = { x: outX, y: outY, h: z, level: id };
        const ok = goTo(st2, inX, inY, []);
        checks++;
        if (!ok || Math.hypot(st2.x - inX, st2.y - inY) > 0.4) fail(`torre: ${id} la puerta de acceso ${d0.id} abierta no deja pasar`);
        const furn = furnitureOf(id);
        const BLOCKING = new Set(["wc", "bed", "sofa", "fridge", "washer", "counter", "vanity", "closet", "showerScreen", "basin"]);
        for (const b of aptBuilt().filter((q) => q.floor === id)) {
          for (const f of furn) {
            if (!BLOCKING.has(f.kind)) continue;
            checks++;
            if (aptSwingHits(b, f.x0, f.y0, f.x1, f.y1)) fail(`torre: ${id} ${f.kind} en ${f.room} invade el giro de ${b.def.id}`);
          }
        }
      }
      env.doorOpen = (q) => open.has(q);
      setDoors();
      console.log(`puertas de apartamento: ${all.length} (P2–P7), cerradas al cargar, E, bloquean cerradas; muebles fuera del giro`);
    }

    // Luisa 4-dic-2026 (2nd catch): emergency stair enclosed on every tower floor; the only
    // sightline from the corridor into the stair is through the door opening.
    {
      const c = STAIR_CORES.find((q) => q.kind === "emergency")!;
      let rays = 0;
      for (const id of TOWER_IDS) {
        const p = towerPlan(id);
        const solid = p.walls.filter((w) => !w.railing).map((w) => w.ring);
        const inSolid = (x: number, y: number) => solid.some((r) => pointInRing(x, y, r));
        const door = { x0: c.x0 - 0.15, x1: c.x0 + 0.05, y0: c.gapT[0] - 0.01, y1: c.gapT[1] + 0.01 };
        const targets: Array<[number, number]> = [];
        for (let x = c.x0 + 0.3; x < c.x1 - 0.2; x += 0.8) for (let y = c.y0 + 0.2; y < c.y1 - 0.1; y += 0.6) targets.push([x, y]);
        let bad = 0;
        for (let x = c.x0 - 2.5; x < c.x1 + 2.5; x += 0.45)
          for (let y = c.y0 - 2.5; y < c.y1 + 2.5; y += 0.45) {
            if (x > c.x0 - 0.2 && x < c.x1 + 0.2 && y > c.y0 - 0.2 && y < c.y1 + 0.55) continue; // stair enclosure (core + north strip to its wall)
            if (inSolid(x, y)) continue;
            for (const [tx, ty] of targets) {
              rays++;
              const n = Math.ceil(Math.hypot(tx - x, ty - y) / 0.03);
              let blocked = false;
              let viaDoor = false;
              for (let i = 1; i < n; i++) {
                const px = x + ((tx - x) * i) / n;
                const py = y + ((ty - y) * i) / n;
                if (px >= door.x0 && px <= door.x1 && py >= door.y0 && py <= door.y1) viaDoor = true;
                if (inSolid(px, py)) { blocked = true; break; }
              }
              checks++;
              if (!blocked && !viaDoor && bad++ < 3) fail(`torre: ${id} se ve la escalera de emergencia desde (${x.toFixed(2)}, ${y.toFixed(2)}) sin pasar por la puerta`);
            }
          }
      }
      console.log(`cerramiento escalera de emergencia P2–P7: ${rays} visuales desde el corredor, solo por la puerta`);
    }

    // Luisa 4-dic-2026 (pass 4): same sightline sweep for both stair cores at N1 and S1–S3
    // (behind their fire doors), from every walkable point around the core.
    {
      const allDoors = [...DOORS, ...PARKING_DOORS] as Array<{ id: string; leaves: Array<{ rect: { x0: number; x1: number; y0: number; y1: number } }> }>;
      const n1Jambs = ((audit as unknown as { doors?: Array<{ jambs?: number[][] }> }).doors ?? []).flatMap((d) => d.jambs ?? []).map((j) => [[j[0], j[1]], [j[2], j[1]], [j[2], j[3]], [j[0], j[3]]]);
      const levelSolids: Array<[string, number[][][]]> = [["N1", [...barrierRings(geom as CollisionGeom), ...n1Jambs]]];
      for (const l of LEVELS) levelSolids.push([l.id, [...levelBarriers(l), ...l.columns.map((c) => [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]])]]);
      let rays = 0;
      const leakLog: string[] = [];
      for (const c of STAIR_CORES) {
        for (const [lv, solids] of levelSolids) {
          const did = (c.doorId as Record<string, string>)[lv];
          const d = allDoors.find((q) => q.id === did);
          if (!d) { checks++; fail(`cerramiento ${c.name} ${lv}: sin puerta ${did}`); continue; }
          const rx0 = Math.min(...d.leaves.map((l) => l.rect.x0)) - 0.25;
          const rx1 = Math.max(...d.leaves.map((l) => l.rect.x1)) + 0.25;
          const ry0 = Math.min(...d.leaves.map((l) => l.rect.y0)) - 0.01;
          const ry1 = Math.max(...d.leaves.map((l) => l.rect.y1)) + 0.01;
          const inSolid = (x: number, y: number) => solids.some((r) => pointInRing(x, y, r));
          const targets: Array<[number, number]> = [];
          for (let x = c.x0 + 0.3; x < c.x1 - 0.2; x += 0.6) for (let y = c.y0 + 0.2; y < c.y1 - 0.1; y += 0.5) if (!inSolid(x, y)) targets.push([x, y]);
          let bad = 0;
          for (let x = c.x0 - 2.5; x < c.x1 + 2.5; x += 0.45)
            for (let y = c.y0 - 2.5; y < c.y1 + 2.5; y += 0.45) {
              if (x > c.x0 - 0.25 && x < c.x1 + 0.25 && y > c.y0 - 0.25 && y < c.y1 + 0.25) continue;
              if (inSolid(x, y)) continue;
              for (const [tx, ty] of targets) {
                rays++;
                const n = Math.ceil(Math.hypot(tx - x, ty - y) / 0.03);
                let blocked = false;
                let viaDoor = false;
                for (let i = 1; i < n; i++) {
                  const px = x + ((tx - x) * i) / n;
                  const py = y + ((ty - y) * i) / n;
                  if (px >= rx0 && px <= rx1 && py >= ry0 && py <= ry1) viaDoor = true;
                  if (inSolid(px, py)) { blocked = true; break; }
                }
                checks++;
                if (!blocked && !viaDoor) {
                  if (process.env.LEAK_DUMP) leakLog.push(`LEAK ${c.id} ${lv} from ${x.toFixed(2)},${y.toFixed(2)} to ${tx.toFixed(2)},${ty.toFixed(2)}`);
                  if (bad++ < 3) fail(`cerramiento ${c.name} ${lv}: se ve la escalera desde (${x.toFixed(2)}, ${y.toFixed(2)}) sin pasar por la puerta ${did}`);
                }
              }
            }
        }
      }
      for (const s of leakLog) console.log(s);
      console.log(`cerramiento escaleras común y de emergencia N1, S1–S3: ${rays} visuales, solo por la puerta`);
    }

    // Luisa 4-dic-2026 (pass 4): both U stairs match their DWG blocks (E_piso1a2 / E_tipica):
    // 8 nosing lines 0.30 apart, eye on the dividing line, mid landing to the far wall, 8 + 8 risers
    // per storey (A up along the low-y lane, B back along the high-y lane), on every storey.
    {
      const sot = JSON.parse(readFileSync(join(root, "src/data/sotanos.geometry.json"), "utf8")) as { levels: Array<{ stairs: Array<{ block: string; bbox: number[]; lines: number[][]; numbers: Array<{ n: number; at: number[] }> }> }> };
      const lines: string[] = [];
      for (const c of STAIR_CORES) {
        const blk = sot.levels[0].stairs.find((s) => s.bbox[0] < c.x0 + 0.2 && s.bbox[2] > c.x1 - 0.2 && s.bbox[1] < c.y0 + 0.2 && s.bbox[3] > c.y1 - 0.2);
        checks++;
        if (!blk) { fail(`escalera ${c.name}: sin bloque DWG`); continue; }
        const nos = blk.lines.filter((l) => Math.abs(l[0] - l[2]) < 1e-3 && Math.abs(Math.abs(l[3] - l[1]) - (c.y1 - c.y0)) < 0.02 && l[0] < c.x1 - 0.1).map((l) => l[0]).sort((a, b) => a - b);
        const eye = blk.lines.find((l) => Math.abs(l[1] - l[3]) < 1e-3 && Math.abs(l[0] - nos[0]) < 0.02);
        const lowA = blk.numbers.filter((q) => q.n <= 8).every((q) => q.at[1] < c.yd);
        const upA = blk.numbers.filter((q) => q.n <= 8).sort((a, b) => a.n - b.n).every((q, i, arr) => i === 0 || q.at[0] > arr[i - 1].at[0]);
        checks++;
        if (nos.length !== 8 || Math.abs(nos[0] - c.n0) > 0.01 || Math.abs(nos[7] - c.n7) > 0.01) fail(`escalera ${c.name}: narices del modelo ${c.n0.toFixed(3)}–${c.n7.toFixed(3)} ≠ DWG ${nos[0]?.toFixed(3)}–${nos[7]?.toFixed(3)} (${nos.length} líneas)`);
        checks++;
        if (!eye || Math.abs(eye[1] - c.yd) > 0.01) fail(`escalera ${c.name}: ojo del modelo y ${c.yd} ≠ DWG`);
        checks++;
        if (!lowA || !upA) fail(`escalera ${c.name}: sentido de subida distinto del DWG`);
        for (const { base: z, h } of [{ base: FLOOR_Z.S3, h: FLOOR_Z.S2 - FLOOR_Z.S3 }, { base: FLOOR_Z.P3, h: FLOOR_Z.P4 - FLOOR_Z.P3 }]) {
          const r = h / 16;
          const prof = (y: number) => {
            const steps: number[] = [];
            let prev = NaN;
            for (let x = c.n0 - 0.2; x < c.x1 - 0.01; x += 0.005) {
              const s = stairSurfaces(c, x, y).filter((q) => q > z - 0.01 && q < z + h - 0.01);
              const cur = s.length ? Math.max(...s) : NaN;
              if (Number.isFinite(prev) && Number.isFinite(cur) && Math.abs(cur - prev) > r / 2) steps.push(x);
              prev = cur;
            }
            return steps;
          };
          const a = prof((c.y0 + c.yd) / 2);
          const b = prof((c.yd + c.y1) / 2);
          const land = stairSurfaces(c, (c.n7 + c.x1) / 2, (c.y0 + c.y1) / 2).some((q) => Math.abs(q - (z + 8 * r)) < 0.005);
          checks++;
          const near = (xs: number[]) => xs.length >= 7 && xs.slice(-7).every((x, i) => Math.abs(x - nos[i + 1]) < 0.012);
          if (!near(a) || !near(b) || !land) fail(`escalera ${c.name} N+${z.toFixed(2)}: tramos/descanso del modelo no siguen el DWG (A ${a.length}, B ${b.length}, descanso ${land})`);
        }
        lines.push(`${c.name}: ${blk.block}, 8 narices ${nos[0].toFixed(3)}–${nos[7].toFixed(3)} (huella ${((nos[7] - nos[0]) / 7).toFixed(3)}), ojo y ${c.yd}, descanso ${(c.x1 - c.n7).toFixed(2)} m, 8 + 8 contrahuellas`);
      }
      for (const s of lines) console.log(`escaleras vs DWG: ${s}`);
    }

    // Luisa 4-dic-2026: U-stair railings rebuilt from the plan — no rail crosses another, every
    // rail end rests on a newel, a wall bracket/return or the next rail, nothing isolated.
    {
      const storeys: Array<[number, number]> = [];
      for (const l of LEVELS) storeys.push([l.z, RISER]);
      for (const id of TOWER_IDS) if (id !== "P7") storeys.push([FLOOR_Z[id], riserOf(FLOOR_Z[id])]);
      const segDist = (p1: number[], q1: number[], p2: number[], q2: number[]) => {
        let best = Infinity;
        for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
          const a = p1.map((v, k) => v + (q1[k] - v) * (i / 40));
          const b = p2.map((v, k) => v + (q2[k] - v) * (j / 40));
          best = Math.min(best, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
        }
        return best;
      };
      const near = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.01;
      let nr = 0;
      let nPosts = 0;
      for (const c of STAIR_CORES) {
        // every storey of the stair: S3 → S1, N1 → Piso 2 (23 risers), Piso 2 → Piso 7
        const n1p2 = n1p2RailPlan(c);
        const entries = storeys.map(([z, r]) => ({
          z,
          plan: stairRailPlan(c, z, r, Math.abs(z - FLOOR_Z.P6) < 1e-6),
          up: Math.abs(z - FLOOR_Z.S1) < 1e-6 ? n1p2 : stairRailPlan(c, z + 16 * r, r),
        }));
        entries.push({ z: 0, plan: n1p2, up: stairRailPlan(c, FLOOR_Z.P2, riserOf(FLOOR_Z.P2)) });
        // ONE post per floor at the eye: no two drawn posts side by side (< 0.25 m in plan, overlapping heights)
        const drawn = entries.flatMap((e) => e.plan.newels.filter((n) => n.draw));
        for (let i = 0; i < drawn.length; i++)
          for (let j = i + 1; j < drawn.length; j++) {
            const a = drawn[i];
            const b = drawn[j];
            checks++;
            if (Math.hypot(a.x - b.x, a.y - b.y) < 0.25 && a.z0 < b.z1 && b.z0 < a.z1)
              fail(`escaleras: ${c.id} pilarotes dobles (${a.x.toFixed(2)},${a.y.toFixed(2)}) z ${a.z0.toFixed(2)} y (${b.x.toFixed(2)},${b.y.toFixed(2)}) z ${b.z0.toFixed(2)}`);
          }
        nPosts += drawn.length;
        // every floor has exactly one eye post at the foot of flight A (drawn by the storey above it)
        for (const e of entries.filter((q) => q.z > -9 - 1e-6)) {
          checks++;
          if (!e.plan.newels.some((n) => n.draw && Math.abs(n.x - c.n0) < 1e-6 && Math.abs(n.y - c.yd) < 1e-6 && Math.abs(n.z0 - (e.z === 0 ? 0 : e.z)) < 1e-6))
            fail(`escaleras: ${c.id} z ${e.z.toFixed(2)} sin pilarote de arranque en el ojo`);
        }
        for (const { z, plan: { rails, newels }, up: upPlan } of entries) {
          for (let i = 0; i < rails.length; i++) {
            const s = rails[i];
            nr++;
            for (const [end, p] of [[s.endA, s.a], [s.endB, s.b]] as const) {
              checks++;
              const ok =
                end === "newel"
                  ? newels.some((n) => Math.hypot(n.x - p[0], n.y - p[1]) < 0.1 && p[2] >= n.z0 && p[2] <= n.z1 + 0.01)
                  : end === "wall"
                    ? Math.min(Math.abs(p[1] - c.y0), Math.abs(p[1] - c.y1), Math.abs(p[0] - c.x1)) < 0.1 || Math.abs(p[0] - c.n0) < 0.01
                    : rails.some((o, j) => j !== i && (near(o.a, p) || near(o.b, p)));
              if (!ok) fail(`escaleras: ${c.id} z ${z.toFixed(2)} pasamanos ${i} con un extremo suelto (${end})`);
            }
            for (let j = i + 1; j < rails.length; j++) {
              const o = rails[j];
              if (near(s.a, o.a) || near(s.a, o.b) || near(s.b, o.a) || near(s.b, o.b)) continue;
              checks++;
              if (segDist(s.a, s.b, o.a, o.b) < 0.04) fail(`escaleras: ${c.id} z ${z.toFixed(2)} pasamanos ${i} y ${j} se cruzan`);
            }
          }
          // rails of consecutive storeys (the flight below / above) must not cross either
          const up = upPlan.rails;
          for (const s of rails) for (const o of up) {
            if (near(s.a, o.a) || near(s.a, o.b) || near(s.b, o.a) || near(s.b, o.b)) continue;
            checks++;
            if (segDist(s.a, s.b, o.a, o.b) < 0.04) fail(`escaleras: ${c.id} z ${z.toFixed(2)} pasamanos cruzan con el tramo de arriba`);
          }
        }
      }
      // Luisa 13-dic-2026 ("las escaleras están incompletas"): the common stair has no north wall on Pisos 2–7, so the
      // corridor slab edge along the well (n0 → x1) and flight B / its landing carry a guard (1.05 m) on EVERY floor.
      {
        const c = STAIR_CORES.find((q) => q.id === "core")!;
        for (const id of TOWER_IDS) {
          const z = FLOOR_Z[id];
          // the edge of floor z is drawn by the storey that starts there (Piso 7: by the Piso 6 storey, the last one)
          const plan = id === "P7" ? stairRailPlan(c, FLOOR_Z.P6, riserOf(FLOOR_Z.P6), true) : stairRailPlan(c, z, riserOf(z), id === "P6");
          checks++;
          const edge = plan.rails.find((r) => r.kind === "guard" && Math.abs(r.a[2] - (z + GUARD_H)) < 1e-6 && Math.abs(r.b[2] - (z + GUARD_H)) < 1e-6 && Math.abs(r.a[1] - (c.y1 + EDGE_OFF)) < 1e-6 && Math.abs(r.b[1] - r.a[1]) < 1e-6);
          if (!edge || Math.min(edge.a[0], edge.b[0]) > c.n0 + 1e-6 || Math.max(edge.a[0], edge.b[0]) < c.x1 - 1e-6) fail(`escaleras: ${id} sin baranda continua en el borde del corredor junto al pozo de la escalera común`);
          checks++;
          if (id !== "P7" && !plan.rails.some((r) => r.kind === "guard" && r.flight && Math.abs(r.a[1] - (c.y1 + EDGE_OFF)) < 1e-6 && Math.abs(r.b[1] - r.a[1]) < 1e-6 && r.a[2] !== r.b[2]))
            fail(`escaleras: ${id} el tramo B de la escalera común no tiene baranda en el lado norte abierto`);
        }
      }
      // Luisa 11-dic-2026 ("la de 11 inicial no CUAD"): N1 → Piso 2 flight 2 ends EXACTLY on n0, the foot of the
      // 8-tread flight from Piso 2 up — one shared post there, no second post, no reja, no L-shaped opening.
      for (const c of STAIR_CORES) {
        const plan = n1p2RailPlan(c);
        checks++;
        if (Math.abs(n1p2Top(c) - c.n0) > 1e-9) fail(`escaleras: ${c.id} N1→Piso 2 no termina sobre n0 (${n1p2Top(c).toFixed(3)} vs ${c.n0.toFixed(3)})`);
        const top = plan.newels.filter((n) => n.z0 > 4.0);
        checks++;
        if (top.some((n) => Math.abs(n.x - c.n0) > 1e-9 || (Math.abs(n.y - c.yd) > 1e-9 && !(c.id === "core" && Math.abs(n.y - (c.y1 + EDGE_OFF)) < 1e-9)))) fail(`escaleras: ${c.id} hay un pilarote de N1→Piso 2 fuera del pilarote de n0 en el Piso 2`);
        checks++;
        if (top.some((n) => n.draw)) fail(`escaleras: ${c.id} N1→Piso 2 dibuja su propio pilarote en n0 (debe ser el del piso 2, uno solo)`);
        checks++;
        if (plan.rails.some((r) => r.kind !== "wall" && Math.abs(r.a[2] - r.b[2]) < 1e-6 && r.a[2] > 4.0)) fail(`escaleras: ${c.id} queda una reja horizontal en el Piso 2`);
        checks++;
        if (coreSegs(c, FLOOR_Z.P2 + 0.1, true).some((g) => Math.abs(g[1] - g[3]) < 1e-6 && Math.abs(g[1] - (c.yd + 0.05)) < 0.02 && Math.min(g[0], g[2]) < c.n0 - 0.1))
          fail(`escaleras: ${c.id} una barrera invisible cierra el paso de la llegada N1→Piso 2`);
        // treads: 11 + 10, tread ≥ 0.20 and 2R + T within 0.55–0.70 (the well leaves 2.50 / 2.10 m for them)
        const R = riserOf(0);
        for (const T of [n1p2Tread1(c), n1p2Tread2(c)]) {
          checks++;
          if (T < 0.2 || 2 * R + T < 0.55 || 2 * R + T > 0.7) fail(`escaleras: ${c.id} N1→Piso 2 huella ${T.toFixed(3)} m fuera de rango`);
        }
      }
      console.log("escaleras: N1→Piso 2 (11 + 10 huellas) llega exactamente a n0: un solo pilarote compartido con el Piso 2 → 3, sin reja ni abertura en L");
      console.log(`escaleras (U, común y emergencia, S3→P7 y N1→P2): ${nr} pasamanos, ${nPosts} pilarotes (uno por piso en el ojo, sin dobles), cada uno sigue un solo tramo o descanso, terminan en pilarote/muro, sin cruces ni piezas sueltas`);
    }

    // Luisa 4-dic-2026: every door square to its wall, flat head, leaves fitted to the frame
    {
      const every = [...DOORS, ...PARKING_DOORS, ...TOWER_FIRE_DOORS, ...APT_DOORS()];
      let n = 0;
      for (const d of every) {
        if (d.kind === "gate" || d.kind === "park") continue;
        const hs = d.leaves.map((l) => l.height);
        checks++;
        if (Math.max(...hs) - Math.min(...hs) > 0.005) fail(`puertas: ${d.id} hojas de alturas distintas (escalón en la cabeza)`);
        for (const l of d.leaves) {
          checks++;
          // square to its own wall: axis walls → multiple of 90°; tower apartment walls run a few
          // degrees off-axis, so their leaf must match the frame direction built from that wall
          const ab = aptBuilt().find((q) => q.def.id === d.id);
          const ref = ab ? -Math.atan2(ab.uy, ab.ux) : null;
          const q = l.baseYaw / (Math.PI / 2);
          const dq = ref === null ? Math.abs(q - Math.round(q)) : Math.abs(Math.sin(l.baseYaw - ref));
          if (dq > 1e-3) fail(`puertas: ${d.id} hoja sesgada respecto al muro (${l.baseYaw})`);
          const w = Math.max(l.rect.x1 - l.rect.x0, l.rect.y1 - l.rect.y0);
          checks++;
          if (Math.abs(w - l.len) > 0.02) fail(`puertas: ${d.id} hoja ${l.id} no coincide con su vano (${w.toFixed(3)} vs ${l.len.toFixed(3)})`);
          checks++;
          if (l.height < 2.0 || l.height > 2.4) fail(`puertas: ${d.id} altura de hoja fuera de rango`);
        }
        n++;
      }
      // N1: head piece starts exactly at the leaf top (no see-through slot)
      const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/nivel1/estructura.ts"), "utf8");
      checks++;
      if (!/put\(headMat, box\(ox0, h, oy0, ox1, h \+ 0\.06, oy1\)\)/.test(src)) fail("puertas: N1 sin cabezal a ras de la hoja");
      console.log(`puertas: ${n} con cabeza horizontal, hojas a escuadra del muro y del ancho del vano, sin ranura sobre la hoja`);
    }

    // Recorrido: an open apartment leaf must not pass through a wall, the closed leaf
    // must sit in the opening (not inside the wall), and a balcony door must have glass
    // to the floor — no opaque paint plate across the pane.
    {
      let openHits = 0;
      let closedBuried = 0;
      let bare = 0;
      for (const b of aptBuilt()) {
        const l = b.def.leaves[0];
        const walls = towerPlan(b.floor).walls.filter((w) => !w.railing);
        const inside = (x: number, y: number) => walls.some((w) => pointInRingT(x, y, w.ring));
        const a0 = Math.atan2(b.uy, b.ux);
        const ang = l.swing ?? Math.PI / 2;
        const a = a0 + l.sign * ang;
        const ox = Math.cos(a);
        const oy = Math.sin(a);
        let hit = false;
        for (let i = 3; i <= 8 && !hit; i++) {
          const s = (l.len * i) / 8;
          for (const k of [0, 0.018, -0.018]) {
            if (inside(l.pivot[0] + ox * s - oy * k, l.pivot[1] + oy * s + ox * k)) hit = true;
          }
        }
        checks++;
        if (hit) {
          openHits++;
          if (openHits <= 6) fail(`puerta ${b.def.id} (${b.def.label}): la hoja abierta atraviesa un muro`);
        }
        const mx = l.pivot[0] + b.ux * l.len * 0.55;
        const my = l.pivot[1] + b.uy * l.len * 0.55;
        checks++;
        if (inside(mx, my)) {
          closedBuried++;
          if (closedBuried <= 4) fail(`puerta ${b.def.id}: la hoja cerrada queda dentro del muro`);
        }
      }
      for (const id of TOWER_IDS) {
        const p = towerPlan(id);
        for (const w of [...p.windows, ...(p.glazing ?? [])]) {
          if (openingSill(id, w) !== 0) continue;
          const mx = (w.x0 + w.x1) / 2;
          const my = (w.y0 + w.y1) / 2;
          const z = floorZOf(id);
          const covered = aptPaintPieces(id).some((b) => {
            const h = z + 1.2;
            if (h < b.z0 + 0.02 || h > b.z1 - 0.02) return false;
            const dx = mx - b.cx;
            const dy = my - b.cy;
            return Math.abs(dx * b.ux + dy * b.uy) <= b.len / 2 && Math.abs(dx * b.uy - dy * b.ux) <= b.T / 2 + 0.004;
          });
          checks++;
          if (covered) {
            bare++;
            if (bare <= 4) fail(`balcón ${id}: pintura opaca tapa el vidrio en (${mx.toFixed(2)}, ${my.toFixed(2)})`);
          }
        }
      }
      const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/torre/index.ts"), "utf8");
      const park = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/fachadas/balcones.ts"), "utf8");
      checks++;
      if (!src.includes('"glazing"') || !park.includes('"glazing"')) fail("balcón: las puertas-ventana no usan el vidrio con reflejo (glazing)");
      console.log(`recorrido: hojas abiertas fuera de muros (${openHits} fallos), cerradas en el vano (${closedBuried}), vidrio de balcón sin placa opaca (${bare})`);
    }

    // Luisa 4-dic-2026 (ajustes): terrace dividers, ventiladero grilles, tile roof, no lámina, rear plate
    {
      const inObs = (id: TowerId, x: number, y: number) => towerCollision(id).obstacles.some((r) => pointInRing(x, y, r));
      // P5 terrace dividers on the party-wall / pilaster lines, from the parapet to the set-back front
      checks++;
      if (TERRACE_DIVIDERS.length !== 2 || TERRACE_DIVIDER_H < 1.0 || TERRACE_DIVIDER_H > 1.2) fail("torre: muritos de la terraza P5");
      for (const d of TERRACE_DIVIDERS) {
        checks++;
        if (d.y0 > 0.16 || d.y1 < TERRACE_Y - 0.01 || !inObs("P5", (d.x0 + d.x1) / 2, 1.6)) fail(`torre: murito P5 x ${d.x0} no separa la terraza`);
      }
      // ventiladeros (Luisa 4-dic-2026, 2nd round): NO grille inside; the corridor side is a wall
      // (collision + rendered) meeting the walls either side; shafts stay open (slab hole)
      const idx0 = readFileSync(join(root, "src/scene/torre/index.ts"), "utf8");
      checks++;
      if (/grille\(put, v\./.test(idx0) || !/put\("stucco", box\(r\.x0, z, r\.y0, r\.x1, ceil, r\.y1\)\)/.test(idx0)) fail("torre: reja interior en el corredor de un ventiladero (debe ser muro)");
      for (const v of VENTILADEROS) {
        const r = ventWallRect(v);
        for (const id of TOWER_IDS) {
          const p = towerPlan(id);
          const tc = towerCollision(id);
          const inWall = (x: number, y: number) => tc.walls.some((w) => pointInRing(x, y, w));
          checks++;
          for (const x of [r.x0 + 0.03, (r.x0 + r.x1) / 2, r.x1 - 0.03]) if (!inWall(x, (r.y0 + r.y1) / 2)) fail(`torre: ${id} muro del ventiladero (${v.hole.x0}) no cierra en x ${x.toFixed(2)}`);
          const ym = (r.y0 + r.y1) / 2;
          const dwgWall = (x: number) => p.walls.some((w) => pointInRing(x, ym, w.ring));
          checks++;
          if (!dwgWall(r.x0 + 0.01) || !dwgWall(r.x1 - 0.01)) fail(`torre: ${id} el muro del ventiladero (${v.hole.x0}) no empata con los muros del plano`);
        }
        checks++;
        if (!slabHoles().some((h) => h.x0 === v.hole.x0 && h.y0 === v.hole.y0)) fail("torre: ventiladero tapado por la losa");
        checks++;
        if (v.hole.y1 > r.y0 + 1e-9) fail("torre: muro del ventiladero sobre el vacío");
      }
      // the one grille of the building: exterior, flush with the façade (on the slab edge, the
      // outer face within 3 cm of it), floor to floor on every floor, one design
      checks++;
      if (!/for \(const g of exteriorGrilles\(id\)\) grille\(put, g\.a, g\.b, z, nextZ\(id\)\)/.test(idx0) || (idx0.match(/grille\(put,/g) ?? []).length !== 1)
        fail("torre: rejas en más de un lugar o sin la reja exterior");
      for (const id of TOWER_IDS) {
        checks++;
        if (exteriorGrilles(id).length !== 1) fail(`torre: ${id} sin la reja exterior`);
      }
      for (const id of TOWER_IDS)
        for (const g of exteriorGrilles(id)) {
          const ring = towerPlan(id).slab;
          if (!ring) continue;
          const mx = (g.a[0] + g.b[0]) / 2;
          const my = (g.a[1] + g.b[1]) / 2;
          // inside the slab by the centre, outside it 4 cm further out (flush with the edge)
          const L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
          const nx = -(g.b[1] - g.a[1]) / L;
          const ny = (g.b[0] - g.a[0]) / L;
          const ins = (x: number, y: number) => pointInRing(x, y, ring);
          const o = ins(mx + nx * 0.2, my + ny * 0.2) ? -1 : 1; // outward sign
          checks++;
          if (!ins(mx, my) || ins(mx + o * nx * 0.06, my + o * ny * 0.06)) fail(`torre: ${id} la reja exterior no está al ras de la fachada`);
        }
      // tile roof: four inward planes, none over the void (all facet points outside the gutter rectangle)
      const facets = roofFacets();
      const I = ROOF_GUTTER_RECT;
      checks++;
      if (facets.length !== 4) fail(`torre: cubierta de teja con ${facets.length} faldones`);
      let area = 0;
      for (const f of facets) {
        for (const [x, y] of f.ring) {
          checks++;
          if (x > I.x0 + 0.001 && x < I.x1 - 0.001 && y > I.y0 + 0.001 && y < I.y1 - 0.001) fail(`torre: teja sobre el vacío en (${x.toFixed(2)}, ${y.toFixed(2)})`);
        }
        let a = 0;
        for (let i = 0; i < f.ring.length; i++) a += f.ring[i][0] * f.ring[(i + 1) % f.ring.length][1] - f.ring[(i + 1) % f.ring.length][0] * f.ring[i][1];
        area += Math.abs(a) / 2;
      }
      checks++;
      if (roofTileZ((TOWER_VOID.x0 + TOWER_VOID.x1) / 2, 3.3) <= roofTileZ((TOWER_VOID.x0 + TOWER_VOID.x1) / 2, I.y0 - 0.1)) fail("torre: la teja no cae hacia el vacío");
      checks++;
      if (area < 600) fail(`torre: cubierta de teja cubre solo ${area.toFixed(0)} m²`);
      const roofSrc = readFileSync(join(root, "src/scene/torre/cubierta.ts"), "utf8");
      checks++;
      if (!/put\("roofTile", g\)/.test(roofSrc) || !/holedPlate\(top\.slab, \[r\(TOWER_VOID\)/.test(roofSrc)) fail("torre: cubierta sin teja o con el vacío tapado");
      // P5: no party-wall panel ("lámina") on the terrace
      const idx = readFileSync(join(root, "src/scene/torre/index.ts"), "utf8");
      checks++;
      if (!/id === "P5" \? clipAboveY\(a, b, TERRACE_Y\)/.test(idx)) fail("torre: la lámina de medianera sigue sobre la terraza del P5");
      // rear N1 terrace: plate ends at the street face of the wall, planters to the west end
      const lv = readFileSync(join(root, "src/scene/core/levels.ts"), "utf8");
      const post = readFileSync(join(root, "src/scene/fachadas/posterior.ts"), "utf8");
      checks++;
      if (!/REAR_PLATE_EDGE = \+\(geom\.footprint\.depth \+ 0\.22\)/.test(lv) || !/return clipped;/.test(lv)) fail("terraza posterior: la placa sobresale de las jardineras");
      checks++;
      if (!/PLANTER_X0 = 0;/.test(post) || !/hangingPlanters\(put, pRuns, skip\)/.test(post)) fail("terraza posterior: las jardineras no terminan el voladizo");
      lines.push(`ajustes Luisa: P5 terraza con 2 muritos (h ${TERRACE_DIVIDER_H}) en las pilastras; ${VENTILADEROS.length} ventiladeros × ${TOWER_IDS.length} pisos cerrados hacia el corredor con muro (sin rejas adentro, abiertos al aire); una sola reja, exterior y al ras de la fachada, en la ranura oeste del ventiladero (pisos 2–7); cubierta de teja hacia el vacío ${facets.length} faldones ${area.toFixed(0)} m², vacío sin tapar; sin lámina en la terraza del P5; placa posterior N1 hasta la cara del muro (D + 0.22), jardineras hasta x = 0`);
    }
    for (const s of lines) console.log(`torre: ${s}`);
    console.log(`torre: cubierta N+${ROOF_Z.toFixed(2)}; escaleras y ascensores N1 → piso 7; vistas Ir a… Piso 2–7 con corte de los pisos de encima`);
  }
  for (const s of lines) console.log(`vertical: ${s}`);
}

function fmtTower(z: number) {
  return `N+${z.toFixed(2)}`;
}

// ---- Apartment paint sweep: every face visible from inside a unit's rooms is warm white, never corridor stucco
{
  let probes = 0;
  let missed = 0;
  const outdoor = /balc|terraza|patio|vac[ií]o|jard/;
  for (const id of TOWER_IDS) {
    const p = towerPlan(id);
    const pieces = aptPaintPieces(id);
    const solids: Array<{ ring: number[][]; bands: Array<[number, number]>; wall: boolean; win?: { axis: "x" | "y"; ins: number[] } }> = aptSolids(id).map((o) => ({ ring: o.ring, bands: o.bands, wall: o.wall }));
    const z = floorZOf(id);
    // window sill / head prisms
    for (const w of [...p.windows, ...p.glazing]) {
      const ring = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]];
      const mxw = (w.x0 + w.x1) / 2;
      const myw = (w.y0 + w.y1) / 2;
      const ins = [-1, 1].filter((sg) => aptIndoor(id, mxw + (w.axis === "x" ? 0 : sg * 0.5), myw + (w.axis === "x" ? sg * 0.5 : 0)));
      const sill = openingSill(id, w);
      const bands: Array<[number, number]> = [];
      if (sill > 0.08) bands.push([0, Math.max(0.05, sill - 0.02)]);
      bands.push([T_WIN_HEAD + 0.02, Math.min(2.5, ceilingZOf(id) - z - 0.03)]);
      solids.push({ ring, bands, wall: false, win: { axis: w.axis, ins } });
    }
    const gaps = p.doors.filter((d) => d.gap).map((d) => d.gap!);
    const aptDoorsHere = aptBuilt().filter((b) => b.floor === id);
    const covered = (x: number, y: number, h: number) =>
      pieces.some((b) => {
        if (h < b.z0 - 0.012 || h > b.z1 + 0.012) return false;
        const dx = x - b.cx;
        const dy = y - b.cy;
        return Math.abs(dx * b.ux + dy * b.uy) <= b.len / 2 + 0.012 && Math.abs(dx * b.uy - dy * b.ux) <= b.T / 2 + 0.012;
      });
    const room = (x: number, y: number) => {
      if (!apartmentAt(id, x, y)) return false;
      const n = (towerRoomAt(id, x, y) ?? "").toLowerCase();
      if (!n || outdoor.test(n)) return false;
      return !solids.some((o) => o.wall && pointInRing(x, y, o.ring)) && !gaps.some((g) => pointInRing(x, y, g));
    };
    let shown = 0;
    for (const sol of solids) {
      const r = sol.ring;
      for (let i = 0; i < r.length; i++) {
        const a = r[i];
        const b = r[(i + 1) % r.length];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.03) continue;
        const ux = (b[0] - a[0]) / L;
        const uy = (b[1] - a[1]) / L;
        for (let t = Math.min(0.06, L / 2); t < L - 0.02 || t === L / 2; t += 0.2) {
          const mx = a[0] + ux * t;
          const my = a[1] + uy * t;
          for (const sg of [1, -1]) {
            const nx = sg * uy;
            const ny = -sg * ux;
            if (pointInRing(mx + nx * 0.02, my + ny * 0.02, r)) continue;
            if (solids.some((o) => o.ring !== r && (o.wall || L < 0.2) && (pointInRing(mx + nx * 0.02, my + ny * 0.02, o.ring) || (L < 0.2 && pointInRing(mx + nx * 0.045, my + ny * 0.045, o.ring))))) continue;
            if (sol.win && Math.abs(sol.win.axis === "x" ? ny : nx) > 0.5 && !sol.win.ins.includes(Math.sign(sol.win.axis === "x" ? ny : nx))) continue;
            if (![0.1, 0.25, 0.5].some((o) => room(mx + nx * o, my + ny * o)) || (!sol.wall && (!room(mx + nx * 0.6, my + ny * 0.6) || !aptIndoor(id, mx + nx * 0.5, my + ny * 0.5)))) continue;
            if (sol.wall && aptInGap(mx, my, aptDoorsHere, 0.03)) continue;
            for (const [h0, h1] of sol.bands)
              for (const f of [0.15, 0.5, 0.85]) {
                const h = z + h0 + (h1 - h0) * f;
                probes++;
                if (!covered(mx + nx * 0.008, my + ny * 0.008, h)) {
                  missed++;
                  if (process.env.PAINT_DUMP) console.log(`MISS ${id} ${sol.wall ? "wall" : "other"} L${L.toFixed(2)} (${mx.toFixed(2)},${my.toFixed(2)}) n(${nx.toFixed(0)},${ny.toFixed(0)}) h${(h - z).toFixed(2)} ${towerRoomAt(id, mx + nx * 0.25, my + ny * 0.25)}`);
                  if (shown++ < 4) fail(`pintura apto: ${id} cara en estuco de corredor dentro de ${towerRoomAt(id, mx + nx * 0.25, my + ny * 0.25)} (${mx.toFixed(2)}, ${my.toFixed(2)}) h ${(h - z).toFixed(2)}`);
                }
              }
          }
        }
      }
    }
  }
  checks++;
  console.log(`pintura apto: ${probes} muestras de caras interiores (muros, dinteles, antepechos, vanos), ${missed} sin pintura`);
}

{
  // (t66) Parque de Cocorná según la foto aérea desde el techo: iglesia AL FONDO de frente a la
  // fachada (no a los costados), costados de Edificio Parque libres, casetas en el borde cercano,
  // kiosco a la izquierda del centro (+x), calle comercial a la izquierda, árboles a la derecha.
  const ent: string[] = [];
  checks++;
  if (!(CHURCH.cx > FACADE_X0 && CHURCH.cx < FACADE_X1)) fail(`entorno: la iglesia no queda frente a la fachada (x = ${CHURCH.cx})`);
  if (!(CHURCH.foot <= PK.parkY0 - 8 && CHURCH.fy < CHURCH.foot && CHURCH.back < CHURCH.fy)) fail("entorno: la iglesia no queda al fondo, al otro lado del parque, mirando al edificio");
  if (CHURCH.x0 < FACADE_X0 - 12 || CHURCH.x1 > FACADE_X1 + 12) fail("entorno: la iglesia se corre hacia un costado");
  // ninguna edificación del entorno a los costados ni a la altura de la Calle 21 (todas más allá de ella)
  const rects: Array<[string, number, number, number, number]> = [
    ["iglesia", CHURCH.x0, CHURCH.back, CHURCH.x1, CHURCH.foot],
    ["casa 3a (izquierda de la iglesia)", CASA_IZQ.x0, CASA_IZQ.fy - CASA_IZQ.depth, CASA_IZQ.x1, CASA_IZQ.fy],
    ["casa 3b (derecha de la iglesia)", CASA_DER.x0, CASA_DER.fy - CASA_DER.depth, CASA_DER.x1, CASA_DER.fy],
    ["San Miguel", SAN_MIGUEL.x0, SAN_MIGUEL.fy - SAN_MIGUEL.depth, SAN_MIGUEL.x1, SAN_MIGUEL.fy],
    ["remate Cl. 21 (Molinos & Pan, Las Acacias)", PEATONAL.rowX, ROW_Y1, PEATONAL.rowX + 13, ROW_Y0],
    ["fila del fondo (Cl. 21)", PEATONAL.rowX, FONDO.y1, PEATONAL.rowX + 13, FONDO.y0],
  ];
  // (t68) solo la fila del otro lado de la Cl. 21 (x ≥ 56.5, a > 25 m del lote) puede quedar a la
  // altura de la calle frontal, cerrando el fondo de la calle; entre el lote y la Cl. 21 nada construido
  const lotEast = PW + 2.6;
  checks++;
  if (FONDO.y0 > STREET_AXIS_Y + 1e-6 || PEATONAL.rowX - lotEast < 30) fail("entorno: hay edificios del fondo al norte del eje de la calle o demasiado cerca del lote");
  for (const [n, x0, , x1, y1] of rects) {
    checks++;
    if (y1 > PK.parkY1 - 1.5) {
      if (x0 < PEATONAL.x1 + 2 || x0 - lotEast < 25) fail(`entorno: ${n} queda a la altura del edificio sin la Cl. 21 de por medio (x = ${x0.toFixed(2)}…${x1.toFixed(2)}, y = ${y1.toFixed(2)}): los costados deben estar libres`);
      if (y1 > FONDO.northEnd) fail(`entorno: ${n} sigue al norte a lo largo del costado del edificio (y = ${y1.toFixed(2)})`);
    }
  }
  checks++;
  if (!(FONDO.y0 < PK.northY && FONDO.y0 > FONDO.y1 && FONDO.y1 > PK.stY0 - 6) || Math.abs(FONDO.y0 - STREET_AXIS_Y) > 1e-6 || Math.abs(FONDO.y1 - ROW_Y0) > 1e-6)
    fail("entorno: la fila del fondo no arranca en el eje de la calle frente al edificio o no empalma con la fila frente al parque");
  {
    const fd = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/fondoCl21.ts"), "utf8");
    const kq = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/kiosco.ts"), "utf8");
    checks++;
    // (t73→t74) cinco edificios E2–E6 (sin E1 COOPICREDITO, que está al otro lado de la calle): la fila arranca con E2 en el eje
    const ftx = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/filaTexturas.ts"), "utf8");
    const want: Array<[string, number, number, number]> = [["E2", 6.5, 4, 14], ["E3", 7, 3, 12], ["E4", 5.5, 5, 17], ["E5", 6.5, 4, 14], ["E6", 8, 5, 17]];
    checks++;
    if (FONDO_SPEC.length !== 5 || FONDO.lens.length !== 5 || FONDO_SPEC[0].id !== "E2") fail("entorno: la fila del fondo debe tener 5 edificios, del arcoíris (E2) a los balcones azules (E6), sin COOPICREDITO");
    want.forEach(([id, len, fl, h], i) => {
      const e = FONDO_SPEC[i];
      checks++;
      if (!e || e.id !== id || Math.abs(e.len - len) > 0.51 || e.floors !== fl || Math.abs(e.height - h) > 1.0)
        fail(`entorno: ${id} de la fila del fondo fuera de medidas (ancho ${e?.len}, pisos ${e?.floors}, altura ${e?.height})`);
    });
    checks++;
    if (/function e1\(/.test(fd) || /COOPICREDITO/.test(ftx) || /sCoopicredito/.test(fd) || !/function e2\(/.test(fd) || !/function e6\(/.test(fd) || !/rail\(p, -len \+ 0\.12, -0\.12, L1 \+ 0\.02, 1\.02, "u", arco/.test(fd)) fail("entorno: faltan los edificios modelados / balcón arcoíris de balaustres individuales");
    for (const s of ["EL TRAPICHE", "PLANEX", "CASCADAS", "SAZÓN CASERO", "VENUS", "FLOTA GRANADA", "Castor", "BALCÓN DE PIPE", '"Piso"', "RAÍCES", "MERCA BARATO"]) {
      checks++;
      if (!ftx.includes(s)) fail(`entorno: falta el letrero «${s}» de la fila del fondo`);
    }
    for (const s of ["sTrapiche", "sPlanex", "sCascadas", "sVenus", "sFlota", "sPipeBar", "sRestLima", "sRestBlanco", "sRaices", "sMerca", "fMatera", "fBanderines", "fFranjas"]) {
      checks++;
      if (!fd.includes('"' + s)) fail(`entorno: el material «${s}» no se usa en la fila del fondo`);
    }
    checks++;
    if (!/pkRojoBal/.test(kq) || !/a0: \(92 \* Math\.PI\)/.test(kq)) fail("entorno: la escalera del kiosco debe tener balaustres rojos y blancos y mirar a la calle del edificio");
    checks++;
    // (t74) estado ago-2025: sin pendón ni textos inventados en el kiosco; losa verde grisáceo, pies derechos ocre
    if (/ZONA VERDE|tZonaVerde|banderines\(|tLetrero/.test(kq) || !/tLosaVerdeGris/.test(kq) || !/tPosteOcre/.test(kq)) fail("entorno: el kiosco debe ir como en la foto de ago-2025 (sin pendón, losa verde grisáceo, pies derechos ocre)");
    checks++;
    if (PALMS.length !== 0 || /palma\(/.test(fd)) fail("entorno: no hay palmas en el parque ni en las materas de la Cl. 21");
  }
  checks++;
  // (t74) la fila arranca al PIE de la escalera del kiosco (puesto de comidas) y sigue en una
  // sola línea hacia −x; delante y a la izquierda (+x) del kiosco la plaza queda abierta
  const cx0 = casetaX0(CASETAS.n - 1);
  const cx1 = casetaX0(0) + CASETAS.w;
  const footX = KIOSK.x + 7.05 * Math.cos((92 * Math.PI) / 180);
  const footY = KIOSK.y + 7.65;
  if (CASETAS.n < 5 || casetaX0(1) >= casetaX0(0) || PUESTO.x0 > footX || PUESTO.x1 < footX || Math.abs(PUESTO.y0 - footY) > 0.5 || cx1 > PUESTO.x0)
    fail("entorno: la fila de casetas debe arrancar en el puesto al pie de la escalera del kiosco y seguir hacia −x");
  checks++;
  if (cx1 > KIOSK.x || PUESTO.x1 > KIOSK.x + 2 || CASETAS.front - CASETAS.d < KIOSK.y + KIOSK.platR - 0.8 || CASETAS.front > PK.parkY1 - 3)
    fail("entorno: casetas delante o a la izquierda del kiosco (esa zona es plaza abierta)");
  checks++;
  if (!(KIOSK.x > FACADE_CX && KIOSK.x < FACADE_CX + 12)) fail("entorno: el kiosco debe ir a la izquierda del centro (+x)");
  checks++;
  if (!(CIRCLE.x > KIOSK.x + KIOSK.platR + CIRCLE.r && GOAL.x > CIRCLE.x && GOAL.y > CIRCLE.y)) fail("entorno: círculo blanco / arco de microfútbol fuera de la izquierda del kiosco");
  checks++;
  const right = TREES.filter((t) => t[0] < FACADE_CX).length;
  if (right < TREES.length - 2 || !TREES.some((t) => t[3] >= 10 && t[1] < KIOSK.y && t[0] < KIOSK.x)) fail("entorno: los árboles grandes deben dominar la mitad derecha, con el árbol enorme detrás del kiosco");
  {
    // (t83) árboles de sombra tropicales procedimentales (sin árboles de bolas), jardineras
    // elevadas de ladrillo con reja verde, una sola palma (de abanico, lado Cl. 20) y el interior
    // de las fotos: letras COCORNÁ, camas elásticas, graderío, kiosquito verde, puestos, motos.
    const here = dirname(fileURLToPath(import.meta.url));
    const pq = readFileSync(join(here, "../src/scene/entorno/parqueCocorna.ts"), "utf8");
    const mob = readFileSync(join(here, "../src/scene/entorno/mobiliario.ts"), "utf8");
    const arb = readFileSync(join(here, "../src/scene/entorno/arboles.ts"), "utf8");
    const pp = readFileSync(join(here, "../src/scene/entorno/parqueProps.ts"), "utf8");
    checks++;
    if (TREES.length < 10 || TREE_KIND.length !== TREES.length) fail("entorno: el parque debe tener ≥ 10 árboles de sombra con su forma (TREE_KIND)");
    checks++;
    if (!["multi", "horqueta", "aletones"].every((k) => TREE_KIND.includes(k as "multi"))) fail("entorno: faltan formas de árbol (multitallo, horqueta baja, aletones)");
    checks++;
    if (TREES.some(([, , H, R]) => H < 15 || H > 25 || R < 6)) fail("entorno: los árboles deben medir 15–25 m con copas anchas");
    checks++;
    if (/\barbol\(|\bpalma\(|clump\(/.test(pq) || /export function (arbol|palma)\(/.test(mob) || /clump/.test(arb)) fail("entorno: quedan árboles / palmas de bolas (arbol/palma/clump)");
    checks++;
    if (!/arbolTropical\(put/.test(pq) || !/alphaTest/.test(arb) || !/vertexColors: true/.test(arb) || !/function branch\(/.test(arb) || !/normalMap/.test(arb)) fail("entorno: los árboles deben ser procedimentales (ramas recursivas con corteza y tarjetas de hojas recortadas)");
    const sigs = new Set<string>();
    TREES.forEach(([x, y, H, R], i) => {
      let cards = 0;
      let bark = 0;
      let first = "";
      const put = (n: string, g: { getAttribute: (k: string) => { count: number; array: ArrayLike<number> } }) => {
        const at = g.getAttribute("position");
        if (n === "aCorteza") bark += at.count / 3;
        else if (n.startsWith("aHoja")) {
          cards += at.count / 6;
          if (!first) first = Array.from(at.array).slice(0, 3).map((v) => (v - (v === at.array[0] ? x : v === at.array[2] ? y : 0)).toFixed(2)).join(",");
        }
      };
      const nCards = arbolTropical(put as never, { x, y, g0: 0, H, R, seed: 17 + i * 101, kind: TREE_KIND[i] });
      checks++;
      if (nCards < 900 || Math.abs(nCards - cards) > 0.5 || bark < 2000) fail("entorno: árbol " + i + " con muy pocas hojas o ramas (" + nCards + " tarjetas, " + bark + " triángulos de corteza)");
      sigs.add(nCards + ":" + first);
    });
    checks++;
    if (sigs.size !== TREES.length) fail("entorno: dos árboles salen iguales (cada uno debe tener su semilla)");
    checks++;
    const jh = Number((pp.match(/export const JARD_H = ([0-9.]+);/) ?? [])[1]);
    const fnJ = pp.slice(pp.indexOf("export function jardineraElevada("), pp.indexOf("function plantasJardinera("));
    if (!(jh >= 0.4 && jh <= 0.6) || !/rejaBarrotes\(put/.test(fnJ) || !/"fLadrillo"/.test(fnJ) || !/"pkConcreto"/.test(fnJ) || !/arbusto\(/.test(pp) || !/cubresuelo\(/.test(pp))
      fail("entorno: las jardineras deben ser de ladrillo a la vista (0.4–0.6 m) con remate de concreto, reja verde, arbustos y cubresuelo");
    checks++;
    if ((pq.match(/jardineraElevada\(put/g) ?? []).length < 2 || !/jardineraElevadaRect\(put/.test(pq) || /jardineraCircular\(|jardineraRect\(/.test(pq)) fail("entorno: cada árbol, la palma y las jardineras alargadas van en jardineras elevadas con reja");
    TREES.forEach(([x, y], i) => {
      const [rx, ry] = planterR(i);
      checks++;
      if (x - rx < PK.parkX0 || x + rx > PK.parkX1 || y - ry < PK.parkY0 || y + ry > PK.parkY1) fail("entorno: la jardinera del árbol " + i + " se sale del parque");
      TREES.forEach(([x2, y2], j) => {
        if (j <= i) return;
        const [rx2] = planterR(j);
        if (Math.hypot(x - x2, y - y2) < Math.max(rx, ry) + rx2 + 0.3) fail("entorno: jardineras de los árboles " + i + " y " + j + " se cruzan");
      });
    });
    checks++;
    if (PALMS.length !== 0 || (pq.match(/palmaAbanico\(put/g) ?? []).length !== 1 || FAN_PALM[1] > PK.parkY0 + 4) fail("entorno: una sola palma (de abanico) y en el lado de la Cl. 20");
    for (const [what, re] of [
      ["letras COCORNÁ", /letrasCocorna\(put/],
      ["camas elásticas", /trampolinRect\(put[\s\S]*trampolinRedondo\(put[\s\S]*trampolinRedondo\(put/],
      ["valla blanca", /vallaBlanca\(put/],
      ["graderío", /graderio\(put/],
      ["kiosquito de techo verde", /pergolaVerde\(put/],
      ["puestos de la esquina", /toldoLona\(put[\s\S]*puestoLamina\(put[\s\S]*carroInox\(put[\s\S]*sombrillaVendedor\(put/],
      ["conos", /cono\(put/],
      ["postes cuello de cisne", /posteCisne\(put/],
      ["camionetas blancas", /camioneta\(put[\s\S]*camioneta\(put/],
      ["senderos de adoquín rojo", /ppAdoquinRojo/],
    ] as Array<[string, RegExp]>) {
      checks++;
      if (!re.test(pq)) fail("entorno: falta " + what + " en el parque");
    }
    checks++;
    const rows = motoRows();
    if (rows.sur.length + rows.oeste.length < 60 || rows.sur.some(([, y]) => y > PK.parkY0) || rows.oeste.some(([x]) => x > PK.parkX0)) fail("entorno: deben ir decenas de motos en filas sobre los andenes de la Cl. 20 y la calle occidental");
    checks++;
    if (!/ÁRBOL|tilde de la Á/.test(pp)) fail("entorno: las letras deben decir COCORNÁ con tilde");
    checks++;
    if (freeSpot(11.5, -37, 0.5) || freeSpot(FAN_PALM[0], FAN_PALM[1], 0.3)) fail("entorno: freeSpot no respeta las jardineras");
    {
      // (t84) sitios marcados por el cliente: 1 = cama rectangular donde estaba la redonda de borde
      // azul (+x, al norte del kiosco); 2 = redonda de postes rojos con globos y letras COCORNÁ
      // frente a la iglesia, mirando a la iglesia; 3 = redonda verde y valla blanca en la esquina
      // −x / −y. Exactamente 3 camas elásticas y unas letras en todo el parque.
      const T = TRAMPOLINES;
      const nRect = (pq.match(/trampolinRect\(put/g) ?? []).length;
      const nRound = (pq.match(/trampolinRedondo\(put/g) ?? []).length;
      const nLet = (pq.match(/letrasCocorna\(put/g) ?? []).length;
      const nBar = (pq.match(/vallaBlanca\(put/g) ?? []).length;
      checks++;
      if (nRect + nRound !== 3 || nRect !== 1 || nRound !== 2) fail("entorno: deben haber exactamente 3 camas elásticas (1 rectangular + 2 redondas), hay " + (nRect + nRound));
      checks++;
      if (nLet !== 1 || nBar !== 1) fail("entorno: unas solas letras COCORNÁ y una sola valla blanca");
      checks++;
      if (!/trampolinRect\(put, T\.cuadrado\.x/.test(pq) || Math.hypot(T.cuadrado.x - 40.5, T.cuadrado.y + 37.6) > 1.0 || !(T.cuadrado.x > KIOSK.x + KIOSK.platR && T.cuadrado.y < KIOSK.y))
        fail("entorno: sitio 1: la cama rectangular debe ir donde estaba la redonda (+x, al norte del kiosco)");
      checks++;
      if (!/trampolinRect\([^;]*"ppPosteAmarillo", "ppNegro"\)/.test(pq)) fail("entorno: sitio 1: la cama rectangular lleva postes amarillos y lona oscura");
      const churchAxis = 17.7;
      checks++;
      if (!/trampolinRedondo\(put, T\.redondo\.x/.test(pq) || !/letrasCocorna\(put, LETRAS\.x, LETRAS\.y/.test(pq)) fail("entorno: sitio 2: faltan la cama redonda o las letras");
      checks++;
      if (Math.abs(T.redondo.x - churchAxis) > 6.5 || Math.abs(LETRAS.x - churchAxis) > 4 || T.redondo.y > PK.parkY0 + 6 || LETRAS.y > PK.parkY0 + 3.5)
        fail("entorno: sitio 2: la cama redonda y las letras deben ir en el borde norte, frente a la iglesia");
      checks++;
      if (!(LETRAS.y < T.redondo.y) || Math.hypot(T.redondo.x - LETRAS.x, T.redondo.y - LETRAS.y) > 9) fail("entorno: sitio 2: las letras van al lado iglesia de la cama redonda, junto a ella");
      checks++;
      if (Math.abs(LETRAS.a - Math.PI) > 1e-6 || !/letrasCocorna\(put, LETRAS\.x, LETRAS\.y, parkZ\(LETRAS\.x\) \+ 0\.012, LETRAS\.a\)/.test(pq))
        fail("entorno: sitio 2: las letras deben mirar hacia la iglesia (frente a −y)");
      checks++;
      if (!(T.redondo.x > LETRAS.x + LETRAS.len / 2 - 0.5)) fail("entorno: sitio 2: la cama redonda va a la izquierda de las letras vista desde dentro del parque (+x)");
      checks++;
      if (!/trampolinRedondo\(put, T\.redondo\.x[^;]*"ppPosteRojo"[^;]*"ppRojoPad"[^;]*, true\)/.test(pq)) fail("entorno: sitio 2: la cama redonda lleva postes rojos con globos y borde rojo");
      checks++;
      if (LETRAS.y - LETRAS.d / 2 < PK.parkY0 + 0.3 || (LETRAS.y + LETRAS.d / 2 > BEDS[1][1] && LETRAS.x + LETRAS.len / 2 > BEDS[1][0] && LETRAS.x - LETRAS.len / 2 < BEDS[1][2]))
        fail("entorno: sitio 2: las letras se salen del parque o pisan la jardinera frente a la iglesia");
      checks++;
      if (!/trampolinRedondo\(put, T\.verde\.x/.test(pq) || T.verde.x > PK.parkX0 + 4 || T.verde.y > PK.parkY0 + 5 || T.verde.x - T.verde.R < PK.parkX0 || T.verde.y - T.verde.R < PK.parkY0)
        fail("entorno: sitio 3: la cama redonda verde debe ir en la esquina −x / −y del parque");
      checks++;
      if (!/trampolinRedondo\(put, T\.verde\.x[^;]*"ppVerdeOscuro", "ppVerdeOscuro"/.test(pq)) fail("entorno: sitio 3: la cama redonda lleva marco y postes verde oscuro");
      checks++;
      const vb = T.valla;
      const vx = (vb[0] + vb[2]) / 2;
      if (!/vallaBlanca\(put, T\.valla\[0\]/.test(pq) || vx > T.verde.x - T.verde.R + 0.3 || vx < PK.parkX0 || Math.hypot(vx - T.verde.x, (vb[1] + vb[3]) / 2 - T.verde.y) > 3.5)
        fail("entorno: sitio 3: la valla blanca va junto a la cama verde, al lado del bordillo");
      for (let i = 0; i < TREES.length; i++) {
        const [tx, ty] = TREES[i];
        const [rx, ry] = planterR(i);
        for (const [nm, t, rr] of [["redonda", T.redondo, T.redondo.R], ["verde", T.verde, T.verde.R]] as Array<[string, { x: number; y: number }, number]>) {
          checks++;
          if (Math.hypot((t.x - tx) / (rx + rr), (t.y - ty) / (ry + rr)) < 1) fail("entorno: la cama " + nm + " pisa la jardinera del árbol " + i);
        }
      }
      checks++;
      const kit = readFileSync(join(here, "../src/scene/entorno/parqueKit.ts"), "utf8");
      const tdef = kit.slice(kit.indexOf("export const TRAMPOLINES"), kit.indexOf("export const GRADERIO"));
      if (/T\.(amarillo|rojo)\b/.test(pq) || /amarillo:|rojo:/.test(tdef)) fail("entorno: quedan camas elásticas en los sitios viejos");
      console.log("entorno t84: sitio 1 rectangular (" + T.cuadrado.x + ", " + T.cuadrado.y + "); sitio 2 redonda (" + T.redondo.x + ", " + T.redondo.y + ") + letras (" + LETRAS.x + ", " + LETRAS.y + "); sitio 3 verde (" + T.verde.x + ", " + T.verde.y + ")");
    }
    console.log("entorno t83: " + TREES.length + " árboles procedimentales (" + TREE_KIND.join("/") + "), " + (rows.sur.length + rows.oeste.length) + " motos, 1 palma de abanico");
  }
  checks++;
  {
    const pq = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/parqueCocorna.ts"), "utf8");
    if (!/GRIS CLARO/.test(pq) || /Ladrillo terracota del piso del parque/.test(pq)) fail("entorno: la plaza del parque debe ser gris claro (no ladrillo terracota)");
  }
  {
    // (t79) terraza del kiosco: exactamente 4 sombrillas en fila sobre la cara +x, ninguna dentro
    // del kiosco (plataforma + alero); moto negra delante de la primera; puesto pegado al pie de la
    // escalera y sin carritos sueltos; sin otras sombrillas junto al kiosco.
    const kq = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/kiosco.ts"), "utf8");
    const pq = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/scene/entorno/parqueCocorna.ts"), "utf8");
    checks++;
    if (TERRAZA_K.ys.length !== 4 || !/TERRAZA_K\.ys\.forEach/.test(kq)) fail("entorno: la terraza del kiosco debe tener exactamente 4 sombrillas en fila");
    for (const y of TERRAZA_K.ys) {
      checks++;
      const innerCorner = Math.min(...[-TERRAZA_K.half, TERRAZA_K.half].map((dy) => Math.hypot(TERRAZA_K.x - TERRAZA_K.half - KIOSK.x, y + dy - KIOSK.y)));
      if (TERRAZA_K.x - TERRAZA_K.half <= KIOSK.x + KIOSK.platR || innerCorner <= KIOSK.platR)
        fail("entorno: una sombrilla de la terraza del kiosco se mete en el kiosco / su alero (y = " + y + ")");
      if (!(TERRAZA_K.x > KIOSK.x)) fail("entorno: la terraza del kiosco debe ir sobre su cara +x, frente a la fila de la Cl. 21");
    }
    checks++;
    for (let i = 1; i < TERRAZA_K.ys.length; i++) if (!(TERRAZA_K.ys[i] < TERRAZA_K.ys[i - 1])) fail("entorno: las sombrillas del kiosco deben ir en una sola fila paralela a la calle");
    checks++;
    if (Math.hypot(MOTO_K.x - KIOSK.x, MOTO_K.y - KIOSK.y) <= KIOSK.platR || !(MOTO_K.y > TERRAZA_K.ys[0])) fail("entorno: la moto negra debe ir delante de la primera sombrilla, fuera del kiosco");
    checks++;
    if (/carroInox/.test(kq)) fail("entorno: no debe haber carritos sueltos bajo el puesto del pie de la escalera");
    checks++;
    const footY = KIOSK.y + 7.65;
    if (Math.abs(PUESTO.y0 - footY) > 0.15) fail("entorno: el puesto debe arrancar pegado al pie de la escalera (y0 = " + PUESTO.y0 + ", pie = " + footY.toFixed(2) + ")");
    checks++;
    if (/cafeCuadrada\(/.test(pq) || /\[5, 40, 72\]/.test(kq)) fail("entorno: quedan sombrillas viejas junto al kiosco");
  }
  ent.push(`iglesia de frente a la fachada en x ${CHURCH.x0.toFixed(1)}–${CHURCH.x1.toFixed(1)}, escalinata desde y = ${CHURCH.foot.toFixed(1)}, fachada y = ${CHURCH.fy.toFixed(1)}`);
  ent.push(`fondo de la calle: ${FONDO_SPEC.length} edificios (${FONDO_SPEC.map((e) => e.id + " " + e.len + "×" + e.height).join(", ")}) en x = ${PEATONAL.rowX}, y ${FONDO.y0.toFixed(1)}…${FONDO.y1.toFixed(1)} (eje ${STREET_AXIS_Y.toFixed(2)}), lote hasta x = ${lotEast.toFixed(2)}`);
  ent.push(`puesto al pie de la escalera x ${PUESTO.x0}–${PUESTO.x1} y ${CASETAS.n} casetas x ${cx1.toFixed(1)}→${cx0.toFixed(1)}, kiosco (${KIOSK.x}, ${KIOSK.y}), fila comercial x ≥ ${PEATONAL.rowX} y ${ROW_Y0}…${ROW_Y1.toFixed(1)}; costados libres`);
  console.log("entorno: " + ent.join("; "));
}

{
  // (t86) remate de la Cl. 21, costados de la iglesia, plazoleta oriental vacía, parpadeo (caras
  // coplanares) del borde del parque y mesitas de noche junto al cabecero.
  const here86 = dirname(fileURLToPath(import.meta.url));
  const rd86 = (f: string) => readFileSync(join(here86, "../src/scene/entorno/" + f), "utf8");
  type Rec = { m: string; bb: THREE.Box3; mesh: THREE.Mesh };
  const record = (builders: Array<(put: (m: string, g: THREE.BufferGeometry) => void) => void>) => {
    const out: Rec[] = [];
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const put = (m: string, g: THREE.BufferGeometry) => {
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.name = m;
      mesh.updateMatrixWorld();
      out.push({ m, bb: g.boundingBox!.clone(), mesh });
    };
    for (const b of builders) b(put);
    return out;
  };
  const scene86 = record([buildParqueCocorna as never, buildSidewalk as never]);
  const res: string[] = [];

  // 1) parpadeo: ninguna cara coplanar a la vista entre materiales distintos (borde del parque,
  //    andenes, calles, Cl. 21, iglesia, casetas, kiosco); antes el bordillo pkConcreto y la losa
  //    pkLadrillo compartían la cara vertical y = parkY1 frente a las casetas.
  const cop = coplanarAudit([buildParqueCocorna as never, buildSidewalk as never], 0.01);
  checks++;
  if (cop.length) fail("entorno: caras coplanares a la vista (parpadeo): " + cop.slice(0, 6).map((c) => c.pair + " " + c.area.toFixed(3) + " m² @ (" + c.at.map((q) => q.toFixed(2)).join(", ") + ")").join("; "));
  {
    const pq = rd86("parqueCocorna.ts");
    checks++;
    if (!/PARK_CURB/.test(pq) || !/pkLadrillo", parkX0 \+ CB/.test(pq)) fail("entorno: la losa del parque debe ir retranqueada dentro del anillo de bordillo (sin cara compartida)");
  }
  res.push("caras coplanares a la vista: " + cop.length);

  // 2) remate de la Cl. 21 después de E6: MOLINOS & PAN (4 pisos) y HOTEL LAS ACACIAS (3), el último
  checks++;
  if (REMATE_SPEC.length !== 2 || REMATE_SPEC[0].name !== "MOLINOS & PAN" || REMATE_SPEC[1].name !== "HOTEL LAS ACACIAS" || REMATE_SPEC[0].floors !== 4 || REMATE_SPEC[1].floors !== 3)
    fail("entorno: el remate de la Cl. 21 debe ser MOLINOS & PAN (4 pisos) y luego HOTEL LAS ACACIAS (3), sin más edificios");
  checks++;
  if (FONDO_SPEC[FONDO_SPEC.length - 1].id !== "E6" || Math.abs(REMATE_Y0 - FONDO.y1) > 1e-6 || Math.abs(ROW_Y0 - REMATE_Y0) > 1e-6 || Math.abs(ROW_Y1 - REMATE_Y1) > 1e-6)
    fail("entorno: el remate no arranca pegado a E6 (fachada continua)");
  checks++;
  const lens = REMATE_SPEC.reduce((s, e) => s + e.len, 0);
  if (REMATE_SPEC.some((e) => e.len < 4) || Math.abs(REMATE_Y0 - lens - ESQ_CL21.yFin) > 1e-6) fail("entorno: Molinos + Las Acacias no llenan la fachada continua hasta la esquina");
  {
    const tx = rd86("remateTexturas.ts");
    for (const s of ["MOLINOS", "DISCOTECA BAR LAS ACACIAS", "HOTEL LAS ACACIAS", "San Miguel"]) {
      checks++;
      if (!tx.includes(s)) fail("entorno: falta el letrero «" + s + "»");
    }
  }
  // 3) esquina: la calle queda abierta entre el final de Las Acacias y la casa 3a (≥ 8 m, sin construcciones)
  checks++;
  const road = ESQ_CL21.yFin - CASA_IZQ.fy;
  if (road < 8) fail("entorno: la calle entre Las Acacias y la casa 3a mide " + road.toFixed(2) + " m (≥ 8)");
  const inRoad = scene86.filter((r) => r.bb.max.x > CASA_IZQ.x1 + 0.5 && r.bb.min.x < ESQ_CL21.xAnden && r.bb.max.z > CASA_IZQ.fy + 0.3 && r.bb.min.z < ESQ_CL21.yFin - 0.3 && !/Terreno|Montan/.test(r.m) && (r.bb.max.x - r.bb.min.x) * (r.bb.max.z - r.bb.min.z) > 2 && r.bb.max.y > stZ((r.bb.min.x + r.bb.max.x) / 2) + 1.0);
  checks++;
  if (inRoad.length) fail("entorno: hay construcciones en la calle de la esquina: " + inRoad.slice(0, 4).map((r) => r.m).join(", "));
  res.push("calle de la esquina " + road.toFixed(1) + " m libre");

  // 4) costados de la iglesia: casas pegadas muro con muro (≤ 0,05 m), culatas hasta la nave, sin prado a la vista
  checks++;
  const gaps = [CASA_IZQ.x0 - CHURCH.x1, CHURCH.x0 - CASA_DER.x1, CASA_IZQ.flankX - NAVE.x1, NAVE.x0 - CASA_DER.flankX, CASA_DER.x0 - SAN_MIGUEL.x1];
  if (gaps.some((g) => g < -1e-6 || g > 0.05)) fail("entorno: las casas no quedan pegadas a la iglesia / entre sí (" + gaps.map((g) => g.toFixed(3)).join(", ") + ")");
  {
    const ray = new THREE.Raycaster();
    const meshes = scene86.map((r) => r.mesh);
    const eye = new THREE.Vector3(CHURCH.cx, parkZ(CHURCH.cx) + 1.6, CASA_IZQ.fy + 16);
    let bad = 0;
    let n = 0;
    for (const [xa, xb] of [[NAVE.x1 + 0.1, CASA_IZQ.x0 + 0.3], [CASA_DER.x1 - 0.3, NAVE.x0 - 0.1]])
      for (let x = xa; x <= xb + 1e-6; x += 0.1)
        for (let h = 0.3; h < 6.4; h += 0.4) {
          const t = new THREE.Vector3(x, parkZ(x) + h, CHURCH.fy + 0.32);
          const d = t.clone().sub(eye);
          const dist = d.length();
          ray.set(eye, d.normalize());
          ray.far = dist + 30;
          const hit = ray.intersectObjects(meshes, false)[0];
          n++;
          if (!hit || hit.distance > dist + 0.6 || /Cesped|Terreno|Prado/.test(hit.object.name)) bad++;
        }
    checks++;
    if (bad) fail("entorno: se ve prado / cielo entre la iglesia y las casas (" + bad + " de " + n + " rayos)");
    res.push("juntas iglesia–casas " + n + " rayos sin prado");
  }
  {
    const hp = rd86("hitosParque.ts");
    const il = rd86("iglesiaLados.ts");
    checks++;
    if (!/farol\(put, xs0 \+ 0\.3/.test(hp) || !/rPiedraCafe/.test(hp) || !/pasamanos/.test(hp)) fail("entorno: faltan el farol negro, las basas de piedra café de los portones o los pasamanos de la escalinata");
    checks++;
    if (!/rLajaGris/.test(il) || !/balconMadera/.test(il) || !/i < 10/.test(il) || !/rSombBlanca/.test(il) || !/tablero\(/.test(il)) fail("entorno: la casa 3a debe llevar zócalo de laja gris, balcones de madera, ~10 motos, sombrillas blancas y el tablero rojo");
    checks++;
    if (!/rNaranjaPintura/.test(il) || !/rMaderaNaranja/.test(il) || !/rVerdeLetrero/.test(il) || !/rEstucoAmarillo/.test(il) || !/sSanMiguel/.test(il) || !/rTaxi/.test(il)) fail("entorno: faltan detalles de la casa 3b / San Miguel / taxi");
  }

  // 5) plazoleta al oriente de Edificio Parque: sin sombrillas, mesas ni vehículos
  {
    const ref = record([
      (p) => cafeCuadrada(p as never, 0, 0, 0, 0, false),
      (p) => cafeCuadrada(p as never, 0, 0, 0, 0, true),
      (p) => carro(p as never, 0, 0, 0, 0, "ppAutoBlanco"),
      (p) => camioneta(p as never, 0, 0, 0, 0),
    ]);
    const ground = new Set(record([buildSidewalk as never]).map((r) => r.m));
    const banned = new Set(ref.map((r) => r.m).filter((m) => !ground.has(m)));
    const plaza = record([buildFondoCl21 as never]).filter(
      (r) => banned.has(r.m) && (r.bb.min.x + r.bb.max.x) / 2 > BASE_X1 && (r.bb.min.x + r.bb.max.x) / 2 < PEATONAL.x1 && (r.bb.min.z + r.bb.max.z) / 2 > PK.northY && (r.bb.min.z + r.bb.max.z) / 2 < FONDO.streetEnd,
    );
    checks++;
    if (plaza.length) fail("entorno: quedan sombrillas / mesas / carros junto a Edificio Parque: " + [...new Set(plaza.map((r) => r.m))].join(", "));
    res.push("plazoleta oriental vacía");
  }

  // 6) mesitas de noche del showroom: junto al cabecero (≤ 0,35 m de la línea del cabecero), al lado de la cama, no al pie
  {
    SHOWROOM_BEDS.length = 0;
    SHOWROOM_STANDS.length = 0;
    const nop = () => {};
    for (const id of TOWER_IDS) {
      if (!isShowroomFloor(id as never)) continue;
      buildShowroom201(nop as never, id as never);
      buildShowroom202(nop as never, id as never);
      buildShowroom203_207(nop as never, id as never);
      buildShowroom208_210(nop as never, id as never);
      if (id === "P5") buildShowroomP5Front(nop as never);
      if (id === "P6" || id === "P7") buildShowroomN6Front(nop as never, id as never);
    }
    const gap1 = (a0: number, a1: number, b0: number, b1: number) => Math.max(a0 - b1, b0 - a1);
    const rgap = (s: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }) =>
      Math.max(0, gap1(s.x0, s.x1, b.x0, b.x1)) + Math.max(0, gap1(s.y0, s.y1, b.y0, b.y1));
    for (const s of SHOWROOM_STANDS) {
      const b = SHOWROOM_BEDS.filter((q) => q.id === s.id).sort((p, q) => rgap(s, p) - rgap(s, q))[0];
      checks++;
      if (!b) {
        fail("showroom: mesita sin cama en " + s.id);
        continue;
      }
      const ax = b.head[0] === "x";
      const hl = b.head === "x0" ? b.x0 : b.head === "x1" ? b.x1 : b.head === "y0" ? b.y0 : b.y1;
      const c = ax ? (s.x0 + s.x1) / 2 : (s.y0 + s.y1) / 2;
      const lat = ax ? gap1(s.y0, s.y1, b.y0, b.y1) : gap1(s.x0, s.x1, b.x0, b.x1);
      if (Math.abs(c - hl) > 0.35 || lat < -0.02 || lat > 0.35)
        fail("showroom " + s.id + ": mesita (" + [s.x0, s.y0, s.x1, s.y1].map((q) => q.toFixed(2)).join(", ") + ") no queda junto al cabecero (" + b.head + " = " + hl.toFixed(2) + "): a " + (c - hl).toFixed(2) + " m de la línea, lateral " + lat.toFixed(2) + " m");
    }
    res.push(SHOWROOM_STANDS.length + " mesitas junto al cabecero de " + SHOWROOM_BEDS.length + " camas");
  }
  console.log("entorno t86: " + res.join("; "));
}

console.log(`plan audit: ${checks} checks, DWG walls ${audit.walls.length} (worst ${(wallWorst * 1000).toFixed(1)} mm), doors ${doors.length}, WCs ${fx.wc.length}, tables ${TABLES.length}, chairs ${CHAIRS.length}`);
if (errors) process.exit(1);
console.log("audit ok");
