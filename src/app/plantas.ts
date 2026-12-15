/**
 * Modo Plantas: cada nivel solo, en vista cenital 3D (el mismo modelo, con sombras y materiales)
 * y las cotas del plano encima. La explosión separa los pisos para verlos todos desde arriba.
 * Salir devuelve la cámara y la visibilidad de la vista 3D.
 */
import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { X01_ROOMS, type X01Room } from "../apto201.ts";
import { X02_ROOMS } from "../apto202.ts";
import { X03_ROOMS } from "../apto203.ts";
import { p2RoomsFor } from "../aptosP2.ts";
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { LEVEL_BY_ID } from "../parking.ts";
import { PK_SHADOWLESS } from "../scene/entorno/parqueCocorna.ts";
import { apartments, plan, pointInRingT, ROOF_PLAN } from "../torre.ts";
import { FLOOR_Z, ROOF_Z, type TowerId } from "../vertical.ts";
import { fmtN } from "./presets.ts";

export type PlanId = "S3" | "S2" | "S1" | "N1" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "CUB";

/** De arriba a abajo, como el corte del edificio. */
export const PLAN_CATALOG: Array<{ id: PlanId; name: string; z: number }> = [
  { id: "CUB", name: "Cubierta", z: ROOF_Z },
  { id: "P7", name: "Piso 7", z: FLOOR_Z.P7 },
  { id: "P6", name: "Piso 6", z: FLOOR_Z.P6 },
  { id: "P5", name: "Piso 5", z: FLOOR_Z.P5 },
  { id: "P4", name: "Piso 4", z: FLOOR_Z.P4 },
  { id: "P3", name: "Piso 3", z: FLOOR_Z.P3 },
  { id: "P2", name: "Piso 2", z: FLOOR_Z.P2 },
  { id: "N1", name: "Nivel 1", z: 0 },
  { id: "S1", name: "Parqueadero 1", z: -3 },
  { id: "S2", name: "Parqueadero 2", z: -6 },
  { id: "S3", name: "Parqueadero 3", z: -9 },
];

/** Orden de la explosión, de abajo hacia arriba. */
const STACK: PlanId[] = ["S3", "S2", "S1", "N1", "P2", "P3", "P4", "P5", "P6", "P7", "CUB"];
const PARK_MATS = new Set<string>([...PK_SHADOWLESS, "asphalt", "lineWhite", "vado", "andenTile", "adoquin", "paver"]);
const DIM = 0xb91c1c;

type Box = { x0: number; y0: number; x1: number; y1: number; w: number; d: number };
type Off = { x: number; y: number; z: number };

const fmt = (n: number) => Math.abs(n).toFixed(2).replace(".", ",");
const fmtM = (n: number) => `${fmt(n)} m`;

function ringBox(ring: number[][]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of ring) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1, w: x1 - x0, d: y1 - y0 };
}

function unionBox(parts: Box[]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const b of parts) {
    x0 = Math.min(x0, b.x0);
    y0 = Math.min(y0, b.y0);
    x1 = Math.max(x1, b.x1);
    y1 = Math.max(y1, b.y1);
  }
  return { x0, y0, x1, y1, w: x1 - x0, d: y1 - y0 };
}

function centroid(ring: number[][]): [number, number] {
  let x = 0;
  let y = 0;
  for (const p of ring) {
    x += p[0];
    y += p[1];
  }
  return [x / ring.length, y / ring.length];
}

