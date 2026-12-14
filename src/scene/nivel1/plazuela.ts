/**
 * Plazuela del Nivel 1: deck, fuente, bancas, mesas, sillas, parasoles y materas.
 */
import * as THREE from "three";
import geom from "../../data/nivel1.geometry.json" with { type: "json" };
import { BENCHES, CHAIRS, CORE_STRIPS, COURT, DECK, FIELD, FOUNTAIN, INLAY, PASSAGE, PLANTERS, PORCELAIN, SQUARE_TABLE, TABLES, TABLE_STYLES, UMBRELLAS, VOID } from "../../plaza.ts";
import { type Put, box, frac, pending, placed, prism, rod, tube } from "../core/geometry.ts";
import { ceilingLight, lanternAt } from "../fachadas/detalles.ts";
import { benchStrip, gardenBed, jasmineHang } from "../garden.ts";
import { floorBand, grate, wasteChutes } from "./estructura.ts";

/** Wooden slat with the grain along its long axis (UVs by hand, random offset per slat). */
function slat(put: Put, mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, seed: number) {
  const g = box(x0, y0, z0, x1, y1, z1).toNonIndexed();
  const size = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
  const axis = size[0] >= size[1] && size[0] >= size[2] ? 0 : size[2] >= size[1] ? 2 : 1;
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  const off = frac(Math.sin(seed * 12.9898) * 43758.5453);
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const na = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2;
    const across = [0, 1, 2].find((k) => k !== axis && k !== na) ?? 0;
    uv[i * 2] = p[axis] / 1.1 + off;
    uv[i * 2 + 1] = p[across] / 0.28 + off * 3;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.uvDone = true;
  put(mat, g);
}

/** Oak slats laid side by side over a rectangle, along its long side. */
function slatTop(put: Put, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, seed: number) {
  const alongX = x1 - x0 >= z1 - z0;
  const cross = alongX ? z1 - z0 : x1 - x0;
  const n = Math.max(1, Math.round(cross / 0.072));
  const w = cross / n;
  for (let k = 0; k < n; k++) {
    const a = k * w + 0.004;
    const b = (k + 1) * w - 0.004;
    if (alongX) slat(put, "oak", x0, y0, z0 + a, x1, y1, z0 + b, seed + k);
    else slat(put, "oak", x0 + a, y0, z0, x0 + b, y1, z1, seed + k);
  }
}

/** Casters under a rolling box or pot: plate, fork and a black wheel. */
function casters(put: Put, pts: number[][], top: number) {
  for (const [x, z] of pts) {
    put("lamp", box(x - 0.025, top - 0.012, z - 0.025, x + 0.025, top, z + 0.025));
    put("lamp", box(x - 0.006, top - 0.045, z - 0.03, x + 0.006, top - 0.012, z + 0.03));
    put("lamp", new THREE.CylinderGeometry(0.03, 0.03, 0.016, 12).rotateZ(Math.PI / 2).translate(x, top - 0.045, z));
  }
}

