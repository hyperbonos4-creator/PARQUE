// Solapes 2D y BFS (radio 0,28 m, puertas abiertas) de 601–610 y 701–710.
import { makeCollider, BODY_RADIUS } from "../src/collision.ts";
import { apartmentAt, apartments, floorZ, furnitureOf, plan, roomAt, towerCollision } from "../src/torre.ts";
import { N6_SHOWROOM_BLOCKERS } from "../src/balconyN6.ts";
import { P5_FRONT_BLOCKERS, P5_SOCIAL_BATH_BLOCKERS } from "../src/showroomFloors.ts";
import { SHOWROOM_201_BLOCKERS } from "../src/balcony201.ts";
import { SHOWROOM_202_BLOCKERS } from "../src/balcony202.ts";
import { SHOWROOM_203_207_BLOCKERS } from "../src/balcony203_207.ts";
import type { TowerId } from "../src/vertical.ts";

type R = { x0: number; y0: number; x1: number; y1: number };
const area = (a: R, b: R) => {
  const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return x > 0.01 && y > 0.01 ? x * y : 0;
};
const pin = (x: number, y: number, ring: number[][]) => {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};

const extra: R[] = [...N6_SHOWROOM_BLOCKERS, ...P5_FRONT_BLOCKERS, ...P5_SOCIAL_BATH_BLOCKERS, ...SHOWROOM_201_BLOCKERS, ...SHOWROOM_202_BLOCKERS, ...SHOWROOM_203_207_BLOCKERS];
let overlaps = 0;
for (const id of ["P6", "P7"] as TowerId[]) {
  const boxes: Array<R & { tag: string; apt: string }> = [];
  for (const f of furnitureOf(id)) {
    if (!["bed", "sofa", "table", "closet", "counter", "fridge", "washer", "wc", "vanity", "basin", "showerScreen"].includes(f.kind)) continue;
    const apt = apartmentAt(id, (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2);
    if (!apt) continue;
    const s = apt.id.slice(-2);
    if ((s === "08" || s === "09" || s === "10") && (f.kind === "bed" || f.kind === "sofa" || f.kind === "table" || f.kind === "showerScreen")) continue;
    if ((s === "08" || s === "09") && (f.kind === "wc" || f.kind === "basin")) continue;
    boxes.push({ ...f, tag: f.kind, apt: apt.id });
  }
  for (const r of extra) {
    const apt = apartmentAt(id, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
    if (!apt?.id.startsWith(id.slice(1))) continue;
    boxes.push({ ...r, tag: "show", apt: apt.id });
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    if (boxes[i].apt !== boxes[j].apt) continue;
    const a = area(boxes[i], boxes[j]);
    if (a <= 0.012) continue;
    const aa = (boxes[i].x1 - boxes[i].x0) * (boxes[i].y1 - boxes[i].y0);
    const bb = (boxes[j].x1 - boxes[j].x0) * (boxes[j].y1 - boxes[j].y0);
    const samePiece = a / Math.min(aa, bb) > 0.55 && (boxes[i].tag === "show") !== (boxes[j].tag === "show");
    if (samePiece) continue;
    overlaps++;
    console.log("SOLAPE", boxes[i].apt, boxes[i].tag, boxes[j].tag, a.toFixed(3), JSON.stringify(boxes[i]), JSON.stringify(boxes[j]));
  }
  const closets = furnitureOf(id).filter((f) => f.kind === "closet" && f.x0 > 9.4 && f.x1 < 10.25 && f.y0 > 17.8);
  for (const c of closets) console.log("CLOSET", id, c.y0.toFixed(3), c.y1.toFixed(3), roomAt(id, (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2));
}

let bfsFail = 0;
let bfsOk = 0;
const H = 0.08;
for (const id of ["P6", "P7"] as TowerId[]) {
  const geom = towerCollision(id);
  const col = makeCollider(geom);
  col.setOpen((geom.doorLeaves ?? []).map((d) => d.id));
  const feet = floorZ(id);
  for (const apt of apartments(id)) {
    const labels = plan(id).rooms.filter((r) => pin(r.x, r.y, apt.ring) && !/vacio|vacío|escalera|shut/i.test(r.name));
    const xs = apt.ring.map((p) => p[0]), ys = apt.ring.map((p) => p[1]);
    const X0 = Math.min(...xs) - 0.3, Y0 = Math.min(...ys) - 0.3, X1 = Math.max(...xs) + 0.3, Y1 = Math.max(...ys) + 0.3;
    const nx = Math.ceil((X1 - X0) / H), ny = Math.ceil((Y1 - Y0) / H);
    const free = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = X0 + (i + 0.5) * H, y = Y0 + (j + 0.5) * H;
      if (!pin(x, y, apt.ring)) continue;
      const p = col.pushOut(x, y, feet);
      if (p.ok && Math.hypot(p.x - x, p.y - y) < 1e-3) free[j * nx + i] = 1;
    }
    const sala = labels.find((r) => /sala/i.test(r.name)) ?? labels[0];
    const cellsNear = (x: number, y: number, rad = 1.4) => {
      const out: number[] = [];
      const i0 = Math.max(0, Math.floor((x - rad - X0) / H)), i1 = Math.min(nx - 1, Math.floor((x + rad - X0) / H));
      const j0 = Math.max(0, Math.floor((y - rad - Y0) / H)), j1 = Math.min(ny - 1, Math.floor((y + rad - Y0) / H));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = X0 + (i + 0.5) * H, py = Y0 + (j + 0.5) * H;
        if ((px - x) ** 2 + (py - y) ** 2 > rad * rad) continue;
        if (free[j * nx + i]) out.push(j * nx + i);
      }
      return out;
    };
    const seeds = cellsNear(sala.x, sala.y);
    const seen = new Uint8Array(nx * ny);
    if (seeds.length) {
      const q = [...seeds];
      for (const s of seeds) seen[s] = 1;
      while (q.length) {
        const k = q.pop()!;
        const i = k % nx, j = (k / nx) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
          const kk = jj * nx + ii;
          if (seen[kk] || !free[kk]) continue;
          seen[kk] = 1;
          q.push(kk);
        }
      }
    }
    const miss: string[] = [];
    for (const r of labels) {
      const cells = cellsNear(r.x, r.y, /balc|hab|baño|bano|cocina|ropa|sala|estudio/i.test(r.name) ? 1.3 : 0.8);
      if (!cells.length || !cells.some((k) => seen[k])) miss.push(`${r.name}@${r.x.toFixed(2)},${r.y.toFixed(2)}`);
    }
    if (miss.length || !seeds.length) {
      bfsFail++;
      console.log("BFS", apt.id, !seeds.length ? "sin salida de la sala" : "falta " + miss.join(" | "));
    } else bfsOk++;
  }
}
console.log("solapes", overlaps, "BFS", bfsOk + "/20", "radio", BODY_RADIUS);
if (overlaps || bfsFail) process.exitCode = 1;
