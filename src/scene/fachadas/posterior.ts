/**
 * Fachada posterior: vanos, portones, puerta de acceso y la escalera lateral a la calle.
 */
import * as THREE from "three";
import geom from "../../data/nivel1.geometry.json";
import { SHOP_DOORS, SHOP_DOOR_HEAD, VITRINA_BOTTOM_RAIL } from "../../shopDoors";
import { ARRIVAL, D, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, sideStair, streetZ } from "../../site";
import { shopLeaf } from "../core/doorLeaves.ts";
import { type Put, archShape, archSurround, box, extrudeZ, spandrel } from "../core/geometry.ts";
import { SLAB } from "../core/levels.ts";
import { QUOIN_TOOTH, brickRing, shrub, wallLantern } from "./detalles.ts";

/**
 * Rear front of Nivel 1 after render-posterior: the whole face in tolete brick with the four
 * arched windows (black frames) and the straight door of the plan (AR_02 / AR_06), a soldier
 * ring on each arch, and the 1 m terrace over the retaining wall with a black iron railing
 * and a brick planter.
 */
function buildRearFront(put: Put) {
  const rearY = geom.rearBays[0]?.y ?? D - 1.15;
  const face = rearY + 0.15; // outer face of the rear piers
  const sill = 0.02; // client 3-dic-2026: glass of the rear arches goes to the floor, no brick sill
  const xa = 1.23;
  const xb = 25.55;
  // Brick veneer with the openings cut out.
  const veneer = new THREE.Shape();
  veneer.moveTo(xa, 0);
  veneer.lineTo(xb, 0);
  veneer.lineTo(xb, SLAB);
  veneer.lineTo(xa, SLAB);
  veneer.lineTo(xa, 0);
  for (const bay of geom.rearBays) {
    const hole = new THREE.Path();
    if (bay.kind === "arch") {
      const r = (bay.x1 - bay.x0) / 2;
      const spring = 3.5 - r - 0.02;
      const cx = (bay.x0 + bay.x1) / 2;
      hole.moveTo(bay.x0, sill);
      hole.lineTo(bay.x1, sill);
      hole.lineTo(bay.x1, spring);
      hole.absarc(cx, spring, r, 0, Math.PI, false);
      hole.lineTo(bay.x0, sill);
    } else {
      hole.moveTo(bay.x0, 0.02);
      hole.lineTo(bay.x1, 0.02);
      hole.lineTo(bay.x1, 2.7);
      hole.lineTo(bay.x0, 2.7);
      hole.lineTo(bay.x0, 0.02);
    }
    veneer.holes.push(hole);
  }
  put("brick", extrudeZ(veneer, face, face + 0.07, 24));
  put("brick", box(xa - 0.02, SLAB - 0.3, face, xb + 0.02, SLAB + 0.06, face + 0.12));

  for (const bay of geom.rearBays) {
    const y = bay.y;
    if (bay.kind === "arch") {
      const r = (bay.x1 - bay.x0) / 2;
      const spring = 3.5 - r - 0.02;
      const shop = SHOP_DOORS.find((d) => d.edge === "rear" && d.bbox[0] >= bay.x0 - 0.05 && d.bbox[2] <= bay.x1 + 0.05);
      put("stucco", extrudeZ(spandrel(bay.x0, bay.x1, spring, 3.5), y, y + 0.15));
      brickRing(put, bay.x0, bay.x1, spring, 0.255, face, face + 0.088, sill);
      const glass = archShape(bay.x0 + 0.05, bay.x1 - 0.05, sill, spring);
      if (shop) {
        const hole = new THREE.Path();
        hole.moveTo(shop.bbox[0], sill);
        hole.lineTo(shop.bbox[2], sill);
        hole.lineTo(shop.bbox[2], SHOP_DOOR_HEAD);
        hole.lineTo(shop.bbox[0], SHOP_DOOR_HEAD);
        hole.lineTo(shop.bbox[0], sill);
        glass.holes.push(hole);
      }
      put("glass", extrudeZ(glass, y + 0.08, y + 0.1, 24));
      // Black aluminium: perimeter, one transom at the spring, three mullions.
      put("frameBlack", extrudeZ(archSurround(bay.x0 + 0.05, bay.x1 - 0.05, spring, 0.05, sill), y + 0.06, y + 0.12, 24));
      put("frameBlack", box(bay.x0 + 0.05, spring - 0.02, y + 0.06, bay.x1 - 0.05, spring + 0.02, y + 0.12));
      const cx = (bay.x0 + bay.x1) / 2;
      const hitsDoor = (x: number) => shop && x > shop.bbox[0] - 0.03 && x < shop.bbox[2] + 0.03;
      if (!hitsDoor(cx)) put("frameBlack", box(cx - 0.025, sill, y + 0.06, cx + 0.025, spring + r - 0.05, y + 0.12));
      for (const f of [0.25, 0.75]) {
        const x = bay.x0 + (bay.x1 - bay.x0) * f;
        if (!hitsDoor(x)) put("frameBlack", box(x - 0.02, sill, y + 0.06, x + 0.02, spring, y + 0.12));
      }
      // Slim black bottom rail at the floor; no brick sill (client 3-dic-2026).
      put("frameBlack", box(bay.x0 + 0.04, 0.0, y + 0.06, bay.x1 - 0.04, VITRINA_BOTTOM_RAIL, y + 0.12));
      if (shop) {
        put("frameBlack", box(shop.bbox[0] - 0.04, 0.02, y + 0.06, shop.bbox[0], SHOP_DOOR_HEAD, y + 0.12));
        put("frameBlack", box(shop.bbox[2], 0.02, y + 0.06, shop.bbox[2] + 0.04, SHOP_DOOR_HEAD, y + 0.12));
        put("frameBlack", box(shop.bbox[0], SHOP_DOOR_HEAD - 0.04, y + 0.06, shop.bbox[2], SHOP_DOOR_HEAD, y + 0.12));
        shopLeaf(put, shop, "frameBlack");
      }
    } else {
      put("stucco", box(bay.x0, 2.7, y, bay.x1, 3.5, y + 0.15));
      put("frameBlack", box(bay.x0, 0.02, y + 0.04, bay.x0 + 0.06, 2.7, y + 0.14));
      put("frameBlack", box(bay.x1 - 0.06, 0.02, y + 0.04, bay.x1, 2.7, y + 0.14));
      put("frameBlack", box(bay.x0, 2.64, y + 0.04, bay.x1, 2.7, y + 0.14));
    }
  }
  for (const bay of geom.rearBays.filter((b) => b.kind === "arch")) {
    const x = bay.x1 + 0.255 + QUOIN_TOOTH + 0.17; // ring + teeth + lantern half width + clearance
    if (x < xb - 0.3) wallLantern(put, x, 2.3, face + 0.07, 1, 0.9);
  }

  // Terrace railing over the retaining wall, open at the arrival of the side stair (no planter there).
  const railY = D - 0.12;
  const cuts: Array<[number, number]> = [];
  cuts.push([ARRIVAL.x0, ARRIVAL.x1]); // empty gap at the stair arrival + the stair cut (t40)
  for (const d of SHOP_DOORS) if (d.edge === "rear") cuts.push([d.bbox[0] - 0.15, d.bbox[2] + 0.15]);
  cuts.sort((a, b) => a[0] - b[0]);
  const runs: Array<[number, number]> = [];
  let cursor = xa;
  for (const [c0, c1] of cuts) {
    if (c0 > cursor + 0.05) runs.push([cursor, c0]);
    cursor = Math.max(cursor, c1);
  }
  if (xb - cursor > 0.05) runs.push([cursor, xb]);
  for (const [a, b] of runs) {
    put("lamp", box(a, 0.98, railY - 0.025, b, 1.02, railY + 0.025));
    put("lamp", box(a, 0.12, railY - 0.015, b, 0.15, railY + 0.015));
    for (let x = a; x <= b + 1e-6; x += 0.12) put("lamp", box(x - 0.008, 0.12, railY - 0.008, x + 0.008, 0.98, railY + 0.008));
    for (let x = a; x <= b + 1e-6; x += Math.max(0.6, (b - a) / Math.ceil((b - a) / 1.5))) {
      put("lamp", box(x - 0.025, 0.0, railY - 0.025, x + 0.025, 1.04, railY + 0.025));
    }
    // Brick planter at the foot of the railing, with hanging plants (render).
    // slim (0.26 m) so the 1 m terrace stays walkable from the stair arrival (t40)
    put("brick", box(a, 0.0, railY - 0.32, b, 0.42, railY - 0.06));
    put("soil", box(a + 0.06, 0.42, railY - 0.27, b - 0.06, 0.45, railY - 0.11));
    for (let x = a + 0.3; x < b - 0.2; x += 0.5) {
      shrub(put, x, railY - 0.19, 0.44, 0.16, 0.38, false, Math.round(x * 17));
      // trailing plants spilling over the railing (render-posterior)
      if (Math.round(x * 2) % 3 === 0) {
        const g = new THREE.PlaneGeometry(0.26, 0.9);
        g.rotateX(Math.PI);
        g.translate(x, 0.0, railY + 0.03);
        g.userData.uvDone = true;
        put("frond", g);
      }
    }
  }
}

