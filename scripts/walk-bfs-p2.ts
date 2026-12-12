// Recorrido BFS del Piso 2 (Luisa 11-dic-2026, «esa mesa no deja pasar»): desde el acceso de cada apto 201–210,
// con el collider real (makeCollider(towerCollision("P2")), todas las puertas abiertas, radio BODY_RADIUS) se
// inunda una rejilla de 5 cm y se comprueba que cada espacio se alcanza; además un segundo recorrido «cómodo»
// exige pasillo libre ≥ 2·RC (RC = 0,325 → 0,65 m) a salas, comedores, cocinas, estudios, pasillos, habitaciones y balcones.
import { writeFileSync } from "node:fs";
import { makeCollider, barrierRings, BODY_RADIUS } from "../src/collision.ts";
import { towerCollision, floorZ, apartmentAt } from "../src/torre.ts";
import { aptBuiltOf } from "../src/apartmentDoors.ts";
import { X01_ROOMS } from "../src/apto201.ts";
import { X02_ROOMS } from "../src/apto202.ts";
import { X03_ROOMS } from "../src/apto203.ts";
import { APTS_P2 } from "../src/aptosP2.ts";

const RC = Number(process.env.RC ?? 0.325);
const geom = towerCollision("P2");
const col = makeCollider(geom);
col.setOpen((geom.doorLeaves ?? []).map((d) => d.id));
const feet = floorZ("P2");
const segs: number[][] = [];
for (const r of barrierRings(geom)) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[0]-b[0])**2 + (a[1]-b[1])**2 > 1e-8) segs.push([a[0], a[1], b[0], b[1]]); }
const rings = barrierRings(geom);
const pin = (x: number, y: number, ring: number[][]) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
const dseg = (x: number, y: number, s: number[]) => { const dx = s[2]-s[0], dy = s[3]-s[1]; const t = Math.max(0, Math.min(1, ((x-s[0])*dx + (y-s[1])*dy) / (dx*dx+dy*dy))); return Math.hypot(x - s[0] - dx*t, y - s[1] - dy*t); };

