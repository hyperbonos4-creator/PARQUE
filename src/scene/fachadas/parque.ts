/**
 * Fachada hacia el parque: vitrinas, ingreso en arco con vestíbulo, nicho con rampa, andén.
 */
import * as THREE from "three";
import audit from "../../data/nivel1.audit.json" with { type: "json" };
import geom from "../../data/nivel1.geometry.json" with { type: "json" };
import { ANDEN_X0, ANDEN_X1, ANDEN_Y, DOOR_SHIFT, ENTRY, FACADE_X1, RAMP, RAMP_MATERIAL, RECESS_WALL_INTO, RECESS_WALL_Y1, STEP_RISER, STREET_DROP, STREET_Y, rampVertices, rampVisualZ, rampZ, recessWallBottom, sidewalkZ } from "../../front.ts";
import { SHOP_DOOR_HEAD, VITRINA_BOTTOM_RAIL, VITRINA_GLASS_BOTTOM, doorOnFront } from "../../shopDoors.ts";
import { BASE_X0, BASE_X1, FRONT_STREET_Y0 } from "../../site.ts";
import { type Put, archSurround, box, extrudeZ, lifted, pending, plinth, rng, slopedSlab, spandrel } from "../core/geometry.ts";
import { EL, PARK, SLAB, SOFFIT } from "../core/levels.ts";
import { numberPlate } from "../core/signs.ts";
import { parkBalconies } from "../../torre.ts";
import { QUOIN_TOOTH, archWindow, brickRing, downlight, pottedPalm, quoinCourse, steppedPlanter, wallLantern } from "./detalles.ts";

/** Glass shop front on a 0.15 m door-layer rectangle. Client 3-dic-2026: no masonry
 * sill; glass and a slim dark-aluminium bottom rail go down to N+0.00. Transom and
 * mullions stay; a proposed 0.90 m door cuts the glass, built by shopLeaf().
 */
function vitrina(put: Put, f: { x0: number; y0: number; x1: number; y1: number; axis: string }) {
  const along = f.axis === "x";
  const a0 = along ? f.x0 : f.y0;
  const a1 = along ? f.x1 : f.y1;
  const b0 = along ? f.y0 : f.x0;
  const b1 = along ? f.y1 : f.x1;
  const mid = (b0 + b1) / 2;
  const B = (u0: number, h0: number, v0: number, u1: number, h1: number, v1: number) =>
    along ? box(u0, h0, v0, u1, h1, v1) : box(v0, h0, u0, v1, h1, u1);
  const head = 2.95;
  const F = VITRINA_BOTTOM_RAIL;
  const T = SHOP_DOOR_HEAD; // transom / proposed-door head, unchanged
  const door = doorOnFront(f);
  const d0 = door ? (along ? door.bbox[0] : door.bbox[1]) : 0;
  const d1 = door ? (along ? door.bbox[2] : door.bbox[3]) : 0;
  const runs: Array<[number, number]> = door ? [[a0, d0], [d1, a1]] : [[a0, a1]];

  put("frame", B(a0, VITRINA_GLASS_BOTTOM, mid - 0.03, a0 + F, head, mid + 0.03));
  put("frame", B(a1 - F, VITRINA_GLASS_BOTTOM, mid - 0.03, a1, head, mid + 0.03));
  put("frame", B(a0, head - F, mid - 0.03, a1, head, mid + 0.03));
  put("stucco", B(a0, head, b0, a1, SOFFIT, b1));
  put("frame", B(a0, T - 0.02, mid - 0.03, a1, T + 0.02, mid + 0.03));

  for (const [u0, u1] of runs) {
    if (u1 - u0 < 0.04) continue;
    put("frame", B(u0, VITRINA_GLASS_BOTTOM, mid - 0.03, u1, F, mid + 0.03));
    put("glass", B(u0 + (u0 === a0 ? F : 0), F, mid - 0.008, u1 - (u1 === a1 ? F : 0), T - 0.02, mid + 0.008));
    put("glass", B(u0 + (u0 === a0 ? F : 0), T + 0.02, mid - 0.008, u1 - (u1 === a1 ? F : 0), head - F, mid + 0.008));
  }
  if (door) {
    put("frame", B(d0 - F, VITRINA_GLASS_BOTTOM, mid - 0.03, d0, T, mid + 0.03));
    put("frame", B(d1, VITRINA_GLASS_BOTTOM, mid - 0.03, d1 + F, T, mid + 0.03));
  }
  if (a1 - a0 > 1.6) {
    const u = (a0 + a1) / 2;
    if (!door || u < d0 - 0.03 || u > d1 + 0.03) put("frame", B(u - 0.02, F, mid - 0.03, u + 0.02, T, mid + 0.03));
  }
}

