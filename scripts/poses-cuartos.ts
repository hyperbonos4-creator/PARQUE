/**
 * Encuadres libres (no el caminante) de cada alcoba y cada baño del piso 1,
 * más dos cocinas, un balcón con vidrio y una puerta abierta.
 * La cámara se queda en un punto libre, con línea de vista, a 1,65 m.
 */
import { writeFileSync } from "node:fs";
import { aptBuiltOf } from "../src/apartmentDoors.ts";
import {
  apartmentAt,
  apartments,
  floorZ,
  furnitureOf,
  plan,
  pointInRingT,
  roomAt,
  type FurnitureItem,
} from "../src/torre.ts";

const id = "P2" as const;
const z0 = floorZ(id);
const EYE = 1.65;
const walls = plan(id).walls.filter((w) => !w.railing);
const furn = furnitureOf(id);
const BLOCK = new Set(["bed", "sofa", "wc", "basin", "counter", "closet", "fridge", "shower", "showerScreen", "vanity", "table"]);

const inWall = (x: number, y: number) => walls.some((w) => pointInRingT(x, y, w.ring));
const inFurn = (x: number, y: number, ignore?: FurnitureItem) =>
  furn.some((f) => f !== ignore && BLOCK.has(f.kind) && x > f.x0 + 0.02 && x < f.x1 - 0.02 && y > f.y0 + 0.02 && y < f.y1 - 0.02);
const los = (x0: number, y0: number, x1: number, y1: number) => {
  for (let i = 1; i <= 14; i++) {
    const t = i / 15;
    if (inWall(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
};
const roomOf = (x: number, y: number) => (roomAt(id, x, y) ?? "").toLowerCase();
const habRoom = (name: string) => /hab|estudio|alcoba/.test(name);
const badRoom = (name: string) => /cocina|baño|bano|sala|ropas|balc/.test(name);
const free = (x: number, y: number, ignore?: FurnitureItem) =>
  !!apartmentAt(id, x, y) && !inWall(x, y) && !inFurn(x, y, ignore);

interface Pose {
  file: string;
  px: number;
  ph: number;
  py: number;
  tx: number;
  th: number;
  ty: number;
  fov: number;
  open?: string;
}

const poses: Pose[] = [];
const shot = (file: string, px: number, py: number, tx: number, ty: number, th: number, fov: number, open?: string) =>
  poses.push({ file, px: +px.toFixed(3), py: +py.toFixed(3), ph: +(z0 + EYE).toFixed(3), tx: +tx.toFixed(3), ty: +ty.toFixed(3), th: +(z0 + th).toFixed(3), fov, open });

function wallDist(x: number, y: number) {
  let best = 99;
  for (const w of walls) {
    const r = w.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy || 1;
      let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      best = Math.min(best, Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)));
    }
  }
  return best;
}

/** The head is the short end closest to a wall; the camera stands at the foot. */
function headFoot(bed: FurnitureItem): { foot: [number, number] } {
  const cx = (bed.x0 + bed.x1) / 2;
  const cy = (bed.y0 + bed.y1) / 2;
  // Length runs along the longer side; the head is the short end nearest a wall.
  const alongX = bed.x1 - bed.x0 >= bed.y1 - bed.y0;
  const ends: Array<{ d: [number, number]; p: [number, number] }> = alongX
    ? [
        { d: [-1, 0], p: [bed.x0, cy] },
        { d: [1, 0], p: [bed.x1, cy] },
      ]
    : [
        { d: [0, -1], p: [cx, bed.y0] },
        { d: [0, 1], p: [cx, bed.y1] },
      ];
  const head = ends.slice().sort((a, b) => wallDist(a.p[0], a.p[1]) - wallDist(b.p[0], b.p[1]))[0];
  return { foot: [-head.d[0], -head.d[1]] };
}

