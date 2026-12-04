import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import geom from "./data/nivel1.geometry.json";
import { makeCollider, pointInRing, type CollisionGeom } from "./collision";
import { plazaObstacles, walkablePartitions } from "./plaza";
import { gappedFronts } from "./shopDoors";
import { DOORS, DOOR_BY_ID, DOOR_RAY_RANGE, DoorState, pickDoor } from "./doors";
import { createScene } from "./scene/index.ts";
import { texturesReady } from "./scene/textures.ts";
import { D, W, sampleGround, sideStairZ } from "./site";
import { FRONT_BARRIERS, FRONT_SOLID_ZONE } from "./front.ts";
import { LEVELS, LEVEL_BY_ID, PARKING_DOORS, levelCollision, levelGround, nextWalkLevel, rampZ, stallAt, type LevelId } from "./parking.ts";
import { FLOORS, LIFT_BUTTONS, LIFT_CARS, LIFT_DOOR_HALF, LIFT_FRONT_Y1, LiftSim, carInner, coreAt, groundOf, inLiftZone, walkFrame, type FloorId, type WalkerEnv } from "./vertical.ts";
import { buildLifts } from "./scene/circulacion/liftScene.ts";

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const canvas = $<HTMLCanvasElement>("#view");
if (!canvas) throw new Error("canvas");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
// vehicle gates roll up into the slab: clipped at the ceiling (scene.ts)
renderer.localClippingEnabled = true;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const { scene, guides, update, setShadows, reflector, levels: levelGroups } = createScene();

/**
 * Depth layers for surfaces that are coplanar by construction (t48): a wall face flush with a
 * slab edge, a column face flush with a wall, the N1 facade continuing a basement wall, a door
 * frame flush with its wall, grass under the street asphalt… Each material gets a fixed
 * polygonOffset (positive = pushed back), so where two different materials share a plane the
 * same one always wins and nothing flickers. zscan() verifies no equal-layer pair overlaps.
 */
const Z_LAYERS: Record<string, number> = {
  hazard: -3, steelFire: -2, parkCol: -1, voussoir: -1, frameBlack: -1,
  parkSlab: 1, plaza: 1, paver: 1, cableOrange: 1,
  parkCap: 2, stucco: 2, concrete: 3, parkFloor: 3, stone: 4, grass: 4, mortar: 5,
};
scene.traverse((o) => {
  const mesh = o as THREE.Mesh;
  if (!mesh.isMesh || !mesh.name) return;
  const key = mesh.name.slice(mesh.name.lastIndexOf(":") + 1);
  const layer = Z_LAYERS[key];
  if (!layer) return;
  for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
    if (m.polygonOffset) continue;
    m.polygonOffset = true;
    m.polygonOffsetFactor = layer;
    m.polygonOffsetUnits = layer;
  }
});

// Warm late-afternoon sky (scripts/make-sky.py): background and image-based light, so the
// glass reflects the pink-lit clouds like the renders.
const skyReady = new Promise<void>((resolve) => {
  new THREE.TextureLoader().load(
    `${import.meta.env.BASE_URL}tex/cielo.jpg`,
    (sky) => {
      sky.mapping = THREE.EquirectangularReflectionMapping;
      sky.colorSpace = THREE.SRGBColorSpace;
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(sky).texture;
      scene.environmentIntensity = 0.55;
      pmrem.dispose();
      scene.background = sky;
      scene.backgroundIntensity = 0.95;
      resolve();
    },
    undefined,
    () => resolve(),
  );
});

// near 0.10 (t48): the depth buffer keeps ~25 % more precision at 5–30 m than with 0.08
const persp = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 400);
const ortho = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 200);
let camera: THREE.Camera = persp;

const orbit = new OrbitControls(persp, canvas);
orbit.target.set(W * 0.48, 1.6, D * 0.4);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.minDistance = 1.4;
orbit.maxDistance = 110;
orbit.update();

const collider = makeCollider({
  ...(geom as unknown as CollisionGeom),
  fronts: gappedFronts(geom.fronts),
  partitions: walkablePartitions(geom.partitions),
  obstacles: [...plazaObstacles(), ...FRONT_BARRIERS.map((r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]])],
  solidZone: FRONT_SOLID_ZONE,
  // every door of the building: its closed leaves block the walk until the door is opened (E)
  doorLeaves: DOORS.flatMap((d) => d.leaves.map((l) => ({ id: d.id, ...l.rect }))),
});

// Basements S1–S3 (src/parking.ts): one collider per level, entered from the rear street
// through its opening; N1 keeps the collider above.
const levelColliders = Object.fromEntries(LEVELS.map((l) => [l.id, makeCollider(levelCollision(l))])) as Record<LevelId, ReturnType<typeof makeCollider>>;
const ALL_DOORS = [...DOORS, ...PARKING_DOORS];
const DOOR_LABEL: Record<string, string> = Object.fromEntries(ALL_DOORS.map((d) => [d.id, d.label]));
const doorsOf = (level: "N1" | LevelId) => (level === "N1" ? DOORS : PARKING_DOORS.filter((d) => d.id.startsWith(level)));

// ------------------------------------------------------------------ presets

type Preset = {
  id: string;
  label: string;
  caption: string;
  pos?: [number, number, number];
  target?: [number, number, number];
  plan?: boolean;
  levels?: boolean;
  walk?: boolean;
  /** Only reachable from the screenshot hooks (render comparisons). */
  hidden?: boolean;
  /** Vertical field of view (default 48°); the render presets match the renders' lens. */
  fov?: number;
  /** Vertical lens shift as a share of the frame height (architectural shift lens: straight verticals). */
  shift?: number;
  /** Menu group ("sotanos" go under their own heading, without number keys). */
  group?: string;
  /** Basement cutaway: hide Nivel 1 and the levels above this one. */
  cut?: LevelId;
  /** Walk mode starts on this basement level. */
  level?: LevelId;
};

const presets: Preset[] = [
  {
    id: "parque",
    label: "Fachada parque",
    caption: "Fachada al parque en N+0.00: dos ventanas en arco, vitrinas de un solo vidrio hasta el piso y el ingreso en arco con puerta de madera (AR_06 y decisión del cliente, 3-dic-2026).",
    pos: [17.6, 2.1, -19],
    target: [17.4, 2.0, 2],
  },
  {
    id: "posterior",
    label: "Calle posterior",
    caption: "Calle posterior en pendiente fuerte (N−1,70 a N−7,94, 19–28 %) con los vanos de S1, S2 y S3 y la escalera lateral de 1,70 m al descanso de N+0.00.",
    pos: [-5, 0.4, D + 14],
    target: [18, -2.2, D - 1],
  },
  {
    id: "plazoleta",
    label: "Plazuela",
    caption: "Recorrido por la plazuela: piso de porcelanato pulido con reflejo, fuente, bancas-jardinera, jardineras, mesas bistró, sombrillas, galería cubierta y las vitrinas de los locales. Esc vuelve a la órbita.",
    pos: [18.3, 1.6, 18.7],
    target: [15.2, 1.45, 24.6],
    walk: true,
  },
  {
    id: "banos",
    label: "Baños",
    caption: "Baños del Nivel 1 según AR_02 y el DWG: dos cabinas con sanitario (puertas de 0,80 m abiertas como en el plano) y el mesón de lavamanos junto a los shuts de basura.",
    pos: [22.33, 1.6, 25.3],
    target: [22.33, 1.2, 27.5],
    walk: true,
  },
  {
    id: "planta",
    label: "Planta nivel 1",
    caption: "Planta del Nivel 1 sin losa: 72 muros, 31 vitrinas y 40 columnas, registrados sobre la lámina AR_02.",
    plan: true,
  },
  {
    id: "corte",
    label: "Corte calles",
    caption: "Niveles N+4.20 a N−9.00 contra la calle posterior y los umbrales de las tres puertas.",
    pos: [-8, 1.5, D + 16],
    target: [16, -4, D - 1],
    levels: true,
  },
  {
    id: "general",
    label: "Vista general",
    caption: "Vista aérea del Nivel 1 entre el parque (abajo) y la calle posterior.",
    pos: [-16, 24, -20],
    target: [W * 0.55, 0, D * 0.42],
  },
  {
    id: "acceso",
    label: "Ingreso parque",
    caption: "Recorrido desde el ingreso del parque: el zaguán, el pasaje cubierto y al fondo la plazuela.",
    pos: [17.7, 1.6, -1.3],
    target: [17.7, 1.5, 12],
    walk: true,
  },
  {
    id: "render",
    label: "Como el render",
    caption: "Mismo encuadre que el render de la arquitecta (fachada al parque, Nivel 1, en oblicuo).",
    pos: [8.2, 1.5, -6.6],
    target: [17.2, 2.5, -0.6],
    fov: 55,
  },
  {
    id: "render-frontal",
    label: "Render frontal",
    caption: "Encuadre del render frontal de la fachada al parque.",
    pos: [19.9, 1.45, -12.6],
    target: [17.4, 1.45, 0],
    fov: 44,
    shift: 0.2,
    hidden: true,
  },
  {
    id: "render-posterior",
    label: "Render posterior",
    caption: "Encuadre del render de la fachada posterior.",
    pos: [30, 1.0, D + 11.6],
    target: [8, 1.6, D - 1],
    fov: 55,
    hidden: true,
  },
  ...LEVELS.map((l): Preset => ({
    id: `sotano-${l.id}`,
    label: `${l.label} ${fmtN(l.z)}`,
    caption: `${l.label} (${fmtN(l.z)}): ${l.stalls.length} parqueaderos de 5,00 × 2,50 m numerados y 2 zonas de motos según el DWG; rampa de ${l.ramp.run.toFixed(2)} m que ${l.ramp.dir} desde la calle posterior (${pct(Math.abs(l.ramp.grade))}, a nivel de lado a lado). Vista sin los niveles de encima.`,
    pos: [W * 0.5 - 13, l.z + 26, -12],
    target: [W * 0.5, l.z, D * 0.5],
    cut: l.id,
    group: "sotanos",
  })),
  {
    id: "escalera-comun",
    label: "Escalera común a los sótanos",
    caption: "Escalera común junto a los ascensores (AR_02): de la plazoleta baja por el mismo núcleo a S1, S2 y S3, 16 contrahuellas de 0,1875 por piso. E abre la puerta.",
    pos: [10.75, 0, 28.23],
    target: [14, 0, 28.23],
    walk: true,
    group: "sotanos",
  },
  {
    id: "escalera-emergencia",
    label: "Escalera de emergencia",
    caption: "Escalera de emergencia a la entrada de los baños (AR_02): puerta cortafuego, señalización de salida, pasamanos rojos y narices amarillas hasta S3. E abre la puerta.",
    pos: [20.3, 0, 21.96],
    target: [24, 0, 21.96],
    walk: true,
    group: "sotanos",
  },
  {
    id: "ascensor",
    label: "Ascensores (1 · S1 · S2 · S3)",
    caption: "Ascensores: E llama la cabina, adentro el panel (clic o teclas 1 = Nivel 1, 2 = S1, 3 = S2, 4 = S3) lleva al piso. Pisos 2–7 fuera del alcance (botones desactivados).",
    pos: [17.21, 0, 31.5],
    target: [17.21, 0, 28.5],
    walk: true,
    group: "sotanos",
  },
  ...LEVELS.map((l): Preset => ({
    id: `rampa-${l.id}`,
    label: `Entrar a ${l.id} a pie`,
    caption: `Desde la calle posterior por la puerta de ${l.label}: la rampa ${l.ramp.dir} ${pct(Math.abs(l.ramp.grade))} hasta ${fmtN(l.z)}. W para avanzar, Esc vuelve a la órbita.`,
    pos: [l.street.x, 0, l.street.y],
    target: [l.street.x, 0, l.street.y - 5],
    walk: true,
    group: "sotanos",
  })),
];