/**
 * Park front (y = 0) after the N1 renders (WhatsApp 1.40.57 (2), (3), (6)): smooth cream
 * stucco, shop fronts as one tall glass with a single vertical mullion to the floor (client 3-dic-2026: no sill),
 * arched windows with a soldier brick ring and a thin dark grid, the open entry
 * arch with a recessed vestibule and a solid wood arched door, laja base on the piers,
 * black coach lanterns, a white stucco strip over the shop fronts and a thin terracotta cornice
 * at the N2 floor line (the per-window balconies are in balcones.ts), low brick planters and cream bowls.
 */
function buildParkFront(put: Put) {
  const ops = geom.parkOpenings;
  const frontWalls = geom.walls.filter((w) => Math.min(...w.map((p) => p[1])) < 0.2 && Math.max(...w.map((p) => p[1])) < 1.0);
  const X0 = Math.min(...frontWalls.map((w) => Math.min(...w.map((p) => p[0]))));
  const X1 = Math.max(...frontWalls.map((w) => Math.max(...w.map((p) => p[0]))));
  const faceY = 0; // outer face of the front walls
  const RING = 0.13; // arch rings: one tolete header (12 cm + junta) on edge, radial

  for (const op of ops) {
    if (op.kind === "store") {
      put("stucco", box(op.x0, PARK.storeHead, 0, op.x1, SLAB, 0.15));
      vitrina2(put, op.x0, op.x1);
    } else {
      const spring = op.kind === "entry" ? PARK.entrySpring : PARK.windowSpring;
      put("stucco", extrudeZ(spandrel(op.x0, op.x1, spring, SLAB), 0, 0.15));
      // Soldier ring around the arch and down both jambs to the floor (AR_06: both arched
      // openings reach N+0.00; the right one is a glazed door with a handle).
      const base = op.kind === "entry" ? -0.6 : 0.0; // the entry jambs go down to the sloped andén
      brickRing(put, op.x0, op.x1, spring, RING, faceY + 0.01, faceY - 0.016, base);
      if (op.kind === "window") {
        archWindow(put, op.x0, op.x1, spring, base, op.x0 > 18);
      } else {
        entryVestibule(put, op.x0, op.x1, spring);
      }
    }
  }

  // Piers between openings: laja base to 0.90 m (render, both sides of the arched windows).
  const piers: Array<[number, number]> = [];
  let cur = X0;
  for (const op of [...ops].sort((a, b) => a.x0 - b.x0)) {
    if (op.x0 - RING - cur > 0.05) piers.push([cur, op.x0 - (op.kind === "store" ? 0 : RING)]);
    cur = op.x1 + (op.kind === "store" ? 0 : RING);
  }
  if (X1 - cur > 0.05) piers.push([cur, X1]);
  // Brick wainscot on every pier to the 1.001 m line of AR_06, thin stone coping.
  piers.forEach(([a, b]) => {
    put("brick", box(a, 0, faceY - 0.03, b, PARK.wainscot - 0.03, faceY + 0.01));
    put("concrete", box(a, PARK.wainscot - 0.03, faceY - 0.05, b, PARK.wainscot, faceY + 0.01));
  });
  // Luisa 4-dic-2026 (render fachada parque): between the head of the shop fronts / arches and
  // the N2 balconies the wall is plain WHITE stucco, not a brick band: AR_06 3.503 -> 4.001
  // (0.498 m). Above it a thin terracotta cornice on the slab edge, 4.001 -> 4.20 (AR_06),
  // with a small fillet under it; the balconies start on it.
  put("stucco", box(X0, PARK.band0, faceY - 0.006, X1, PARK.band1, faceY + 0.01));
  put("brick", box(X0 - 0.1, PARK.band1, faceY - 0.1, X1 + 0.1, SLAB, faceY));
  put("brick", box(X0 - 0.06, PARK.band1 - 0.05, faceY - 0.05, X1 + 0.06, PARK.band1, faceY));
  // N2: one small balcony per window (fachadas/balcones.ts, Piso 2 group), not one continuous
  // balcony: the renders override the continuous N2 outline of the plan (docs/torre.md).
  const BALS = parkBalconies("P2");
  const lights: Array<[number, number]> = [];
  for (const op of ops) {
    const cx = (op.x0 + op.x1) / 2;
    if (op.kind === "store") {
      lights.push([op.x0 + 0.6, faceY - 0.45], [op.x1 - 0.6, faceY - 0.45]);
    } else lights.push([cx, faceY - 0.45]);
  }
  // downlights only under the balcony soffits (Piso 2 balconies, underside at N+4.00)
  for (const [x] of lights) if (BALS.some((b) => x > b.x0 + 0.15 && x < b.x1 - 0.15)) downlight(put, x, SLAB - 0.2, faceY - 0.5);

  // Coach lanterns: either side of the entry arch, outer side of each arched window, and on
  // the narrow pier at the right of the first shop (renders (2) and (3)).
  const entry = ops.find((o) => o.kind === "entry");
  const wins = ops.filter((o) => o.kind === "window").sort((a, b) => a.x0 - b.x0);
  // Pots with palms on the narrow piers flanking the door and the vitrinas, a black lantern
  // above each pot (render frontal).
  const stx = ops.filter((o) => o.kind === "store").sort((p, q) => p.x0 - q.x0);
  const potX: number[] = [];
  // centred on the pier that is left beside the ring and its quoin teeth, so the lantern
  // (±0.08 m, roof corners) never touches the brick (render frontal: lantern on the stucco)
  const RO = RING + QUOIN_TOOTH;
  if (wins[0] && stx[0]) potX.push((wins[0].x1 + RO + stx[0].x0) / 2);
  if (stx[0] && entry) potX.push((stx[0].x1 + entry.x0 - RO) / 2);
  if (entry && stx[1]) potX.push((entry.x1 + RO + stx[1].x0) / 2);
  if (stx.length > 1 && wins[1]) potX.push((stx[stx.length - 1].x1 + wins[1].x0 - RO) / 2);
  for (const x of potX) {
    wallLantern(put, x, PARK.lantern - 0.1, faceY, -1, 0.8);
    pottedPalm(lifted(put, sidewalkZ(x - 0.37)), x, -0.5);
  }

  // Shop-number plates beside each shop front.
  const stores = ops.filter((o) => o.kind === "store").sort((a, b) => a.x0 - b.x0);
  const plateX = [
    stores[0] && wins[0] ? (wins[0].x1 + RO + stores[0].x0) / 2 : null,
    stores[1] && wins[1] ? (stores[1].x1 + wins[1].x0 - RO) / 2 : null,
  ];
  ["101", "102"].forEach((id, i) => {
    const x = plateX[i];
    if (x !== null) pending.push(numberPlate(id, x, 1.8, faceY - 0.035, 0.28)); // fits the pier beside the quoins
  });

  // Andén along the park front (architect's SketchUp, 3-dic-2026): it follows the slope of the
  // park, from P-0 (N+0.00, right) down to P-1 (N-1.00, left), with a two-step edge toward the
  // street that follows the same slope, a stucco plinth under the facade, and the ramp (below).
  buildSidewalk(put);

  // Low brick planters at the sides of the shop fronts and under the left arched window;
  // cream bowls with palms flanking the entry and the arched door (renders).
  // On the sloped andén the planters step up module by module (flat top, base on the andén).
  if (wins[0]) steppedPlanter(put, X0 + 0.15, wins[0].x1 - 0.1, -0.95, faceY - 0.05, true);
  // Right shop: low brick planter with dense shrubs right in front of the glass (render frontal).
  if (stores[1]) steppedPlanter(put, stores[1].x0 + 0.1, stores[1].x1 - 0.1, -0.8, faceY - 0.04, true, true);
}

