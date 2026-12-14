/**
 * Entorno: calles, andenes, prado y el terreno alrededor del lote.
 */
import * as THREE from "three";
import { APRON_Y0, APRON_Y1, REAR_GATES, apronWings, apronZ } from "../../rear";
import { D, REAR_STREET_PTS, W, sampleGround, streetZ } from "../../site";
import { type Put } from "../core/geometry.ts";

function buildTerrain(put: Put) {
  const x0 = -28;
  const x1 = W + 26;
  const z0 = -30;
  const z1 = D + 28;
  const step = 1.35;
  const nx = Math.ceil((x1 - x0) / step);
  const nz = Math.ceil((z1 - z0) / step);
  const positions: number[] = [];
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      positions.push(x, sampleGround(x, z), z);
    }
  }
  const indices: number[] = [];
  const idx = (ix: number, iz: number) => iz * (nx + 1) + ix;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      if (x > -6 && x < W + 6 && z > -20 && z < D + 12) continue;
      const a = idx(ix, iz);
      const b = idx(ix + 1, iz);
      const c = idx(ix + 1, iz + 1);
      const d = idx(ix, iz + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  put("grass", geo);

  // (t51/t52) vados of the three garage entrances: the sidewalk and curb are cut out there
  const vados = REAR_GATES.map((g) => {
    const [w0, w1] = apronWings(g.id);
    return [g.x0 - w0, g.x1 + w1, g.x0, g.x1] as const;
  });
  const strip = (inner: number, outer: number, yBias: number, cut = false) => {
    const xs: number[] = [];
    for (let i = 0; i <= 48; i++) xs.push(-1 + ((W + 2) * i) / 48);
    for (const [bx] of REAR_STREET_PTS) xs.push(bx);
    if (cut) for (const v of vados) xs.push(v[0], v[1]);
    xs.sort((a, b) => a - b);
    const cols = xs.length - 1;
    const pos: number[] = [];
    const ind: number[] = [];
    // Rear street profile (site.ts streetZ), not sampleGround: the side stair stands on it.
    const zAt = (x: number) => streetZ(Math.min(W, Math.max(0, x)));
    for (const x of xs) {
      pos.push(x, zAt(x) + yBias, D + inner);
      pos.push(x, zAt(x) + yBias, D + outer);
    }
    for (let i = 0; i < cols; i++) {
      const a = i * 2;
      const xm = (xs[i] + xs[i + 1]) / 2;
      if (cut && vados.some((v) => xm > v[0] && xm < v[1])) continue;
      ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return g;
  };
  put("paver", strip(0.25, 2.4, 0.03, true));
  // flush concrete curb between the sidewalk and the asphalt (no gap: the three vehicle
  // entrances are driveways over the sidewalk, t44)
  put("concrete", strip(2.39, 2.56, 0.025, true));
  // Vado (t51/t52): broom-finished concrete over the whole sidewalk depth, level against the
  // street wall across the opening (the ramp end), meeting the asphalt at the curb line; the
  // triangular wings run into the sidewalk. The street cross-fall is resolved here, never in
  // the ramp (rear.ts apronZ).
  for (const [xa, xb, gx0, gx1] of vados) {
    const xs = [xa, gx0, gx1, xb];
    for (let x = xa; x < xb; x += 0.25) xs.push(x);
    for (const [px] of REAR_STREET_PTS) if (px > xa && px < xb) xs.push(px);
    const ux = [...new Set(xs.map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b);
    const ny = 14;
    const pos: number[] = [];
    const ind: number[] = [];
    for (let j = 0; j <= ny; j++) {
      const y = APRON_Y0 + ((APRON_Y1 - APRON_Y0) * j) / ny;
      for (const x of ux) pos.push(x, apronZ(Math.min(xb - 1e-6, Math.max(xa + 1e-6, x)), y) ?? 0, y);
    }
    const n = ux.length;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i + 1 < n; i++) {
        const a = j * n + i;
        ind.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    put("vado", g);
  }
  put("asphalt", strip(2.55, 9.4, 0.02));
}

export { buildTerrain };