/** Wood-clad planter on casters (photos 1 and 2): concrete corner posts and rim, oak slat sides. */
function woodPlanter(put: Put, r: { x0: number; y0: number; x1: number; y1: number }, seed: number) {
  const B = 0.075; // caster height
  const TOP = 0.54;
  const P = 0.05; // corner post
  put("castConcrete", box(r.x0 + 0.02, B, r.y0 + 0.02, r.x1 - 0.02, TOP, r.y1 - 0.02));
  for (const [cx, cz] of [[r.x0, r.y0], [r.x1 - P, r.y0], [r.x0, r.y1 - P], [r.x1 - P, r.y1 - P]]) put("castConcrete", box(cx, B, cz, cx + P, TOP, cz + P));
  put("castConcrete", box(r.x0 - 0.012, TOP, r.y0 - 0.012, r.x1 + 0.012, TOP + 0.04, r.y1 + 0.012));
  const rows = 5;
  const sh = (TOP - B - 0.06) / rows;
  for (let k = 0; k < rows; k++) {
    const y0 = B + 0.03 + k * sh + 0.006;
    const y1 = B + 0.03 + (k + 1) * sh - 0.006;
    slat(put, "oak", r.x0 + P, y0, r.y0 - 0.01, r.x1 - P, y1, r.y0 + 0.02, seed + k);
    slat(put, "oak", r.x0 + P, y0, r.y1 - 0.02, r.x1 - P, y1, r.y1 + 0.01, seed + k + 9);
    slat(put, "oak", r.x0 - 0.01, y0, r.y0 + P, r.x0 + 0.02, y1, r.y1 - P, seed + k + 17);
    slat(put, "oak", r.x1 - 0.02, y0, r.y0 + P, r.x1 + 0.01, y1, r.y1 - P, seed + k + 23);
  }
  casters(put, [[r.x0 + 0.08, r.y0 + 0.08], [r.x1 - 0.08, r.y0 + 0.08], [r.x0 + 0.08, r.y1 - 0.08], [r.x1 - 0.08, r.y1 - 0.08]], B);
  put("soil", box(r.x0 + 0.07, TOP, r.y0 + 0.07, r.x1 - 0.07, TOP + 0.03, r.y1 - 0.07));
  gardenBed(put, { x0: r.x0 + 0.11, y0: r.y0 + 0.11, x1: r.x1 - 0.11, y1: r.y1 - 0.11 }, TOP + 0.03, seed);
  // jasmine spilling over the rim at both ends of the long side
  const aX = r.x1 - r.x0 >= r.y1 - r.y0;
  const mx = (r.x0 + r.x1) / 2;
  const mz = (r.y0 + r.y1) / 2;
  const span = aX ? r.x1 - r.x0 : r.y1 - r.y0;
  for (const t of [-0.3, 0.3]) {
    if (aX) {
      jasmineHang(put, mx + t * span, r.y1, 0, 1, 0.5, TOP + 0.04, 0.34);
      jasmineHang(put, mx + t * span * 0.5, r.y0, 0, -1, 0.5, TOP + 0.04, 0.3);
    } else {
      jasmineHang(put, r.x1, mz + t * span, 1, 0, 0.5, TOP + 0.04, 0.34);
      jasmineHang(put, r.x0, mz + t * span * 0.5, -1, 0, 0.5, TOP + 0.04, 0.3);
    }
  }
}

/** Planter-bench modules (photo 2): light cast-concrete boxes on casters, oak slats wrapping the edge. */
function plantBench(put: Put, b: { x0: number; y0: number; x1: number; y1: number }, seed: number) {
  const alongX = b.x1 - b.x0 >= b.y1 - b.y0;
  const len = alongX ? b.x1 - b.x0 : b.y1 - b.y0;
  const n = Math.max(1, Math.ceil(len / 1.55));
  const gap = 0.03;
  const mod = (len - gap * (n - 1)) / n;
  const B = 0.075;
  const TOP = 0.4;
  for (let m = 0; m < n; m++) {
    const a = m * (mod + gap);
    const r = alongX ? { x0: b.x0 + a, x1: b.x0 + a + mod, y0: b.y0, y1: b.y1 } : { x0: b.x0, x1: b.x1, y0: b.y0 + a, y1: b.y0 + a + mod };
    put("castConcrete", box(r.x0, B, r.y0, r.x1, TOP, r.y1));
    // slats run across the short side over the front part only; the rear strip (against the
    // fountain / planter) is a planting bed. Front face wraps down, the back is a concrete lip.
    const L = alongX ? r.x1 - r.x0 : r.y1 - r.y0;
    const k = Math.max(2, Math.round(L / 0.075));
    const w = L / k;
    const STRIP = 0.14; // planting strip width behind the seat
    const back = 0.03 + STRIP + 0.03;
    if (alongX) {
      for (let i = 0; i < k; i++) {
        const xa = r.x0 + i * w + 0.005;
        const xb = r.x0 + (i + 1) * w - 0.005;
        slat(put, "oak", xa, TOP, r.y0 + back, xb, TOP + 0.028, r.y1 + 0.02, seed + m * 40 + i);
        slat(put, "oak", xa, TOP - 0.09, r.y1 - 0.004, xb, TOP, r.y1 + 0.02, seed + m * 40 + i + 13);
      }
      put("castConcrete", box(r.x0, TOP, r.y0, r.x1, TOP + 0.04, r.y0 + 0.03));
      put("castConcrete", box(r.x0, TOP, r.y0 + 0.03 + STRIP, r.x1, TOP + 0.04, r.y0 + back));
      put("castConcrete", box(r.x0, TOP, r.y0, r.x0 + 0.03, TOP + 0.04, r.y0 + back));
      put("castConcrete", box(r.x1 - 0.03, TOP, r.y0, r.x1, TOP + 0.04, r.y0 + back));
      put("soil", box(r.x0 + 0.03, TOP, r.y0 + 0.03, r.x1 - 0.03, TOP + 0.03, r.y0 + 0.03 + STRIP));
      benchStrip(put, r.x0 + 0.1, r.x1 - 0.1, r.y0 + 0.03, r.y0 + 0.03 + STRIP, TOP + 0.03, seed + m);
    } else throw new Error("plantBench: only benches along x are drawn in the project");
    const inset = 0.09;
    casters(put, [[r.x0 + inset, r.y0 + inset], [r.x1 - inset, r.y0 + inset], [r.x0 + inset, r.y1 - inset], [r.x1 - inset, r.y1 - inset]], B);
  }
}

