import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { PMREMGenerator } from "three";
import { X1, Y1, auditPlan, walls, type Wall } from "./data/plan";
import { createScene } from "./scene";
import { sampleGround } from "./site";

const issues = auditPlan().filter((i) => i.level === "error");
if (issues.length) console.error(issues);

const canvas = document.querySelector<HTMLCanvasElement>("#view");
if (!canvas) throw new Error("canvas");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const { scene, guides, update } = createScene();

const pmrem = new PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.background = new THREE.Color("#b7d0ea");
scene.environment = pmrem.fromScene(envScene, 0.04).texture;
pmrem.dispose();

const persp = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.08, 400);
const ortho = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 200);
let camera: THREE.Camera = persp;

const orbit = new OrbitControls(persp, canvas);
orbit.target.set(X1 * 0.48, 1.6, Y1 * 0.42);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.minDistance = 1.4;
orbit.maxDistance = 90;
orbit.update();

type Preset = {
  id: string;
  label: string;
  pos?: [number, number, number];
  target?: [number, number, number];
  plan?: boolean;
  levels?: boolean;
  walk?: boolean;
};

const presets: Preset[] = [
  { id: "parque", label: "Fachada parque", pos: [X1 * 0.48, 2.05, -20], target: [X1 * 0.5, 1.8, 3] },
  { id: "posterior", label: "Calle posterior", pos: [-6, 1.1, Y1 + 11], target: [20, -2.4, Y1 + 0.6] },
  { id: "plazoleta", label: "Plazoleta", pos: [10.6, 1.62, 12.4], target: [13.4, 1.35, 17.2], walk: true },
  { id: "planta", label: "Planta nivel 1", plan: true },
  { id: "corte", label: "Corte calles", pos: [-4, -1.5, Y1 + 9], target: [22, -3.2, Y1 + 0.4], levels: true },
];

const nav = document.querySelector<HTMLElement>("#presets");
const hint = document.querySelector<HTMLElement>("#hint");
const orbitBtn = document.querySelector<HTMLButtonElement>("#orbit");
const walkBtn = document.querySelector<HTMLButtonElement>("#walk");
const levelsBtn = document.querySelector<HTMLButtonElement>("#levels");

let mode: "orbit" | "walk" = "orbit";
let active = "parque";
const walk = {
  x: 13.2,
  y: 13.2,
  yaw: 0.15,
  pitch: -0.04,
  locked: false,
};

function fitOrtho() {
  const halfH = 24;
  const halfW = halfH * (window.innerWidth / window.innerHeight);
  // Plan view flips X so the sheet's left (local 114, low end) sits on the left.
  const plan = active === "planta";
  ortho.left = plan ? halfW : -halfW;
  ortho.right = plan ? -halfW : halfW;
  ortho.top = halfH;
  ortho.bottom = -halfH;
  ortho.updateProjectionMatrix();
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  persp.aspect = window.innerWidth / window.innerHeight;
  persp.updateProjectionMatrix();
  fitOrtho();
}
window.addEventListener("resize", resize);

function setMode(next: "orbit" | "walk") {
  mode = next;
  orbit.enabled = next === "orbit" && active !== "planta";
  orbitBtn?.classList.toggle("on", next === "orbit");
  walkBtn?.classList.toggle("on", next === "walk");
  if (hint) {
    hint.textContent =
      next === "walk"
        ? "Clic para mirar · WASD avanza · Shift corre · Esc sale"
        : "Arrastre para orbitar · rueda para acercarse · teclas 1–5 cambian la vista";
  }
  if (next === "walk" && active === "planta") applyPreset(presets[2]);
}

function applyPreset(p: Preset) {
  active = p.id;
  nav?.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.id === p.id));
  guides.visible = Boolean(p.levels);
  levelsBtn?.classList.toggle("on", guides.visible);
  const roofs = (scene.userData.roofs ?? []) as THREE.Object3D[];
  for (const roof of roofs) roof.visible = !p.plan;
  const labels = scene.getObjectByName("labels");
  if (labels) labels.visible = Boolean(p.plan);
  if (p.plan) {
    setMode("orbit");
    orbit.enabled = false;
    camera = ortho;
    ortho.position.set(X1 / 2, 80, Y1 / 2);
    ortho.up.set(0, 0, 1);
    ortho.lookAt(X1 / 2, 0, Y1 / 2);
    fitOrtho();
    scene.fog = null;
    return;
  }
  scene.fog = new THREE.Fog("#d5e2ee", 70, 150);
  camera = persp;
  if (!p.pos || !p.target) return;
  persp.position.set(...p.pos);
  orbit.target.set(...p.target);
  orbit.update();
  if (p.walk) {
    walk.x = p.pos[0];
    walk.y = p.pos[2];
    const dx = p.target[0] - p.pos[0];
    const dz = p.target[2] - p.pos[2];
    walk.yaw = Math.atan2(dx, dz);
    walk.pitch = -0.06;
    setMode("walk");
  } else {
    setMode("orbit");
  }
}