/**
 * Park shop front as drawn on AR_06: glass from 0.028 to the 3.474 frame, head 3.503, a
 * full-width transom bar 2.273–2.330 and one centred mullion below it. Thin bronze frame.
 */
function vitrina2(put: Put, x0: number, x1: number) {
  const y = 0.075;
  const H = PARK.storeHead;
  const F = VITRINA_BOTTOM_RAIL;
  const [t0, t1] = PARK.transom;
  put("glass", box(x0 + F, F, y - 0.008, x1 - F, PARK.glassTop, y + 0.008));
  put("frame", box(x0, VITRINA_GLASS_BOTTOM, y - 0.03, x0 + F, H, y + 0.03));
  put("frame", box(x1 - F, VITRINA_GLASS_BOTTOM, y - 0.03, x1, H, y + 0.03));
  put("frame", box(x0, VITRINA_GLASS_BOTTOM, y - 0.03, x1, F, y + 0.03));
  put("frame", box(x0, PARK.glassTop, y - 0.03, x1, H, y + 0.03));
  put("frame", box(x0, t0, y - 0.03, x1, t1, y + 0.03));
  const m = (x0 + x1) / 2;
  put("frame", box(m - 0.02, F, y - 0.03, m + 0.02, t0, y + 0.03));
}

/** Recess side wall of the DWG (or the 0–0.15 facade thickness): bottom follows the ramp. */
function slopedRecessWall(put: Put, xA: number, xB: number, yA: number, yB: number) {
  const xInner = Math.abs(xA - ENTRY.x0) < Math.abs(xB - ENTRY.x0) ? xA : (Math.abs(xA - ENTRY.x1) < Math.abs(xB - ENTRY.x1) ? xA : Math.min(xA, xB));
  const bottom = (y: number) => recessWallBottom(xInner, y) - RECESS_WALL_INTO;
  const ys = yA < RAMP.y1 && yB > RAMP.y1 ? [yA, RAMP.y1, yB] : [yA, yB];
  const s = new THREE.Shape();
  s.moveTo(ys[0], bottom(ys[0]));
  for (let i = 1; i < ys.length; i++) s.lineTo(ys[i], bottom(ys[i]));
  s.lineTo(ys[ys.length - 1], SLAB);
  s.lineTo(ys[0], SLAB);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.abs(xB - xA), bevelEnabled: false });
  // shape (plan y, height) extruded along +Z; rotate so X is the wall thickness.
  g.rotateY(-Math.PI / 2);
  g.translate(Math.max(xA, xB), 0, 0);
  put("stucco", g);
}