/** Rattan armchair, back facing +z at angle 0: open woven wrap-around back, black hairpin legs, cream cushion. */
function rattanChair(put: Put, x: number, z: number, angle: number) {
  const p = placed(put, x, z, angle);
  const seatY = 0.42;
  // seat frame (rattan) and open weave
  p("rattan", box(-0.225, seatY - 0.03, -0.205, 0.225, seatY, -0.175));
  p("rattan", box(-0.225, seatY - 0.03, 0.175, 0.225, seatY, 0.205));
  p("rattan", box(-0.225, seatY - 0.03, -0.175, -0.195, seatY, 0.175));
  p("rattan", box(0.195, seatY - 0.03, -0.175, 0.225, seatY, 0.175));
  for (const dx of [-0.1, 0, 0.1]) p("rattan", box(dx - 0.012, seatY - 0.022, -0.175, dx + 0.012, seatY - 0.004, 0.175));
  p("cushion", box(-0.2, seatY, -0.185, 0.2, seatY + 0.055, 0.185));
  // black hairpin legs with a lower ring
  const legs: number[][][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push([[sx * 0.2, seatY - 0.03, sz * 0.17], [sx * 0.255, 0.0, sz * 0.245]]);
  for (const [a, b] of legs) rod(p, "lamp", a, b, 0.0075);
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % 4];
    rod(p, "lamp", [a[0] * 0.228, 0.2, a[1] * 0.208], [b[0] * 0.228, 0.2, b[1] * 0.208], 0.005);
  }
  // wrap-around back: bands and ribs on a half-ellipse (front-left, back centre, front-right)
  const arc = (t: number): [number, number, number] => {
    const th = Math.PI * t;
    const hh = 0.62 + 0.24 * Math.pow(Math.sin(th), 1.4);
    return [-0.235 * Math.cos(th), hh, -0.09 + 0.29 * Math.sin(th)];
  };
  const base = seatY + 0.04;
  for (const f of [0, 0.34, 0.68, 1]) {
    const pts: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const [ax, ah, az] = arc(i / 12);
      pts.push([ax, base + f * (ah - base), az]);
    }
    tube(p, "rattan", pts, f === 1 ? 0.016 : 0.01);
  }
  for (let i = 0; i <= 8; i++) {
    const [ax, ah, az] = arc(i / 8);
    rod(p, "rattan", [ax, seatY, az], [ax, ah, az], 0.0075);
  }
  // arm rests
  for (const sg of [-1, 1]) {
    const pts: number[][] = [];
    for (const [yy, zz] of [[0.64, -0.09], [0.64, -0.01], [0.64, 0.07]]) pts.push([sg * 0.235, yy, zz]);
    tube(p, "rattan", pts, 0.017, 4);
    rod(p, "rattan", [sg * 0.235, seatY, -0.09], [sg * 0.235, 0.64, -0.09], 0.01);
  }
}

