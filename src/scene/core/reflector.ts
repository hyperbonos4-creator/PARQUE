/**
 * Reflejo plano del porcelanato de la plazuela (Reflector de three.js).
 */
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { N1_FLOOR_HOLES, SLAB_RING } from "./levels.ts";

/**
 * Planar reflection of the polished porcelain: a Reflector over the N1 slab, alpha-blended with a
 * Fresnel term so the floor mirrors lights and shopfronts at grazing angles and stays matte
 * looking underfoot (referencia Andrea 3-dic-2026). Hidden in safe/fast modes (main.ts).
 */
function makeFloorReflector(): Reflector {
  const ring = SLAB_RING;
  const shape = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x0, a0, x1, a1] of N1_FLOOR_HOLES) {
    const h = new THREE.Path();
    h.moveTo(x0, a0);
    h.lineTo(x1, a0);
    h.lineTo(x1, a1);
    h.lineTo(x0, a1);
    h.closePath();
    shape.holes.push(h);
  }
  const g = new THREE.ShapeGeometry(shape);
  const r = new Reflector(g, {
    color: 0xffffff,
    textureWidth: 1024,
    textureHeight: 1024,
    clipBias: 0.003,
    shader: {
      name: "FloorReflectorShader",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 1.0 } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec3 vView;
        void main() {
          vUv = textureMatrix * vec4( position, 1.0 );
          vec4 wp = modelMatrix * vec4( position, 1.0 );
          vView = cameraPosition - wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform vec3 color;
        uniform sampler2D tDiffuse;
        uniform float strength;
        varying vec4 vUv;
        varying vec3 vView;
        void main() {
          vec3 V = normalize( vView );
          float c = clamp( V.y, 0.0, 1.0 );
          float fres = 0.10 + 0.90 * pow( 1.0 - c, 3.5 );
          vec4 r = texture2DProj( tDiffuse, vUv );
          gl_FragColor = vec4( r.rgb * color, clamp( fres * strength, 0.0, 0.9 ) );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  r.name = "floorReflector";
  // Reflector mirrors about its local +z: lay it flat, plan (x, y) -> world (x, 0.0495, -y).
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.0495;
  r.renderOrder = 1;
  const m = r.material as THREE.ShaderMaterial;
  m.transparent = true;
  m.depthWrite = false;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -1;
  m.polygonOffsetUnits = -1;
  return r;
}

/**
 * The mirror only shows what is above its plane (the virtual camera clips the rest), but three
 * would still submit every mesh to the reflection pass. Meshes whose world bounding box lies
 * wholly below the porcelain plane (streets, basements, footings, the underside of the slab)
 * are hidden for that pass only: same image, fewer draw calls and triangles.
 */
function cullBelowMirror(reflector: Reflector, root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const plane = reflector.position.y;
  const box = new THREE.Box3();
  const below: THREE.Object3D[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    box.setFromObject(mesh);
    if (!box.isEmpty() && box.max.y < plane - 1e-3) below.push(mesh);
  });
  const draw = reflector.onBeforeRender;
  const saved: boolean[] = [];
  reflector.onBeforeRender = function (...args: Parameters<THREE.Object3D["onBeforeRender"]>) {
    for (let i = 0; i < below.length; i++) {
      saved[i] = below[i].visible;
      below[i].visible = false;
    }
    try {
      draw.apply(this, args);
    } finally {
      for (let i = 0; i < below.length; i++) below[i].visible = saved[i];
    }
  };
  reflector.userData.culledBelow = below.length;
}

export { cullBelowMirror, makeFloorReflector };
