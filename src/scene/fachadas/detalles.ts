/**
 * Detalles de fachada compartidos: arcos de ladrillo, esquineras, ventanas en arco, faroles,
 * luminarias, jardineras y plantas.
 */
import * as THREE from "three";
import { ENTRY, rampVisualZ, sidewalkZ } from "../../front.ts";
import { type Put, archShape, archSurround, box, extrudeZ, lifted, placed, rng } from "../core/geometry.ts";
import { EL, SOFFIT } from "../core/levels.ts";

/** Width of the toothing of the jamb quoins past the ring (alternate courses). */
const QUOIN_TOOTH = 0.045;

const BRICK_COURSE = 0.065; // tolete on edge: 6.5 cm face

const JOINT = 0.009; // mortar joint at the intrados / between courses

/**
 * Real voussoir arch: every brick of the ring is its own prism laid radially (a sardinel),
 * the joints are radial lines through the arch centre (wedge joints, constant 9 mm at the
 * intrados, wider at the extrados), constant ring width, odd count with a key brick at the
 * crown. The jambs carry on as quoins: horizontal courses of the same brick, alternate
 * courses toothed 4.5 cm into the stucco. Bricks stand 1–2 cm proud of the wall face over a
 * recessed mortar bed, each with its own UV row of the sardinel texture (one whole brick, no
 * painted joint) and a subtle per-brick tint.
 *   zWall: depth of the wall face (bricks start here), zFace: brick face (proud of the wall).
 */
