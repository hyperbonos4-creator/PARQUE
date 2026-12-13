/**
 * Showroom vehicles and the luxury fit-out of S1–S3, built from src/parkingFleet.ts
 * so every wheel, stop, plinth, extinguisher and charging cable shares one floor height.
 * Car and moto shells are cloned from four (and one) prototypes and merged by material.
 */
import * as THREE from "three";
import { LEVELS, type Level } from "../../parking.ts";
import { buildCar8, buildMoto8, type Part } from "./car8.ts";
import {
  BIKE_HALF_L,
  BIKE_HALF_W,
  dressLevel,
  type CarKind,
  type Pose,
  type PoseBox,
} from "../../parkingFleet.ts";

type Emit = (mat: string, geo: THREE.BufferGeometry, meta?: { kind: "wheel" | "kick" | "floor" | "wall"; floorY: number; id: string; wallGap?: number }) => void;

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

function carParts(kind: CarKind) {
  let hit = carProto.get(kind);
  if (!hit) {
    hit = buildCar8(kind);
    carProto.set(kind, hit);
  }
  return hit;
}

function motoParts() {
  if (!motoProto) motoProto = buildMoto8();
  return motoProto;
}


const MAT: Record<string, string> = {
  glass: "carGlass",
  tire: "carTire",
  rim: "carRim",
  lightF: "carLamp",
  lightR: "carTail",
  plate: "carPlate",
  chrome: "carChrome",
  trim: "carBlack",
  kick: "carChrome",
};

const PAINT: Record<string, string> = {
  carPearl: "#e6e1d8",
  carGraphite: "#3a3e44",
  carObsidian: "#121418",
  carTitanium: "#c8cbcf",
  carNight: "#22407c",
  carWine: "#7a1426",
  carSlate: "#4f6075",
  motoBlack: "#16181b",
  motoGraphite: "#4a4e54",
  motoWine: "#5e0d12",
  motoBlue: "#1f4fa0",
  motoRed: "#b3121c",
};

function paintMat(key: string) {
  if (key === "paint") return "carPaint";
  return MAT[key] ?? "carBlack";
}

function paintColor(g: THREE.BufferGeometry, hex: string) {
  const col = new THREE.Color(hex);
  const n = g.getAttribute("position").count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.userData.uvDone = true;
  g.userData.keepColor = true;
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
    if (part.key === "paint") paintColor(g, PAINT[color] ?? "#888888");
    const kind = part.key === "tire" ? "wheel" : part.key === "kick" ? "kick" : undefined;
    emit(paintMat(part.key), g, kind ? { kind, floorY: pose.floorY, id: `${id}-${part.key}` } : undefined);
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
