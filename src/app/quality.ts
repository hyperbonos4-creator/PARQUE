/**
 * Render quality: fixed modes (alta / rápida) and an adaptive "auto" that walks down a ladder of
 * tiers while the frame rate stays low and climbs back when it recovers.
 *
 *   tier          pixel ratio   sun shadows        porcelain reflection
 *   0 alta        ≤ 2.00        2048², PCF soft    0.45 × width (≤ 768²)
 *   1 media-alta  ≤ 1.75        2048², PCF soft    0.45 × width (≤ 768²) ← auto on desktop
 *   2 media       ≤ 1.25        1024², PCF soft    0.35 × width (≤ 768²) ← auto on phones/tablets
 *   3 baja          1.00        1024², PCF soft    off   (same filter: no shader recompile)
 *   4 mínima        1.00        off                off                   ← "rápida"
 *
 * The sun never moves, so its shadow map is only re-rendered when something that casts a
 * shadow changes (a door leaf, a rolling gate, the visible levels, the shadow settings):
 * `invalidateShadows()` / `trackShadowState()`. Before, the 2048² map (≈100 draw calls,
 * ≈90k triangles) was redrawn on every frame.
 *
 * The reflection is a second full-scene render: up to 1600² at 0.70 it doubled the cost of
 * "alta" (Luisa 11-dic-2026, 3 fps). It is now 0.45 × width capped at 768², and main.ts skips
 * the pass entirely when the camera is above Nivel 1 (REFLECT_MAX_Y) or off N1.
 */
import * as THREE from "three";
import type { Reflector } from "three/examples/jsm/objects/Reflector.js";

export type QualityMode = "auto" | "high" | "fast";

export interface Tier {
  label: string;
  /** Upper bound of the pixel ratio (the device ratio wins when lower). */
  dpr: number;
  shadows: boolean;
  shadowSize: number;
  shadowType: THREE.ShadowMapType;
  /** Reflection target width as a share of the drawing buffer width; 0 = no reflection. */
  reflector: number;
}

export const TIERS: Tier[] = [
  { label: "alta", dpr: 2, shadows: true, shadowSize: 2048, shadowType: THREE.PCFSoftShadowMap, reflector: 0.45 },
  { label: "media-alta", dpr: 1.75, shadows: true, shadowSize: 2048, shadowType: THREE.PCFSoftShadowMap, reflector: 0.45 },
  { label: "media", dpr: 1.25, shadows: true, shadowSize: 1024, shadowType: THREE.PCFSoftShadowMap, reflector: 0.35 },
  { label: "baja", dpr: 1, shadows: true, shadowSize: 1024, shadowType: THREE.PCFSoftShadowMap, reflector: 0 },
  { label: "mínima", dpr: 1, shadows: false, shadowSize: 1024, shadowType: THREE.PCFShadowMap, reflector: 0 },
];
const HIGH = 0;
/** Largest floor-reflection target (px, square). */
export const REFLECTOR_MAX = 768;
const FAST = TIERS.length - 1;

/** Phones and tablets: coarse pointer and a small screen. */
export function isHandheld() {
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  return coarse && Math.min(screen.width, screen.height) < 900;
}

/** Auto: drop a tier below this fps (sustained), climb back above the second one. */
const SLOW_FPS = 26;
const SLOW_SECONDS = 2.5;
const FAST_FPS = 55;
const FAST_SECONDS = 8;
/** Seconds ignored after a change (shader compiles, render-target reallocations). */
const SETTLE = 2;

export interface QualityCtx {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  reflector: Reflector;
  setShadows: (on: boolean) => void;
  setShadowMapSize: (n: number) => void;
  /** User/safe-mode permission for shadows (the "Sombras" checkbox, safe level ≥ 1 clears it). */
  shadowsAllowed: () => boolean;
  /** Called after every change (status line). */
  onChange?: (q: Quality) => void;
}

export class Quality {
  mode: QualityMode = "auto";
  tier: number;
  pixelRatio = 1;
  /** Tier forced by a measurement hook: auto does not move it. */
  pinned = false;
  /** Last measured frame rate (real time, not the clamped simulation step). */
  fps = 0;
  private readonly startTier: number;
  /** Best tier auto may climb back to (a tier that proved too slow is not retried). */
  private ceiling: number;
  private frames = 0;
  private windowStart = 0;
  private lastFrame = 0;
  private slowFor = 0;
  private fastFor = 0;
  private settleUntil = 0;
  private shadowKey = "";
  private shadowSize = 0;