function brickRing(put: Put, x0: number, x1: number, spring: number, ring: number, zWall: number, zFace: number, base = 0.02) {
  const r = (x1 - x0) / 2;
  const R = r + ring;
  const cx = (x0 + x1) / 2;
  const out = Math.sign(zFace - zWall) || -1;
  const rand = rng(Math.round(cx * 1000) ^ Math.round(spring * 977));
  // mortar bed: the whole surround (incl. teeth), 6 mm behind the brick faces
  const zMortar = zFace - out * 0.006;
  put("mortar", extrudeZ(archSurround(x0, x1, spring, ring, base), Math.min(zWall, zMortar), Math.max(zWall, zMortar), 32));
  const pos: number[] = [];
  const uvs: number[] = [];
  const col: number[] = [];
  const zMid = (zWall + zFace) / 2;
  // one prism from a 2D quad (ccw or cw) between zWall and the brick face
  const brick = (q: Array<[number, number]>, uLen: number) => {
    const row = Math.floor(rand() * 8);
    const proud = (rand() - 0.5) * 0.004; // ±2 mm face irregularity
    const zf = zFace + out * proud;
    const k = 0.9 + rand() * 0.18;
    const warm = (rand() - 0.5) * 0.08;
    const c = [k * (1 + warm), k, k * (1 - warm)];
    // texture: row `row` of the 8 bricks of sardinel_albedo, inset past its painted joints
    const v0 = 1 - (row + 1) / 8 + 0.016;
    const v1 = 1 - row / 8 - 0.016;
    const u0 = 0.02;
    const u1 = Math.min(0.98, u0 + 0.96 * Math.min(1, uLen / 0.245));
    const ctr = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const tri = (a: number[], b: number[], cc: number[], ua: number[], ub: number[], uc: number[]) => {
      // wind outward: normal must point away from the brick centre
      const n = [
        (b[1] - a[1]) * (cc[2] - a[2]) - (b[2] - a[2]) * (cc[1] - a[1]),
        (b[2] - a[2]) * (cc[0] - a[0]) - (b[0] - a[0]) * (cc[2] - a[2]),
        (b[0] - a[0]) * (cc[1] - a[1]) - (b[1] - a[1]) * (cc[0] - a[0]),
      ];
      const m = [(a[0] + b[0] + cc[0]) / 3 - ctr[0], (a[1] + b[1] + cc[1]) / 3 - ctr[1], (a[2] + b[2] + cc[2]) / 3 - zMid];
      const flip = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0;
      const vs = flip ? [a, cc, b] : [a, b, cc];
      const us = flip ? [ua, uc, ub] : [ua, ub, uc];
      for (let i = 0; i < 3; i++) {
        pos.push(...vs[i]);
        uvs.push(...us[i]);
        col.push(...c);
      }
    };
    // q[0]→q[1] runs along the brick length (u), q[1]→q[2] across it (v)
    const F = q.map(([x, y]) => [x, y, zf]);
    const B = q.map(([x, y]) => [x, y, zWall]);
    const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    tri(F[0], F[1], F[2], U[0], U[1], U[2]);
    tri(F[0], F[2], F[3], U[0], U[2], U[3]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      // sides: a thin strip of the same brick (arrises read as brick, not stucco)
      const ua = [u0, v0], ub = [u1, v0], uc = [u1, v0 + 0.02], ud = [u0, v0 + 0.02];
      tri(F[i], F[j], B[j], ua, ub, uc);
      tri(F[i], B[j], B[i], ua, uc, ud);
    }
  };
  // ring: N voussoirs over the semicircle, N odd (key brick at the crown)
  let N = Math.round((Math.PI * r) / (BRICK_COURSE + JOINT));
  if (N % 2 === 0) N += 1;
  const dA = Math.PI / N;
  const gap = JOINT / r / 2; // half joint, as an angle at the intrados
  for (let i = 0; i < N; i++) {
    const a0 = i * dA + (i === 0 ? 0 : gap);
    const a1 = (i + 1) * dA - (i === N - 1 ? 0 : gap);
    const P = (rad: number, a: number): [number, number] => [cx + rad * Math.cos(a), spring + rad * Math.sin(a)];
    brick([P(r, a0), P(R, a0), P(R, a1), P(r, a1)], ring);
  }
  // jambs: quoin courses from the spring down to the base, alternate courses toothed
  const courses = Math.max(1, Math.round((spring - base) / (BRICK_COURSE + JOINT)));
  const h = (spring - base) / courses;
  for (const side of [-1, 1]) {
    for (let k = 0; k < courses; k++) {
      const yTop = spring - k * h - (k === 0 ? JOINT / 2 : JOINT / 2);
      const yBot = spring - (k + 1) * h + (k === courses - 1 ? 0 : JOINT / 2);
      const w = ring + (k % 2 === 1 ? QUOIN_TOOTH : 0);
      const xi = cx + side * r;
      const xo = cx + side * (r + w);
      brick([[xi, yBot], [xo, yBot], [xo, yTop], [xi, yTop]], w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.userData.uvDone = true;
  g.userData.keepColor = true;
  put("voussoir", g);
}

/**
 * Recessed downlight: white disc in the soffit and a painted warm wash on the wall below it.
 * The wash is an additive card, not a dynamic light: no per-light shader cost and no
 * driver-dependent lighting (see docs/PENDIENTES.md, pantalla negra en GPU reales).
 * wall: the wall plane the light washes (z of its face) and the side it faces (-1 park/-z).
 */
function downlight(put: Put, x: number, y: number, z: number, wall?: { z: number; dir: number; axis?: "x" | "z" }) {
  const disc = new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16);
  disc.translate(x, y - 0.005, z);
  put("glow", disc);
  const w = wall ?? { z: 0, dir: -1 };
  lightCard(put, "wash", x, y - 0.05 - 0.8, w.z + w.dir * 0.012, 1.3, 1.6, w.axis ?? "z");
}

/** Additive light card on a wall: axis "z" = wall normal along z, "x" = normal along x. */
function lightCard(put: Put, kind: "wash" | "halo", u: number, yc: number, plane: number, w: number, h: number, axis: "x" | "z") {
  const g = new THREE.PlaneGeometry(w, h);
  if (axis === "x") g.rotateY(Math.PI / 2);
  g.translate(axis === "z" ? u : plane, yc, axis === "z" ? plane : u);
  g.userData.uvDone = true;
  put(kind, g);
}

/** Brick quoins on the two jamb reveals (alternating 26 / 13 cm blocks, 1.2 cm proud) and a soffit course. */
/** One quoin course on a jamb reveal; the bottom is clipped to the ramp so nothing floats above it. */
function quoinCourse(put: Put, xA: number, xB: number, h0: number, h1: number, y0: number, y1: number) {
  const xJ = Math.abs(xA - ENTRY.x0) < 0.05 || Math.abs(xB - ENTRY.x0) < 0.05 ? ENTRY.x0 : ENTRY.x1;
  const n = 6;
  const ys: number[] = [];
  const bs: number[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const b = Math.max(h0, rampVisualZ(xJ, y) + 0.002);
    if (b < h1 - 0.004) {
      ys.push(y);
      bs.push(b);
    }
  }
  if (ys.length < 2) return;
  const s = new THREE.Shape();
  s.moveTo(ys[0], bs[0]);
  for (let i = 1; i < ys.length; i++) s.lineTo(ys[i], bs[i]);
  s.lineTo(ys[ys.length - 1], h1);
  s.lineTo(ys[0], h1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.abs(xB - xA), bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(Math.max(xA, xB), 0, 0);
  put("brick", g);
}

function steppedPlanter(put: Put, x0: number, x1: number, z0: number, z1: number, flowers: boolean, dense = false) {
  const n = Math.max(1, Math.ceil((x1 - x0) / 1.3));
  for (let i = 0; i < n; i++) {
    const xa = x0 + ((x1 - x0) * i) / n;
    const xb = x0 + ((x1 - x0) * (i + 1)) / n;
    brickPlanter(lifted(put, sidewalkZ(xa)), xa, xb, z0, z1, flowers, dense);
  }
}

/** Low brick planter with a cream coping, filled with shrubs (flowering ones in front). */
function brickPlanter(put: Put, x0: number, x1: number, z0: number, z1: number, flowers: boolean, dense = false) {
  put("brick", box(x0, 0.0, z0, x1, 0.4, z1));
  put("concrete", box(x0 - 0.02, 0.4, z0 - 0.02, x1 + 0.02, 0.44, z1 + 0.02));
  put("soil", box(x0 + 0.08, 0.44, z0 + 0.08, x1 - 0.08, 0.45, z1 - 0.08));
  const n = Math.max(2, Math.round((x1 - x0) / (dense ? 0.3 : 0.42)));
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.2 + ((x1 - x0 - 0.4) * (i + 0.5)) / n;
    const z = (z0 + z1) / 2 + 0.08 * Math.sin(i * 2.1);
    shrub(put, x, z, 0.44, dense ? 0.3 : 0.27, (dense ? 0.42 : 0.5) + 0.12 * Math.abs(Math.sin(i * 1.7)), flowers && i % 2 === 0, i * 13 + Math.round(x * 10));
  }
}

/** Shrub of crossed alpha cards. */
function shrub(put: Put, x: number, z: number, y0: number, r: number, h: number, flowers: boolean, seed: number) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cards = 9;
  for (let i = 0; i < cards; i++) {
    const w = r * (1.5 + 0.6 * rnd());
    const hh = h * (0.75 + 0.35 * rnd());
    const g = new THREE.PlaneGeometry(w, hh);
    g.translate(0, hh / 2, 0);
    g.rotateX((rnd() - 0.5) * 0.5);
    g.rotateY((i / cards) * Math.PI + rnd() * 0.4);
    g.translate(x + (rnd() - 0.5) * r * 0.6, y0 - 0.03, z + (rnd() - 0.5) * r * 0.6);
    g.userData.uvDone = true;
    put(flowers && i % 3 === 0 ? "foliageFlower" : "foliage", g);
  }
}

/** Cream round bowl (render) with an areca palm of bent frond cards. */
function pottedPalm(put: Put, x: number, z: number) {
  const prof = [
    [0.0, 0.0], [0.2, 0.0], [0.28, 0.05], [0.34, 0.16], [0.36, 0.3], [0.37, 0.34], [0.33, 0.34],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const pot = new THREE.LatheGeometry(prof, 28);
  pot.translate(x, 0.04, z);
  put("matera", pot);
  put("soil", new THREE.CylinderGeometry(0.33, 0.33, 0.02, 20).translate(x, 0.35, z));
  shrub(put, x, z, 0.36, 0.25, 0.32, false, Math.round(x * 31));
  const fronds = 14;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.4 * Math.sin(i * 3.7);
    const L = 0.7 + 0.35 * Math.abs(Math.sin(i * 2.3));
    const e0 = 1.05 + 0.35 * Math.cos(i * 1.9);
    const g = new THREE.PlaneGeometry(0.3, L, 1, 8);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const lx = p.getX(k);
      const s = p.getY(k) + L / 2; // 0..L along the frond
      const th = e0 - 1.5 * (s / L) * (s / L);
      // integrate the bent spine
      let yy = 0;
      let zz = 0;
      const steps = 8;
      for (let q = 0; q < steps; q++) {
        const sq = (s * (q + 0.5)) / steps;
        const t = e0 - 1.5 * (sq / L) * (sq / L);
        yy += Math.sin(t) * (s / steps);
        zz += Math.cos(t) * (s / steps);
      }
      void th;
      p.setXYZ(k, lx * (1 - 0.4 * (s / L)), yy, zz);
    }
    g.rotateY(a);
    g.translate(x, 0.5, z);
    g.userData.uvDone = true;
    put("frond", g);
  }
  put("trunk", new THREE.CylinderGeometry(0.025, 0.035, 0.25, 6).translate(x, 0.45, z));
}

