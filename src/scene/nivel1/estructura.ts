/**
 * Nivel 1: losas, muros del DWG (walls.ts), columnas, baños, escaleras, shuts y placas de locales.
 */
import * as THREE from "three";
import audit from "../../data/nivel1.audit.json";
import geom from "../../data/nivel1.geometry.json";
import { BLOCK_LEAF } from "../../doors.ts";
import { ENTRY, FLOOR_MATERIAL, RAMP } from "../../front.ts";
import { STAIRS, VOID } from "../../plaza";
import { gateFaceZ } from "../../rear";
import { SHOP_DOORS } from "../../shopDoors";
import { D, STAIR_STEPS, STAIR_TREAD, W, sideStair, streetZ } from "../../site";
import { GUARD_H, LIFT_FRONT_Y0, N1_P2_FLIGHT1, N1_P2_FLIGHT2, N1_P2_TREAD, STAIR_CORES, n1p2Start, n1p2Top, riserOf, type StairCore } from "../../vertical.ts";
import { inDoorBlock, inToiletBlock, wallPieces } from "../../walls.ts";
import { bathLeaf, fireLeaf, isChuteHatch, isStairDoor, isTechDoor, rearLeaf, shopLeaf, techLeaf } from "../core/doorLeaves.ts";
import { type Put, box, holedPlate, holedPrism, pending, pointInRingLocal, prism, rectMinusHoles } from "../core/geometry.ts";
import { flightSoffit, flightY0, guardRun, landingSlab, newel, stoneTreads, wallRail } from "../circulacion/stairDraw.ts";
import { N1_FLOOR_HOLES, SLAB, SLAB_RING, SOFFIT, TOILET_WALL } from "../core/levels.ts";
import { bathSign, chuteSign, exitSign, numberPlate, techSign, textSign } from "../core/signs.ts";
import { ceilingLight } from "../fachadas/detalles.ts";
import { isRecessSideWall, slopedRecessWall, vitrina } from "../fachadas/parque.ts";
import { buildStair } from "../fachadas/posterior.ts";
import { buildTechRoom } from "./cuartoTecnico.ts";

