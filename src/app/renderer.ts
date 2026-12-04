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
 * polygonOffset (positive = pushed back), so where two different materials share a plane the
 * same one always wins and nothing flickers. zscan() verifies no equal-layer pair overlaps.
 */
export const Z_LAYERS: Record<string, number> = {
  hazard: -3, steelFire: -2, parkCol: -1, voussoir: -1, frameBlack: -1,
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
      m.polygonOffsetFactor = layer;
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
