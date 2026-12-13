/**
 * Vertical circulation of the sótanos and Nivel 1 (pure, no three.js; scripts/verify.ts runs it):
 *  - the two U stairs of AR_02 / DWG (E_piso1a2 / E_tipica blocks, same position on every level):
 *      "core" west of the lifts  -> escalera común (plazoleta -> S1 -> S2 -> S3),
 *      "east" by the baños entry -> escalera de emergencia (same levels);
 *    16 risers of 3.00 / 16 = 0.1875 per storey: flight A (door side, y0..divider) rises east
 *    over the 8 nosings, landing at the far wall, flight B back west to the next floor;
 *  - the two lift cars (DWG car blocks A$C67B314FF, doors north onto the corridor) stopping at
 *    S3, S2, S1 and Nivel 1 (floors 2–7 are out of scope: buttons shown, disabled);
 *  - the walker: one step function over N1, the basements, the stair wells and the cars.
 */
import n1 from "./data/nivel1.audit.json" with { type: "json" };

/** Residential floors of the tower (AR_03-AR_05: Niveles 2-7, 10 apartamentos each). */
export type TowerId = "P2" | "P3" | "P4" | "P5" | "P6" | "P7";
export type FloorId = "S3" | "S2" | "S1" | "N1" | TowerId;
export const TOWER_IDS: TowerId[] = ["P2", "P3", "P4", "P5", "P6", "P7"];
export const isTower = (l: string): l is TowerId => l.length === 2 && l[0] === "P";
export const FLOORS: Array<{ id: FloorId; z: number; label: string; name: string }> = [
  { id: "S3", z: -9, label: "S3", name: "Sótano 3" },
  { id: "S2", z: -6, label: "S2", name: "Sótano 2" },
  { id: "S1", z: -3, label: "S1", name: "Sótano 1" },
  { id: "N1", z: 0, label: "1", name: "Nivel 1 · Plazoleta" },
  // sections AA'/BB'/CC' (FC_COTAS): 4.20 for Nivel 1, 3.30 for each floor of apartments
  { id: "P2", z: 4.2, label: "2", name: "Piso 2" },
  { id: "P3", z: 7.5, label: "3", name: "Piso 3" },
  { id: "P4", z: 10.8, label: "4", name: "Piso 4" },
  { id: "P5", z: 14.1, label: "5", name: "Piso 5" },
  { id: "P6", z: 17.4, label: "6", name: "Piso 6" },
  { id: "P7", z: 20.7, label: "7", name: "Piso 7" },
];
export const FLOOR_Z: Record<FloorId, number> = Object.fromEntries(FLOORS.map((f) => [f.id, f.z])) as Record<FloorId, number>;
/** Roof slab (N. CUBIERTA +24.00). */
export const ROOF_Z = 24.0;
/** Riser of the basement storeys (3.00 / 16); the tower storeys use riserOf(). */
export const RISER = 3.0 / 16;
export const RISERS_PER_STOREY = 16;
/**
 * Storeys the two stairs run: S3->S2->S1->N1 (3.00), N1->P2 (4.20) and P2->...->P7 (3.30). The
 * basement and tower storeys are the U stair of the plans with 16 risers (0.1875, 0.20625).
 * N1 -> Piso 2: 23 risers of 4.20 / 23 = 0.1826 (architect, 4-dic-2026). Sección BB' draws them
 * in four stacked flights (6, 6, 7, 4), but in the 2.40 x 4.15 m well that leaves only ~1.85 m
 * under the flight above and 1.69 m under the Piso 2 slab (Luisa 4-dic-2026: "me pego con las
 * escaleras"). Rebuilt as ONE U turn in the same well and core walls: flight 1 up the door side
 * (11 treads of 0.227), landing at the far wall (n7, N+2.19), flight 2 back (10 treads of 0.21) ending
 * exactly on n0, onto the Piso 2 floor. Nothing runs over a flight lower than 2.10 m (scripts/verify.ts).
 */
