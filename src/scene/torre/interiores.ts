/**
 * Interiores de los apartamentos (Pisos 2–7): puertas interactivas (mismo sistema E
 * que N1, cerradas al cargar, marco y hoja al estilo Almendra), suelos por recinto,
 * zócalos, mesones, sanitarios, camas y closets del DWG, y luces de detalle (grupo
 * `Pnd`, apagadas en calidad "baja"). Los muros del plano no se mueven.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DOOR_HEAD, WINDOW_HEAD, apartmentAt, ceilingZ, floorZ, furnitureOf, plan, pointInRingT, roomAt, type FurnitureItem, type FurnitureKind } from "../../torre.ts";
import { type TowerId } from "../../vertical.ts";
import { aptBuiltOf, aptSwingHits } from "../../apartmentDoors.ts";
import { aptPaintPieces, inGap, isIndoorPoint } from "./aptPaint.ts";
import { X01_BOX, X01_ROOMS } from "../../apto201.ts";
import { X02_BOX, X02_ROOMS } from "../../apto202.ts";
import { X03_ROOMS } from "../../apto203.ts";
import { p2RoomsFor } from "../../aptosP2.ts";
import { N6_BALCONY, N6_BATHS, N6_LAUNDRY, P5_BATHS, P5_LAUNDRY, wetRings } from "../../wetTiles.ts";
import { BOX_203_204, BOX_205_207, isSliderWindow } from "../../balcony203_207.ts";
import { BOX_208_210, isSliderWindow208, isTerraceSlider } from "../../balcony208_210.ts";
import { isN6Slider } from "../../balconyN6.ts";
import { isParkShowroom, isShowroomFloor } from "../../showroomFloors.ts";

/** Apto 201 (P2, columna x01): el showroom (showroom201.ts) amuebla y viste todo el apartamento. */
/** Apto 202 (P2, columna x02): ídem con showroom202.ts. */
const inBox = (b: { x0: number; y0: number; x1: number; y1: number }, x: number, y: number) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
/** Aptos 203/204 (P2): showroom203_207.ts los amuebla completos; 205–207: allí van camas, sofás, sillas y mesas (los mesones, sanitarios, clósets y lavadoras del DWG se quedan aquí). */
const in201 = (id: TowerId, x: number, y: number) => isShowroomFloor(id) && (inBox(X01_BOX, x, y) || inBox(X02_BOX, x, y) || BOX_203_204.some((b) => inBox(b, x, y)));
const LUX_KINDS = new Set(["bed", "sofa", "chair", "table"]);
/** fix3: sanitarios, lavamanos y lavadoras de 205–210 los arma bathKit.ts (alto detalle). */
const KIT_KINDS = new Set(["wc", "basin", "washer"]);
const skip201 = (id: TowerId, f: { kind?: string; x0: number; y0: number; x1: number; y1: number }) => {
  const x = (f.x0 + f.x1) / 2, y = (f.y0 + f.y1) / 2;
  if (isShowroomFloor(id) && !!f.kind && KIT_KINDS.has(f.kind) && BOX_205_207.some((b) => inBox(b, x, y))) return true;
  if (isParkShowroom(id) && !!f.kind && KIT_KINDS.has(f.kind) && BOX_208_210.some((b) => inBox(b, x, y))) return true;
  // Piso 5, 508–510: los sanitarios y la lavadora los viste bathKit en la planta N5 (el genérico se salta).
  if (id === "P5" && !!f.kind && (KIT_KINDS.has(f.kind) || LUX_KINDS.has(f.kind) || f.kind === "armchair") && x > 9.4 && x < 28 && y < 22) return true;
  if ((id === "P6" || id === "P7") && !!f.kind && (KIT_KINDS.has(f.kind) || LUX_KINDS.has(f.kind) || f.kind === "armchair" || f.kind === "shower" || f.kind === "showerScreen") && x > 9.4 && x < 28 && y < 22) return true;
  return in201(id, x, y) || (isShowroomFloor(id) && !!f.kind && LUX_KINDS.has(f.kind) && BOX_205_207.some((b) => inBox(b, x, y))) || (isParkShowroom(id) && !!f.kind && (LUX_KINDS.has(f.kind) || f.kind === "armchair") && BOX_208_210.some((b) => inBox(b, x, y)));
};
import { aptLeaf } from "../core/doorLeaves.ts";
import { type Put, box, prism } from "../core/geometry.ts";

