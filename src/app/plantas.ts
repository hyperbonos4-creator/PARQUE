/**
 * Modo Plantas: una planta ortográfica por nivel, con cotas sacadas de la geometría,
 * y una explosión que separa los pisos (en vertical y en planta) para verlos todos desde arriba.
 * No reemplaza la vista 3D: al salir se devuelve la cámara, los materiales y la visibilidad.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { X01_ROOMS, type X01Room } from "../apto201.ts";
import { X02_ROOMS } from "../apto202.ts";
import { X03_ROOMS } from "../apto203.ts";
import { p2RoomsFor } from "../aptosP2.ts";
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { DOORS, type DoorLeaf } from "../doors.ts";
import { LEVEL_BY_ID, PARKING_DOORS } from "../parking.ts";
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
/** Corte de plano, por debajo del dintel (2,10) y por encima de los techos de los carros (~1,62). */
const CUT = 1.9;
const DIM = 0x8a2e24;
const POCHE = 0x2a2622;
const DOOR_INK = 0x5c4636;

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

function shapeAt(ring: number[][], holes: number[][][], y: number): THREE.BufferGeometry | null {
  if (ring.length < 3) return null;
  try {
    const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
    for (const h of holes) if (h.length >= 3) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  } catch {
    return null;
  }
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
  ortho: THREE.OrthographicCamera;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  canvas: HTMLCanvasElement;
  guides: THREE.Object3D;
  setShadows: (on: boolean) => void;
  reduceMotion: boolean;
}): Plantas {
  const { world, levels, ortho, renderer, scene, canvas, guides } = o;
  const anchor = new THREE.Group();
  anchor.name = "plan-n1";
  world.add(anchor);

  const floorPlane = new Map<PlanId, THREE.Plane>();
  for (const id of STACK) floorPlane.set(id, new THREE.Plane(new THREE.Vector3(0, -1, 0), 0));
  const boxPlanes = [0, 1, 2, 3].map(() => new THREE.Plane());
  const notesOf = new Map<PlanId, THREE.Group>();
  const boundsOf = new Map<PlanId, Box>();

  const dimMat = inkMat(DIM, false);
  const pocheMat = inkMat(POCHE, true);
  const doorMat = inkMat(DOOR_INK, true);

  function baseY(id: PlanId) {
    return PLAN_CATALOG.find((q) => q.id === id)?.z ?? 0;
  }
  function cutY(id: PlanId) {
    return id === "CUB" ? baseY(id) + 8 : baseY(id) + CUT;
  }
  function noteY(id: PlanId) {
    return id === "CUB" ? baseY(id) + 3.2 : cutY(id) + 0.06;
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
    const geos: THREE.BufferGeometry[] = [];
    const doors: THREE.BufferGeometry[] = [];
    const dims: THREE.BufferGeometry[] = [];
    const pushSeg = (list: THREE.BufferGeometry[], x0: number, z0: number, x1: number, z1: number, yy = y) => {
      const s = segGeo(x0, z0, x1, z1, yy);
      if (s) list.push(s);
    };
    const slash = (list: THREE.BufferGeometry[], x: number, z: number) => {
      pushSeg(list, x - 0.11, z - 0.11, x + 0.11, z + 0.11);
    };

    if (id !== "N1" && id !== "CUB") {
      const rings: Array<{ ring: number[][]; holes: number[][][] }> = [];
      if (id === "S1" || id === "S2" || id === "S3") {
        const L = LEVEL_BY_ID[id];
        for (const w of L.walls) rings.push({ ring: w, holes: [] });
        for (const c of L.columns) rings.push({ ring: [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]], holes: [] });
      } else {
        for (const w of plan(id).walls) {
          if (w.railing) continue;
          rings.push({ ring: w.ring, holes: w.holes ?? [] });
        }
      }
      for (const r of rings) {
        const s = shapeAt(r.ring, r.holes, y - 0.05);
        if (s) geos.push(s);
      }
    }

    const addDoor = (h: [number, number], closed: [number, number], open: [number, number]) => {
      pushSeg(doors, h[0], h[1], closed[0], closed[1], y + 0.02);
      const a0 = Math.atan2(closed[1] - h[1], closed[0] - h[0]);
      let sweep = Math.atan2(open[1] - h[1], open[0] - h[0]) - a0;
      while (sweep > Math.PI) sweep -= Math.PI * 2;
      while (sweep < -Math.PI) sweep += Math.PI * 2;
      if (Math.abs(sweep) < 0.25 || Math.abs(sweep) > 2) return;
      const rad = Math.hypot(closed[0] - h[0], closed[1] - h[1]);
      if (rad < 0.35 || rad > 1.35) return;
      const n = 8;
      for (let i = 0; i < n; i++) {
        const t0 = a0 + (sweep * i) / n;
        const t1 = a0 + (sweep * (i + 1)) / n;
        pushSeg(doors, h[0] + Math.cos(t0) * rad, h[1] + Math.sin(t0) * rad, h[0] + Math.cos(t1) * rad, h[1] + Math.sin(t1) * rad, y + 0.02);
      }
    };
    if (id === "P2" || id === "P3" || id === "P4" || id === "P5" || id === "P6" || id === "P7") {
      for (const d of plan(id).doors) addDoor(d.hinge, d.closed, d.open);
    } else if (id === "CUB") {
      for (const d of ROOF_PLAN.doors) addDoor(d.hinge, d.closed, d.open);
    } else {
      const leaves: DoorLeaf[] = [];
      if (id === "N1") for (const d of DOORS) if (d.kind !== "gate") leaves.push(...d.leaves);
      if (id === "S1" || id === "S2" || id === "S3") for (const d of PARKING_DOORS) if (d.kind !== "gate" && d.id.startsWith(id)) leaves.push(...d.leaves);
      for (const leaf of leaves) {
        const r = leaf.rect;
        const rw = Math.abs(r.x1 - r.x0);
        const rd = Math.abs(r.y1 - r.y0);
        if (rw * rd > 1.6 || Math.max(rw, rd) < 0.2) continue;
        const s = shapeAt(
          [
            [r.x0, r.y0],
            [r.x1, r.y0],
            [r.x1, r.y1],
            [r.x0, r.y1],
          ],
          [],
          y + 0.02,
        );
        if (s) doors.push(s);
      }
    }

    const ySouth = b.y0 - 2.05;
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
    const south = textPlate(fmtM(b.w), (b.x0 + b.x1) / 2, y + 0.04, ySouth - 0.62, 0.72, false);
    if (south) g.add(south);

    const wDir = -1;
    pushSeg(dims, b.x0 + wDir * 0.22, b.y0, xWest + wDir * 0.15, b.y0);
    pushSeg(dims, b.x0 + wDir * 0.22, b.y1, xWest + wDir * 0.15, b.y1);
    pushSeg(dims, xWest, b.y0, xWest, b.y1);
    slash(dims, xWest, b.y0);
    slash(dims, xWest, b.y1);
    const west = textPlate(fmtM(b.d), xWest - 1.35, y + 0.04, (b.y0 + b.y1) / 2, 0.72, false);
    if (west) g.add(west);

    if (id === "S1" || id === "S2" || id === "S3") {
      const L = LEVEL_BY_ID[id];
      const dimsSt = L.stalls.map((s) => {
        const w = Math.abs(s.rect[2] - s.rect[0]);
        const d = Math.abs(s.rect[3] - s.rect[1]);
        return [Math.min(w, d), Math.max(w, d)] as const;
      });
      let cellNote = "";
      if (dimsSt.length) {
        dimsSt.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        const mid = dimsSt[Math.floor(dimsSt.length / 2)];
        cellNote = `Celda ${fmt(mid[0])} × ${fmt(mid[1])}`;
      }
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
        const at = textPlate(cellNote ? `Pasillo ${fmtM(aisle.w)}\n${cellNote}` : `Pasillo ${fmtM(aisle.w)}`, (aisle.x0 + aisle.x1) / 2, y + 0.08, aisle.y + 0.85, 0.5, false);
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

    addMesh(g, merge(geos), pocheMat, 2);
    addMesh(g, merge(doors), doorMat, 3);
    addMesh(g, merge(dims), dimMat, 6);
    return g;
  }

  for (const id of STACK) buildNotes(id);

  const clones: THREE.Material[] = [];
  let moved: THREE.Object3D[] = [];
  let parkHidden: THREE.Object3D[] = [];
  let cars: THREE.Object3D[] = [];
  const landings: Array<{ obj: THREE.Object3D; floor: PlanId }> = [];
  let labels: THREE.Object3D | null = null;
  let labelsVis = false;
  let guidesVis = false;
  let bg: THREE.Color | THREE.Texture | null = null;
  let fog: THREE.Fog | THREE.FogExp2 | null = null;
  let envI = 0.55;
  let sun: THREE.DirectionalLight | null = null;
  let sunI = 1;
  let clipLocal = false;
  const fill = new THREE.DirectionalLight(0xfff7ef, 0);
  fill.position.set(16, 90, -22);
  fill.target.position.set(16, 0, -22);

  let on = false;
  let isolated: PlanId | null = "N1";
  let explode = 0;
  let shown = 0;
  let zoom = 1;
  const pan = { x: 0, z: 0 };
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
  function clipMesh(mesh: THREE.Mesh, id: PlanId) {
    if (mesh.userData.planOrig) return;
    const plane = floorPlane.get(id);
    if (!plane || id === "CUB") return;
    const orig = mesh.material;
    const wrap = (mat: THREE.Material) => {
      const c = mat.clone();
      c.clippingPlanes = [...(mat.clippingPlanes ?? []), plane];
      c.clipShadows = true;
      clones.push(c);
      return c;
    };
    mesh.userData.planOrig = orig;
    mesh.material = Array.isArray(orig) ? orig.map(wrap) : wrap(orig);
  }
  function unclip(mesh: THREE.Mesh) {
    if (!mesh.userData.planOrig) return;
    mesh.material = mesh.userData.planOrig as THREE.Material | THREE.Material[];
    delete mesh.userData.planOrig;
  }
  function skipClip(obj: THREE.Object3D) {
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (p.userData.planDraw || p.name === "labels" || p.name === "plan-notes") return true;
    }
    return false;
  }
  function clipRoot(root: THREE.Object3D, id: PlanId) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || skipClip(mesh)) return;
      clipMesh(mesh, id);
    });
  }
  function unclipRoot(root: THREE.Object3D) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) unclip(mesh);
    });
  }

  const tagLayer = document.getElementById("planTags");
  const scaleBar = document.querySelector<HTMLElement>("#planScale i");
  const scaleText = document.querySelector<HTMLElement>("#planScale b");
  const badgeEl = document.getElementById("levelBadge");
  const chipEl = document.querySelector("#modeChip span");
  const v = new THREE.Vector3();

  let drag: { x: number; y: number; px: number; pz: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (!on || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, px: pan.x, pz: pan.z };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!on || !drag) return;
    const mpp = (ortho.right - ortho.left) / Math.max(1, canvas.clientWidth);
    pan.x = drag.px - (e.clientX - drag.x) * mpp;
    pan.z = drag.pz + (e.clientY - drag.y) * mpp;
  });
  window.addEventListener("pointerup", () => {
    drag = null;
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!on) return;
      e.preventDefault();
      zoom = Math.min(5, Math.max(0.22, zoom * Math.exp(e.deltaY * 0.00105)));
    },
    { passive: false },
  );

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
      v.project(ortho);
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
            // Fachada menuda (balaustradas, plantas de fachada): en la explosión tapa el plano y pesa el cuadro.
            det.visible = vis && !all;
          }
        }
        if (g) g.visible = vis;
      } else {
        anchor.position.set(off.x, off.y, off.z);
        anchor.visible = vis;
      }
      const notes = notesOf.get(id);
      if (notes) notes.visible = vis;
      const plane = floorPlane.get(id);
      if (plane) plane.constant = cutY(id) + off.y;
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

    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    const margin = 5.2 + shown * 4;
    for (const id of STACK) {
      if (!(all || isolated === id)) continue;
      const b = boundsOf.get(id);
      if (!b) continue;
      const off = offOf(id);
      x0 = Math.min(x0, b.x0 + off.x);
      x1 = Math.max(x1, b.x1 + off.x);
      const zs = -(b.y1 + off.z);
      const zn = -(b.y0 + off.z);
      z0 = Math.min(z0, zs);
      z1 = Math.max(z1, zn);
    }
    x0 -= margin;
    x1 += margin + 1.5;
    // North (world −z) clears the header when every floor is on screen; south clears the toolbar.
    z0 -= margin + shown * 16;
    z1 += margin + 6;
    boxPlanes[0].set(new THREE.Vector3(1, 0, 0), -x0);
    boxPlanes[1].set(new THREE.Vector3(-1, 0, 0), x1);
    boxPlanes[2].set(new THREE.Vector3(0, 0, 1), -z0);
    boxPlanes[3].set(new THREE.Vector3(0, 0, -1), z1);

    const aspect = Math.max(0.4, canvas.clientWidth / Math.max(1, canvas.clientHeight));
    let hw = (x1 - x0) / 2;
    let hh = (z1 - z0) / 2;
    if (hw / hh > aspect) hh = hw / aspect;
    else hw = hh * aspect;
    hw *= zoom;
    hh *= zoom;
    const cx = (x0 + x1) / 2 + pan.x;
    const cz = (z0 + z1) / 2 + pan.z;
    const tilt = shown * 0.14;
    const midY = STACK.reduce((s, id) => s + (showing(id) ? cutY(id) + offOf(id).y : 0), 0) / Math.max(1, STACK.filter((id) => showing(id)).length);
    ortho.near = 0.05;
    ortho.far = 2800;
    ortho.left = -hw;
    ortho.right = hw;
    ortho.top = hh;
    ortho.bottom = -hh;
    ortho.up.set(0, Math.sin(tilt) * 0.2, -1);
    ortho.position.set(cx, midY + Math.cos(tilt) * 120, cz + Math.sin(tilt) * 78);
    ortho.lookAt(cx, midY, cz);
    ortho.updateProjectionMatrix();
    if (scaleBar && scaleText) {
      const mpp = (ortho.right - ortho.left) / Math.max(1, canvas.clientWidth);
      const steps = [1, 2, 5, 10, 20, 50];
      const want = 120 * mpp;
      let metres = steps[0];
      for (const s of steps) if (Math.abs(Math.log(s / want)) < Math.abs(Math.log(metres / want))) metres = s;
      scaleBar.style.width = `${Math.max(36, metres / mpp)}px`;
      scaleText.textContent = `${metres} m`;
    }
    projectTags();
    if (chipEl) chipEl.textContent = "Plantas";
    if (badgeEl) badgeEl.innerHTML = badge();
    if (scene.environment) scene.environmentIntensity = 0.28;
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
      zoom = 1;
      pan.x = pan.z = 0;
      emit();
    },
    setExplode: (t, snap = false) => {
      const v = Math.min(1, Math.max(0, t));
      if (v > 0.012 && isolated) {
        isolated = null;
        zoom = 1;
        pan.x = pan.z = 0;
      }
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
      zoom = 1;
      pan.x = pan.z = 0;
      bg = scene.background;
      fog = scene.fog;
      envI = scene.environmentIntensity ?? 0.55;
      scene.background = new THREE.Color("#e7e1d8");
      scene.fog = null;
      guidesVis = guides.visible;
      guides.visible = false;
      clipLocal = renderer.localClippingEnabled;
      renderer.localClippingEnabled = true;
      renderer.clippingPlanes = boxPlanes;
      const suns: THREE.DirectionalLight[] = [];
      scene.traverse((obj) => {
        const light = obj as THREE.DirectionalLight;
        if (light.isDirectionalLight && light.castShadow) suns.push(light);
      });
      sun = suns[0] ?? null;
      if (sun) {
        sunI = sun.intensity;
        sun.intensity = 0.42;
      }
      scene.add(fill, fill.target);
      fill.intensity = 1.55;
      o.setShadows(false);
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
      for (const id of STACK) {
        if (id === "CUB") continue;
        if (id === "N1") clipRoot(anchor, "N1");
        else {
          const g = levels[id];
          if (g) clipRoot(g, id);
          if (levels[`${id}i`]) clipRoot(levels[`${id}i`], id);
          if (levels[`${id}d`]) clipRoot(levels[`${id}d`], id);
        }
      }
      for (const r of roofs()) clipRoot(r, "P2");
      for (const L of landings) clipRoot(L.obj, L.floor);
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
      if (labels) labels.visible = labelsVis;
      guides.visible = guidesVis;
      unclipRoot(world);
      for (const m of clones) m.dispose();
      clones.length = 0;
      renderer.clippingPlanes = [];
      renderer.localClippingEnabled = clipLocal;
      scene.background = bg;
      scene.fog = fog;
      if (scene.environment) scene.environmentIntensity = envI;
      if (sun) sun.intensity = sunI;
      fill.intensity = 0;
      scene.remove(fill, fill.target);
      if (tagLayer) for (const el of [...tagLayer.children]) (el as HTMLElement).hidden = true;
      drag = null;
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
