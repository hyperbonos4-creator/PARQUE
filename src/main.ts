/**
 * Visor del Edificio Parque: arranque y controlador (cámaras, órbita/recorrido, cortes de
 * sótanos, calidad, bucle de render). Las piezas viven en src/app/ (UI, minimapa, fichas,
 * ascensores, hooks) y la escena en src/scene/.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import geom from "./data/nivel1.geometry.json" with { type: "json" };
import { makeCollider, pointInRing, type CollisionGeom } from "./collision.ts";
import { plazaObstacles, walkablePartitions } from "./plaza.ts";
import { gappedFronts } from "./shopDoors.ts";
import { DOORS, DOOR_BY_ID, DOOR_RAY_RANGE, DoorState, pickDoor } from "./doors.ts";
import { LIFT_KEYS, LIFT_KEY_HELP, applyCab, applyLanding, cabText, landingText, panelButtonText } from "./app/liftAim.ts";
import { TOWER_FIRE_DOORS, TOWER_TECH_DOORS } from "./towerDoors.ts";
import { APT_DOORS } from "./apartmentDoors.ts";
import { SHOWROOM_BALCONY_DOORS } from "./showroomFloors.ts";
import { createScene } from "./scene/index.ts";
import { texturesReady } from "./scene/textures.ts";
import { BASE_X0, BASE_X1, D, FRONT_STREET_Y0, REAR_STREET_DEPTH, W, sampleGround } from "./site.ts";
import { FRONT_BARRIERS, FRONT_SOLID_ZONE } from "./front.ts";
import { LEVELS, LEVEL_BY_ID, PARKING_DOORS, levelCollision, levelGround, nextWalkLevel, type LevelId } from "./parking.ts";
import { FLOORS, FLOOR_Z, LIFT_CARS, LIFT_DOOR_HALF, LIFT_FRONT_Y1, LiftSim, STAIR_CORES, TOWER_IDS, carInner, coreAt, eyeCeiling, groundOf, inLiftZone, isTower, walkFrame, type FloorId, type TowerId, type WalkerEnv } from "./vertical.ts";
import { TOWER_LOBBY, towerCollision } from "./torre.ts";
import { buildLifts } from "./scene/circulacion/liftScene.ts";
import { $ } from "./app/dom.ts";
import { joy } from "./app/joystick.ts";
import { createLiftPanel } from "./app/liftPanel.ts";
import { createLocales } from "./app/locales.ts";
import { drawMini, drawMiniBase } from "./app/minimap.ts";
import { fmtN, presets, type Preset } from "./app/presets.ts";
import { applyZLayers, createRenderer, loadSky, makeInteriorEnv } from "./app/renderer.ts";
import { Quality, TIERS, type QualityMode } from "./app/quality.ts";
import { createSafeMode } from "./app/safeMode.ts";
import { installTestHooks } from "./app/testHooks.ts";
import { whereAmI } from "./app/whereAmI.ts";
import { createUi } from "./app/ui.ts";
import { createTour } from "./app/tour.ts";
import { createInspector } from "./app/inspector.ts";
import { createPlantas, PLAN_CATALOG, type PlanId } from "./app/plantas.ts";
import { registrarVisita } from "./visitas.ts";

registrarVisita();

const canvas = $<HTMLCanvasElement>("#view");
if (!canvas) throw new Error("canvas");

const renderer = createRenderer(canvas);

const { scene, guides, update, roomLights, setShadows, setShadowMapSize, reflector, levels: levelGroups } = createScene();

// Depth layers of coplanar materials (t48): app/renderer.ts Z_LAYERS, checked by zscan().
applyZLayers(scene);

// Warm late-afternoon sky (scripts/make-sky.py): background and image-based light, so the
// glass reflects the pink-lit clouds like the renders.
const skyReady = loadSky(renderer, scene);
// Basements / stair wells: a soft neutral image light instead of the sky (see makeInteriorEnv).
const interiorEnv = makeInteriorEnv(renderer);
let skyEnv: THREE.Texture | null = null;
void skyReady.then(() => (skyEnv = scene.environment));

// near 0.10 (t48): the depth buffer keeps ~25 % more precision at 5–30 m than with 0.08
// far 1000: the Cocorná mountains (entorno/montanas.ts) stand up to ~390 m from the park
const persp = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 1000);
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
// Tower floors P2–P7 (src/torre.ts): one collider per floor, walls and railings of the DWG plan.
const levelColliders = Object.fromEntries([
  ...LEVELS.map((l) => [l.id, makeCollider(levelCollision(l))]),
  ...TOWER_IDS.map((id) => [id, makeCollider(towerCollision(id))]),
]) as Record<Exclude<FloorId, "N1">, ReturnType<typeof makeCollider>>;
/** Floor height of a non-N1 walk level: a basement (ramp, street) or a flat tower floor. */
const otherGround = (l: Exclude<FloorId, "N1">, x: number, y: number) => (isTower(l) ? FLOOR_Z[l] : levelGround(LEVEL_BY_ID[l], x, y));
const ALL_DOORS = [...DOORS, ...PARKING_DOORS, ...TOWER_FIRE_DOORS, ...TOWER_TECH_DOORS, ...APT_DOORS(), ...SHOWROOM_BALCONY_DOORS];
const DOOR_LABEL: Record<string, string> = Object.fromEntries(ALL_DOORS.map((d) => [d.id, d.label]));
const doorsOf = (level: FloorId) => (level === "N1" ? DOORS : isTower(level) ? [...TOWER_FIRE_DOORS, ...TOWER_TECH_DOORS, ...APT_DOORS(), ...SHOWROOM_BALCONY_DOORS].filter((d) => d.id.startsWith(level)) : PARKING_DOORS.filter((d) => d.id.startsWith(level)));