function buildStructure(put: Put) {
  // Walls, columns, partitions, lift-shaft pieces and chute fills: only what the DWG draws
  // (src/walls.ts lists every piece with its source; verify checks the mapping).
  for (const w of wallPieces()) {
    // The two recess side walls (DWG, y 0.15–2.90) get a sloped bottom that follows the ramp;
    // every other piece is the usual vertical prism of the registry.
    if (isRecessSideWall(w.ring)) {
      const xs = w.ring.map((p) => p[0]);
      const ys = w.ring.map((p) => p[1]);
      // one piece from the facade plane (y = 0) to the DWG end, so the front corner has no seam
      slopedRecessWall(put, Math.min(...xs), Math.max(...xs), 0, Math.max(...ys));
    } else {
      const holes: number[][][] = [];
      for (const d of audit.doors) {
        if (d.bbox[3] < 3 || !d.jambs?.length) continue;
        const ox0 = Math.min(...d.jambs.map((j) => j[0]));
        const ox1 = Math.max(...d.jambs.map((j) => j[2]));
        const oy0 = Math.min(...d.jambs.map((j) => j[1]));
        const oy1 = Math.max(...d.jambs.map((j) => j[3]));
        const cx = (ox0 + ox1) / 2;
        const cy = (oy0 + oy1) / 2;
        if (!pointInRingLocal(cx, cy, w.ring)) continue;
        const m = 0.008;
        holes.push([
          [ox0 + m, oy0 + m],
          [ox1 - m, oy0 + m],
          [ox1 - m, oy1 - m],
          [ox0 + m, oy1 - m],
        ]);
      }
      if (holes.length) put("stucco", holedPrism(w.ring, holes, w.y0, w.y1));
      else put("stucco", prism(w.ring, w.y0, w.y1));
    }
  }

  // Door openings of the DWG door blocks: the closed-leaf rectangles and the 2.2 m "partition"
  // that the extraction kept across the cuarto-técnico double door are not walls.
  const inDoor = inDoorBlock;
  const inToilets = inToiletBlock;

  // Interior shop fronts (vitrinas) facing the passages and the plazoleta.
  for (const f of geom.fronts) {
    if (f.edge) continue;
    vitrina(put, f);
  }
  for (const d of SHOP_DOORS) if (d.edge !== "rear") shopLeaf(put, d);

  // Small leaves not in a door block: the 0.50 m hatches of the waste chutes, closed.
  for (const l of geom.leaves) {
    if (inDoor(l) || isChuteHatch(l)) continue;
    const len = Math.max(l.x1 - l.x0, l.y1 - l.y0);
    const height = len > 0.9 ? 2.1 : len > 0.7 ? 2.0 : 1.1;
    put("woodDark", box(l.x0, 0.03, l.y0, l.x1, height, l.y1));
  }

  // Every door block of the DWG except the park entry (entryVestibule): jambs as drawn, lintel
  // over the opening and a hinged leaf (doors.ts) that starts CLOSED and swings with E.
  for (const d of audit.doors) {
    if (d.bbox[3] < 3) continue; // park entry
    const rear = d.bbox[1] > 40;
    const bl = BLOCK_LEAF.get(d);
    if (!bl) continue;
    const { leaf, door } = bl;
    const h = leaf.height;
    const lput: Put = (n, g) => put(`${leaf.id}:${n}`, g);
    if (rear) {
      rearLeaf(lput, leaf);
      // double door: only the outer jambs; the two DWG blocks meet in the middle and their inner
      // jambs made a post in the clear opening when both leaves are open (t45)
      const lx0 = Math.min(...door.leaves.map((q) => q.rect.x0));
      const lx1 = Math.max(...door.leaves.map((q) => q.rect.x1));
      for (const j of d.jambs) {
        const jc = (j[0] + j[2]) / 2;
        if (door.leaves.length > 1 && jc > lx0 + 0.05 && jc < lx1 - 0.05) continue;
        put("frame", box(j[0], 0.0, j[1], j[2], h + 0.05, j[3]));
      }
    } else if (door.kind === "fire") {
      fireLeaf(lput, leaf);
      for (const j of d.jambs) put("steelFire", box(j[0], 0.0, j[1], j[2], h + 0.06, j[3]));
    } else if (door.kind === "tech") {
      techLeaf(lput, leaf);
      for (const j of d.jambs) put("steelFire", box(j[0], 0.0, j[1], j[2], h + 0.06, j[3]));
    } else {
      bathLeaf(lput, leaf, door.id === "bath-1" ? 1 : 2);
      for (const j of d.jambs) put("lacquer", box(j[0], 0.0, j[1], j[2], h + 0.05, j[3]));
      const jx0 = Math.min(...d.jambs.map((j) => j[0]));
      const jx1 = Math.max(...d.jambs.map((j) => j[2]));
      const jy0 = Math.min(...d.jambs.map((j) => j[1]));
      const jy1 = Math.max(...d.jambs.map((j) => j[3]));
      void jx0; void jx1; void jy0; void jy1;
    }
    const js = d.jambs;
    const ox0 = Math.min(...js.map((j) => j[0]));
    const ox1 = Math.max(...js.map((j) => j[2]));
    const oy0 = Math.min(...js.map((j) => j[1]));
    const oy1 = Math.max(...js.map((j) => j[3]));
    const lintelTop = rear ? SOFFIT : inToilets({ x0: ox0, y0: oy0, x1: ox1, y1: oy1 + 0.0 }) || (oy0 > 26.0 && oy0 < 26.2 && ox0 > 21.8 && ox1 < 23.8) ? TOILET_WALL : SLAB;
    // Square head (Luisa 4-dic): a frame head in the jamb material across the full jamb depth,
    // flush on the leaf top (no see-through slot), and solid wall above it up to the slab.
    if (!rear) {
      const headMat = door.kind === "fire" || door.kind === "tech" ? "steelFire" : "lacquer";
      put(headMat, box(ox0, h, oy0, ox1, h + 0.06, oy1));
      put("stucco", box(ox0, h + 0.06, oy0, ox1, lintelTop, oy1));
    } else if (ox1 - ox0 > oy1 - oy0) put("stucco", box(ox0, h + 0.05, oy0, ox1, lintelTop, oy0 + 0.15));
    else put("stucco", box(ox0, h + 0.05, oy0, ox0 + 0.1, SLAB, oy1));
    if (isStairDoor(d)) {
      // Sign on the public (plazuela / corridor) side of the wall, above the opening: the core
      // stair is the escalera común (to the sótanos), the east one by the baños the emergency stair.
      const my = (oy0 + oy1) / 2;
      if (ox0 < 15) pending.push(textSign([["ESCALERA", 84, 800], ["Sótanos S1 · S2 · S3 ↓", 40, 600]], "#2b3440", "#ffffff", ox0 - 0.03, Math.max(h + 0.24, 2.36), my, -1, 0, 0.5, 0.2));
      else pending.push(exitSign(ox0 - 0.03, Math.max(h + 0.24, 2.36), my, -1, 0, 0.46, 0.2));
    }
    // One plate over the double *U829 opening, on the lavamanos-corridor (south) face.
    if (isTechDoor(d) && d.bbox[0] < 24.5) {
      const tech = audit.doors.filter(isTechDoor);
      const cx = (Math.min(...tech.map((q) => q.bbox[0])) + Math.max(...tech.map((q) => q.bbox[2]))) / 2;
      pending.push(techSign(cx, Math.max(h + 0.22, 2.34), 26.077 - 0.016, 0, -1, 0.54, 0.2));
    }
  }

  buildToilets(put);
  buildTechRoom(put);
  buildStairs(put);

  // N1 plate with the stair wells (down to the sótanos) and the lift shafts open
  put(FLOOR_MATERIAL, holedPlate(SLAB_RING, N1_FLOOR_HOLES, 0.0, 0.03));
  for (const room of geom.rooms) {
    put("tile", prism(room.polygon, 0.03, 0.06));
    put(
      "glow",
      box(room.label[0] - 0.35, 3.78, room.label[1] - 0.16, room.label[0] + 0.35, 3.82, room.label[1] + 0.16),
    );
    // Locales are empty (renders, user 3-dic): floor, walls and ceiling only, no furniture.
  }

  // Roof slab over the N1 outline (X-AREAS), open over the plazoleta.
  // Shape Y is negated so rotateX(-90) maps plan +y onto world +Z.
  const roof = new THREE.Shape(geom.slab.map((p) => new THREE.Vector2(p[0], -p[1])));
  const hole = new THREE.Path();
  const [hx0, hy0, hx1, hy1] = [VOID.x0, VOID.y0, VOID.x1, VOID.y1];
  hole.moveTo(hx0, -hy0);
  hole.lineTo(hx0, -hy1);
  hole.lineTo(hx1, -hy1);
  hole.lineTo(hx1, -hy0);
  hole.closePath();
  roof.holes.push(hole);
  // (torre) the two stairs and the lift shafts continue up to the tower floors: open in the plate
  // the Piso 2 floor (this plate) covers lane A of each well up to the first nosing (landing of
  // the flight up to Piso 3) and lane B up to the top riser of N1 -> Piso 2: L-shaped hole, its
  // lane edge on the flight edge (yd + 0.05) so no slit is left beside the last treads
  for (const c of STAIR_CORES) {
    const xb = n1p2Top(c);
    const ye = c.yd + 0.05;
    const h = new THREE.Path();
    h.moveTo(c.n0, -c.y0);
    h.lineTo(c.n0, -ye);
    h.lineTo(xb, -ye);
    h.lineTo(xb, -c.y1);
    h.lineTo(c.x1, -c.y1);
    h.lineTo(c.x1, -c.y0);
    h.closePath();
    roof.holes.push(h);
  }
  {
    const [x0, y0, x1, y1] = [15.951, 27.729, 20.261, LIFT_FRONT_Y0];
    const h = new THREE.Path();
    h.moveTo(x0, -y0);
    h.lineTo(x0, -y1);
    h.lineTo(x1, -y1);
    h.lineTo(x1, -y0);
    h.closePath();
    roof.holes.push(h);
  }
  const roofGeo = new THREE.ExtrudeGeometry(roof, { depth: SLAB - SOFFIT, bevelEnabled: false });
  roofGeo.translate(0, 0, SOFFIT);
  roofGeo.rotateX(-Math.PI / 2);
  put("roof", roofGeo);
  // Edge of the void over the plazuela: plain render band on the slab edge (no brick, client 3-dic-2026),
  // running from just under the soffit to a low concrete upstand on the N+4.20 slab.
  put("stucco", box(hx0, SOFFIT - 0.12, hy0, hx1, SLAB + 0.3, hy0 + 0.1));
  put("stucco", box(hx0, SOFFIT - 0.12, hy0 + 0.1, hx0 + 0.1, SLAB + 0.3, hy1));
  put("stucco", box(hx1 - 0.1, SOFFIT - 0.12, hy0 + 0.1, hx1, SLAB + 0.3, hy1));
  put("stucco", box(hx0, SOFFIT - 0.12, hy1 - 0.1, hx1, SLAB + 0.3, hy1 + 0.02));
  put("concrete", box(hx0 - 0.02, SLAB + 0.3, hy0 - 0.02, hx1 + 0.02, SLAB + 0.34, hy0 + 0.14));
  put("concrete", box(hx0 - 0.02, SLAB + 0.3, hy0 + 0.14, hx0 + 0.14, SLAB + 0.34, hy1));
  put("concrete", box(hx1 - 0.14, SLAB + 0.3, hy0 + 0.14, hx1 + 0.02, SLAB + 0.34, hy1));
  put("concrete", box(hx0 - 0.02, SLAB + 0.3, hy1 - 0.14, hx1 + 0.02, SLAB + 0.34, hy1 + 0.02));

  // (No plinth or brick dressing on the plazuela walls: client 3-dic-2026 keeps only the project's
  // real DWG walls, finished in plain stucco. See src/walls.ts and docs/auditoria-planos.md §11.)

  // Lifts: the car blocks of the DWG (A$C67B314FF) open NORTH, onto the corridor that leads
  // to the rear access (car doors 2 x 0.46 m, centred on each car: x 17.216 and 19.296).
  // The north face of the shafts is open in the DWG: landing doors, frames and the wall
  // pieces either side are drawn here.
  for (const l of audit.lifts) {
    const cx = (l.bbox[0] + l.bbox[2]) / 2;
    const y1 = 30.279;
    // landing door leaves: animated with the car (main.ts / src/vertical.ts)
    put("frame", box(cx - 0.56, 0.0, y1 - 0.01, cx - 0.48, 2.2, y1 + 0.03));
    put("frame", box(cx + 0.48, 0.0, y1 - 0.01, cx + 0.56, 2.2, y1 + 0.03));
    put("frame", box(cx - 0.56, 2.1, y1 - 0.01, cx + 0.56, 2.2, y1 + 0.03));
    put("stone", box(cx - 0.5, 0.0, y1 - 0.02, cx + 0.5, 0.035, y1 + 0.1)); // sill
  }

  // Retaining wall the rear street cuts open, with the three rolling doors.
  const wallY0 = D - 0.05;
  const wallY1 = D + 0.22;
  const cuts = [...geom.gates].sort((a, b) => a.x0 - b.x0);
  let cursor = 0;
  // Street face of the basements: painted render like the building, brick coping under the
  // terrace railing (render-posterior); the three garage openings are plain rectangles (t46).
  const wallPiece = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    put("stucco", box(x0, y0, wallY0, x1, Math.min(y1, -0.3), wallY1));
    if (y1 > -0.3) put("brick", box(x0, Math.max(y0, -0.3), wallY0 - 0.01, x1, y1, wallY1 + 0.03));
  };
  for (const g of cuts) {
    wallPiece(cursor, -9.45, g.x0, 0.08);
    // (t46/t48) Andrea's plain rectangular openings: the head and sill pieces span exactly the
    // opening (they used to overlap the side pieces by 8 cm: coplanar faces that flickered),
    // no jamb strips, no protruding concrete lintel
    wallPiece(g.x0, g.head, g.x1, 0.08);
    // Andrea's SketchUp: open dark voids at the DWG positions and widths (parking interiors are
    // a later phase). Wall closed under the sill down to the footing.
    // video-t40 0:52–1:15: a short dark ramp in each opening from the street to the flat floor of
    // the level: up into S1 and S2 (street 1.15 / 1.00 m below), down into S3 (street 1.06 m above).
    // (t51) the ramp ends level at gateFaceZ across the opening: the sill piece stops under its slab
    wallPiece(g.x0, -9.45, g.x1, gateFaceZ(g.id as "S1" | "S2" | "S3") - 0.22);
    // The openings lead into the modelled basements (src/parkingScene.ts): ramp, rolling door
    // (open) and the level behind; the former dark void boxes are gone.
    cursor = g.x1;
  }
  wallPiece(cursor, -9.45, sideStair.xTop, 0.08);
  for (let i = 1; i <= STAIR_STEPS - 2; i++) {
    const xa = sideStair.xTop + (i - 1) * STAIR_TREAD;
    wallPiece(xa, -9.45, xa + STAIR_TREAD, Math.min(-0.31, streetZ(xa + STAIR_TREAD) - 0.3));
  }
  wallPiece(sideStair.footX0, -9.45, sideStair.xFoot, Math.min(-0.31, streetZ(sideStair.footX0) - 0.3));
  wallPiece(sideStair.xFoot, -9.45, W, 0.08);

  buildStair(put);
}

