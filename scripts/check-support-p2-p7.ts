// Apoyo vertical de muebles y accesorios, aptos 201–710.
// minZ (eje vertical de three) contra floorZ; contacto con muro o con la superficie de abajo.
import { buildInteriors } from "../src/scene/torre/interiores.ts";
import { buildShowroom201 } from "../src/scene/torre/showroom201.ts";
import { buildShowroom202 } from "../src/scene/torre/showroom202.ts";
import { buildShowroom203_207 } from "../src/scene/torre/showroom203_207.ts";
import { buildShowroom208_210 } from "../src/scene/torre/showroom208_210.ts";
import { buildShowroomN6Front } from "../src/scene/torre/showroomN6Front.ts";
import { ceilingZ, floorZ, plan } from "../src/torre.ts";
import type { TowerId } from "../src/vertical.ts";

type Box = { name: string; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number };
type Seg = { x0: number; y0: number; x1: number; y1: number };

const SKIP = /woodFloor|bathTile|tile|aptCeiling|aptPaint|oak$|stucco|concrete|glazing|frame|blackMatte$/;

function wallsOf(id: TowerId): Seg[] {
  const out: Seg[] = [];
  for (const w of plan(id).walls) {
    if (w.railing) continue;
    const r = w.ring;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) continue;
      out.push({ x0: a[0], y0: a[1], x1: b[0], y1: b[1] });
    }
  }
  return out;
}
function distRectSeg(x0: number, y0: number, x1: number, y1: number, s: Seg) {
  const pts: Array<[number, number]> = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [(x0 + x1) / 2, (y0 + y1) / 2]];
  let best = 9;
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
  const l2 = dx * dx + dy * dy || 1;
  for (const [px, py] of pts) {
    let t = ((px - s.x0) * dx + (py - s.y0) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(px - (s.x0 + dx * t), py - (s.y0 + dy * t)));
  }
  return best;
}

const floors: TowerId[] = ["P2", "P3", "P4", "P5", "P6", "P7"];
const problems: string[] = [];
let checked = 0;

for (const id of floors) {
  const parts: Box[] = [];
  const put = (name: string, g: { computeBoundingBox: () => void; boundingBox: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } | null }) => {
    if (!g?.computeBoundingBox || SKIP.test(name) || /Door|apt-\d/.test(name)) return;
    g.computeBoundingBox();
    const b = g.boundingBox;
    if (!b) return;
    const box: Box = { name, x0: b.min.x, y0: b.min.z, z0: b.min.y, x1: b.max.x, y1: b.max.z, z1: b.max.y };
    if (box.x1 - box.x0 < 0.004 && box.y1 - box.y0 < 0.004) return;
    parts.push(box);
  };
  buildInteriors(put, id);
  buildShowroom201(put, id);
  buildShowroom202(put, id);
  buildShowroom203_207(put, id);
  buildShowroom208_210(put, id);
  if (id === "P6" || id === "P7") buildShowroomN6Front(put, id);

  const parent = parts.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const unite = (a: number, b: number) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
  const slab = (p: Box) => p.z1 - p.z0 < 0.03 && (p.x1 - p.x0) * (p.y1 - p.y0) > 0.8;
  const cell = 0.6;
  const grid = new Map<string, number[]>();
  const key = (i: number, j: number) => i + "," + j;
  parts.forEach((p, n) => {
    const i0 = Math.floor(p.x0 / cell), i1 = Math.floor(p.x1 / cell);
    const j0 = Math.floor(p.y0 / cell), j1 = Math.floor(p.y1 / cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j);
      const arr = grid.get(k);
      if (arr) arr.push(n); else grid.set(k, [n]);
    }
  });
  const seenPair = new Set<string>();
  for (const arr of grid.values()) {
    for (let a = 0; a < arr.length; a++) for (let b = a + 1; b < arr.length; b++) {
      const i = arr[a], j = arr[b];
      const pk = i < j ? i + ":" + j : j + ":" + i;
      if (seenPair.has(pk)) continue;
      seenPair.add(pk);
      const A = parts[i], B = parts[j];
      if (slab(A) || slab(B)) continue;
      if (A.x0 > B.x1 + 0.01 || B.x0 > A.x1 + 0.01 || A.y0 > B.y1 + 0.01 || B.y0 > A.y1 + 0.01) continue;
      const gap = A.z1 < B.z0 ? B.z0 - A.z1 : B.z1 < A.z0 ? A.z0 - B.z1 : 0;
      if (gap < 0.03) unite(i, j);
    }
  }
  const groups = new Map<number, number[]>();
  parts.forEach((_, i) => {
    const r = find(i);
    const g = groups.get(r);
    if (g) g.push(i); else groups.set(r, [i]);
  });
  const clusters = [...groups.values()].map((ix) => {
    const b = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9, names: new Set<string>() };
    for (const i of ix) {
      const p = parts[i];
      b.x0 = Math.min(b.x0, p.x0); b.y0 = Math.min(b.y0, p.y0); b.z0 = Math.min(b.z0, p.z0);
      b.x1 = Math.max(b.x1, p.x1); b.y1 = Math.max(b.y1, p.y1); b.z1 = Math.max(b.z1, p.z1);
      b.names.add(p.name.split("@").pop() ?? p.name);
    }
    return b;
  }).filter((b) => (b.x1 - b.x0) * (b.y1 - b.y0) > 0.012 && b.z1 - b.z0 > 0.04);
  const fz = floorZ(id);
  const cz = ceilingZ(id);
  const segs = wallsOf(id);
  const wallDist = (b: { x0: number; y0: number; x1: number; y1: number }) => {
    let d = 9;
    for (const s of segs) {
      if (Math.max(s.x0, s.x1) < b.x0 - 0.4 || Math.min(s.x0, s.x1) > b.x1 + 0.4) continue;
      if (Math.max(s.y0, s.y1) < b.y0 - 0.4 || Math.min(s.y0, s.y1) > b.y1 + 0.4) continue;
      d = Math.min(d, distRectSeg(b.x0, b.y0, b.x1, b.y1, s));
    }
    return d;
  };
  for (const b of clusters) {
    checked++;
    const rel = b.z0 - fz;
    const onFloor = rel <= 0.02 && rel >= -0.02;
    const onCeil = b.z1 >= cz - 0.06;
    const onWall = wallDist(b) < 0.08;
    const onSurface = clusters.some((o) => o !== b && b.z0 - o.z1 >= -0.01 && b.z0 - o.z1 <= 0.025 && b.x0 < o.x1 - 0.02 && b.x1 > o.x0 + 0.02 && b.y0 < o.y1 - 0.02 && b.y1 > o.y0 + 0.02);
    if (onFloor || onCeil || onWall || onSurface) continue;
    const names = [...b.names].slice(0, 6).join(",");
    problems.push(`${id} +${rel.toFixed(3)} muro ${wallDist(b).toFixed(2)}  ${b.x0.toFixed(2)},${b.y0.toFixed(2)}–${b.x1.toFixed(2)},${b.y1.toFixed(2)} z ${b.z0.toFixed(2)}–${b.z1.toFixed(2)}  ${names}`);
  }
}
console.log("grupos", checked);
console.log(problems.length ? problems.join("\n") : "apoyo ok");
if (problems.length) process.exitCode = 1;
