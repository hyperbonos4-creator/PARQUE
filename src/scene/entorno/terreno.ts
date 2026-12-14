/**
 * Base del modelo: aceras laterales con zócalo, y las calles del frente (parque.ts)
 * y de atrás recortadas al mismo ancho. Sin terreno perimetral ni asfalto en los costados.
 */
import * as THREE from "three";
import { STREET_DROP, STREET_Y } from "../../front.ts";
import { APRON_Y0, APRON_Y1, ASPHALT_RISE, REAR_GATES, apronWings, apronZ } from "../../rear.ts";
import { BASE_X0, BASE_X1, D, REAR_STREET_DEPTH, REAR_STREET_PTS, W, streetZ } from "../../site.ts";
import { type Put, box } from "../core/geometry.ts";

const REAR_OUTER = REAR_STREET_DEPTH;
/** Side walk meets the rear sidewalk; a few millimetres short of it so the faces do not z-fight. */
const SIDE_Y1 = D + 0.24;
const CURB = 0.18;
const PAVER_T = 0.06;
const WEST_Z = -1;
/** Outer edge of the brick gutter of the front street, where the front steps end. */
const FRONT_Y0_END = STREET_Y - 0.45;
const EAST_Z = 0;

function buildTerrain(put: Put) {
  // (t51/t52) vados of the three garage entrances: the sidewalk and curb are cut out there
  const vados = REAR_GATES.map((g) => {
    const [w0, w1] = apronWings(g.id);
    return [g.x0 - w0, g.x1 + w1, g.x0, g.x1] as const;
  });

  const xsOf = (cut: boolean) => {
    const xs: number[] = [];
    const n = Math.ceil((BASE_X1 - BASE_X0) / 1.05);
    for (let i = 0; i <= n; i++) xs.push(BASE_X0 + ((BASE_X1 - BASE_X0) * i) / n);
    for (const [bx] of REAR_STREET_PTS) if (bx > BASE_X0 && bx < BASE_X1) xs.push(bx);
    if (cut) for (const v of vados) xs.push(v[0], v[1]);
    xs.sort((a, b) => a - b);
    const out: number[] = [];
    for (const x of xs) if (!out.length || x - out[out.length - 1] > 1e-4) out.push(x);
    return out;
  };

  const faceOut = (pos: number[], ind: number[], ia: number, ib: number, ic: number, inside: number[]) => {
    const A = [pos[ia * 3], pos[ia * 3 + 1], pos[ia * 3 + 2]];
    const B = [pos[ib * 3], pos[ib * 3 + 1], pos[ib * 3 + 2]];
    const C = [pos[ic * 3], pos[ic * 3 + 1], pos[ic * 3 + 2]];
    const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const mid = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
    const dot = n[0] * (mid[0] - inside[0]) + n[1] * (mid[1] - inside[1]) + n[2] * (mid[2] - inside[2]);
    if (dot >= 0) ind.push(ia, ib, ic);
    else ind.push(ia, ic, ib);
  };

  const addFace = (pos: number[], ind: number[], verts: number[][], inside: number[]) => {
    const base = pos.length / 3;
    for (const v of verts) pos.push(v[0], v[1], v[2]);
    faceOut(pos, ind, base, base + 1, base + 2, inside);
    faceOut(pos, ind, base + 1, base + 3, base + 2, inside);
  };

  const mesh = (pos: number[], ind: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (ind.length) g.setIndex(ind);
    g.computeVertexNormals();
    return g;
  };

  /** Rear-street slab following streetZ, thick enough that the cut edge never reads as a sheet. */
  const solidStrip = (inner: number, outer: number, yBias: number, thick: number, cut: boolean) => {
    const xs = xsOf(cut);
    const zTop = (x: number) => streetZ(x) + yBias;
    const pos: number[] = [];
    const ind: number[] = [];
    const cutAt = (i: number) => {
      const xm = (xs[i] + xs[i + 1]) / 2;
      return cut && vados.some((v) => xm > v[0] && xm < v[1]);
    };
    for (let i = 0; i < xs.length - 1; i++) {
      if (cutAt(i)) continue;
      const xA = xs[i];
      const xB = xs[i + 1];
      const ztA = zTop(xA);
      const ztB = zTop(xB);
      const A = {
        ti: [xA, ztA, D + inner],
        to: [xA, ztA, D + outer],
        bi: [xA, ztA - thick, D + inner],
        bo: [xA, ztA - thick, D + outer],
      };
      const B = {
        ti: [xB, ztB, D + inner],
        to: [xB, ztB, D + outer],
        bi: [xB, ztB - thick, D + inner],
        bo: [xB, ztB - thick, D + outer],
      };
      const inside = [(xA + xB) / 2, (ztA + ztB) / 2 - thick / 2, D + (inner + outer) / 2];
      addFace(pos, ind, [A.ti, A.to, B.ti, B.to], inside);
      addFace(pos, ind, [A.bi, A.bo, B.bi, B.bo], inside);
      addFace(pos, ind, [A.to, A.bo, B.to, B.bo], inside);
      addFace(pos, ind, [A.ti, A.bi, B.ti, B.bi], inside);
      if (i === 0 || cutAt(i - 1)) addFace(pos, ind, [A.ti, A.to, A.bi, A.bo], inside);
      if (i === xs.length - 2 || cutAt(i + 1)) addFace(pos, ind, [B.ti, B.to, B.bi, B.bo], inside);
    }
    return mesh(pos, ind);
  };

  /** Painted line on the rear asphalt (top face only, a centimetre above the wearing course). */
  const ribbon = (inner: number, outer: number, yBias: number, x0: number, x1: number) => {
    const n = Math.max(1, Math.ceil((x1 - x0) / 1.2));
    const xs: number[] = [];
    for (let i = 0; i <= n; i++) xs.push(x0 + ((x1 - x0) * i) / n);
    for (const [bx] of REAR_STREET_PTS) if (bx > x0 + 1e-4 && bx < x1 - 1e-4) xs.push(bx);
    xs.sort((a, b) => a - b);
    const ux: number[] = [];
    for (const x of xs) if (!ux.length || x - ux[ux.length - 1] > 1e-4) ux.push(x);
    const pos: number[] = [];
    const ind: number[] = [];
    for (const x of ux) {
      const z = streetZ(x) + yBias;
      pos.push(x, z, D + inner, x, z, D + outer);
    }
    for (let i = 0; i < ux.length - 1; i++) {
      const a = i * 2;
      ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    return mesh(pos, ind);
  };

  put("paver", solidStrip(0.25, 2.4, 0.03, 0.5, true));
  // flush concrete curb between the sidewalk and the asphalt (no gap: the three vehicle
  // entrances are driveways over the sidewalk, t44)
  put("concrete", solidStrip(2.39, 2.56, 0.025, 0.48, true));
  // Vado (t51/t52): broom-finished concrete over the whole sidewalk depth, level against the
  // street wall across the opening (the ramp end), meeting the asphalt at the curb line; the
  // triangular wings run into the sidewalk. The street cross-fall is resolved here, never in
  // the ramp (rear.ts apronZ). A solid 0.45 m keeps the driveway from reading as a sheet.
  for (const [xa, xb, gx0, gx1] of vados) {
    const xs = [xa, gx0, gx1, xb];
    for (let x = xa; x < xb; x += 0.25) xs.push(x);
    for (const [px] of REAR_STREET_PTS) if (px > xa && px < xb) xs.push(px);
    const ux = [...new Set(xs.map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b);
    const ny = 14;
    const thick = 0.45;
    const n = ux.length;
    const pos: number[] = [];
    const ind: number[] = [];
    const sample = (i: number, j: number) => {
      const x = Math.min(xb - 1e-6, Math.max(xa + 1e-6, ux[i]));
      const y = APRON_Y0 + ((APRON_Y1 - APRON_Y0) * j) / ny;
      return { x: ux[i], y, z: apronZ(x, y) ?? 0 };
    };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i + 1 < n; i++) {
        const a = sample(i, j);
        const b = sample(i + 1, j);
        const c = sample(i, j + 1);
        const d = sample(i + 1, j + 1);
        const inside = [(a.x + d.x) / 2, (a.z + d.z) / 2 - thick / 2, (a.y + c.y) / 2];
        const top = (p: { x: number; y: number; z: number }) => [p.x, p.z, p.y];
        const bot = (p: { x: number; y: number; z: number }) => [p.x, p.z - thick, p.y];
        addFace(pos, ind, [top(a), top(b), top(c), top(d)], inside);
        addFace(pos, ind, [bot(a), bot(b), bot(c), bot(d)], inside);
        if (j === 0) addFace(pos, ind, [top(a), top(b), bot(a), bot(b)], inside);
        if (j === ny - 1) addFace(pos, ind, [top(c), top(d), bot(c), bot(d)], inside);
        if (i === 0) addFace(pos, ind, [top(a), top(c), bot(a), bot(c)], inside);
        if (i === n - 2) addFace(pos, ind, [top(b), top(d), bot(b), bot(d)], inside);
      }
    }
    put("vado", mesh(pos, ind));
  }
  put("asphalt", solidStrip(2.55, REAR_OUTER - 0.18, ASPHALT_RISE, 0.55, false));
  // outer curb: the street ends flush with the side walks
  put("concrete", solidStrip(REAR_OUTER - 0.2, REAR_OUTER, ASPHALT_RISE + 0.05, 0.64, false));
  // subtle lane markings along the rear street
  const rearMid = (2.55 + (REAR_OUTER - 0.18)) / 2;
  put("lineWhite", ribbon(2.55 + 0.38, 2.55 + 0.46, ASPHALT_RISE + 0.012, BASE_X0 + 0.45, BASE_X1 - 0.45));
  put("lineWhite", ribbon(REAR_OUTER - 0.18 - 0.46, REAR_OUTER - 0.18 - 0.38, ASPHALT_RISE + 0.012, BASE_X0 + 0.45, BASE_X1 - 0.45));
  for (let x = BASE_X0 + 0.55; x < BASE_X1 - 1.7; x += 2.3) {
    put("lineWhite", ribbon(rearMid - 0.045, rearMid + 0.045, ASPHALT_RISE + 0.014, x, x + 1.15));
  }

  // Long sides: level sidewalk, a low concrete curb, and a solid skirt down to the lower grade
  // so the base never reads as a floating slab from the rear street.
  const skirt = (outerX: number, innerX: number, zTop: number, zFront: number, zRear: number) => {
    const y0 = 0.01;
    const y1 = SIDE_Y1;
    const zBot = (y: number) => zFront + ((y - y0) / (y1 - y0)) * (zRear - zFront);
    const pos: number[] = [];
    const ind: number[] = [];
    const inside = [(outerX + innerX) / 2, (zTop + (zFront + zRear) / 2) / 2, (y0 + y1) / 2];
    const OT0 = [outerX, zTop, y0];
    const IT0 = [innerX, zTop, y0];
    const OB0 = [outerX, zBot(y0), y0];
    const IB0 = [innerX, zBot(y0), y0];
    const OT1 = [outerX, zTop, y1];
    const IT1 = [innerX, zTop, y1];
    const OB1 = [outerX, zBot(y1), y1];
    const IB1 = [innerX, zBot(y1), y1];
    addFace(pos, ind, [OT0, IT0, OT1, IT1], inside);
    addFace(pos, ind, [OB0, IB0, OB1, IB1], inside);
    addFace(pos, ind, [OT0, OB0, OT1, OB1], inside);
    addFace(pos, ind, [IT0, IB0, IT1, IB1], inside);
    addFace(pos, ind, [OT0, IT0, OB0, IB0], inside);
    addFace(pos, ind, [OT1, IT1, OB1, IB1], inside);
    put("concrete", mesh(pos, ind));
  };

  const westRear = streetZ(BASE_X0) + ASPHALT_RISE - 0.7;
  const eastRear = streetZ(BASE_X1) + ASPHALT_RISE - 0.7;
  skirt(BASE_X0, 0.012, WEST_Z - PAVER_T, WEST_Z - STREET_DROP - 0.75, westRear);
  skirt(BASE_X1, W - 0.012, EAST_Z - PAVER_T, EAST_Z - STREET_DROP - 0.75, eastRear);

  // West walk at P-1, east walk at N+0.00. The curb is the outer remate; no asphalt beyond it.
  put("paver", box(BASE_X0 + CURB, WEST_Z - PAVER_T, 0.015, 0.008, WEST_Z, SIDE_Y1));
  put("concrete", box(BASE_X0, WEST_Z - PAVER_T, 0.015, BASE_X0 + CURB, WEST_Z + 0.05, SIDE_Y1));
  // (t59/t60) West side enclosure: between the west walk (N−1.00) and N1 (N+0.00) nothing closed
  // the outer face, so from the west the S1 slab edge and the basements showed through a
  // horizontal gap under the pink wall. A concrete retaining face at the building line x = 0
  // closes it from the walk base up to the N1 ground, along the whole west side.
  put("concrete", box(-0.03, -9.45, -0.02, 0.0, -0.005, D + 0.22));
  // (t59/t61) Front andén / steps: the west end of the front sidewalk slabs and steps was open
  // below, showing the void under the andén beside the west walk. Close the west end (and the
  // east end) of the andén, its steps and the brick gutter down to the base.
  put("concrete", box(BASE_X0 - 0.005, -9.45, FRONT_Y0_END, BASE_X0 + 0.03, -1.0, 0.012));
  put("concrete", box(BASE_X1 - 0.03, -9.45, FRONT_Y0_END, BASE_X1 + 0.005, 0.005, 0.012));
  put("paver", box(W - 0.008, EAST_Z - PAVER_T, 0.015, BASE_X1 - CURB, EAST_Z, SIDE_Y1));
  put("concrete", box(BASE_X1 - CURB, EAST_Z - PAVER_T, 0.015, BASE_X1, EAST_Z + 0.05, SIDE_Y1));
}

export { buildTerrain };
