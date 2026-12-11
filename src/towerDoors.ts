/**
 * Emergency-stair fire doors on the tower floors (P2–P7). Closed by default,
 * the same E / DoorState system as N1 and the basements. The common stair has
 * no door (open arrival).
 */
import type { DoorDef, DoorLeaf } from "./doors.ts";
import { STAIR_CORES, TOWER_IDS, type TowerId } from "./vertical.ts";

const LEAF_THICK = 0.06;
const c = STAIR_CORES.find((q) => q.kind === "emergency")!;

/** Enclosure wall on x0 (west), from the DWG ring, corridor to well. */
export const FIRE_WALL_X0 = 21.056;
export const FIRE_WALL_X1 = 21.157;
/** Clear opening in plan y (south jamb to north jamb). */
export const FIRE_OPEN_Y0 = c.gapT[0];
export const FIRE_OPEN_Y1 = c.gapT[1];

function fireLeafOf(id: string): DoorLeaf {
  const pivot: [number, number] = [(FIRE_WALL_X0 + FIRE_WALL_X1) / 2, FIRE_OPEN_Y1 - 0.006];
  const dir: [number, number] = [0, -1];
  const len = FIRE_OPEN_Y1 - FIRE_OPEN_Y0 - 0.012;
  const t = LEAF_THICK / 2;
  const rect = {
    x0: pivot[0] - t,
    x1: pivot[0] + t,
    y0: pivot[1] - len,
    y1: pivot[1],
  };
  // closed along −y (south); open leaf of the DWG swings +x (into the well), sign +1
  const phi = Math.atan2(dir[1], dir[0]);
  return { id, pivot, baseYaw: -phi, sign: 1, len, rect, height: 2.1 };
}

export function towerFireDoorId(id: TowerId): string {
  return `${id}-fire-2`;
}

export const TOWER_FIRE_DOORS: DoorDef[] = TOWER_IDS.map((id) => {
  const leaf = fireLeafOf(towerFireDoorId(id));
  return {
    id: towerFireDoorId(id),
    kind: "fire" as const,
    label: `Escalera de emergencia · ${id === "P2" ? "Piso 2" : id.replace("P", "Piso ")}`,
    leaves: [leaf],
    center: [leaf.pivot[0], (FIRE_OPEN_Y0 + FIRE_OPEN_Y1) / 2] as [number, number],
  };
});

export const TOWER_FIRE_BY_FLOOR: Record<TowerId, DoorDef> = Object.fromEntries(TOWER_FIRE_DOORS.map((d) => [d.id.slice(0, 2), d])) as Record<TowerId, DoorDef>;

// ------------------------------------------------------------------ cuartos técnicos (P2–P7)
/** Frente sur de los cuartos técnicos (DWG PS-ARQ-PUERTAS), y 26,077–26,198. */
export const TECH_FRONT = { x0: 21.71, y0: 26.077, x1: 25.562, y1: 26.198 };
/** Puerta técnica de dos hojas, centrada en el frente. */
export const TECH_DOOR_W = 1.5;
export const TECH_DOOR_H = 2.1;
export const TECH_DOOR_X0 = (TECH_FRONT.x0 + TECH_FRONT.x1) / 2 - TECH_DOOR_W / 2;
export const TECH_DOOR_X1 = TECH_DOOR_X0 + TECH_DOOR_W;
const TECH_YC = (TECH_FRONT.y0 + TECH_FRONT.y1) / 2;
const TECH_LEAF_THICK = 0.06;
/** Las hojas abren hacia dentro del cuarto (el vestíbulo del shut mide 0,90 m). */
const TECH_SWING = Math.PI / 2;

export function towerTechDoorId(id: TowerId): string {
  return `${id}-tech`;
}

function techLeavesOf(id: TowerId): DoorLeaf[] {
  const mid = (TECH_DOOR_X0 + TECH_DOOR_X1) / 2;
  const t = TECH_LEAF_THICK / 2;
  const hinge = 0.004;
  const gap = 0.003;
  // hoja A: bisagra en la jamba oeste, cerrada hacia +x, abre hacia +y (dentro del cuarto), sign +1
  const ax = TECH_DOOR_X0 + hinge;
  const aLen = mid - gap - ax;
  const a: DoorLeaf = {
    id: `${towerTechDoorId(id)}-a`,
    pivot: [ax, TECH_YC],
    baseYaw: -0,
    sign: 1,
    len: aLen,
    rect: { x0: ax, x1: ax + aLen, y0: TECH_YC - t, y1: TECH_YC + t },
    height: TECH_DOOR_H,
    swing: TECH_SWING,
  };
  // hoja B: bisagra en la jamba este, cerrada hacia −x, abre hacia +y, sign −1
  const bx = TECH_DOOR_X1 - hinge;
  const bLen = bx - (mid + gap);
  const b: DoorLeaf = {
    id: `${towerTechDoorId(id)}-b`,
    pivot: [bx, TECH_YC],
    baseYaw: -Math.PI,
    sign: -1,
    len: bLen,
    rect: { x0: bx - bLen, x1: bx, y0: TECH_YC - t, y1: TECH_YC + t },
    height: TECH_DOOR_H,
    swing: TECH_SWING,
  };
  return [a, b];
}

export const TOWER_TECH_DOORS: DoorDef[] = TOWER_IDS.map((id) => ({
  id: towerTechDoorId(id),
  kind: "tech" as const,
  label: `Cuartos técnicos · ${id.replace("P", "Piso ")}`,
  leaves: techLeavesOf(id),
  center: [(TECH_DOOR_X0 + TECH_DOOR_X1) / 2, TECH_YC] as [number, number],
}));

export const TOWER_TECH_BY_FLOOR: Record<TowerId, DoorDef> = Object.fromEntries(TOWER_TECH_DOORS.map((d) => [d.id.slice(0, 2), d])) as Record<TowerId, DoorDef>;

export const TOWER_LEAF_TO_DOOR: Record<string, string> = Object.fromEntries([...TOWER_FIRE_DOORS, ...TOWER_TECH_DOORS].flatMap((d) => d.leaves.map((l) => [l.id, d.id])));

/** Hinge tuple: plan x, plan y, sign, length, base yaw, floor height, swing. */
export function towerFireHinges(zOf: (id: TowerId) => number): Record<string, [number, number, number, number, number, number, number]> {
  return Object.fromEntries(
    [...TOWER_FIRE_DOORS, ...TOWER_TECH_DOORS].flatMap((d) =>
      d.leaves.map((l) => [l.id, [l.pivot[0], l.pivot[1], l.sign, l.len, l.baseYaw, zOf(d.id.slice(0, 2) as TowerId), l.swing ?? Math.PI / 2] as [number, number, number, number, number, number, number]]),
    ),
  );
}

export function isTowerFireDoorId(id: string): boolean {
  return TOWER_LEAF_TO_DOOR[id] !== undefined || TOWER_FIRE_DOORS.some((d) => d.id === id) || TOWER_TECH_DOORS.some((d) => d.id === id);
}
