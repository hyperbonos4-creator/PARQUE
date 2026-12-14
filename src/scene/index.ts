import { serviceSigns } from "./torre/servicio.ts";
import { p2RoomSigns, x01RoomSigns, x02RoomSigns, x03RoomSigns } from "./torre/x01Signs.ts";
/**
 * Escena del Edificio Parque: arma todas las piezas (Nivel 1, fachadas, plazuela, terreno,
 * sótanos S1–S3), las agrupa por material en mallas fusionadas y devuelve la escena con sus
 * luces y el reflejo del porcelanato. Cada parte vive en su módulo (ver src/scene/README.md).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { LEAF_TO_DOOR } from "../doors.ts";
import { BALCONY_201, BALCONY_201_LEAF } from "../balcony201.ts";
import { BALCONY_202, BALCONY_202_LEAF } from "../balcony202.ts";
import { toP2 } from "../showroomFloors.ts";
import { SLIDERS_203_205 } from "../balcony203_207.ts";
import { SLIDERS_208_210, TERRACE_SLIDERS_P5 } from "../balcony208_210.ts";
import { N6_SLIDERS } from "../balconyN6.ts";
import { SHOWROOM_SHADOWLESS, SHOWROOM_TILE, showroomMaterials } from "./torre/showroom201.ts";
import { APT_LEAF_TO_DOOR, aptDoorHinges } from "../apartmentDoors.ts";
import { TOWER_LEAF_TO_DOOR, towerFireHinges } from "../towerDoors.ts";
import { apartmentAt, ceilingZ, floorZ, plan } from "../torre.ts";
import { TOWER_IDS } from "../vertical.ts";
import { ENTRY, RAMP } from "../front.ts";
import { PARKING_LEAF_TO_DOOR } from "../parking.ts";
import { D, W } from "../site.ts";
import { DOOR_HINGES, fireLeaf, techLeaf } from "./core/doorLeaves.ts";
import { type Bucket, type Put, box, pending, sanitize } from "./core/geometry.ts";
import { buildGuides, buildLabels } from "./core/labels.ts";
import { SHADOWLESS, TILE, materials } from "./core/materials.ts";
import { cullBelowMirror, makeFloorReflector } from "./core/reflector.ts";
import { chuteSign, exitSign, techSign, textSign } from "./core/signs.ts";
import { buildTerrain } from "./entorno/terreno.ts";
import { PK_SHADOWLESS, PK_TILE, buildParqueCocorna, parqueMaterials } from "./entorno/parqueCocorna.ts";
import { RAMP_FILL_BOTTOM, buildParkFront } from "./fachadas/parque.ts";
import { buildRearFront } from "./fachadas/posterior.ts";
import { setSwayTime } from "./garden.ts";
import { buildDressing, buildStructure, platesForRooms } from "./nivel1/estructura.ts";
import { buildPlazuela } from "./nivel1/plazuela.ts";
import { TOWER_GROUPS, buildTower } from "./torre/index.ts";
import { PARK_GATES, PARK_HINGES, PARK_LEVEL_GROUPS, buildParking, parkingMaterials } from "./sotanos/parkingScene.ts";
import { makePBR, makeTextures } from "./textures.ts";

export interface ParqueScene {
  scene: THREE.Scene;
  guides: THREE.Group;
  /** `doors`: swing amount 0..1 per door id (see doors.ts). */
  update: (t: number, doors?: Record<string, number>) => void;
  setShadows: (on: boolean) => void;
  /** Resolution of the sun shadow map (quality tiers, app/quality.ts). */
  setShadowMapSize: (n: number) => void;
  /** Planar reflection overlay of the porcelain floor (main.ts toggles/resizes it). */
  reflector: Reflector;
  /** Basement groups (S1, S2, S3 and S1c = underside of the N1 plate) and tower floors (P2…P7, CUB), for cutaways. */
  levels: Record<string, THREE.Group>;
  /**
   * Warm room downlights of the tower floor `floor` (null: none) around plan (x, y): the fixed
   * pool follows the walker, fading in/out over ~0.3 s (dt = 0: snap, for stills).
   */
  roomLights: (floor: string | null, x: number, y: number, dt: number) => void;
}