/**
 * Baños of AR_02 / DWG: two cubicles (doors 0.80, blocks *U828, opening inward 90°), a WC in
 * each exactly where the SANITARIO1 blocks are (tank against the back wall), and the
 * lavamanos counter in the niche by the waste chutes (E04 outline 1.173 x 0.60, two basins on
 * the E05 sanitary axes, faucets of X-MUEBLES). Finishes are not specified: light ceramic.
 */
function buildToilets(put: Put) {
  const fx = audit.fixtures;
  // floor and 1.20 m wainscot of the toilet block (cubicles + corridor + niche)
  put("ceramic", box(21.84, 0.031, 26.177, 22.813, 0.045, 27.624));
  put("ceramic", box(22.913, 0.031, 26.177, 23.885, 0.045, 27.624));
  put("ceramic", box(21.84, 0.031, 24.359, 25.547, 0.045, 26.077));
  for (const [x0, x1] of [[21.84, 22.813], [22.913, 23.885]]) {
    // HPL / phenolic lining, light oak tone, 12 mm, with a 10 cm gap at the floor and brushed-steel
    // standoff caps (commercial cabins): back wall and both side walls up to 2.10 m.
    put("hpl", box(x0, 0.1, 27.6, x1, 2.1, 27.624));
    put("hpl", box(x0, 0.1, 26.177, x0 + 0.012, 2.1, 27.6));
    put("hpl", box(x1 - 0.012, 0.1, 26.177, x1, 2.1, 27.6));
    put("steelBrush", box(x0, 0.06, 26.177, x1, 0.1, 27.624)); // steel base profile in the gap
    ceilingLight(put, (x0 + x1) / 2, 26.9);
  }
  ceilingLight(put, 22.4, 25.6);
  ceilingLight(put, 24.3, 25.6);
  // WCs: SANITARIO1, rotated 180° (tank on +y). The block overlaps the wall face by 6 cm:
  // the tank is set against the wall at y = 27.624.
  for (const w of fx.wc) {
    const [x0, y0, x1] = w.bbox;
    const cx = (x0 + x1) / 2;
    const back = Math.min(w.bbox[3], 27.624);
    put("porcelain", box(cx - 0.22, 0.4, back - 0.19, cx + 0.22, 0.8, back)); // tank
    put("porcelain", box(cx - 0.23, 0.8, back - 0.2, cx + 0.23, 0.83, back + 0.0)); // lid
    put("chrome", box(cx + 0.12, 0.84, back - 0.12, cx + 0.17, 0.85, back - 0.07)); // flush
    const front = y0;
    const by = (front + back - 0.19) / 2;
    const ry = (back - 0.19 - front) / 2;
    const bowl = new THREE.CylinderGeometry(0.19, 0.15, 0.38, 24);
    bowl.scale(1, 1, ry / 0.19);
    bowl.translate(cx, 0.22, by);
    put("porcelain", bowl);
    const seat = new THREE.TorusGeometry(0.16, 0.03, 8, 28);
    seat.rotateX(Math.PI / 2);
    seat.scale(1, 1, ry / 0.17);
    seat.translate(cx, 0.43, by);
    put("porcelain", seat);
    put("water2", new THREE.CylinderGeometry(0.1, 0.1, 0.005, 20).scale(1, 1, ry / 0.15).translate(cx, 0.3, by));
    put("porcelain", new THREE.CylinderGeometry(0.15, 0.1, 0.12, 20, 1, true).scale(1, 1, ry / 0.15).translate(cx, 0.36, by));
    // toilet-paper holder on the side wall
    put("chrome", box(x1 + 0.12, 0.7, by - 0.08, x1 + 0.2, 0.72, by + 0.08));
  }
  // Lavamanos: counter, two basins on the sanitary axes, faucets, mirror over it.
  for (const c of fx.counter) {
    const [x0, y0, x1, y1] = c;
    put("concrete", box(x0, 0.82, y0, x1, 0.86, y1));
    put("ceramic", box(x0, 0.045, y1 - 0.06, x1, 0.82, y1 - 0.04)); // apron
    put("mirror", box(x0 + 0.05, 1.1, y0 + 0.0, x1 - 0.05, 1.9, y0 + 0.012));
    put("ceramic", box(x0, 0.86, y0, x1, 1.06, y0 + 0.012)); // splash
    for (const ax of fx.axes) {
      // vessel basin on the counter (the plan draws it over the slab): porcelain shell,
      // lighter bowl face recessed 2 cm, chrome drain
      const cz = (y0 + y1) / 2 + 0.02;
      put("porcelain", new THREE.CylinderGeometry(0.2, 0.16, 0.12, 32).scale(1, 1, 0.7).translate(ax, 0.92, cz));
      put("ceramic", new THREE.CylinderGeometry(0.18, 0.12, 0.004, 32).scale(1, 1, 0.7).translate(ax, 0.962, cz));
      put("chrome", new THREE.CylinderGeometry(0.025, 0.025, 0.004, 12).translate(ax, 0.965, cz));
    }
  }
  for (const [fxp, fyp] of fx.faucets) {
    put("chrome", new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10).translate(fxp, 0.94, fyp));
  }
  for (const ax of fx.axes) put("chrome", box(ax - 0.015, 0.99, 24.423, ax + 0.015, 1.01, 24.56)); // spout
  // door signs
  for (const w of fx.wc) {
    const cx = (w.bbox[0] + w.bbox[2]) / 2;
    pending.push(bathSign(cx, 2.3, 26.077 - 0.02, 0, -1));
    for (const [dx, dy] of [[-0.13, -0.055], [0.13, -0.055], [-0.13, 0.055], [0.13, 0.055]]) {
      put("steelBrush", new THREE.CylinderGeometry(0.006, 0.006, 0.02, 10).rotateX(Math.PI / 2).translate(cx + dx, 2.3 + dy, 26.077 - 0.009));
    }
  }
}

