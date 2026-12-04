/**
 * Interiores de los apartamentos (Pisos 2–7): puertas interactivas (mismo sistema E
 * que N1, cerradas al cargar, marco y hoja al estilo Almendra), suelos por recinto,
 * zócalos, mesones, sanitarios, camas y closets del DWG, y luces de detalle (grupo
 * `Pnd`, apagadas en calidad "baja"). Los muros del plano no se mueven.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DOOR_HEAD, WINDOW_HEAD, apartmentAt, ceilingZ, floorZ, furnitureOf, glazingSill, plan, pointInRingT, roomAt, type FurnitureItem, type FurnitureKind } from "../../torre.ts";
import { type TowerId } from "../../vertical.ts";
import { aptBuiltOf, aptSwingHits, type AptBuilt } from "../../apartmentDoors.ts";
import { aptLeaf } from "../core/doorLeaves.ts";
import { type Put, box, prism } from "../core/geometry.ts";

type Ring = number[][];
export const interiorGroup = (id: TowerId) => `${id}i`;
const detailOf = (id: TowerId) => `${id}d`;

function doorsAndFrames(put: Put, putLeaf: (leafId: string, mat: string, g: THREE.BufferGeometry) => void, id: TowerId, z: number) {
  for (const b of aptBuiltOf(id)) {
    const l = b.def.leaves[0];
    const hx = l.pivot[0];
    const hy = l.pivot[1];
    const ux = b.ux;
    const uy = b.uy;
    const nx = b.nx;
    const ny = b.ny;
    const W = l.len + 0.02;
    const t0 = b.t0;
    const t1 = b.t1;
    const jamb = 0.05;
    const casing = 0.012;
    const P = (s: number, t: number): [number, number] => [hx + ux * s + nx * t, hy + uy * s + ny * t];
    const quad = (s0: number, t0x: number, s1: number, t1x: number) => [P(s0, t0x), P(s1, t0x), P(s1, t1x), P(s0, t1x)];
    const mat = b.entry ? "oak" : "lacquer";
    // jambs (hinge and latch) and head, filling the wall thickness, plus a casing proud of each face
    put(mat, prism(quad(-jamb, t0 - casing, 0.0, t1 + casing), z, z + DOOR_HEAD + 0.05));
    put(mat, prism(quad(W, t0 - casing, W + jamb, t1 + casing), z, z + DOOR_HEAD + 0.05));
    put(mat, prism(quad(-jamb, t0 - casing, W + jamb, t1 + casing), z + DOOR_HEAD, z + DOOR_HEAD + 0.05));
    // casing legs on each face of the wall
    for (const face of [t0 - casing, t1]) {
      const tA = face;
      const tB = face + (face < 0 ? -0.002 : casing);
      put(mat, prism(quad(-jamb, tA, W + jamb, tB), z + DOOR_HEAD, z + DOOR_HEAD + 0.06));
    }
    const lput: Put = (n, g) => putLeaf(l.id, n, g);
    aptLeaf(lput, l, b.entry, b.entry ? (b.def.label.match(/\d{3}/)?.[0] ?? "") : undefined);
  }
}

type Side = "x0" | "x1" | "y0" | "y1";
function backSide(walls: Ring[], f: FurnitureItem, prefer: "long" | "short" | "any" = "any"): Side {
  const mx = (f.x0 + f.x1) / 2;
  const my = (f.y0 + f.y1) / 2;
  const probes: Array<[Side, number, number]> = [];
  for (const e of [0.05, 0.1, 0.15]) {
    probes.push(["x0", f.x0 - e, my], ["x1", f.x1 + e, my], ["y0", mx, f.y0 - e], ["y1", mx, f.y1 + e]);
  }
  const longX = f.x1 - f.x0 >= f.y1 - f.y0;
  const ok = (s: Side) => prefer === "any" || (prefer === "long") === (s[0] === "y" ? longX : !longX);
  const hit = probes.filter(([s, x, y]) => ok(s) && walls.some((w) => pointInRingT(x, y, w)));
  if (prefer === "any") {
    const longHit = hit.find(([s]) => (s[0] === "y") === longX);
    if (longHit) return longHit[0];
  }
  if (hit.length) return hit[0][0];
  return prefer === "short" ? (longX ? "x0" : "y0") : longX ? "y1" : "x1";
}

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
  const R = (mat: string, u0: number, v0: number, u1: number, v1: number, h0: number, h1: number, rad = 0.04) => {
    let r: number[];
    if (side === "y0") r = [f.x0 + u0, f.y0 + v0, f.x0 + u1, f.y0 + v1];
    else if (side === "y1") r = [f.x0 + u0, f.y1 - v1, f.x0 + u1, f.y1 - v0];
    else if (side === "x0") r = [f.x0 + v0, f.y0 + u0, f.x0 + v1, f.y0 + u1];
    else r = [f.x1 - v1, f.y0 + u0, f.x1 - v0, f.y0 + u1];
    const sx = r[2] - r[0];
    const sy = h1 - h0;
    const sz = r[3] - r[1];
    const rr = Math.min(rad, sx / 2.01, sy / 2.01, sz / 2.01);
    const g = new RoundedBoxGeometry(sx, sy, sz, 2, rr);
    g.translate((r[0] + r[2]) / 2, z + (h0 + h1) / 2, (r[1] + r[3]) / 2);
    put(mat, g);
  };
  return { w, d, B, R };
}

const COUNTER_TOP = 0.9;

function toward(side: Side): [number, number] {
  if (side === "x0") return [1, 0];
  if (side === "x1") return [-1, 0];
  if (side === "y0") return [0, 1];
  return [0, -1];
}

function swanFaucet(put: Put, x: number, y: number, z0: number, ax: number, ay: number) {
  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;
  put("chrome", new THREE.CylinderGeometry(0.016, 0.018, 0.022, 12).translate(x, z0 + 0.011, y));
  put("chrome", new THREE.CylinderGeometry(0.01, 0.01, 0.26, 10).translate(x, z0 + 0.15, y));
  const t = new THREE.TorusGeometry(0.085, 0.01, 8, 18, Math.PI);
  t.rotateY(Math.PI / 2);
  t.rotateY(Math.atan2(ax, ay));
  t.translate(x + ax * 0.085, z0 + 0.28, y + ay * 0.085);
  put("chrome", t);
  put("chrome", new THREE.CylinderGeometry(0.009, 0.008, 0.06, 8).translate(x + ax * 0.17, z0 + 0.25, y + ay * 0.17));
}

function occupied(id: TowerId, items: FurnitureItem[], x0: number, y0: number, x1: number, y1: number, pad = 0.05) {
  if (x1 - x0 < 0.08 || y1 - y0 < 0.08) return true;
  for (const f of items) {
    if (x0 < f.x1 + pad && x1 > f.x0 - pad && y0 < f.y1 + pad && y1 > f.y0 - pad) return true;
  }
  if (aptBuiltOf(id).some((b) => aptSwingHits(b, x0, y0, x1, y1, 0.02))) return true;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  if (plan(id).walls.some((w) => pointInRingT(mx, my, w.ring))) return true;
  return false;
}

function furniture(put: Put, putD: Put, id: TowerId, z: number) {
  const walls = plan(id).walls.map((w) => w.ring);
  const items = furnitureOf(id);
  const wins = [...plan(id).windows, ...plan(id).glazing];

  for (const f of items) {
    const all = (mat: string, h0: number, h1: number, inset = 0) => put(mat, box(f.x0 + inset, z + h0, f.y0 + inset, f.x1 - inset, z + h1, f.y1 - inset));
    switch (f.kind) {
      case "counter":
      case "vanity": {
        const top = f.kind === "vanity" ? 0.85 : COUNTER_TOP;
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        const [ax, ay] = toward(side);
        const wallBacked = (() => {
          const probe: Record<Side, [number, number]> = {
            x0: [f.x0 - 0.15, (f.y0 + f.y1) / 2],
            x1: [f.x1 + 0.15, (f.y0 + f.y1) / 2],
            y0: [(f.x0 + f.x1) / 2, f.y0 - 0.15],
            y1: [(f.x0 + f.x1) / 2, f.y1 + 0.15],
          };
          const [px, py] = probe[side];
          const [ax0, ay0] = toward(side);
          return [0, 0.05, 0.1].some((e) => walls.some((ring) => pointInRingT(px + ax0 * e, py + ay0 * e, ring)));
        })();
        B("dark", 0, 0, w, d - 0.06, 0, 0.1);
        B(f.kind === "counter" ? "lacquer" : "oak", 0.01, 0.01, w - 0.01, d - 0.02, 0.1, top - 0.04);
        B("quartz", -0.015, -0.015, w + 0.015, d + 0.02, top - 0.04, top);
        const n = Math.max(1, Math.round(w / 0.45));
        for (let i = 0; i < n; i++) {
          const u0 = 0.02 + (i * (w - 0.04)) / n;
          const u1 = 0.02 + ((i + 1) * (w - 0.04)) / n;
          B(f.kind === "counter" ? "hpl" : "oak", u0 + 0.006, d - 0.02, u1 - 0.006, d + 0.004, 0.11, top - 0.06);
          const hx = i % 2 === 0 ? u1 - 0.06 : u0 + 0.06;
          B("blackMatte", hx - 0.008, d, hx + 0.008, d + 0.016, 0.48, 0.72);
        }
        if (f.kind === "counter" && wallBacked) {
          const hasCook = items.some((c) => c.kind === "cooktop" && c.x0 < f.x1 && c.x1 > f.x0 && c.y0 < f.y1 && c.y1 > f.y0);
          B(hasCook ? "tvGlass" : "bathTile", 0, -0.01, w, 0.02, top, top + 0.58);
          // upper cabinets, skipping the cooktop hood span and windows
          const cuts: Array<[number, number]> = [];
          for (const c of items) {
            if (c.kind !== "cooktop") continue;
            const cx = (c.x0 + c.x1) / 2;
            const cy = (c.y0 + c.y1) / 2;
            let u: number;
            if (side === "y0" || side === "y1") u = cx - f.x0;
            else u = cy - f.y0;
            if (u > -0.2 && u < w + 0.2) cuts.push([u - 0.34, u + 0.34]);
          }
          for (const win of wins) {
            const onBack =
              side[0] === "x"
                ? win.axis === "y" && Math.abs((win.x0 + win.x1) / 2 - (side === "x0" ? f.x0 : f.x1)) < 0.4
                : win.axis === "x" && Math.abs((win.y0 + win.y1) / 2 - (side === "y0" ? f.y0 : f.y1)) < 0.4;
            if (!onBack) continue;
            const u0 = side[0] === "y" ? win.x0 - f.x0 : win.y0 - f.y0;
            const u1 = side[0] === "y" ? win.x1 - f.x0 : win.y1 - f.y0;
            cuts.push([Math.min(u0, u1) - 0.04, Math.max(u0, u1) + 0.04]);
          }
          const blockedU = (a: number, b: number) => cuts.some(([c, d]) => a < d && b > c);
          const un = Math.max(1, Math.round(w / 0.5));
          for (let i = 0; i < un; i++) {
            const u0 = 0.02 + (i * (w - 0.04)) / un;
            const u1 = 0.02 + ((i + 1) * (w - 0.04)) / un;
            if (blockedU(u0, u1)) continue;
            B("hpl", u0 + 0.006, 0.0, u1 - 0.006, 0.34, 1.5, 2.2);
            B("oak", u0, 0.0, u1, 0.02, 1.48, 2.18);
            const hx = i % 2 === 0 ? u1 - 0.06 : u0 + 0.06;
            B("blackMatte", hx - 0.007, 0.34, hx + 0.007, 0.355, 1.7, 1.92);
          }
          void ax;
          void ay;
        }
        break;
      }
      case "table": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        B("walnut", 0.02, 0.02, w - 0.02, d - 0.02, 0.72, 0.76);
        for (const [u, v] of [
          [0.07, 0.07],
          [w - 0.1, 0.07],
          [0.07, d - 0.1],
          [w - 0.1, d - 0.1],
        ])
          B("oak", u, v, u + 0.04, v + 0.04, 0.0, 0.72);
        break;
      }
      case "closet": {
        all("oak", 0, 0.08, 0.0);
        all("lacquer", 0.08, 2.22, 0.01);
        all("lacquer", 2.22, 2.28);
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const n = Math.max(2, Math.round(w / 0.5));
        const dw = w / n;
        for (let i = 0; i < n; i++) {
          const u0 = i * dw + 0.008;
          const u1 = (i + 1) * dw - 0.008;
          B("oak", u0, d - 0.02, u1, d + 0.006, 0.1, 2.2);
          const hx = i % 2 === 0 ? u1 - 0.05 : u0 + 0.05;
          B("blackMatte", hx - 0.008, d, hx + 0.008, d + 0.018, 0.95, 1.28);
        }
        break;
      }
      case "sink": {
        const mx = (f.x0 + f.x1) / 2;
        const my = (f.y0 + f.y1) / 2;
        put("stainless", box(mx - 0.24, z + COUNTER_TOP - 0.16, my - 0.17, mx + 0.24, z + COUNTER_TOP - 0.01, my + 0.17));
        put("water2", box(mx - 0.2, z + COUNTER_TOP - 0.05, my - 0.13, mx + 0.2, z + COUNTER_TOP - 0.012, my + 0.13));
        // find the kitchen-run wall to aim the faucet
        const side = backSide(walls, f);
        const [ax, ay] = toward(side);
        const bx = mx - ax * 0.12;
        const by = my - ay * 0.12;
        swanFaucet(put, bx, by, z + COUNTER_TOP, ax, ay);
        break;
      }
      case "cooktop": {
        all("dark", COUNTER_TOP, COUNTER_TOP + 0.008, 0.01);
        const mx = (f.x0 + f.x1) / 2;
        const my = (f.y0 + f.y1) / 2;
        const dx = Math.max(0.1, (f.x1 - f.x0) * 0.22);
        const dy = Math.max(0.1, (f.y1 - f.y0) * 0.22);
        const rings: Array<[number, number, number]> = [
          [-1, -1, 0.075],
          [1, -1, 0.06],
          [-1, 1, 0.06],
          [1, 1, 0.08],
        ];
        for (const [sx, sy, rr] of rings) {
          const g = new THREE.TorusGeometry(rr, 0.01, 8, 24);
          g.rotateX(Math.PI / 2);
          g.translate(mx + sx * dx, z + COUNTER_TOP + 0.014, my + sy * dy);
          put("steelBrush", g);
        }
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        // extractor hood over the burners, against the wall
        B("stainless", w / 2 - 0.32, 0.0, w / 2 + 0.32, 0.48, 1.52, 1.6);
        B("blackMatte", w / 2 - 0.28, 0.04, w / 2 + 0.28, 0.44, 1.515, 1.52);
        B("stainless", w / 2 - 0.13, 0.0, w / 2 + 0.13, 0.24, 1.6, 2.48);
        void d;
        break;
      }
      case "fridge": {
        const side = backSide(walls, f, "short");
        const { w, d, B } = frame(put, f, side, z);
        B("dark", 0.02, 0.02, w - 0.02, d - 0.02, 0, 0.06);
        B("stainless", 0.02, 0.02, w - 0.02, d - 0.03, 0.06, 1.82);
        // door standing 1 cm proud, with a dark gap around and a freezer line
        B("dark", 0.03, d - 0.03, w - 0.03, d - 0.012, 0.08, 1.8);
        B("stainless", 0.04, d - 0.012, w - 0.04, d + 0.014, 0.1, 0.94);
        B("stainless", 0.04, d - 0.012, w - 0.04, d + 0.014, 0.98, 1.78);
        B("blackMatte", 0.05, d - 0.004, w - 0.05, d + 0.002, 0.94, 0.98);
        B("blackMatte", w - 0.07, d, w - 0.04, d + 0.022, 0.7, 1.25);
        break;
      }
      case "washer":
        all("ceramic", 0, 0.82, 0.02);
        all("dark", 0.82, 0.88, 0.06);
        all("glass", 0.18, 0.72, 0.12);
        break;
      case "wc": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "short"), z);
        const m = w / 2;
        B("ceramic", m - 0.19, 0, m + 0.19, 0.18, 0, 0.82);
        B("ceramic", m - 0.2, 0.16, m + 0.2, Math.min(d, 0.72), 0, 0.4);
        B("lacquer", m - 0.2, 0.18, m + 0.2, Math.min(d, 0.74), 0.4, 0.43);
        B("chrome", m - 0.04, 0.02, m + 0.04, 0.08, 0.82, 0.86);
        break;
      }
      case "basin": {
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        const m = w / 2;
        const [ax, ay] = toward(side);
        B("oak", 0.0, 0.0, w, d, 0, 0.78);
        B("hpl", 0.04, d - 0.02, w - 0.04, d + 0.004, 0.1, 0.72);
        B("quartz", -0.01, -0.01, w + 0.01, d + 0.02, 0.78, 0.86);
        B("ceramic", m - 0.18, 0.08, m + 0.18, d - 0.06, 0.72, 0.85);
        B("water2", m - 0.14, 0.12, m + 0.14, d - 0.1, 0.8, 0.844);
        const fx = (f.x0 + f.x1) / 2 - ax * 0.08;
        const fy = (f.y0 + f.y1) / 2 - ay * 0.08;
        swanFaucet(put, fx, fy, z + 0.86, ax, ay);
        B("mirror", 0.06, -0.01, w - 0.06, 0.014, 1.08, 1.95);
        B("oak", 0.04, -0.014, w - 0.04, 0.016, 1.06, 1.1);
        B("oak", 0.04, -0.014, w - 0.04, 0.016, 1.93, 1.97);
        // towel bar on the wall beside the basin, if the long wall has room
        B("chrome", 0.08, -0.02, 0.1, 0.0, 1.12, 1.14);
        B("chrome", Math.min(w - 0.1, 0.7), -0.02, Math.min(w - 0.08, 0.72), 0.0, 1.12, 1.14);
        B("chrome", 0.1, -0.05, Math.min(w - 0.1, 0.7), -0.035, 1.12, 1.14);
        void d;
        break;
      }
      case "showerScreen":
        all("glass", 0.03, 2.05, 0.0);
        all("chrome", 0, 0.03);
        all("chrome", 2.05, 2.1);
        break;
      case "shower": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const m = w / 2;
        B("chrome", m - 0.012, 0, m + 0.012, 0.03, 1.0, 2.15);
        B("chrome", m - 0.1, 0.03, m + 0.1, 0.23, 2.1, 2.15);
        B("chrome", m - 0.05, 0, m + 0.05, 0.06, 1.05, 1.16);
        B("ceramic", 0.02, 0.02, w - 0.02, Math.max(0.1, d - 0.02), 0.0, 0.04);
        break;
      }
      case "bed": {
        const { w, d, B, R } = frame(put, f, backSide(walls, f, "short"), z);
        B("walnut", 0, 0, w, d, 0.0, 0.26);
        R("walnut", 0, 0, w, 0.08, 0, 1.08, 0.02);
        R("linen", 0.03, 0.06, w - 0.03, d - 0.03, 0.24, 0.48, 0.05);
        R("duvet", -0.02, 0.4, w + 0.02, d + 0.02, 0.4, 0.58, 0.07);
        R("throwBlue", -0.03, d - 0.5, w + 0.03, d - 0.12, 0.5, 0.61, 0.04);
        const pw = w > 1.3 ? w / 2 - 0.12 : w - 0.2;
        R("linen", 0.08, 0.1, 0.08 + pw, 0.42, 0.5, 0.68, 0.07);
        if (w > 1.3) R("linen", w - 0.08 - pw, 0.1, w - 0.08, 0.42, 0.5, 0.68, 0.07);
        R("pillowBlue", w / 2 - 0.22, 0.26, w / 2 + 0.22, 0.42, 0.54, 0.8, 0.06);
        break;
      }
      case "sofa": {
        const { w, d, B, R } = frame(put, f, backSide(walls, f, "long"), z);
        const arm = Math.min(0.18, w * 0.12);
        B("walnut", 0.05, 0.05, w - 0.05, d - 0.05, 0, 0.1);
        R("sofaFabric", 0, 0, w, d, 0.1, 0.38, 0.05);
        R("sofaFabric", 0, 0, arm, d, 0.1, 0.62, 0.07);
        R("sofaFabric", w - arm, 0, w, d, 0.1, 0.62, 0.07);
        R("sofaFabric", arm - 0.02, 0, w - arm + 0.02, 0.2, 0.34, 0.84, 0.07);
        const nc = w - 2 * arm > 1.6 ? 3 : 2;
        const cw = (w - 2 * arm) / nc;
        for (let i = 0; i < nc; i++) {
          const u0 = arm + i * cw + 0.01;
          const u1 = arm + (i + 1) * cw - 0.01;
          R("sofaFabric", u0, 0.16, u1, d - 0.01, 0.36, 0.52, 0.06);
          R("sofaFabric", u0 + 0.02, 0.14, u1 - 0.02, 0.36, 0.5, 0.82, 0.08);
        }
        R("pillowBlue", arm + 0.06, 0.24, arm + 0.44, 0.38, 0.5, 0.86, 0.06);
        R("throwBlue", w - arm - 0.44, 0.24, w - arm - 0.06, 0.38, 0.5, 0.86, 0.06);
        break;
      }
      case "armchair": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        B("walnut", 0.03, 0.03, w - 0.03, d - 0.03, 0, 0.14);
        B("sofaFabric", 0, 0, w, d, 0.14, 0.4);
        B("linen", 0.05, 0.12, w - 0.05, d - 0.03, 0.4, 0.48);
        B("sofaFabric", 0, 0, w, 0.1, 0.4, 0.82);
        break;
      }
      case "chair": {
        all("oak", 0.43, 0.48, 0.03);
        for (const [x, y] of [
          [f.x0 + 0.05, f.y0 + 0.05],
          [f.x1 - 0.08, f.y0 + 0.05],
          [f.x0 + 0.05, f.y1 - 0.08],
          [f.x1 - 0.08, f.y1 - 0.08],
        ])
          put("walnut", box(x, z, y, x + 0.03, z + 0.43, y + 0.03));
        all("linen", 0.48, 0.52, 0.05);
        break;
      }
    }
  }
  dressRooms(put, putD, id, z, items, walls);
}

function dressRooms(put: Put, putD: Put, id: TowerId, z: number, items: FurnitureItem[], walls: Ring[]) {
  const add = (kind: FurnitureKind, x0: number, y0: number, x1: number, y1: number) => {
    items.push({ kind, x0, y0, x1, y1, room: roomAt(id, (x0 + x1) / 2, (y0 + y1) / 2) });
  };
  // nightstands + lamps beside beds
  for (const f of items.filter((q) => q.kind === "bed")) {
    const side = backSide(walls, f, "short");
    const [ax, ay] = toward(side); // into the room from the head
    const tx = ay;
    const ty = -ax; // along the head
    const spots = [-1, 1];
    for (const s of spots) {
      const cx = (s < 0 ? f.x0 : f.x1) + tx * s * 0.28 - ax * 0.22;
      const cy = (s < 0 ? f.y0 : f.y1) + ty * s * 0.28 - ay * 0.22;
      // place beside the head corners, slightly off the mattress
      const hx = s < 0 ? f.x0 : f.x1;
      const hy = s < 0 ? f.y0 : f.y1;
      // midpoint of each head corner, offset along the side and a bit into the room
      let x0: number, y0: number, x1: number, y1: number;
      if (side === "x0" || side === "x1") {
        const along = s < 0 ? f.y0 : f.y1;
        const midY = along + (s < 0 ? -0.22 : 0.22);
        const midX = (side === "x0" ? f.x0 : f.x1) + (side === "x0" ? -0.28 : 0.28);
        x0 = midX - 0.2;
        x1 = midX + 0.2;
        y0 = midY - 0.18;
        y1 = midY + 0.18;
      } else {
        const along = s < 0 ? f.x0 : f.x1;
        const midX = along + (s < 0 ? -0.22 : 0.22);
        const midY = (side === "y0" ? f.y0 : f.y1) + (side === "y0" ? -0.28 : 0.28);
        x0 = midX - 0.18;
        x1 = midX + 0.18;
        y0 = midY - 0.2;
        y1 = midY + 0.2;
      }
      if (occupied(id, items, x0, y0, x1, y1, 0.06)) continue;
      put("lacquer", box(x0, z, y0, x1, z + 0.5, y1));
      put("oak", box(x0 + 0.01, z + 0.5, y0 + 0.01, x1 - 0.01, z + 0.52, y1 - 0.01));
      const lx = (x0 + x1) / 2;
      const ly = (y0 + y1) / 2;
      putD("blackMatte", new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8).translate(lx, z + 0.64, ly));
      putD("shade", new THREE.CylinderGeometry(0.1, 0.12, 0.14, 16, 1, true).translate(lx, z + 0.8, ly));
      add("table", x0, y0, x1, y1);
      void hx;
      void hy;
      void cx;
      void cy;
    }
  }
  // rugs, coffee tables, TV, lamp, plant in front of each sofa
  for (const f of items.filter((q) => q.kind === "sofa")) {
    const side = backSide(walls, f, "long");
    const [ax, ay] = toward(side);
    const w = side[0] === "y" ? f.x1 - f.x0 : f.y1 - f.y0;
    const midX = (f.x0 + f.x1) / 2;
    const midY = (f.y0 + f.y1) / 2;
    // rug in front
    const depth = 1.35;
    const rw = Math.max(w + 0.3, 1.4);
    // build rug bbox from sofa front toward the room
    const front = side === "x0" ? f.x1 : side === "x1" ? f.x0 : side === "y0" ? f.y1 : f.y0;
    let rug: [number, number, number, number];
    if (side === "x0") rug = [front, midY - rw / 2, front + depth, midY + rw / 2];
    else if (side === "x1") rug = [front - depth, midY - rw / 2, front, midY + rw / 2];
    else if (side === "y0") rug = [midX - rw / 2, front, midX + rw / 2, front + depth];
    else rug = [midX - rw / 2, front - depth, midX + rw / 2, front];
    const [a, b, c, d] = rug;
    put("rug", box(a, z + 0.02, b, c, z + 0.028, d));
    // coffee table on the rug
    const tx0 = (a + c) / 2 - 0.45;
    const ty0 = (b + d) / 2 - 0.28;
    const tx1 = tx0 + 0.9;
    const ty1 = ty0 + 0.56;
    if (!occupied(id, items, tx0, ty0, tx1, ty1, 0.08)) {
      put("walnut", box(tx0, z + 0.32, ty0, tx1, z + 0.36, ty1));
      for (const [x, y] of [
        [tx0 + 0.04, ty0 + 0.04],
        [tx1 - 0.07, ty0 + 0.04],
        [tx0 + 0.04, ty1 - 0.07],
        [tx1 - 0.07, ty1 - 0.07],
      ])
        put("blackMatte", box(x, z + 0.02, y, x + 0.03, z + 0.32, y + 0.03));
      add("table", tx0, ty0, tx1, ty1);
    }
    // TV cabinet on the wall opposite the sofa, if there is a wall 2.2–3.8 m away
    const opp: Side = side === "x0" ? "x1" : side === "x1" ? "x0" : side === "y0" ? "y1" : "y0";
    let tvPlaced = false;
    for (const dist of [2.4, 2.8, 3.2, 3.6]) {
      const px = midX + ax * dist;
      const py = midY + ay * dist;
      if (!apartmentAt(id, px, py)) continue;
      const probe = [px + ax * 0.2, py + ay * 0.2] as const;
      if (!walls.some((ring) => pointInRingT(probe[0], probe[1], ring))) continue;
      const tw = Math.min(1.4, w);
      let vx0: number, vy0: number, vx1: number, vy1: number;
      if (opp === "x0" || side === "x1") {
        vx0 = px - 0.2;
        vx1 = px + 0.05;
        vy0 = midY - tw / 2;
        vy1 = midY + tw / 2;
      } else if (opp === "x1" || side === "x0") {
        vx0 = px - 0.05;
        vx1 = px + 0.2;
        vy0 = midY - tw / 2;
        vy1 = midY + tw / 2;
      } else if (opp === "y0" || side === "y1") {
        vx0 = midX - tw / 2;
        vx1 = midX + tw / 2;
        vy0 = py - 0.2;
        vy1 = py + 0.05;
      } else {
        vx0 = midX - tw / 2;
        vx1 = midX + tw / 2;
        vy0 = py - 0.05;
        vy1 = py + 0.2;
      }
      // normalize depending on actual opposite
      if (side === "x0") {
        vx0 = px - 0.08;
        vx1 = px + 0.18;
        vy0 = midY - tw / 2;
        vy1 = midY + tw / 2;
      } else if (side === "x1") {
        vx0 = px - 0.18;
        vx1 = px + 0.08;
        vy0 = midY - tw / 2;
        vy1 = midY + tw / 2;
      } else if (side === "y0") {
        vx0 = midX - tw / 2;
        vx1 = midX + tw / 2;
        vy0 = py - 0.08;
        vy1 = py + 0.18;
      } else {
        vx0 = midX - tw / 2;
        vx1 = midX + tw / 2;
        vy0 = py - 0.18;
        vy1 = py + 0.08;
      }
      if (occupied(id, items, vx0, vy0, vx1, vy1, 0.08)) continue;
      put("oak", box(vx0, z, vy0, vx1, z + 0.48, vy1));
      const inset = 0.04;
      put("tvGlass", box(vx0 + inset, z + 0.62, vy0 + 0.12, vx1 - inset, z + 1.35, vy1 - 0.12));
      put("blackMatte", box(vx0 + inset - 0.01, z + 0.6, vy0 + 0.1, vx1 - inset + 0.01, z + 1.37, vy1 - 0.1));
      add("table", vx0, vy0, vx1, vy1);
      tvPlaced = true;
      break;
    }
    void tvPlaced;
    // floor lamp next to one arm
    const lx = f.x0 + (side[0] === "y" ? 0.12 : -ax * 0.15);
    const ly = f.y0 + (side[0] === "x" ? 0.12 : -ay * 0.15);
    const lampX = side[0] === "y" ? f.x0 - 0.12 * Math.sign(f.x1 - f.x0 || 1) + (f.x0 < midX ? 0 : 0) : midX - ay * ((w / 2) + 0.18) + ax * 0.15;
    // simpler: offset along the sofa, just off a corner into the room
    let lamp: [number, number] | null = null;
    for (const [ox, oy] of [
      [f.x0 - 0.15, f.y0 - 0.15],
      [f.x1 + 0.15, f.y0 - 0.15],
      [f.x0 - 0.15, f.y1 + 0.15],
      [f.x1 + 0.15, f.y1 + 0.15],
    ]) {
      if (occupied(id, items, ox - 0.12, oy - 0.12, ox + 0.12, oy + 0.12, 0.04)) continue;
      if (!apartmentAt(id, ox, oy)) continue;
      lamp = [ox, oy];
      break;
    }
    if (lamp) {
      putD("blackMatte", new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16).translate(lamp[0], z + 0.02, lamp[1]));
      putD("blackMatte", new THREE.CylinderGeometry(0.015, 0.015, 1.35, 8).translate(lamp[0], z + 0.7, lamp[1]));
      putD("shade", new THREE.CylinderGeometry(0.18, 0.22, 0.22, 16, 1, true).translate(lamp[0], z + 1.45, lamp[1]));
    }
    // plant near the window end of the sofa
    let plant: [number, number] | null = null;
    for (const [ox, oy] of [
      [f.x1 + 0.25, (f.y0 + f.y1) / 2],
      [f.x0 - 0.25, (f.y0 + f.y1) / 2],
      [(f.x0 + f.x1) / 2, f.y0 - 0.25],
      [(f.x0 + f.x1) / 2, f.y1 + 0.25],
    ]) {
      if (occupied(id, items, ox - 0.16, oy - 0.16, ox + 0.16, oy + 0.16, 0.05)) continue;
      if (!apartmentAt(id, ox, oy)) continue;
      plant = [ox, oy];
      break;
    }
    if (plant) {
      putD("matera", new THREE.CylinderGeometry(0.12, 0.14, 0.28, 12).translate(plant[0], z + 0.14, plant[1]));
      putD("foliage", new THREE.SphereGeometry(0.22, 10, 8).translate(plant[0], z + 0.46, plant[1]));
      putD("foliage", new THREE.SphereGeometry(0.16, 8, 6).translate(plant[0] + 0.1, z + 0.55, plant[1] + 0.04));
    }
    void lx;
    void ly;
    void lampX;
  }
}

/** Room-finished floors (oak in living/bedrooms, ceramic in wet rooms) over the apartment tile. */
function roomFloors(put: Put, id: TowerId, z: number) {
  const S = 0.3;
  const p = plan(id);
  const xs = p.apartments.flatMap((a) => a.ring.map((q) => q[0]));
  const ys = p.apartments.flatMap((a) => a.ring.map((q) => q[1]));
  if (!xs.length) return;
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const x1 = Math.max(...xs);
  const y1 = Math.max(...ys);
  const nx = Math.ceil((x1 - x0) / S);
  const ny = Math.ceil((y1 - y0) / S);
  const matOf = (name: string | null): "woodFloor" | "bathTile" | null => {
    const n = (name ?? "").toLowerCase();
    if (/baño|bano|ropas/.test(n)) return "bathTile";
    if (/cocina/.test(n)) return "bathTile";
    if (/balcon|terraza|patio|vacio|vacío|escalera|shut|tecnico/.test(n)) return null;
    if (/sala|comedor|hab|estudio/.test(n)) return "woodFloor";
    return "woodFloor";
  };
  type Cell = "woodFloor" | "bathTile" | "";
  const grid: Cell[] = new Array(nx * ny).fill("");
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * S;
    const y = y0 + (j + 0.5) * S;
    if (!apartmentAt(id, x, y)) continue;
    const m = matOf(roomAt(id, x, y));
    if (m) grid[j * nx + i] = m;
  }
  const used = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    const m = grid[k];
    if (!m || used[k]) continue;
    let i1 = i;
    while (i1 + 1 < nx && grid[j * nx + (i1 + 1)] === m && !used[j * nx + (i1 + 1)]) i1++;
    let j1 = j;
    let ok = true;
    while (ok && j1 + 1 < ny) {
      for (let ii = i; ii <= i1; ii++) if (grid[(j1 + 1) * nx + ii] !== m || used[(j1 + 1) * nx + ii]) { ok = false; break; }
      if (ok) j1++;
    }
    for (let jj = j; jj <= j1; jj++) for (let ii = i; ii <= i1; ii++) used[jj * nx + ii] = 1;
    const lift = m === "bathTile" ? 0.018 : 0.0165;
    put(m, box(x0 + i * S, z + 0.015, y0 + j * S, x0 + (i1 + 1) * S, z + lift, y0 + (j1 + 1) * S));
  }
}

