/**
 * WebGL renderer, depth layers of coplanar materials (t48) and the generated sky
 * (background + image-based light).
 */
import * as THREE from "three";

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // vehicle gates roll up into the slab: clipped at the ceiling (scene/index.ts)
  renderer.localClippingEnabled = true;
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

/**
 * Depth layers for surfaces that are coplanar by construction (t48): a wall face flush with a
 * slab edge, a column face flush with a wall, the N1 facade continuing a basement wall, a door
 * frame flush with its wall, grass under the street asphalt… Each material gets a fixed
 * polygonOffset (positive = pushed back; units = layer, slope factor ±1), so where two different materials share a plane the
 * same one always wins and nothing flickers. zscan() verifies no equal-layer pair overlaps.
 */
export const Z_LAYERS: Record<string, number> = {
  hazard: -3, steelFire: -2, parkCol: -1, parkGold: -4, parkGuard: -4, parkPlinth: -4, voussoir: -1, frameBlack: -1,
  parkSlab: 1, plaza: 1, paver: 1, cableOrange: 1,
  parkCap: 2, stucco: 2, concrete: 3, parkFloor: 3, stone: 4, grass: 4, mortar: 5,
};
export function applyZLayers(scene: THREE.Scene) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.name) return;
    const key = mesh.name.slice(mesh.name.lastIndexOf(":") + 1);
    const layer = Z_LAYERS[key];
    if (!layer) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (m.polygonOffset) continue;
      m.polygonOffset = true;
      // The slope term stays ±1 for every layer: with factor = layer a floor finish (layer 3)
      // was pushed back so much more than the slab 2 cm under it (layer 1) at grazing angles
      // that the slab top won a few metres ahead of the walker, drawing a light/dark line
      // that travelled with the camera across the basement floors. Equal slopes keep the
      // order between coplanar faces (decided by the units) and never beat a real 2 cm gap.
      m.polygonOffsetFactor = Math.sign(layer);
      m.polygonOffsetUnits = layer;
    }
  });
}

// Warm late-afternoon sky (scripts/make-sky.py): background and image-based light, so the
// glass reflects the pink-lit clouds like the renders.
export function loadSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  return new Promise<void>((resolve) => {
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
}

/**
 * Soft, world-neutral environment for the basements and stair wells. The sky map has a hard
 * horizon and a bright sun disc: reflected on the satin parking floor they drew a light/dark
 * line a few metres ahead and a hotspot that travelled with the walker. Down there the image
 * light is a smooth vertical gradient (lit ceiling, darker floor) with no edge to reflect.
 */
export function makeInteriorEnv(renderer: THREE.WebGLRenderer) {
  // Same size as the sky (tex/cielo.jpg, 2048 x 1024): its PMREM then has the same cube-UV size,
  // so swapping scene.environment on the stairs (below N+0.50) reuses the same shader programs
  // (a different size is a different CUBEUV define: every lit material was recompiled there).
  const w = 2048;
  const h = 1024;
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    // v = 1 at the zenith, −1 at the nadir (DataTexture rows start at the bottom)
    const v = (j / (h - 1)) * 2 - 1;
    const t = 0.5 + 0.5 * Math.sin((v * Math.PI) / 2);
    const l = 0.42 + 0.36 * t * t * (3 - 2 * t);
    for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4;
      data[k] = Math.round(255 * l * 0.99);
      data[k + 1] = Math.round(255 * l);
      data[k + 2] = Math.round(255 * l * 1.03);
      data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}