/** Arched window / door: thin dark frame, one vertical mullion, horizontal muntins. */
function archWindow(put: Put, x0: number, x1: number, spring: number, base = 0, isDoor = false) {
  const y0 = 0.05;
  const y1 = 0.09;
  const F = 0.045;
  const r = (x1 - x0) / 2 - F;
  const cx = (x0 + x1) / 2;
  put("glass", extrudeZ(archShape(x0 + 0.02, x1 - 0.02, base, spring), y0 + 0.012, y1 - 0.012, 22));
  put("frame", extrudeZ(archSurround(x0 + F, x1 - F, spring, F, base), y0, y1, 22));
  put("frame", box(x0, base, y0, x1, base + EL.windowBottom + 0.024, y1));
  put("frame", box(cx - 0.018, base, y0 + 0.005, cx + 0.018, spring + r, y1 - 0.005));
  // Rails between the four rows of AR_06 and the head bar at the spring.
  const rows = EL.windowRows as number[][];
  for (let i = 0; i < rows.length - 1; i++) put("frame", box(x0 + F, rows[i][1], y0 + 0.005, x1 - F, rows[i + 1][0], y1 - 0.005));
  put("frame", box(x0 + F, rows[rows.length - 1][1], y0 + 0.005, x1 - F, spring + 0.028, y1 - 0.005));
  if (isDoor) {
    // glazed door: lever handle at 0.90–1.13 on the meeting stile (AR_06)
    put("lamp", box(cx + 0.03, 0.9, y0 - 0.05, cx + 0.05, 1.13, y0 - 0.01));
    put("lamp", box(cx + 0.03, 1.0, y0 - 0.06, cx + 0.15, 1.025, y0 - 0.04));
  }
}

