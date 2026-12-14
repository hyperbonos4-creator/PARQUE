/**
 * Fachada posterior: vanos, portones, puerta de acceso y la escalera lateral a la calle.
 */
import * as THREE from "three";
import geom from "../../data/nivel1.geometry.json" with { type: "json" };
import { SHOP_DOORS, SHOP_DOOR_HEAD, VITRINA_BOTTOM_RAIL } from "../../shopDoors.ts";
import { ARRIVAL, D, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, sideStair, streetZ } from "../../site.ts";
import { shopLeaf } from "../core/doorLeaves.ts";
import { type Put, archShape, archSurround, box, extrudeZ, spandrel } from "../core/geometry.ts";
import { SLAB } from "../core/levels.ts";
import { QUOIN_TOOTH, brickRing, shrub, wallLantern } from "./detalles.ts";
import { jasmineHang } from "../garden.ts";

/**
 * Rear front of Nivel 1 after render-posterior: the whole face in tolete brick with the four
 * arched windows (black frames) and the straight door of the plan (AR_02 / AR_06), a soldier
 * ring on each arch, and the 1 m terrace over the retaining wall with a black iron railing
 * and planters hung on the street face of the wall (free terrace).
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
  // (Luisa 12-dic-2026, Apto 205 sala) la torre desde el Piso 2 vuela sobre la fachada posterior del N1:
  // esta cornisa (y 43.389–43.509) queda BAJO el piso de madera de las salas posteriores y su remate
  // SLAB+0.06 asomaba 3 cm sobre la madera (franja de ladrillo). Remate a SLAB+0.012, bajo la madera (z+0.016).
  put("brick", box(xa - 0.02, SLAB - 0.3, face, xb + 0.02, SLAB + 0.012, face + 0.12));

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
    put("frameBlack", box(a, 0.98, railY - 0.025, b, 1.02, railY + 0.025));
    put("frameBlack", box(a, 0.12, railY - 0.015, b, 0.15, railY + 0.015));
    for (let x = a; x <= b + 1e-6; x += 0.12) put("frameBlack", box(x - 0.008, 0.12, railY - 0.008, x + 0.008, 0.98, railY + 0.008));
    for (let x = a; x <= b + 1e-6; x += Math.max(0.6, (b - a) / Math.ceil((b - a) / 1.5))) {
      put("frameBlack", box(x - 0.025, 0.0, railY - 0.025, x + 0.025, 1.04, railY + 0.025));
    }
  }
  // (Luisa, dic-2026, architect's reference render) The terrace stays clear: no planter on the
  // walking side of the railing. The planters hang OUTSIDE, on the street face of the retaining
  // wall under its brick coping: light boxes with a brick rim, alternating with brick piers,
  // planted with large-leaf tropical plants of mixed heights and ivy falling toward the street.
  // Not over the S1 vehicle opening (its head is at N−0.45).
  const S1 = geom.gates.find((g) => g.id === "S1");
  const skip: Array<[number, number]> = S1 ? [[S1.x0 - 0.1, S1.x1 + 0.1]] : [];
  // (Luisa 4-dic-2026) the planter ledge runs to the west end of the wall (x = 0) and ENDS with
  // a planter and its brick corbel: no bare strip past the last one
  const pRuns = runs.map(([a, b], i): [number, number] => [i === 0 ? PLANTER_X0 : a, b]);
  hangingPlanters(put, pRuns, skip);
}

/** Street face of the retaining wall (rear) and the planter boxes hung on it. */
const WALL_OUT = D + 0.22;
/** West end of the retaining wall (estructura.ts: the wall pieces start at x = 0). */
export const PLANTER_X0 = 0;
const BOX_DEPTH = 0.4;
const PIER_W = 0.3;
function hangingPlanters(put: Put, runs: Array<[number, number]>, skip: Array<[number, number]>) {
  const y0 = WALL_OUT;
  const y1 = WALL_OUT + BOX_DEPTH;
  const top = 0.02; // just under the wall's brick coping (0.08)
  const bottom = -0.5;
  // free spans: the railing runs minus the vehicle opening
  const spans: Array<[number, number]> = [];
  for (const [a, b] of runs) {
    let cur = a;
    for (const [s0, s1] of skip) {
      if (s1 <= cur || s0 >= b) continue;
      if (s0 > cur) spans.push([cur, s0]);
      cur = Math.max(cur, s1);
    }
    if (b > cur) spans.push([cur, b]);
  }
  let seed = 1;
  for (const [a, b] of spans) {
    if (b - a < PIER_W * 2 + 0.6) continue;
    // boxes of ~1.5 m between piers, evenly split
    const n = Math.max(1, Math.round((b - a - PIER_W) / (1.5 + PIER_W)));
    const L = (b - a - PIER_W * (n + 1)) / n;
    for (let i = 0; i <= n; i++) {
      const px = a + i * (L + PIER_W);
      // brick pier with a light concrete cap
      put("brick", box(px, bottom - 0.18, y0, px + PIER_W, top + 0.1, y1 + 0.04));
      put("concrete", box(px - 0.015, top + 0.1, y0, px + PIER_W + 0.015, top + 0.14, y1 + 0.055));
      if (i === n) break;
      const x0 = px + PIER_W;
      const x1 = x0 + L;
      // light planter body, brick rim on top, soil
      put("castConcrete", box(x0, bottom, y0, x1, top, y1));
      put("brick", box(x0, top, y1 - 0.11, x1, top + 0.06, y1 + 0.01));
      put("soil", box(x0 + 0.02, top - 0.04, y0 + 0.02, x1 - 0.02, top - 0.01, y1 - 0.11));
      planterPlants(put, x0, x1, y0 + 0.04, y1 - 0.12, top - 0.02, seed++);
    }
  }
}