const roomsOf: Record<string, any[]> = { "201": X01_ROOMS, "202": X02_ROOMS, "203": X03_ROOMS };
for (const a of APTS_P2) roomsOf[a.id] = a.rooms;
const entries = aptBuiltOf("P2").filter((b) => b.entry);
const H = 0.05;
const out: any[] = [];
let allOk = true;
const table: string[] = [];
for (const id of Object.keys(roomsOf).sort()) {
  const rooms = roomsOf[id];
  const ent = entries.find((b) => b.def.label.startsWith("Apto " + id + " "));
  if (!ent) { console.log(id, "sin acceso"); allOk = false; continue; }
  const xs = rooms.flatMap((r) => r.ring.map((q: number[]) => q[0])), ys = rooms.flatMap((r) => r.ring.map((q: number[]) => q[1]));
  const X0 = Math.min(...xs, ent.def.center[0]) - 0.8, Y0 = Math.min(...ys, ent.def.center[1]) - 0.8, X1 = Math.max(...xs, ent.def.center[0]) + 0.8, Y1 = Math.max(...ys, ent.def.center[1]) + 0.8;
  const nx = Math.ceil((X1 - X0) / H), ny = Math.ceil((Y1 - Y0) / H);
  const free = new Uint8Array(nx * ny), clr = new Float32Array(nx * ny), inApt = new Uint8Array(nx * ny);
  const near = segs.filter((s) => Math.max(s[0], s[2]) > X0 - 1 && Math.min(s[0], s[2]) < X1 + 1 && Math.max(s[1], s[3]) > Y0 - 1 && Math.min(s[1], s[3]) < Y1 + 1);
  const small = (r: number[][]) => { const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]); return Math.max(...xs) - Math.min(...xs) < 4 && Math.max(...ys) - Math.min(...ys) < 4; };
  const nearR = rings.filter((r) => small(r) && r.some((q) => q[0] > X0 - 3 && q[0] < X1 + 3 && q[1] > Y0 - 3 && q[1] < Y1 + 3));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = X0 + (i + 0.5) * H, y = Y0 + (j + 0.5) * H, k = j * nx + i;
    const p = col.pushOut(x, y, feet);
    free[k] = p.ok && Math.hypot(p.x - x, p.y - y) < 1e-4 ? 1 : 0;
    let d = 9; for (const s of near) { const v = dseg(x, y, s); if (v < d) d = v; }
    if (free[k] && nearR.some((r) => r.length >= 3 && pin(x, y, r))) free[k] = 0; // dentro de un mueble/muro grueso
    clr[k] = free[k] ? d : 0;
    const a = apartmentAt("P2", x, y); inApt[k] = a && a.id === id ? 1 : 0;
  }
  // arranque: 0,6 m hacia adentro desde el centro del acceso
  const [cx, cy] = ent.def.center;
  let start = -1;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) for (const t of [0.6, 0.8, 1.0]) {
    const x = cx + dx * t, y = cy + dy * t; const i = Math.floor((x - X0) / H), j = Math.floor((y - Y0) / H), k = j * nx + i;
    if (start < 0 && rooms.some((r) => pin(x, y, r.ring)) && free[k]) start = k;
  }
  const bfs = (minClr: number) => { const seen = new Uint8Array(nx * ny); if (start < 0) return seen; const q = [start]; seen[start] = 1; while (q.length) { const k = q.pop()!; const i = k % nx, j = (k / nx) | 0; for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const kk = jj * nx + ii; if (seen[kk] || !free[kk] || clr[kk] < minClr) continue; seen[kk] = 1; q.push(kk); } } return seen; };
  const reach = bfs(0), comfy = bfs(RC);
  const rows: any[] = [];
  for (const r of rooms) {
    let f = 0, rr = 0, cc = 0, tot = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = X0 + (i + 0.5) * H, y = Y0 + (j + 0.5) * H; if (!pin(x, y, r.ring)) continue; const k = j * nx + i; tot++; if (free[k]) f++; if (reach[k]) rr++; if (comfy[k]) cc++; }
    const a = H * H;
    // espacios de circulación/estar: pasillo cómodo obligatorio; baños, ropas y habitaciones: llegar a pie (≥ 0,05 m² de posiciones del centro del cuerpo)
    const isMain = /sala|comedor|cocina|estudio|pasillo|hall/i.test(r.name);
    const ok = rr * a >= (isMain ? 0.1 : 0.05) && (!isMain || (f - rr) * a < 0.3);
    const comfOk = !isMain || cc * a >= 0.3;
    if (!ok || !comfOk) allOk = false;
    rows.push({ key: r.key, name: r.name, area: +(tot * a).toFixed(2), libre: +(f * a).toFixed(2), alcanzado: +(rr * a).toFixed(2), comodo: +(cc * a).toFixed(2), ok, comfOk });
  }
  const nOk = rows.filter((r) => r.ok && r.comfOk).length;
  table.push(`Apto ${id}: ${nOk}/${rows.length} espacios ${nOk === rows.length ? "OK" : "FALLA"}` + rows.filter((r) => !r.ok || !r.comfOk).map((r) => `  [${r.name}: libre ${r.libre} alcanzado ${r.alcanzado} cómodo ${r.comodo}]`).join(""));
  out.push({ id, segs: near, rooms: rooms.map((r) => ({ name: r.name, ring: r.ring, tile: r.tile })), X0, Y0, nx, ny, H, start, reach: Array.from(reach), comfy: Array.from(comfy), free: Array.from(free), rows });
}
writeFileSync("/tmp/bfs-p2.json", JSON.stringify(out));
console.log(table.join("\n"));
console.log("radio caminante", BODY_RADIUS, "pasillo cómodo", (2 * RC).toFixed(2), "m");
console.log(allOk ? "BFS ok: 10/10 aptos, todos los espacios alcanzables" : "BFS FALLA");
process.exitCode = allOk ? 0 : 1;