function isRecessSideWall(ring: number[][]) {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const left = Math.abs(x1 - ENTRY.x0) < 0.02 && Math.abs(x0 - (ENTRY.x0 - 0.15)) < 0.02;
  const right = Math.abs(x0 - ENTRY.x1) < 0.02 && Math.abs(x1 - (ENTRY.x1 + 0.15)) < 0.02;
  return (left || right) && Math.abs(y0 - 0.15) < 0.02 && Math.abs(y1 - RECESS_WALL_Y1) < 0.02;
}

function entryReturns(put: Put, x0: number, x1: number, spring: number) {
  const rand = rng(4417);
  const course = 0.075;
  const proud = 0.012;
  // Courses start at the ramp (not at N+0.00, which would float above it) and go up the reveal.
  const h0 = Math.min(rampVisualZ(x0, 0), rampVisualZ(x1, 0)) - course;
  for (let i = 0, h = h0; h + course <= spring - 0.02; i++, h += course) {
    const len = i % 2 === 0 ? 0.26 : 0.13;
    const j = 0.003 * (rand() - 0.5);
    quoinCourse(put, x0, x0 + proud, h, h + course, 0, len + j);
    quoinCourse(put, x1 - proud, x1, h, h + course, 0, len - j);
  }
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - r, spring);
  s.absarc(cx, spring, r, Math.PI, 0, true);
  s.lineTo(cx + r - proud, spring);
  s.absarc(cx, spring, r - proud, 0, Math.PI, false);
  s.lineTo(cx - r, spring);
  put("brick", extrudeZ(s, 0.0, 0.26, 32));
}

