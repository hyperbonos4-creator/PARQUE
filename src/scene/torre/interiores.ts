/**
 * Interiores de los apartamentos (torre, hito 2): hojas y marcos de puerta, muebles de cocina,
 * baño, ropas y alcobas, mesones y closets. Todo sale de los bloques y sombreados del DWG
 * (src/torre.ts furnitureOf): posición y tamaño del bloque; la altura y el lado del respaldo
 * (el lado del bloque pegado a un muro) son supuestos (docs/torre.md).
 * Van en el grupo `P3i`… de cada piso: el visor solo los muestra en la vista de ese piso o
 * cuando se camina por él (main.ts syncTower).
 */
import * as THREE from "three";
import { DOOR_HEAD, floorZ, furnitureOf, plan, pointInRingT, type FurnitureItem } from "../../torre.ts";
import { STAIR_CORES, type TowerId } from "../../vertical.ts";
import { type Put, box, prism } from "../core/geometry.ts";

type Ring = number[][];
export const interiorGroup = (id: TowerId) => `${id}i`;

/** Box along a plan segment a->b, `t` thick (centred), from h0 to h1. */
function segBox(a: number[], b: number[], t: number, h0: number, h1: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(L, h1 - h0, t);
  g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  g.translate((a[0] + b[0]) / 2, (h0 + h1) / 2, (a[1] + b[1]) / 2);
  return g;
}

/** Door frame (jambs + head under the lintel) and the leaf, open against the wall (DWG arc). */
function doors(put: Put, id: TowerId, z: number) {
  for (const d of plan(id).doors) {
    if (!d.gap || d.gap.length !== 4) continue;
    const g = d.gap;
    // the two long edges run along the leaf line, the short ones are the wall faces of the jambs
    const e = (i: number) => Math.hypot(g[(i + 1) % 4][0] - g[i][0], g[(i + 1) % 4][1] - g[i][1]);
    const s = e(0) < e(1) ? 0 : 1; // first short edge
    for (const i of [s, s + 2]) {
      const p = g[i % 4];
      const q = g[(i + 1) % 4];
      const o = g[(i + 2) % 4]; // next corner: the inward direction along the gap
      const ux = o[0] - q[0];
      const uy = o[1] - q[1];
      const L = Math.hypot(ux, uy) || 1;
      const t = 0.045;
      const quad = [p, q, [q[0] + (ux / L) * t, q[1] + (uy / L) * t], [p[0] + (ux / L) * t, p[1] + (uy / L) * t]];
      put("lacquer", prism(quad, z, z + DOOR_HEAD));
    }
    put("lacquer", prism(g, z + DOOR_HEAD - 0.045, z + DOOR_HEAD));
    // leaf: hinge -> open end of the swing arc, 4 cm thick, 1 cm off the floor
    const len = Math.min(d.r, Math.hypot(d.closed[0] - d.hinge[0], d.closed[1] - d.hinge[1])) - 0.05;
    const dx = d.open[0] - d.hinge[0];
    const dy = d.open[1] - d.hinge[1];
    const L = Math.hypot(dx, dy) || 1;
    const a = [d.hinge[0] + (dx / L) * 0.03, d.hinge[1] + (dy / L) * 0.03];
    const b = [d.hinge[0] + (dx / L) * (0.03 + len), d.hinge[1] + (dy / L) * (0.03 + len)];
    // stair doors: black steel fire door as at N1 and the basements (not a wooden leaf)
    const stair = STAIR_CORES.some((c) => Math.abs(d.hinge[0] - c.x0) < 0.2 && d.hinge[1] > c.y0 - 0.1 && d.hinge[1] < c.y1 + 0.1);
    put(stair ? "frameBlack" : "oakDoor", segBox(a, b, 0.04, z + 0.01, z + DOOR_HEAD - 0.05));
    // lever handle near the free edge
    const hx = d.hinge[0] + (dx / L) * (len - 0.03);
    const hy = d.hinge[1] + (dy / L) * (len - 0.03);
    put("chrome", box(hx - 0.04, z + 1.0, hy - 0.04, hx + 0.04, z + 1.03, hy + 0.04));
  }
}

