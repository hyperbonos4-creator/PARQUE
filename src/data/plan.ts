/**
 * Nivel 1 — Edificio Parque, Cocorná.
 *
 * Horizontal sizes are the clear interior of each local. Area = width × depth,
 * equal to the figure written on PLANTA ARQUITECTÓNICA NIVEL 1.
 * Vertical sizes are the levels on the fachada drawings:
 *   N+0.00 suelo, N+4.20 losa, N−3.00 / N−6.00 / N−9.00 umbrales S1 S2 S3.
 *
 * The DWG JSON and the PDFs were not mounted in this workspace (the paths in
 * the brief were absent). The plan figure, the written areas and the facade
 * levels are the sources used here. See README.
 *
 * Axes (plan, metres):
 *   +X  toward the high end of the posterior street (right side of the sheet)
 *   +Y  toward the posterior / sloping street (top of the sheet)
 *   origin at the inner corner, park side, low end
 * Three.js: X = plan X, Y = up, Z = plan Y.
 */

export const WT = 0.15;
export const EXT = 0.28;

export const AREAS = {
  "101": 90.08,
  "102": 90.07,
  "103": 19.56,
  "104": 35.09,
  "105": 20.42,
  "106": 15.73,
  "107": 16.22,
  "108": 17.75,
  "109": 18.04,
  "110": 33.51,
  "111": 26.0,
  "112": 33.99,
  "113": 36.26,
  "114": 36.51,
  "115": 33.87,
  "116": 28.25,
  "117": 28.76,
  "118": 28.47,
} as const;

export type RoomId = keyof typeof AREAS;

