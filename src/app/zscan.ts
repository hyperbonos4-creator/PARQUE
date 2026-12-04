/**
 * Z-fighting scan (t48): every opaque, visible-by-default mesh triangle in world space, bucketed
 * by plane; overlapping triangles of the same plane and depth layer are reported (scripts/zscan.mjs).
 */
import * as THREE from "three";
import { Z_LAYERS } from "./renderer.ts";

export function zscan(scene: THREE.Scene, persp: THREE.Camera, minArea: number, maxReport: number) {
  type Tri = { m: string; p: number[][]; u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3; d: number; layer: number; mat: string };
  const buckets = new Map<string, Tri[]>();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  let tris = 0;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const mat = mats[0] as THREE.MeshStandardMaterial;
    if (!mat || mat.transparent || (mat.polygonOffset && mat.polygonOffsetUnits < -1.5 && !Z_LAYERS[mesh.name.slice(mesh.name.lastIndexOf(":") + 1)]) || (mat as unknown as { visible: boolean }).visible === false || !mat.depthWrite) return;
    const layer = mat.polygonOffset ? mat.polygonOffsetUnits : 0;
    const matId = mat.uuid;
    if (mesh.name.startsWith("lift-landing") || /^(fpMarker|guides)/.test(mesh.name)) return;
    if ((mesh as unknown as { isReflector?: boolean }).isReflector) return;
    const pos = mesh.geometry.getAttribute("position");
    if (!pos) return;
    const idx = mesh.geometry.getIndex();
    const n = idx ? idx.count : pos.count;
    const name = (mesh.name || mesh.parent?.name || "?") + "|" + (mat.name || (mat.color ? "#" + mat.color.getHexString() : ""));
    const mirror = mesh.matrixWorld.determinant() < 0;
    for (let i = 0; i + 2 < n; i += 3) {
      const ia = idx ? idx.getX(i) : i;
      const ib = idx ? idx.getX(i + 1) : i + 1;
      const ic = idx ? idx.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
      nrm.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const area2 = nrm.length();
      if (area2 < 2 * minArea) continue;
      nrm.divideScalar(mirror ? -area2 : area2);
      tris++;
      const d = nrm.dot(a);
      const key = `${nrm.x.toFixed(3)},${nrm.y.toFixed(3)},${nrm.z.toFixed(3)},${d.toFixed(3)}`;
      // plane basis
      const u = Math.abs(nrm.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(nrm).normalize() : new THREE.Vector3(1, 0, 0).cross(nrm).normalize();
      const v = new THREE.Vector3().crossVectors(nrm, u);
      const p = [a, b, c].map((q) => [q.dot(u), q.dot(v)]);
      const t: Tri = { m: name, p, u, v, n: nrm.clone(), d, layer, mat: matId };
      const list = buckets.get(key);
      if (list) list.push(t);
      else buckets.set(key, [t]);
    }
  });
  const clip = (subject: number[][], clipper: number[][]) => {
    let out = subject;
    // clipper CCW orientation
    const area = (q: number[][]) => q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0) / 2;
    const cl = area(clipper) < 0 ? [...clipper].reverse() : clipper;
    for (let i = 0; i < cl.length && out.length; i++) {
      const A = cl[i];
      const B = cl[(i + 1) % cl.length];
      const inside = (p: number[]) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) > 1e-9;
      const inp = out;
      out = [];
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j];
        const Q = inp[(j + 1) % inp.length];
        const ip = inside(P);
        const iq = inside(Q);
        if (ip) out.push(P);
        if (ip !== iq) {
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
    return out.length >= 3 ? { ar: Math.abs(area(out)), c: [out.reduce((s, q) => s + q[0], 0) / out.length, out.reduce((s, q) => s + q[1], 0) / out.length] } : { ar: 0, c: [0, 0] };
  };
  // a face is buried when a point 2 mm in front of it lies inside another solid: the first
  // surface hit along the normal is a back face (seen with all materials double sided)
  const sides = new Map<THREE.Material, THREE.Side>();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) if (!sides.has(m)) { sides.set(m, m.side); m.side = THREE.DoubleSide; }
  });
  const ray = new THREE.Raycaster();
  ray.camera = persp;
  const solids: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !(o as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) solids.push(o as THREE.Mesh);
  });
  const exposed = (pnt: THREE.Vector3, n: THREE.Vector3) => {
    ray.set(pnt.clone().addScaledVector(n, 0.002), n);
    ray.far = 0.6;
    const hit = ray.intersectObjects(solids, false).find((h) => (h.object as THREE.Mesh).isMesh && h.face);
    if (!hit || !hit.face) return true;
    const fn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    return fn.dot(n) < 0;
  };
  const found: Array<{ a: string; area: number; at: number[]; n: number[] }> = [];
  let pairs = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    // 2D grid of 0.5 m in the plane
    const grid = new Map<string, number[]>();
    list.forEach((t, i) => {
      const xs = t.p.map((q) => q[0]);
      const ys = t.p.map((q) => q[1]);
      for (let gx = Math.floor(Math.min(...xs) / 0.5); gx <= Math.floor(Math.max(...xs) / 0.5); gx++)
        for (let gy = Math.floor(Math.min(...ys) / 0.5); gy <= Math.floor(Math.max(...ys) / 0.5); gy++) {
          const k = gx + "," + gy;
          const g = grid.get(k);
          if (g) g.push(i);
          else grid.set(k, [i]);
        }
    });
    const seen = new Set<string>();
    for (const g of grid.values()) {
      for (let x = 0; x < g.length; x++)
        for (let y = x + 1; y < g.length; y++) {
          const i = g[x];
          const j = g[y];
          const k = i + ":" + j;
          if (seen.has(k)) continue;
          // a different depth layer always wins; the same material shades identically
          if (list[i].layer !== list[j].layer || list[i].mat === list[j].mat) continue;
          seen.add(k);
          pairs++;
          const { ar, c } = clip(list[i].p, list[j].p);
          if (ar > minArea) {
            const t = list[i];
            const w = t.u.clone().multiplyScalar(c[0]).addScaledVector(t.v, c[1]).addScaledVector(t.n, t.d);
            if (!exposed(w, t.n)) continue;
            const key2 = [list[i].m, list[j].m].sort().join(" × ");
            const f = found.find((q) => q.a === key2);
            if (f) f.area += ar;
            else found.push({ a: key2, area: ar, at: [w.x, w.y, w.z].map((q) => +q.toFixed(2)), n: [t.n.x, t.n.y, t.n.z].map((q) => +q.toFixed(2)) });
          }
        }
    }
  }
  for (const [m, sd] of sides) m.side = sd;
  found.sort((p, q) => q.area - p.area);
  return { tris, pairs, overlaps: found.length, totalArea: +found.reduce((s, q) => s + q.area, 0).toFixed(3), top: found.slice(0, maxReport).map((q) => `${q.a}  ${q.area.toFixed(3)} m² @ (x ${q.at[0]}, h ${q.at[1]}, y ${-q.at[2]}) n ${q.n.join(",")}`) };
}
