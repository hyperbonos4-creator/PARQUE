/**
 * Showroom vehicles and the luxury fit-out of S1–S3, built from src/parkingFleet.ts
 * so every wheel, stop, plinth, extinguisher and charging cable shares one floor height.
 * Car and moto shells are cloned from four (and one) prototypes and merged by material.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LEVELS, type Level } from "../../parking.ts";
import {
  BIKE_HALF_L,
  BIKE_HALF_W,
  CAR_SPEC,
  MIRROR_OUT,
  dressLevel,
  type CarKind,
  type Pose,
  type PoseBox,
} from "../../parkingFleet.ts";

type Emit = (mat: string, geo: THREE.BufferGeometry, meta?: { kind: "wheel" | "kick" | "floor" | "wall"; floorY: number; id: string; wallGap?: number }) => void;

interface Part {
  key: string;
  geo: THREE.BufferGeometry;
}

const carProto = new Map<CarKind, Part[]>();
let motoProto: Part[] | null = null;
let boundErrors: string[] | null = null;

function minYOf(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  let m = Infinity;
  for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i));
  return m;
}

function bake(src: THREE.BufferGeometry, pose: Pose) {
  const g = src.clone();
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, pose.px + x * c - z * s, pose.floorY + y, pose.py + x * s + z * c);
  }
  const nor = g.getAttribute("normal");
  if (nor) {
    for (let i = 0; i < nor.count; i++) {
      const x = nor.getX(i);
      const y = nor.getY(i);
      const z = nor.getZ(i);
      nor.setXYZ(i, x * c - z * s, y, x * s + z * c);
    }
  }
  return g;
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Box sheared so each end has its own height and width. x0 < x1, both heights positive. */
function loftX(x0: number, x1: number, y0a: number, y1a: number, z0a: number, z1a: number, y0b: number, y1b: number, z0b: number, z1b: number) {
  const g = new THREE.BoxGeometry(x1 - x0, 1, 1);
  g.translate((x0 + x1) / 2, 0, 0);
  const pos = g.getAttribute("position");
  const span = x1 - x0 || 1;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getX(i) - x0) / span;
    const yn = pos.getY(i) + 0.5;
    const zn = pos.getZ(i) + 0.5;
    const y0 = y0a + (y0b - y0a) * t;
    const y1 = y1a + (y1b - y1a) * t;
    const z0 = z0a + (z0b - z0a) * t;
    const z1 = z1a + (z1b - z1a) * t;
    pos.setY(i, y0 + (y1 - y0) * yn);
    pos.setZ(i, z0 + (z1 - z0) * zn);
  }
  g.computeVertexNormals();
  return g;
}

function dropGroup(tire: THREE.BufferGeometry, rest: THREE.BufferGeometry[]) {
  const dy = -minYOf(tire);
  tire.translate(0, dy, 0);
  for (const g of rest) g.translate(0, dy, 0);
}

function wheelPair(axleX: number, axleZ: number, R: number, width: number): Part[] {
  const tire = new THREE.CylinderGeometry(R, R, width, 20);
  tire.rotateX(Math.PI / 2);
  tire.translate(axleX, R, axleZ);
  const rim = new THREE.CylinderGeometry(R * 0.64, R * 0.64, width * 0.78, 18);
  rim.rotateX(Math.PI / 2);
  rim.translate(axleX, R, axleZ);
  const hub = new THREE.CylinderGeometry(R * 0.16, R * 0.16, width * 0.86, 12);
  hub.rotateX(Math.PI / 2);
  hub.translate(axleX, R, axleZ);
  const spokes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.BoxGeometry(0.018, R * 0.52, 0.012);
    s.translate(0, R * 0.28, 0);
    s.rotateZ((i * 2 * Math.PI) / 5);
    s.translate(axleX, R, axleZ);
    spokes.push(s);
  }
  dropGroup(tire, [rim, hub, ...spokes]);
  const merged = mergeGeometries([rim, hub, ...spokes], false);
  const rimGeo = merged ?? rim;
  if (merged) rim.dispose();
  hub.dispose();
  for (const s of spokes) s.dispose();
  return [
    { key: "tire", geo: tire },
    { key: "rim", geo: rimGeo },
  ];
}