type Side = "x0" | "x1" | "y0" | "y1";
/** The side of a block that backs onto a wall (probe 0.15 m out of each side midpoint). */
function backSide(walls: Ring[], f: FurnitureItem, prefer: "long" | "short" | "any" = "any"): Side {
  const mx = (f.x0 + f.x1) / 2;
  const my = (f.y0 + f.y1) / 2;
  const probes: Array<[Side, number, number]> = [
    ["x0", f.x0 - 0.15, my],
    ["x1", f.x1 + 0.15, my],
    ["y0", mx, f.y0 - 0.15],
    ["y1", mx, f.y1 + 0.15],
  ];
  const longX = f.x1 - f.x0 >= f.y1 - f.y0;
  const ok = (s: Side) => prefer === "any" || (prefer === "long") === (s[0] === "y" ? longX : !longX);
  const hit = probes.filter(([s, x, y]) => ok(s) && walls.some((w) => pointInRingT(x, y, w)));
  if (hit.length) return hit[0][0];
  return prefer === "short" ? (longX ? "x0" : "y0") : longX ? "y1" : "x1";
}

/**
 * Local frame of a block: u along the back wall (0…w), v away from it (0…d).
 * B(u0, v0, u1, v1, h0, h1) puts a box in that frame.
 */
function frame(put: Put, f: FurnitureItem, side: Side, z: number) {
  const w = side[0] === "y" ? f.x1 - f.x0 : f.y1 - f.y0;
  const d = side[0] === "y" ? f.y1 - f.y0 : f.x1 - f.x0;
  const B = (mat: string, u0: number, v0: number, u1: number, v1: number, h0: number, h1: number) => {
    let r: number[];
    if (side === "y0") r = [f.x0 + u0, f.y0 + v0, f.x0 + u1, f.y0 + v1];
    else if (side === "y1") r = [f.x0 + u0, f.y1 - v1, f.x0 + u1, f.y1 - v0];
    else if (side === "x0") r = [f.x0 + v0, f.y0 + u0, f.x0 + v1, f.y0 + u1];
    else r = [f.x1 - v1, f.y0 + u0, f.x1 - v0, f.y0 + u1];
    put(mat, box(r[0], z + h0, r[1], r[2], z + h1, r[3]));
  };
  return { w, d, B };
}

const COUNTER_TOP = 0.9;