export const STOREYS: Array<{ base: number; h: number }> = FLOORS.slice(0, -1).map((f, i) => ({ base: f.z, h: FLOORS[i + 1].z - f.z }));
export const N1_P2_RISERS = 23;
export const riserOf = (base: number) => {
  const h = STOREYS.find((s) => Math.abs(s.base - base) < 1e-6)?.h ?? 3.0;
  return Math.abs(base) < 1e-6 ? h / N1_P2_RISERS : h / RISERS_PER_STOREY;
};
/**
 * N1 -> Piso 2, treads (Luisa 11-dic-2026, "la de 11 inicial no cuadra"): 23 risers = 11 treads + landing
 * riser + 10 treads + the riser up to the Piso 2 floor. Flight 2 now ENDS EXACTLY ON n0, the foot of the
 * 8-tread flights from Piso 2 up (before: 11 treads of 0.25 overshot n0 by 0.65 m, with its own post and an
 * L-shaped slab opening). The well (x0..x1 = 4.10 m, landing 1.00 m kept) leaves 2.50 m for flight 1 from
 * the first riser (0.6 m in front of the door) to the mid landing, and 2.10 m for flight 2 (n0..n7):
 * 21 treads in 4.60 m → 0.227 m (flight 1) and 0.210 m (flight 2).
 */
export const N1_P2_FLIGHT1 = 11;
export const N1_P2_FLIGHT2 = 10;
/** First riser of flight 1 (door side; the N1 floor of lane A runs up to it). */
export const n1p2Start = (c: { n7: number }) => c.n7 - 2.5;
/** Tread depth of flight 1 / flight 2 (the mid landing stays at n7, like every other storey). */
export const n1p2Tread1 = (c: { n7: number }) => (c.n7 - n1p2Start(c)) / N1_P2_FLIGHT1;
export const n1p2Tread2 = (c: { n7: number; n0: number }) => (c.n7 - c.n0) / N1_P2_FLIGHT2;
/** Top riser of flight 2: the Piso 2 floor covers both lanes from n0, like every other floor. */
export const n1p2Top = (c: { n0: number }) => c.n0;
/** Minimum clear height over every tread nosing and landing (Luisa 4-dic-2026). */
export const HEADROOM_MIN = 2.1;
/** Height of stair and landing guard rails (Luisa 4-dic-2026: ≥ 1.05 m, balusters ≤ 0.10 m). */
export const GUARD_H = 1.05;
export const GUARD_GAP = 0.1;
/**
 * N1 -> Piso 2 pieces: plan x range, lane A (y < yd, door side) / B / both, k = risers above N1.
 */
export function n1p2Pieces(c: { n0: number; n7: number; x1: number }): Array<{ x0: number; x1: number; lane: "A" | "B" | "AB"; k: number }> {
  const T1 = n1p2Tread1(c);
  const T2 = n1p2Tread2(c);
  const s = n1p2Start(c);
  const out: Array<{ x0: number; x1: number; lane: "A" | "B" | "AB"; k: number }> = [];
  for (let k = 1; k <= N1_P2_FLIGHT1; k++) out.push({ x0: s + (k - 1) * T1, x1: s + k * T1, lane: "A", k });
  out.push({ x0: c.n7, x1: c.x1, lane: "AB", k: N1_P2_FLIGHT1 + 1 });
  for (let i = 1; i <= N1_P2_FLIGHT2; i++) out.push({ x0: c.n7 - i * T2, x1: c.n7 - (i - 1) * T2, lane: "B", k: N1_P2_FLIGHT1 + 1 + i });
  return out;
}
/** Highest floor the stairs reach (the flight to the roof is closed off). */
export const TOP_FLOOR_Z = FLOORS[FLOORS.length - 1].z;

/** Floor of a height (feet): the storey whose floor is at or just below it (1.6 m tolerance). */
export function levelOfHeight(h: number): FloorId {
  for (let i = FLOORS.length - 1; i > 0; i--) if (h > FLOORS[i].z - 1.6) return FLOORS[i].id;
  return "S3";
}