function buildCar(kind: CarKind): Part[] {
  const s = CAR_SPEC[kind];
  const out: Part[] = [];
  const add = (key: string, geo: THREE.BufferGeometry) => out.push({ key, geo });
  const half = s.L / 2;
  const nose = half;
  const tail = -half;
  const front = nose - s.nose;
  const rear = front - s.wb;
  const hw = s.W / 2;
  const cowl = front - 0.08;
  const roofF = cowl - s.windshield;
  const roofR = roofF - s.roof;
  const belt = s.belt;
  const R = s.R;

  add("body", box(tail + 0.1, 0.16, -(s.track / 2 - s.tireW / 2 - 0.03), nose - 0.12, 0.3, s.track / 2 - s.tireW / 2 - 0.03));
  add("body", loftX(cowl - 0.02, nose - 0.06, 0.2, belt + 0.02, -(hw - 0.05), hw - 0.05, 0.18, s.hoodNose, -(hw - 0.1), hw - 0.1));
  add("body", loftX(tail + 0.08, roofR + 0.05, 0.2, belt - 0.16, -(hw - 0.06), hw - 0.06, 0.22, belt - 0.02, -(hw - 0.04), hw - 0.04));
  add("body", box(roofR, s.H - 0.055, -(hw - 0.16), roofF, s.H, hw - 0.16));
  add("body", box(rear + R * 0.55, R * 1.65, -(hw - 0.012), front - R * 0.55, belt, hw - 0.012));
  add("body", box(rear + R, 0.16, -(hw - 0.03), front - R, R * 0.95, -(hw - 0.012)));
  add("body", box(rear + R, 0.16, hw - 0.03, front - R, R * 0.95, hw - 0.012));
  add("body", box(nose - 0.1, 0.2, -(hw - 0.02), nose - 0.012, s.hoodNose + 0.02, hw - 0.02));
  add("body", box(tail + 0.012, 0.2, -(hw - 0.03), tail + 0.1, belt - 0.12, hw - 0.03));

  for (const axle of [front, rear]) {
    for (const side of [1, -1]) {
      const zIn = side * (s.track / 2 - s.tireW / 2 - 0.02);
      const zOut = side * hw;
      const z0 = Math.min(zIn, zOut);
      const z1 = Math.max(zIn, zOut);
      add("body", box(axle - R * 0.92, R * 1.82, z0, axle + R * 0.92, R * 2.22, z1));
      const lip0 = side > 0 ? hw - 0.018 : -hw;
      const lip1 = side > 0 ? hw : -(hw - 0.018);
      add("body", box(axle - R * 0.85, R * 0.85, lip0, axle + R * 0.85, R * 2.05, lip1));
      add("black", box(axle - R * 0.7, 0.08, side * (s.track / 2) - side * (s.tireW / 2 + 0.06), axle + R * 0.7, R * 1.7, side * (s.track / 2) - side * (s.tireW / 2 - 0.01)));
    }
  }

  add("glass", loftX(roofF, cowl, belt + 0.04, s.H - 0.06, -(hw - 0.2), hw - 0.2, belt - 0.01, belt + 0.1, -(hw - 0.12), hw - 0.12));
  add("glass", loftX(roofR - 0.22, roofR + 0.02, belt + 0.06, belt + 0.16, -(hw - 0.16), hw - 0.16, belt + 0.04, s.H - 0.08, -(hw - 0.2), hw - 0.2));
  add("glass", box(roofR + 0.04, belt + 0.05, hw - 0.2, roofF - 0.04, s.H - 0.08, hw - 0.155));
  add("glass", box(roofR + 0.04, belt + 0.05, -(hw - 0.155), roofF - 0.04, s.H - 0.08, -(hw - 0.2)));
  add("black", box(cowl - 0.04, belt, hw - 0.2, cowl + 0.02, s.H - 0.1, hw - 0.14));
  add("black", box(cowl - 0.04, belt, -(hw - 0.14), cowl + 0.02, s.H - 0.1, -(hw - 0.2)));

  add("black", box(nose - 0.05, 0.28, -0.34, nose - 0.012, s.hoodNose - 0.06, 0.34));
  for (let k = 0; k < 3; k++) {
    const y = 0.34 + k * 0.07;
    add("chrome", box(nose - 0.048, y, -0.28, nose - 0.02, y + 0.012, 0.28));
  }
  add("lamp", box(nose - 0.04, s.hoodNose - 0.1, 0.38, nose - 0.008, s.hoodNose - 0.02, hw - 0.08));
  add("lamp", box(nose - 0.04, s.hoodNose - 0.1, -(hw - 0.08), nose - 0.008, s.hoodNose - 0.02, -0.38));
  add("lamp", box(nose - 0.03, s.hoodNose - 0.02, -(hw - 0.12), nose - 0.01, s.hoodNose + 0.008, hw - 0.12));
  add("tail", box(tail + 0.008, belt - 0.22, -(hw - 0.08), tail + 0.028, belt - 0.08, -0.12));
  add("tail", box(tail + 0.008, belt - 0.22, 0.12, tail + 0.028, belt - 0.08, hw - 0.08));
  add("plate", box(nose - 0.03, 0.26, -0.12, nose - 0.008, 0.38, 0.12));
  add("plate", box(tail + 0.008, 0.28, -0.11, tail + 0.026, 0.4, 0.11));
  add("chrome", box(tail + 0.15, belt - 0.01, -(hw - 0.02), nose - 0.2, belt + 0.012, -(hw - 0.008)));
  add("chrome", box(tail + 0.15, belt - 0.01, hw - 0.012, nose - 0.2, belt + 0.012, hw - 0.008));

  const my = belt + 0.1;
  add("body", box(roofF + 0.02, my, hw - 0.02, roofF + 0.16, my + 0.1, hw + MIRROR_OUT));
  add("body", box(roofF + 0.02, my, -(hw + MIRROR_OUT), roofF + 0.16, my + 0.1, -(hw - 0.02)));
  add("glass", box(roofF + 0.08, my + 0.02, hw + MIRROR_OUT - 0.012, roofF + 0.15, my + 0.08, hw + MIRROR_OUT));
  add("glass", box(roofF + 0.08, my + 0.02, -(hw + MIRROR_OUT), roofF + 0.15, my + 0.08, -(hw + MIRROR_OUT - 0.012)));

  if (kind === "suv") {
    add("black", box(roofR + 0.08, s.H, -(hw - 0.28), roofF - 0.06, s.H + 0.028, -(hw - 0.34)));
    add("black", box(roofR + 0.08, s.H, hw - 0.34, roofF - 0.06, s.H + 0.028, hw - 0.28));
  }

  for (const axle of [front, rear]) {
    for (const side of [1, -1]) out.push(...wheelPair(axle, side * (s.track / 2), R, s.tireW));
  }
  return out;
}