function furniture(put: Put, id: TowerId, z: number) {
  const walls = plan(id).walls.map((w) => w.ring);
  for (const f of furnitureOf(id)) {
    const all = (mat: string, h0: number, h1: number, inset = 0) => put(mat, box(f.x0 + inset, z + h0, f.y0 + inset, f.x1 - inset, z + h1, f.y1 - inset));
    switch (f.kind) {
      case "counter":
      case "vanity": {
        const top = f.kind === "vanity" ? 0.85 : COUNTER_TOP;
        all("dark", 0, 0.1, 0.04);
        all("lacquer", 0.1, top - 0.04, 0.01);
        all("stone", top - 0.04, top);
        break;
      }
      case "closet": {
        all("oak", 0, 2.1, 0.01);
        all("lacquer", 2.1, 2.14);
        break;
      }
      case "sink":
        all("stainless", COUNTER_TOP, COUNTER_TOP + 0.006, 0.02);
        put("chrome", box((f.x0 + f.x1) / 2 - 0.015, z + COUNTER_TOP, (f.y0 + f.y1) / 2 - 0.015, (f.x0 + f.x1) / 2 + 0.015, z + COUNTER_TOP + 0.28, (f.y0 + f.y1) / 2 + 0.015));
        break;
      case "cooktop":
        all("dark", COUNTER_TOP, COUNTER_TOP + 0.008, 0.02);
        break;
      case "fridge":
        all("stainless", 0, 1.8, 0.02);
        break;
      case "washer":
        all("ceramic", 0, 0.85, 0.02);
        all("dark", 0.85, 0.87, 0.06);
        break;
      case "wc": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "short"), z);
        const m = w / 2;
        B("ceramic", m - 0.19, 0, m + 0.19, 0.2, 0, 0.8); // tank
        B("ceramic", m - 0.18, 0.2, m + 0.18, Math.min(d, 0.7), 0, 0.42); // bowl
        B("lacquer", m - 0.19, 0.2, m + 0.19, Math.min(d, 0.72), 0.42, 0.44); // seat
        break;
      }
      case "basin": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const m = w / 2;
        B("ceramic", m - 0.08, 0.02, m + 0.08, 0.16, 0, 0.78); // pedestal
        B("ceramic", 0.02, 0.0, w - 0.02, d - 0.02, 0.78, 0.86);
        B("chrome", m - 0.015, 0.02, m + 0.015, 0.1, 0.86, 1.02);
        B("mirror", 0.02, 0, w - 0.02, 0.01, 1.15, 1.85);
        break;
      }
      case "showerScreen":
        all("glass", 0, 2.0);
        all("chrome", 2.0, 2.02);
        break;
      case "shower": {
        const { w, B } = frame(put, f, backSide(walls, f), z);
        const m = w / 2;
        B("chrome", m - 0.012, 0, m + 0.012, 0.03, 1.0, 2.05); // riser
        B("chrome", m - 0.1, 0.03, m + 0.1, 0.23, 2.02, 2.05); // head
        B("chrome", m - 0.04, 0, m + 0.04, 0.05, 1.05, 1.15); // mixer
        break;
      }
      case "bed": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "short"), z);
        B("walnut", 0, 0, w, d, 0.0, 0.3);
        B("cushion", 0.03, 0.06, w - 0.03, d - 0.03, 0.3, 0.55);
        B("walnut", 0, 0, w, 0.06, 0, 1.1); // headboard
        const pw = w > 1.3 ? w / 2 - 0.12 : w - 0.2;
        B("cushion", 0.1, 0.1, 0.1 + pw, 0.5, 0.55, 0.68);
        if (w > 1.3) B("cushion", w - 0.1 - pw, 0.1, w - 0.1, 0.5, 0.55, 0.68);
        break;
      }
      case "sofa": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "long"), z);
        B("rattan", 0, 0, w, d, 0, 0.2);
        B("cushion", 0.12, 0.2, w - 0.12, d, 0.2, 0.44);
        B("cushion", 0, 0, w, 0.2, 0.2, 0.85);
        B("cushion", 0, 0.2, 0.12, d, 0.2, 0.62);
        B("cushion", w - 0.12, 0.2, w, d, 0.2, 0.62);
        break;
      }
      case "armchair": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        B("rattan", 0, 0, w, d, 0, 0.4);
        B("cushion", 0.04, 0.12, w - 0.04, d - 0.02, 0.4, 0.46);
        B("rattan", 0, 0, w, 0.1, 0.4, 0.8);
        break;
      }
      case "chair": {
        all("oak", 0.43, 0.47, 0.03);
        for (const [x, y] of [
          [f.x0 + 0.05, f.y0 + 0.05],
          [f.x1 - 0.08, f.y0 + 0.05],
          [f.x0 + 0.05, f.y1 - 0.08],
          [f.x1 - 0.08, f.y1 - 0.08],
        ])
          put("frameBlack", box(x, z, y, x + 0.03, z + 0.43, y + 0.03));
        break;
      }
    }
  }
}

export function buildInteriors(put0: Put, id: TowerId) {
  const g = interiorGroup(id);
  const put: Put = (name, geo) => put0(`${g}@${name}`, geo);
  const z = floorZ(id);
  doors(put, id, z);
  furniture(put, id, z);
}