/**
 * Entry arch: recessed vestibule that holds the ramp (SketchUp 3-dic-2026: the ramp is inside the arch, from
 * the facade plane to the DWG door line y = 1.75) and at the
 * door line the double door of the DWG (blocks *U801/*U800) as the render draws it: two
 * wood leaves with glass that meet in the middle and fill the whole arch with their arched
 * heads. No centre post, no transom and no fanlight: with both leaves open the opening is
 * completely clear (user, 3-dic). The 0.115 m "centre post" of the blocks is read as the two
 * meeting stiles. Hinges at the drawn jambs (x 16.646 / 18.774), swing 90° inward. Low wood
 * panel 0.294–0.702 and glass 0.840–2.155 as on AR_06; plain wood arched head above the glass.
 * Closed by default; main.ts opens them as you approach.
 */
function entryVestibule(put: Put, x0: number, x1: number, spring: number) {
  const cx = (x0 + x1) / 2;
  const back = RAMP.y1; // frame face of the door: where the ramp ends at N+0.00
  const S = DOOR_SHIFT;
  const dl = audit.doors.filter((d) => d.bbox[1] < 3 && d.bbox[3] < 3).sort((p, q) => p.bbox[0] - q.bbox[0]);
  const [L, Rr] = dl;
  // Recess: the ramp (buildSidewalk) fills it from the facade plane to the door line. Under the
  // side walls the stucco goes down to the ramp; the DWG walls (y 0.15–2.90) are extended to the
  // door frame, in stucco like the rest of the front (client: close the recess with side walls).
  put("plaza", box(x0 + 0.05, 0.045, back - 0.02, x1 - 0.05, 0.046, back + 0.17)); // threshold, flush with the floor finish
  // Side walls: stucco from the facade plane to the end of the DWG walls, bottom following the
  // sloped ramp (no floating strip, no baseboard, no horizontal shelf at N+0.00).
  put("stucco", extrudeZ(spandrel(x0, x1, spring, SOFFIT), back, back + 0.15));
  // Brick returns of the arch (quoins) on the jamb reveals, sitting on the ramp, and a brick course on the soffit.
  entryReturns(put, x0, x1, spring);
  const r = (x1 - x0) / 2;
  // side jambs only (the middle element of the blocks is not built: no post)
  for (const d of dl) for (const j of d.jambs) if (Math.abs((j[0] + j[2]) / 2 - cx) > 0.2) put("woodDark", box(j[0], 0.0, j[1] + S, j[2], spring, j[3] + S));
  // arched wood casing round the opening on the vestibule face of the inner wall
  put("woodDark", extrudeZ(archSurround(x0, x1, spring, 0.06, 0.0), back - 0.02, back + 0.005, 32));
  // leaves (hinge at the jamb, closed along the door line, meeting at the axis)
  const legs: Array<[string, (typeof dl)[number], number]> = [["leafL", L, 1], ["leafR", Rr, -1]];
  const rr = r - 0.012; // 12 mm clearance under the arch
  for (const [name, d, k] of legs) {
    const o = d.leafOpen; // drawn open: thin rectangle along +y
    const hx = (o[0] + o[2]) / 2;
    const len = Math.abs(cx - hx) - 0.004;
    const T = (o[2] - o[0]) / 2;
    // height of the arch above the leaf at distance u from the hinge
    const head = (u: number) => spring + Math.sqrt(Math.max(0, rr * rr - (hx + k * u - cx) ** 2));
    const X = (a: number, b: number) => [Math.min(k * a, k * b), Math.max(k * a, k * b)] as const;
    const P = (mat: string, a: number, y0: number, b: number, y1: number, dd = T) => {
      const [u0, u1] = X(a, b);
      put(`${name}:${mat}`, box(u0, y0, -dd, u1, y1, dd));
    };
    // planar piece between y0 and the arch (or yTop), from u=a to u=b, thickness ±dd
    const arched = (mat: string, a: number, b: number, y0: number, inset: number, dd = T) => {
      const s = new THREE.Shape();
      s.moveTo(k * a, y0);
      s.lineTo(k * b, y0);
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const u = b + ((a - b) * i) / n;
        s.lineTo(k * u, head(u) - inset);
      }
      s.lineTo(k * a, y0);
      put(`${name}:${mat}`, extrudeZ(s, -dd, dd, 24));
    };
    const [p0, p1] = EL.doorPanelLow;
    const [g0, g1] = EL.doorGlass;
    const SW = 0.12; // stile width
    P("wood", 0, 0.02, SW, head(SW) - 0.001); // hinge stile up to the arch
    P("wood", len - SW, 0.02, len, head(len - SW) - 0.001); // meeting stile
    P("wood", SW, 0.02, len - SW, p0); // bottom rail
    P("woodDark", SW + 0.04, p0, len - SW - 0.04, p1, T * 0.6); // low panel
    P("wood", SW, p1, len - SW, g0); // lock rail
    P("glass", SW, g0, len - SW, g1, 0.008);
    P("wood", SW, g1, len - SW, g1 + 0.12); // rail over the glass
    // arched head: plain wood panel with a wood edge band following the arch
    arched("wood", SW, len - SW, g1 + 0.12, 0.0);
    arched("woodDark", SW + 0.05, len - SW - 0.05, g1 + 0.17, 0.07, T * 0.6);
    P("lamp", len - 0.17, 1.0, len - 0.14, 1.25, T + 0.03); // pull handle
  }
  put("lamp", box(cx - 0.12, SOFFIT - 0.05, back * 0.5 - 0.1, cx + 0.12, SOFFIT, back * 0.5 + 0.1));
  put("glow", box(cx - 0.09, SOFFIT - 0.09, back * 0.5 - 0.07, cx + 0.09, SOFFIT - 0.05, back * 0.5 + 0.07));
}