function carParts(kind: CarKind) {
  let hit = carProto.get(kind);
  if (!hit) {
    hit = buildCar(kind);
    carProto.set(kind, hit);
  }
  return hit;
}

function buildMoto(): Part[] {
  const out: Part[] = [];
  const add = (key: string, geo: THREE.BufferGeometry) => out.push({ key, geo });
  const rearX = -0.52;
  const frontX = 0.64;
  const Rr = 0.3;
  const Rf = 0.29;
  out.push(...wheelPair(rearX, 0, Rr, 0.09));
  out.push(...wheelPair(frontX, 0, Rf, 0.075));
  add("black", box(rearX - 0.08, 0.22, -0.04, -0.08, 0.36, 0.04));
  add("black", box(-0.22, 0.28, -0.14, 0.22, 0.5, 0.14));
  add("chrome", box(-0.46, 0.16, 0.1, 0.18, 0.21, 0.15));
  add("body", loftX(-0.02, 0.42, 0.62, 0.78, -0.1, 0.1, 0.7, 0.98, -0.12, 0.14));
  add("black", box(-0.55, 0.62, -0.1, 0.12, 0.78, 0.11));
  add("body", box(0.08, 0.7, -0.08, 0.36, 0.86, 0.09));
  add("black", box(frontX - 0.04, Rf, -0.025, frontX + 0.02, 0.92, 0.025));
  add("black", box(frontX - 0.04, Rf, -0.07, frontX + 0.02, 0.9, -0.045));
  add("chrome", box(0.5, 0.96, -0.28, 0.66, 1.0, 0.28));
  add("black", box(0.46, 0.9, -0.04, 0.58, 0.98, 0.04));
  add("lamp", box(0.4, 0.78, -0.06, 0.48, 0.9, 0.07));
  add("tail", box(-0.58, 0.7, -0.04, -0.5, 0.78, 0.05));
  add("chrome", box(0.62, 1.0, -0.08, 0.7, 1.04, 0.08));
  const stand = box(-0.012, 0, -0.012, 0.012, 0.4, 0.012);
  const sp = stand.getAttribute("position");
  for (let i = 0; i < sp.count; i++) sp.setZ(i, sp.getZ(i) - 0.16 * (sp.getY(i) / 0.4));
  stand.translate(-0.18, 0, -0.05);
  stand.computeVertexNormals();
  add("kick", stand);
  return out;
}