function fmtN(z: number) {
  return `N${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(2)}`;
}
function pct(v: number) {
  return `${(v * 100).toFixed(1).replace(".", ",")} %`;
}

const nav = $<HTMLElement>("#presets");
const hint = $<HTMLElement>("#hint");
const orbitBtn = $<HTMLButtonElement>("#orbit");
const walkBtns = [$<HTMLButtonElement>("#walk"), $<HTMLButtonElement>("#walk2")].filter(Boolean) as HTMLButtonElement[];
const levelsChk = $<HTMLInputElement>("#levels");
const tagsChk = $<HTMLInputElement>("#tTags");
const roofChk = $<HTMLInputElement>("#tRoof");
const shadowChk = $<HTMLInputElement>("#tShadows");
const qualitySel = $<HTMLSelectElement>("#quality");
const captionEl = $<HTMLElement>("#caption");
const fpEl = $<HTMLElement>("#fp");
const fpWhere = $<HTMLElement>("#fpWhere");
const fpSub = $<HTMLElement>("#fpSub");
const panel = $<HTMLElement>("#panel");
const tagsEl = $<HTMLElement>("#tags");

/** Presets and walk state are in plan coordinates [x, height, plan y]; the world mirrors y. */
const toWorld = (p: [number, number, number]) => new THREE.Vector3(p[0], p[1], -p[2]);

let mode: "orbit" | "walk" = "orbit";
let active = "parque";
/** Eye height over the floor in walk mode. */
const EYE = 1.6;
const walk = { x: 13.2, y: 13.2, yaw: 0.15, pitch: -0.04, vx: 0, vy: 0, eye: Number.NaN, h: Number.NaN, level: "N1" as "N1" | LevelId };

// ------------------------------------------------------------------ lifts + walker (src/vertical.ts)
const lifts = LIFT_CARS.map((c) => new LiftSim(c, "N1"));
const walkEnv: WalkerEnv = {
  n1: collider,
  levels: levelColliders,
  n1Ground: sampleGround,
  levelGround: (l, x, y) => levelGround(LEVEL_BY_ID[l], x, y),
  // only from the street (feet below the terrace): stepping out of the rear door onto the
  // terrace over the ramp openings must not drop the walker into S1 (t45)
  nextLevel: (l, x, y, h) => nextWalkLevel(l, x, y, h < -0.3),
  doorOpen: (id) => doorState.isOpen(id),
  lifts,
};
/** Feet height of the walker (lazy after a teleport: the floor of its level). */
function feetH() {
  if (!Number.isFinite(walk.h)) walk.h = walk.level === "N1" ? sampleGround(walk.x, walk.y) : levelGround(LEVEL_BY_ID[walk.level], walk.x, walk.y);
  return walk.h;
}
/** Floor under the walker: N1 height field, a basement and its ramp, a stair well, a lift car. */
const groundAt = (x: number, y: number) => groundOf(walkEnv, walk.level, x, y, feetH());
const activeCollider = () => (walk.level === "N1" ? collider : levelColliders[walk.level]);
const liftOf = (x: number, y: number) => lifts.find((l) => inLiftZone(l.car, x, y)) ?? null;
/** In a stair well or a lift car (the basements are visible / lit from there). */
const inVertical = () => mode === "walk" && (coreAt(walk.x, walk.y) !== null || liftOf(walk.x, walk.y) !== null);

// ------------------------------------------------------------------ basement cutaways
const levelNames = Object.keys(levelGroups);
let cut: LevelId | null = null;
/** A plan-like top view hook is active (no shadows, ceiling fixtures hidden). */
let topActive = false;
const savedVisible = new Map<THREE.Object3D, boolean>();
function setCut(level: LevelId | null) {
  if (level === cut) return;
  const world = scene.children.find((c) => c.name === "world");
  if (!world) return;
  // restore what the previous cutaway hid, then hide Nivel 1 and the levels above `level`
  for (const [o, v] of savedVisible) o.visible = v;
  savedVisible.clear();
  cut = level;
  if (!level) return;
  const idx = LEVELS.findIndex((l) => l.id === level);
  for (const c of world.children) {
    if (c instanceof THREE.Light) continue;
    const lvl = levelNames.find((n) => c === levelGroups[n]);
    const show = lvl !== undefined && lvl !== "S1c" && LEVELS.findIndex((l) => l.id === lvl) >= idx;
    if (!show) {
      savedVisible.set(c, c.visible);
      c.visible = false;
    } else c.visible = true;
  }
}

/** Exact ortho bounds of the top-view hook (kept through resizes), else the plan fit below. */
let orthoBounds: [number, number, number, number] | null = null;
function fitOrtho() {
  if (orthoBounds && topActive) {
    [ortho.left, ortho.right, ortho.top, ortho.bottom] = orthoBounds;
    ortho.updateProjectionMatrix();
    return;
  }
  const aspect = window.innerWidth / window.innerHeight;
  const halfH = Math.max(27, 21 / aspect);
  const halfW = halfH * aspect;
  ortho.left = -halfW;
  ortho.right = halfW;
  ortho.top = halfH;
  ortho.bottom = -halfH;
  ortho.updateProjectionMatrix();
}

let quality: "auto" | "high" | "fast" = "auto";
let pixelRatio = Math.min(window.devicePixelRatio, 1.75);
function applyQuality() {
  const fast = quality === "fast";
  pixelRatio = fast ? 1 : Math.min(window.devicePixelRatio, quality === "high" ? 2 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  syncReflector();
  renderer.setSize(window.innerWidth, window.innerHeight);
  const shadows = !fast && (shadowChk?.checked ?? true);
  renderer.shadowMap.enabled = shadows;
  setShadows(shadows);
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m) m.needsUpdate = true;
  });
}

let lensShift = 0;
function applyShift() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (lensShift) persp.setViewOffset(w, h, 0, -lensShift * h, w, h);
  else persp.clearViewOffset();
}

const noReflection = new URLSearchParams(location.search).has("sinreflejo");
/** Floor-reflection target: ~0.7x the drawing buffer width, square, clamped (porcelain floor). */
function syncReflector() {
  const n = Math.min(1600, Math.max(640, Math.round(window.innerWidth * pixelRatio * 0.7)));
  reflector.getRenderTarget().setSize(n, n);
}

function resize() {
  syncReflector();
  renderer.setSize(window.innerWidth, window.innerHeight);
  persp.aspect = window.innerWidth / window.innerHeight;
  applyShift();
  persp.updateProjectionMatrix();
  fitOrtho();
}
window.addEventListener("resize", resize);