/**
 * The two U stairs of AR_02 at Nivel 1 (core stair by the lifts = escalera común, east stair by
 * the baños = escalera de emergencia): 16 risers of 3.00 / 16 = 0.1875, nosings at the drawn
 * lines (0.30 m), first flight on the door side, landing at the far wall, second flight back.
 * The plate is open past the floor landing (N1_FLOOR_HOLES): the same U continues down to S1,
 * S2 and S3 (src/parkingScene.ts). Flights are hanging slabs (0.25 m) so the flight below
 * keeps its headroom. Up from N1 the stair follows the section to Piso 2 (n1ToP2).
 */
function buildStairs(put: Put) {
  for (const s of STAIRS) {
    const core = STAIR_CORES.find((c) => c.id === s.id)!;
    if (core.id === "core") {
      // stucco lining of the well through the N1 slab (S1 wall top −0.22 up to the N1 floor)
      put("stucco", box(core.n0, -0.218, core.y0 - 0.03, core.x1 + 0.03, 0.03, core.y0));
      put("stucco", box(core.n0, -0.218, core.y1, core.x1 + 0.03, 0.03, core.y1 + 0.03));
      put("stucco", box(core.x1, -0.218, core.y0, core.x1 + 0.03, 0.03, core.y1));
    }
    void s;
    n1ToP2(put, core, core.kind === "emergency" ? "railRed" : "steelBrush");
  }
}