export interface StairCore {
  id: "core" | "east";
  kind: "normal" | "emergency";
  name: string;
  /** inner faces of the well: door wall x0, far wall x1, south y0, north y1 */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** first and last nosing of the flights (7 treads of 0.30 between them) */
  n0: number;
  n7: number;
  /** line between flight A (y0..yd) and flight B (yd..y1) */
  yd: number;
  /** door opening in the x0 wall (leaf of the DWG door block): N1 *U805, basements *U833 */
  gapN1: [number, number];
  gapB: [number, number];
  /** door opening on the tower floors (DWG N2-N7 door block, hinge at the north end) */
  gapT: [number, number];
  /**
   * Piso 2 door (Luisa 4-dic-2026): the N2 door (lane B side, swinging into the well) stood in the
   * way of the N1 -> Piso 2 arrival; on Piso 2 it is mirrored to the lane A side, as at N1, its
   * leaf folded flat against the corridor face of the door wall (src/torre.ts plan("P2")).
   */
  gapP2: [number, number];
  doorId: Record<FloorId, string>;
}

const st = n1.stairs;
export const STAIR_CORES: StairCore[] = [
  {
    id: "core",
    kind: "normal",
    name: "Escalera común",
    x0: 11.651,
    x1: 15.801,
    y0: 27.729,
    y1: 30.129,
    n0: st.core.nosings[0],
    n7: st.core.nosings[7],
    yd: 28.929,
    gapN1: [27.779, 28.679],
    gapB: [27.729, 28.729],
    gapT: [29.179, 30.129],
    gapP2: [27.729, 28.679],
    doorId: { N1: "fire-1", S1: "S1-fire-1", S2: "S2-fire-1", S3: "S3-fire-1", P2: "", P3: "", P4: "", P5: "", P6: "", P7: "" },
  },
  {
    id: "east",
    kind: "emergency",
    name: "Escalera de emergencia",
    x0: 21.156,
    x1: 25.256,
    y0: 21.459,
    y1: 23.859,
    n0: st.east.nosings[0],
    n7: st.east.nosings[7],
    yd: 22.659,
    gapN1: [21.509, 22.409],
    gapB: [21.459, 22.459],
    gapT: [22.909, 23.859],
    gapP2: [21.459, 22.409],
    doorId: { N1: "fire-2", S1: "S1-fire-2", S2: "S2-fire-2", S3: "S3-fire-2", P2: "P2-fire-2", P3: "P3-fire-2", P4: "P4-fire-2", P5: "P5-fire-2", P6: "P6-fire-2", P7: "P7-fire-2" },
  },
];

export const coreAt = (x: number, y: number, m = 0) => STAIR_CORES.find((c) => x > c.x0 - m && x < c.x1 + m && y > c.y0 - m && y < c.y1 + m) ?? null;


/** Every walkable stair / landing height at (x, y) inside a core. */
export function stairSurfaces(c: StairCore, x: number, y: number): number[] {
  const T = (c.n7 - c.n0) / 7;
  const bandA = y < c.yd;
  const out: number[] = [];
  const R0 = riserOf(0);
  if (x <= c.n0) {
    // floor landings at the door side: lane A on every floor (lane B too, except S3); N1 lane A up
    // to the first riser of N1 -> Piso 2, Piso 2 lane B from its top riser
    for (const f of FLOORS) {
      if (f.id === "N1") {
        if (!bandA || x <= n1p2Start(c)) out.push(f.z);
      } else if (f.id === "P2") {
        if (bandA || x <= n1p2Top(c)) out.push(f.z);
      } else if (bandA || f.z > -9) out.push(f.z);
    }
  }
  for (const pc of n1p2Pieces(c)) {
    if (pc.lane !== "AB" && (pc.lane === "A") !== bandA) continue;
    if (x >= pc.x0 && (x < pc.x1 || (pc.lane === "AB" && x <= pc.x1))) out.push(pc.k * R0);
  }
  if (x <= c.n0) return out;
  for (const { base: z, h } of STOREYS) {
    if (Math.abs(z) < 1e-6) continue;
    const r = h / RISERS_PER_STOREY;
    if (x >= c.n7) out.push(z + 8 * r);
    else if (bandA) out.push(z + Math.min(7, Math.floor((x - c.n0) / T) + 1) * r);
    else out.push(z + (8 + Math.min(7, Math.floor((c.n7 - x) / T) + 1)) * r);
  }
  return out;
}

/**
 * Clear height over a walkable surface h at (x, y) in a core: the nearest surface above it
 * (slab, landing or flight, taken 0.32 m deep: the thickest of them) minus h.
 */
export function stairHeadroom(c: StairCore, x: number, y: number, h: number): number {
  let ceil = Infinity;
  for (const s of stairSurfaces(c, x, y)) if (s > h + 0.4) ceil = Math.min(ceil, s - 0.32);
  return ceil - h;
}