/** Crujías del plano: ejes de columna (DWG) o anchos de apartamento, solo si el tramo cabe el texto. */
function bayChain(id: PlanId, b: Box): number[] | null {
  const cluster = (vals: number[], tol: number) => {
    const s = [...vals].sort((p, q) => p - q);
    const o: number[] = [];
    for (const v of s) {
      if (!o.length || v - o[o.length - 1] > tol) o.push(v);
      else o[o.length - 1] = (o[o.length - 1] + v) / 2;
    }
    return o;
  };
  const pick = (lines: number[], minGap: number) => {
    if (lines.length < 2) return null;
    const t = [lines[0]];
    for (const x of lines.slice(1)) if (x - t[t.length - 1] >= minGap) t.push(x);
    const last = lines[lines.length - 1];
    if (last - t[t.length - 1] >= minGap * 0.85) t.push(last);
    return t.length >= 3 ? t : null;
  };
  if (id === "N1") return pick(cluster((geom.columns as number[][]).map((c) => (c[0] + c[2]) / 2), 0.45), 4.2);
  if (id === "S1" || id === "S2" || id === "S3") return pick(cluster(LEVEL_BY_ID[id].columns.map((c) => (c[0] + c[2]) / 2), 0.45), 4.2);
  if (id === "CUB") return null;
  const boxes = apartments(id).map((a) => ringBox(a.ring)).sort((p, q) => p.x0 - q.x0);
  const south = boxes.filter((q) => (q.y0 + q.y1) / 2 < (b.y0 + b.y1) / 2);
  if (south.length < 3) return null;
  const ticks = [south[0].x0];
  for (let i = 0; i < south.length; i++) {
    if (i > 0 && (south[i].x0 - south[i - 1].x1 > 1.6 || south[i].x0 < south[i - 1].x1 - 0.4)) return null;
    if (south[i].x1 - south[i].x0 < 3.2) return null;
    ticks.push(south[i].x1);
  }
  return ticks;
}

function merge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  const ok = geos.filter(Boolean);
  if (!ok.length) return null;
  if (ok.length === 1) return ok[0];
  return mergeGeometries(ok, false);
}

const noRay = () => undefined;

function inkMat(color: number, depth: boolean) {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: depth, depthWrite: false });
  return m;
}

function addMesh(parent: THREE.Object3D, geo: THREE.BufferGeometry | null, mat: THREE.Material, order: number) {
  if (!geo) return;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.planDraw = true;
  mesh.renderOrder = order;
  mesh.raycast = noRay;
  parent.add(mesh);
}

function segGeo(x0: number, z0: number, x1: number, z1: number, y: number, t = 0.03) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const L = Math.hypot(dx, dz);
  if (L < 0.02) return null;
  const g = new THREE.BoxGeometry(L, 0.012, t);
  g.rotateY(-Math.atan2(dz, dx));
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return g;
}