const hint = $<HTMLElement>("#hint");
const orbitBtn = $<HTMLButtonElement>("#orbit");
const walkBtns = [$<HTMLButtonElement>("#walk")].filter(Boolean) as HTMLButtonElement[];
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
/** Modo plantas (planos). Null hasta que la escena está armada; ver createPlantas más abajo. */
let plan: ReturnType<typeof createPlantas> | null = null;
/** Eye height over the floor in walk mode (adult standing eye level). */
const EYE = 1.65;
const walk = { x: 13.2, y: 13.2, yaw: 0.15, pitch: -0.04, vx: 0, vy: 0, eye: Number.NaN, h: Number.NaN, level: "N1" as FloorId };

// ------------------------------------------------------------------ lifts + walker (src/vertical.ts)
const lifts = LIFT_CARS.map((c) => new LiftSim(c, "N1"));
const walkEnv: WalkerEnv = {
  n1: collider,
  levels: levelColliders,
  n1Ground: sampleGround,
  levelGround: otherGround,
  // only from the street (feet below the terrace): stepping out of the rear door onto the
  // terrace over the ramp openings must not drop the walker into S1 (t45)
  nextLevel: (l, x, y, h) => (isTower(l) ? l : nextWalkLevel(l, x, y, h < -0.3)),
  doorOpen: (id) => doorState.isOpen(id),
  lifts,
};
/** Feet height of the walker (lazy after a teleport: the floor of its level). */
function feetH() {
  if (!Number.isFinite(walk.h)) walk.h = walk.level === "N1" ? sampleGround(walk.x, walk.y) : otherGround(walk.level, walk.x, walk.y);
  return walk.h;
}
/** Floor under the walker: N1 height field, a basement and its ramp, a stair well, a lift car. */
const groundAt = (x: number, y: number) => groundOf(walkEnv, walk.level, x, y, feetH());
const activeCollider = () => (walk.level === "N1" ? collider : levelColliders[walk.level]);
const liftOf = (x: number, y: number) => lifts.find((l) => inLiftZone(l.car, x, y)) ?? null;
/** In a stair well or a lift car (the basements are visible / lit from there). */
const inVertical = () => mode === "walk" && (coreAt(walk.x, walk.y) !== null || liftOf(walk.x, walk.y) !== null);

// ------------------------------------------------------------------ locales: tags and panel (app/locales.ts)
const { openPanel, closePanel, updateTags, tagEls, occluderStats } = createLocales({
  scene,
  persp,
  panel,
  tagsEl,
  tagsChk,
  // N1 locales: not over the tower (an aerial view with floors 2–7 shown reads them as apartments)
  canShow: () => mode === "orbit" && camera === persp && !cut && !plan?.isOn() && !(roofOn && persp.position.y > 7),
  goPlan: () => applyPreset(presets.find((p) => p.id === "planta")!),
});

/** Distance from a stair well (plan, m) under which the basements are already drawn from Nivel 1. */
const WELL_SEE_M = 10;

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

// Render quality (app/quality.ts): alta / rápida / auto with a ladder of tiers (pixel ratio,
// shadow map size and filter, reflection resolution, then no reflection, then no shadows).
const tierEl = $<HTMLElement>("#tier");
const quality = new Quality({
  renderer,
  scene,
  reflector,
  setShadows,
  setShadowMapSize,
  shadowsAllowed: () => shadowChk?.checked ?? true,
  onChange: (q) => {
    if (tierEl) tierEl.textContent = q.label;
  },
});
const applyQuality = () => quality.apply();
{
  // "?calidad=alta|rapida|auto" picks the mode from the URL (render comparisons, demos)
  const q = new URLSearchParams(location.search).get("calidad");
  const m = q === "alta" ? "high" : q === "rapida" || q === "rápida" ? "fast" : q === "auto" ? "auto" : null;
  if (m) {
    quality.mode = m;
    quality.tier = m === "high" ? 0 : m === "fast" ? TIERS.length - 1 : quality.tier;
    if (qualitySel) qualitySel.value = m;
  }
}

let lensShift = 0;
function applyShift() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (lensShift) persp.setViewOffset(w, h, 0, -lensShift * h, w, h);
  else persp.clearViewOffset();
}

const noReflection = new URLSearchParams(location.search).has("sinreflejo");