/** Highest the walker's eye may go at (x, y) with feet at h: 0.15 m under the ceiling of a stair well. */
export function eyeCeiling(x: number, y: number, h: number): number {
  const c = coreAt(x, y);
  return c ? h + stairHeadroom(c, x, y, h) - 0.15 : Infinity;
}

/** Stair height under the walker: the surface nearest its current feet height h. */
export function stairGround(c: StairCore, x: number, y: number, h: number): number {
  let best = Number.NaN;
  for (const s of stairSurfaces(c, x, y)) if (!(Math.abs(s - h) >= Math.abs(best - h))) best = s;
  return best;
}

// ------------------------------------------------------------------ lifts
export interface LiftCar {
  id: "A" | "B";
  /** car block of the DWG (outside of the car walls) */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** centre of the landing / car door (2 x 0.46 m centre-opening leaves) */
  cx: number;
  /** shaft (between the shaft walls) */
  sx0: number;
  sx1: number;
}
export const LIFT_FRONT_Y0 = 30.129;
export const LIFT_FRONT_Y1 = 30.279;
export const LIFT_DOOR_HALF = 0.46;
export const LIFT_CARS: LiftCar[] = n1.lifts.map((l, i) => {
  const [x0, y0, x1, y1] = l.bbox;
  const cx = (x0 + x1) / 2;
  return { id: i === 0 ? "A" : "B", x0, y0, x1, y1, cx, sx0: i === 0 ? 15.951 : 18.331, sx1: i === 0 ? 18.181 : 20.261 };
});
/** Lift buttons of the panel, top to bottom: pisos 7..2, Nivel 1 and the three sótanos. */
export const LIFT_BUTTONS: Array<{ label: string; floor: FloorId | null }> = [
  ...(["7", "6", "5", "4", "3", "2"] as const).map((label) => ({ label, floor: `P${label}` as FloorId })),
  { label: "1", floor: "N1" as FloorId },
  { label: "S1", floor: "S1" as FloorId },
  { label: "S2", floor: "S2" as FloorId },
  { label: "S3", floor: "S3" as FloorId },
];
export const LIFT_SPEED = 1.5; // m/s
export const LIFT_ACCEL = 0.9; // m/s²
export const LIFT_DOOR_SECONDS = 1.6;
export const LIFT_DWELL = 5;
/** Doors still open when a floor button is pressed: seconds left before they close. */
export const LIFT_PRESS_CLOSE = 1.2;

type LiftState = "closed" | "opening" | "open" | "closing" | "moving";

