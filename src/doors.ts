/**
 * One door system for the whole building (client, 3-dic-2026): every door of Nivel 1 is a
 * hinged leaf (or two, for the double doors) that starts CLOSED, opens and closes with E and
 * swings about 90 degrees in 0.6 s. Pure data and functions, no three.js, so the scene, the
 * walk collider, main.ts and scripts/verify.ts share the same hinges and closed rectangles.
 *
 * Leaf convention (same as the proposed shop doors): the leaf mesh sits at the pivot, is built
 * along its local +x from the hinge to the latch, and animates
 *   rotation.y = baseYaw - sign * amount * PI/2
 * (world z is plan y mirrored; see the "world" group in scene.ts). sign +1 swings the leaf to
 * the CCW side of its closed direction in plan, -1 to the CW side.
 */
import audit from "./data/nivel1.audit.json" with { type: "json" };
import { SHOP_DOORS, shopDoorClosedRect, type Rect } from "./shopDoors.ts";
import { DOOR_SHIFT } from "./front.ts";

export type DoorKind = "park" | "rear" | "shop" | "fire" | "tech" | "bath" | "gate" | "aptEntry" | "aptInner";

export interface DoorLeaf {
  /** Mesh part name in the scene (the scene names every leaf mesh `${id}:${material}`). */
  id: string;
  pivot: [number, number];
  baseYaw: number;
  sign: number;
  len: number;
  /** Closed-leaf rectangle in plan: a barrier while the door is closed. */
  rect: Rect;
  height: number;
  /** Double doors: this leaf carries the meeting strip over the joint (t49). */
  astragal?: boolean;
  /** How far the leaf turns when fully open, radians. Default π/2. */
  swing?: number;
}

export interface DoorDef {
  id: string;
  kind: DoorKind;
  label: string;
  leaves: DoorLeaf[];
  /** Plan point on the closed door (used for range and for the hint). */
  center: [number, number];
}

export const SWING_SECONDS = 0.6;
/** Vehicle gates (t47): a rolling steel gate runs up or down in 3.2 s. */
export const GATE_SECONDS = 3.2;
/** E opens/closes the door under the crosshair or, failing that, the nearest one within this range (m). */
export const DOOR_RANGE = 2.0;
/** Range of the crosshair raycast (m). */
export const DOOR_RAY_RANGE = 3.0;
/** Nearest-door fallback: cosine of the widest angle off the view direction (about 70°). */
export const DOOR_LOOK_COS = 0.35;
const LEAF_THICK = 0.06;

type Block = (typeof audit.doors)[number];
const isStair = (d: Block) => d.block === "*U805";
const isTech = (d: Block) => d.block === "*U829";

function rectAround(p: [number, number], c: [number, number], len: number, t: number): Rect {
  const q: [number, number] = [p[0] + c[0] * len, p[1] + c[1] * len];
  const h = t / 2;
  return {
    x0: Math.min(p[0], q[0]) - (c[0] === 0 ? h : 0),
    x1: Math.max(p[0], q[0]) + (c[0] === 0 ? h : 0),
    y0: Math.min(p[1], q[1]) - (c[1] === 0 ? h : 0),
    y1: Math.max(p[1], q[1]) + (c[1] === 0 ? h : 0),
  };
}

const rectGap = (a: number[], b: number[]) => Math.hypot(Math.max(a[0] - b[2], b[0] - a[2], 0), Math.max(a[1] - b[3], b[1] - a[3], 0));