/** Bistro table: walnut square top on a black round pedestal (photo 4) or round cream pedestal (photo 3). */
function bistroTable(put: Put, t: { x: number; y: number; r: number }, style: "square" | "round", seed: number) {
  if (style === "square") {
    const h = SQUARE_TABLE / 2;
    const g = box(t.x - h, 0.72, t.y - h, t.x + h, 0.75, t.y + h).toNonIndexed();
    const pos = g.getAttribute("position");
    const uv = new Float32Array(pos.count * 2);
    const off = frac(Math.sin(seed * 78.233) * 43758.5453);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / 0.9 + off;
      uv[i * 2 + 1] = pos.getZ(i) / 0.9 + off * 2 + pos.getY(i) * 4;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.userData.uvDone = true;
    put("walnut", g);
    put("lamp", new THREE.CylinderGeometry(0.032, 0.032, 0.68, 12).translate(t.x, 0.38, t.y));
    put("lamp", new THREE.CylinderGeometry(0.2, 0.22, 0.025, 28).translate(t.x, 0.0425, t.y));
    put("lamp", new THREE.CylinderGeometry(0.075, 0.032, 0.02, 12).translate(t.x, 0.71, t.y));
  } else {
    // light oak top on a cream concrete pedestal, as in photo 3
    put("oak", new THREE.CylinderGeometry(t.r, t.r, 0.035, 40).translate(t.x, 0.7325, t.y));
    put("creamConcrete", new THREE.CylinderGeometry(0.155, 0.175, 0.68, 28).translate(t.x, 0.37, t.y));
    put("creamConcrete", new THREE.CylinderGeometry(0.26, 0.28, 0.03, 32).translate(t.x, 0.045, t.y));
  }
}

/** Large cream market umbrella with a scalloped valance and a ring of warm string lights (photo 3). */
function umbrella(put: Put, x: number, z: number, R: number, pole: boolean) {
  const TOP = 2.78;
  const RIM = 2.16;
  const K = 16;
  const pos: number[] = [];
  const v = (r: number, y: number, a: number) => [x + r * Math.cos(a), y, z + r * Math.sin(a)];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  const rings = 4;
  for (let k = 0; k < K; k++) {
    const a0 = (k / K) * Math.PI * 2;
    const a1 = ((k + 1) / K) * Math.PI * 2;
    for (let i = 0; i < rings; i++) {
      const f0 = i / rings;
      const f1 = (i + 1) / rings;
      const y0 = RIM + (TOP - RIM) * (1 - Math.pow(f0, 1.6));
      const y1 = RIM + (TOP - RIM) * (1 - Math.pow(f1, 1.6));
      if (i === 0) tri(v(0, TOP, a0), v(R * f1, y1, a1), v(R * f1, y1, a0));
      else {
        tri(v(R * f0, y0, a0), v(R * f1, y1, a0), v(R * f1, y1, a1));
        tri(v(R * f0, y0, a0), v(R * f1, y1, a1), v(R * f0, y0, a1));
      }
    }
    // scalloped valance
    const M = 8;
    for (let j = 0; j < M; j++) {
      const u0 = j / M;
      const u1 = (j + 1) / M;
      const d = (u: number) => 0.17 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1)));
      const aa = a0 + (a1 - a0) * u0;
      const ab = a0 + (a1 - a0) * u1;
      tri(v(R, RIM, aa), v(R + 0.012, RIM - d(u0), aa), v(R + 0.012, RIM - d(u1), ab));
      tri(v(R, RIM, aa), v(R + 0.012, RIM - d(u1), ab), v(R, RIM, ab));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  put("canopy", g);
  // ribs under the canopy, pole, finial
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    rod(put, "poleCream", [x, TOP - 0.1, z], [x + (R - 0.05) * Math.cos(a), RIM - 0.01, z + (R - 0.05) * Math.sin(a)], 0.007);
  }
  put("poleCream", new THREE.CylinderGeometry(0.024, 0.024, TOP - 0.05, 10).translate(x, (TOP - 0.05) / 2 + 0.03, z));
  put("poleCream", new THREE.SphereGeometry(0.04, 10, 8).translate(x, TOP + 0.03, z));
  if (pole) put("castConcrete", new THREE.CylinderGeometry(0.22, 0.24, 0.07, 24).translate(x, 0.065, z));
  // warm string lights under the rim
  const bulbs = Math.round(R * 14);
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * Math.PI * 2;
    put("glow", new THREE.SphereGeometry(0.02, 6, 4).translate(x + (R - 0.08) * Math.cos(a), RIM - 0.05, z + (R - 0.08) * Math.sin(a)));
  }
}