/**
 * N1 -> Piso 2 (src/vertical.ts n1p2Pieces): 23 risers of 4.20 / 23, one U turn inside the core
 * walls: flight 1 up the door side (10 treads of 0.25), landing at the far wall (N+2.01), flight 2
 * back onto the Piso 2 floor (11 treads). Concrete flights (0.25) with a stone tread, the landing
 * 0.18; steel balustrade on both edges of the eye, wall handrails, newels at the turn.
 */
export function n1ToP2(put: Put, c: StairCore, mat: string) {
  const R = riserOf(0);
  const T = N1_P2_TREAD;
  const yA0 = flightY0(c);
  const yA1 = c.yd - 0.05;
  const yB0 = c.yd + 0.05;
  const yB1 = c.y1 + 0.02;
  const s0 = n1p2Start(c);
  const topX = n1p2Top(c);
  const zMid = (N1_P2_FLIGHT1 + 1) * R;
  const zTop = (N1_P2_FLIGHT1 + N1_P2_FLIGHT2 + 1) * R;
  // Door-side N1 landing in stone (the plaza porcelain no longer covers the well). Lane A up to
  // the first N1→P2 riser, lane B up to n0 where the U down to S1 begins.
  put("stone", box(c.x0, -0.02, c.y0, s0, 0.0, c.yd));
  put("stone", box(c.x0, -0.02, c.yd, c.n0, 0.0, c.y1));

  // flight 1 (lane A, up east): sloped soffit + stone treads, flush with the core on the void side
  const xs1 = Array.from({ length: N1_P2_FLIGHT1 + 1 }, (_, i) => s0 + i * T);
  const tops1 = xs1.slice(1).map((_, i) => (i + 1) * R);
  flightSoffit(put, s0, R, s0 + N1_P2_FLIGHT1 * T, N1_P2_FLIGHT1 * R, yA0, yA1);
  stoneTreads(put, box, xs1, tops1, yA0, yA1);
  landingSlab(put, box, c.n7, yA0, c.x1, yB1, zMid, 0.18);

  // flight 2 (lane B, up west onto Piso 2)
  const xs2 = Array.from({ length: N1_P2_FLIGHT2 + 1 }, (_, i) => c.n7 - i * T);
  const tops2 = xs2.slice(1).map((_, i) => (N1_P2_FLIGHT1 + 2 + i) * R);
  flightSoffit(put, c.n7, (N1_P2_FLIGHT1 + 2) * R, topX, zTop, yB0, yB1);
  stoneTreads(put, box, xs2, tops2, yB0, yB1);
  // close the last riser against the Piso 2 slab edge (no gap, no overlap past the opening)
  put("concrete", box(topX - 0.02, zTop - 0.32, yB0, topX + 0.02, zTop, yB1));

  const ye = c.yd - 0.065;
  const yBeye = c.yd + 0.065;
  // eye balustrades (full guards) along both flights, including the last treads of flight 2
  // down to the Piso 2 opening (n1p2Top), not stopping at n0
  guardRun(put, box, Math.max(s0, c.n0), R, s0 + N1_P2_FLIGHT1 * T, N1_P2_FLIGHT1 * R, ye, mat);
  guardRun(put, box, c.n7, (N1_P2_FLIGHT1 + 2) * R, topX, zTop, yBeye, mat);
  newel(put, box, c.n7, zMid, c.yd - 0.09, c.yd + 0.09, mat);

  // eye: newel at the foot of flight 1 so the guard does not start in mid-air
  newel(put, box, Math.max(s0, c.n0), 0, ye - 0.03, ye + 0.03, mat);

  // outer / wall side (rebuilt 4-dic-2026): ONE continuous wall rail at 0.90 m — up flight 1 on
  // the south wall, level round the mid landing (south, far and north walls, with brackets), a
  // gooseneck at n7 and up flight 2 on the north wall. No loose bar over the landing.
  const hW = 0.9;
  const wr = (xa: number, za: number, xb: number, zb: number, y: number, wy: number) => wallRail(put, box, xa, za + hW - GUARD_H, xb, zb + hW - GUARD_H, y, wy, mat);
  const xEnd1 = s0 + N1_P2_FLIGHT1 * T;
  const xf = c.x1 - 0.06;
  const ys = c.y0 + 0.06;
  const yn = c.y1 - 0.06;
  if (c.id === "core") {
    const yv = c.y0 + 0.05;
    guardRun(put, box, s0, R, xEnd1, N1_P2_FLIGHT1 * R, yv, mat);
    guardRun(put, box, c.n7, zMid, c.x1 - 0.04, zMid, yv, mat);
  } else {
    wr(s0, R, xEnd1, N1_P2_FLIGHT1 * R, ys, c.y0);
    put(mat, box(xEnd1 - 0.02, N1_P2_FLIGHT1 * R + hW - 0.02, ys - 0.02, xEnd1 + 0.02, zMid + hW + 0.02, ys + 0.02)); // gooseneck
    wr(xEnd1, zMid, xf, zMid, ys, c.y0);
  }
  // far wall of the mid landing, on brackets
  put(mat, box(xf - 0.02, zMid + hW - 0.02, ys, xf + 0.02, zMid + hW + 0.02, yn));
  for (const y of [ys + 0.3, (ys + yn) / 2, yn - 0.3]) put("steelBrush", box(xf, zMid + hW - 0.06, y - 0.01, c.x1, zMid + hW - 0.02, y + 0.01));
  wr(xf, zMid, c.n7, zMid, yn, c.y1);
  put(mat, box(c.n7 - 0.02, zMid + hW - 0.02, yn - 0.02, c.n7 + 0.02, (N1_P2_FLIGHT1 + 2) * R + hW + 0.02, yn + 0.02)); // gooseneck
  wr(c.n7, (N1_P2_FLIGHT1 + 2) * R, topX, zTop, yn, c.y1);

  // Piso 2 arrival: L-shaped slab opening — full guard along the floor edge next to the
  // descending flight (lane B from n1p2Top to n0) so nobody falls in (Luisa, 4-dic-2026)
  const zP2 = zTop;
  guardRun(put, box, topX, zP2, c.n0, zP2, yB0 + 0.02, mat);
  newel(put, box, topX, zP2, yB0 - 0.02, yB0 + 0.06, mat);
  newel(put, box, c.n0, zP2, yB0 - 0.02, yB0 + 0.06, mat);
}