/** Hinge, closed direction, swing side and length of a DWG door block from its open leaf and jambs. */
function blockLeaf(d: Block, id: string, height: number): DoorLeaf {
  const [first, second] = d.jambs;
  const hingeJ = rectGap(first, d.leafOpen) <= rectGap(second, d.leafOpen) ? first : second;
  const otherJ = hingeJ === first ? second : first;
  const hc: [number, number] = [(hingeJ[0] + hingeJ[2]) / 2, (hingeJ[1] + hingeJ[3]) / 2];
  const oc: [number, number] = [(otherJ[0] + otherJ[2]) / 2, (otherJ[1] + otherJ[3]) / 2];
  const along = Math.abs(oc[0] - hc[0]) > Math.abs(oc[1] - hc[1]) ? 0 : 1;
  const c: [number, number] = along === 0 ? [Math.sign(oc[0] - hc[0]), 0] : [0, Math.sign(oc[1] - hc[1])];
  const halfJ = (along === 0 ? hingeJ[2] - hingeJ[0] : hingeJ[3] - hingeJ[1]) / 2;
  const pivot: [number, number] = [hc[0] + c[0] * halfJ, hc[1] + c[1] * halfJ];
  const len = Math.abs(along === 0 ? oc[0] - hc[0] : oc[1] - hc[1]) - halfJ - (along === 0 ? otherJ[2] - otherJ[0] : otherJ[3] - otherJ[1]) / 2;
  const lc: [number, number] = [(d.leafOpen[0] + d.leafOpen[2]) / 2, (d.leafOpen[1] + d.leafOpen[3]) / 2];
  // swing side: the side of the opening line where the drawn open leaf lies
  const o: [number, number] = along === 0 ? [0, Math.sign(lc[1] - hc[1])] : [Math.sign(lc[0] - hc[0]), 0];
  const sign = c[0] * o[1] - c[1] * o[0] > 0 ? 1 : -1;
  const phi = Math.atan2(c[1], c[0]);
  return { id, pivot, baseYaw: -phi, sign, len, rect: rectAround(pivot, c, len, LEAF_THICK), height };
}

/**
 * Double door (t49): the leaves of the two DWG blocks stopped short of the centre by the inner
 * jambs removed in t45, leaving a see-through slit when closed. Each leaf now runs to the centre
 * (2 mm clearance) and the first carries the astragal (meeting strip) over the joint.
 */
export function meetLeaves(leaves: DoorLeaf[]) {
  const [a, b] = leaves;
  const m: [number, number] = [(a.pivot[0] + b.pivot[0]) / 2, (a.pivot[1] + b.pivot[1]) / 2];
  for (const l of leaves) {
    const c: [number, number] = [Math.round(Math.cos(-l.baseYaw)), Math.round(Math.sin(-l.baseYaw))];
    l.len = Math.hypot(m[0] - l.pivot[0], m[1] - l.pivot[1]) - 0.002;
    l.rect = rectAround(l.pivot, c, l.len, LEAF_THICK);
  }
  a.astragal = true;
}