presets.forEach((p, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = p.label;
  b.dataset.id = p.id;
  b.addEventListener("click", () => applyPreset(p));
  nav?.appendChild(b);
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === String(i + 1)) applyPreset(p);
  });
});

orbitBtn?.addEventListener("click", () => {
  if (active === "planta") applyPreset(presets[0]);
  setMode("orbit");
});
walkBtn?.addEventListener("click", () => {
  if (active === "planta") applyPreset(presets[2]);
  else setMode("walk");
});
levelsBtn?.addEventListener("click", () => {
  guides.visible = !guides.visible;
  levelsBtn.classList.toggle("on", guides.visible);
});

canvas.addEventListener("click", () => {
  if (mode === "walk") canvas.requestPointerLock();
});
document.addEventListener("pointerlockchange", () => {
  walk.locked = document.pointerLockElement === canvas;
});
document.addEventListener("mousemove", (e) => {
  if (!walk.locked) return;
  walk.yaw -= e.movementX * 0.0022;
  walk.pitch -= e.movementY * 0.002;
  walk.pitch = Math.max(-0.9, Math.min(0.7, walk.pitch));
});

const keys = new Set<string>();
window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "KeyF") setMode("walk");
  if (e.code === "KeyO") setMode("orbit");
  if (e.code === "KeyN") levelsBtn?.click();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

function collide(x: number, y: number, feet: number) {
  const radius = 0.26;
  let cx = x;
  let cy = y;
  for (let pass = 0; pass < 2; pass++) {
    for (const w of walls) {
      if (feet < w.z0 + 0.05 || feet > w.z1 - 0.15) continue;
      const dx = w.x1 - w.x0;
      const dy = w.y1 - w.y0;
      const len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      let t = ((cx - w.x0) * dx + (cy - w.y0) * dy) / (len * len);
      t = Math.max(0, Math.min(1, t));
      const along = t * len;
      if (openingAllows(w, along, feet)) continue;
      const px = w.x0 + (dx / len) * along;
      const py = w.y0 + (dy / len) * along;
      let ox = cx - px;
      let oy = cy - py;
      const dist = Math.hypot(ox, oy);
      const min = radius + w.thickness * 0.5;
      if (dist < min) {
        if (dist < 1e-5) {
          ox = -dy / len;
          oy = dx / len;
        } else {
          ox /= dist;
          oy /= dist;
        }
        cx = px + ox * min;
        cy = py + oy * min;
      }
    }
  }
  return { x: cx, y: cy };
}

function openingAllows(w: Wall, along: number, feet: number) {
  for (const op of w.openings) {
    if (!op.passable) continue;
    if (Math.abs(along - op.at) <= op.width * 0.5 - 0.08 && feet > op.z0 - 0.05 && feet < op.z1 - 0.15) {
      return true;
    }
  }
  return false;
}

applyPreset(presets[0]);

const clock = new THREE.Clock();

function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  update(clock.elapsedTime);
  if (mode === "walk") {
    const speed = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.2 : 3.6) * dt;
    const sin = Math.sin(walk.yaw);
    const cos = Math.cos(walk.yaw);
    let mx = 0;
    let my = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) {
      mx += sin;
      my += cos;
    }
    if (keys.has("KeyS") || keys.has("ArrowDown")) {
      mx -= sin;
      my -= cos;
    }
    if (keys.has("KeyA") || keys.has("ArrowLeft")) {
      mx += cos;
      my -= sin;
    }
    if (keys.has("KeyD") || keys.has("ArrowRight")) {
      mx -= cos;
      my += sin;
    }
    if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      const next = collide(walk.x + (mx / len) * speed, walk.y + (my / len) * speed, sampleGround(walk.x, walk.y) + 0.4);
      walk.x = Math.max(-18, Math.min(X1 + 16, next.x));
      walk.y = Math.max(-22, Math.min(Y1 + 16, next.y));
    }
    const eye = sampleGround(walk.x, walk.y) + 1.62;
    persp.position.set(walk.x, eye, walk.y);
    const cp = Math.cos(walk.pitch);
    persp.lookAt(
      walk.x + Math.sin(walk.yaw) * cp,
      eye + Math.sin(walk.pitch),
      walk.y + Math.cos(walk.yaw) * cp,
    );
  } else if (camera === persp) {
    orbit.update();
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

requestAnimationFrame(() => {
  (window as unknown as { __PARQUE_READY?: boolean }).__PARQUE_READY = true;
});
tick();
