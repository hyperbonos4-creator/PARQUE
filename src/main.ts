import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { PMREMGenerator } from "three";
import geom from "./data/nivel1.geometry.json";
import { createScene } from "./scene";
import { D, W, sampleGround } from "./site";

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
orbit.target.set(W * 0.48, 1.6, D * 0.4);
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
  { id: "parque", label: "Fachada parque", pos: [W * 0.5, 2.1, -20], target: [W * 0.48, 1.7, 6] },
  { id: "posterior", label: "Calle posterior", pos: [-5, 0.4, D + 14], target: [18, -2.2, D - 1] },
  { id: "plazoleta", label: "Plazoleta", pos: [13.1, 1.62, 19.4], target: [15.6, 1.35, 26.5], walk: true },
  { id: "planta", label: "Planta nivel 1", plan: true },
  { id: "corte", label: "Corte calles", pos: [-8, 1.5, D + 16], target: [16, -4, D - 1], levels: true },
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
  const halfH = 30;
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
    ortho.position.set(W / 2, 90, D / 2);
    ortho.up.set(0, 0, 1);
    ortho.lookAt(W / 2, 0, D / 2);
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
  const radius = 0.28;
  let cx = x;
  let cy = y;
  if (feet > -0.15 && feet < 4.05) {
    for (const ring of geom.walls) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len2 = dx * dx + dy * dy;
        if (len2 < 1e-8) continue;
        let t = ((cx - a[0]) * dx + (cy - a[1]) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const px = a[0] + dx * t;
        const py = a[1] + dy * t;
        let ox = cx - px;
        let oy = cy - py;
        const dist = Math.hypot(ox, oy);
        if (dist < radius && dist > 1e-5) {
          cx = px + (ox / dist) * radius;
          cy = py + (oy / dist) * radius;
        }
      }
    }
  }
  // Retaining wall along the rear face, open at the garage doors.
  if (cy > D - 0.3 && cy < D + 0.6 && feet < 0.2) {
    const inDoor = geom.gates.some((g) => cx > g.x0 + 0.2 && cx < g.x1 - 0.2 && feet > g.sill + 0.2 && feet < g.head - 0.15);
    if (!inDoor) {
      const target = cy > D ? D + 0.45 : D - 0.45;
      cy = target;
    }
  }
  return { x: cx, y: cy };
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
      walk.x = Math.max(-20, Math.min(W + 16, next.x));
      walk.y = Math.max(-24, Math.min(D + 18, next.y));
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