export interface Rect {
  id: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Room extends Rect {
  id: RoomId;
  area: number;
  /** Faces the park storefront. */
  park?: boolean;
  /** Agropecuaria, as labeled. */
  agro?: boolean;
}

export interface Opening {
  /** Distance from the wall start to the opening centre. */
  at: number;
  width: number;
  z0: number;
  z1: number;
  kind: "rect" | "arch" | "garage";
  passable?: boolean;
  /** Rolling-door id, for the posterior retaining wall. */
  gate?: "S1" | "S2" | "S3";
}

export interface Wall {
  id: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  thickness: number;
  z0: number;
  z1: number;
  role: "park" | "posterior" | "end" | "court" | "inner";
  openings: Opening[];
}

const WU = 7.05;
const WR = 4.4;
const GAP = 3.25;
const PASSAGE = 3.85;

const d114 = AREAS["114"] / WU;
const w112 = AREAS["112"] / d114;
const w110 = AREAS["110"] / d114;

/** Inner east face. */
export const X1 = WU + w112 + w110 + WR + GAP + 2 * WT;
/** Inner north face. Computed after the west stack is known. */
const wShop = (X1 - PASSAGE) / 2;

const d101 = AREAS["101"] / wShop;
const d102 = AREAS["102"] / wShop;
const d103 = AREAS["103"] / WU;
const d104 = AREAS["104"] / wShop;
const d115 = AREAS["115"] / WU;
const d116 = AREAS["116"] / WU;
const d117 = AREAS["117"] / WU;
const d118 = AREAS["118"] / WU;

// Depths plus the six party walls in the west stack (101|103|118|117|116|115|114).
const westUpper =
  d114 + d115 + d116 + d117 + d118 + d103 + d101 + 6 * WT;

export const Y1 = westUpper;

export const LEVEL = {
  n0: 0,
  soffit: 3.86,
  slab: 4.2,
  s1: -3,
  s2: -6,
  s3: -9,
  /** Head of the tall S3 opening, as drawn (not “corrected”). */
  s3Head: -3.5,
  westStreet: -0.86,
  doorHead: 2.7,
  storeHead: 3.15,
  archCrown: 3.62,
};

function room(id: RoomId, x0: number, y0: number, w: number, h: number, extra: Partial<Room> = {}): Room {
  return { id, area: AREAS[id], x0, y0, x1: x0 + w, y1: y0 + h, ...extra };
}

function buildRooms(): Room[] {
  const y101 = 0;
  const y103 = d101 + WT;
  const y118 = y103 + d103 + WT;
  const y117 = y118 + d118 + WT;
  const y116 = y117 + d117 + WT;
  const y115 = y116 + d116 + WT;
  const y114 = y115 + d115 + WT;

  const x112 = WU + WT;
  const x110 = x112 + w112 + WT;
  const xGap0 = x110 + w110;
  const x109 = xGap0 + GAP;
  const x102 = wShop + PASSAGE;

  const y113 = y114 - WT - AREAS["113"] / w112;
  const y111 = y114 - WT - AREAS["111"] / w110;

  const y102 = 0;
  const y104 = d102 + WT;

  const y109 = Y1 - AREAS["109"] / WR;
  const y108 = y109 - WT - AREAS["108"] / WR;
  const y107 = y108 - WT - AREAS["107"] / WR;
  const y106 = y107 - WT - AREAS["106"] / WR;
  const y105 = y106 - WT - AREAS["105"] / WR;

  return [
    room("101", 0, y101, wShop, d101, { park: true, agro: true }),
    room("103", 0, y103, WU, d103),
    room("118", 0, y118, WU, d118),
    room("117", 0, y117, WU, d117),
    room("116", 0, y116, WU, d116),
    room("115", 0, y115, WU, d115),
    room("114", 0, y114, WU, d114),
    room("112", x112, y114, w112, d114),
    room("113", x112, y113, w112, AREAS["113"] / w112),
    room("110", x110, y114, w110, d114),
    room("111", x110, y111, w110, AREAS["111"] / w110),
    room("109", x109, y109, WR, AREAS["109"] / WR),
    room("108", x109, y108, WR, AREAS["108"] / WR),
    room("107", x109, y107, WR, AREAS["107"] / WR),
    room("106", x109, y106, WR, AREAS["106"] / WR),
    room("105", x109, y105, WR, AREAS["105"] / WR),
    room("104", x102, y104, wShop, d104),
    room("102", x102, y102, wShop, d102, { park: true, agro: true }),
  ];
}

export const rooms: Room[] = buildRooms();

export function roomById(id: RoomId): Room {
  const found = rooms.find((r) => r.id === id);
  if (!found) throw new Error(id);
  return found;
}

/** Rear pedestrian gap, clear, between 110 and 109. */
export const rearGap = {
  x0: roomById("110").x1,
  x1: roomById("109").x0,
  y0: roomById("114").y0,
  y1: Y1,
};

export const passage = {
  x0: roomById("101").x1,
  x1: roomById("102").x0,
  y0: 0,
  y1: roomById("104").y1,
};

/** Solid footprints that are not labeled locales. */
export const cores: Rect[] = (() => {
  const r113 = roomById("113");
  const core: Rect = {
    id: "nucleo",
    x0: 8.7,
    y0: r113.y0 - WT - 4.7,
    x1: 16.15,
    y1: r113.y0 - WT,
  };
  const r106 = roomById("106");
  const banos: Rect = {
    id: "banos",
    x0: r106.x0 - WT - 3.55,
    y0: r106.y0,
    x1: r106.x0 - WT,
    y1: r106.y0 + 3.35,
  };
  const tecnico: Rect = {
    id: "tecnico",
    x0: banos.x0,
    y0: banos.y1 + WT,
    x1: banos.x1,
    y1: banos.y1 + WT + 2.15,
  };
  const r105 = roomById("105");
  const stair: Rect = {
    id: "escalera-este",
    x0: r105.x0 - WT - 3.15,
    y0: r105.y0 + 0.05,
    x1: r105.x0 - WT,
    y1: r105.y1 - 0.05,
  };
  return [core, banos, tecnico, stair];
})();

export function coreById(id: string): Rect {
  const found = cores.find((c) => c.id === id);
  if (!found) throw new Error(id);
  return found;
}

/** Street elevation on the posterior facade. Linear from N−9 at x=0 to N+0 at x=X1. */
export function streetZ(x: number): number {
  const t = Math.min(1, Math.max(0, x / X1));
  return -9 * (1 - t);
}

export function gateX(sill: number): number {
  return X1 * (1 - -sill / 9);
}

export const gates = {
  S1: { x: gateX(-3), sill: -3, head: -0.35, width: 3.25, ramp: true },
  S2: { x: gateX(-6), sill: -6, head: -3.35, width: 3.15, ramp: false },
  S3: { x: 2.05, sill: -9, head: -3.5, width: 3.7, ramp: false },
} as const;

const SOFFIT = LEVEL.soffit;
const SLAB = LEVEL.slab;

function wall(
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  z0: number,
  z1: number,
  role: Wall["role"],
  openings: Opening[] = [],
): Wall {
  return { id, x0, y0, x1, y1, thickness, z0, z1, role, openings };
}

function overlaps(a0: number, a1: number, b0: number, b1: number): number {
  return Math.min(a1, b1) - Math.max(a0, b0);
}

/** Interior and courtyard walls from room edges. Exterior shell is separate. */
function partitionWalls(): Wall[] {
  const solids: Rect[] = [...rooms, ...cores];
  const out: Wall[] = [];
  let n = 0;

  const consider = (a: Rect) => {
    const edges: Array<{ horiz: boolean; fixed: number; u0: number; u1: number; outward: number }> = [
      { horiz: true, fixed: a.y0, u0: a.x0, u1: a.x1, outward: -1 },
      { horiz: true, fixed: a.y1, u0: a.x0, u1: a.x1, outward: 1 },
      { horiz: false, fixed: a.x0, u0: a.y0, u1: a.y1, outward: -1 },
      { horiz: false, fixed: a.x1, u0: a.y0, u1: a.y1, outward: 1 },
    ];
    for (const e of edges) {
      // On the outer shell — the facade wall owns this edge.
      if (e.horiz && Math.abs(e.fixed - 0) < 1e-6 && e.outward < 0) continue;
      if (e.horiz && Math.abs(e.fixed - Y1) < 1e-6 && e.outward > 0) continue;
      if (!e.horiz && Math.abs(e.fixed - 0) < 1e-6 && e.outward < 0) continue;
      if (!e.horiz && Math.abs(e.fixed - X1) < 1e-6 && e.outward > 0) continue;

      // Split this edge where a neighbour already provides the wall (lower id wins).
      type Seg = { u0: number; u1: number };
      let free: Seg[] = [{ u0: e.u0, u1: e.u1 }];
      for (const b of solids) {
        if (b === a) continue;
        if (e.horiz) {
          const touch =
            (e.outward > 0 && Math.abs(b.y0 - (e.fixed + WT)) < 0.02) ||
            (e.outward < 0 && Math.abs(b.y1 - (e.fixed - WT)) < 0.02);
          if (!touch) continue;
          const lo = Math.max(e.u0, b.x0);
          const hi = Math.min(e.u1, b.x1);
          if (hi - lo < 0.2) continue;
          // Neighbour with a smaller id owns the shared wall.
          if (b.id < a.id) {
            free = subtract(free, lo, hi);
          }
        } else {
          const touch =
            (e.outward > 0 && Math.abs(b.x0 - (e.fixed + WT)) < 0.02) ||
            (e.outward < 0 && Math.abs(b.x1 - (e.fixed - WT)) < 0.02);
          if (!touch) continue;
          const lo = Math.max(e.u0, b.y0);
          const hi = Math.min(e.u1, b.y1);
          if (hi - lo < 0.2) continue;
          if (b.id < a.id) free = subtract(free, lo, hi);
        }
      }

      for (const seg of free) {
        if (seg.u1 - seg.u0 < 0.35) continue;
        const mid = e.fixed + (e.outward * WT) / 2;
        const shared = solids.some((b) => {
          if (b === a) return false;
          if (e.horiz) {
            const ok =
              (e.outward > 0 && Math.abs(b.y0 - (e.fixed + WT)) < 0.02) ||
              (e.outward < 0 && Math.abs(b.y1 - (e.fixed - WT)) < 0.02);
            return ok && overlaps(seg.u0, seg.u1, b.x0, b.x1) > 0.3;
          }
          const ok =
            (e.outward > 0 && Math.abs(b.x0 - (e.fixed + WT)) < 0.02) ||
            (e.outward < 0 && Math.abs(b.x1 - (e.fixed - WT)) < 0.02);
          return ok && overlaps(seg.u0, seg.u1, b.y0, b.y1) > 0.3;
        });
        const len = seg.u1 - seg.u0;
        const openings: Opening[] = openingsForEdge(a, e, len, shared);
        // Door between the east stair hall and the court is the stair opening itself.
        if (e.horiz) {
          out.push(
            wall(
              `p${n++}`,
              seg.u0,
              mid,
              seg.u1,
              mid,
              WT,
              0,
              shared ? SOFFIT : SLAB,
              shared ? "inner" : "court",
              openings,
            ),
          );
        } else {
          out.push(
            wall(
              `p${n++}`,
              mid,
              seg.u0,
              mid,
              seg.u1,
              WT,
              0,
              shared ? SOFFIT : SLAB,
              shared ? "inner" : "court",
              openings,
            ),
          );
        }
      }
    }
  };

  for (const s of solids) consider(s);
  return out;
}

function openingsForEdge(
  a: Rect,
  e: { horiz: boolean; outward: number },
  len: number,
  shared: boolean,
): Opening[] {
  if (shared || len < 1.6) return [];
  const door = (at: number, width: number, z1 = 2.65): Opening => ({
    at,
    width,
    z0: 0,
    z1,
    kind: "rect",
    passable: true,
  });
  if (a.id === "nucleo") {
    // Lobby and stair open toward the plazoleta (south). Other faces stay solid.
    if (e.horiz && e.outward < 0) {
      return [door(len * 0.28, 1.35, 2.85), door(len * 0.72, 2.35, 2.85)];
    }
    return [];
  }
  if (a.id === "banos") {
    if (!e.horiz && e.outward < 0) return [door(len * 0.32, 0.86, 2.2), door(len * 0.7, 0.86, 2.2)];
    return [];
  }
  if (a.id === "tecnico") {
    if (e.horiz && e.outward < 0) return [door(len / 2, 0.9, 2.2)];
    return [];
  }
  if (a.id === "escalera-este") {
    if (!e.horiz && e.outward < 0) return [door(len / 2, Math.min(1.6, len - 0.5), 2.8)];
    return [];
  }
  if (len > 2.05) {
    const width = Math.min(2.15, len - 0.7);
    const openings: Opening[] = [door(len / 2, width)];
    if (len > 6.2) {
      openings.push({ at: len * 0.78, width: 1.35, z0: 0.9, z1: 2.45, kind: "rect" });
    }
    return openings;
  }
  return [];
}

function subtract(segs: { u0: number; u1: number }[], lo: number, hi: number) {
  const next: { u0: number; u1: number }[] = [];
  for (const s of segs) {
    if (hi <= s.u0 || lo >= s.u1) {
      next.push(s);
      continue;
    }
    if (lo > s.u0) next.push({ u0: s.u0, u1: lo });
    if (hi < s.u1) next.push({ u0: hi, u1: s.u1 });
  }
  return next;
}

function facadeWalls(): Wall[] {
  const x0 = -EXT / 2;
  const x1 = X1 + EXT / 2;
  const y0 = -EXT / 2;
  const y1 = Y1 + EXT / 2;

  const parkOpenings: Opening[] = [];
  const r101 = roomById("101");
  const r102 = roomById("102");
  // dist along the south wall from its west end (x0)
  const at = (x: number) => x - x0;
  // 101: side arch + storefront.  Passage: open arch.  102: mirror.
  parkOpenings.push({
    at: at(r101.x0 + 1.55),
    width: 2.05,
    z0: 0.02,
    z1: 3.35,
    kind: "arch",
  });
  parkOpenings.push({
    at: at((r101.x0 + 2.85 + r101.x1) / 2),
    width: r101.x1 - r101.x0 - 3.7,
    z0: 0.02,
    z1: LEVEL.storeHead,
    kind: "rect",
  });
  parkOpenings.push({
    at: at((passage.x0 + passage.x1) / 2),
    width: 2.7,
    z0: 0,
    z1: 3.55,
    kind: "arch",
    passable: true,
  });
  parkOpenings.push({
    at: at((r102.x0 + r102.x1 - 2.85) / 2),
    width: r102.x1 - r102.x0 - 3.7,
    z0: 0.02,
    z1: LEVEL.storeHead,
    kind: "rect",
  });
  parkOpenings.push({
    at: at(r102.x1 - 1.55),
    width: 2.05,
    z0: 0.02,
    z1: 3.35,
    kind: "arch",
  });

  // Five posterior bays. The bay over the rear gap is shifted onto that gap
  // so the peatonal acceso is a full arch; the other four share the rest.
  const postOpenings: Opening[] = posteriorArches(x0, x1);

  postOpenings.push({
    at: at(gates.S1.x),
    width: gates.S1.width,
    z0: gates.S1.sill,
    z1: gates.S1.head,
    kind: "garage",
    gate: "S1",
  });
  postOpenings.push({
    at: at(gates.S2.x),
    width: gates.S2.width,
    z0: gates.S2.sill,
    z1: gates.S2.head,
    kind: "garage",
    gate: "S2",
  });
  postOpenings.push({
    at: at(gates.S3.x),
    width: gates.S3.width,
    z0: gates.S3.sill,
    z1: gates.S3.head,
    kind: "garage",
    gate: "S3",
  });

  const endWest = endWindows(true);
  const endEast = endWindows(false);

  return [
    wall("fachada-parque", x0, y0, x1, y0, EXT, -0.55, SLAB, "park", parkOpenings),
    wall("fachada-posterior", x0, y1, x1, y1, EXT, -9.35, SLAB, "posterior", postOpenings),
    wall("fachada-oeste", x0, y0, x0, y1, EXT, -1.35, SLAB, "end", endWest),
    wall("fachada-este", x1, y0, x1, y1, EXT, -0.45, SLAB, "end", endEast),
  ];

  function endWindows(west: boolean): Opening[] {
    const length = y1 - y0;
    const opens: Opening[] = [];
    const ids: RoomId[] = west
      ? ["101", "103", "118", "117", "116", "115", "114"]
      : ["102", "104", "105", "106", "107", "108", "109"];
    for (const id of ids) {
      const r = roomById(id);
      const span = r.y1 - r.y0;
      if (span < 2.4) continue;
      const centre = (r.y0 + r.y1) / 2 - y0;
      const width = span > 6 ? 2.4 : 1.5;
      opens.push({ at: centre, width, z0: 0.85, z1: 2.55, kind: "rect" });
      if (span > 6) {
        opens.push({
          at: centre - 2.15,
          width: 1.5,
          z0: 0.85,
          z1: 2.55,
          kind: "rect",
        });
      }
    }
    // Keep openings inside the wall.
    return opens.filter((o) => o.at - o.width / 2 > 0.3 && o.at + o.width / 2 < length - 0.3);
  }
}

/** Five arches along the posterior wall. One is centred on the rear gap. */
function posteriorArches(x0: number, x1: number): Opening[] {
  const length = x1 - x0;
  const gap0 = rearGap.x0 - x0;
  const gap1 = rearGap.x1 - x0;
  const entrance = {
    c: (gap0 + gap1) / 2,
    w: Math.min(3.35, gap1 - gap0 - 0.12),
  };
  const openingW = 3.45;
  const left = entrance.c - entrance.w / 2;
  const right = length - (entrance.c + entrance.w / 2);
  // Three equal arches and four piers to the left of the entrance; one arch and two piers to the right.
  const pierL = (left - 3 * openingW) / 4;
  const pierR = (right - openingW) / 2;
  const pier = (start: number, count: number, pierW: number, openW: number) => {
    const list: { c: number; w: number }[] = [];
    let x = start;
    for (let i = 0; i < count; i++) {
      x += pierW;
      list.push({ c: x + openW / 2, w: openW });
      x += openW;
    }
    return list;
  };
  const leftOpens = pier(0, 3, Math.max(0.42, pierL), openingW);
  const rightOpens = pier(entrance.c + entrance.w / 2, 1, Math.max(0.42, pierR), openingW);
  const all = [...leftOpens, { c: entrance.c, w: entrance.w }, ...rightOpens];
  return all.map((o, i) => ({
    at: o.c,
    width: o.w,
    z0: 0.02,
    z1: LEVEL.archCrown,
    kind: "arch" as const,
    passable: i === 3,
  }));
}

export const walls: Wall[] = [...facadeWalls(), ...partitionWalls()];

/** Roof rectangles: every solid plus the two covered passages. Courtyard stays open. */
export function roofRects(): Rect[] {
  return [
    ...rooms,
    ...cores,
    {
      id: "pasaje",
      x0: passage.x0,
      y0: 0,
      x1: passage.x1,
      y1: passage.y1,
    },
    {
      id: "acceso-posterior",
      x0: rearGap.x0,
      y0: rearGap.y0,
      x1: rearGap.x1,
      y1: rearGap.y1,
    },
  ];
}

export function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  return a.x0 < b.x1 - pad && a.x1 > b.x0 + pad && a.y0 < b.y1 - pad && a.y1 > b.y0 + pad;
}