/** Point lights of the apartment rooms: constant count (see roomLights). */
export const ROOM_LIGHT_POOL = 8;
function nearest<T extends { x: number; y: number }>(list: T[], x: number, y: number, n: number): T[] {
  const d = list.map((p) => [(p.x - x) ** 2 + (p.y - y) ** 2, p] as const);
  d.sort((a, b) => a[0] - b[0]);
  return d.slice(0, n).map((q) => q[1]);
}

export function createScene(): ParqueScene {
  pending.length = 0;
  const tex = makeTextures();
  const pbrSet = makePBR();
  const mats = { ...materials(tex, pbrSet), ...parkingMaterials(pbrSet.concreto), ...showroomMaterials(), ...parqueMaterials() };
  Object.assign(TILE, SHOWROOM_TILE, PK_TILE);
  for (const n of SHOWROOM_SHADOWLESS) SHADOWLESS.add(n);
  for (const n of PK_SHADOWLESS) SHADOWLESS.add(n);
  const bucket: Bucket = new Map();
  const put: Put = (name, geo) => {
    const list = bucket.get(name);
    if (list) list.push(geo);
    else bucket.set(name, [geo]);
  };

  const scene = new THREE.Scene();
  // Background + environment: generated warm late-afternoon sky (scripts/make-sky.py), set in main.ts.
  scene.background = new THREE.Color("#d9c6bd");
  scene.fog = new THREE.Fog("#ded2ca", 90, 230);

  buildStructure(put);
  buildParkFront(put);
  buildRearFront(put);
  buildDressing(put);
  buildPlazuela(put);
  pending.push(...platesForRooms());
  buildTerrain(put);
  // (t63) Parque Principal de Cocorná al frente: calles adoquinadas, parque, kiosco, iglesia,
  // Casa de la Cultura y montañas (entorno/parqueCocorna.ts). Nada a los costados del edificio.
  buildParqueCocorna(put);
  // Torre: Pisos 2–7 and the roof (src/scene/torre), one group per floor (P2…P7, CUB).
  buildTower(put);
  // Sótanos S1–S3 (src/parkingScene.ts): one group per level, see ParqueScene.levels.
  const parkPending: Array<[string, THREE.Object3D]> = [];
  buildParking(put, { box, fireLeaf, techLeaf, exitSign, techSign, chuteSign, textSign }, { x0: ENTRY.x0, x1: ENTRY.x1, y1: RAMP.y1, bottom: RAMP_FILL_BOTTOM }, parkPending);
  const levels: Record<string, THREE.Group> = {};
  for (const id of [...PARK_LEVEL_GROUPS, ...TOWER_GROUPS]) {
    const g = new THREE.Group();
    g.name = `level-${id}`;
    levels[id] = g;
  }
  for (const [id, obj] of parkPending) levels[id].add(obj);
  // placas del shut y de los cuartos técnicos (P2–P7), cada una en el grupo de su piso
  for (const [id, obj] of serviceSigns()) levels[id].add(obj);
  // rótulos temporales de verificación del 201 retirados: el 201 es ahora showroom (showroom201.ts)
  void x01RoomSigns;
  // rótulos temporales de verificación del 202 (Luisa 11-dic-2026: comparar medidas con el DWG)
  // rótulos temporales del 202 retirados: el 202 es ahora showroom (showroom202.ts)
  void x02RoomSigns;
  // rótulos temporales de verificación del 203 (Luisa 11-dic-2026: medir el 203 contra el DWG)
  // rótulos temporales del 203 retirados: el 203 es ahora showroom (showroom203_207.ts)
  void x03RoomSigns;
  // rótulos temporales de verificación de los aptos 204–210 (Luisa 11-dic-2026: todo el Piso 2 contra el DWG)
  for (const [id, obj] of p2RoomSigns()) levels[id].add(obj);

  const roofs: THREE.Mesh[] = [];
  const leaves: THREE.Mesh[] = [];
  const gates: THREE.Mesh[] = [];
  const sliders: THREE.Mesh[] = [];
  const casters: THREE.Mesh[] = [];
  const towerHinges = { ...towerFireHinges(floorZ), ...aptDoorHinges(floorZ) };
  for (const [name, geos] of bucket) {
    const [part0, mat0] = name.includes(":") ? name.split(":") : [name, null];
    const at = part0.indexOf("@");
    const level = at > 0 ? part0.slice(0, at) : null;
    const part = at > 0 ? part0.slice(at + 1) : part0;
    // "S1@part:material", "P3@material" (tower: the bucket is the material) or "material"
    const matName = mat0 ?? part;
    if (!mats[matName]) throw new Error(`scene: material "${matName}" (${name}) not defined`);
    const cleaned = geos.map((g) => sanitize(g, TILE[matName] ?? 0));
    const merged = cleaned.length === 1 ? cleaned[0] : mergeGeometries(cleaned, false);
    const mesh = new THREE.Mesh(merged ?? cleaned[0], mats[matName]);
    mesh.name = name;
    const hinge = (level && (PARK_HINGES[part] ?? towerHinges[part])) || (!level ? DOOR_HINGES[part] : undefined);
    if (hinge) {
      mesh.position.set(hinge[0], hinge[5] ?? 0, hinge[1]);
      mesh.userData.leafSign = hinge[2];
      mesh.userData.baseYaw = hinge[4] ?? 0;
      mesh.userData.swing = (hinge as number[])[6] ?? Math.PI / 2;
      mesh.userData.doorId = PARKING_LEAF_TO_DOOR[part] ?? TOWER_LEAF_TO_DOOR[part] ?? APT_LEAF_TO_DOOR()[part] ?? LEAF_TO_DOOR[part];
      leaves.push(mesh);
    }
    if (toP2(part) === BALCONY_201_LEAF) {
      // corrediza del balcón del 201: la hoja corre +x detrás de la fija (mismo DoorState que las batientes)
      mesh.userData.doorId = part.replace(/-slide$/, ""); // P2-balcon / P3-balcon-301 / P4-balcon-401
      mesh.userData.slide = BALCONY_201.slide;
      sliders.push(mesh);
    }
    const s203 = SLIDERS_203_205.find((q) => q.leaf === toP2(part)) ?? (level === "P5" ? TERRACE_SLIDERS_P5 : level === "P6" || level === "P7" ? N6_SLIDERS : SLIDERS_208_210).find((q) => q.leaf === toP2(part));
    if (s203) {
      // corredizas de los balcones 203–205: la hoja corre −x detrás de la fija
      mesh.userData.doorId = part.replace(/-slide$/, "");
      mesh.userData.slide = s203.slide;
      sliders.push(mesh);
    }
    if (toP2(part) === BALCONY_202_LEAF) {
      // corrediza del balcón del 202: la hoja corre −x detrás de la fija
      mesh.userData.doorId = part.replace(/-slide$/, "");
      mesh.userData.slide = BALCONY_202.slide;
      sliders.push(mesh);
    }
    const gate = level ? PARK_GATES[part] : undefined;
    if (gate) {
      // rolling gate: slides up into the slab; everything above the ceiling is clipped away
      // (world y is plan height: the mirrored world group only flips z)
      const m = (mats[matName] as THREE.MeshStandardMaterial).clone();
      m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), gate.top)];
      m.clipShadows = true;
      mesh.material = m;
      mesh.userData.doorId = PARKING_LEAF_TO_DOOR[part];
      mesh.userData.gateLift = gate.lift;
      gates.push(mesh);
    }
    mesh.castShadow = !SHADOWLESS.has(matName);
    mesh.receiveShadow = name !== "glow" && name !== "wash" && name !== "halo";
    if (mesh.castShadow) casters.push(mesh);
    if (name === "roof") {
      mesh.userData.roof = true;
      roofs.push(mesh);
    }
    const parent = level ? levels[level] : scene;
    parent.add(mesh);
    if (!merged) for (const extra of cleaned.slice(1)) parent.add(new THREE.Mesh(extra, mats[matName]));
  }
  for (const id of [...PARK_LEVEL_GROUPS, ...TOWER_GROUPS]) scene.add(levels[id]);
  // Warm downlights in each apartment room (Almendra's interior exposure). Only their spots are
  // kept per floor: a FIXED pool of ROOM_LIGHT_POOL point lights (always in the scene, always
  // visible) is moved to the rooms nearest the walker each frame. The number of point lights
  // never changes, so no shader is recompiled when the walker changes floor (with one light per
  // room, ~86 per floor were shown/hidden with each floor's interior: every lit material was
  // recompiled on every stair arrival — Luisa 11-dic-2026 "se congela cuando subo las escaleras"
  // — and every fragment looped over 88 lights).
  const roomSpots: Record<string, Array<{ x: number; y: number; z: number; i: number }>> = {};
  for (const id of TOWER_IDS) {
    if (!levels[`${id}i`]) continue;
    const z0 = floorZ(id);
    const seen = new Set<string>();
    const list: Array<{ x: number; y: number; z: number; i: number }> = [];
    for (const r of plan(id).rooms) {
      const n = r.name.toLowerCase();
      if (/vacio|vacío|escalera|shut|tecnico|ascensor|balc[oó]n|terraza/.test(n)) continue;
      if (!apartmentAt(id, r.x, r.y)) continue;
      const key = `${r.x.toFixed(1)},${r.y.toFixed(1)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const wet = /baño|bano|cocina|ropas/.test(n);
      list.push({ x: r.x, y: r.y, z: Math.min(z0 + 2.4, ceilingZ(id) - 0.18), i: wet ? 3.6 : 6.4 });
    }
    roomSpots[id] = list;
  }
  const roomPool = Array.from({ length: ROOM_LIGHT_POOL }, () => {
    const light = new THREE.PointLight("#fff1d4", 0, 5.8, 2);
    light.castShadow = false;
    light.position.set(0, -50, 0);
    // directly in the scene root (moved into `world` below): the cutaways skip lights
    scene.add(light);
    return { light, spot: null as null | { x: number; y: number; z: number; i: number }, k: 0 };
  });
  scene.userData.roofs = roofs;
  for (const obj of pending) scene.add(obj);

  const labels = buildLabels();
  labels.name = "labels";
  scene.add(labels);
  const guides = buildGuides();
  guides.visible = false;
  scene.add(guides);

  // Lighting mood of the renders: low warm sun from the park side, soft lilac sky fill,
  // warm bounce from the ground; lanterns and downlights add the warm glows.
  // (dic-2026) sun and ground bounce a touch less saturated: the stucco read too pink and the
  // whites took the same tint; still a late-afternoon warmth.
  scene.add(new THREE.HemisphereLight(0xd5d8e0, 0xc4b29a, 0.55));
  const sun = new THREE.DirectionalLight(0xffe6cf, 1.85);
  sun.position.set(W * 0.45 - 30, 17, D * 0.35 - 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 2, far: 130 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.025; // tighter contact shadows at planters, frames and thresholds
  sun.shadow.radius = 4;
  sun.target.position.set(W * 0.45, 1.4, D * 0.35);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xfff0e0, 0.32);
  fill.position.set(W + 30, 12, -25);
  scene.add(fill);

  // Plan coordinates are a math frame (x right, y up on the sheet). Everything above is
  // built with world z = plan y, which is a mirror image in three's right-handed frame,
  // so the whole site sits in one group with z mirrored: world z = -plan y.
  // three.js flips the face winding for negative-determinant objects automatically.
  const world = new THREE.Group();
  world.name = "world";
  world.scale.z = -1;
  for (const child of [...scene.children]) world.add(child);
  scene.add(world);
  const reflector = makeFloorReflector();
  scene.add(reflector);
  // the reflection pass skips what lies wholly below the porcelain plane (clipped there anyway)
  cullBelowMirror(reflector, world);

  type Spot = { x: number; y: number; z: number; i: number };
  let want: Spot[] = [];
  let wantKey: { floor: string | null; x: number; y: number } = { floor: "\u0000", x: NaN, y: NaN };
  /** The `want` list the pool fully converged to (roomLights returns early while it holds). */
  let settled: Spot[] | null = null;
  let shader: { uniforms: { uTime: { value: number } } } | null = null;
  const jet = scene.getObjectByName("jet");
  return {
    scene,
    guides,
    reflector,
    levels,
    setShadows(on: boolean) {
      sun.castShadow = on;
      for (const m of casters) m.castShadow = on;
    },
    setShadowMapSize(n: number) {
      if (sun.shadow.mapSize.x === n) return;
      sun.shadow.mapSize.set(n, n);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
    roomLights(floor: string | null, x: number, y: number, dt: number) {
      // the rooms nearest the walker (squared plan distance): re-sorted only when the floor
      // changed or the walker moved more than 5 cm, not on every frame
      if (floor !== wantKey.floor || Math.abs(x - wantKey.x) > 0.05 || Math.abs(y - wantKey.y) > 0.05) {
        const spots = (floor && roomSpots[floor]) || [];
        wantKey = { floor, x, y };
        want = spots.length ? nearest(spots, x, y, ROOM_LIGHT_POOL) : [];
      }
      // all settled (every wanted light at full, the others off): nothing to ease
      if (settled === want && dt > 0) return;
      const rate = dt > 0 ? 1 - Math.exp(-dt * 8) : 1;
      for (const s of roomPool) if (s.spot && !want.includes(s.spot)) s.k *= 1 - rate;
      for (const w of want) {
        if (roomPool.some((s) => s.spot === w)) continue;
        const free = roomPool.find((s) => !s.spot || (!want.includes(s.spot) && s.k < 0.02));
        if (!free) continue;
        free.spot = w;
        free.k = dt > 0 ? 0 : 1;
      }
      for (const s of roomPool) {
        if (s.spot && want.includes(s.spot)) s.k += (1 - s.k) * rate;
        if (s.spot && s.k < 0.005 && !want.includes(s.spot)) s.spot = null;
        if (s.spot) s.light.position.set(s.spot.x, s.spot.z, s.spot.y);
        s.light.intensity = s.spot ? s.spot.i * s.k : 0;
      }
      settled = roomPool.every((s) => (s.spot ? want.includes(s.spot) && s.k > 0.999 : true)) && want.every((w) => roomPool.some((s) => s.spot === w)) ? want : null;
    },
    update(t: number, doors: Record<string, number> = {}) {
      setSwayTime(t);
      // Every door of the building (one system, doors.ts): each leaf swings up to 90°.
      for (const m of leaves) {
        const amt = doors[m.userData.doorId] ?? 0;
        m.rotation.y = (m.userData.baseYaw ?? 0) - m.userData.leafSign * amt * (m.userData.swing ?? Math.PI / 2);
      }
      for (const m of sliders) m.position.x = (doors[m.userData.doorId] ?? 0) * m.userData.slide;
      for (const m of gates) {
        const amt = doors[m.userData.doorId] ?? 1;
        m.position.y = amt * m.userData.gateLift;
      }
      if (!shader) {
        const water = scene.getObjectByName("water") as THREE.Mesh | undefined;
        const mat = water?.material as THREE.MeshPhysicalMaterial | undefined;
        if (mat && !mat.userData.hooked) {
          mat.userData.hooked = true;
          mat.onBeforeCompile = (sh) => {
            sh.uniforms.uTime = { value: 0 };
            sh.vertexShader =
              "uniform float uTime;\n" +
              sh.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\ntransformed.z += sin(position.x*4.0+uTime*1.8)*0.012 + cos(position.y*3.2+uTime*1.3)*0.01;",
              );
            shader = sh as unknown as { uniforms: { uTime: { value: number } } };
          };
          mat.needsUpdate = true;
        }
      }
      if (shader) shader.uniforms.uTime.value = t;
      if (jet) jet.scale.y = 1 + Math.sin(t * 3.2) * 0.04;
    },
  };
}