type Ring = number[][];
export const interiorGroup = (id: TowerId) => `${id}i`;
const detailOf = (id: TowerId) => `${id}d`;

/**
 * Doors and frames of the apartments. The ACCESS doors (corridor side) go to `putE` / `putLeafE`, the
 * always-visible floor group: from the common stair (or the well) the corridor doors of the floor
 * above / below must show, not appear when the walker's level changes (Luisa 13-dic-2026). The inner
 * doors stay with the apartment interior (only drawn on the floor being walked).
 */
function doorsAndFrames(
  putI: Put,
  putLeafI: (leafId: string, mat: string, g: THREE.BufferGeometry) => void,
  putE: Put,
  putLeafE: (leafId: string, mat: string, g: THREE.BufferGeometry) => void,
  id: TowerId,
  z: number,
) {
  for (const b of aptBuiltOf(id)) {
    const put = b.entry ? putE : putI;
    const putLeaf = b.entry ? putLeafE : putLeafI;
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
    if (skip201(id, f)) continue;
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
        B("quartz", 0, 0, w, d, top - 0.04, top);
        const n = Math.max(1, Math.round(w / 0.45));
        for (let i = 0; i < n; i++) {
          const u0 = 0.02 + (i * (w - 0.04)) / n;
          const u1 = 0.02 + ((i + 1) * (w - 0.04)) / n;
          B(f.kind === "counter" ? "hpl" : "oak", u0 + 0.006, d - 0.02, u1 - 0.006, d + 0.004, 0.11, top - 0.06);
          const hx = i % 2 === 0 ? u1 - 0.06 : u0 + 0.06;
          B("blackMatte", hx - 0.008, d, hx + 0.008, d + 0.016, 0.48, 0.72);
        }
        if (f.kind === "counter" && wallBacked) {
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
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        B("dark", 0.012, 0.02, w - 0.012, d - 0.05, 0, 0.07);
        B("walnut", 0.012, 0.03, w - 0.012, d - 0.03, 0.07, 2.26);
        const n = Math.max(2, Math.round(w / 0.5));
        const dw = w / n;
        for (let i = 0; i < n; i++) {
          const u0 = i * dw + 0.01;
          const u1 = (i + 1) * dw - 0.01;
          B("oak", u0, d - 0.03, u1, d - 0.004, 0.09, 2.24);
          const hx = i % 2 === 0 ? u1 - 0.06 : u0 + 0.06;
          B("blackMatte", hx - 0.008, d - 0.004, hx + 0.008, d + 0.012, 0.9, 1.25);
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
        B("stainless", w / 2 - 0.32, 0.0, w / 2 + 0.32, 0.42, 1.5, 1.58);
        B("steelBrush", w / 2 - 0.24, 0.02, w / 2 + 0.24, 0.36, 1.5, 1.54);
        // ducto hasta el cielo: la campana no queda suspendida a media altura
        B("stainless", w / 2 - 0.12, 0.0, w / 2 + 0.12, 0.2, 1.58, ceilingZ(id) - z);
        // Salpicadero claro de 60 cm sobre el muro más cercano, con un remate.
        const host = items.find((q) => q.kind === "counter" && f.x0 < q.x1 && f.x1 > q.x0 && f.y0 < q.y1 && f.y1 > q.y0) ?? f;
        let bestD = 99;
        let px = mx;
        let py = my;
        let tx = 1;
        let ty = 0;
        for (const ring of walls) {
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i];
            const b = ring[(i + 1) % ring.length];
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const l2 = dx * dx + dy * dy || 1;
            let t = ((mx - a[0]) * dx + (my - a[1]) * dy) / l2;
            t = Math.max(0, Math.min(1, t));
            const qx = a[0] + dx * t;
            const qy = a[1] + dy * t;
            const dist = Math.hypot(mx - qx, my - qy);
            if (dist < bestD) {
              bestD = dist;
              px = qx;
              py = qy;
              const L = Math.hypot(dx, dy) || 1;
              tx = dx / L;
              ty = dy / L;
            }
          }
        }
        if (bestD < 0.75) {
          let nx = -ty;
          let ny = tx;
          if ((mx - px) * nx + (my - py) * ny < 0) {
            nx = -nx;
            ny = -ny;
          }
          const cookT = (mx - px) * tx + (my - py) * ty;
          let tMin = cookT;
          let tMax = cookT;
          for (const [x, y] of [
            [host.x0, host.y0],
            [host.x1, host.y0],
            [host.x1, host.y1],
            [host.x0, host.y1],
          ]) {
            const t = (x - px) * tx + (y - py) * ty;
            tMin = Math.min(tMin, t);
            tMax = Math.max(tMax, t);
          }
          tMin = Math.max(tMin, cookT - 1.5);
          tMax = Math.min(tMax, cookT + 1.5);
          if (tMax - tMin < 1.05) {
            tMin = cookT - 0.6;
            tMax = cookT + 0.6;
          }
          const len = tMax - tMin;
          const mid = (tMin + tMax) / 2;
          const sx = px + tx * mid + nx * 0.02;
          const sy = py + ty * mid + ny * 0.02;
          const ang = -Math.atan2(ty, tx);
          const tile = new THREE.BoxGeometry(len, 0.6, 0.016);
          tile.rotateY(ang);
          tile.translate(sx, z + COUNTER_TOP + 0.3, sy);
          put("bathTile", tile);
          const cap = new THREE.BoxGeometry(len, 0.018, 0.026);
          cap.rotateY(ang);
          cap.translate(sx + nx * 0.004, z + COUNTER_TOP + 0.61, sy + ny * 0.004);
          put("oak", cap);
        }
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
        // Mueble flotante (Almendra): nogal desde 0,38 m, mesón de cuarzo, poceta y espejo en el muro.
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        const W0 = 0.02;
        const W1 = Math.max(w - 0.02, W0 + 0.4);
        const D = Math.min(Math.max(d, 0.36), 0.5);
        const m = (W0 + W1) / 2;
        B("walnut", W0, 0.012, W1, D - 0.01, 0.38, 0.82);
        B("blackMatte", W0 + 0.02, D - 0.012, W1 - 0.02, D - 0.004, 0.58, 0.595);
        B("chrome", m - 0.06, D - 0.004, m + 0.06, D + 0.012, 0.68, 0.7);
        B("quartz", W0 - 0.004, 0.0, W1 + 0.004, D + 0.012, 0.82, 0.855);
        B("ceramic", m - 0.16, D * 0.28, m + 0.16, Math.min(D * 0.72, D - 0.05), 0.855, 0.91);
        B("chrome", m - 0.012, D * 0.42, m + 0.012, D * 0.48, 0.855, 1.08);
        B("chrome", m - 0.01, D * 0.4, m + 0.1, D * 0.46, 1.04, 1.06);
        B("lacquer", W0 + 0.02, 0.016, W1 - 0.02, 0.02, 1.13, 1.92); // marco claro por delante de la pintura
        B("mirror", W0 + 0.04, 0.02, W1 - 0.04, 0.03, 1.15, 1.9);
        break;
      }
      case "shower": {
        // Plato, desagüe y rociador contra el muro; el vidrio va en el lado abierto.
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        B("ceramic", 0.015, 0.015, w - 0.015, d - 0.015, 0, 0.045);
        // B(u0, v0, u1, v1): antes estas piezas iban como (u0, u1, v0, v1) y armaban una «columna» gris
        // de cromo de 1 m dentro de la ducha (Luisa 11-dic-2026, baños 206/207: «esa columna»)
        B("chrome", w / 2 - 0.04, d / 2 - 0.04, w / 2 + 0.04, d / 2 + 0.04, 0.045, 0.05);
        B("dark", w / 2 - 0.025, d / 2 - 0.025, w / 2 + 0.025, d / 2 + 0.025, 0.05, 0.054);
        // columna de ducha delgada contra el muro, brazo y regadera de lluvia
        B("chrome", w / 2 - 0.011, 0.005, w / 2 + 0.011, 0.027, 1.14, 2.06);
        B("chrome", w / 2 - 0.011, 0.005, w / 2 + 0.011, Math.min(d / 2, 0.3), 2.04, 2.062);
        B("chrome", w / 2 - 0.11, Math.min(d / 2, 0.3) - 0.11, w / 2 + 0.11, Math.min(d / 2, 0.3) + 0.11, 2.02, 2.04);
        // mezclador de pared con manija, barra del teléfono y nicho (duchas completas)
        B("chrome", w / 2 - 0.08, 0.0, w / 2 + 0.08, 0.012, 0.98, 1.14);
        B("chrome", w / 2 - 0.012, 0.012, w / 2 + 0.012, 0.09, 1.05, 1.075);
        B("chrome", Math.min(w - 0.06, w / 2 + 0.2) - 0.009, 0.0, Math.min(w - 0.06, w / 2 + 0.2) + 0.009, 0.02, 0.9, 1.5);
        B("lacquer", 0.04, 0.0, Math.max(0.1, Math.min(w / 2 - 0.12, 0.34)), 0.006, 1.2, 1.45);
        const hasScreen = items.some(
          (q) => q.kind === "showerScreen" && q.x0 < f.x1 + 0.05 && q.x1 > f.x0 - 0.05 && q.y0 < f.y1 + 0.05 && q.y1 > f.y0 - 0.05,
        );
        if (!hasScreen) {
          const open = (["x0", "x1", "y0", "y1"] as Side[]).filter((s) => {
            const p: Record<Side, [number, number]> = {
              x0: [f.x0 - 0.12, (f.y0 + f.y1) / 2],
              x1: [f.x1 + 0.12, (f.y0 + f.y1) / 2],
              y0: [(f.x0 + f.x1) / 2, f.y0 - 0.12],
              y1: [(f.x0 + f.x1) / 2, f.y1 + 0.12],
            };
            const [px, py] = p[s];
            return !walls.some((ring) => pointInRingT(px, py, ring)) && !!apartmentAt(id, px, py);
          });
          const face = open.sort((a, b) => (a[0] === "y" ? f.x1 - f.x0 : f.y1 - f.y0) - (b[0] === "y" ? f.x1 - f.x0 : f.y1 - f.y0))[0];
          if (face) {
            const span = face[0] === "y" ? w : d;
            const gap = Math.min(0.55, span * 0.38);
            if (face === "y0" || face === "y1") {
              const v = face === "y0" ? 0.012 : d - 0.02;
              B("showerGlass", 0.02, v, span - gap - 0.02, v + 0.008, 0.06, 1.95);
              B("chrome", 0.02, v - 0.004, span - gap - 0.02, v + 0.012, 0.05, 0.065);
              B("chrome", 0.012, v - 0.006, 0.024, v + 0.014, 0.05, 1.95);
            } else {
              const u = face === "x0" ? 0.012 : w - 0.02;
              B("showerGlass", u, u + 0.008, 0.02, span - gap - 0.02, 0.06, 1.95);
              B("chrome", u - 0.004, u + 0.012, 0.02, span - gap - 0.02, 0.05, 0.065);
              B("chrome", u - 0.006, u + 0.014, 0.012, 0.024, 0.05, 1.95);
            }
          }
        }
        break;
      }
      case "showerScreen": {
        const thinX = f.x1 - f.x0 < f.y1 - f.y0;
        const side: Side = thinX ? "x0" : "y0";
        const { w, d, B } = frame(put, f, side, z);
        // B(u0, v0, u1, v1) (antes en orden equivocado: el vidrio salía como una lámina suelta en diagonal)
        void thinX;
        B("showerGlass", 0.02, d / 2 - 0.006, w - 0.02, d / 2 + 0.006, 0.06, 1.95);
        B("chrome", 0.015, d / 2 - 0.012, w - 0.015, d / 2 + 0.012, 0.05, 0.065);
        B("chrome", 0.015, d / 2 - 0.012, 0.035, d / 2 + 0.012, 0.05, 1.95);
        B("chrome", 0.015, d / 2 - 0.012, w - 0.015, d / 2 + 0.012, 1.93, 1.95);
        break;
      }
      case "bed": {
        // Cama Almendra (fur7): cabecero tapizado ~1,12 m, base, colchón redondeado,
        // edredón, pie de cama y dos almohadas. El marco sale del muro corto hacia el cuarto.
        const { w, d, B, R } = frame(put, f, backSide(walls, f, "short"), z);
        const u0 = 0.02;
        const u1 = Math.max(u0 + 0.7, w - 0.02);
        const L = Math.max(0.9, d - 0.03);
        R("bedFabric", u0 - 0.02, 0.0, u1 + 0.02, 0.09, 0.0, 1.12, 0.03);
        for (let i = 0; i < 4; i++) {
          const u = u0 + 0.05 + (i * (u1 - u0 - 0.1)) / 3;
          B("hpl", u - 0.003, 0.09, u + 0.003, 0.094, 0.32, 1.08);
        }
        R("bedFabric", u0, 0.09, u1, L, 0.08, 0.32, 0.025);
        for (const [u, v] of [
          [u0 + 0.07, 0.16],
          [u1 - 0.07, 0.16],
          [u0 + 0.07, L - 0.08],
          [u1 - 0.07, L - 0.08],
        ])
          B("walnut", u - 0.025, v - 0.025, u + 0.025, v + 0.025, 0.0, 0.08);
        R("linen", u0 + 0.02, 0.1, u1 - 0.02, L - 0.01, 0.32, 0.54, 0.05);
        const fold = 0.1 + (L - 0.1) * 0.3;
        R("duvet", u0 - 0.015, fold, u1 + 0.015, L + 0.012, 0.4, 0.585, 0.04);
        R("throwBlue", u0 - 0.02, Math.max(fold + 0.2, L - 0.42), u1 + 0.02, L - 0.1, 0.43, 0.6, 0.03);
        const np = u1 - u0 > 1.2 ? 2 : 1;
        const pw = (u1 - u0 - 0.12) / np;
        for (let i = 0; i < np; i++) {
          const a = u0 + 0.06 + i * (pw + 0.04);
          R("linen", a, 0.16, a + pw, 0.5, 0.52, 0.68, 0.06);
        }
        R("pillowBlue", (u0 + u1) / 2 - 0.18, 0.38, (u0 + u1) / 2 + 0.18, 0.66, 0.54, 0.7, 0.05);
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
  // Mesitas de noche contra el mismo muro del cabecero, a cada lado, si el sitio está libre.
  for (const f of items.filter((q) => q.kind === "bed" && !skip201(id, q))) {
    const side = backSide(walls, f, "short");
    const wide = side[0] === "y" ? f.x1 - f.x0 : f.y1 - f.y0;
    if (wide < 1.05) continue;
    for (const s of [-1, 1] as const) {
      let x0: number, y0: number, x1: number, y1: number;
      if (side === "y0") {
        const x = s < 0 ? f.x0 - 0.44 : f.x1 + 0.02;
        x0 = x;
        x1 = x + 0.42;
        y0 = f.y0;
        y1 = f.y0 + 0.38;
      } else if (side === "y1") {
        const x = s < 0 ? f.x0 - 0.44 : f.x1 + 0.02;
        x0 = x;
        x1 = x + 0.42;
        y0 = f.y1 - 0.38;
        y1 = f.y1;
      } else if (side === "x0") {
        const y = s < 0 ? f.y0 - 0.44 : f.y1 + 0.02;
        x0 = f.x0;
        x1 = f.x0 + 0.38;
        y0 = y;
        y1 = y + 0.42;
      } else {
        const y = s < 0 ? f.y0 - 0.44 : f.y1 + 0.02;
        x0 = f.x1 - 0.38;
        x1 = f.x1;
        y0 = y;
        y1 = y + 0.42;
      }
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      if (!apartmentAt(id, cx, cy)) continue;
      if (walls.some((ring) => pointInRingT(cx, cy, ring))) continue;
      if (occupied(id, items, x0, y0, x1, y1, 0.04)) continue;
      put("lacquer", box(x0, z + 0.08, y0, x1, z + 0.5, y1));
      put("dark", box(x0 + 0.02, z, y0 + 0.02, x1 - 0.02, z + 0.08, y1 - 0.02));
      put("oak", box(x0 + 0.015, z + 0.5, y0 + 0.015, x1 - 0.015, z + 0.52, y1 - 0.015));
      const lx = (x0 + x1) / 2;
      const ly = (y0 + y1) / 2;
      putD("blackMatte", new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8).translate(lx, z + 0.64, ly));
      putD("shade", new THREE.CylinderGeometry(0.09, 0.12, 0.14, 16, 1, true).translate(lx, z + 0.8, ly));
      add("table", x0, y0, x1, y1);
    }
  }
  // rugs, coffee tables, TV, lamp, plant in front of each sofa
  for (const f of items.filter((q) => q.kind === "sofa" && !skip201(id, q))) {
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

/** One oak floor for the whole apartment, then ceramic only in wet rooms and on balconies. */
function roomFloors(put: Put, id: TowerId, z: number) {
  const p = plan(id);
  for (const a of p.apartments) put("woodFloor", prism(a.ring, z + 0.016, z + 0.028));
  const S = 0.35;
  const xs = p.apartments.flatMap((a) => a.ring.map((q) => q[0]));
  const ys = p.apartments.flatMap((a) => a.ring.map((q) => q[1]));
  if (!xs.length) return;
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const x1 = Math.max(...xs);
  const y1 = Math.max(...ys);
  const nx = Math.ceil((x1 - x0) / S);
  const ny = Math.ceil((y1 - y0) / S);
  const overlay = (name: string | null): "bathTile" | "tile" | null => {
    const n = (name ?? "").toLowerCase();
    // Luisa 11-dic-2026: el mismo piso de madera en todo el apartamento (cocina, ropas, hall…);
    // porcelanato solo dentro de los baños cerrados
    if (/baño|bano/.test(n)) return "bathTile";
    if (/balc[oó]n|terraza|patio/.test(n)) return "tile";
    return null;
  };
  type Cell = "bathTile" | "tile" | "";
  const grid: Cell[] = new Array(nx * ny).fill("");
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * S;
    const y = y0 + (j + 0.5) * S;
    const apt = apartmentAt(id, x, y);
    if (!apt) continue;
    // Apto x01: ceramic follows the wall faces of each space exactly (below), not the 0.35 m grid
    // Piso 5: nunca la grilla de 0,35 m (sangra el baño al hall y deja madera en la ducha)
    if (id === "P5" || id === "P6" || id === "P7" || apt.id.endsWith("01") || apt.id.endsWith("02") || apt.id.endsWith("03") || p2RoomsFor(apt.id, apt.sheetArea ?? apt.area)) continue;
    const m = overlay(roomAt(id, x, y));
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
    put(m, box(x0 + i * S, z + 0.028, y0 + j * S, x0 + (i1 + 1) * S, z + 0.04, y0 + (j1 + 1) * S));
  }
  // En P5 la zona de ropas también va en cerámica, recortada a su polígono. En P2–P4 sigue en madera.
  const floorMat = (name: string | null): "bathTile" | "tile" | null => {
    const m = overlay(name);
    if (m) return m;
    if ((id === "P5" || id === "P6" || id === "P7") && /ropas/.test((name ?? "").toLowerCase())) return "bathTile";
    return null;
  };
  // Apto x01 (si la planta lo tiene): cerámica de piso exacta por espacio (baños, cocina, ropas, balcón)
  if (p.apartments.some((a) => a.id?.endsWith("01"))) {
    for (const r of X01_ROOMS) {
      const m = floorMat(r.name);
      if (m) for (const t of wetRings("01", r)) put(m, prism(t, z + 0.028, z + 0.04));
    }
  }
  // Apto x02: igual, por los polígonos de apto202.ts
  if (p.apartments.some((a) => a.id?.endsWith("02"))) {
    for (const r of X02_ROOMS) {
      const m = floorMat(r.name);
      if (m) for (const t of wetRings("02", r)) put(m, prism(t, z + 0.028, z + 0.04));
    }
  }
  // Aptos x04–x10: igual, por los polígonos de aptosP2.ts (donde la planta es la del Piso 2)
  for (const a of p.apartments) {
    const rooms = a.id ? p2RoomsFor(a.id, a.sheetArea ?? a.area) : null;
    for (const r of rooms ?? []) {
      const m = floorMat(r.name);
      if (m) for (const t of wetRings(a.id!, r)) put(m, prism(t, z + 0.028, z + 0.04));
    }
  }
  // Apto x03: igual, por los polígonos de apto203.ts
  if (p.apartments.some((a) => a.id?.endsWith("03"))) {
    for (const r of X03_ROOMS) {
      const m = floorMat(r.name);
      if (m) for (const t of wetRings("03", r)) put(m, prism(t, z + 0.028, z + 0.04));
    }
  }
  // 508–510: polígonos de N5 (los del Piso 2 están en la y vieja y la grilla sangra)
  if (id === "P5") {
    for (const rings of [...Object.values(P5_BATHS), ...Object.values(P5_LAUNDRY)]) for (const t of rings) put("bathTile", prism(t, z + 0.028, z + 0.04));
  }
  if (id === "P6" || id === "P7") {
    for (const rings of [...Object.values(N6_BATHS), ...Object.values(N6_LAUNDRY)]) for (const t of rings) put("bathTile", prism(t, z + 0.028, z + 0.04));
    for (const t of N6_BALCONY) put("tile", prism(t, z + 0.028, z + 0.04));
  }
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
    if (seen.has(key) || in201(id, r.x, r.y)) continue;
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
  const bathTable = id === "P5" ? P5_BATHS : id === "P6" || id === "P7" ? N6_BATHS : undefined;
  const baths = bathTable?.[apt.id?.slice(-2) ?? ""];
  if (baths) return baths.some((r) => pointInRingT(x, y, r));
  // el enchape solo dentro del polígono del baño (antes un rótulo cercano enchapaba alcobas, comedor y entrada)
  const rn = (roomAt(id, x, y) ?? "").toLowerCase();
  if (rn && !/baño|bano/.test(rn)) return false;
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
      // 508–510: el cielo raso no cruza la fachada (y = 3,30) hacia la terraza
      if (id === "P5" && x > 9.5 && x < 28 && y < 3.32) return false;
      if ((id === "P6" || id === "P7") && x > 9.5 && x < 28 && y < 4.9) return false;
      const n = (roomAt(id, x, y) ?? "").toLowerCase();
      return !/balc[oó]n|terraza|patio|vacio|vacío/.test(n);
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


function curtains(put: Put, id: TowerId, z: number) {
  const p = plan(id);
  // solo ventanas de fachada: los vidrios interiores de alcoba (glazing) van limpios, sin cortinas
  for (const w of p.windows) {
    const alongX = w.axis === "x";
    const midX = (w.x0 + w.x1) / 2;
    const midY = (w.y0 + w.y1) / 2;
    if (in201(id, midX, midY) || (isShowroomFloor(id) && (isSliderWindow(midX, midY) || isSliderWindow208(midX, midY) || isTerraceSlider(midX, midY) || isN6Slider(midX, midY)))) continue;
    if (id === "P5" && midX > 9.5 && midX < 28 && midY < 3.5) continue;
    if ((id === "P6" || id === "P7") && midX > 9.5 && midX < 28 && midY < 4.85) continue;
    for (const s of [-1, 1] as const) {
      const qx = midX + (alongX ? 0 : s * 0.5);
      const qy = midY + (alongX ? s * 0.5 : 0);
      if (!isIndoorPoint(id, qx, qy)) continue;
      const n = (roomAt(id, qx, qy) ?? "").toLowerCase();
      // skip wet rooms; allow living/bed even when a balcony label is closer
      if (/baño|bano|ropas|cocina/.test(n)) continue;
      const off = s * 0.06;
      const rod = 0.018;
      const x0 = w.x0 - 0.04;
      const x1 = w.x1 + 0.04;
      const y0 = w.y0 - 0.04;
      const y1 = w.y1 + 0.04;
      // Open drapes: a pile at each jamb, the pane left clear so the glass reads.
      const span = alongX ? x1 - x0 : y1 - y0;
      const pile = Math.min(0.22, Math.max(0.12, span * 0.16));
      if (alongX) {
        put("blackMatte", box(x0, z + WINDOW_HEAD + 0.04, midY + off - rod / 2, x1, z + WINDOW_HEAD + 0.07, midY + off + rod / 2));
        put("linen", box(x0 + 0.02, z + 0.05, midY + off - 0.012, x0 + pile, z + WINDOW_HEAD + 0.04, midY + off + 0.028));
        put("linen", box(x1 - pile, z + 0.05, midY + off - 0.012, x1 - 0.02, z + WINDOW_HEAD + 0.04, midY + off + 0.028));
      } else {
        put("blackMatte", box(midX + off - rod / 2, z + WINDOW_HEAD + 0.04, y0, midX + off + rod / 2, z + WINDOW_HEAD + 0.07, y1));
        put("linen", box(midX + off - 0.012, z + 0.05, y0 + 0.02, midX + off + 0.028, z + WINDOW_HEAD + 0.04, y0 + pile));
        put("linen", box(midX + off - 0.012, z + 0.05, y1 - pile, midX + off + 0.028, z + WINDOW_HEAD + 0.04, y1 - 0.02));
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
  // access doors: base floor group (always drawn with the floor), inner doors: interior group
  const putE: Put = (name, geo) => put0(`${id}@${name}`, geo);
  const putLeafE = (leafId: string, mat: string, geo: THREE.BufferGeometry) => put0(`${id}@${leafId}:${mat}`, geo);
  doorsAndFrames(put, putLeaf, putE, putLeafE, id, z);
  roomFloors(put, id, z);
  aptCeilings(put, id, z);
  for (const b of aptPaintPieces(id)) {
    if (id === "P5" && b.cx > 9.5 && b.cx < 28 && b.cy < 3.15) continue;
    if ((id === "P6" || id === "P7") && b.cx > 9.5 && b.cx < 28 && b.cy < 3.34) continue;
    const g = new THREE.BoxGeometry(b.len, b.z1 - b.z0, b.T);
    g.rotateY(-Math.atan2(b.uy, b.ux));
    g.translate(b.cx, (b.z0 + b.z1) / 2, b.cy);
    put("aptPaint", g);
  }
  baseboards(put, id, z);
  bathWainscot(put, id, z);
  furniture(put, putD, id, z);
  curtains(put, id, z);
  outlets(putD, id, z);
  lights(putD, id, z);
}
