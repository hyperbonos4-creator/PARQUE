/**
 * window.__parque: hooks of the headless scripts (shots, perf, zscan, render comparisons).
 * They drive the same functions as the UI through `HookCtx` (main.ts builds it).
 */
import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Reflector } from "three/examples/jsm/objects/Reflector.js";
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import type { makeCollider } from "../collision.ts";
import type { DoorState } from "../doors.ts";
import type { LevelId } from "../parking.ts";
import { levelOfHeight, STAIR_CORES, type FloorId, type LiftSim, type TowerId } from "../vertical.ts";
import type { buildLifts } from "../scene/circulacion/liftScene.ts";
import type { Room } from "./locales.ts";
import { presets, type Preset } from "./presets.ts";
import { zscan } from "./zscan.ts";
import type { Quality, QualityMode } from "./quality.ts";

type Collider = ReturnType<typeof makeCollider>;
export interface HookCtx {
  walk: { x: number; y: number; yaw: number; pitch: number; vx: number; vy: number; eye: number; h: number; level: FloorId };
  walkStep: (dt: number, f: number, s: number, run?: boolean) => void;
  groundAt: (x: number, y: number) => number;
  feetH: () => number;
  persp: THREE.PerspectiveCamera;
  ortho: THREE.OrthographicCamera;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  orbit: OrbitControls;
  reflector: Reflector;
  guides: THREE.Group;
  lifts: LiftSim[];
  liftView: ReturnType<typeof buildLifts>;
  doorState: DoorState;
  collider: Collider;
  levelColliders: Record<Exclude<FloorId, "N1">, Collider>;
  setTowerCut: (t: TowerId | null) => void;
  stepLifts: (dt: number) => void;
  doorAction: () => void;
  resetView: () => void;
  setMode: (m: "orbit" | "walk") => void;
  setCut: (level: LevelId | null) => void;
  setShadows: (on: boolean) => void;
  applyPreset: (p: Preset, opts?: { caption?: boolean }) => void;
  toWorld: (p: [number, number, number]) => THREE.Vector3;
  keys: Set<string>;
  openPanel: (room: Room) => void;
  tagEls: Array<{ el: HTMLButtonElement; room: Room; pos: THREE.Vector3 }>;
  camera: THREE.Camera;
  topActive: boolean;
  orthoBounds: [number, number, number, number] | null;
  quality: Quality;
  /** N1 tag occluders (app/locales.ts): counts and the cost of a full occlusion sweep. */
  occluderStats?: () => unknown;
  readonly mode: "orbit" | "walk";
  readonly pickedDoor: string | null;
  /** Text of the lift prompt under the crosshair (null if none). */
  readonly pickedAimText: string | null;
}