export class LiftSim {
  z: number;
  v = 0;
  /** door opening 0 (closed) .. 1 (open), car and landing doors together */
  door = 0;
  state: LiftState = "closed";
  timer = 0;
  queue: FloorId[] = [];
  target: FloorId | null = null;
  dir: -1 | 0 | 1 = 0;
  /** someone in the doorway: the doors do not close */
  hold = false;
  onArrive: ((f: FloorId) => void) | null = null;
  car: LiftCar;
  constructor(car: LiftCar, start: FloorId = "N1") {
    this.car = car;
    this.z = FLOOR_Z[start];
  }
  /** Floor the car is level with (stopped), or null while travelling. */
  at(): FloorId | null {
    if (this.state === "moving") return null;
    const f = FLOORS.find((q) => Math.abs(q.z - this.z) < 0.004);
    return f ? f.id : null;
  }
  /** Nearest floor (indicator). */
  nearest(): FloorId {
    let best = FLOORS[0];
    for (const f of FLOORS) if (Math.abs(f.z - this.z) < Math.abs(best.z - this.z)) best = f;
    return best.id;
  }
  /** Car button or landing call: go to `f` (or open if it is already there). */
  press(f: FloorId) {
    if (this.at() === f) {
      this.open();
      return;
    }
    if (!this.queue.includes(f) && this.target !== f) this.queue.push(f);
    // a button pressed with the doors open: they close after a moment (not after the 5 s dwell)
    if (this.state === "open") this.timer = Math.min(this.timer, LIFT_PRESS_CLOSE);
  }
  open() {
    if (this.at() && (this.state === "closed" || this.state === "closing")) this.state = "opening";
    if (this.state === "open") this.timer = LIFT_DWELL;
  }
  close() {
    if (this.state === "open" || this.state === "opening") this.state = "closing";
  }
  lit(f: FloorId) {
    return this.queue.includes(f) || this.target === f;
  }
  private nextTarget(): FloorId | null {
    if (!this.queue.length) return null;
    const ahead = this.queue.filter((f) => this.dir === 0 || Math.sign(FLOOR_Z[f] - this.z) === this.dir);
    const pool = ahead.length ? ahead : this.queue;
    return pool.reduce((a, b) => (Math.abs(FLOOR_Z[a] - this.z) <= Math.abs(FLOOR_Z[b] - this.z) ? a : b));
  }
  step(dt: number) {
    switch (this.state) {
      case "opening":
        this.door = Math.min(1, this.door + dt / LIFT_DOOR_SECONDS);
        if (this.door >= 1) {
          this.state = "open";
          this.timer = LIFT_DWELL;
        }
        break;
      case "open":
        if (this.hold) this.timer = Math.max(this.timer, 1.5);
        this.timer -= dt;
        if (this.timer <= 0 || (this.queue.length && this.timer < LIFT_DWELL - 2.5 && !this.hold)) this.state = "closing";
        break;
      case "closing":
        if (this.hold) {
          this.state = "opening";
          break;
        }
        this.door = Math.max(0, this.door - dt / LIFT_DOOR_SECONDS);
        if (this.door <= 0) this.state = "closed";
        break;
      case "closed": {
        const t = this.nextTarget();
        if (!t) {
          this.dir = 0;
          break;
        }
        this.queue = this.queue.filter((f) => f !== t);
        if (Math.abs(FLOOR_Z[t] - this.z) < 0.004) {
          this.state = "opening";
          break;
        }
        this.target = t;
        this.dir = FLOOR_Z[t] > this.z ? 1 : -1;
        this.state = "moving";
        break;
      }
      case "moving": {
        const goal = FLOOR_Z[this.target as FloorId];
        const rem = (goal - this.z) * this.dir;
        const stopDist = (this.v * this.v) / (2 * LIFT_ACCEL);
        if (rem <= stopDist + 1e-4) this.v = Math.max(0.06, this.v - LIFT_ACCEL * dt);
        else this.v = Math.min(LIFT_SPEED, this.v + LIFT_ACCEL * dt);
        const d = this.v * dt;
        if (d >= rem) {
          this.z = goal;
          this.v = 0;
          const f = this.target as FloorId;
          this.target = null;
          this.state = "opening";
          if (!this.queue.length) this.dir = 0;
          this.onArrive?.(f);
        } else this.z += d * this.dir;
        break;
      }
    }
  }
}

// ------------------------------------------------------------------ walker
type Seg = [number, number, number, number];
export const WALK_RADIUS = 0.28;
const STEP = 0.07;

function bump(x: number, y: number, s: Seg, r = WALK_RADIUS): [number, number] {
  const dx = s[2] - s[0];
  const dy = s[3] - s[1];
  const L2 = dx * dx + dy * dy;
  let t = L2 > 0 ? ((x - s[0]) * dx + (y - s[1]) * dy) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  const px = s[0] + dx * t;
  const py = s[1] + dy * t;
  const ox = x - px;
  const oy = y - py;
  const d = Math.hypot(ox, oy);
  if (d < r && d > 1e-7) return [px + (ox / d) * (r + WALK_SKIN), py + (oy / d) * (r + WALK_SKIN)];
  return [x, y];
}
/** Contact skin (as collision.ts SKIN): resolved to radius + skin, tested at the radius. */
const WALK_SKIN = 0.002;
/** Contact band for the slide normals (same as collision.ts). */
const CONTACT = 0.02;
/** Deepest-first resolution against a list of segments until nothing penetrates (fixed point). */
function solveSegs(x: number, y: number, segs: Seg[], r = WALK_RADIUS): [number, number, boolean] {
  for (let iter = 0; iter < 12; iter++) {
    let best = -1;
    let bi = -1;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const dx = s[2] - s[0];
      const dy = s[3] - s[1];
      const L2 = dx * dx + dy * dy;
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / L2)) : 0;
      const d = Math.hypot(x - (s[0] + dx * t), y - (s[1] + dy * t));
      if (d < r && d > 1e-7 && r - d > best) {
        best = r - d;
        bi = i;
      }
    }
    if (bi < 0) return [x, y, true];
    [x, y] = bump(x, y, segs[bi], r);
  }
  return [x, y, false];
}
const rectSegs = (x0: number, y0: number, x1: number, y1: number): Seg[] => [
  [x0, y0, x1, y0],
  [x1, y0, x1, y1],
  [x1, y1, x0, y1],
  [x0, y1, x0, y0],
];