function setPressed(btn: HTMLElement | null | undefined, on: boolean) {
  if (!btn) return;
  btn.classList.toggle("on", on);
  btn.setAttribute("aria-pressed", String(on));
}

function setMode(next: "orbit" | "walk") {
  const was = mode;
  mode = next;
  if (next === "walk" && lensShift) {
    lensShift = 0;
    applyShift();
    persp.updateProjectionMatrix();
  }
  orbit.enabled = next === "orbit" && active !== "planta";
  setPressed(orbitBtn, next === "orbit");
  for (const b of walkBtns) setPressed(b, next === "walk");
  document.body.classList.toggle("walking", next === "walk");
  if (fpEl) fpEl.hidden = next !== "walk";
  if (hint) {
    hint.textContent =
      next === "walk"
        ? "W A S D o flechas para caminar · arrastra para mirar · Shift corre · E abre/cierra la puerta · Esc vuelve a la órbita."
        : "Arrastra para girar · rueda o pellizco para acercar · clic derecho o dos dedos para desplazar · teclas 1–7 cambian la vista.";
  }
  if (next === "walk") {
    closePanel();
    canvas!.focus({ preventScroll: true });
  }
  if (was === "walk" && next === "orbit") {
    // Leave the camera where the walk ended and orbit around a point ahead of it.
    keys.clear();
    joy.x = joy.y = 0;
    const ahead = new THREE.Vector3(Math.sin(walk.yaw) * 6, -0.2, -Math.cos(walk.yaw) * 6);
    orbit.target.copy(persp.position).add(ahead);
    orbit.target.y = Math.max(0.8, orbit.target.y);
    persp.position.y += 0.6;
    persp.position.addScaledVector(ahead, -0.35);
    orbit.update();
  }
}

let captionTimer = 0;
function showCaption(p: Preset) {
  if (!captionEl) return;
  captionEl.innerHTML = `<b>${p.label}</b><p>${p.caption}</p>`;
  captionEl.classList.add("show");
  window.clearTimeout(captionTimer);
  captionTimer = window.setTimeout(() => captionEl.classList.remove("show"), 4200);
}

function setRoofVisible(on: boolean) {
  const roofs = (scene.userData.roofs ?? []) as THREE.Object3D[];
  for (const roof of roofs) roof.visible = on && !cut;
}

function applyPreset(p: Preset, opts: { caption?: boolean } = {}) {
  active = p.id;
  restoreTop();
  setCut(p.cut ?? null);
  for (const n of [nav, $<HTMLElement>("#presetsSotanos")]) n?.querySelectorAll<HTMLButtonElement>("button").forEach((b) => setPressed(b, b.dataset.id === p.id));
  guides.visible = Boolean(p.levels);
  if (levelsChk) levelsChk.checked = guides.visible;
  setRoofVisible(!p.plan && (roofChk?.checked ?? true));
  const labels = scene.getObjectByName("labels");
  if (labels) labels.visible = Boolean(p.plan);
  if (opts.caption !== false) showCaption(p);
  if (p.plan) {
    setMode("orbit");
    orbit.enabled = false;
    camera = ortho;
    ortho.position.set(W / 2, 90, -D / 2);
    ortho.up.set(0, 0, -1);
    ortho.lookAt(W / 2, 0, -D / 2);
    fitOrtho();
    scene.fog = null;
    return;
  }
  scene.fog = new THREE.Fog("#e2cfc4", 90, 230);
  // Leave walk mode first, so its "orbit around where you stood" does not override the preset.
  if (!p.walk && mode === "walk") setMode("orbit");
  camera = persp;
  persp.fov = p.fov ?? 48;
  lensShift = p.walk ? 0 : p.shift ?? 0;
  applyShift();
  persp.updateProjectionMatrix();
  if (!p.pos || !p.target) return;
  persp.position.copy(toWorld(p.pos));
  orbit.target.copy(toWorld(p.target));
  orbit.update();
  if (p.walk) {
    walk.x = p.pos[0];
    walk.y = p.pos[2];
    walk.level = p.level ?? "N1";
    walk.vx = walk.vy = 0;
    walk.eye = Number.NaN;
    walk.h = Number.NaN;
    const dx = p.target[0] - p.pos[0];
    const dz = p.target[2] - p.pos[2];
    walk.yaw = Math.atan2(dx, dz);
    walk.pitch = -0.06;
    setMode("walk");
  } else {
    setMode("orbit");
  }
}

const navSot = $<HTMLElement>("#presetsSotanos");
presets.forEach((p, i) => {
  if (p.hidden) return;
  if (p.group === "sotanos") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.textContent = p.label;
    b.dataset.id = p.id;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      applyPreset(p);
      document.body.classList.remove("menu-open");
    });
    (navSot ?? nav)?.appendChild(b);
    return;
  }
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn";
  b.innerHTML = `${p.label}<span class="k" aria-hidden="true">${i + 1}</span>`;
  b.dataset.id = p.id;
  b.setAttribute("aria-pressed", "false");
  b.setAttribute("aria-keyshortcuts", String(i + 1));
  b.addEventListener("click", () => {
    applyPreset(p);
    document.body.classList.remove("menu-open");
  });
  nav?.appendChild(b);
});

function enterWalk() {
  if (active === "planta" || camera !== persp) {
    applyPreset(presets.find((p) => p.id === "acceso")!);
    return;
  }
  // Start on the ground below the orbit camera if it is walkable, else at the park entrance.
  const x = persp.position.x;
  const y = -persp.position.z;
  const inside = x > -18 && x < W + 14 && y > -22 && y < D + 16 && !geom.rooms.some((r) => pointInRing(x, y, r.polygon));
  if (inside && persp.position.y < 6 && !cut) {
    walk.level = "N1";
    walk.x = x;
    walk.y = y;
    walk.vx = walk.vy = 0;
    walk.eye = Number.NaN;
    walk.h = Number.NaN;
    const dir = new THREE.Vector3().subVectors(orbit.target, persp.position);
    walk.yaw = Math.atan2(dir.x, -dir.z);
    walk.pitch = -0.05;
    setMode("walk");
  } else {
    applyPreset(presets.find((p) => p.id === "acceso")!);
  }
}

orbitBtn?.addEventListener("click", () => {
  if (active === "planta") applyPreset(presets[0]);
  setMode("orbit");
});
for (const b of walkBtns) b.addEventListener("click", () => (mode === "walk" ? setMode("orbit") : enterWalk()));
$<HTMLButtonElement>("#fpExit")?.addEventListener("click", () => setMode("orbit"));
levelsChk?.addEventListener("change", () => (guides.visible = levelsChk.checked));
roofChk?.addEventListener("change", () => setRoofVisible(roofChk.checked && active !== "planta"));
tagsChk?.addEventListener("change", () => tagsEl?.classList.toggle("off", !tagsChk.checked));
shadowChk?.addEventListener("change", applyQuality);
qualitySel?.addEventListener("change", () => {
  quality = qualitySel.value as typeof quality;
  autoDropped = false;
  applyQuality();
});

const menuBtn = $<HTMLButtonElement>("#menuBtn");
menuBtn?.addEventListener("click", () => {
  const open = !document.body.classList.contains("menu-open");
  document.body.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
});

const approx = $<HTMLElement>("#approx");
const infoBtn = $<HTMLButtonElement>("#infoBtn");
function setApprox(open: boolean) {
  if (!approx) return;
  approx.hidden = !open;
  if (open) $<HTMLButtonElement>("#approxClose")?.focus();
  else infoBtn?.focus();
}
infoBtn?.addEventListener("click", () => setApprox(true));
$<HTMLButtonElement>("#approxClose")?.addEventListener("click", () => setApprox(false));
approx?.addEventListener("click", (e) => {
  if (e.target === approx) setApprox(false);
});

// ------------------------------------------------------------------ input

const keys = new Set<string>();
const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);

// One keydown listener for views, modes and walking.
window.addEventListener("keydown", (e) => {
  const t = e.target as HTMLElement | null;
  if (t && (t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement)) return;
  if (e.key === "Escape") {
    if (approx && !approx.hidden) setApprox(false);
    else if (mode === "walk") setMode("orbit");
    else closePanel();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  // in a lift car the number keys are its buttons: 1 Nivel 1, 2 S1, 3 S2, 4 S3
  const car = mode === "walk" ? liftOf(walk.x, walk.y) : null;
  if (car && !e.repeat && /^Digit[1-4]$|^Numpad[1-4]$/.test(e.code)) {
    car.press((["N1", "S1", "S2", "S3"] as FloorId[])[Number(e.code.slice(-1)) - 1]);
    liftView.refresh();
    return;
  }
  if (Number.isInteger(n) && n >= 1 && n <= presets.length && !presets[n - 1].hidden && !e.repeat) {
    applyPreset(presets[n - 1]);
    return;
  }
  if (mode === "walk" && MOVE_KEYS.has(e.code)) {
    keys.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyE") doorAction();
  else if (e.code === "KeyF") enterWalk();
  else if (e.code === "KeyO") setMode("orbit");
  else if (e.code === "KeyN" && levelsChk) {
    levelsChk.checked = !levelsChk.checked;
    guides.visible = levelsChk.checked;
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

// Drag to look (mouse, pen and touch) while walking.
let look: { id: number; x: number; y: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "walk" || look) return;
  look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!look || e.pointerId !== look.id) return;
  const k = e.pointerType === "touch" ? 0.0045 : 0.0035;
  walk.yaw += (e.clientX - look.x) * k;
  walk.pitch -= (e.clientY - look.y) * k;
  walk.pitch = Math.max(-0.9, Math.min(0.7, walk.pitch));
  look.x = e.clientX;
  look.y = e.clientY;
});
let lookStart: { x: number; y: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  lookStart = { x: e.clientX, y: e.clientY };
});
const liftRay = new THREE.Raycaster();
/** A click (no drag) on a lift button: car panel or landing call. */
function clickLift(e: PointerEvent) {
  if (mode !== "walk" || !lookStart || Math.hypot(e.clientX - lookStart.x, e.clientY - lookStart.y) > 5) return;
  const r = canvas!.getBoundingClientRect();
  liftRay.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), persp);
  liftRay.far = 2.6;
  const hit = liftRay.intersectObjects(liftView.targets, false)[0];
  if (hit) liftButton(hit.object.userData as { lift: number; floor?: FloorId; action?: string; disabled?: boolean });
}
const endLook = (e: PointerEvent) => {
  if (e.type === "pointerup") clickLift(e);
  if (look && e.pointerId === look.id) look = null;
};
canvas.addEventListener("pointerup", endLook);
canvas.addEventListener("pointercancel", endLook);