const built = aptBuiltOf(id);
function segNear(x0: number, y0: number, x1: number, y1: number, ax: number, ay: number, bx: number, by: number, gap: number) {
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    let u = ((px - ax) * dx + (py - ay) * dy) / l2;
    u = Math.max(0, Math.min(1, u));
    if (Math.hypot(px - (ax + dx * u), py - (ay + dy * u)) < gap) return true;
  }
  return false;
}
/** Camera sitting on the closed leaf or on where it swings open. */
function onLeaf(x: number, y: number) {
  for (const b of built) {
    const h = b.def.leaves[0].pivot;
    const len = b.def.leaves[0].len;
    for (const [dx, dy] of [
      [b.ux, b.uy],
      [b.nx, b.ny],
    ] as Array<[number, number]>) {
      for (let i = 0; i <= 5; i++) {
        if (Math.hypot(x - (h[0] + dx * len * (i / 5)), y - (h[1] + dy * len * (i / 5))) < 0.4) return true;
      }
    }
  }
  return false;
}
/** Closed leaf across the view. Returns that door when opening it clears the shot. */
function leafInView(x: number, y: number, tx: number, ty: number): string | null {
  for (const b of built) {
    const h = b.def.leaves[0].pivot;
    const len = b.def.leaves[0].len;
    const closed = segNear(x, y, tx, ty, h[0], h[1], h[0] + b.ux * len, h[1] + b.uy * len, 0.16);
    if (!closed) continue;
    const open = segNear(x, y, tx, ty, h[0], h[1], h[0] + b.nx * len, h[1] + b.ny * len, 0.22);
    if (open) return "blocked";
    return b.def.id;
  }
  return null;
}

function placeToward(file: string, cx: number, cy: number, dir: [number, number], lookH: number, fov: number, ignore?: FurnitureItem) {
  const perp: [number, number] = [-dir[1], dir[0]];
  for (const dist of [2.4, 2.0, 2.8, 1.6, 3.3, 1.3, 1.05, 3.8]) {
    for (const lat of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
      const x = cx + dir[0] * dist + perp[0] * lat;
      const y = cy + dir[1] * dist + perp[1] * lat;
      if (!free(x, y, ignore)) continue;
      if (!los(x, y, cx, cy)) continue;
      shot(file, x, y, cx, cy, lookH, fov);
      return true;
    }
  }
  return false;
}

function cornersOf(f: FurnitureItem, inset = 0.12): Array<[number, number]> {
  return [
    [f.x0 + inset, f.y0 + inset],
    [f.x1 - inset, f.y0 + inset],
    [f.x0 + inset, f.y1 - inset],
    [f.x1 - inset, f.y1 - inset],
  ];
}