export interface PlanIssue {
  level: "error" | "warn";
  message: string;
}

export function auditPlan(): PlanIssue[] {
  const issues: PlanIssue[] = [];
  for (const r of rooms) {
    const got = (r.x1 - r.x0) * (r.y1 - r.y0);
    const err = Math.abs(got - r.area);
    if (err > 0.02) {
      issues.push({
        level: "error",
        message: `${r.id} area ${got.toFixed(3)} ≠ ${r.area.toFixed(2)} (Δ ${err.toFixed(3)} m²)`,
      });
    }
    if (r.y1 > Y1 + 0.02 || r.x1 > X1 + 0.02 || r.x0 < -0.01 || r.y0 < -0.01) {
      issues.push({ level: "error", message: `${r.id} sticks out of the shell` });
    }
  }
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      if (rectsOverlap(rooms[i], rooms[j], 0.02)) {
        issues.push({ level: "error", message: `${rooms[i].id} overlaps ${rooms[j].id}` });
      }
    }
  }
  for (const c of cores) {
    for (const r of rooms) {
      if (rectsOverlap(c, r, 0.02)) {
        issues.push({ level: "error", message: `${c.id} overlaps local ${r.id}` });
      }
    }
  }
  for (let i = 0; i < cores.length; i++) {
    for (let j = i + 1; j < cores.length; j++) {
      if (rectsOverlap(cores[i], cores[j], 0.02)) {
        issues.push({ level: "error", message: `${cores[i].id} overlaps ${cores[j].id}` });
      }
    }
  }
  const ids = new Set(rooms.map((r) => r.id));
  for (const id of Object.keys(AREAS)) {
    if (!ids.has(id as RoomId)) issues.push({ level: "error", message: `missing ${id}` });
  }
  // Rear gap should be a real passage.
  if (rearGap.x1 - rearGap.x0 < 2.4) {
    issues.push({ level: "warn", message: "rear gap narrower than 2.4 m" });
  }
  // Sills must sit on the linear profile, except S3 which is pinned to the low end.
  const z1 = streetZ(gates.S1.x);
  const z2 = streetZ(gates.S2.x);
  if (Math.abs(z1 - gates.S1.sill) > 0.02) issues.push({ level: "error", message: `S1 street ${z1}` });
  if (Math.abs(z2 - gates.S2.sill) > 0.02) issues.push({ level: "error", message: `S2 street ${z2}` });
  if (Math.abs(streetZ(0) + 9) > 0.02 || Math.abs(streetZ(X1)) > 0.02) {
    issues.push({ level: "error", message: "slope ends are not N−9 and N+0" });
  }
  return issues;
}

export const PLAN_SUMMARY = {
  X1,
  Y1,
  WU,
  WR,
  wShop,
  passage: PASSAGE,
  gap: GAP,
  grade: 9 / X1,
};