// Touch joystick.
const joyEl = $<HTMLElement>("#joy");
const joyKnob = joyEl?.querySelector<HTMLElement>("i") ?? null;
const joy = { x: 0, y: 0, id: -1 };
function joyMove(e: PointerEvent) {
  if (!joyEl || e.pointerId !== joy.id) return;
  const r = joyEl.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const len = Math.hypot(dx, dy);
  if (len > 1) {
    dx /= len;
    dy /= len;
  }
  joy.x = dx;
  joy.y = dy;
  if (joyKnob) joyKnob.style.transform = `translate(${dx * 36}px, ${dy * 36}px)`;
}
joyEl?.addEventListener("pointerdown", (e) => {
  joy.id = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  joyMove(e);
});
joyEl?.addEventListener("pointermove", joyMove);
const joyEnd = (e: PointerEvent) => {
  if (e.pointerId !== joy.id) return;
  joy.id = -1;
  joy.x = joy.y = 0;
  if (joyKnob) joyKnob.style.transform = "";
};
joyEl?.addEventListener("pointerup", joyEnd);
joyEl?.addEventListener("pointercancel", joyEnd);

// ------------------------------------------------------------------ locales: tags and panel

type Room = (typeof geom.rooms)[number];
const fmt = (n: number) => n.toFixed(2).replace(".", ",");
const tagEls: Array<{ el: HTMLButtonElement; room: Room; pos: THREE.Vector3 }> = [];
let selected: Room | null = null;

function frontageOf(room: Room) {
  const sides = new Set<string>();
  const ring = room.polygon;
  const near = (f: { x0: number; y0: number; x1: number; y1: number }) => {
    const cx = (f.x0 + f.x1) / 2;
    const cy = (f.y0 + f.y1) / 2;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(cx - a[0] - t * dx, cy - a[1] - t * dy) < 0.4) return true;
    }
    return false;
  };
  for (const f of geom.fronts) {
    if (!near(f)) continue;
    sides.add(f.edge === "park" ? "parque" : f.edge === "rear" ? "calle posterior" : "pasaje / plazuela");
  }
  return [...sides];
}

function openPanel(room: Room) {
  if (!panel) return;
  selected = room;
  tagEls.forEach((t) => t.el.classList.toggle("sel", t.room === room));
  const fr = frontageOf(room);
  const cols = geom.columns.filter((c) => pointInRing((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, room.polygon)).length;
  panel.innerHTML = `
    <button type="button" class="x" aria-label="Cerrar ficha">×</button>
    <h2>Local ${room.id}</h2>
    <div class="chips"><span class="chip">${room.agro ? "Agropecuaria" : "Comercial"}</span><span class="chip ok">Nivel 1 · N+0.00</span></div>
    <dl>
      <dt>Área rotulada</dt><dd>${fmt(room.area)} m²</dd>
      <dt>Área del polígono</dt><dd>${fmt(room.measured)} m²</dd>
      <dt>Vitrina hacia</dt><dd>${fr.length ? fr.join(", ") : "—"}</dd>
      <dt>Columnas dentro</dt><dd>${cols}</dd>
      <dt>Altura libre</dt><dd>${fmt(geom.levels.soffit)} m</dd>
    </dl>
    <p>Polígono de área del DWG (capa PS-ARQ-ÁREAS). La altura libre usa una losa supuesta de ${fmt(geom.levels.slabThickness)} m.</p>
    <button type="button" class="btn w" id="goRoom">Ver este local desde la planta</button>`;
  panel.classList.add("show");
  document.body.classList.add("panel-open");
  panel.querySelector<HTMLButtonElement>(".x")?.addEventListener("click", closePanel);
  panel.querySelector<HTMLButtonElement>("#goRoom")?.addEventListener("click", () => applyPreset(presets.find((p) => p.id === "planta")!));
  panel.querySelector<HTMLButtonElement>(".x")?.focus({ preventScroll: true });
}
function closePanel() {
  selected = null;
  panel?.classList.remove("show");
  document.body.classList.remove("panel-open");
  tagEls.forEach((t) => t.el.classList.remove("sel"));
}

for (const room of geom.rooms) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `tag${room.agro ? " agro" : ""}`;
  el.innerHTML = `<i></i><span>${room.id}</span><em>${fmt(room.area)} m²</em>`;
  el.setAttribute("aria-label", `Local ${room.id}, ${fmt(room.area)} metros cuadrados`);
  el.addEventListener("click", () => (selected === room ? closePanel() : openPanel(room)));
  tagsEl?.appendChild(el);
  tagEls.push({ el, room, pos: new THREE.Vector3(room.label[0], 1.9, -room.label[1]) });
}

const proj = new THREE.Vector3();
// Tags hide behind opaque walls (glass and the slab do not count) and never overlap:
// nearer tags win. Occlusion is re-tested a few times a second, not every frame.
const tagRay = new THREE.Raycaster();
let occluders: THREE.Object3D[] = [];
let lastOcclusion = 0;
const tagHidden = new Set<HTMLButtonElement>();
function refreshOccluders() {
  occluders = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.roof || !m.visible || m.name === "glow") return;
    const mat = m.material as THREE.Material;
    if (Array.isArray(mat) || mat.transparent) return;
    occluders.push(m);
  });
}
function updateTags() {
  const show = mode === "orbit" && camera === persp && (tagsChk?.checked ?? true);
  if (tagsEl) tagsEl.style.display = show ? "" : "none";
  if (!show) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const now = performance.now();
  if (now - lastOcclusion > 250) {
    lastOcclusion = now;
    if (!occluders.length) refreshOccluders();
    tagHidden.clear();
    // Aerial views read the tags as an overview; only eye-level views test occlusion.
    const aerial = persp.position.y > 7;
    const dir = new THREE.Vector3();
    for (const t of aerial ? [] : tagEls) {
      const dist = persp.position.distanceTo(t.pos);
      dir.copy(t.pos).sub(persp.position).normalize();
      tagRay.set(persp.position, dir);
      tagRay.far = dist - 0.3;
      if (tagRay.intersectObjects(occluders, false).length) tagHidden.add(t.el);
    }
  }
  const order = tagEls
    .map((t) => ({ t, d: persp.position.distanceTo(t.pos) }))
    .sort((a, b) => a.d - b.d);
  const placed: Array<[number, number]> = [];
  for (const { t, d } of order) {
    proj.copy(t.pos).project(persp);
    let visible = proj.z < 1 && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05 && d < 75 && !tagHidden.has(t.el);
    const sx = ((proj.x + 1) / 2) * w;
    const sy = ((1 - proj.y) / 2) * h;
    if (visible && placed.some(([px, py]) => Math.abs(px - sx) < 52 && Math.abs(py - sy) < 24)) visible = false;
    if (visible) placed.push([sx, sy]);
    t.el.style.display = visible ? "" : "none";
    if (visible) t.el.style.transform = `translate(${sx}px, ${sy}px)`;
  }
}

// ------------------------------------------------------------------ minimap

