import * as THREE from "three";

/**
 * (t86) Auditoría de caras coplanares (z-fighting) en node, sin navegador: graba la geometría que
 * los constructores entregan a put(), agrupa los triángulos por plano (normal + distancia, al mm) y,
 * para cada par de materiales distintos que comparten plano y sentido, mide el área de solape.
 * Un solape cuenta solo si queda a la vista: el punto 2 mm delante de la cara no está dentro de
 * ningún sólido cerrado (paridad de cruces en dos direcciones). Las caras que miran hacia abajo
 * (nunca se ven desde arriba del suelo) se ignoran.
 */
export type PutFn = (m: string, g: THREE.BufferGeometry) => void;
export type CoplanarHit = { pair: string; area: number; at: [number, number, number] };

type Tri = { m: string; p: number[][]; n: THREE.Vector3; d: number; u: THREE.Vector3; v: THREE.Vector3 };

const area2 = (q: number[][]) => q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0) / 2;

/** Sutherland–Hodgman: área y centro del solape de dos triángulos en el mismo plano. */
function overlap(sub: number[][], cl0: number[][]) {
  let out = sub;
  const cl = area2(cl0) < 0 ? [...cl0].reverse() : cl0;
  for (let i = 0; i < cl.length && out.length; i++) {
    const A = cl[i];
    const B = cl[(i + 1) % cl.length];
    const ins = (p: number[]) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) > 1e-9;
    const inp = out;
    out = [];
    for (let j = 0; j < inp.length; j++) {
      const P = inp[j];
      const Q = inp[(j + 1) % inp.length];
      if (ins(P)) out.push(P);
      if (ins(P) !== ins(Q)) {
        const dx = Q[0] - P[0];
        const dy = Q[1] - P[1];
        const den = (B[0] - A[0]) * dy - (B[1] - A[1]) * dx;
        if (Math.abs(den) > 1e-12) {
          const t = ((B[0] - A[0]) * (A[1] - P[1]) - (B[1] - A[1]) * (A[0] - P[0])) / den;
          out.push([P[0] + dx * t, P[1] + dy * t]);
        }
      }
    }
  }
  if (out.length < 3) return { ar: 0, c: [0, 0] };
  return { ar: Math.abs(area2(out)), c: [out.reduce((s, q) => s + q[0], 0) / out.length, out.reduce((s, q) => s + q[1], 0) / out.length] };
}

export function coplanarAudit(builders: Array<(put: PutFn) => void>, minArea = 0.01): CoplanarHit[] {
  const meshes: THREE.Mesh[] = [];
  const buckets = new Map<string, Tri[]>();
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const put: PutFn = (m, g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const mesh = new THREE.Mesh(g, mat);
    meshes.push(mesh);
    const pos = g.getAttribute("position");
    for (let i = 0; i + 2 < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const ar = n.length();
      if (ar < 2e-6) continue;
      n.divideScalar(ar);
      if (n.y < -0.5) continue;
      const d = n.dot(a);
      const key = n.x.toFixed(3) + "," + n.y.toFixed(3) + "," + n.z.toFixed(3) + "," + d.toFixed(3);
      const u = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0).cross(n).normalize();
      const v = new THREE.Vector3().crossVectors(n, u);
      const t: Tri = { m, n, d, u, v, p: [a, b, c].map((q) => [q.dot(u), q.dot(v)]) };
      const l = buckets.get(key);
      if (l) l.push(t);
      else buckets.set(key, [t]);
    }
  };
  for (const f of builders) f(put);
  for (const m of meshes) {
    m.updateMatrixWorld();
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  const ray = new THREE.Raycaster();
  const dirs = [new THREE.Vector3(0.31, 0.83, 0.47).normalize(), new THREE.Vector3(-0.62, 0.21, 0.75).normalize()];
  const inside = (q: THREE.Vector3) =>
    meshes.some((mesh) => {
      const bb = mesh.geometry.boundingBox!;
      if (!bb.containsPoint(q)) return false;
      return dirs.every((dir) => {
        ray.set(q, dir);
        ray.far = 1e4;
        const ds: number[] = [];
        for (const h of ray.intersectObject(mesh, false)) if (!ds.length || h.distance - ds[ds.length - 1] > 1e-6) ds.push(h.distance);
        return ds.length % 2 === 1;
      });
    });
  const found = new Map<string, CoplanarHit>();
  for (const list of buckets.values()) {
    if (list.length < 2 || new Set(list.map((t) => t.m)).size < 2) continue;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        if (list[i].m === list[j].m) continue;
        const { ar, c: cc } = overlap(list[i].p, list[j].p);
        if (ar < 1e-5) continue;
        const t = list[i];
        const w = t.u.clone().multiplyScalar(cc[0]).addScaledVector(t.v, cc[1]).addScaledVector(t.n, t.d);
        if (inside(w.clone().addScaledVector(t.n, 0.002))) continue;
        const k = [list[i].m, list[j].m].sort().join(" × ");
        const f = found.get(k);
        if (f) f.area += ar;
        else found.set(k, { pair: k, area: ar, at: [w.x, w.y, w.z] });
      }
  }
  return [...found.values()].filter((f) => f.area > minArea).sort((x, y) => y.area - x.area);
}