/** Linear drainage channel with a slotted stainless grate, along x or y. */
function grate(put: Put, a: number, b: number, at: number, axis: "x" | "y", w = 0.16) {
  const g = axis === "x" ? box(a, 0.03, at - w / 2, b, 0.0505, at + w / 2) : box(at - w / 2, 0.03, a, at + w / 2, 0.0505, b);
  put("grate", g);
}

function floorBand(put: Put, x0: number, y0: number, x1: number, y1: number, mat = "borde") {
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
  put(mat, box(x0, 0.03, y0, x1, mat === "borde" ? 0.048 : 0.046, y1));
}

// ------------------------------------------------------------------ referencia Andrea (3-dic-2026)

/**
 * The two 0.70 m shafts next to the lavamanos (DWG, used as registration squares) are
 * waste chutes (client, 3-dic-2026). The north-face 0.50 m openings are filled with
 * stucco and a recessed stainless hopper door, a cleanout below and a labelled plate.
 */
function wasteChutes(put: Put) {
  const hatches = (geom.leaves as Array<{ x0: number; y0: number; x1: number; y1: number; axis: string }>).filter(isChuteHatch);
  for (const c of hatches) {
    const cx = (c.x0 + c.x1) / 2;
    const face = c.y1; // north, the lavamanos corridor
    const F = 0.03;
    const sill = 0.9;
    const head = 1.42;
    // Flush stainless frame and a recessed hopper (bottom-hinged, closed).
    put("steelBrush", box(c.x0, sill - F, face - 0.02, c.x1, head + F, face + 0.016));
    put("dark", box(c.x0 + F, sill, face - 0.09, c.x1 - F, head, face - 0.02));
    put("steelBrush", box(c.x0 + F + 0.008, sill + 0.012, face - 0.05, c.x1 - F - 0.008, head - 0.012, face - 0.008));
    // Bottom hinge
    put("steelBrush", box(c.x0 + F, sill - 0.012, face - 0.055, c.x1 - F, sill + 0.022, face + 0.01));
    // Horizontal pull
    const hy = (sill + head) / 2;
    put("steelBrush", box(cx - 0.07, hy - 0.012, face - 0.006, cx + 0.07, hy + 0.012, face + 0.032));
    // Cleanout / service panel below
    const p0 = 0.18, p1 = 0.48;
    put("steelBrush", box(cx - 0.15, p0 - 0.018, face - 0.008, cx + 0.15, p1 + 0.018, face + 0.014));
    put("steelBrush", box(cx - 0.12, p0 + 0.02, face + 0.012, cx + 0.12, p1 - 0.02, face + 0.018));
    put("steelBrush", box(cx - 0.035, (p0 + p1) / 2 - 0.008, face + 0.018, cx + 0.035, (p0 + p1) / 2 + 0.008, face + 0.03));
    pending.push(chuteSign(cx, 1.62, face + 0.016, 0, 1));
  }
}