const mini = $<HTMLCanvasElement>("#mini");
const miniBase = document.createElement("canvas");
const MINI = { pad: 14, sx: 0, ox: 0, oy: 0 };
let miniLevel: "N1" | LevelId = "N1";
function drawMiniBase() {
  if (!mini) return;
  miniBase.width = mini.width;
  miniBase.height = mini.height;
  const g = miniBase.getContext("2d");
  if (!g) return;
  const sx = Math.min((mini.width - MINI.pad * 2) / (W + 4), (mini.height - MINI.pad * 2) / (D + 8));
  MINI.sx = sx;
  MINI.ox = (mini.width - W * sx) / 2;
  MINI.oy = mini.height - MINI.pad - 3 * sx;
  const P = (x: number, y: number): [number, number] => [MINI.ox + x * sx, MINI.oy - y * sx];
  g.clearRect(0, 0, mini.width, mini.height);
  if (miniLevel !== "N1") {
    // basement: stalls, walls and columns of the level
    const l = LEVEL_BY_ID[miniLevel];
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = 1;
    for (const s of l.stalls) {
      const [x0, y0] = P(s.rect[0], s.rect[3]);
      const [x1, y1] = P(s.rect[2], s.rect[1]);
      g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    g.fillStyle = "#e8e2d6";
    for (const ring of [...l.walls, ...l.columns.map((c) => [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]])]) {
      g.beginPath();
      ring.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
      g.closePath();
      g.fill();
    }
    g.fillStyle = "#f2c200";
    const r = l.ramp;
    const [rx0, ry0] = P(r.x0, r.y1);
    const [rx1, ry1] = P(r.x1, r.y0);
    g.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    g.fillStyle = "#9aa3ad";
    g.font = "600 9px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(`${l.label.toUpperCase()} ${fmtN(l.z)}`, mini.width / 2, mini.height - 3);
    g.fillText("CALLE POSTERIOR", mini.width / 2, 10);
    return;
  }
  g.fillStyle = "rgba(242,197,143,0.12)";
  for (const r of geom.rooms) {
    g.beginPath();
    r.polygon.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#e8e2d6";
  for (const ring of geom.walls) {
    g.beginPath();
    ring.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#8fb3c2";
  for (const f of geom.fronts) {
    const [x0, y0] = P(f.x0, f.y1);
    const [x1, y1] = P(f.x1, f.y0);
    g.fillRect(x0, y0, Math.max(1.5, x1 - x0), Math.max(1.5, y1 - y0));
  }
  g.fillStyle = "#9aa3ad";
  g.font = "600 9px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("PARQUE", mini.width / 2, mini.height - 3);
  g.fillText("CALLE POSTERIOR", mini.width / 2, 10);
}
drawMiniBase();

function drawMini() {
  if (!mini || mode !== "walk") return;
  const g = mini.getContext("2d");
  if (!g) return;
  g.clearRect(0, 0, mini.width, mini.height);
  g.drawImage(miniBase, 0, 0);
  const px = MINI.ox + walk.x * MINI.sx;
  const py = MINI.oy - walk.y * MINI.sx;
  const a = Math.atan2(Math.cos(walk.yaw), Math.sin(walk.yaw));
  g.save();
  g.translate(px, py);
  g.rotate(-a);
  g.fillStyle = "rgba(224,135,90,0.28)";
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 26, -0.55, 0.55);
  g.closePath();
  g.fill();
  g.fillStyle = "#e0875a";
  g.beginPath();
  g.arc(0, 0, 4.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function whereAmI(x: number, y: number): [string, string] {
  const core = coreAt(x, y);
  if (core) {
    const h = feetH();
    const f = FLOORS.find((q) => Math.abs(q.z - h) < 0.02);
    return [core.name, f ? `${f.name} · ${fmtN(h)}` : `${fmtN(h)} · ${core.kind === "emergency" ? "salida ↑ Nivel 1" : "Nivel 1 ↔ S3"}`];
  }
  const car = liftOf(x, y);
  if (car) {
    const f = FLOORS.find((q) => q.id === car.nearest())!;
    return [`Ascensor ${car.car.id}`, `${f.name}${car.dir > 0 ? " ↑" : car.dir < 0 ? " ↓" : ""} · teclas 1 · 2 S1 · 3 S2 · 4 S3`];
  }
  if (walk.level !== "N1") {
    const l = LEVEL_BY_ID[walk.level];
    const rz = rampZ(l, x, y);
    if (rz !== null && y < D) {
      // (t51) level side to side, constant grade between the two vertical curves
      const slope = -l.ramp.grade;
      return [`${l.label} · rampa`, `${fmtN(rz)} · ${slope > 0 ? "sube" : "baja"} hacia el sótano ${pct(Math.abs(slope))}`];
    }
    if (y >= D) return ["Puerta del sótano", `${l.label} · ${fmtN(levelGround(l, x, y))}`];
    const s = stallAt(l, x, y);
    if (s) return [`${l.label} · parqueadero ${s.n}`, fmtN(l.z)];
    if (l.motos.some((m) => Math.hypot(m[0] - x, m[1] - y) < 2.5)) return [`${l.label} · motos`, fmtN(l.z)];
    return [l.label, `${fmtN(l.z)} · ${l.stalls.length} parqueaderos`];
  }
  for (const r of geom.rooms) if (pointInRing(x, y, r.polygon)) return [`Local ${r.id}`, "N+0.00"];
  const [px] = geom.landmarks.plazoleta;
  if (Math.abs(x - px) < 6 && y > 17.8 && y < 27.6) return ["Plazuela", "N+0.00 · fuente"];
  if (y < 0 && y > -2) return ["Andén del parque", "N+0.00"];
  if (y < 0) return y < -1.97 ? ["Parque", "Calle del parque"] : ["Parque", "Andén de la fachada"];
  const st = sideStairZ(x, y);
  if (st !== null) return ["Escalera posterior", `N${st >= 0 ? "+" : "−"}${Math.abs(st).toFixed(2)}`];
  if (y > D) {
    const z = sampleGround(x, y);
    return ["Calle posterior", `N${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(2)}`];
  }
  if (x > 9.6 && x < 21.8 && y < 27.6) return ["Pasaje", "N+0.00"];
  return ["Nivel 1", "N+0.00"];
}

// ------------------------------------------------------------------ loop

const clock = new THREE.Clock();
// Even LED light of the basements (the battens are emissive only): a neutral fill switched on
// while walking a basement or in a cutaway.
const basementFill = new THREE.HemisphereLight(0xf4f6ff, 0xb9bcc0, 0);
scene.add(basementFill);
// the warm sky/ground fill of the exterior is dimmed down there (no brown ceilings)
const outdoorHemi: THREE.HemisphereLight[] = [];
scene.traverse((o) => {
  if (o instanceof THREE.HemisphereLight && o !== basementFill) outdoorHemi.push(o);
});
const outdoorHemiI = outdoorHemi.map((h) => h.intensity);
// One door system (doors.ts): everything starts closed; E opens/closes the door you look at or
// the nearest one within 2 m; a swing takes 0.6 s.
const doorState = new DoorState(ALL_DOORS);
const liftView = buildLifts(scene.children.find((c) => c.name === "world") as THREE.Object3D, lifts);
let chimeCtx: AudioContext | null = null;
/** Arrival gong (two soft tones), only after a user gesture. */
function chime() {
  try {
    chimeCtx ??= new AudioContext();
    const t0 = chimeCtx.currentTime;
    for (const [f, dt] of [[880, 0], [698.5, 0.28]] as const) {
      const o = chimeCtx.createOscillator();
      const g = chimeCtx.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.9);
      o.connect(g).connect(chimeCtx.destination);
      o.start(t0 + dt);
      o.stop(t0 + dt + 1);
    }
  } catch {
    /* no audio */
  }
}
for (const l of lifts) l.onArrive = () => {
  if (mode === "walk" && (liftOf(walk.x, walk.y) === l || Math.abs(walk.x - l.car.cx) < 3)) chime();
};
function liftButton(d: { lift: number; floor?: FloorId; action?: string; disabled?: boolean }) {
  const l = lifts[d.lift];
  if (!l) return;
  if (d.disabled) {
    flashLiftNote("Pisos 2–7: fuera del alcance de este modelo");
    return;
  }
  if (d.action === "open") l.open();
  else if (d.action === "close") l.close();
  else if (d.floor) l.press(d.floor);
  liftView.refresh();
}
// On-screen panel while inside a car (same buttons as the car panel; keys 1–4).
const liftPanel = document.createElement("div");
liftPanel.id = "liftPanel";
liftPanel.hidden = true;
liftPanel.innerHTML = `<b>Ascensor</b><span class="lp-disp"></span><div class="lp-grid">${LIFT_BUTTONS.map((q) => `<button data-floor="${q.floor ?? ""}" ${q.floor ? "" : "disabled"}>${q.label}${q.floor ? `<small>${({ N1: "1", S1: "2", S2: "3", S3: "4" } as Record<string, string>)[q.floor]}</small>` : ""}</button>`).join("")}<button data-act="open">◀▶</button><button data-act="close">▶◀</button></div><em class="lp-note"></em>`;
document.body.appendChild(liftPanel);
const lpStyle = document.createElement("style");
lpStyle.textContent = `#liftPanel{position:fixed;right:16px;top:50%;transform:translateY(-50%);z-index:30;background:rgba(24,27,31,.88);color:#fff;border-radius:12px;padding:10px 12px;font:600 13px system-ui,sans-serif;display:flex;flex-direction:column;gap:6px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.35)}#liftPanel[hidden]{display:none}#liftPanel .lp-disp{font:700 26px system-ui;color:#ffb000;min-width:70px;text-align:center;background:#0b0d10;border-radius:6px;padding:2px 8px}#liftPanel .lp-grid{display:grid;grid-template-columns:repeat(2,48px);gap:6px}#liftPanel button{position:relative;height:44px;border-radius:50%;border:3px solid #d9dde1;background:#2a2e33;color:#fff;font:700 15px system-ui;cursor:pointer}#liftPanel button.lit{border-color:#ffb000;color:#ffb000}#liftPanel button:disabled{opacity:.35;cursor:not-allowed}#liftPanel small{position:absolute;right:-4px;bottom:-4px;font:600 10px system-ui;background:#555;border-radius:4px;padding:0 3px;color:#fff}#liftPanel .lp-note{font:500 11px system-ui;color:#ccc;max-width:120px;text-align:center;min-height:12px}`;
document.head.appendChild(lpStyle);
let noteTimer = 0;
function flashLiftNote(t: string) {
  const n = liftPanel.querySelector<HTMLElement>(".lp-note");
  if (n) n.textContent = t;
  noteTimer = 3;
}
liftPanel.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  const car = liftOf(walk.x, walk.y);
  if (!b || !car) return;
  const i = lifts.indexOf(car);
  if (b.dataset.act) liftButton({ lift: i, action: b.dataset.act });
  else if (b.dataset.floor) liftButton({ lift: i, floor: b.dataset.floor as FloorId });
});
function updateLiftPanel() {
  const car = mode === "walk" ? liftOf(walk.x, walk.y) : null;
  liftPanel.hidden = !car;
  if (noteTimer > 0) {
    noteTimer -= 0.016;
    if (noteTimer <= 0) {
      const n = liftPanel.querySelector<HTMLElement>(".lp-note");
      if (n) n.textContent = "";
    }
  }
  if (!car) return;
  const disp = liftPanel.querySelector<HTMLElement>(".lp-disp");
  const f = FLOORS.find((q) => q.id === car.nearest())!;
  const txt = `${car.dir > 0 ? "▲ " : car.dir < 0 ? "▼ " : ""}${f.label}`;
  if (disp && disp.textContent !== txt) disp.textContent = txt;
  liftPanel.querySelectorAll<HTMLButtonElement>("button[data-floor]").forEach((b) => {
    const fl = b.dataset.floor as FloorId;
    b.classList.toggle("lit", Boolean(fl) && car.lit(fl));
  });
}
const doorMeshes: THREE.Mesh[] = [];
scene.traverse((o) => {
  if ((o as THREE.Mesh).isMesh && o.userData.doorId) doorMeshes.push(o as THREE.Mesh);
});
const doorRay = new THREE.Raycaster();
doorRay.far = DOOR_RAY_RANGE + 0.5;
const doorHintEl = $<HTMLButtonElement>("#doorHint");
const doorBtnEl = $<HTMLButtonElement>("#doorBtn");
let pickedDoor: string | null = null;
function findDoor(): string | null {
  if (camera !== persp) return null;
  const ex = persp.position.x;
  const ey = -persp.position.z;
  let aimed: { id: string; px: number; py: number; dist: number } | null = null;
  doorRay.setFromCamera(new THREE.Vector2(0, 0), persp);
  const hit = doorRay.intersectObjects(doorMeshes, false)[0];
  if (hit) aimed = { id: hit.object.userData.doorId as string, px: hit.point.x, py: -hit.point.z, dist: hit.distance };
  const defs = doorsOf(walk.level);
  if (aimed && !defs.some((d) => d.id === aimed!.id)) aimed = null;
  const col = activeCollider();
  return pickDoor(ex, ey, aimed, (a, b, c, d) => col.lineClear(a, b, c, d), defs);
}
/** Lift at hand: inside a car (open its doors) or in front of a landing door (call it). */
function liftAction(): boolean {
  if (mode !== "walk") return false;
  const inCar = liftOf(walk.x, walk.y);
  if (inCar) {
    inCar.open();
    return true;
  }
  for (const l of lifts) {
    if (Math.abs(walk.x - l.car.cx) < 0.95 && walk.y > LIFT_FRONT_Y1 && walk.y < LIFT_FRONT_Y1 + 1.8) {
      l.press(walk.level as FloorId);
      liftView.refresh();
      return true;
    }
  }
  return false;
}
function doorAction() {
  const id = findDoor();
  if (id) doorState.toggle(id);
  else liftAction();
}
doorHintEl?.addEventListener("click", doorAction);
doorBtnEl?.addEventListener("click", doorAction);
let frames = 0;
let fpsTime = 0;
let slowFor = 0;
let autoDropped = false;
const fpsEl = $<HTMLElement>("#fps");