/** Static barriers inside a stair well (the walk inside uses these instead of the level walls). */
export function coreSegs(c: StairCore, h: number, doorOpen: boolean): Seg[] {
  const lvl = levelOfHeight(h);
  const openArrival = isTower(lvl) && c.kind === "normal";
  const gap = lvl === "N1" ? c.gapN1 : isTower(lvl) ? c.gapT : c.gapB;
  const out: Seg[] = [
    [c.x0, c.y0, c.x1, c.y0],
    [c.x1, c.y0, c.x1, c.y1],
    [c.x1, c.y1, c.x0, c.y1],
    // common stair on tower floors: no x0 wall — the landing opens into the corridor
    // emergency stair keeps its enclosure, with the tower door at gapT
    ...(openArrival ? [] : [[c.x0, c.y1, c.x0, gap[1]] as Seg, [c.x0, gap[0], c.x0, c.y0] as Seg]),
    // the eye between the flights (balustrades on both edges)
    ...rectSegs(c.n0, c.yd - 0.05, c.n7, c.yd + 0.05),
  ];
  if (!doorOpen && !openArrival) out.push([c.x0, gap[0], c.x0, gap[1]]);
  // Piso 2: L-shaped slab opening. No barrier along the jog: the strip between the door wall and
  // the arrival (n1p2Top) is only 0.35 m, so the way from the arrival to the landing crosses the eye
  // line between n1p2Top and n0 (Luisa 11-dic-2026: the guard there blocked the way up).
  // Piso 7: the flight up to the roof is closed by a chain at the first nosing
  if (h > TOP_FLOOR_Z - 0.75) out.push([c.n0, c.y0, c.n0, c.yd]);
  // Sótano 3: nothing below, the space under the first flight back is closed
  if (h < -8.4) out.push([c.x0, c.yd, c.n0, c.yd]);
  return out;
}

/** Lift-zone plan rect of a car: the car and its door threshold up to the landing door line. */
export const liftZone = (c: LiftCar) => ({ x0: c.x0, y0: c.y0, x1: c.x1, y1: LIFT_FRONT_Y1 });
export const inLiftZone = (c: LiftCar, x: number, y: number) => x > c.x0 && x < c.x1 && y > c.y0 && y < LIFT_FRONT_Y1;
/** Inner faces of the car walls (5 cm panels). */
export const carInner = (c: LiftCar) => ({ x0: c.x0 + 0.06, y0: c.y0 + 0.06, x1: c.x1 - 0.06, y1: c.y1 });

function carSegs(c: LiftCar, open: boolean): Seg[] {
  const i = carInner(c);
  const a = c.cx - LIFT_DOOR_HALF;
  const b = c.cx + LIFT_DOOR_HALF;
  const out: Seg[] = [
    [i.x0, i.y0, i.x1, i.y0],
    [i.x1, i.y0, i.x1, i.y1],
    [i.x0, i.y1, i.x0, i.y0],
    [i.x0, i.y1, a, i.y1],
    [b, i.y1, i.x1, i.y1],
    [a, i.y1, a, LIFT_FRONT_Y1],
    [b, i.y1, b, LIFT_FRONT_Y1],
  ];
  if (!open) out.push([a, i.y1, b, i.y1]);
  return out;
}

