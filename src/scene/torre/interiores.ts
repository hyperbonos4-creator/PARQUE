/**
 * Interiores de los apartamentos (Pisos 2–7): puertas interactivas (mismo sistema E
 * que N1, cerradas al cargar, marco y hoja al estilo Almendra), suelos por recinto,
 * zócalos, mesones, sanitarios, camas y closets del DWG, y luces de detalle (grupo
 * `Pnd`, apagadas en calidad "baja"). Los muros del plano no se mueven.
 */
import * as THREE from "three";
import { DOOR_HEAD, apartmentAt, ceilingZ, floorZ, furnitureOf, plan, pointInRingT, roomAt, type FurnitureItem } from "../../torre.ts";
import { type TowerId } from "../../vertical.ts";
import { aptBuiltOf, type AptBuilt } from "../../apartmentDoors.ts";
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
    aptLeaf(lput, l, b.entry);
  }
}

type Side = "x0" | "x1" | "y0" | "y1";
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

function furniture(put: Put, _putD: Put, id: TowerId, z: number) {
  const walls = plan(id).walls.map((w) => w.ring);
  for (const f of furnitureOf(id)) {
    const all = (mat: string, h0: number, h1: number, inset = 0) => put(mat, box(f.x0 + inset, z + h0, f.y0 + inset, f.x1 - inset, z + h1, f.y1 - inset));
    switch (f.kind) {
      case "counter":
      case "vanity": {
        const top = f.kind === "vanity" ? 0.85 : COUNTER_TOP;
        const side = backSide(walls, f);
        const { w, d, B } = frame(put, f, side, z);
        B("dark", 0, 0, w, d, 0, 0.1);
        B("oak", 0.01, 0.01, w - 0.01, d - 0.01, 0.1, top - 0.04);
        B("stone", -0.015, -0.015, w + 0.015, d + 0.02, top - 0.04, top);
        // cabinet stiles
        const n = Math.max(1, Math.round(w / 0.45));
        for (let i = 0; i < n; i++) {
          const u0 = 0.02 + (i * (w - 0.04)) / n;
          const u1 = 0.02 + ((i + 1) * (w - 0.04)) / n;
          B("hpl", u0 + 0.015, d - 0.02, u1 - 0.015, d + 0.004, 0.14, top - 0.08);
          B("steelBrush", (u0 + u1) / 2 - 0.008, d, (u0 + u1) / 2 + 0.008, d + 0.014, 0.5, 0.52);
        }
        // backsplash only on a wall-backed kitchen run (not on a free-standing island)
        if (f.kind === "counter") {
          const probe: Record<Side, [number, number]> = {
            x0: [f.x0 - 0.15, (f.y0 + f.y1) / 2],
            x1: [f.x1 + 0.15, (f.y0 + f.y1) / 2],
            y0: [(f.x0 + f.x1) / 2, f.y0 - 0.15],
            y1: [(f.x0 + f.x1) / 2, f.y1 + 0.15],
          };
          const [px, py] = probe[side];
          if (walls.some((w) => pointInRingT(px, py, w))) B("bathTile", 0, -0.01, w, 0.02, top, top + 0.45);
        }
        break;
      }
      case "closet": {
        all("oak", 0, 0.08, 0.0);
        all("oak", 0.08, 2.08, 0.01);
        all("lacquer", 2.08, 2.14);
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const mid = w / 2;
        B("hpl", 0.03, d - 0.02, mid - 0.01, d + 0.006, 0.12, 2.04);
        B("hpl", mid + 0.01, d - 0.02, w - 0.03, d + 0.006, 0.12, 2.04);
        B("steelBrush", mid - 0.09, d, mid - 0.07, d + 0.016, 1.0, 1.12);
        B("steelBrush", mid + 0.07, d, mid + 0.09, d + 0.016, 1.0, 1.12);
        break;
      }
      case "sink": {
        all("stone", COUNTER_TOP - 0.01, COUNTER_TOP + 0.006, 0.01);
        const mx = (f.x0 + f.x1) / 2;
        const my = (f.y0 + f.y1) / 2;
        put("stainless", box(mx - 0.22, z + COUNTER_TOP - 0.12, my - 0.16, mx + 0.22, z + COUNTER_TOP + 0.004, my + 0.16));
        put("chrome", box(mx - 0.018, z + COUNTER_TOP, my - 0.02, mx + 0.018, z + COUNTER_TOP + 0.22, my + 0.04));
        put("chrome", box(mx - 0.07, z + COUNTER_TOP + 0.2, my - 0.02, mx + 0.07, z + COUNTER_TOP + 0.23, my + 0.08));
        break;
      }
      case "cooktop": {
        all("dark", COUNTER_TOP, COUNTER_TOP + 0.01, 0.02);
        const mx = (f.x0 + f.x1) / 2;
        const my = (f.y0 + f.y1) / 2;
        const dx = Math.max(0.1, (f.x1 - f.x0) * 0.22);
        const dy = Math.max(0.1, (f.y1 - f.y0) * 0.22);
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
          put("steelBrush", box(mx + sx * dx - 0.055, z + COUNTER_TOP + 0.01, my + sy * dy - 0.055, mx + sx * dx + 0.055, z + COUNTER_TOP + 0.018, my + sy * dy + 0.055));
        }
        break;
      }
      case "fridge": {
        all("stainless", 0.05, 1.82, 0.02);
        all("dark", 0, 0.05, 0.02);
        const { w, d, B } = frame(put, f, backSide(walls, f, "short"), z);
        B("steelBrush", w - 0.06, d, w - 0.03, d + 0.02, 0.85, 1.25);
        B("dark", 0.04, d - 0.01, w - 0.04, d + 0.004, 0.95, 0.97);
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
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const m = w / 2;
        B("ceramic", m - 0.08, 0.02, m + 0.08, 0.16, 0, 0.78);
        B("ceramic", 0.02, 0.0, w - 0.02, d - 0.02, 0.78, 0.88);
        B("chrome", m - 0.015, 0.02, m + 0.015, 0.1, 0.88, 1.06);
        B("chrome", m - 0.08, 0.08, m + 0.08, 0.14, 1.04, 1.07);
        B("mirror", 0.04, -0.01, w - 0.04, 0.012, 1.12, 1.92);
        B("oak", 0.02, -0.012, w - 0.02, 0.016, 1.1, 1.14);
        B("oak", 0.02, -0.012, w - 0.02, 0.016, 1.9, 1.94);
        break;
      }
      case "showerScreen":
        all("glass", 0.03, 1.98, 0.0);
        all("chrome", 0, 0.03);
        all("chrome", 1.98, 2.02);
        break;
      case "shower": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        const m = w / 2;
        B("bathTile", 0, 0, w, 0.02, 0, 2.05);
        B("chrome", m - 0.012, 0, m + 0.012, 0.03, 1.0, 2.05);
        B("chrome", m - 0.1, 0.03, m + 0.1, 0.23, 2.02, 2.06);
        B("chrome", m - 0.05, 0, m + 0.05, 0.06, 1.05, 1.16);
        B("ceramic", 0.02, 0.02, w - 0.02, Math.max(0.1, d - 0.02), 0.0, 0.04);
        break;
      }
      case "bed": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "short"), z);
        B("walnut", 0, 0, w, d, 0.0, 0.28);
        B("cushion", 0.04, 0.06, w - 0.04, d - 0.04, 0.28, 0.52);
        B("walnut", 0, 0, w, 0.07, 0, 1.12);
        const pw = w > 1.3 ? w / 2 - 0.14 : w - 0.22;
        B("cushion", 0.12, 0.1, 0.12 + pw, 0.48, 0.52, 0.68);
        if (w > 1.3) B("cushion", w - 0.12 - pw, 0.1, w - 0.12, 0.48, 0.52, 0.68);
        // throw at the foot
        B("cushionSage", 0.08, d - 0.42, w - 0.08, d - 0.08, 0.52, 0.62);
        break;
      }
      case "sofa": {
        const { w, d, B } = frame(put, f, backSide(walls, f, "long"), z);
        B("walnut", 0.04, 0.04, w - 0.04, d - 0.04, 0, 0.12);
        B("cushionInk", 0, 0, w, d, 0.12, 0.22);
        B("cushion", 0.1, 0.18, w - 0.1, d - 0.04, 0.22, 0.46);
        B("cushionInk", 0, 0, w, 0.18, 0.22, 0.88);
        B("cushionInk", 0, 0.18, 0.14, d, 0.22, 0.64);
        B("cushionInk", w - 0.14, 0.18, w, d, 0.22, 0.64);
        break;
      }
      case "armchair": {
        const { w, d, B } = frame(put, f, backSide(walls, f), z);
        B("walnut", 0.03, 0.03, w - 0.03, d - 0.03, 0, 0.14);
        B("cushionInk", 0, 0, w, d, 0.14, 0.4);
        B("cushion", 0.05, 0.12, w - 0.05, d - 0.03, 0.4, 0.48);
        B("cushionInk", 0, 0, w, 0.1, 0.4, 0.82);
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
        all("cushion", 0.48, 0.52, 0.05);
        break;
      }
    }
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
    putD("glow", disc);
    const pool = new THREE.PlaneGeometry(1.6, 1.6);
    pool.rotateX(-Math.PI / 2);
    pool.translate(r.x, z + 0.053, r.y);
    pool.userData.uvDone = true;
    putD("halo", pool);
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
  const H = 2.05;
  const T = 0.012;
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

export function buildInteriors(put0: Put, id: TowerId) {
  const g = interiorGroup(id);
  const put: Put = (name, geo) => put0(`${g}@${name}`, geo);
  const putD: Put = (name, geo) => put0(`${detailOf(id)}@${name}`, geo);
  const z = floorZ(id);
  const putLeaf = (leafId: string, mat: string, geo: THREE.BufferGeometry) => put0(`${g}@${leafId}:${mat}`, geo);
  doorsAndFrames(put, putLeaf, id, z);
  roomFloors(put, id, z);
  baseboards(put, id, z);
  bathWainscot(put, id, z);
  furniture(put, putD, id, z);
  lights(putD, id, z);
}