/** Bronze number plate over a vitrina; (nx, ny) outward normal in plan. */
function platesForRooms() {
  const out: THREE.Object3D[] = [];
  for (const room of geom.rooms) {
    if (room.id === "101" || room.id === "102") continue;
    let best: { f: (typeof geom.fronts)[number]; nx: number; ny: number; len: number } | null = null;
    for (const f of geom.fronts) {
      if ((f as { edge?: string }).edge) continue;
      const along = f.axis === "x";
      const len = along ? f.x1 - f.x0 : f.y1 - f.y0;
      const mx = (f.x0 + f.x1) / 2;
      const my = (f.y0 + f.y1) / 2;
      for (const sg of [-1, 1]) {
        const nx = along ? 0 : sg;
        const ny = along ? sg : 0;
        const inRoom = pointInRingLocal(mx - nx * 0.3, my - ny * 0.3, room.polygon);
        const outside = !geom.rooms.some((r) => pointInRingLocal(mx + nx * 0.3, my + ny * 0.3, r.polygon));
        if (inRoom && outside && (!best || len > best.len)) best = { f, nx, ny, len };
      }
    }
    if (!best) continue;
    const { f, nx, ny } = best;
    const x = (f.x0 + f.x1) / 2 + nx * 0.09;
    const y = (f.y0 + f.y1) / 2 + ny * 0.09;
    const plate = numberPlate(room.id, nx ? (nx > 0 ? f.x1 : f.x0) + nx * 0.012 : x, 3.3, ny ? (ny > 0 ? f.y1 : f.y0) + ny * 0.012 : y);
    plate.rotation.y = Math.atan2(nx, ny);
    out.push(plate);
  }
  return out;
}