/**
 * Black coach lantern (renders): wall plate, scrolled arm, tapered four-pane body glowing
 * warm, pyramid roof with finial, drip bottom. dir = -1 sticks out towards -z (park).
 */
function wallLantern(put: Put, x: number, y: number, face: number, dir = -1, halo = 1.3) {
  const Z = (k: number) => face - dir * k; // k < 0: away from the wall
  put("lamp", box(x - 0.045, y - 0.12, Z(-0.02), x + 0.045, y + 0.16, Z(0)));
  put("lamp", box(x - 0.015, y + 0.1, Z(-0.2), x + 0.015, y + 0.13, Z(-0.02)));
  const scroll = new THREE.TorusGeometry(0.05, 0.008, 4, 12, Math.PI);
  scroll.rotateY(Math.PI / 2);
  scroll.translate(x, y + 0.06, Z(-0.08));
  put("lamp", scroll);
  const cx = Z(-0.2);
  // body: frustum (wider at the top) with corner posts, glass glowing
  const body = new THREE.CylinderGeometry(0.085, 0.065, 0.26, 4, 1, true);
  body.rotateY(Math.PI / 4);
  body.translate(x, y - 0.05, cx);
  put("glow", body);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = new THREE.CylinderGeometry(0.007, 0.007, 0.27, 4);
    post.rotateZ(dx * -0.075);
    post.rotateX(dz * 0.075);
    post.translate(x + dx * 0.054, y - 0.05, cx + dz * 0.054);
    put("lamp", post);
  }
  put("lamp", box(x - 0.07, y + 0.08, cx - 0.07, x + 0.07, y + 0.1, cx + 0.07));
  const roof = new THREE.ConeGeometry(0.11, 0.12, 4);
  roof.rotateY(Math.PI / 4);
  roof.translate(x, y + 0.16, cx);
  put("lamp", roof);
  put("lamp", new THREE.SphereGeometry(0.018, 8, 6).translate(x, y + 0.235, cx));
  const bottom = new THREE.ConeGeometry(0.06, 0.07, 4);
  bottom.rotateX(Math.PI);
  bottom.rotateY(Math.PI / 4);
  bottom.translate(x, y - 0.215, cx);
  put("lamp", bottom);
  // warm halo on the wall behind the lantern (additive card, no dynamic light)
  lightCard(put, "halo", x, y - 0.05, face + dir * 0.012, halo, 1.3, "z");
}

/** Coach lantern on any vertical face; (nx, nz) is the outward normal in plan (z = plan y). */
function lanternAt(put: Put, x: number, y: number, z: number, nx: number, nz: number) {
  wallLantern(placed(put, x, z, Math.atan2(-nx, -nz)), 0, y, 0, -1);
}

/** Soffit downlight in a covered area: disc in the ceiling and a warm pool on the floor. */
function ceilingLight(put: Put, x: number, z: number) {
  const disc = new THREE.CylinderGeometry(0.075, 0.075, 0.015, 18);
  disc.translate(x, SOFFIT - 0.008, z);
  put("glow", disc);
  const ring = new THREE.TorusGeometry(0.085, 0.008, 4, 18);
  ring.rotateX(Math.PI / 2);
  ring.translate(x, SOFFIT - 0.012, z);
  put("frame", ring);
  const pool = new THREE.PlaneGeometry(1.9, 1.9);
  pool.rotateX(-Math.PI / 2);
  pool.translate(x, 0.052, z);
  pool.userData.uvDone = true;
  put("halo", pool);
}

export { QUOIN_TOOTH, brickRing, downlight, lightCard, quoinCourse, steppedPlanter, shrub, pottedPalm, archWindow, wallLantern, lanternAt, ceilingLight };