/** Shaft front wall pieces either side of the landing doors (every level) + closed landing doors. */
function landingSegs(lifts: LiftSim[], lvl: FloorId): Seg[] {
  const xs = LIFT_CARS.map((c) => c.cx).sort((p, q) => p - q);
  const out: Seg[] = [];
  const cuts: Array<[number, number]> = [[15.951, xs[0] - LIFT_DOOR_HALF], [xs[0] + LIFT_DOOR_HALF, xs[1] - LIFT_DOOR_HALF], [xs[1] + LIFT_DOOR_HALF, 20.261]];
  for (const [a, b] of cuts) out.push(...rectSegs(a, LIFT_FRONT_Y0, b, LIFT_FRONT_Y1));
  for (const L of lifts) {
    const open = L.at() === lvl && L.door > 0.85;
    if (!open) out.push([L.car.cx - LIFT_DOOR_HALF, LIFT_FRONT_Y1, L.car.cx + LIFT_DOOR_HALF, LIFT_FRONT_Y1]);
  }
  return out;
}

export interface Collider {
  pushOut(x: number, y: number, feet: number): { x: number; y: number; ok?: boolean };
  contacts?(x: number, y: number, feet: number): Array<[number, number]>;
}
export interface WalkerEnv {
  n1: Collider;
  levels: Record<Exclude<FloorId, "N1">, Collider>;
  n1Ground: (x: number, y: number) => number;
  levelGround: (lvl: Exclude<FloorId, "N1">, x: number, y: number) => number;
  /** ramp / street level switching outside the cores and cars (parking.nextWalkLevel) */
  /** h: feet height before the step (on the street, not on the terrace above the openings) */
  nextLevel: (lvl: FloorId, x: number, y: number, h: number) => FloorId;
  doorOpen: (id: string) => boolean;
  lifts: LiftSim[];
}
export interface WalkerState {
  x: number;
  y: number;
  /** feet height */
  h: number;
  level: FloorId;
}

export function where(env: WalkerEnv, x: number, y: number): { kind: "core"; core: StairCore } | { kind: "lift"; lift: LiftSim } | { kind: "level" } {
  const c = coreAt(x, y);
  if (c) return { kind: "core", core: c };
  const l = env.lifts.find((q) => inLiftZone(q.car, x, y));
  if (l) return { kind: "lift", lift: l };
  return { kind: "level" };
}

/** Ground under (x, y) for a walker whose feet are at h on level lvl. */
export function groundOf(env: WalkerEnv, lvl: FloorId, x: number, y: number, h: number): number {
  const w = where(env, x, y);
  if (w.kind === "core") return stairGround(w.core, x, y, h);
  if (w.kind === "lift") return w.lift.z;
  return lvl === "N1" ? env.n1Ground(x, y) : env.levelGround(lvl, x, y);
}