export function installTestHooks(app: HookCtx) {
  // Hooks for the headless screenshot script (scripts/shots.mjs).
  const hooks = {
    /** Walk physics without rendering: `seconds` of input (forward f, strafe s) at 20 steps/s. */
    simulate: (f: number, s: number, seconds: number, yaw?: number) => {
      if (yaw !== undefined) app.walk.yaw = yaw;
      const track: Array<[number, number, string, number]> = [];
      for (let t = 0; t < seconds; t += 0.05) {
        app.walkStep(0.05, f, s);
        track.push([app.walk.x, app.walk.y, app.walk.level, app.groundAt(app.walk.x, app.walk.y)]);
      }
      app.walk.vx = app.walk.vy = 0;
      app.walk.eye = Number.NaN;
      return { x: app.walk.x, y: app.walk.y, level: app.walk.level, ground: app.groundAt(app.walk.x, app.walk.y), track };
    },
    /** Visible surfaces hit by a vertical ray at plan (x, y): [mesh name or parent name, height]. */
    probe: (x: number, y: number) => {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 30, -y), new THREE.Vector3(0, -1, 0));
      ray.camera = app.persp;
      return ray
        .intersectObject(app.scene, true)
        .filter((h) => {
          for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false;
          return true;
        })
        .map((h) => [h.object.name || h.object.parent?.name || "?", +h.point.y.toFixed(3)]);
    },
    /** Surfaces under a screen point (normalised device coords): [name, plan x, plan y, height]. */
    pick: (nx: number, ny: number) => {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(nx, ny), app.camera);
      return ray
        .intersectObject(app.scene, true)
        .filter((h) => {
          for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false;
          return (h.object as THREE.Mesh).isMesh === true;
        })
        .slice(0, 4)
        .map((h) => [h.object.name || h.object.parent?.name || "?", +h.point.x.toFixed(3), +(-h.point.z).toFixed(3), +h.point.y.toFixed(3)]);
    },
    /** Basement level of the walk ("N1" on the ground level / street). */
    level: () => app.walk.level,
    /** Feet height of the walker. */
    feet: () => app.feetH(),
    /** Lifts: state of each car. */
    lifts: () => app.lifts.map((l) => ({ id: l.car.id, z: l.z, door: l.door, state: l.state, at: l.at(), queue: [...l.queue], target: l.target })),
    /** Press a car button / landing call of lift i. */
    liftPress: (i: number, f: FloorId) => {
      app.lifts[i].press(f);
      app.liftView.refresh();
    },
    /** Advance doors and lifts by `seconds` without input (headless). */
    advance: (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) {
        app.doorState.update(0.05);
        app.collider.setOpen(app.doorState.openIds());
        for (const c of Object.values(app.levelColliders)) c.setOpen(app.doorState.openIds());
        app.stepLifts(0.05);
        app.walkStep(0.05, 0, 0);
      }
      app.liftView.update(0);
      return app.lifts.map((l) => ({ z: l.z, door: l.door, at: l.at() }));
    },
    pressE: () => app.doorAction(),
    /** Walk on a basement level (or "N1"). */
    walkLevel: (level: FloorId, x: number, y: number, yaw: number, pitch = -0.05) => {
      app.resetView();
      app.walk.level = level;
      app.walk.x = x;
      app.walk.y = y;
      app.walk.vx = app.walk.vy = 0;
      app.walk.eye = Number.NaN;
      app.walk.h = Number.NaN;
      app.walk.yaw = yaw;
      app.walk.pitch = pitch;
      app.setMode("walk");
    },
    /**
     * Z-fighting scan (t48): every opaque, visible-by-default mesh triangle in world space,
     * bucketed by plane (normal to 1e-3, offset to 1 mm); triangles of the same plane and facing
     * that overlap by more than minArea m² are reported (decals with polygonOffset excluded).
     */
    zscan: (minArea = 2e-4, maxReport = 60) => zscan(app.scene, app.persp, minArea, maxReport),
    /** Walk with the feet at height h (on a stair flight). */
    walkH: (level: FloorId, x: number, y: number, h: number, yaw: number, pitch = -0.05) => {
      hooks.walkLevel(level, x, y, yaw, pitch);
      app.walk.h = h;
    },
    /** Exact top view of a basement (or null = everything) for the plan overlays: ortho camera over [x0..x1] x [y0..y1]. */
    topView: (level: LevelId | null, x0: number, y0: number, x1: number, y1: number, shadows = false) => {
      app.setMode("orbit");
      app.setCut(level);
      // plan-like: no sun shadows, no ceiling fixtures or door housings over the floor
      app.topActive = true;
      app.renderer.shadowMap.enabled = shadows;
      app.setShadows(shadows);
      app.scene.traverse((o) => {
        if (/@(led|door):/.test(o.name)) {
          o.userData.topHidden = true;
          o.visible = false;
        }
      });
      app.orbit.enabled = false;
      app.camera = app.ortho;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      app.ortho.position.set(cx, 60, -cy);
      app.ortho.up.set(0, 0, -1);
      app.ortho.lookAt(cx, -20, -cy);
      app.orthoBounds = [-(x1 - x0) / 2, (x1 - x0) / 2, (y1 - y0) / 2, -(y1 - y0) / 2];
      [app.ortho.left, app.ortho.right, app.ortho.top, app.ortho.bottom] = app.orthoBounds;
      app.ortho.near = 0.1;
      app.ortho.far = 200;
      app.ortho.updateProjectionMatrix();
      app.scene.fog = null;
      const labels = app.scene.getObjectByName("labels");
      if (labels) labels.visible = false;
    },
    cut: (level: LevelId | null) => app.setCut(level),
    towerCut: (t: TowerId | null) => app.setTowerCut(t),
    reflector: app.reflector,
    /** Quality mode ("auto" | "high" | "fast") and the current tier label. */
    setQuality: (mode: QualityMode) => {
      app.quality.setMode(mode);
      return app.quality.label;
    },
    /** Force a tier of the auto ladder (0 alta … 4 mínima) for measurements. */
    setTier: (tier: number) => {
      app.quality.tier = Math.max(0, Math.min(4, tier));
      app.quality.pinned = true;
      app.quality.apply();
      return app.quality.label;
    },
    quality: () => ({ mode: app.quality.mode, tier: app.quality.tier, label: app.quality.label, fps: app.quality.fps }),
    /**
     * Performance probe (scripts/perf.mjs): renders `frames` frames of the current view and
     * returns the mean CPU+GPU time per frame (gl.finish) and renderer.info of the last frame
     * (shadow and reflection passes included).
     */
    bench: (frames = 20, forceShadows = false) => {
      const info = app.renderer.info;
      const auto = info.autoReset;
      info.autoReset = false;
      const gl = app.renderer.getContext();
      const px = new Uint8Array(4);
      app.renderer.render(app.scene, app.camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now();
      for (let i = 0; i < frames; i++) {
        info.reset();
        // forceShadows: worst case, the shadow map redrawn every frame (a door swinging)
        if (forceShadows) app.renderer.shadowMap.needsUpdate = true;
        app.renderer.render(app.scene, app.camera);
      }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const ms = (performance.now() - t0) / frames;
      const r = { ms: +ms.toFixed(1), calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0, tier: app.quality.label, pixelRatio: app.renderer.getPixelRatio(), shadows: app.renderer.shadowMap.enabled, reflector: app.reflector.visible };
      info.autoReset = auto;
      return r;
    },
    preset: (id: string) => {
      const p = presets.find((q) => q.id === id);
      if (p) app.applyPreset(p, { caption: false });
      return Boolean(p);
    },
    walkTo: (x: number, y: number, yaw: number, pitch = -0.05) => {
      app.resetView();
      app.walk.level = "N1";
      app.walk.x = x;
      app.walk.y = y;
      app.walk.vx = app.walk.vy = 0;
      app.walk.eye = Number.NaN;
      app.walk.h = Number.NaN;
      app.walk.yaw = yaw;
      app.walk.pitch = pitch;
      app.setMode("walk");
    },
    /** Walk mode standing at (x, y) with the feet at h (a stair tread / landing): level from h. */
    walkAt: (x: number, y: number, h: number, yaw: number, pitch = -0.05) => {
      app.resetView();
      app.walk.level = levelOfHeight(h);
      app.walk.x = x;
      app.walk.y = y;
      app.walk.vx = app.walk.vy = 0;
      app.walk.eye = Number.NaN;
      app.walk.h = h;
      app.walk.yaw = yaw;
      app.walk.pitch = pitch;
      app.setMode("walk");
    },
    mode: () => app.mode,
    /** Live walk state (stair-climb perf probe drives yaw while KeyW is held). */
    walkRef: () => app.walk,
    /** Stair wells (plan) for the climb probe. */
    cores: () => STAIR_CORES.map((c) => ({ id: c.id, x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, yd: c.yd, n0: c.n0, n7: c.n7 })),
    /** Scene and renderer for diagnostics from the console / headless scripts. */
    three: () => ({ scene: app.scene, renderer: app.renderer, camera: app.camera }),
    /** Tag occluders of the N1 locales (perf check). */
    occluderStats: () => app.occluderStats?.() ?? null,
    /** Floor reflection: drawn this frame and its render-target size. */
    reflectorState: () => ({ visible: app.reflector.visible, size: app.reflector.getRenderTarget().width }),
    guides: (on: boolean) => (app.guides.visible = on),
    // Free camera for the render comparisons: plan coordinates (x, height, plan y).
    cam: (px: number, ph: number, py: number, tx: number, th: number, ty: number, fov = 48) => {
      app.resetView();
      app.setMode("orbit");
      app.camera = app.persp;
      app.persp.fov = fov;
      app.persp.updateProjectionMatrix();
      app.persp.position.copy(app.toWorld([px, ph, py]));
      app.orbit.target.copy(app.toWorld([tx, th, ty]));
      // vistas de inspección que miran hacia arriba (copas de los árboles): sin el tope de órbita
      app.orbit.maxPolarAngle = th > ph ? Math.PI * 0.9 : Math.PI * 0.49;
      app.orbit.update();
    },
    /** Triangles / draw calls of the last frame (perf check). */
    renderInfo: () => ({ calls: app.renderer.info.render.calls, triangles: app.renderer.info.render.triangles }),
    key: (code: string, down: boolean) => (down ? app.keys.add(code) : app.keys.delete(code)),
    openLocal: (id: string) => {
      const r = geom.rooms.find((q) => q.id === id);
      if (r) app.openPanel(r);
    },
    position: () => ({ x: app.walk.x, y: app.walk.y }),
    tags: () => app.tagEls.filter((t) => t.el.style.display !== "none").map((t) => t.room.id),
    /** Door tests: same action as pressing E; toggle by id; swing amounts; door under the crosshair/nearest. */
    toggleDoor: (id: string) => app.doorState.toggle(id),
    doorAmounts: () => app.doorState.amounts(),
    pickedDoor: () => app.pickedDoor,
    pickedAim: () => app.pickedAimText,
    openDoor: (id: string, on: boolean) => {
      if (app.doorState.isOpen(id) !== on) app.doorState.toggle(id);
      app.doorState.progress[id] = on ? 1 : 0;
    },
  };
  (window as unknown as { __parque: unknown }).__parque = hooks;
  return hooks;
}