/**
 * Plazuela of Nivel 1 (AR_02 layout, render language): cream stone floor in running bond with
 * grey-brown borders, a drainage channel under the drip line of the void, the fountain on its
 * stone ring, the deck, L bench and fountain bench, brick planters with palms, ferns and
 * flowering shrubs, café tables, lanterns on the columns, downlights in the covered gallery and
 * the passage, shop-number plates over every vitrina.
 */
function buildPlazuela(put: Put) {
  const V = VOID;
  const C = COURT;
  // Field paving.
  for (const r of [C, PASSAGE, ...CORE_STRIPS]) put("plaza", box(r.x0, 0.03, r.y0, r.x1, 0.045, r.y1));
  // Borders along the gallery walls/vitrinas and the passage sides.
  const B = PORCELAIN.border;
  floorBand(put, C.x0, C.y0, C.x1, C.y0 + B);
  floorBand(put, C.x0, C.y1 - B, C.x1, C.y1);
  floorBand(put, C.x0, C.y0, C.x0 + B, C.y1);
  floorBand(put, C.x1 - B, C.y0, C.x1, C.y1);
  floorBand(put, PASSAGE.x0, PASSAGE.y0, PASSAGE.x0 + B, C.y0);
  floorBand(put, PASSAGE.x1 - B, PASSAGE.y0, PASSAGE.x1, C.y0);
  // Commercial porcelain: no cross bands (large format, thin joints). Muted sage inlay: a 45 deg
  // diamond ring around the fountain (referencia Andrea, 3-dic-2026), flush with the field.
  {
    const o = INLAY.outer;
    const n = INLAY.outer - INLAY.width * Math.SQRT2;
    const P = (d: number, k: number) => [[INLAY.cx + d, INLAY.cy], [INLAY.cx, INLAY.cy + d], [INLAY.cx - d, INLAY.cy], [INLAY.cx, INLAY.cy - d]][k % 4];
    for (let k = 0; k < 4; k++) put("sage", prism([P(o, k), P(o, k + 1), P(n, k + 1), P(n, k)], 0.03, 0.0475));
  }
  // Drip line of the void (N2 VACIO): linear grate on the slab-edge line (not drawn on the
  // sheet, constructive detail), and the outline of the paving field (X-PISOS) as a border.
  grate(put, V.x0, V.x1, V.y0, "x");
  grate(put, V.y0, V.y1, V.x0, "y");
  grate(put, V.y0, V.y1, V.x1, "y");
  const Fd = FIELD;
  const FL = PORCELAIN.fieldLine;
  floorBand(put, Fd.x0, Fd.y0, Fd.x1, Fd.y0 + FL);
  floorBand(put, Fd.x0, Fd.y1 - FL, Fd.x1, Fd.y1);
  floorBand(put, Fd.x0, Fd.y0, Fd.x0 + FL, Fd.y1);
  floorBand(put, Fd.x1 - FL, Fd.y0, Fd.x1, Fd.y1);

  // Fountain: the three nested squares of the sheet. Basin (outer square) with cast-concrete walls
  // and a porcelain coping (restyled from laja/brick, Andrea 3-dic-2026), water in the basin; raised bowl (middle square) with its water
  // (inner square), spout.
  const F = FOUNTAIN;
  const fo = F.outerRect;
  const fb = F.bowlRect;
  const fw = F.waterRect;
  const W2 = 0.2;
  for (const [x0, y0, x1, y1] of [
    [fo.x0, fo.y0, fo.x1, fo.y0 + W2],
    [fo.x0, fo.y1 - W2, fo.x1, fo.y1],
    [fo.x0, fo.y0 + W2, fo.x0 + W2, fo.y1 - W2],
    [fo.x1 - W2, fo.y0 + W2, fo.x1, fo.y1 - W2],
  ]) {
    put("creamConcrete", box(x0, 0.03, y0, x1, 0.42, y1));
    put("plaza", box(x0 - 0.02, 0.42, y0 - 0.02, x1 + 0.02, 0.48, y1 + 0.02));
  }
  put("dark", box(fo.x0 + W2, 0.03, fo.y0 + W2, fo.x1 - W2, 0.1, fo.y1 - W2));
  put("creamConcrete", box(fb.x0, 0.1, fb.y0, fb.x1, 0.74, fb.y1));
  put("plaza", box(fb.x0 - 0.03, 0.74, fb.y0 - 0.03, fb.x1 + 0.03, 0.8, fb.y1 + 0.03));
  put("creamConcrete", box(F.cx - 0.16, 0.8, F.cy - 0.16, F.cx + 0.16, 1.05, F.cy + 0.16));
  put("plaza", box(F.cx - 0.2, 1.05, F.cy - 0.2, F.cx + 0.2, 1.09, F.cy + 0.2));
  const waterMat = new THREE.MeshPhysicalMaterial({ color: "#5d8f97", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.82 });
  // basin water: a square ring between the basin walls and the bowl
  const ringShape = new THREE.Shape([
    new THREE.Vector2(fo.x0 + W2, -(fo.y0 + W2)),
    new THREE.Vector2(fo.x1 - W2, -(fo.y0 + W2)),
    new THREE.Vector2(fo.x1 - W2, -(fo.y1 - W2)),
    new THREE.Vector2(fo.x0 + W2, -(fo.y1 - W2)),
  ]);
  ringShape.holes.push(new THREE.Path([
    new THREE.Vector2(fb.x0, -fb.y0),
    new THREE.Vector2(fb.x0, -fb.y1),
    new THREE.Vector2(fb.x1, -fb.y1),
    new THREE.Vector2(fb.x1, -fb.y0),
  ]));
  const water = new THREE.ShapeGeometry(ringShape);
  water.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(water, waterMat);
  waterMesh.name = "water";
  waterMesh.position.set(0, 0.36, 0);
  pending.push(waterMesh);
  const bowl = new THREE.PlaneGeometry(fw.x1 - fw.x0, fw.y1 - fw.y0);
  bowl.rotateX(-Math.PI / 2);
  const bowlMesh = new THREE.Mesh(bowl, waterMat);
  bowlMesh.position.set((fw.x0 + fw.x1) / 2, 0.77, (fw.y0 + fw.y1) / 2);
  pending.push(bowlMesh);
  const jet = new THREE.CylinderGeometry(0.02, 0.05, 0.55, 10);
  jet.translate(0, 0.275, 0);
  const jetMesh = new THREE.Mesh(jet, new THREE.MeshPhysicalMaterial({ color: "#e4f4f6", transparent: true, opacity: 0.5, roughness: 0.1 }));
  jetMesh.name = "jet";
  jetMesh.position.set(F.cx, 1.09, F.cy);
  pending.push(jetMesh);
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const hx = (fb.x1 - fb.x0) / 2 + 0.05;
    const hy = (fb.y1 - fb.y0) / 2 + 0.05;
    put("glow", box(F.cx + dx * hx - 0.04, 0.12, F.cy + dz * hy - 0.04, F.cx + dx * hx + 0.04, 0.14, F.cy + dz * hy + 0.04));
  }

  // Deck: oiled oak slats on a cast-concrete kerb (restyled, Andrea 3-dic-2026).
  const Dk = DECK;
  put("castConcrete", box(Dk.x0, 0.03, Dk.y0, Dk.x1, 0.1, Dk.y1));
  slatTop(put, Dk.x0 + 0.02, 0.1, Dk.y0 + 0.02, Dk.x1 - 0.02, 0.13, Dk.y1 - 0.02, 3);

  // Planter-benches (photo 2): cast-concrete modules on casters, oak slat seat wrapping the edge.
  BENCHES.forEach((b, k) => plantBench(put, b, 40 + k * 11));

  // Planters (photos 1 and 2): oak-clad concrete boxes on casters with tropical planting.
  PLANTERS.forEach((p, k) => woodPlanter(put, p, k * 3 + 1));
  // The passage stays empty (client 3-dic-2026: no pots or plants in the pasaje corridor).

  // Bistro sets (photos 3 and 4): walnut squares on black pedestals and cream round tables, with
  // rattan armchairs exactly where the sheet draws the chairs (positions unchanged).
  TABLES.forEach((tb, k) => bistroTable(put, tb, TABLE_STYLES[k] ?? "square", k + 1));
  for (const [cx, cy] of CHAIRS) {
    let best = TABLES[0];
    for (const tb of TABLES) if (Math.hypot(tb.x - cx, tb.y - cy) < Math.hypot(best.x - cx, best.y - cy)) best = tb;
    rattanChair(put, cx, cy, Math.atan2(cx - best.x, cy - best.y));
  }
  for (const u of UMBRELLAS) umbrella(put, u.x, u.y, u.r, u.pole);

  // Lanterns on the columns that face the plazuela and flanking the lift doors.
  const faceOf = (cx: number, cy: number) => {
    const c = geom.columns.find((q) => Math.abs((q[0] + q[2]) / 2 - cx) < 0.1 && Math.abs((q[1] + q[3]) / 2 - cy) < 0.1);
    return c;
  };
  for (const [cx, cy, nx, ny] of [
    [15.79, 17.76, 0, 1],
    [21.64, 17.76, 0, 1],
    [10.21, 18.06, 0, 1],
    [21.63, 24.11, -1, 0],
    [9.94, 24.33, 1, 0],
  ] as Array<[number, number, number, number]>) {
    const c = faceOf(cx, cy);
    if (!c) continue;
    const x = nx > 0 ? c[2] : nx < 0 ? c[0] : (c[0] + c[2]) / 2;
    const y = ny > 0 ? c[3] : ny < 0 ? c[1] : (c[1] + c[3]) / 2;
    lanternAt(put, x, 2.45, y, nx, ny);
  }
  for (const x of [15.95, 18.18, 20.4]) lanternAt(put, x, 2.45, 27.5, 0, -1);

  // Downlights in the covered gallery and along the passage.
  for (let y = C.y0 + 1.2; y < C.y1 - 0.5; y += 2.4) ceilingLight(put, (C.x0 + V.x0) / 2, y);
  for (let y = C.y0 + 1.2; y < C.y1 - 0.5; y += 2.4) ceilingLight(put, (V.x1 + C.x1) / 2, y);
  for (let x = C.x0 + 2.6; x < C.x1 - 1.5; x += 2.4) ceilingLight(put, x, (C.y0 + V.y0) / 2);
  for (let y = PASSAGE.y0 + 1.4; y < C.y0 - 0.6; y += 2.5) ceilingLight(put, (PASSAGE.x0 + PASSAGE.x1) / 2, y);
  for (const s of CORE_STRIPS) ceilingLight(put, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2);

  wasteChutes(put);
}

export { slat, casters, buildPlazuela };