/** One move of the walker by (mx, my) metres, in sub-steps, with collisions and level changes. */
export function walkMove(env: WalkerEnv, s: WalkerState, mx: number, my: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(mx, my) / STEP));
  // resolve a position until stable: the level collider and the core / car / landing segments
  const resolve = (x: number, y: number): { x: number; y: number; ok: boolean; normals: Array<[number, number]> } => {
    let settled = false;
    let segs: Seg[] = [];
    let col: Collider | null = null;
    for (let pass = 0; pass < 4; pass++) {
      const x0 = x;
      const y0 = y;
      const w = where(env, x, y);
      col = null;
      if (w.kind === "core") {
        const id = w.core.doorId[levelOfHeight(s.h)];
        // tower floors: the stair doors are not modelled as leaves yet (open gap, docs/torre.md)
        segs = coreSegs(w.core, s.h, id === "" || env.doorOpen(id));
      }
      else if (w.kind === "lift") segs = carSegs(w.lift.car, w.lift.door > 0.85 && w.lift.at() !== null);
      else {
        col = s.level === "N1" ? env.n1 : env.levels[s.level];
        const p = col.pushOut(x, y, s.h);
        x = p.x;
        y = p.y;
        segs = landingSegs(env.lifts, s.level);
        if (p.ok === false) continue;
      }
      const r = solveSegs(x, y, segs);
      x = r[0];
      y = r[1];
      if (r[2] && Math.hypot(x - x0, y - y0) < 1e-9) {
        settled = true;
        break;
      }
    }
    const normals: Array<[number, number]> = col?.contacts ? col.contacts(x, y, s.h) : [];
    for (const sg of segs) {
      const dx = sg[2] - sg[0];
      const dy = sg[3] - sg[1];
      const L2 = dx * dx + dy * dy;
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((x - sg[0]) * dx + (y - sg[1]) * dy) / L2)) : 0;
      const ox = x - (sg[0] + dx * t);
      const oy = y - (sg[1] + dy * t);
      const d = Math.hypot(ox, oy);
      if (d < WALK_RADIUS + CONTACT && d > 1e-9) normals.push([ox / d, oy / d]);
    }
    return { x, y, ok: settled, normals };
  };
  for (let k = 0; k < n; k++) {
    // collide and slide: move, take the contact normals there, clip the move against them
    // (the part into a wall is removed, two opposing walls stop it), then move again
    let ux = mx / n;
    let uy = my / n;
    const first = resolve(s.x + ux, s.y + uy);
    // 2D: clip against the most opposing contact; if the result still goes into another
    // contact the walker is in a corner and the move is zero (no creeping, no hopping)
    let worst = 0;
    let wn: [number, number] | null = null;
    for (const nn of first.normals) {
      const d = ux * nn[0] + uy * nn[1];
      if (d < worst) {
        worst = d;
        wn = nn;
      }
    }
    if (wn) {
      ux -= worst * wn[0];
      uy -= worst * wn[1];
      if (first.normals.some((nn) => ux * nn[0] + uy * nn[1] < -1e-9)) ux = uy = 0;
    }
    if (Math.hypot(ux, uy) < 1e-7) continue;
    const res = resolve(s.x + ux, s.y + uy);
    // still wedged in a tight corner: stay put (no hopping between faces = no camera shake)
    if (!res.ok) continue;
    const x = res.x;
    const y = res.y;
    const w = where(env, x, y);
    const g = groundOf(env, s.level, x, y, s.h);
    // never drop or climb more than a stair riser + a curb in one sub-step (no falling through)
    if (w.kind !== "lift" && Math.abs(g - s.h) > 0.45 && w.kind === "core") continue;
    const h0 = s.h;
    s.x = x;
    s.y = y;
    s.h = g;
    s.level = w.kind === "level" ? env.nextLevel(s.level, x, y, h0) : levelOfHeight(g);
    if (w.kind === "level" && s.level !== "N1") s.h = env.levelGround(s.level, x, y);
    else if (w.kind === "level") s.h = env.n1Ground(x, y);
  }
}

/**
 * Level plate inside a stair well (t45: it hung in the door opening and "hit you in the face"):
 * flat on the door wall x0, never in the door gap. S1/S2: on the band-B side of the floor
 * landing at eye height; S3 (band B is closed under the flight): over the door head.
 * Returns the plate centre (plan x on the wall face, height, plan y) and its size.
 */
export function levelPlate(c: StairCore, lvl: Exclude<FloorId, "N1">): { x: number; h: number; y: number; w: number; hgt: number } {
  const z = FLOOR_Z[lvl];
  const w = 0.5;
  const hgt = 0.5;
  if (lvl === "S3") return { x: c.x0 + 0.012, h: z + 2.2 + 0.3 / 2 + 0.02, y: (c.gapB[0] + c.gapB[1]) / 2, w, hgt: 0.3 };
  return { x: c.x0 + 0.012, h: z + 1.55, y: (c.yd + 0.05 + c.y1) / 2, w, hgt };
}

/**
 * One frame of the walk controller (main.ts walkStep and verify use the same code): velocity in
 * m/s eased toward the input (about 0.15 s), moved with collisions (walkMove), then projected on
 * what the walls let through, so a walker pressing into a wall or railing stays exactly still
 * and slides smoothly along it, at any frame rate.
 */
export function walkFrame(env: WalkerEnv, s: WalkerState, v: { vx: number; vy: number }, dt: number, ix: number, iy: number, speed: number) {
  const len = Math.hypot(ix, iy);
  const k = len > 0.01 ? (Math.min(1, len) / len) * speed : 0;
  const ease = 1 - Math.exp(-dt * 14);
  v.vx += (ix * k - v.vx) * ease;
  v.vy += (iy * k - v.vy) * ease;
  if (!(Math.hypot(v.vx, v.vy) > 1e-3 && dt > 0)) return;
  const x0 = s.x;
  const y0 = s.y;
  walkMove(env, s, v.vx * dt, v.vy * dt);
  v.vx = (s.x - x0) / dt;
  v.vy = (s.y - y0) / dt;
}