function build(): DoorDef[] {
  const out: DoorDef[] = [];
  const blocks = audit.doors as Block[];
  // park double door (blocks *U801/*U800 at y < 3): two leaves meeting on the entry axis,
  // built mirrored (baseYaw 0) by entryVestibule in scene.ts
  const park = blocks.filter((d) => d.bbox[3] < 3).sort((a, b) => a.bbox[0] - b.bbox[0]);
  {
    const cx = (park[0].bbox[0] + park[1].bbox[2]) / 2;
    const leaves: DoorLeaf[] = park.map((d, i) => {
      const o = d.leafOpen;
      const hx = (o[0] + o[2]) / 2;
      const k = i === 0 ? 1 : -1;
      const len = Math.abs(cx - hx) - 0.004;
      const x0 = k > 0 ? hx : hx - len;
      // the door stands at the end of the ramp (SketchUp 3-dic-2026), DOOR_SHIFT m inside the DWG line
      const oy = o[1] + DOOR_SHIFT;
      return { id: i === 0 ? "leafL" : "leafR", pivot: [hx, oy], baseYaw: 0, sign: k, len, rect: { x0, x1: x0 + len, y0: oy - 0.04, y1: oy + 0.04 }, height: 2.9 };
    });
    out.push({ id: "park", kind: "park", label: "Ingreso al parque", leaves, center: [cx, park[0].leafOpen[1] + DOOR_SHIFT] });
  }
  const rest = blocks.filter((d) => d.bbox[3] >= 3);
  const used = new Set<Block>();
  const groups: Block[][] = [];
  for (const d of rest) {
    if (used.has(d)) continue;
    const g = [d];
    used.add(d);
    for (const e of rest) {
      if (used.has(e)) continue;
      if (g.some((q) => Math.abs(q.bbox[2] - e.bbox[0]) < 0.01 || Math.abs(e.bbox[2] - q.bbox[0]) < 0.01) && Math.abs(d.bbox[1] - e.bbox[1]) < 0.05) {
        g.push(e);
        used.add(e);
      }
    }
    groups.push(g.sort((a, b) => a.bbox[0] - b.bbox[0]));
  }
  let fire = 0;
  let bath = 0;
  for (const g of groups) {
    const d0 = g[0];
    const kind: DoorKind = d0.bbox[1] > 40 ? "rear" : isStair(d0) ? "fire" : isTech(d0) ? "tech" : "bath";
    const n = kind === "fire" ? ++fire : kind === "bath" ? ++bath : 0;
    const id = kind === "fire" || kind === "bath" ? `${kind}-${n}` : kind;
    const label = kind === "fire" && n === 1 ? "Escalera común · sótanos S1–S3" : kind === "fire" ? "Escalera de emergencia · sótanos S1–S3" : { rear: "Acceso posterior", fire: "", tech: "Cuarto técnico", bath: "Baño", park: "", shop: "" }[kind];
    const leaves = g.map((b, i) => {
      const len = Math.max(b.leafOpen[2] - b.leafOpen[0], b.leafOpen[3] - b.leafOpen[1]);
      return blockLeaf(b, g.length > 1 ? `${id}-${"ab"[i]}` : id, len > 1.0 ? 2.3 : 2.1);
    });
    if (leaves.length === 2) meetLeaves(leaves);
    const cx = leaves.reduce((s, l) => s + (l.rect.x0 + l.rect.x1) / 2, 0) / leaves.length;
    const cy = leaves.reduce((s, l) => s + (l.rect.y0 + l.rect.y1) / 2, 0) / leaves.length;
    out.push({ id, kind, label, leaves, center: [cx, cy] });
  }
  for (const s of SHOP_DOORS) {
    const sign = s.axis === "x" ? s.leafDir * s.inward[1] : -s.leafDir * s.inward[0];
    const baseYaw = s.axis === "y" ? (s.leafDir === 1 ? -Math.PI / 2 : Math.PI / 2) : s.leafDir === 1 ? 0 : Math.PI;
    const r = shopDoorClosedRect(s);
    out.push({
      id: s.id,
      kind: "shop",
      label: `Local ${s.local}`,
      leaves: [{ id: s.id, pivot: s.hinge, baseYaw, sign, len: s.width, rect: r, height: 2.107 }],
      center: [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2],
    });
  }
  return out;
}

/** DWG door block -> its leaf and door (scene.ts hangs each block's leaf on this). */
export const BLOCK_LEAF = new Map<unknown, { leaf: DoorLeaf; door: DoorDef }>();
export const DOORS: DoorDef[] = build();
{
  // park blocks keep their hand-built leaves (entryVestibule); the others map one block to one leaf
  const rest = (audit.doors as Block[]).filter((d) => d.bbox[3] >= 3);
  for (const d of DOORS) {
    if (d.kind === "park" || d.kind === "shop") continue;
    for (const l of d.leaves) {
      const b = rest.find((q) => blockLeaf(q, l.id, l.height).pivot.every((v, i) => Math.abs(v - l.pivot[i]) < 1e-9));
      if (b) BLOCK_LEAF.set(b, { leaf: l, door: d });
    }
  }
}
export const DOOR_BY_ID: Record<string, DoorDef> = Object.fromEntries(DOORS.map((d) => [d.id, d]));
export const LEAF_TO_DOOR: Record<string, string> = Object.fromEntries(DOORS.flatMap((d) => d.leaves.map((l) => [l.id, d.id])));