function motoParts() {
  if (!motoProto) motoProto = buildMoto();
  return motoProto;
}

const MAT: Record<string, string> = {
  glass: "carGlass",
  tire: "carTire",
  rim: "carRim",
  lamp: "carLamp",
  tail: "carTail",
  plate: "carPlate",
  chrome: "carChrome",
  black: "carBlack",
  kick: "carBlack",
};

function paintMat(key: string, color: string) {
  if (key === "body") return color;
  return MAT[key] ?? "carBlack";
}

function emitBox(emit: Emit, b: PoseBox) {
  const dx = b.x1 - b.x0;
  const dy = b.y1 - b.y0;
  const dz = b.z1 - b.z0;
  if (dx < 1e-4 || dy < 1e-4 || dz < 1e-4) return;
  const src = box(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1);
  const g = bake(src, b);
  src.dispose();
  const kind = b.support === "floor" ? "floor" : b.support === "wall" ? "wall" : undefined;
  emit(b.mat, g, kind ? { kind, floorY: b.floorY, id: b.id, wallGap: b.wallGap } : undefined);
}

function localOf(wx: number, wz: number, pose: Pose): [number, number] {
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  const dx = wx - pose.px;
  const dz = wz - pose.py;
  return [dx * c + dz * s, -dx * s + dz * c];
}

function emitVehicle(emit: Emit, parts: Part[], pose: Pose, color: string, id: string, halfL: number, halfW: number) {
  for (const part of parts) {
    const g = bake(part.geo, pose);
    if (boundErrors) {
      const pos = g.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const [lx, lz] = localOf(pos.getX(i), pos.getZ(i), pose);
        if (Math.abs(lx) > halfL + 0.02 || Math.abs(lz) > halfW + 0.02) {
          boundErrors.push(`${id} mesh leaves its footprint at local (${lx.toFixed(3)}, ${lz.toFixed(3)})`);
          break;
        }
      }
    }
    const kind = part.key === "tire" ? "wheel" : part.key === "kick" ? "kick" : undefined;
    emit(paintMat(part.key, color), g, kind ? { kind, floorY: pose.floorY, id: `${id}-${part.key}` } : undefined);
  }
}

export function buildLuxury(l: Level, emit: Emit) {
  const d = dressLevel(l);
  for (const b of d.boxes) emitBox(emit, b);
  for (const c of d.cars) emitVehicle(emit, carParts(c.kind), c, c.color, c.id, c.halfL, c.halfW);
  for (const m of d.motos) if (m.occupied) emitVehicle(emit, motoParts(), m, m.color, m.id, BIKE_HALF_L, BIKE_HALF_W);
}

type Put = (n: string, g: THREE.BufferGeometry) => void;

export function addLuxuryParking(put: Put, l: Level) {
  buildLuxury(l, (mat, geo) => put(`lux:${mat}`, geo));
}

export function measureFleet() {
  boundErrors = [];
  const errors: string[] = [];
  let wheels = 0;
  let kicks = 0;
  let floors = 0;
  let walls = 0;
  let worst = 0;
  for (const l of LEVELS) {
    buildLuxury(l, (_mat, geo, meta) => {
      const y = minYOf(geo);
      if (meta && (meta.kind === "wheel" || meta.kind === "kick" || meta.kind === "floor")) {
        const err = Math.abs(y - meta.floorY);
        worst = Math.max(worst, err);
        if (err > 1e-3) errors.push(`${meta.id} floats by ${(err * 1000).toFixed(2)} mm (minY ${y.toFixed(4)} floor ${meta.floorY})`);
        if (meta.kind === "wheel") wheels++;
        else if (meta.kind === "kick") kicks++;
        else floors++;
      }
      if (meta?.kind === "wall") {
        walls++;
        if ((meta.wallGap ?? 1) > 0.02) errors.push(`${meta.id} is ${(meta.wallGap ?? 1).toFixed(3)} m off the wall`);
        if (y < meta.floorY - 1e-3) errors.push(`${meta.id} dips below the floor`);
      }
      if (y < l.z - 1e-3) errors.push(`vertex below ${l.id} floor (${y.toFixed(4)} < ${l.z})`);
      geo.dispose();
    });
  }
  errors.push(...(boundErrors ?? []));
  boundErrors = null;
  const motos = LEVELS.reduce((s, l) => s + dressLevel(l).motos.filter((m) => m.occupied).length, 0);
  return {
    errors,
    summary: { wheels, kicks, floors, walls, motos, worstMm: Number((worst * 1000).toFixed(3)) },
  };
}