function buildDressing(put: Put) {
  // Ground under the whole plate (patio west of 101 and the strips outside the slab outline).
  // (open over the entrance ramp: the ramp runs below N+0.00 there)
  // (holed over the stair wells and the lift shafts: t45, the paving capped the wells seen from
  // below and showed through the open lift doors)
  const ground = (x0: number, y0: number, x1: number, y1: number) => {
    for (const r of rectMinusHoles([x0, y0, x1, y1], N1_FLOOR_HOLES)) put("stone", box(r[0], -0.06, r[1], r[2], 0.0, r[3]));
  };
  ground(-0.02, -0.02, ENTRY.x0, D + 0.02);
  ground(ENTRY.x1, -0.02, W + 0.02, sideStair.y0);
  ground(ENTRY.x1, sideStair.y0, sideStair.xTop, D + 0.02);
  ground(sideStair.xFoot + 0.22, sideStair.y0, W + 0.02, D + 0.02); // open over the rear stair cut
  ground(ENTRY.x0, RAMP.y1, ENTRY.x1, D + 0.02);

  // Park street as in the renders (dark asphalt, brick gutter line, white edge line, no furniture,
  // trees or cars) is built with the andén in buildSidewalk, sloped like the park.
  // (the street, its gutter line and the edge line follow the park slope: see buildSidewalk)
  put("paver", box(W + 0.3, -0.02, -1.8, W + 2.8, 0.03, D + 1));
  put("asphalt", box(W + 2.8, -0.05, -6, W + 10, 0.0, D + 3));
  put("paver", box(-2.6, -0.9, 8, -0.15, -0.84, D - 1));
  put("asphalt", box(-11, -0.92, 8, -2.6, -0.86, D));
}

export { buildStructure, grate, floorBand, wasteChutes, platesForRooms, buildDressing };