/** Stand in the bedroom, on the door side, with every corner of the bed in view. */
function frameBed(file: string, bed: FurnitureItem, aptRing: number[][]): boolean {
  const cx = (bed.x0 + bed.x1) / 2;
  const cy = (bed.y0 + bed.y1) / 2;
  const { foot } = headFoot(bed);
  const pts: Array<[number, number]> = [];
  for (const b of aptBuiltOf(id)) {
    const h = b.def.leaves[0].pivot;
    if (Math.hypot(h[0] - cx, h[1] - cy) > 4.6) continue;
    const vx = cx - h[0];
    const vy = cy - h[1];
    const L = Math.hypot(vx, vy) || 1;
    const len = b.def.leaves[0].len;
    for (const dist of [0.65, 0.9, 1.15, 1.45, 1.8]) pts.push([h[0] + (vx / L) * dist, h[1] + (vy / L) * dist]);
    for (const s of [1, -1]) {
      for (const dist of [0.75, 1.15, 1.55]) {
        pts.push([h[0] + b.ux * len * 0.45 + b.nx * s * dist, h[1] + b.uy * len * 0.45 + b.ny * s * dist]);
      }
    }
  }
  for (let x = bed.x0 - 2.4; x <= bed.x1 + 2.4; x += 0.32) {
    for (let y = bed.y0 - 2.4; y <= bed.y1 + 2.4; y += 0.32) pts.push([x, y]);
  }
  const span = Math.max(bed.x1 - bed.x0, bed.y1 - bed.y0);
  const tall = (x: number, y: number, tx: number, ty: number) =>
    furn.some((f) => {
      if (f === bed || !["closet", "counter", "fridge", "vanity", "shower"].includes(f.kind)) return false;
      for (let i = 1; i <= 8; i++) {
        const t = i / 9;
        const px = x + (tx - x) * t;
        const py = y + (ty - y) * t;
        if (px > f.x0 + 0.05 && px < f.x1 - 0.05 && py > f.y0 + 0.05 && py < f.y1 - 0.05) return true;
      }
      return false;
    });
  const cands: Array<{ x: number; y: number; sc: number; d: number; align: number; clear: number; open?: string }> = [];
  for (const [x, y] of pts) {
    if (!pointInRingT(x, y, aptRing) || !free(x, y, bed) || wallDist(x, y) < 0.42) continue;
    const qx = Math.max(bed.x0, Math.min(x, bed.x1));
    const qy = Math.max(bed.y0, Math.min(y, bed.y1));
    const clear = Math.hypot(x - qx, y - qy);
    if (clear < 0.45) continue;
    const room = roomOf(x, y);
    if (badRoom(room)) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < Math.max(1.85, span * 0.9) || d > 4.2) continue;
    if (cornersOf(bed).some((c) => !los(x, y, c[0], c[1])) || !los(x, y, cx, cy)) continue;
    if (tall(x, y, cx, cy)) continue;
    if (onLeaf(x, y)) continue;
    const leaf = leafInView(x, y, cx, cy);
    if (leaf === "blocked") continue;
    const align = ((x - cx) / d) * foot[0] + ((y - cy) / d) * foot[1];
    let sc = align * 8 + Math.min(clear, 1.8) * 5 - Math.abs(d - Math.max(2.6, span * 1.2));
    if (habRoom(room)) sc += 4;
    if (bed.room && room === bed.room.toLowerCase()) sc += 2;
    if (!leaf) sc += 2;
    cands.push({ x, y, sc, d, align, clear, open: leaf ?? undefined });
  }
  const squared = cands.filter((c) => c.align > 0.4 && c.clear >= 0.5 && c.clear <= 1.25);
  const footSide = squared.length ? squared : cands.filter((c) => c.align > 0.3);
  let best = footSide.sort((a, b) => b.sc - a.sc)[0];
  if (!best) {
    for (let x = bed.x0 - 1.6; x <= bed.x1 + 1.6; x += 0.28) {
      for (let y = bed.y0 - 1.6; y <= bed.y1 + 1.6; y += 0.28) {
        if (!pointInRingT(x, y, aptRing) || !free(x, y, bed) || onLeaf(x, y)) continue;
        if (badRoom(roomOf(x, y)) || !los(x, y, cx, cy)) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < 1.4 || d > 3.2) continue;
        best = { x, y, sc: 0, d, align: 0, clear: d, open: undefined };
        break;
      }
      if (best) break;
    }
  }
  if (!best) return false;
  const fov = Math.max(42, Math.min(56, (2 * Math.atan((span * 0.72) / best.d) * 180) / Math.PI + 6));
  shot(file, best.x, best.y, cx, cy, 0.72, fov, best.open);
  return true;
}

function frameBath(file: string, cluster: FurnitureItem[], aptRing: number[][]): boolean {
  const cx = cluster.reduce((s, f) => s + (f.x0 + f.x1) / 2, 0) / cluster.length;
  const cy = cluster.reduce((s, f) => s + (f.y0 + f.y1) / 2, 0) / cluster.length;
  let best: { x: number; y: number; sc: number; open?: string } | null = null;
  let doorId: string | undefined;
  let doorD = 2.4;
  let hx = cx;
  let hy = cy;
  for (const b of aptBuiltOf(id)) {
    const h = b.def.leaves[0].pivot;
    const d = Math.hypot(h[0] - cx, h[1] - cy);
    if (d < doorD) {
      doorD = d;
      doorId = b.def.id;
      hx = h[0];
      hy = h[1];
    }
  }
  for (let x = cx - 2.2; x <= cx + 2.2; x += 0.18) {
    for (let y = cy - 2.2; y <= cy + 2.2; y += 0.18) {
      if (!pointInRingT(x, y, aptRing) || !free(x, y)) continue;
      const room = roomOf(x, y);
      if (!/baño|bano/.test(room)) continue;
      const sees = cluster.every((f) => los(x, y, (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2));
      if (!sees) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < 1.25 || d > 2.5) continue;
      if (onLeaf(x, y)) continue;
      const leaf = leafInView(x, y, cx, cy);
      if (leaf === "blocked") continue;
      const lookx = cx - x;
      const looky = cy - y;
      const behind = lookx * (hx - x) + looky * (hy - y) < 0;
      const sc = -Math.abs(d - 1.85) + (behind ? 3 : 0) + (leaf ? 0 : 3);
      if (!best || sc > best.sc) best = { x, y, sc, open: leaf ?? (doorD < 2.2 ? doorId : undefined) };
    }
  }
  if (!best) return false;
  shot(file, best.x, best.y, cx, cy, 1.05, 64, best.open);
  return true;
}