applyQuality();
applyPreset(presets[0], { caption: false });

/** One step of the walk physics: input forward/strafe in -1..1, collisions, basement level switch. */
function walkStep(dt: number, f: number, s: number, run = false) {
  // velocity in m/s (frame-rate independent: the same path at 30, 60 or 144 fps)
  const speed = run ? 6.5 : 3.2;
  const sin = Math.sin(walk.yaw);
  const cos = Math.cos(walk.yaw);
  const mx = sin * f + cos * s;
  const my = cos * f - sin * s;
  const st = { x: walk.x, y: walk.y, h: feetH(), level: walk.level as FloorId };
  walkFrame(walkEnv, st, walk, dt, mx, my, speed);
  walk.x = Math.max(-20, Math.min(W + 16, st.x));
  walk.y = Math.max(-24, Math.min(D + 18, st.y));
  walk.h = st.h;
  walk.level = st.level;
  // riding a lift: the feet follow the car
  const lf = liftOf(walk.x, walk.y);
  if (lf) {
    walk.h = lf.z;
    walk.level = levelOfFloor(lf.z);
  }
}

/** Lifts: doorway hold, motion, doors and the panel UI. */
function stepLifts(dt: number) {
  for (const l of lifts) {
    const c = l.car;
    const nearDoor = mode === "walk" && Math.abs(walk.x - c.cx) < LIFT_DOOR_HALF + 0.1 && walk.y > carInner(c).y1 - 0.3 && walk.y < LIFT_FRONT_Y1 + 0.35 && Math.abs(feetH() - l.z) < 0.5;
    l.hold = nearDoor;
    l.step(dt);
  }
}
function levelOfFloor(z: number): FloorId {
  let best = FLOORS[0];
  for (const f of FLOORS) if (Math.abs(f.z - z) < Math.abs(best.z - z)) best = f;
  return z > best.z + 1.5 ? best.id : best.id;
}

function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  doorState.update(dt);
  stepLifts(dt);
  liftView.update(dt);
  updateLiftPanel();
  collider.setOpen(doorState.openIds());
  for (const c of Object.values(levelColliders)) c.setOpen(doorState.openIds());
  update(clock.elapsedTime, doorState.amounts());
  {
    const id = findDoor();
    if (id !== pickedDoor) {
      pickedDoor = id;
      if (doorHintEl) {
        doorHintEl.hidden = !id;
        if (id) doorHintEl.innerHTML = `<kbd>E</kbd> — abrir/cerrar<span>${DOOR_LABEL[id] ?? DOOR_BY_ID[id]?.label ?? id}</span>`;
      }
    }
  }
  if (mode === "walk") {
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
    let f = 0;
    let s = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) f += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) f -= 1;
    if (keys.has("KeyA")) s -= 1;
    if (keys.has("KeyD")) s += 1;
    if (keys.has("ArrowLeft")) walk.yaw -= 1.8 * dt;
    if (keys.has("ArrowRight")) walk.yaw += 1.8 * dt;
    f -= joy.y;
    s += joy.x;
    walkStep(dt, f, s, run);
    // Eye at 1.60 m over the floor, eased over steps and curbs.
    const target = groundAt(walk.x, walk.y) + EYE;
    walk.eye = Number.isFinite(walk.eye) && !liftOf(walk.x, walk.y) ? walk.eye + (target - walk.eye) * (1 - Math.exp(-dt * 10)) : target;
    const eye = walk.eye;
    persp.position.set(walk.x, eye, -walk.y);
    const cp = Math.cos(walk.pitch);
    persp.lookAt(walk.x + Math.sin(walk.yaw) * cp, eye + Math.sin(walk.pitch), -(walk.y + Math.cos(walk.yaw) * cp));
    const [where, sub] = whereAmI(walk.x, walk.y);
    if (fpWhere && fpWhere.textContent !== where) fpWhere.textContent = where;
    if (fpSub && fpSub.textContent !== sub) fpSub.textContent = sub;
    drawMini();
  } else if (camera === persp) {
    orbit.update();
  }
  updateTags();
  // Polished-porcelain reflection: perspective views only, off in fast quality and safe modes.
  // (not from the basements or in the cutaways: the plazuela floor is not in view there)
  reflector.visible = camera === persp && quality !== "fast" && safeLevel < 2 && !noReflection && !cut && !(mode === "walk" && walk.level !== "N1");
  const below = (mode === "walk" && walk.level !== "N1") || Boolean(cut) || inVertical();
  // Performance: the basements are only drawn (and cast shadows) when they can be seen: in a
  // cutaway, walking in them, or with the camera over the rear street / below N+0.00.
  if (!cut) {
    const camY = -persp.position.z;
    const seen = camera === persp && (below || camY > D - 2 || persp.position.y < -0.3);
    for (const g of Object.values(levelGroups)) g.visible = seen;
  }
  basementFill.intensity = below ? 0.75 : 0;
  outdoorHemi.forEach((h, i) => (h.intensity = below ? outdoorHemiI[i] * 0.25 : outdoorHemiI[i]));
  if (mode === "walk" && miniLevel !== walk.level) {
    miniLevel = walk.level;
    drawMiniBase();
  }
  renderer.render(scene, camera);

  frames++;
  fpsTime += dt;
  if (fpsTime >= 1) {
    const fps = frames / fpsTime;
    if (fpsEl) fpsEl.textContent = String(Math.round(fps));
    slowFor = fps < 24 ? slowFor + fpsTime : 0;
    if (quality === "auto" && !autoDropped && slowFor > 3 && pixelRatio > 1) {
      autoDropped = true;
      renderer.setPixelRatio(1);
      pixelRatio = 1;
    }
    frames = 0;
    fpsTime = 0;
  }
  requestAnimationFrame(tick);
}