/** Mixed tropical planting of one box and the ivy falling over its front (outward = +plan y). */
function planterPlants(put: Put, x0: number, x1: number, z0: number, z1: number, soil: number, seed: number) {
  let s = seed * 7919 + 17;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const zc = (z0 + z1) / 2;
  // one or two tall leaf clumps (bird-of-paradise / philodendron) and small palms between
  const L = x1 - x0;
  const tall = L > 1.2 ? 2 : 1;
  for (let k = 0; k < tall; k++) {
    const x = x0 + (L * (k + 0.5 + (rnd() - 0.5) * 0.3)) / tall;
    leafClump(put, x, zc, soil, 0.95 + 0.45 * rnd(), 0.55 + 0.2 * rnd(), rnd);
  }
  for (let x = x0 + 0.22; x < x1 - 0.15; x += 0.45 + rnd() * 0.15) {
    shrub(put, x, zc + (rnd() - 0.5) * 0.06, soil + 0.02, 0.17, 0.32 + 0.18 * rnd(), false, Math.round(x * 23) + seed);
    if (rnd() < 0.45) fanPalm(put, x + 0.1, zc, soil, 0.55 + 0.3 * rnd(), rnd);
  }
  // ivy: hanging cards over the front, uneven lengths, a few reaching through to the railing
  for (let x = x0 + 0.12; x < x1 - 0.1; x += 0.24 + rnd() * 0.12) {
    jasmineHang(put, x, WALL_OUT + BOX_DEPTH + 0.015, 0, 1, 0.3 + rnd() * 0.18, soil + 0.08, 0.45 + rnd() * 0.75);
  }
}

/** Large-leaf clump: broad leaf cards on long stems fanning out from the soil. */
function leafClump(put: Put, x: number, z: number, y0: number, h: number, spread: number, rnd: () => number) {
  const n = 9;
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const hh = h * (0.65 + 0.35 * rnd());
    const g = new THREE.PlaneGeometry(spread * (0.55 + 0.25 * rnd()), hh, 1, 3);
    g.translate(0, hh / 2, 0);
    g.rotateX(-(0.25 + rnd() * 0.35)); // leaning out
    g.rotateY(yaw);
    g.translate(x + (rnd() - 0.5) * 0.08, y0, z + (rnd() - 0.5) * 0.06);
    g.userData.uvDone = true;
    put(i % 3 === 0 ? "frond" : "leafy", g);
  }
}

/** Small palm: a crown of frond cards. */
function fanPalm(put: Put, x: number, z: number, y0: number, h: number, rnd: () => number) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(0.22, h * (0.75 + 0.3 * rnd()));
    g.translate(0, (h * 0.9) / 2, 0);
    g.rotateX(-(0.45 + rnd() * 0.4));
    g.rotateY((i / n) * Math.PI * 2 + rnd() * 0.4);
    g.translate(x, y0, z);
    g.userData.uvDone = true;
    put("frond", g);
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