let habN = 0;
let bathN = 0;
for (const apt of apartments(id)) {
  const inside = (x: number, y: number) => pointInRingT(x, y, apt.ring);
  const beds = furn.filter((f) => f.kind === "bed" && inside((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2));
  beds.forEach((bed, i) => {
    if (frameBed(`${apt.id}-alcoba-${i + 1}`, bed, apt.ring)) habN++;
    else console.log("SIN ENCUADRE cama", apt.id, i, bed.room);
  });

  const baths = furn.filter((f) => (f.kind === "wc" || f.kind === "basin" || f.kind === "shower") && inside((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2));
  const used = new Set<FurnitureItem>();
  let bi = 0;
  for (const seed of baths.filter((f) => f.kind === "wc")) {
    if (used.has(seed)) continue;
    const cluster = baths.filter((f) => {
      const dx = (f.x0 + f.x1) / 2 - (seed.x0 + seed.x1) / 2;
      const dy = (f.y0 + f.y1) / 2 - (seed.y0 + seed.y1) / 2;
      return dx * dx + dy * dy < 6.25;
    });
    cluster.forEach((f) => used.add(f));
    if (frameBath(`${apt.id}-bano-${++bi}`, cluster, apt.ring)) bathN++;
    else console.log("SIN ENCUADRE baño", apt.id, bi);
  }
}

// Dos cocinas: de frente al salpicadero, no encima del mesón.
const cooks = furn.filter((f) => f.kind === "cooktop");
let kN = 0;
for (const c of cooks) {
  if (kN >= 2) break;
  const apt = apartmentAt(id, (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2);
  if (!apt) continue;
  const cx = (c.x0 + c.x1) / 2;
  const cy = (c.y0 + c.y1) / 2;
  const counter = furn.find((f) => f.kind === "counter" && c.x0 < f.x1 && c.x1 > f.x0 && c.y0 < f.y1 && c.y1 > f.y0);
  const host = counter ?? c;
  const probes: Array<[[number, number], [number, number]]> = [
    [[0, -1], [cx, host.y0 - 0.2]],
    [[0, 1], [cx, host.y1 + 0.2]],
    [[-1, 0], [host.x0 - 0.2, cy]],
    [[1, 0], [host.x1 + 0.2, cy]],
  ];
  const wall = probes.find(([, p]) => inWall(p[0], p[1]));
  const dir = wall ? [-wall[0][0], -wall[0][1]] as [number, number] : [1, 0];
  if (placeToward(`${apt.id}-cocina`, cx, cy, dir, 1.2, 50)) kN++;
}

// Balcón: puerta-ventana del parque, desde la sala.
const win = plan(id).windows.find((w) => w.axis === "x" && w.y1 < 0.4);
if (win) {
  const mx = (win.x0 + win.x1) / 2;
  const my = (win.y0 + win.y1) / 2 + 1.7;
  shot("balcon-vidrio", mx, my, (win.x0 + win.x1) / 2, win.y0, 1.35, 46);
}

const entry = aptBuiltOf(id).find((b) => b.entry);
if (entry) {
  const l = entry.def.leaves[0];
  const mx = l.pivot[0] + entry.ux * l.len * 0.45;
  const my = l.pivot[1] + entry.uy * l.len * 0.45;
  const x = mx + entry.nx * 1.35;
  const y = my + entry.ny * 1.35;
  shot("puerta-abierta", x, y, mx, my, 1.05, 42, entry.def.id);
}

// Baranda roja: pie del tramo, para ver que apoya en la huella.
shot("escalera-emergencia-baranda", 22.5, 22.15, 23.4, 22.15, 0.9, 42);

writeFileSync("/tmp/poses-cuartos.json", JSON.stringify(poses, null, 2));
console.log("poses", poses.length, "alcobas", habN, "banos", bathN, "cocinas", kN);
console.log(poses.map((p) => p.file).join("\n"));