/** Closest point of a closed leaf (segment from the pivot along its closed direction) to (x, y). */
export function leafPoint(l: DoorLeaf, x: number, y: number): [number, number, number] {
  const cx = (l.rect.x0 + l.rect.x1) / 2;
  const cy = (l.rect.y0 + l.rect.y1) / 2;
  const horizontal = l.rect.x1 - l.rect.x0 >= l.rect.y1 - l.rect.y0;
  const a: [number, number] = horizontal ? [l.rect.x0, cy] : [cx, l.rect.y0];
  const b: [number, number] = horizontal ? [l.rect.x1, cy] : [cx, l.rect.y1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  const px = a[0] + dx * t;
  const py = a[1] + dy * t;
  return [px, py, Math.hypot(x - px, y - py)];
}

/** Plan distance from a point to the closed door (nearest leaf). */
export function doorDistance(d: DoorDef, x: number, y: number) {
  return Math.min(...d.leaves.map((l) => leafPoint(l, x, y)[2]));
}

/** Door state: every door closed at load; E toggles; a full swing takes SWING_SECONDS. */
export class DoorState {
  /** Swing progress 0..1 (linear in time) per door id. */
  progress: Record<string, number> = {};
  /** Wanted state per door id: 0 closed, 1 open. */
  target: Record<string, number> = {};
  /** Vehicle gates: open at load (the street openings read as Andrea's plain openings), slower,
   * and passable only once fully up. */
  gates = new Set<string>();
  constructor(defs: DoorDef[] = DOORS) {
    for (const d of defs) {
      const gate = d.kind === "gate";
      if (gate) this.gates.add(d.id);
      this.progress[d.id] = gate ? 1 : 0;
      this.target[d.id] = gate ? 1 : 0;
    }
  }
  toggle(id: string) {
    if (!(id in this.target)) return;
    this.target[id] = this.target[id] > 0.5 ? 0 : 1;
  }
  update(dt: number) {
    for (const id in this.progress) {
      const step = dt / (this.gates.has(id) ? GATE_SECONDS : SWING_SECONDS);
      const t = this.target[id];
      const p = this.progress[id];
      this.progress[id] = t > p ? Math.min(t, p + step) : Math.max(t, p - step);
    }
  }
  /** Eased swing amount 0..1 used by the leaf meshes. */
  amount(id: string) {
    const p = this.progress[id] ?? 0;
    return p * p * (3 - 2 * p);
  }
  /** A door lets the walker through once it is more than half open. */
  isOpen(id: string) {
    return (this.progress[id] ?? 0) > (this.gates.has(id) ? 0.999 : 0.5);
  }
  openIds() {
    return Object.keys(this.progress).filter((id) => this.isOpen(id));
  }
  amounts(): Record<string, number> {
    const o: Record<string, number> = {};
    for (const id in this.progress) o[id] = this.amount(id);
    return o;
  }
}

/**
 * Which door E acts on: the door under the crosshair if the raycast found one (`aimed`), else
 * the nearest door within DOOR_RANGE of the eye. `visible` is the line-of-sight test (plan) so a
 * door behind a wall is never picked. With `look` (unit plan vector of the view) the nearest-door
 * fallback only takes doors in front of the walker, never one behind his back (t75).
 */
export function pickDoor(
  x: number,
  y: number,
  aimed: { id: string; px: number; py: number; dist: number } | null,
  visible: (x0: number, y0: number, x1: number, y1: number) => boolean,
  defs: DoorDef[] = DOORS,
  look?: { dx: number; dy: number },
): string | null {
  if (aimed && aimed.dist <= DOOR_RAY_RANGE && visible(x, y, aimed.px, aimed.py)) return aimed.id;
  let best: string | null = null;
  let bd = DOOR_RANGE;
  for (const d of defs) {
    for (const l of d.leaves) {
      const [px, py, dist] = leafPoint(l, x, y);
      if (look && dist > 0.6 && ((px - x) * look.dx + (py - y) * look.dy) / dist < DOOR_LOOK_COS) continue;
      if (dist < bd && visible(x, y, px, py)) {
        bd = dist;
        best = d.id;
      }
    }
  }
  return best;
}