function inGap(x: number, y: number, doors: AptBuilt[]) {
  for (const b of doors) {
    const l = b.def.leaves[0];
    const px = l.pivot[0] + b.ux * (l.len / 2);
    const py = l.pivot[1] + b.uy * (l.len / 2);
    if (Math.abs((x - px) * b.ux + (y - py) * b.uy) < l.len / 2 + 0.08 && Math.abs((x - px) * b.nx + (y - py) * b.ny) < 0.2) return true;
  }
  return false;
}

function baseboards(put: Put, id: TowerId, z: number) {
  const doors = aptBuiltOf(id);
  const H = 0.08;
  const T = 0.014;
  for (const w of plan(id).walls) {
    if (w.railing) continue;
    const r = w.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.2) continue;
      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2;
      if (inGap(mx, my, doors)) continue;
      const g = new THREE.BoxGeometry(L, H, T);
      g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
      g.translate(mx, z + H / 2, my);
      put("oak", g);
    }
  }
}

function lights(putD: Put, id: TowerId, z: number) {
  const ceil = ceilingZ(id);
  const seen = new Set<string>();
  for (const r of plan(id).rooms) {
    const n = r.name.toLowerCase();
    if (/vacio|vacío|escalera|shut|tecnico|ascensor/.test(n)) continue;
    if (!apartmentAt(id, r.x, r.y)) continue;
    const key = `${r.x.toFixed(1)},${r.y.toFixed(1)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const disc = new THREE.CylinderGeometry(0.07, 0.07, 0.014, 16);
    disc.translate(r.x, ceil - 0.02, r.y);
    putD("aptGlow", disc);
    const pool = new THREE.PlaneGeometry(1.35, 1.35);
    pool.rotateX(-Math.PI / 2);
    pool.translate(r.x, z + 0.053, r.y);
    pool.userData.uvDone = true;
    putD("aptHalo", pool);
  }
}

/** True when (x,y) is clearly inside a bathroom, not merely near a 'baño' label. */
function isBathInterior(id: TowerId, x: number, y: number) {
  const apt = apartmentAt(id, x, y);
  if (!apt) return false;
  let bath = 9;
  let other = 9;
  for (const r of plan(id).rooms) {
    if (!pointInRingT(r.x, r.y, apt.ring)) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (/baño|bano/.test(r.name.toLowerCase())) bath = Math.min(bath, d);
    else other = Math.min(other, d);
  }
  return bath < 1.6 && bath < other - 0.2;
}

/** Tile the room-facing sides of bathroom walls, up to 2.05 m, skipping door gaps.
 *  Long walls are split so a bathroom mid-point cannot tile an entire façade. */
function bathWainscot(put: Put, id: TowerId, z: number) {
  const doors = aptBuiltOf(id);
  const H = Math.max(2.15, ceilingZ(id) - z - 0.04);
  const T = 0.012;
  const SEG = 0.4;
  for (const w of plan(id).walls) {
    if (w.railing) continue;
    const r = w.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.03) continue;
      const ux = (b[0] - a[0]) / L;
      const uy = (b[1] - a[1]) / L;
      const px = uy;
      const py = -ux;
      const n = Math.max(1, Math.round(L / SEG));
      const sl = L / n;
      for (let k = 0; k < n; k++) {
        const s0 = k * sl;
        const s1 = (k + 1) * sl;
        const mx = a[0] + ux * ((s0 + s1) / 2);
        const my = a[1] + uy * ((s0 + s1) / 2);
        if (inGap(mx, my, doors)) continue;
        for (const s of [1, -1] as const) {
          const qx = mx + s * px * 0.1;
          const qy = my + s * py * 0.1;
          if (pointInRingT(qx, qy, r)) continue;
          if (!isBathInterior(id, qx, qy)) continue;
          const g = new THREE.BoxGeometry(s1 - s0, H, T);
          g.rotateY(-Math.atan2(uy, ux));
          g.translate(mx + s * px * (T / 2 + 0.004), z + H / 2, my + s * py * (T / 2 + 0.004));
          put("bathTile", g);
        }
      }
    }
  }
}

function isOutdoorName(n: string) {
  return /balcon|terraza|patio|vacio|vacío/.test(n);
}

function segHitsRect(x0: number, y0: number, x1: number, y1: number, r: { x0: number; y0: number; x1: number; y1: number }) {
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (x >= r.x0 - 0.04 && x <= r.x1 + 0.04 && y >= r.y0 - 0.04 && y <= r.y1 + 0.04) return true;
  }
  return false;
}

/** Indoor side of an apartment wall (a nearby 'balcón' label must not win through a window). */
function isIndoorPoint(id: TowerId, x: number, y: number) {
  const apt = apartmentAt(id, x, y);
  if (!apt) return false;
  let indoor: { x: number; y: number } | null = null;
  let idist = 9;
  let outdoor: { x: number; y: number } | null = null;
  let odist = 9;
  for (const r of plan(id).rooms) {
    if (!pointInRingT(r.x, r.y, apt.ring)) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (isOutdoorName(r.name.toLowerCase())) {
      if (d < odist) { odist = d; outdoor = r; }
    } else if (d < idist) { idist = d; indoor = r; }
  }
  if (!indoor) return false;
  if (!outdoor || odist > idist) return true;
  const p = plan(id);
  return [...p.windows, ...p.glazing].some((w) => segHitsRect(x, y, outdoor!.x, outdoor!.y, w));
}

function isAptPainted(id: TowerId, x: number, y: number) {
  // bath walls get tile on top (further out), so paint goes everywhere indoors
  if (isIndoorPoint(id, x, y)) return true;
  return !!apartmentAt(id, x, y) && !isOutdoorName((roomAt(id, x, y) ?? "").toLowerCase());
}

function windowAt(id: TowerId, x: number, y: number) {
  const hit = (w: { x0: number; y0: number; x1: number; y1: number }) =>
    x >= w.x0 - 0.06 && x <= w.x1 + 0.06 && y >= w.y0 - 0.06 && y <= w.y1 + 0.06;
  const p = plan(id);
  return p.windows.find(hit) ?? p.glazing.find(hit) ?? null;
}

/** Warm-white paint on apartment-facing wall sides (façade / corridor stucco is unchanged). */
function aptPaintWalls(put: Put, id: TowerId, z: number) {
  const doors = aptBuiltOf(id);
  const H = ceilingZ(id) - z - 0.02;
  const T = 0.01;
  const SEG = 0.4;
  for (const w of plan(id).walls) {
    if (w.railing) continue;
    const r = w.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.25) continue;
      const ux = (b[0] - a[0]) / L;
      const uy = (b[1] - a[1]) / L;
      const px = uy;
      const py = -ux;
      const n = Math.max(1, Math.round(L / SEG));
      const sl = L / n;
      for (let k = 0; k < n; k++) {
        const s0 = k * sl;
        const s1 = (k + 1) * sl;
        const mx = a[0] + ux * ((s0 + s1) / 2);
        const my = a[1] + uy * ((s0 + s1) / 2);
        if (inGap(mx, my, doors)) continue;
        for (const s of [1, -1] as const) {
          const qx = mx + s * px * 0.1;
          const qy = my + s * py * 0.1;
          if (pointInRingT(qx, qy, r)) continue;
          if (plan(id).walls.some((o) => o !== w && pointInRingT(mx + s * px * 0.02, my + s * py * 0.02, o.ring))) continue;
          if (!isAptPainted(id, qx, qy) && !isAptPainted(id, mx + s * px * 0.3, my + s * py * 0.3)) continue;
          const win = windowAt(id, mx, my) ?? windowAt(id, a[0] + ux * (s0 + 0.02), a[1] + uy * (s0 + 0.02)) ?? windowAt(id, a[0] + ux * (s1 - 0.02), a[1] + uy * (s1 - 0.02));
          // pieces along the edge: [s0,s1,bands]; only the part over the glass gets sill/head bands
          const pieces: Array<[number, number, Array<[number, number]>]> = [];
          if (!win) pieces.push([s0, s1, [[0, H]]]);
          else {
            const proj = (x: number, y: number) => (x - a[0]) * ux + (y - a[1]) * uy;
            const cs = [proj(win.x0, win.y0), proj(win.x1, win.y1), proj(win.x0, win.y1), proj(win.x1, win.y0)];
            const w0 = Math.max(s0, Math.min(...cs));
            const w1 = Math.min(s1, Math.max(...cs));
            if (w0 > s0 + 0.01) pieces.push([s0, w0, [[0, H]]]);
            if (w1 > w0) pieces.push([w0, w1, [[0, glazingSill(win)], [WINDOW_HEAD, H]]]);
            if (s1 > w1 + 0.01) pieces.push([Math.max(w1, s0), s1, [[0, H]]]);
          }
          for (const [a0, a1, bands] of pieces)
            for (const [h0, h1] of bands) {
              if (h1 - h0 < 0.08 || a1 - a0 < 0.005) continue;
              const cm = (a0 + a1) / 2;
              const cx = a[0] + ux * cm;
              const cy = a[1] + uy * cm;
              const g = new THREE.BoxGeometry(a1 - a0 + 0.008, h1 - h0, T);
              g.rotateY(-Math.atan2(uy, ux));
              g.translate(cx + s * px * (T / 2 + 0.003), z + (h0 + h1) / 2, cy + s * py * (T / 2 + 0.003));
              put("aptPaint", g);
            }
        }
      }
    }
  }
}

function aptCeilings(put: Put, id: TowerId, z: number) {
  const S = 0.4;
  const ceil = ceilingZ(id);
  for (const a of plan(id).apartments) {
    const xs = a.ring.map((q) => q[0]);
    const ys = a.ring.map((q) => q[1]);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const x1 = Math.max(...xs);
    const y1 = Math.max(...ys);
    const nx = Math.ceil((x1 - x0) / S);
    const ny = Math.ceil((y1 - y0) / S);
    const ok = (x: number, y: number) => {
      if (!pointInRingT(x, y, a.ring)) return false;
      const n = (roomAt(id, x, y) ?? "").toLowerCase();
      return !/balcon|terraza|patio|vacio|vacío/.test(n);
    };
    const used = new Uint8Array(nx * ny);
    const grid = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (ok(x0 + (i + 0.5) * S, y0 + (j + 0.5) * S)) grid[j * nx + i] = 1;
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (!grid[k] || used[k]) continue;
      let i1 = i;
      while (i1 + 1 < nx && grid[j * nx + (i1 + 1)] && !used[j * nx + (i1 + 1)]) i1++;
      let j1 = j;
      let grow = true;
      while (grow && j1 + 1 < ny) {
        for (let ii = i; ii <= i1; ii++) if (!grid[(j1 + 1) * nx + ii] || used[(j1 + 1) * nx + ii]) { grow = false; break; }
        if (grow) j1++;
      }
      for (let jj = j; jj <= j1; jj++) for (let ii = i; ii <= i1; ii++) used[jj * nx + ii] = 1;
      put("aptCeiling", box(x0 + i * S, ceil - 0.012, y0 + j * S, x0 + (i1 + 1) * S, ceil - 0.001, y0 + (j1 + 1) * S));
    }
  }
  void z;
}


function paintWindowReveals(put: Put, id: TowerId, z: number) {
  const p = plan(id);
  const ceil = ceilingZ(id);
  const T = 0.016;
  for (const w of [...p.windows, ...p.glazing]) {
    const alongX = w.axis === "x";
    const midX = (w.x0 + w.x1) / 2;
    const midY = (w.y0 + w.y1) / 2;
    const sill = glazingSill(w);
    for (const s of [-1, 1] as const) {
      const qx = midX + (alongX ? 0 : s * 0.5);
      const qy = midY + (alongX ? s * 0.5 : 0);
      if (!isIndoorPoint(id, qx, qy)) continue;
      if (alongX) {
        const face = s > 0 ? w.y1 + 0.004 : w.y0 - 0.004 - T;
        const y0 = face;
        const y1 = face + T;
        put("aptPaint", box(w.x0 - 0.02, z + WINDOW_HEAD - 0.01, y0, w.x1 + 0.02, ceil, y1));
        if (sill > 0.08) put("aptPaint", box(w.x0 - 0.02, z, y0, w.x1 + 0.02, z + sill + 0.01, y1));
        put("aptPaint", box(w.x0 - 0.07, z + Math.max(0, sill - 0.01), y0, w.x0 + 0.03, z + WINDOW_HEAD + 0.02, y1));
        put("aptPaint", box(w.x1 - 0.03, z + Math.max(0, sill - 0.01), y0, w.x1 + 0.07, z + WINDOW_HEAD + 0.02, y1));
      } else {
        const face = s > 0 ? w.x1 + 0.004 : w.x0 - 0.004 - T;
        const x0 = face;
        const x1 = face + T;
        put("aptPaint", box(x0, z + WINDOW_HEAD - 0.01, w.y0 - 0.02, x1, ceil, w.y1 + 0.02));
        if (sill > 0.08) put("aptPaint", box(x0, z, w.y0 - 0.02, x1, z + sill + 0.01, w.y1 + 0.02));
        put("aptPaint", box(x0, z + Math.max(0, sill - 0.01), w.y0 - 0.07, x1, z + WINDOW_HEAD + 0.02, w.y0 + 0.03));
        put("aptPaint", box(x0, z + Math.max(0, sill - 0.01), w.y1 - 0.03, x1, z + WINDOW_HEAD + 0.02, w.y1 + 0.07));
      }
      // jambs, sill and head of the opening itself (the reveal depth), warm white
      const lo = z + Math.max(0, sill - 0.005);
      const hi = z + WINDOW_HEAD + 0.005;
      if (alongX) {
        put("aptPaint", box(w.x0 - 0.004, lo, w.y0 - 0.002, w.x0 + 0.006, hi, w.y1 + 0.002));
        put("aptPaint", box(w.x1 - 0.006, lo, w.y0 - 0.002, w.x1 + 0.004, hi, w.y1 + 0.002));
      } else {
        put("aptPaint", box(w.x0 - 0.002, lo, w.y0 - 0.004, w.x1 + 0.002, hi, w.y0 + 0.006));
        put("aptPaint", box(w.x0 - 0.002, lo, w.y1 - 0.006, w.x1 + 0.002, hi, w.y1 + 0.004));
      }
      break;
    }
  }
}

function curtains(put: Put, id: TowerId, z: number) {
  const p = plan(id);
  for (const w of [...p.windows, ...p.glazing]) {
    const alongX = w.axis === "x";
    const midX = (w.x0 + w.x1) / 2;
    const midY = (w.y0 + w.y1) / 2;
    for (const s of [-1, 1] as const) {
      const qx = midX + (alongX ? 0 : s * 0.5);
      const qy = midY + (alongX ? s * 0.5 : 0);
      if (!isIndoorPoint(id, qx, qy)) continue;
      const n = (roomAt(id, qx, qy) ?? "").toLowerCase();
      // skip wet rooms; allow living/bed even when a balcony label is closer
      if (/baño|bano|ropas|cocina/.test(n)) continue;
      const off = s * 0.07;
      const rod = 0.018;
      const x0 = w.x0 - 0.04;
      const x1 = w.x1 + 0.04;
      const y0 = w.y0 - 0.04;
      const y1 = w.y1 + 0.04;
      if (alongX) {
        put("blackMatte", box(x0, z + WINDOW_HEAD + 0.04, midY + off - rod / 2, x1, z + WINDOW_HEAD + 0.07, midY + off + rod / 2));
        const mid = (x0 + x1) / 2;
        put("linen", box(x0 + 0.02, z + 0.08, midY + off - 0.03, mid - 0.02, z + WINDOW_HEAD + 0.04, midY + off + 0.01));
        put("linen", box(mid + 0.02, z + 0.08, midY + off - 0.03, x1 - 0.02, z + WINDOW_HEAD + 0.04, midY + off + 0.01));
      } else {
        put("blackMatte", box(midX + off - rod / 2, z + WINDOW_HEAD + 0.04, y0, midX + off + rod / 2, z + WINDOW_HEAD + 0.07, y1));
        const mid = (y0 + y1) / 2;
        put("linen", box(midX + off - 0.03, z + 0.08, y0 + 0.02, midX + off + 0.01, z + WINDOW_HEAD + 0.04, mid - 0.02));
        put("linen", box(midX + off - 0.03, z + 0.08, mid + 0.02, midX + off + 0.01, z + WINDOW_HEAD + 0.04, y1 - 0.02));
      }
      break;
    }
  }
}

function outlets(putD: Put, id: TowerId, z: number) {
  for (const b of aptBuiltOf(id)) {
    const l = b.def.leaves[0];
    const candidates: Array<[number, number, number, number]> = [
      [l.pivot[0] + b.ux * (l.len + 0.12) + b.nx * 0.04, l.pivot[1] + b.uy * (l.len + 0.12) + b.ny * 0.04, b.nx, b.ny],
      [l.pivot[0] + b.ux * (l.len + 0.12) - b.nx * 0.04, l.pivot[1] + b.uy * (l.len + 0.12) - b.ny * 0.04, -b.nx, -b.ny],
    ];
    let placed = false;
    for (const [x, y, nx, ny] of candidates) {
      if (!apartmentAt(id, x, y)) continue;
      const ang = -Math.atan2(ny, nx);
      const plate = (h: number, hh: number) => {
        const g = new THREE.BoxGeometry(0.08, hh, 0.012);
        g.rotateY(ang);
        g.translate(x, z + h, y);
        putD("lacquer", g);
      };
      plate(1.15, 0.08);
      plate(0.32, 0.07);
      const bump = (h: number) => {
        const g = new THREE.BoxGeometry(0.03, 0.025, 0.01);
        g.rotateY(ang);
        g.translate(x + nx * 0.008, z + h, y + ny * 0.008);
        putD("blackMatte", g);
      };
      bump(1.15);
      bump(0.32);
      placed = true;
      break;
    }
    void placed;
  }
}

export function buildInteriors(put0: Put, id: TowerId) {
  const g = interiorGroup(id);
  const put: Put = (name, geo) => put0(`${g}@${name}`, geo);
  const putD: Put = (name, geo) => put0(`${detailOf(id)}@${name}`, geo);
  const z = floorZ(id);
  const putLeaf = (leafId: string, mat: string, geo: THREE.BufferGeometry) => put0(`${g}@${leafId}:${mat}`, geo);
  doorsAndFrames(put, putLeaf, id, z);
  roomFloors(put, id, z);
  aptCeilings(put, id, z);
  aptPaintWalls(put, id, z);
  paintWindowReveals(put, id, z);
  baseboards(put, id, z);
  bathWainscot(put, id, z);
  furniture(put, putD, id, z);
  curtains(put, id, z);
  outlets(putD, id, z);
  lights(putD, id, z);
}