/** Back to the perspective camera with everything visible (after a cutaway / top view hook). */
function resetView() {
  setCut(null);
  camera = persp;
  scene.fog = new THREE.Fog("#e2cfc4", 90, 230);
  restoreTop();
}
function restoreTop() {
  if (!topActive) return;
  topActive = false;
  scene.traverse((o) => {
    if (o.userData.topHidden) {
      o.visible = true;
      delete o.userData.topHidden;
    }
  });
  applyQuality();
}

function zscan(minArea: number, maxReport: number) {
  type Tri = { m: string; p: number[][]; u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3; d: number; layer: number; mat: string };
  const buckets = new Map<string, Tri[]>();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  let tris = 0;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const mat = mats[0] as THREE.MeshStandardMaterial;
    if (!mat || mat.transparent || (mat.polygonOffset && mat.polygonOffsetUnits < -1.5 && !Z_LAYERS[mesh.name.slice(mesh.name.lastIndexOf(":") + 1)]) || (mat as unknown as { visible: boolean }).visible === false || !mat.depthWrite) return;
    const layer = mat.polygonOffset ? mat.polygonOffsetUnits : 0;
    const matId = mat.uuid;
    if (mesh.name.startsWith("lift-landing") || /^(fpMarker|guides)/.test(mesh.name)) return;
    if ((mesh as unknown as { isReflector?: boolean }).isReflector) return;
    const pos = mesh.geometry.getAttribute("position");
    if (!pos) return;
    const idx = mesh.geometry.getIndex();
    const n = idx ? idx.count : pos.count;
    const name = (mesh.name || mesh.parent?.name || "?") + "|" + (mat.name || (mat.color ? "#" + mat.color.getHexString() : ""));
    const mirror = mesh.matrixWorld.determinant() < 0;
    for (let i = 0; i + 2 < n; i += 3) {
      const ia = idx ? idx.getX(i) : i;
      const ib = idx ? idx.getX(i + 1) : i + 1;
      const ic = idx ? idx.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
      nrm.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const area2 = nrm.length();
      if (area2 < 2 * minArea) continue;
      nrm.divideScalar(mirror ? -area2 : area2);
      tris++;
      const d = nrm.dot(a);
      const key = `${nrm.x.toFixed(3)},${nrm.y.toFixed(3)},${nrm.z.toFixed(3)},${d.toFixed(3)}`;
      // plane basis
      const u = Math.abs(nrm.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(nrm).normalize() : new THREE.Vector3(1, 0, 0).cross(nrm).normalize();
      const v = new THREE.Vector3().crossVectors(nrm, u);
      const p = [a, b, c].map((q) => [q.dot(u), q.dot(v)]);
      const t: Tri = { m: name, p, u, v, n: nrm.clone(), d, layer, mat: matId };
      const list = buckets.get(key);
      if (list) list.push(t);
      else buckets.set(key, [t]);
    }
  });
  const clip = (subject: number[][], clipper: number[][]) => {
    let out = subject;
    // clipper CCW orientation
    const area = (q: number[][]) => q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0) / 2;
    const cl = area(clipper) < 0 ? [...clipper].reverse() : clipper;
    for (let i = 0; i < cl.length && out.length; i++) {
      const A = cl[i];
      const B = cl[(i + 1) % cl.length];
      const inside = (p: number[]) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) > 1e-9;
      const inp = out;
      out = [];
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j];
        const Q = inp[(j + 1) % inp.length];
        const ip = inside(P);
        const iq = inside(Q);
        if (ip) out.push(P);
        if (ip !== iq) {
          const dx = Q[0] - P[0];
          const dy = Q[1] - P[1];
          const den = (B[0] - A[0]) * dy - (B[1] - A[1]) * dx;
          if (Math.abs(den) > 1e-12) {
            const t = ((B[0] - A[0]) * (A[1] - P[1]) - (B[1] - A[1]) * (A[0] - P[0])) / den;
            out.push([P[0] + dx * t, P[1] + dy * t]);
          }
        }
      }
    }
    return out.length >= 3 ? { ar: Math.abs(area(out)), c: [out.reduce((s, q) => s + q[0], 0) / out.length, out.reduce((s, q) => s + q[1], 0) / out.length] } : { ar: 0, c: [0, 0] };
  };
  // a face is buried when a point 2 mm in front of it lies inside another solid: the first
  // surface hit along the normal is a back face (seen with all materials double sided)
  const sides = new Map<THREE.Material, THREE.Side>();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) if (!sides.has(m)) { sides.set(m, m.side); m.side = THREE.DoubleSide; }
  });
  const ray = new THREE.Raycaster();
  ray.camera = persp;
  const solids: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !(o as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) solids.push(o as THREE.Mesh);
  });
  const exposed = (pnt: THREE.Vector3, n: THREE.Vector3) => {
    ray.set(pnt.clone().addScaledVector(n, 0.002), n);
    ray.far = 0.6;
    const hit = ray.intersectObjects(solids, false).find((h) => (h.object as THREE.Mesh).isMesh && h.face);
    if (!hit || !hit.face) return true;
    const fn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    return fn.dot(n) < 0;
  };
  const found: Array<{ a: string; area: number; at: number[]; n: number[] }> = [];
  let pairs = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    // 2D grid of 0.5 m in the plane
    const grid = new Map<string, number[]>();
    list.forEach((t, i) => {
      const xs = t.p.map((q) => q[0]);
      const ys = t.p.map((q) => q[1]);
      for (let gx = Math.floor(Math.min(...xs) / 0.5); gx <= Math.floor(Math.max(...xs) / 0.5); gx++)
        for (let gy = Math.floor(Math.min(...ys) / 0.5); gy <= Math.floor(Math.max(...ys) / 0.5); gy++) {
          const k = gx + "," + gy;
          const g = grid.get(k);
          if (g) g.push(i);
          else grid.set(k, [i]);
        }
    });
    const seen = new Set<string>();
    for (const g of grid.values()) {
      for (let x = 0; x < g.length; x++)
        for (let y = x + 1; y < g.length; y++) {
          const i = g[x];
          const j = g[y];
          const k = i + ":" + j;
          if (seen.has(k)) continue;
          // a different depth layer always wins; the same material shades identically
          if (list[i].layer !== list[j].layer || list[i].mat === list[j].mat) continue;
          seen.add(k);
          pairs++;
          const { ar, c } = clip(list[i].p, list[j].p);
          if (ar > minArea) {
            const t = list[i];
            const w = t.u.clone().multiplyScalar(c[0]).addScaledVector(t.v, c[1]).addScaledVector(t.n, t.d);
            if (!exposed(w, t.n)) continue;
            const key2 = [list[i].m, list[j].m].sort().join(" × ");
            const f = found.find((q) => q.a === key2);
            if (f) f.area += ar;
            else found.push({ a: key2, area: ar, at: [w.x, w.y, w.z].map((q) => +q.toFixed(2)), n: [t.n.x, t.n.y, t.n.z].map((q) => +q.toFixed(2)) });
          }
        }
    }
  }
  for (const [m, sd] of sides) m.side = sd;
  found.sort((p, q) => q.area - p.area);
  return { tris, pairs, overlaps: found.length, totalArea: +found.reduce((s, q) => s + q.area, 0).toFixed(3), top: found.slice(0, maxReport).map((q) => `${q.a}  ${q.area.toFixed(3)} m² @ (x ${q.at[0]}, h ${q.at[1]}, y ${-q.at[2]}) n ${q.n.join(",")}`) };
}

