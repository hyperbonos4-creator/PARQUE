/**
 * Upper park front of the tower (FACHADA FRONTAL AR_06, section AA', render fachada parque):
 *  - tile cornice at N+14.10 (floor of Piso 5) along the whole front, 0.18 m past both sides:
 *    a brick fillet, a white stucco fascia and a sloping course of clay canal tiles (teja) that
 *    runs back up into the terrace parapet (section AA': the sloped piece at N5);
 *  - Piso 5 terrace parapet: solid stucco, 0.15 m, top N+15.18, concrete coping;
 *  - brick pilasters on the set-back front (y = 3.30) of Pisos 5-7 on the two party walls between
 *    the three bays (x 15.71-15.86 and 21.56-21.71), from N+14.10 to the roof coping.
 */
import * as THREE from "three";
import { frontWallTop } from "../torre/cubierta.ts";
import { TERRACE_PARAPET_H, TERRACE_Y, floorZ, plan, terraceParapet } from "../../torre.ts";
import { type Put, box, prism } from "../core/geometry.ts";

/** x range of the front of the main body (N5 slab edge on y = 0). */
function frontRange() {
  const ring = plan("P5").slab ?? [];
  const xs = ring.filter((p) => Math.abs(p[1]) < 0.01).map((p) => p[0]);
  return { x0: Math.min(...xs), x1: Math.max(...xs) };
}

export const CORNICE = { over: 0.18, out: 0.45, z0: 13.78, fascia: 14.02, tileTop: 14.3 };

/** Tile cornice and the Piso 5 terrace parapet (Piso 5 group). */
export function piso5Front(put: Put, putD: Put = put) {
  const z = floorZ("P5");
  const { x0, x1 } = frontRange();
  const a = x0 - CORNICE.over;
  const b = x1 + CORNICE.over;
  // brick fillet and white fascia (the slab edge brick band of the floor stays behind it)
  put("brick", box(a + 0.04, CORNICE.z0, -0.08, b - 0.04, CORNICE.z0 + 0.08, 0));
  put("stucco", box(a, CORNICE.z0 + 0.08, -CORNICE.out + 0.02, b, CORNICE.fascia, 0));
  put("brick", box(a - 0.01, CORNICE.fascia - 0.03, -CORNICE.out - 0.01, b + 0.01, CORNICE.fascia, -CORNICE.out + 0.04));
  // sloping board under the tiles (terracotta), from the fascia edge up to the parapet face
  const run = CORNICE.out;
  const rise = CORNICE.tileTop - CORNICE.fascia;
  const slope = Math.atan2(rise, run);
  const L = Math.hypot(run, rise) + 0.04;
  const board = new THREE.BoxGeometry(b - a, 0.025, L);
  board.rotateX(-slope);
  board.translate((a + b) / 2, CORNICE.fascia + rise / 2, -run / 2);
  put("pot", board);
  // canal tiles: half cylinders down the slope, convex side up, every 0.16 m, cover tiles between
  // stucco end blocks (bookends) with a sloped top over the tile ends: no tile pokes out past the cornice
  const END = 0.16;
  const prof = new THREE.Shape();
  prof.moveTo(0, CORNICE.z0 + 0.08);
  prof.lineTo(CORNICE.out + 0.01, CORNICE.z0 + 0.08);
  prof.lineTo(CORNICE.out + 0.01, CORNICE.fascia + 0.05);
  prof.lineTo(0, CORNICE.tileTop + 0.08);
  prof.lineTo(0, CORNICE.z0 + 0.08);
  for (const x of [a - 0.01, b - END + 0.01]) {
    const g = new THREE.ExtrudeGeometry(prof, { depth: END, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(x, 0, 0);
    put("stucco", g);
  }
  const ta = a + END;
  const tb = b - END;
  const n = Math.floor((tb - ta) / 0.16);
  const step = (tb - ta) / n;
  const tile = (() => {
    const g = new THREE.CylinderGeometry(0.068, 0.078, L, 7, 1, true, Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2); // axis along z (down the slope after the tilt)
    g.rotateX(-slope);
    return g;
  })();
  for (let i = 0; i < n; i++) {
    const g = tile.clone();
    g.translate(ta + (i + 0.5) * step, CORNICE.fascia + rise / 2 + 0.012, -run / 2);
    putD("pot", g);
  }
  // terrace parapet (front + the two short side pieces), concrete coping
  for (const q of terraceParapet("P5")) {
    put("stucco", prism(q, z, z + TERRACE_PARAPET_H - 0.05));
    put("concrete", prism(q, z + TERRACE_PARAPET_H - 0.05, z + TERRACE_PARAPET_H));
  }
}

/** The two brick pilasters of the set-back front, one storey piece per floor group. */
export function setbackPilasters(put: Put, z0: number, z1: number) {
  for (const xc of [15.785, 21.635]) {
    put("brick", box(xc - 0.16, z0, TERRACE_Y - 0.04, xc + 0.16, z1, TERRACE_Y + 0.01));
  }
}

/** Pilasters end with the front perimeter wall of the tile roof (cubierta.ts). */
export const PILASTER_TOP = frontWallTop(TERRACE_Y);