/**
 * Ramp top, inside the arch recess: warped ruled surface (z = andén * (1 - t)) from the facade plane
 * (flush with the andén) to the door line (floor finish level). Same material and UV mapping (world
 * x/z box projection) as the interior floor, so the porcelain joints continue; no reflection on it.
 */
function rampSurface(put: Put) {
  const pos: number[] = [];
  const inset = 0.012; // tuck under the stucco so the diagonal has no gap or ledge
  for (const v of rampVertices()) {
    const x = v[0] <= (RAMP.x0 + RAMP.x1) / 2 ? v[0] - inset : v[0] + inset;
    pos.push(x, v[1], v[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  put(RAMP_MATERIAL, g);
  // Solid fill under the whole ramp, down to RAMP_FILL_BOTTOM; under it the S1 ceiling has a
  // drop (parkingScene.ts) so the fill does not hang into the basement.
  put("concrete", box(RAMP.x0 - 0.02, RAMP_FILL_BOTTOM, RAMP.y0, RAMP.x1 + 0.02, rampZ(RAMP.x0, RAMP.y0) - 0.012, RAMP.y1));
}

/** Bottom of the solid fill under the entrance ramp (parking ceiling side). */
export const RAMP_FILL_BOTTOM = -0.62;

/** Andén, two steps, street, plinth, ramp and curbs of the park front. */
export function buildSidewalk(put: Put) {
  // andén (paving) and the two risers (concrete) of the edge toward the street.
  // The east return continues to the outer edge of the side walk so the base is one rectangle.
  slopedSlab(put, "andenTile", ANDEN_X0, ANDEN_X1, ANDEN_Y, 0, 0, 0.35);
  slopedSlab(put, "andenTile", ANDEN_X1, BASE_X1, ANDEN_Y, 0, 0, 0.35);
  slopedSlab(put, "andenTile", ANDEN_X0, ANDEN_X1, STREET_Y, ANDEN_Y, STEP_RISER, 0.35);
  slopedSlab(put, "andenTile", ANDEN_X1, BASE_X1, STREET_Y, ANDEN_Y, STEP_RISER, 0.35);
  slopedSlab(put, "concrete", ANDEN_X0, ANDEN_X1, ANDEN_Y - 0.03, ANDEN_Y, 0, STEP_RISER);
  slopedSlab(put, "concrete", ANDEN_X1, BASE_X1, ANDEN_Y - 0.03, ANDEN_Y, 0, STEP_RISER);
  slopedSlab(put, "concrete", ANDEN_X0, ANDEN_X1, STREET_Y - 0.03, STREET_Y, STEP_RISER, STEP_RISER);
  slopedSlab(put, "concrete", ANDEN_X1, BASE_X1, STREET_Y - 0.03, STREET_Y, STEP_RISER, STEP_RISER);
  // street: cut to the side walks, same depth as the rear street, with a concrete outer curb
  const yAsphalt0 = FRONT_STREET_Y0 + 0.18;
  const yAsphalt1 = STREET_Y - 0.45;
  slopedSlab(put, "concrete", BASE_X0, BASE_X1, FRONT_STREET_Y0, FRONT_STREET_Y0 + 0.2, STREET_DROP, 0.64, 0.05);
  // (t63) Calle 21 en adoquín de concreto claro, como el parque real de Cocorná (antes asfalto
  // negro con rayas blancas). Misma losa y misma pendiente; solo un eje discontinuo blanco
  // desgastado. Sus prolongaciones y el resto del entorno: entorno/parqueCocorna.ts.
  slopedSlab(put, "pkAdoquin", BASE_X0, BASE_X1, yAsphalt0, yAsphalt1, STREET_DROP, 0.55);
  slopedSlab(put, "brick", BASE_X0, BASE_X1, STREET_Y - 0.45, STREET_Y - 0.03, STREET_DROP, 0.5, 0.004);
  const yLane = (yAsphalt0 + yAsphalt1) / 2;
  for (let x = BASE_X0 + 0.55; x < BASE_X1 - 1.7; x += 3.2) {
    slopedSlab(put, "pkLinea", x, x + 1.4, yLane - 0.05, yLane + 0.05, STREET_DROP, 0.012, 0.008);
  }
  // plinth (stucco) under the facade and as the retaining face west of it; open at the arch
  // (t64) bottom buried 0.30 m into the andén slab (it stopped a few cm over the andén west of
  // Local 101 and the basement showed through the slit)
  plinth(put, "stucco", 0, ENTRY.x0, -0.05, 0, 0.3);
  plinth(put, "stucco", ENTRY.x1, FACADE_X1, -0.05, 0, 0.3);
  // (t64) retaining faces closing the basements from the park: under the facade line (behind
  // the plinth) and at the outer edge of the Calle 21 slab, from the base up into the slabs, so
  // no basement column shows under the andén, the steps or the street from any outside angle
  slopedSlab(put, "concrete", BASE_X0 + 0.01, BASE_X1 - 0.01, -0.2, -0.06, 0, 1.3, -0.3);
  put("concrete", box(BASE_X0, -9.45, -0.2, BASE_X1, -2.4, -0.06));
  slopedSlab(put, "concrete", BASE_X0, BASE_X1, FRONT_STREET_Y0, FRONT_STREET_Y0 + 0.15, STREET_DROP, 1.3, -0.5);
  put("concrete", box(BASE_X0, -9.45, FRONT_STREET_Y0, BASE_X1, -2.9, FRONT_STREET_Y0 + 0.15));
  // ramp to the entrance
  rampSurface(put);
}

export { vitrina, buildParkFront, slopedRecessWall, isRecessSideWall };