// Hooks for the headless screenshot script (scripts/shots.mjs).
const hooks = {
  /** Walk physics without rendering: `seconds` of input (forward f, strafe s) at 20 steps/s. */
  simulate: (f: number, s: number, seconds: number, yaw?: number) => {
    if (yaw !== undefined) walk.yaw = yaw;
    const track: Array<[number, number, string, number]> = [];
    for (let t = 0; t < seconds; t += 0.05) {
      walkStep(0.05, f, s);
      track.push([walk.x, walk.y, walk.level, groundAt(walk.x, walk.y)]);
    }
    walk.vx = walk.vy = 0;
    walk.eye = Number.NaN;
    return { x: walk.x, y: walk.y, level: walk.level, ground: groundAt(walk.x, walk.y), track };
  },
  /** Visible surfaces hit by a vertical ray at plan (x, y): [mesh name or parent name, height]. */
  probe: (x: number, y: number) => {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 30, -y), new THREE.Vector3(0, -1, 0));
    ray.camera = persp;
    return ray
      .intersectObject(scene, true)
      .filter((h) => {
        for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false;
        return true;
      })
      .map((h) => [h.object.name || h.object.parent?.name || "?", +h.point.y.toFixed(3)]);
  },
  /** Surfaces under a screen point (normalised device coords): [name, plan x, plan y, height]. */
  pick: (nx: number, ny: number) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    return ray
      .intersectObject(scene, true)
      .filter((h) => {
        for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false;
        return (h.object as THREE.Mesh).isMesh === true;
      })
      .slice(0, 4)
      .map((h) => [h.object.name || h.object.parent?.name || "?", +h.point.x.toFixed(3), +(-h.point.z).toFixed(3), +h.point.y.toFixed(3)]);
  },
  /** Basement level of the walk ("N1" on the ground level / street). */
  level: () => walk.level,
  /** Feet height of the walker. */
  feet: () => feetH(),
  /** Lifts: state of each car. */
  lifts: () => lifts.map((l) => ({ id: l.car.id, z: l.z, door: l.door, state: l.state, at: l.at(), queue: [...l.queue], target: l.target })),
  /** Press a car button / landing call of lift i. */
  liftPress: (i: number, f: FloorId) => {
    lifts[i].press(f);
    liftView.refresh();
  },
  /** Advance doors and lifts by `seconds` without input (headless). */
  advance: (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) {
      doorState.update(0.05);
      collider.setOpen(doorState.openIds());
      for (const c of Object.values(levelColliders)) c.setOpen(doorState.openIds());
      stepLifts(0.05);
      walkStep(0.05, 0, 0);
    }
    liftView.update(0);
    return lifts.map((l) => ({ z: l.z, door: l.door, at: l.at() }));
  },
  pressE: () => doorAction(),
  /** Walk on a basement level (or "N1"). */
  walkLevel: (level: "N1" | LevelId, x: number, y: number, yaw: number, pitch = -0.05) => {
    resetView();
    walk.level = level;
    walk.x = x;
    walk.y = y;
    walk.vx = walk.vy = 0;
    walk.eye = Number.NaN;
    walk.h = Number.NaN;
    walk.yaw = yaw;
    walk.pitch = pitch;
    setMode("walk");
  },
  /**
   * Z-fighting scan (t48): every opaque, visible-by-default mesh triangle in world space,
   * bucketed by plane (normal to 1e-3, offset to 1 mm); triangles of the same plane and facing
   * that overlap by more than minArea m² are reported (decals with polygonOffset excluded).
   */
  zscan: (minArea = 2e-4, maxReport = 60) => zscan(minArea, maxReport),
  /** Walk with the feet at height h (on a stair flight). */
  walkH: (level: "N1" | LevelId, x: number, y: number, h: number, yaw: number, pitch = -0.05) => {
    hooks.walkLevel(level, x, y, yaw, pitch);
    walk.h = h;
  },
  /** Exact top view of a basement (or null = everything) for the plan overlays: ortho camera over [x0..x1] x [y0..y1]. */
  topView: (level: LevelId | null, x0: number, y0: number, x1: number, y1: number, shadows = false) => {
    setMode("orbit");
    setCut(level);
    // plan-like: no sun shadows, no ceiling fixtures or door housings over the floor
    topActive = true;
    renderer.shadowMap.enabled = shadows;
    setShadows(shadows);
    scene.traverse((o) => {
      if (/@(led|door):/.test(o.name)) {
        o.userData.topHidden = true;
        o.visible = false;
      }
    });
    orbit.enabled = false;
    camera = ortho;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    ortho.position.set(cx, 60, -cy);
    ortho.up.set(0, 0, -1);
    ortho.lookAt(cx, -20, -cy);
    orthoBounds = [-(x1 - x0) / 2, (x1 - x0) / 2, (y1 - y0) / 2, -(y1 - y0) / 2];
    [ortho.left, ortho.right, ortho.top, ortho.bottom] = orthoBounds;
    ortho.near = 0.1;
    ortho.far = 200;
    ortho.updateProjectionMatrix();
    scene.fog = null;
    const labels = scene.getObjectByName("labels");
    if (labels) labels.visible = false;
  },
  cut: (level: LevelId | null) => setCut(level),
  reflector,
  /**
   * Performance probe (scripts/perf.mjs): renders `frames` frames of the current view and
   * returns the mean CPU+GPU time per frame (gl.finish) and renderer.info of the last frame
   * (shadow and reflection passes included).
   */
  bench: (frames = 20) => {
    const info = renderer.info;
    const auto = info.autoReset;
    info.autoReset = false;
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < frames; i++) {
      info.reset();
      renderer.render(scene, camera);
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = (performance.now() - t0) / frames;
    const r = { ms: +ms.toFixed(1), calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0, pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled, reflector: reflector.visible };
    info.autoReset = auto;
    return r;
  },
  preset: (id: string) => {
    const p = presets.find((q) => q.id === id);
    if (p) applyPreset(p, { caption: false });
    return Boolean(p);
  },
  walkTo: (x: number, y: number, yaw: number, pitch = -0.05) => {
    resetView();
    walk.level = "N1";
    walk.x = x;
    walk.y = y;
    walk.vx = walk.vy = 0;
    walk.eye = Number.NaN;
    walk.h = Number.NaN;
    walk.yaw = yaw;
    walk.pitch = pitch;
    setMode("walk");
  },
  mode: () => mode,
  guides: (on: boolean) => (guides.visible = on),
  // Free camera for the render comparisons: plan coordinates (x, height, plan y).
  cam: (px: number, ph: number, py: number, tx: number, th: number, ty: number, fov = 48) => {
    resetView();
    setMode("orbit");
    camera = persp;
    persp.fov = fov;
    persp.updateProjectionMatrix();
    persp.position.copy(toWorld([px, ph, py]));
    orbit.target.copy(toWorld([tx, th, ty]));
    orbit.update();
  },
  key: (code: string, down: boolean) => (down ? keys.add(code) : keys.delete(code)),
  openLocal: (id: string) => {
    const r = geom.rooms.find((q) => q.id === id);
    if (r) openPanel(r);
  },
  position: () => ({ x: walk.x, y: walk.y }),
  tags: () => tagEls.filter((t) => t.el.style.display !== "none").map((t) => t.room.id),
  /** Door tests: same action as pressing E; toggle by id; swing amounts; door under the crosshair/nearest. */
  toggleDoor: (id: string) => doorState.toggle(id),
  doorAmounts: () => doorState.amounts(),
  pickedDoor: () => pickedDoor,
  openDoor: (id: string, on: boolean) => {
    if (doorState.isOpen(id) !== on) doorState.toggle(id);
    doorState.progress[id] = on ? 1 : 0;
  },
};

(window as unknown as { __parque: unknown }).__parque = hooks;

// Ready once the generated textures are in (they load asynchronously from ./tex/).
// ------------------------------------------------------------------ robustness
// If the first lit frame comes out mostly black (driver/GPU problem with some lighting
// feature), degrade step by step instead of leaving a black building:
//   1) no shadow maps, 2) no image-based light and no normal maps, 3) plain Lambert.
// "?seguro=1" in the URL starts directly in the safest mode.
let safeLevel = 0;
function applySafe(level: number) {
  safeLevel = Math.max(safeLevel, level);
  if (safeLevel >= 1) {
    if (shadowChk) shadowChk.checked = false;
    renderer.shadowMap.enabled = false;
    setShadows(false);
  }
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const mats = mesh.isMesh ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
    for (const m of mats as THREE.MeshStandardMaterial[]) {
      if (safeLevel >= 2 && m.isMeshStandardMaterial) {
        m.normalMap = null;
        m.roughnessMap = null;
        m.envMapIntensity = 0;
      }
      if (safeLevel >= 3 && m.isMeshStandardMaterial) {
        mesh.material = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest });
      }
      m.needsUpdate = true;
    }
  });
  if (safeLevel >= 2) {
    scene.environment = null;
    scene.add(new THREE.AmbientLight(0xf2e4da, 0.9));
  }
  console.warn("Parque: modo seguro de render nivel", safeLevel);
}

/** Share of near-black pixels in the lower 2/3 of the frame (the building, not the sky). */
function blackShare() {
  renderer.render(scene, camera);
  const gl = renderer.getContext();
  const w = gl.drawingBufferWidth;
  const h = gl.drawingBufferHeight;
  const px = new Uint8Array(4);
  let black = 0;
  let n = 0;
  for (let j = 1; j <= 6; j++) {
    for (let i = 1; i <= 12; i++) {
      gl.readPixels(Math.floor((w * i) / 13), Math.floor((h * j) / 10), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      n++;
      if (px[0] + px[1] + px[2] < 36) black++;
    }
  }
  return black / n;
}

renderer.debug.onShaderError = (gl, program, vs, fs) => {
  console.error("Parque: error de shader", gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
  if (safeLevel < 3) applySafe(3);
};
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  console.error("Parque: se perdió el contexto WebGL");
});

Promise.all([texturesReady, skyReady]).then(() => {
  if (new URLSearchParams(location.search).has("seguro")) applySafe(3);
  else {
    for (let level = 1; level <= 3 && blackShare() > 0.4; level++) applySafe(level);
  }
  (window as unknown as { __PARQUE_SAFE?: number }).__PARQUE_SAFE = safeLevel;
}).then(() =>
  requestAnimationFrame(() => {
    (window as unknown as { __PARQUE_READY?: boolean }).__PARQUE_READY = true;
  }),
);
tick();