function resize() {
  quality.syncReflector();
  renderer.setSize(window.innerWidth, window.innerHeight);
  persp.aspect = window.innerWidth / window.innerHeight;
  applyShift();
  persp.updateProjectionMatrix();
  if (!plan?.isOn()) fitOrtho();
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
  if (hint) hint.textContent = next === "walk" ? "WASD · Moverse · Ratón · Mirar · E · Puertas" : "WASD · Moverse · Ratón · Mirar";
  if (next !== "walk" && document.pointerLockElement === canvas) document.exitPointerLock();
  syncLockHint();
  if (next === "walk") {
    tween = null;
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

let roofOn = true;
function setRoofVisible(on: boolean) {
  const roofs = (scene.userData.roofs ?? []) as THREE.Object3D[];
  for (const roof of roofs) roof.visible = on && !cut;
  roofOn = on;
  syncTower();
}

// ------------------------------------------------------------------ tower floors (P2–P7, CUB)
const isTowerGroup = (id: string) => id === "CUB" || isTower(id) || ((id.endsWith("i") || id.endsWith("d")) && isTower(id.slice(0, -1)));
/** Fine façade detail of the tower (balusters, tiles, plants, glazing bars, light cards): off from tier "baja" down. */
const DETAIL_MAX_TIER = 2;
/** Tower cutaway: the floors above this one (and the roof) are hidden (level navigator, Visualizar). */
let towerCut: TowerId | null = null;
const towerLanding = new Map<string, THREE.Object3D[]>();
/**
 * On the common / emergency stair the floors one storey above and below the walker's feet are in
 * view through the well and the open landings: their interiors (door casings, baseboards…) stay
 * drawn, so nothing appears when the walker's level changes at a landing (Luisa 13-dic-2026).
 */
const STAIR_SEES_M = 4.3;
function stairSees(fid: TowerId) {
  return mode === "walk" && coreAt(walk.x, walk.y, 0.3) !== null && Math.abs(FLOOR_Z[fid] - feetH()) <= STAIR_SEES_M;
}
/** The tower stands on the N+4.20 plate: hidden with it (plan of Nivel 1), in the basement cutaways and above towerCut. */
function syncTower() {
  const k = towerCut ? TOWER_IDS.indexOf(towerCut) : TOWER_IDS.length;
  for (const [id, g] of Object.entries(levelGroups)) {
    if (!isTowerGroup(id)) continue;
    const interior = id.endsWith("i");
    const detail = id.endsWith("d");
    const fid = (interior || detail ? id.slice(0, -1) : id) as TowerId;
    const i = id === "CUB" ? TOWER_IDS.length : TOWER_IDS.indexOf(fid);
    // interiors (furniture, door leaves): only on the floor being viewed or walked
    const here = towerCut === fid || (mode === "walk" && (walk.level === fid || stairSees(fid)));
    g.visible = roofOn && !cut && i <= k && (!interior || here) && (!detail || quality.tier <= DETAIL_MAX_TIER);
  }
  for (const [id, objs] of towerLanding) {
    const i = TOWER_IDS.indexOf(id as TowerId);
    for (const o of objs) o.visible = roofOn && !cut && i <= k;
  }
}
function setTowerCut(t: TowerId | null) {
  towerCut = t;
  syncTower();
}

function applyPreset(p: Preset, opts: { caption?: boolean } = {}) {
  if (plan?.isOn()) leavePlan(true);
  active = p.id;
  tween = null;
  restoreTop();
  setCut(p.cut ?? null);
  towerCut = p.towerCut ?? null;
  document.querySelectorAll<HTMLButtonElement>("#side button[data-id]").forEach((b) => setPressed(b, b.dataset.id === p.id));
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
  scene.fog = new THREE.Fog("#ded2ca", 90, 230);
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

// ------------------------------------------------------------------ transitions
// Menu choices glide the orbit camera (same level, perspective) or cross a short fade (mode,
// cutaway or plan changes). The test hooks keep calling applyPreset directly (instant).
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type Tween = { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; f0: number; f1: number; t: number; dur: number };
let tween: Tween | null = null;
const fadeEl = $<HTMLElement>("#fade");
function fadeThen(fn: () => void) {
  if (!fadeEl || reduceMotion) return fn();
  fadeEl.classList.add("on");
  window.setTimeout(() => {
    fn();
    requestAnimationFrame(() => requestAnimationFrame(() => fadeEl.classList.remove("on")));
  }, 260);
}
/** Glide the orbit camera to (pos, target) in world coordinates. */
function glide(pos: THREE.Vector3, target: THREE.Vector3, fov = persp.fov) {
  const p0 = persp.position.clone();
  const t0 = orbit.target.clone();
  const dist = p0.distanceTo(pos) + t0.distanceTo(target) * 0.5;
  tween = { p0, t0, p1: pos.clone(), t1: target.clone(), f0: persp.fov, f1: fov, t: 0, dur: reduceMotion ? 0.01 : Math.min(2.4, Math.max(0.9, dist / 22)) };
}
function stepTween(dt: number) {
  if (!tween) return;
  tween.t = Math.min(1, tween.t + dt / tween.dur);
  const k = tween.t < 0.5 ? 4 * tween.t ** 3 : 1 - (-2 * tween.t + 2) ** 3 / 2;
  persp.position.lerpVectors(tween.p0, tween.p1, k);
  orbit.target.lerpVectors(tween.t0, tween.t1, k);
  persp.fov = tween.f0 + (tween.f1 - tween.f0) * k;
  persp.updateProjectionMatrix();
  if (tween.t >= 1) tween = null;
}
orbit.addEventListener("start", () => (tween = null));
function goTo(p: Preset) {
  if (plan?.isOn()) leavePlan(true);
  const smooth = !p.walk && !p.plan && p.pos && p.target && mode === "orbit" && camera === persp && (p.cut ?? null) === cut && !topActive;
  if (!smooth) return fadeThen(() => applyPreset(p));
  const p0 = persp.position.clone();
  const t0 = orbit.target.clone();
  const f0 = persp.fov;
  applyPreset(p);
  const p1 = persp.position.clone();
  const t1 = orbit.target.clone();
  const f1 = persp.fov;
  persp.position.copy(p0);
  orbit.target.copy(t0);
  persp.fov = f0;
  glide(p1, t1, f1);
}

function enterWalk() {
  if (active === "planta" || camera !== persp) {
    applyPreset(presets.find((p) => p.id === "acceso")!);
    return;
  }
  // Start on the ground below the orbit camera if it is walkable, else at the park entrance.
  const x = persp.position.x;
  const y = -persp.position.z;
  const inside = x > BASE_X0 && x < BASE_X1 && y > FRONT_STREET_Y0 && y < D + REAR_STREET_DEPTH && !geom.rooms.some((r) => pointInRing(x, y, r.polygon));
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
for (const b of walkBtns) b.addEventListener("click", () => (mode === "walk" ? undefined : fadeThen(enterWalk)));
$<HTMLButtonElement>("#fpExit")?.addEventListener("click", () => setMode("orbit"));
// Back outside: the park facade, in Visualizar
$<HTMLButtonElement>("#fpOut")?.addEventListener("click", () => fadeThen(() => applyPreset(presets.find((p) => p.id === "parque")!)));
levelsChk?.addEventListener("change", () => (guides.visible = levelsChk.checked));
roofChk?.addEventListener("change", () => setRoofVisible(roofChk.checked && active !== "planta"));
tagsChk?.addEventListener("change", () => tagsEl?.classList.toggle("off", !tagsChk.checked));
shadowChk?.addEventListener("change", applyQuality);
qualitySel?.addEventListener("change", () => quality.setMode(qualitySel.value as QualityMode));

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
  if (e.key === "Escape" && plan?.isOn()) {
    leavePlan();
    return;
  }
  if (t && (t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement)) return;
  if (plan?.isOn()) return;
  if (e.key === "Escape") {
    // the Esc that released the pointer lock does not also leave the walk
    if (performance.now() - unlockAt < 250) return;
    if (approx && !approx.hidden) setApprox(false);
    else if (tour.isActive()) tour.stop();
    else if (mode === "walk") setMode("orbit");
    else if (panel?.classList.contains("show")) closePanel();
    else ui.setSide(false);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  // in a lift car the number keys are its buttons: 1 Nivel 1, 2–7 pisos, 8 / 9 / 0 = S1 / S2 / S3
  const car = mode === "walk" ? liftOf(walk.x, walk.y) : null;
  if (car && !e.repeat && /^(Digit|Numpad)[0-9]$/.test(e.code)) {
    car.press(LIFT_KEYS[e.code.slice(-1)]);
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
  ui.wake();
  if (e.code === "KeyE") doorAction();
  else if (e.code === "KeyM") ui.toggleMini();
  else if (e.code === "KeyF") enterWalk();
  else if (e.code === "KeyO") setMode("orbit");
  else if (e.code === "KeyN" && levelsChk) {
    levelsChk.checked = !levelsChk.checked;
    guides.visible = levelsChk.checked;
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

// Mouse look while walking: pointer lock on desktop (click to capture, Esc releases), drag
// to look with touch, pen, or when the lock is refused.
const lockHint = $<HTMLElement>("#lockHint");
const canLock = window.matchMedia("(pointer: fine)").matches && "requestPointerLock" in canvas;
let unlockAt = 0;
const isLocked = () => document.pointerLockElement === canvas;
function syncLockHint() {
  if (lockHint) lockHint.hidden = !(canLock && mode === "walk" && !isLocked());
}
document.addEventListener("pointerlockchange", () => {
  if (!isLocked()) {
    unlockAt = performance.now();
    keys.clear();
  }
  syncLockHint();
});
document.addEventListener("mousemove", (e) => {
  if (!isLocked() || mode !== "walk") return;
  walk.yaw += e.movementX * 0.0022;
  walk.pitch -= e.movementY * 0.0022;
  walk.pitch = Math.max(-0.9, Math.min(0.7, walk.pitch));
});
let look: { id: number; x: number; y: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "walk" || look || isLocked()) return;
  if (canLock && e.pointerType === "mouse" && e.button === 0) {
    try {
      const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => undefined);
    } catch {
      /* drag look below */
    }
  }
  look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  // InvalidStateError when the pointer is no longer active (pointer lock, synthetic or ended pointers)
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* sin captura: el arrastre sigue funcionando mientras el puntero esté sobre el canvas */
  }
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
  if (mode !== "walk") return;
  if (isLocked()) liftRay.setFromCamera(new THREE.Vector2(0, 0), persp);
  else {
    if (!lookStart || Math.hypot(e.clientX - lookStart.x, e.clientY - lookStart.y) > 5) return;
    const r = canvas!.getBoundingClientRect();
    liftRay.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), persp);
  }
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

// ------------------------------------------------------------------ minimap (app/minimap.ts)
let miniLevel: FloorId = "N1";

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
// the shadowless warm fill (scene/index.ts) is outdoor light: below grade it only painted a
// view-dependent sheen on the satin floors, so it is switched off there
const outdoorFill: THREE.DirectionalLight[] = [];
scene.traverse((o) => {
  if (o instanceof THREE.DirectionalLight && !o.castShadow) outdoorFill.push(o);
});
const outdoorFillI = outdoorFill.map((l) => l.intensity);
// One door system (doors.ts): everything starts closed; E opens/closes the door you look at or
// the nearest one within 2 m; a swing takes 0.6 s.
const doorState = new DoorState(ALL_DOORS);
const liftView = buildLifts(scene.children.find((c) => c.name === "world") as THREE.Object3D, lifts);
// landing doors of the tower floors follow their floor's visibility (tower cutaway, N1 plan)
scene.traverse((o) => {
  const m = /^lift-(?:landing|stop)-[AB]-(P\d)$/.exec(o.name);
  if (m) towerLanding.set(m[1], [...(towerLanding.get(m[1]) ?? []), o]);
});
syncTower();
const { liftButton, updateLiftPanel } = createLiftPanel({
  lifts,
  liftView,
  isWalking: () => mode === "walk",
  carAt: () => liftOf(walk.x, walk.y),
  walkX: () => walk.x,
});
const doorMeshes: THREE.Mesh[] = [];
scene.traverse((o) => {
  if ((o as THREE.Mesh).isMesh && o.userData.doorId) doorMeshes.push(o as THREE.Mesh);
});
// Door aim ray (every frame): only the leaves of the current level that are actually drawn
// (object and every ancestor visible), not the ~400 leaves of all floors and basements.
const doorMeshesByLevel = new Map<string, THREE.Mesh[]>();
function aimableDoors(level: string): THREE.Mesh[] {
  let list = doorMeshesByLevel.get(level);
  if (!list) {
    const ids = new Set(doorsOf(level as FloorId).map((d) => d.id));
    list = doorMeshes.filter((m) => ids.has(m.userData.doorId as string));
    doorMeshesByLevel.set(level, list);
  }
  return list.filter((m) => {
    for (let q: THREE.Object3D | null = m; q; q = q.parent) if (!q.visible) return false;
    return true;
  });
}
const doorRay = new THREE.Raycaster();
doorRay.far = DOOR_RAY_RANGE + 0.5;
const doorHintEl = $<HTMLButtonElement>("#doorHint");
const doorBtnEl = $<HTMLButtonElement>("#doorBtn");
let pickedDoor: string | null = null;
let pickedKey = "";
let pickedAimText: string | null = null;
/** What the crosshair points at and E acts on (t75): one raycast over the doors of the level AND the lift targets, nearest hit wins. */
type Aim = { kind: "door"; id: string } | { kind: "lift"; text: string; help?: string; run: () => void };
const shown = (o: THREE.Object3D) => {
  for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false;
  return true;
};
const LIFT_AIM_RANGE = 2.6;
function findAim(): Aim | null {
  if (camera !== persp) return null;
  const ex = persp.position.x;
  const ey = -persp.position.z;
  const car = mode === "walk" ? liftOf(walk.x, walk.y) : null;
  // inside a car: only its own panel buttons; outside: the landing doors and call buttons of THIS floor
  const liftTargets = mode !== "walk" ? [] : liftView.targets.filter((o) => {
    const d = o.userData as { lift: number; floor?: FloorId; action?: string };
    if (car) return d.lift === lifts.indexOf(car) && d.action !== "call" && d.action !== "landing" && shown(o);
    return (d.action === "call" || d.action === "landing") && d.floor === walk.level && shown(o);
  });
  doorRay.setFromCamera(new THREE.Vector2(0, 0), persp);
  const hit = doorRay.intersectObjects([...(car ? [] : aimableDoors(walk.level)), ...liftTargets], false)[0];
  const col = activeCollider();
  if (car) {
    const d = hit && hit.distance <= LIFT_AIM_RANGE ? (hit.object.userData as { floor?: FloorId; action?: string; disabled?: boolean }) : null;
    const t = d ? panelButtonText(d) : null;
    if (d && t) return { kind: "lift", text: t, help: LIFT_KEY_HELP, run: () => liftButton(d as { lift: number; floor?: FloorId; action?: string }) };
    return { kind: "lift", text: cabText(car), help: LIFT_KEY_HELP, run: () => applyCab(car) };
  }
  let aimed: { id: string; px: number; py: number; dist: number } | null = null;
  if (hit) {
    const ud = hit.object.userData as { doorId?: string; lift?: number; floor?: FloorId };
    if (ud.lift !== undefined && ud.floor) {
      // a lift is what the crosshair is on: it never falls back to a door by distance
      if (hit.distance <= DOOR_RAY_RANGE) {
        const px = hit.point.x;
        const py = -hit.point.z;
        const n = Math.hypot(ex - px, ey - py) || 1;
        const bx = px + ((ex - px) / n) * 0.12;
        const by = py + ((ey - py) / n) * 0.12;
        if (col.lineClear(ex, ey, bx, by)) {
          const sim = lifts[ud.lift];
          const floor = ud.floor;
          return { kind: "lift", text: landingText(sim, floor), run: () => { applyLanding(sim, floor); liftView.refresh(); } };
        }
      }
    } else if (ud.doorId) aimed = { id: ud.doorId, px: hit.point.x, py: -hit.point.z, dist: hit.distance };
  }
  const defs = doorsOf(walk.level);
  if (aimed && !defs.some((d) => d.id === aimed!.id)) aimed = null;
  const dir = persp.getWorldDirection(new THREE.Vector3());
  const len = Math.hypot(dir.x, dir.z);
  const look = len > 1e-3 ? { dx: dir.x / len, dy: -dir.z / len } : undefined;
  const id = pickDoor(ex, ey, aimed, (a, b, c, d) => col.lineClear(a, b, c, d), defs, look);
  return id ? { kind: "door", id } : null;
}
function doorAction() {
  const a = findAim();
  if (!a) return;
  if (a.kind === "door") doorState.toggle(a.id);
  else a.run();
}
doorHintEl?.addEventListener("click", doorAction);
doorBtnEl?.addEventListener("click", doorAction);
const fpsEl = $<HTMLElement>("#fps");

// ------------------------------------------------------------------ level navigator / Ir a…
/** Lift lobby of every level (the same plan point on N1 and S1–S3), looking away from the cars. */
const LOBBY = { x: 17.21, y: 31.3, yaw: 0 };
function goLevel(l: FloorId) {
  const name = l === "N1" ? "Nivel 1 · N +0.00" : isTower(l) ? `Piso ${l.slice(1)} · ${fmtN(FLOOR_Z[l])}` : `${LEVEL_BY_ID[l].label} · ${fmtN(LEVEL_BY_ID[l].z)}`;
  if (mode === "walk") {
    fadeThen(() => {
      resetView();
      const at = isTower(l) ? TOWER_LOBBY : LOBBY;
      walk.level = l;
      walk.x = at.x;
      walk.y = at.y;
      walk.vx = walk.vy = 0;
      walk.eye = Number.NaN;
      walk.h = Number.NaN;
      walk.yaw = at.yaw;
      walk.pitch = -0.05;
      setMode("walk");
      showCaption({ id: "lv", label: name, caption: "Vestíbulo de ascensores, punto de llegada del nivel: E llama la cabina; la escalera común está junto a los ascensores." });
    });
    return;
  }
  // Solo la planta de ese nivel, cenital y con el detalle 3D. El corte anterior dejaba el Nivel 1 visible.
  enterPlan(l);
}
function goLocal(id: string) {
  const r = geom.rooms.find((q) => q.id === id);
  if (!r) return;
  const [cx, cy] = r.label as [number, number];
  const show = () => {
    // the N+4.20 slab would hide the shop: off (the Losa toggle shows it again)
    if (roofChk) roofChk.checked = false;
    setRoofVisible(false);
    const sx = cx < W / 2 ? -1 : 1;
    const sy = cy < D / 2 ? -1 : 1;
    glide(toWorld([cx + sx * 6, 10, cy + sy * 7]), toWorld([cx, 0.5, cy]), 48);
    openPanel(r);
  };
  if (mode === "walk" || camera !== persp || cut || topActive) {
    fadeThen(() => {
      applyPreset(presets.find((p) => p.id === "general")!, { caption: false });
      show();
    });
  } else show();
}

const ui = createUi({
  presets,
  go: goTo,
  mode: () => mode,
  setMode,
  enterWalk: () => fadeThen(enterWalk),
  level: () => (mode === "walk" ? walk.level : (cut ?? towerCut ?? "N1")),
  goLevel,
  goLocal,
  locales: geom.rooms.map((r) => ({ id: r.id, label: `Local ${r.id}${r.agro ? " · agropecuaria" : ""} · ${r.area.toFixed(1).replace(".", ",")} m²` })),
});

const inspectChk = $<HTMLInputElement>("#tInspect");
createInspector({
  canvas,
  scene,
  camera: () => camera,
  enabled: () => mode === "orbit" && (inspectChk?.checked ?? true) && !tour.isActive(),
  panel,
  openRoom: openPanel,
  closePanel,
  doorLabel: (id) => DOOR_LABEL[id],
  doorOpen: (id) => doorState.isOpen(id),
});
const tour = createTour({ presets, go: goTo, canvas, onEnd: () => undefined });
for (const b of [$<HTMLButtonElement>("#tourBtn"), $<HTMLButtonElement>("#railTour")]) b?.addEventListener("click", () => {
  ui.setSide(false, false);
  tour.start();
});

const planWorld = scene.getObjectByName("world") as THREE.Group | undefined;
if (!planWorld) throw new Error("world");
plan = createPlantas({
  world: planWorld,
  levels: levelGroups,
  persp,
  orbit,
  scene,
  canvas,
  guides,
  reduceMotion,
});
type PlanBack = { mode: "orbit" | "walk"; cut: LevelId | null; tower: TowerId | null; roof: boolean; pos: THREE.Vector3; tgt: THREE.Vector3; fov: number };
let planBack: PlanBack | null = null;
const planSel = $<HTMLSelectElement>("#planLevel");
const planSlider = $<HTMLInputElement>("#planExplode");
const planBar = $<HTMLElement>("#planBar");
const planTags = $<HTMLElement>("#planTags");
if (planSel) {
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "Todas las plantas";
  planSel.append(all);
  for (const l of PLAN_CATALOG) {
    const opt = document.createElement("option");
    opt.value = l.id;
    opt.textContent = `${l.name} · ${fmtN(l.z)}`;
    planSel.append(opt);
  }
}
function enterPlan(level?: PlanId, immediate = false) {
  if (!plan) return;
  if (plan.isOn()) {
    if (level) plan.setLevel(level, true);
    if (planSel && level) planSel.value = level;
    if (planSlider && level) planSlider.value = "0";
    return;
  }
  if (tour.isActive()) tour.stop();
  const saved: PlanBack = {
    mode,
    cut,
    tower: towerCut,
    roof: roofChk?.checked ?? true,
    pos: persp.position.clone(),
    tgt: orbit.target.clone(),
    fov: persp.fov,
  };
  const run = () => {
    if (mode === "walk") setMode("orbit");
    tween = null;
    restoreTop();
    closePanel();
    setCut(null);
    setTowerCut(null);
    camera = persp;
    orbit.enabled = true;
    document.body.classList.add("plan-mode");
    ui.setSide(false, false);
    if (planBar) planBar.hidden = false;
    if (planTags) planTags.hidden = false;
    const lv = level ?? saved.tower ?? saved.cut ?? (saved.mode === "walk" ? walk.level : "N1");
    planBack = saved;
    plan!.enter(lv);
    if (planSel) planSel.value = lv;
    if (planSlider) planSlider.value = "0";
  };
  if (immediate) run();
  else fadeThen(run);
}
function leavePlan(immediate = false) {
  if (!plan?.isOn() || !planBack) return;
  const run = () => {
    const saved = planBack!;
    planBack = null;
    plan!.exit();
    camera = persp;
    document.body.classList.remove("plan-mode");
    if (planBar) planBar.hidden = true;
    if (planTags) planTags.hidden = true;
    setCut(saved.cut);
    setTowerCut(saved.tower);
    setRoofVisible(saved.roof);
    applyQuality();
    if (saved.mode === "walk") setMode("walk");
    else {
      persp.position.copy(saved.pos);
      orbit.target.copy(saved.tgt);
      persp.fov = saved.fov;
      persp.updateProjectionMatrix();
      orbit.enabled = active !== "planta";
      orbit.update();
      setMode("orbit");
    }
    const chip = document.querySelector("#modeChip span");
    if (chip && saved.mode !== "walk") chip.textContent = "Visualizar";
  };
  if (immediate) run();
  else fadeThen(run);
}
plan.onChange(() => {
  if (!plan) return;
  if (planSel) planSel.value = plan.level() ?? "";
  if (planSlider && document.activeElement !== planSlider) planSlider.value = String(plan.explode());
});
planSel?.addEventListener("change", () => {
  if (!plan?.isOn() || !planSel) return;
  if (!planSel.value) plan.setLevel(null);
  else plan.setLevel(planSel.value as PlanId);
});
planSlider?.addEventListener("input", () => {
  if (!plan?.isOn() || !planSlider) return;
  plan.setExplode(Number(planSlider.value));
});
$<HTMLButtonElement>("#planExit")?.addEventListener("click", () => leavePlan());
for (const b of [$<HTMLButtonElement>("#planOpen"), $<HTMLButtonElement>("#planOpenSide")]) b?.addEventListener("click", () => enterPlan());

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
  walk.x = Math.max(BASE_X0 + 0.2, Math.min(BASE_X1 - 0.2, st.x));
  walk.y = Math.max(FRONT_STREET_Y0 + 0.2, Math.min(D + REAR_STREET_DEPTH - 0.2, st.y));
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
    const nearDoor = mode === "walk" && Math.abs(walk.x - c.cx) < LIFT_DOOR_HALF + 0.1 && walk.y > carInner(c).y1 - 0.05 && walk.y < LIFT_FRONT_Y1 + 0.35 && Math.abs(feetH() - l.z) < 0.5;
    l.hold = nearDoor;
    l.step(dt);
  }
}
function levelOfFloor(z: number): FloorId {
  let best = FLOORS[0];
  for (const f of FLOORS) if (Math.abs(f.z - z) < Math.abs(best.z - z)) best = f;
  return z > best.z + 1.5 ? best.id : best.id;
}

let towerKey = "";
let openKey = "\u0000";
/** Above this camera height (m) the porcelain of Nivel 1 is not the focus: no reflection pass. */
const REFLECT_MAX_Y = 4.5;
function tick() {
  {
    const key = `${mode}|${walk.level}|${quality.tier}|${TOWER_IDS.filter(stairSees).join("")}`;
    if (key !== towerKey) {
      towerKey = key;
      syncTower();
    }
  }
  const dt = Math.min(0.05, clock.getDelta());
  doorState.update(dt);
  stepLifts(dt);
  liftView.update(dt);
  updateLiftPanel();
  {
    // colliders only rebuild their open-door set when a door actually changed state
    const open = doorState.openIds();
    const key = open.join("|");
    if (key !== openKey) {
      openKey = key;
      collider.setOpen(open);
      for (const c of Object.values(levelColliders)) c.setOpen(open);
    }
  }
  const doorAmounts = doorState.amounts();
  update(clock.elapsedTime, doorAmounts);
  {
    const aim = findAim();
    const id = aim?.kind === "door" ? aim.id : null;
    const key = aim ? (aim.kind === "door" ? "d:" + aim.id : "l:" + aim.text) : "";
    if (key !== pickedKey) {
      pickedKey = key;
      pickedDoor = id;
      pickedAimText = aim?.kind === "lift" ? aim.text : null;
      if (doorHintEl) {
        doorHintEl.hidden = !aim;
        if (aim?.kind === "door") doorHintEl.innerHTML = `<kbd>E</kbd> — abrir/cerrar<span>${DOOR_LABEL[aim.id] ?? DOOR_BY_ID[aim.id]?.label ?? aim.id}</span>`;
        else if (aim) doorHintEl.innerHTML = `<kbd>E</kbd> — ${aim.text}${aim.help ? `<span>${aim.help}</span>` : ""}`;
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
    // Eye at 1.65 m over the floor, eased over steps and curbs.
    const target = groundAt(walk.x, walk.y) + EYE;
    walk.eye = Number.isFinite(walk.eye) && !liftOf(walk.x, walk.y) ? walk.eye + (target - walk.eye) * (1 - Math.exp(-dt * 10)) : target;
    // never through a ceiling (stair wells: the flight / slab above, eased eye included)
    const eye = Math.min(walk.eye, eyeCeiling(walk.x, walk.y, feetH()));
    persp.position.set(walk.x, eye, -walk.y);
    const cp = Math.cos(walk.pitch);
    persp.lookAt(walk.x + Math.sin(walk.yaw) * cp, eye + Math.sin(walk.pitch), -(walk.y + Math.cos(walk.yaw) * cp));
    const [where, sub] = whereAmI(walk.x, walk.y, { level: walk.level, feetH, liftOf });
    if (fpWhere && fpWhere.textContent !== where) fpWhere.textContent = where;
    if (fpSub && fpSub.textContent !== sub) fpSub.textContent = sub;
    drawMini(walk);
  } else if (camera === persp) {
    stepTween(dt);
    orbit.update();
  }
  updateTags();
  ui.update();
  tour.update();
  // Polished-porcelain reflection: perspective views only, off in fast quality and safe modes.
  // (not from the basements or in the cutaways: the plazuela floor is not in view there)
  reflector.visible = camera === persp && quality.reflectorOn && safe.level < 2 && !noReflection && !cut && !(mode === "walk" && walk.level !== "N1") && persp.position.y <= REFLECT_MAX_Y;
  const below = (mode === "walk" && walk.level !== "N1" && !isTower(walk.level)) || Boolean(cut) || (inVertical() && feetH() < 0.5);
  // Performance: the basements are only drawn (and cast shadows) when they can be seen: in a
  // cutaway, walking in them, or with the camera over the rear street / below N+0.00.
  if (!cut) {
    const camY = -persp.position.z;
    // Walking on Nivel 1 within reach of a stair well: its door shows the flights going down to S1,
    // so the basements are drawn (and their shaders / buffers uploaded) BEFORE the door is opened
    // or reached — otherwise the open door shows the bare ground under the hole and the first
    // frame inside hitches while the basements are compiled.
    const nearWell = mode === "walk" && walk.level === "N1" && STAIR_CORES.some((c) => persp.position.x > c.x0 - WELL_SEE_M && persp.position.x < c.x1 + WELL_SEE_M && camY > c.y0 - WELL_SEE_M && camY < c.y1 + WELL_SEE_M);
    const seen = camera === persp && (below || nearWell || camY > D - 2 || persp.position.y < -0.3);
    for (const [id, g] of Object.entries(levelGroups)) if (!isTowerGroup(id)) g.visible = seen;
  }
  basementFill.intensity = below ? 0.75 : 0;
  // world-fixed light down there: no sky horizon or sun disc reflected on the floor
  if (skyEnv && scene.environment) {
    const env = below ? interiorEnv : skyEnv;
    if (scene.environment !== env) {
      scene.environment = env;
      scene.environmentIntensity = below ? 0.5 : 0.55;
    }
  }
  outdoorHemi.forEach((h, i) => (h.intensity = below ? outdoorHemiI[i] * 0.25 : outdoorHemiI[i]));
  outdoorFill.forEach((l, i) => (l.intensity = below ? 0 : outdoorFillI[i]));
  if (mode === "walk" && miniLevel !== walk.level) {
    miniLevel = walk.level;
    drawMiniBase(miniLevel);
  }
  // Warm room lights: the fixed pool follows the walker (or the orbit target on a cut floor).
  if (mode === "walk") roomLights(isTower(walk.level) ? walk.level : null, walk.x, walk.y, dt);
  else roomLights(towerCut, orbit.target.x, -orbit.target.z, dt);
  // Plantas pisa la visibilidad de los grupos (el bucle de arriba la recalcula cada frame).
  plan?.sync(dt);
  // The sun shadow map is redrawn only when a shadow caster moved or was shown/hidden.
  quality.trackShadowState(shadowKey(doorAmounts));
  renderer.render(scene, camera);

  const fps = quality.frame();
  if (fps !== null && fpsEl) fpsEl.textContent = String(Math.round(fps));
  requestAnimationFrame(tick);
}

/** Digest of everything that changes the sun's shadow map: door/gate positions, visible levels and roof, cutaway, top view. */
const roofs = (scene.userData.roofs ?? []) as THREE.Object3D[];
function shadowKey(doors: Record<string, number>) {
  let k = "";
  for (const id in doors) k += doors[id].toFixed(3) + ",";
  for (const g of Object.values(levelGroups)) k += g.visible ? "1" : "0";
  for (const r of roofs) k += r.visible ? "1" : "0";
  return `${k}|${cut ?? ""}|${topActive}|${renderer.shadowMap.enabled}`;
}

/** Back to the perspective camera with everything visible (after a cutaway / top view hook). */
function resetView() {
  setCut(null);
  camera = persp;
  scene.fog = new THREE.Fog("#ded2ca", 90, 230);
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

const parqueHooks = installTestHooks({
  walk,
  walkStep,
  groundAt,
  feetH,
  persp,
  ortho,
  scene,
  renderer,
  orbit,
  reflector,
  guides,
  lifts,
  liftView,
  doorState,
  collider,
  levelColliders,
  stepLifts,
  doorAction,
  resetView,
  setMode,
  setCut,
  setTowerCut,
  setShadows,
  applyPreset,
  toWorld,
  keys,
  openPanel,
  tagEls,
  occluderStats,
  quality,
  get camera() {
    return camera;
  },
  set camera(v) {
    camera = v;
  },
  get topActive() {
    return topActive;
  },
  set topActive(v) {
    topActive = v;
  },
  get orthoBounds() {
    return orthoBounds;
  },
  set orthoBounds(v) {
    orthoBounds = v;
  },
  get mode() {
    return mode;
  },
  get pickedAimText() {
    return pickedAimText;
  },
  get pickedDoor() {
    return pickedDoor;
  },
});
Object.assign(parqueHooks, {
  planEnter: (level?: string) => enterPlan((level as PlanId | undefined) ?? undefined, true),
  planLeave: () => leavePlan(true),
  /** level null = todas las plantas; explode 0..1, aplicado al instante (capturas). */
  planSet: (level: string | null, explode = 0) => {
    if (!plan) return;
    if (!plan.isOn()) enterPlan((level as PlanId) || "N1", true);
    if (level) plan.setLevel(level as PlanId, true);
    else plan.setLevel(null, true);
    if (explode > 0 || !level) plan.setExplode(explode, true);
  },
  planState: () => (plan ? { on: plan.isOn(), level: plan.level(), explode: plan.explode(), shown: plan.shown(), frames: plan.frames(), badge: plan.badge() } : null),
});


// Ready once the generated textures are in (they load asynchronously from ./tex/).
// ------------------------------------------------------------------ robustness
// If the first lit frame comes out mostly black (driver/GPU problem with some lighting
// feature), degrade step by step instead of leaving a black building:
//   1) no shadow maps, 2) no image-based light and no normal maps, 3) plain Lambert.
// "?seguro=1" in the URL starts directly in the safest mode.
const safe = createSafeMode({ renderer, scene, setShadows, shadowChk, camera: () => camera });


renderer.debug.onShaderError = (gl, program, vs, fs) => {
  console.error("Parque: error de shader", gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
  if (safe.level < 3) safe.applySafe(3);
};
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  console.error("Parque: se perdió el contexto WebGL");
});

/**
 * Start-up warm-up of every level (basements, tower floors, their interiors and fine detail):
 * shaders compiled for BOTH image lights (sky / interior), then one frame drawn with everything
 * visible and no frustum culling, so every geometry buffer and texture is on the GPU and the
 * shadow programs exist before the first visit. Nothing is uploaded or compiled later when the
 * walker reaches a floor by the stairs (Luisa 11-dic-2026: freezes climbing the stairs).
 */
function warmUp() {
  const groups = Object.values(levelGroups);
  const was = groups.map((g) => g.visible);
  for (const g of groups) g.visible = true;
  const culled: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.frustumCulled) {
      culled.push(o);
      o.frustumCulled = false;
    }
  });
  const env = scene.environment;
  for (const e of [interiorEnv, env]) {
    if (!e) continue;
    scene.environment = e;
    renderer.compile(scene, persp);
  }
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, persp);
  scene.environment = env;
  for (const o of culled) o.frustumCulled = true;
  groups.forEach((g, i) => (g.visible = was[i]));
  renderer.shadowMap.needsUpdate = true;
}

Promise.all([texturesReady, skyReady]).then(() => {
  if (new URLSearchParams(location.search).has("seguro")) safe.applySafe(3);
  else {
    for (let level = 1; level <= 3 && safe.blackShare() > 0.4; level++) safe.applySafe(level);
  }
  (window as unknown as { __PARQUE_SAFE?: number }).__PARQUE_SAFE = safe.level;
  warmUp();
}).then(() =>
  requestAnimationFrame(() => {
    (window as unknown as { __PARQUE_READY?: boolean }).__PARQUE_READY = true;
  }),
);
tick();