function textPlate(text: string, x: number, y: number, z: number, h: number, depth: boolean) {
  const lines = text.split("\n");
  const longest = Math.max(...lines.map((s) => s.length), 1);
  const tw = Math.max(h * 1.4, longest * h * 0.58);
  const th = h * (0.35 + lines.length * 1.05);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.max(128, 64 * lines.length);
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, c.width, c.height);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const size = lines.length > 1 ? 54 : 64;
  g.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  g.lineWidth = 10;
  g.strokeStyle = "rgba(255,252,247,0.94)";
  g.fillStyle = "#2a211c";
  lines.forEach((line, i) => {
    const yy = c.height / 2 + (i - (lines.length - 1) / 2) * (size + 10);
    g.strokeText(line, c.width / 2, yy);
    g.fillText(line, c.width / 2, yy);
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: depth, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.y = -1;
  mesh.userData.planDraw = true;
  mesh.renderOrder = depth ? 5 : 8;
  mesh.raycast = noRay;
  return mesh;
}

export interface Plantas {
  isOn: () => boolean;
  level: () => PlanId | null;
  explode: () => number;
  shown: () => number;
  frames: () => number;
  enter: (level: PlanId) => void;
  exit: () => void;
  setLevel: (id: PlanId | null, snap?: boolean) => void;
  setExplode: (t: number, snap?: boolean) => void;
  sync: (dt: number) => void;
  onChange: (fn: () => void) => void;
  badge: () => string;
}

export function createPlantas(o: {
  world: THREE.Group;
  levels: Record<string, THREE.Group>;
  persp: THREE.PerspectiveCamera;
  orbit: OrbitControls;
  scene: THREE.Scene;
  canvas: HTMLCanvasElement;
  guides: THREE.Object3D;
  reduceMotion: boolean;
}): Plantas {
  const { world, levels, persp, orbit, scene, canvas, guides } = o;
  const anchor = new THREE.Group();
  anchor.name = "plan-n1";
  world.add(anchor);

  const notesOf = new Map<PlanId, THREE.Group>();
  const boundsOf = new Map<PlanId, Box>();

  const dimMat = inkMat(DIM, false);

  function baseY(id: PlanId) {
    return PLAN_CATALOG.find((q) => q.id === id)?.z ?? 0;
  }
  function noteY(id: PlanId) {
    // Just above the finished floor so the 3D detail stays visible and the cota sits on the plan.
    return id === "CUB" ? baseY(id) + 4.2 : baseY(id) + 0.42;
  }

  function levelBounds(id: PlanId): Box {
    if (id === "N1") {
      const pts: number[][] = [];
      for (const ring of geom.walls as number[][][]) for (const p of ring) pts.push(p);
      for (const c of geom.columns as number[][]) pts.push([c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]);
      return ringBox(pts);
    }
    if (id === "S1" || id === "S2" || id === "S3") {
      const L = LEVEL_BY_ID[id];
      return ringBox(L.outline);
    }
    if (id === "CUB") {
      const rings = ROOF_PLAN.walls.map((w) => w.ring);
      if (rings.length) return unionBox(rings.map(ringBox));
      const slab = plan("P7").slab;
      return slab ? ringBox(slab) : { x0: 0, y0: 0, x1: 28, y1: 46, w: 28, d: 46 };
    }
    const slab = plan(id).slab;
    if (slab && slab.length) return ringBox(slab);
    return unionBox(plan(id).walls.map((w) => ringBox(w.ring)));
  }

  function parentOf(id: PlanId) {
    if (id === "N1") return anchor;
    return levels[id] ?? anchor;
  }

  function buildNotes(id: PlanId) {
    const g = new THREE.Group();
    g.name = "plan-notes";
    g.userData.planDraw = true;
    g.visible = false;
    parentOf(id).add(g);
    notesOf.set(id, g);
    const b = levelBounds(id);
    boundsOf.set(id, b);
    const y = noteY(id);
    const dims: THREE.BufferGeometry[] = [];
    const pushSeg = (list: THREE.BufferGeometry[], x0: number, z0: number, x1: number, z1: number, yy = y) => {
      const s = segGeo(x0, z0, x1, z1, yy);
      if (s) list.push(s);
    };
    const slash = (list: THREE.BufferGeometry[], x: number, z: number) => {
      pushSeg(list, x - 0.11, z - 0.11, x + 0.11, z + 0.11);
    };

    const ySouth = b.y0 - 2.4;
    const yChain = b.y0 - 5.8;
    const xWest = b.x0 - 2.15;
    const witness = (x: number, z0: number, z1: number) => {
      const dir = Math.sign(z1 - z0) || -1;
      pushSeg(dims, x, z0 + dir * 0.22, x, z1 + dir * 0.22);
    };
    witness(b.x0, b.y0, ySouth);
    witness(b.x1, b.y0, ySouth);
    pushSeg(dims, b.x0, ySouth, b.x1, ySouth);
    slash(dims, b.x0, ySouth);
    slash(dims, b.x1, ySouth);
    const south = textPlate(fmtM(b.w), (b.x0 + b.x1) / 2, y + 0.04, ySouth - 0.85, 1.15, false);
    if (south) g.add(south);

    const wDir = -1;
    pushSeg(dims, b.x0 + wDir * 0.22, b.y0, xWest + wDir * 0.15, b.y0);
    pushSeg(dims, b.x0 + wDir * 0.22, b.y1, xWest + wDir * 0.15, b.y1);
    pushSeg(dims, xWest, b.y0, xWest, b.y1);
    slash(dims, xWest, b.y0);
    slash(dims, xWest, b.y1);
    const west = textPlate(fmtM(b.d), xWest - 1.7, y + 0.04, (b.y0 + b.y1) / 2, 1.15, false);
    if (west) g.add(west);

    const xTicks = bayChain(id, b);
    if (xTicks) {
      for (const x of xTicks) witness(x, b.y0, yChain);
      pushSeg(dims, xTicks[0], yChain, xTicks[xTicks.length - 1], yChain);
      for (const x of xTicks) slash(dims, x, yChain);
      for (let i = 0; i < xTicks.length - 1; i++) {
        const w = xTicks[i + 1] - xTicks[i];
        if (w < 3.2) continue;
        const t = textPlate(fmt(w), (xTicks[i] + xTicks[i + 1]) / 2, y + 0.04, yChain - 0.85, 0.95, false);
        if (t) g.add(t);
      }
    }

    if (id === "S1" || id === "S2" || id === "S3") {
      const L = LEVEL_BY_ID[id];
      const cellNote = L.stalls.length ? "Celda 5,00 × 2,50" : "";
      const gateW = L.ramp.gx1 - L.ramp.gx0;
      const gate = textPlate(`Puerta ${fmt(gateW)} · rampa 4,50`, (L.ramp.gx0 + L.ramp.gx1) / 2, y + 0.06, Math.min(b.y1 - 1.4, L.ramp.y0 + 1.6), 0.78, false);
      if (gate) g.add(gate);
      const left = L.stalls.filter((s) => s.back === "x0");
      const right = L.stalls.filter((s) => s.back === "x1");
      const gaps: Array<{ w: number; x0: number; x1: number; y: number }> = [];
      for (const a of left) {
        const ay0 = Math.min(a.rect[1], a.rect[3]);
        const ay1 = Math.max(a.rect[1], a.rect[3]);
        const ax = Math.max(a.rect[0], a.rect[2]);
        for (const r of right) {
          const by0 = Math.min(r.rect[1], r.rect[3]);
          const by1 = Math.max(r.rect[1], r.rect[3]);
          const overlap = Math.min(ay1, by1) - Math.max(ay0, by0);
          if (overlap < 1.2) continue;
          const bx = Math.min(r.rect[0], r.rect[2]);
          const w = bx - ax;
          if (w < 3 || w > 10) continue;
          gaps.push({ w, x0: ax, x1: bx, y: (Math.max(ay0, by0) + Math.min(ay1, by1)) / 2 });
        }
      }
      if (gaps.length >= 2) {
        gaps.sort((p, q) => p.w - q.w);
        const aisle = gaps[Math.floor(gaps.length / 2)];
        pushSeg(dims, aisle.x0, aisle.y, aisle.x1, aisle.y, y + 0.02);
        slash(dims, aisle.x0, aisle.y);
        slash(dims, aisle.x1, aisle.y);
        const at = textPlate(cellNote ? `Pasillo ${fmtM(aisle.w)}\n${cellNote}` : `Pasillo ${fmtM(aisle.w)}`, (aisle.x0 + aisle.x1) / 2, y + 0.08, aisle.y + 0.85, 0.7, false);
        if (at) g.add(at);
      }
      for (const [mx, my] of L.motos) {
        const t = textPlate("Motos", mx, y + 0.04, my, 0.5, true);
        if (t) g.add(t);
      }
    }

    if (id !== "N1" && id !== "CUB" && id !== "S1" && id !== "S2" && id !== "S3") {
      const tid = id as TowerId;
      const rooms = detailedRooms(tid);
      const taken: Array<{ x: number; y: number; rx: number; ry: number }> = [];
      const blocked = (x: number, yy: number, rx: number, ry: number) => taken.some((t) => Math.abs(t.x - x) < t.rx + rx && Math.abs(t.y - yy) < t.ry + ry);
      const claim = (x: number, yy: number, rx: number, ry: number) => taken.push({ x, y: yy, rx, ry });
      for (const a of apartments(tid)) {
        const pos = a.areaLabel ?? a.labelPos ?? centroid(a.ring);
        if (blocked(pos[0], pos[1], 1.5, 0.7)) continue;
        const t = textPlate(a.id, pos[0], y + 0.08, pos[1], 0.82, true);
        if (t) {
          g.add(t);
          claim(pos[0], pos[1], 1.5, 0.7);
        }
      }
      const ordered = [...plan(tid).rooms].sort((p, q) => rankRoom(p.name) - rankRoom(q.name));
      for (const r of ordered) {
        if (/balc[oó]n/i.test(r.name)) continue;
        const hit = rooms.find((q) => pointInRingT(r.x, r.y, q.ring)) ?? null;
        const label = roomText(r.name, hit);
        const lines = label.split("\n").length;
        const rx = Math.max(1.05, label.length * 0.16);
        const ry = lines > 1 ? 0.7 : 0.42;
        if (blocked(r.x, r.y, rx, ry)) continue;
        const t = textPlate(label, r.x, y + 0.05, r.y, lines > 1 ? 0.42 : 0.5, true);
        if (t) {
          g.add(t);
          claim(r.x, r.y, rx, ry);
        }
      }
    }

    addMesh(g, merge(dims), dimMat, 6);
    return g;
  }

  for (const id of STACK) buildNotes(id);

  /** Cielos rasos de los apartamentos (aptCeiling). Tapan la planta desde arriba; solo se ocultan en este modo. */
  const ceilings: THREE.Object3D[] = [];
  let ceilingsReady = false;
  function hideCeilings() {
    if (!ceilingsReady) {
      for (const id of ["P2", "P3", "P4", "P5", "P6", "P7"] as const) {
        for (const g of [levels[id], levels[`${id}i`]]) {
          g?.traverse((obj) => {
            if (obj.name.includes("aptCeiling")) ceilings.push(obj);
          });
        }
      }
      ceilingsReady = true;
    }
    for (const obj of ceilings) obj.visible = false;
  }
  function showCeilings() {
    for (const obj of ceilings) obj.visible = true;
  }

  let moved: THREE.Object3D[] = [];
  let parkHidden: THREE.Object3D[] = [];
  let cars: THREE.Object3D[] = [];
  const landings: Array<{ obj: THREE.Object3D; floor: PlanId }> = [];
  let labels: THREE.Object3D | null = null;
  let labelsVis = false;
  let guidesVis = false;

  let on = false;
  let isolated: PlanId | null = "N1";
  let explode = 0;
  let shown = 0;
  let frames = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((fn) => fn());

  function isPark(obj: THREE.Object3D) {
    return PARK_MATS.has(obj.name) || obj.name.startsWith("pk");
  }
  function roofs() {
    return (scene.userData.roofs ?? []) as THREE.Object3D[];
  }
  function spread(i: number, t: number): Off {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return { x: col * 40 * t, y: i * 7.5 * t, z: row * 58 * t };
  }
  function offOf(id: PlanId): Off {
    const t = isolated && shown < 0.004 ? 0 : shown;
    return spread(Math.max(0, STACK.indexOf(id)), t);
  }
  function showing(id: PlanId) {
    if (!isolated || shown > 0.012 || explode > 0.012) return true;
    return isolated === id;
  }
  const tagLayer = document.getElementById("planTags");
  const scaleBar = document.querySelector<HTMLElement>("#planScale i");
  const scaleText = document.querySelector<HTMLElement>("#planScale b");
  const badgeEl = document.getElementById("levelBadge");
  const chipEl = document.querySelector("#modeChip span");
  const v = new THREE.Vector3();

  let camKey = "";
  function placeCamera() {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let lift = 0;
    let n = 0;
    for (const id of STACK) {
      if (!showing(id)) continue;
      const b = boundsOf.get(id);
      if (!b) continue;
      const off = offOf(id);
      x0 = Math.min(x0, b.x0 + off.x);
      x1 = Math.max(x1, b.x1 + off.x);
      y0 = Math.min(y0, b.y0 + off.z);
      y1 = Math.max(y1, b.y1 + off.z);
      lift += baseY(id) + off.y;
      n++;
    }
    if (!n) return;
    const all = !isolated || shown > 0.02;
    const pad = all ? 8 : 9;
    x0 -= pad;
    x1 += pad;
    y0 -= pad + 3;
    y1 += pad;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const z = lift / n;
    const span = Math.max(x1 - x0, y1 - y0, 20);
    // Same steep aerial as the existing sótano view (the reference capture): the whole plate,
    // wall faces and shadows, from the park side. A little higher so the cotas fit.
    const pull = all ? span / 55 : 1;
    persp.fov = 46;
    persp.near = 0.15;
    persp.far = Math.max(900, span * 8);
    persp.position.set(cx - 16 * pull, z + 32 * pull, -(cy - 24 * pull));
    orbit.target.set(cx, z + 0.8, -cy);
    persp.updateProjectionMatrix();
    orbit.update();
  }

  function projectTags() {
    if (!tagLayer) return;
    const multi = !isolated || shown > 0.08 || explode > 0.08;
    if (!multi) {
      for (const el of [...tagLayer.children]) (el as HTMLElement).hidden = true;
      return;
    }
    const want: Array<{ id: PlanId; x: number; y: number; text: string }> = [];
    for (const id of STACK) {
      if (!showing(id)) continue;
      const b = boundsOf.get(id);
      const host = parentOf(id);
      if (!b || !host) continue;
      host.updateWorldMatrix(true, false);
      v.set((b.x0 + b.x1) / 2, noteY(id), b.y1 + 1.1);
      host.localToWorld(v);
      v.project(persp);
      if (v.z > 1) continue;
      const cat = PLAN_CATALOG.find((q) => q.id === id)!;
      want.push({
        id,
        x: (v.x * 0.5 + 0.5) * canvas.clientWidth,
        y: (-v.y * 0.5 + 0.5) * canvas.clientHeight,
        text: `${cat.name} · ${fmtN(cat.z).replace(/^N/, "N ")}`,
      });
    }
    const nodes = [...tagLayer.children] as HTMLElement[];
    while (nodes.length < want.length) {
      const el = document.createElement("div");
      el.className = "plan-tag";
      tagLayer.appendChild(el);
      nodes.push(el);
    }
    nodes.forEach((el, i) => {
      const w = want[i];
      if (!w) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      el.textContent = w.text;
      el.style.left = `${w.x}px`;
      el.style.top = `${w.y}px`;
    });
  }

  function applyFrame(dt: number) {
    const k = o.reduceMotion ? 1 : 1 - Math.exp(-Math.max(0.001, dt) * 8);
    shown += (explode - shown) * k;
    if (Math.abs(explode - shown) < 0.0008) shown = explode;
    const all = !isolated || shown > 0.012 || explode > 0.012;
    for (const id of STACK) {
      const vis = all || isolated === id;
      const off = offOf(id);
      if (id !== "N1") {
        const g = levels[id];
        if (g) g.position.set(off.x, off.y, off.z);
        if (id !== "CUB" && id !== "S1" && id !== "S2" && id !== "S3") {
          const inn = levels[`${id}i`];
          const det = levels[`${id}d`];
          if (inn) {
            inn.position.set(off.x, off.y, off.z);
            inn.visible = vis;
          }
          if (det) {
            det.position.set(off.x, off.y, off.z);
            det.visible = vis;
          }
        }
        if (g) g.visible = vis;
      } else {
        anchor.position.set(off.x, off.y, off.z);
        anchor.visible = vis;
      }
      const notes = notesOf.get(id);
      if (notes) notes.visible = vis;
    }
    const p2 = offOf("P2");
    for (const r of roofs()) r.position.set(p2.x, p2.y, p2.z);
    for (const r of roofs()) r.visible = all || isolated === "P2";
    const s1c = levels.S1c;
    if (s1c) s1c.visible = false;
    for (const L of landings) {
      const off = offOf(L.floor);
      L.obj.visible = all || isolated === L.floor;
      if (L.obj.name.startsWith("lift-landing")) {
        // liftView.update just wrote the door slide on x; the geometry itself is in plan metres
        const slide = L.obj.position.x;
        L.obj.userData.planLeaf = slide;
        L.obj.position.set(off.x + slide, off.y, off.z);
      } else L.obj.position.set(off.x, off.y, off.z);
    }
    for (const c of cars) c.visible = false;
    if (labels) labels.visible = all || isolated === "N1";
    // El cielo raso de cada apartamento tapa el interior desde arriba. La losa de N+4.20 no es ese techo.
    hideCeilings();

    const key = `${isolated ?? "*"}|${shown.toFixed(3)}`;
    if (key !== camKey) {
      camKey = key;
      placeCamera();
    }
    if (scaleBar && scaleText) {
      const dist = persp.position.distanceTo(orbit.target);
      const mpp = (2 * Math.tan((persp.fov * Math.PI) / 360) * dist) / Math.max(1, canvas.clientHeight);
      const steps = [1, 2, 5, 10, 20, 50];
      const want = 110 * mpp;
      let metres = steps[0];
      for (const s of steps) if (Math.abs(Math.log(s / want)) < Math.abs(Math.log(metres / want))) metres = s;
      scaleBar.style.width = `${Math.max(36, metres / mpp)}px`;
      scaleText.textContent = `${metres} m`;
    }
    projectTags();
    if (chipEl) chipEl.textContent = "Plantas";
    if (badgeEl) badgeEl.innerHTML = badge();
    frames++;
  }

  function badge() {
    if (!isolated || shown > 0.02 || explode > 0.02) {
      const pct = Math.round(shown * 100);
      return `<b>Todas las plantas</b> · ${pct === 0 ? "torre armada" : `separadas ${pct} %`}`;
    }
    const cat = PLAN_CATALOG.find((q) => q.id === isolated)!;
    return `<b>${cat.name}</b> · ${fmtN(cat.z).replace(/^N/, "N ")}`;
  }

  return {
    isOn: () => on,
    level: () => (shown > 0.02 || explode > 0.02 ? null : isolated),
    explode: () => explode,
    shown: () => shown,
    frames: () => frames,
    badge,
    onChange: (fn) => listeners.add(fn),
    setLevel: (id, snap = true) => {
      isolated = id;
      if (id) explode = 0;
      if (snap) shown = explode;
      camKey = "";
      emit();
    },
    setExplode: (t, snap = false) => {
      const v = Math.min(1, Math.max(0, t));
      if (v > 0.012 && isolated) isolated = null;
      explode = v;
      if (snap) shown = explode;
      emit();
    },
    enter: (level) => {
      if (on) return;
      on = true;
      frames = 0;
      isolated = level;
      explode = 0;
      shown = 0;
      camKey = "";
      guidesVis = guides.visible;
      guides.visible = false;
      const levelSet = new Set<THREE.Object3D>(Object.values(levels));
      moved = [];
      for (const c of [...world.children]) {
        if (c === anchor || c === guides || levelSet.has(c)) continue;
        if ((c as THREE.Light).isLight) continue;
        if (c.userData.roof || c.name === "roof") continue;
        if (/^lift-/.test(c.name)) continue;
        if (isPark(c)) continue;
        moved.push(c);
      }
      for (const c of moved) anchor.add(c);
      labels = anchor.getObjectByName("labels") ?? world.getObjectByName("labels") ?? null;
      labelsVis = labels?.visible ?? false;
      if (labels) labels.visible = true;
      parkHidden = [];
      for (const c of [...world.children]) {
        if (isPark(c)) {
          parkHidden.push(c);
          c.visible = false;
        }
      }
      cars = [];
      landings.length = 0;
      for (const c of world.children) {
        if (/^lift-[AB]$/.test(c.name)) {
          cars.push(c);
          c.visible = false;
        }
        const m = /^lift-(?:landing|stop)-[AB]-(S[123]|N1|P[2-7])$/.exec(c.name);
        if (m) landings.push({ obj: c, floor: m[1] as PlanId });
      }
      emit();
    },
    exit: () => {
      if (!on) return;
      on = false;
      anchor.position.set(0, 0, 0);
      for (const id of STACK) {
        const g = levels[id];
        if (g) g.position.set(0, 0, 0);
        const inn = levels[`${id}i`];
        const det = levels[`${id}d`];
        if (inn) inn.position.set(0, 0, 0);
        if (det) det.position.set(0, 0, 0);
        const notes = notesOf.get(id);
        if (notes) notes.visible = false;
      }
      for (const r of roofs()) r.position.set(0, 0, 0);
      for (const L of landings) {
        if (L.obj.name.startsWith("lift-landing")) L.obj.position.set((L.obj.userData.planLeaf as number | undefined) ?? 0, 0, 0);
        else L.obj.position.set(0, 0, 0);
      }
      for (const c of moved) world.add(c);
      moved = [];
      for (const c of parkHidden) c.visible = true;
      parkHidden = [];
      for (const c of cars) c.visible = true;
      cars = [];
      showCeilings();
      if (labels) labels.visible = labelsVis;
      guides.visible = guidesVis;
      camKey = "";
      if (tagLayer) for (const el of [...tagLayer.children]) (el as HTMLElement).hidden = true;
    },
    sync: (dt) => {
      if (!on) return;
      applyFrame(dt);
    },
  };
}

function rankRoom(name: string) {
  const n = name.toLowerCase();
  if (/escalera|vacio|vacío|shut|t[eé]cnic|ascensor/.test(n)) return 0;
  if (/pasillo|hall|corredor/.test(n)) return 1;
  if (/sala|comedor|cocina/.test(n)) return 2;
  return 3;
}

function shortName(name: string) {
  const key = name.trim().toLowerCase();
  const map: Record<string, string> = {
    "hab 1": "Hab 1",
    "hab 2": "Hab 2",
    "hab 3": "Hab 3",
    "hab 2 ppl": "Hab 2",
    "hab 3 ppl": "Hab ppl",
    "hab ppl": "Hab ppl",
    baño: "Baño",
    bano: "Baño",
    cocina: "Cocina",
    sala: "Sala",
    comedor: "Comedor",
    estudio: "Estudio",
    ropas: "Ropas",
    balcon: "Balcón",
    balcón: "Balcón",
    escalera: "Escalera",
    vacio: "Vacío",
    vacío: "Vacío",
    patio: "Patio",
    "shut de basura": "Shut",
    "cuartos tecnicos": "Cuarto técnico",
    "hall de acceso": "Hall",
    pasillo: "Pasillo",
  };
  return map[key] ?? name.trim();
}

function roomText(name: string, room: X01Room | null) {
  const n = shortName(name);
  if (!room) return n;
  const small = Math.min(room.w, room.l);
  if (/pasillo|hall/i.test(name)) return `${n} ${fmt(small)}`;
  if (Math.min(room.w, room.l) >= 2.8 && Math.max(room.w, room.l) >= 3.2) return `${n}\n${fmt(room.w)} × ${fmt(room.l)}`;
  return n;
}

function detailedRooms(id: TowerId): X01Room[] {
  const out: X01Room[] = [];
  for (const a of apartments(id)) {
    const suf = a.id.slice(-2);
    const rooms = suf === "01" ? X01_ROOMS : suf === "02" ? X02_ROOMS : suf === "03" ? X03_ROOMS : p2RoomsFor(a.id, a.sheetArea ?? a.area);
    if (rooms) out.push(...rooms);
  }
  return out;
}
