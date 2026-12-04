/** Render fallbacks for weak or buggy GPUs/drivers ("?seguro=1"). */
import * as THREE from "three";

export interface SafeCtx {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  setShadows: (on: boolean) => void;
  shadowChk: HTMLInputElement | null;
  camera: () => THREE.Camera;
}

export function createSafeMode(ctx: SafeCtx) {
  const { renderer, scene, setShadows, shadowChk } = ctx;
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
    renderer.render(scene, ctx.camera());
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
  return {
    applySafe,
    blackShare,
    /** 0 = normal, 1 = no shadows, 2 = no IBL/normal maps, 3 = Lambert. */
    get level() {
      return safeLevel;
    },
  };
}