  constructor(private readonly ctx: QualityCtx) {
    this.startTier = isHandheld() ? 2 : 1;
    this.tier = this.startTier;
    this.ceiling = this.startTier;
    ctx.renderer.shadowMap.autoUpdate = false;
    ctx.renderer.shadowMap.needsUpdate = true;
  }

  get current(): Tier {
    return TIERS[this.tier];
  }
  /** The porcelain reflection is drawn at this tier. */
  get reflectorOn() {
    return this.current.reflector > 0;
  }
  get label() {
    return this.mode === "auto" ? `auto · ${this.current.label}` : this.current.label;
  }

  setMode(mode: QualityMode) {
    this.mode = mode;
    this.pinned = false;
    this.tier = mode === "high" ? HIGH : mode === "fast" ? FAST : this.startTier;
    this.ceiling = this.startTier;
    this.slowFor = this.fastFor = 0;
    this.apply();
  }

  /** Apply the current tier: pixel ratio, reflection target, shadows (type, size, on/off). */
  apply() {
    const { renderer, scene, setShadows, setShadowMapSize, shadowsAllowed } = this.ctx;
    const t = this.current;
    this.pixelRatio = this.mode === "fast" ? 1 : Math.min(window.devicePixelRatio, t.dpr);
    renderer.setPixelRatio(this.pixelRatio);
    this.syncReflector();
    renderer.setSize(window.innerWidth, window.innerHeight);
    const shadows = t.shadows && shadowsAllowed();
    const recompile = renderer.shadowMap.enabled !== shadows || (shadows && renderer.shadowMap.type !== t.shadowType);
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.type = t.shadowType;
    setShadows(shadows);
    if (shadows && t.shadowSize !== this.shadowSize) {
      this.shadowSize = t.shadowSize;
      setShadowMapSize(t.shadowSize);
    }
    // Only a change of shadow on/off or filter needs new shader programs; recompiling every
    // material on each call caused a visible hitch.
    if (recompile) {
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(m)) m.forEach((x) => (x.needsUpdate = true));
        else if (m) m.needsUpdate = true;
      });
    }
    this.invalidateShadows();
    this.settleUntil = performance.now() + SETTLE * 1000;
    this.ctx.onChange?.(this);
  }

  /** Floor-reflection target: a share of the drawing buffer width, square, clamped. */
  syncReflector() {
    const share = this.current.reflector || 0.35;
    const n = Math.min(REFLECTOR_MAX, Math.max(384, Math.round(window.innerWidth * this.pixelRatio * share)));
    const rt = this.ctx.reflector.getRenderTarget();
    if (rt.width !== n || rt.height !== n) rt.setSize(n, n);
  }

  /** Re-render the sun shadow map on the next frame. */
  invalidateShadows() {
    this.ctx.renderer.shadowMap.needsUpdate = true;
  }

  /**
   * Re-render the shadow map only when `key` (a digest of everything that casts a moving or
   * toggled shadow) changed since the last frame.
   */
  trackShadowState(key: string) {
    if (key !== this.shadowKey) {
      this.shadowKey = key;
      this.invalidateShadows();
    }
  }

  /** Once per rendered frame: frame-rate meter and the auto ladder. Returns fps once a second. */
  frame(now = performance.now()): number | null {
    // a long gap (tab in the background, a breakpoint) restarts the measurement; slow frames
    // (even 2–3 fps on a weak GPU) still count, so auto can step down there too
    if (this.lastFrame && (now - this.lastFrame > 2000 || document.hidden)) {
      this.frames = 0;
      this.windowStart = now;
    }
    this.lastFrame = now;
    if (!this.windowStart) this.windowStart = now;
    this.frames++;
    const span = (now - this.windowStart) / 1000;
    if (span < 1) return null;
    this.fps = this.frames / span;
    this.frames = 0;
    this.windowStart = now;
    if (this.mode === "auto" && !this.pinned && now > this.settleUntil) this.adapt(span);
    return this.fps;
  }

  private adapt(span: number) {
    this.slowFor = this.fps < SLOW_FPS ? this.slowFor + span : 0;
    this.fastFor = this.fps > FAST_FPS ? this.fastFor + span : 0;
    if (this.slowFor > SLOW_SECONDS && this.tier < FAST) {
      // this tier is too heavy for the device: never climb back to it
      this.ceiling = Math.max(this.ceiling, this.tier + 1);
      this.tier++;
      this.slowFor = this.fastFor = 0;
      this.apply();
    } else if (this.fastFor > FAST_SECONDS && this.tier > this.ceiling) {
      this.tier--;
      this.slowFor = this.fastFor = 0;
      this.apply();
    }
  }
}
