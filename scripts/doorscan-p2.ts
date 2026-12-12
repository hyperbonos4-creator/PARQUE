
import data from "../src/data/torre.geometry.json" with { type: "json" };
import { plan, apartments, DWG_OF } from "../src/torre.ts";
type P = [number, number];
const LVS = ["N2","N3","N4","N5","N6","N7"] as const;
const TID: Record<string, any> = { N2: "P2", N3: "P3", N4: "P4", N5: "P5", N6: "P6", N7: "P7" };
function pip(x: number, y: number, ring: number[][]) { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins; } return ins; }
const R3 = (v: number) => Math.round(v * 1000) / 1000;
export function scanDoor(walls: number[][][], d: any) {
  const inW = (x: number, y: number) => walls.some((w) => pip(x, y, w));
  const out: any[] = [];
  for (const which of ["closed", "open"] as const) {
    const E = d[which], O = d[which === "closed" ? "open" : "closed"];
    let ux = E[0] - d.hinge[0], uy = E[1] - d.hinge[1]; const L = Math.hypot(ux, uy); ux /= L; uy /= L;
    const axis = Math.abs(ux) > 0.97 ? "x" : Math.abs(uy) > 0.97 ? "y" : null;
    if (!axis) { out.push({ which, axis: null }); continue; }
    if (axis === "x") { ux = Math.sign(ux); uy = 0; } else { uy = Math.sign(uy); ux = 0; }
    const nx = -uy, ny = ux;
    const free = (c: number) => {
      const bx = d.hinge[0] + nx * c, by = d.hinge[1] + ny * c;
      const at = (t: number) => inW(bx + ux * t, by + uy * t);
      const tm = L / 2; if (at(tm)) return null;
      let a = tm; while (a > -0.6 && !at(a - 0.005)) a -= 0.005;
      let b = tm; while (b < L + 0.6 && !at(b + 0.005)) b += 0.005;
      if (a <= -0.6 || b >= L + 0.6) return null;
      return [a, b];
    };
    const ok: number[] = [];
    for (let c = -0.25; c <= 0.2501; c += 0.005) { const f = free(c); if (f && f[1] - f[0] < 1.4 && f[1] - f[0] > 0.4) ok.push(R3(c)); }
    if (!ok.length) { out.push({ which, axis, ok: false }); continue; }
    // contiguous range closest to 0
    const runs: number[][] = []; for (const c of ok) { const r = runs[runs.length - 1]; if (r && Math.abs(c - r[1] - 0.005) < 0.002) r[1] = c; else runs.push([c, c]); }
    runs.sort((p, q) => Math.min(Math.abs(p[0]), Math.abs(p[1]), p[0] <= 0 && p[1] >= 0 ? 0 : 9) - Math.min(Math.abs(q[0]), Math.abs(q[1]), q[0] <= 0 && q[1] >= 0 ? 0 : 9));
    const [ca, cb] = runs[0];
    if (cb - ca < 0.03) { out.push({ which, axis, ok: false, thin: true }); continue; }
    const cm = (ca + cb) / 2; const f = free(cm)!;
    const toAbs = (t: number, c: number): P => [d.hinge[0] + ux * t + nx * c, d.hinge[1] + uy * t + ny * c];
    const pA = toAbs(f[0], ca), pB = toAbs(f[1], cb);
    const s0 = R3(axis === "x" ? Math.min(pA[0], pB[0]) : Math.min(pA[1], pB[1]));
    const s1 = R3(axis === "x" ? Math.max(pA[0], pB[0]) : Math.max(pA[1], pB[1]));
    const cA = axis === "x" ? pA[1] : pA[0], cB = axis === "x" ? pB[1] : pB[0];
    const c0 = R3(Math.min(cA, cB) - 0.0025), c1 = R3(Math.max(cA, cB) + 0.0025);
    const hs = axis === "x" ? d.hinge[0] : d.hinge[1];
    const hingeAt = Math.abs(hs - s0) < Math.abs(hs - s1) ? "s0" : "s1";
    const oc = axis === "x" ? O[1] : O[0];
    const swing = oc > (c0 + c1) / 2 ? 1 : -1;
    out.push({ which, axis, ok: true, c0, c1, s0, s1, w: R3(s1 - s0), hingeAt, swing, L: R3(L) });
  }
  return out;
}
const want = (process.argv[2] ?? "201,202,203,204,205,206,207,208,209,210").split(",");
const res: any = {};
for (const lv of LVS) {
  const L: any = (data as any).levels[lv];
  const walls = L.walls.filter((w: any) => !w.railing).map((w: any) => w.ring);
  const apts = apartments(TID[lv]);
  L.doors.forEach((d: any, i: number) => {
    const apt = apts.find((a) => [[0,0],[0.1,0],[-0.1,0],[0,0.1],[0,-0.1],[0.15,0.15],[-0.15,-0.15],[0.15,-0.15],[-0.15,0.15]].some(([dx,dy]) => pip(d.hinge[0]+dx, d.hinge[1]+dy, a.ring)));
    const id = apt ? apt.id.slice(1) : "--";
    if (!want.includes("2" + id)) return;
    const sc = scanDoor(walls, d);
    (res[lv] ??= []).push({ i, apt: "2" + id, block: d.block, hinge: d.hinge.map(R3), closed: d.closed.map(R3), open: d.open.map(R3), r: d.r, sc });
  });
}
console.log(JSON.stringify(res));