/**
 * Side stair of the rear (Andrea's SketchUp, video-t40 0:46–0:50): in a 1.00 m strip set back
 * behind the street face line, cut into the terrace. Foot landing at the east corner one riser
 * above the street (N−1.53), entered from the street; the flight climbs toward −x to the terrace
 * N+0.00. Solid concrete with stone treads; no metal railing, the street side is the stair's own
 * solid flank (Andrea). Plain render on the back of the cut under the storefront and at the end.
 */
function buildStair(put: Put) {
  const { xTop, xFoot, footX0, footZ, y0, yOut } = sideStair;
  for (let i = 1; i <= STAIR_STEPS - 2; i++) {
    const xa = xTop + (i - 1) * STAIR_TREAD;
    const xb = xa + STAIR_TREAD;
    const top = -STAIR_RISER * i;
    put("concrete", box(xa, streetZ(xb) - 0.3, y0, xb, top - 0.04, yOut));
    put("stone", box(xa - 0.02, top - 0.04, y0, xb, top, yOut + 0.02));
  }
  // foot landing at the corner, one riser above the street
  put("concrete", box(footX0, streetZ(footX0) - 0.3, y0, xFoot, footZ - 0.04, yOut));
  put("stone", box(footX0 - 0.02, footZ - 0.04, y0, xFoot, footZ, yOut + 0.02));
  // back of the cut (under the storefront of the last arch) and the east end wall
  put("stucco", box(xTop, footZ - 0.2, y0 - 0.06, xFoot + 0.2, 0.0, y0));
  put("stucco", box(xFoot, streetZ(xFoot) - 0.3, y0 - 0.06, xFoot + 0.22, 0.0, yOut));
  put("stone", box(xFoot, -0.04, y0 - 0.06, xFoot + 0.22, 0.0, yOut));
}

export { buildRearFront, buildStair };
