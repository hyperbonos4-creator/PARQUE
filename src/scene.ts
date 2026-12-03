import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import geom from "./data/nivel1.geometry.json";
import { D, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, W, entrance, sampleGround } from "./site";
import { makePBR, makeTextures, type PBR, type PBRSet, type TexSet } from "./textures";

const SLAB = geom.levels.slab;
const SOFFIT = geom.levels.soffit;

/** Park front heights, read off the front elevation (sheet AR_06). */
const PARK = {
  storeHead: 3.62,
  transom: 2.38,
  windowSpring: 2.43,
  entrySpring: 2.38,
  plinth: 0.9,
  band0: 3.82,
};

export interface ParqueScene {
  scene: THREE.Scene;
  guides: THREE.Group;
  update: (t: number) => void;
  setShadows: (on: boolean) => void;
}

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Bucket = Map<string, THREE.BufferGeometry[]>;
const pending: THREE.Object3D[] = [];

/** Texture tile size in metres per material (world-space box UVs). */
const TILE: Record<string, number | [number, number]> = {
  // Real-world tile sizes of the generated textures (docs/materiales.json).
  stucco: 2.0,
  brick: [1.02, 0.6],
  brickRing: [0.255, 0.6],
  zocalo: [1.2, 0.6],
  paver: 1.6,
  adoquin: 1.6,
  stone: 1.8,
  andenTile: 1.6,
  asphalt: 4,
  concrete: 2.4,
  wood: 1.2,
  shutter: 2.2,
  grass: 5,
};

const SHADOWLESS = new Set(["glass", "water", "leaf", "leaf2", "grass", "paver", "adoquin", "asphalt", "andenTile", "glow", "sign"]);

export function createScene(): ParqueScene {
  pending.length = 0;
  const tex = makeTextures();
  const mats = materials(tex, makePBR());
  const bucket: Bucket = new Map();
  const put: Put = (name, geo) => {
    const list = bucket.get(name);
    if (list) list.push(geo);
    else bucket.set(name, [geo]);
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c5d7ea");
  scene.fog = new THREE.Fog("#d5e2ee", 70, 160);
  scene.add(skyMesh());

  buildStructure(put);
  buildParkFront(put);
  buildRearFront(put);
  buildDressing(put);
  buildTerrain(put);

  const roofs: THREE.Mesh[] = [];
  const casters: THREE.Mesh[] = [];
  for (const [name, geos] of bucket) {
    const cleaned = geos.map((g) => sanitize(g, TILE[name] ?? 0));
    const merged = cleaned.length === 1 ? cleaned[0] : mergeGeometries(cleaned, false);
    const mesh = new THREE.Mesh(merged ?? cleaned[0], mats[name]);
    mesh.name = name;
    mesh.castShadow = !SHADOWLESS.has(name);
    mesh.receiveShadow = name !== "glow";
    if (mesh.castShadow) casters.push(mesh);
    if (name === "roof") {
      mesh.userData.roof = true;
      roofs.push(mesh);
    }
    scene.add(mesh);
    if (!merged) for (const extra of cleaned.slice(1)) scene.add(new THREE.Mesh(extra, mats[name]));
  }
  scene.userData.roofs = roofs;
  for (const obj of pending) scene.add(obj);

  const labels = buildLabels();
  labels.name = "labels";
  scene.add(labels);
  const guides = buildGuides();
  guides.visible = false;
  scene.add(guides);

  scene.add(new THREE.HemisphereLight(0xd7e6f5, 0x8d7356, 0.72));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.85);
  sun.position.set(-28, 40, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 2, far: 130 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.04;
  sun.target.position.set(W * 0.45, 1.4, D * 0.35);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xd5e2f0, 0.35);
  fill.position.set(18, 16, D + 10);
  scene.add(fill);
  const [fx, fz] = geom.landmarks.fuente;
  const court = new THREE.PointLight(0xffe1c4, 1.3, 16, 1.6);
  court.position.set(fx, 3.2, fz);
  scene.add(court);

  // Plan coordinates are a math frame (x right, y up on the sheet). Everything above is
  // built with world z = plan y, which is a mirror image in three's right-handed frame,
  // so the whole site sits in one group with z mirrored: world z = -plan y.
  // three.js flips the face winding for negative-determinant objects automatically.
  const world = new THREE.Group();
  world.name = "world";
  world.scale.z = -1;
  for (const child of [...scene.children]) world.add(child);
  scene.add(world);

  let shader: { uniforms: { uTime: { value: number } } } | null = null;
  return {
    scene,
    guides,
    setShadows(on: boolean) {
      sun.castShadow = on;
      for (const m of casters) m.castShadow = on;
    },
    update(t: number) {
      if (!shader) {
        const water = scene.getObjectByName("water") as THREE.Mesh | undefined;
        const mat = water?.material as THREE.MeshPhysicalMaterial | undefined;
        if (mat && !mat.userData.hooked) {
          mat.userData.hooked = true;
          mat.onBeforeCompile = (sh) => {
            sh.uniforms.uTime = { value: 0 };
            sh.vertexShader =
              "uniform float uTime;\n" +
              sh.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\ntransformed.z += sin(position.x*4.0+uTime*1.8)*0.012 + cos(position.y*3.2+uTime*1.3)*0.01;",
              );
            shader = sh as unknown as { uniforms: { uTime: { value: number } } };
          };
          mat.needsUpdate = true;
        }
      }
      if (shader) shader.uniforms.uTime.value = t;
      const jet = scene.getObjectByName("jet");
      if (jet) jet.scale.y = 1 + Math.sin(t * 3.2) * 0.04;
    },
  };
}

function materials(tex: TexSet, P: PBRSet): Record<string, THREE.Material> {
  // FrontSide by default: every solid here is closed and wound outward.
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  // Generated PBR set: albedo carries the colour, roughness map (if any) is multiplied by 1.
  const pbr = (set: PBR, roughness: number, normal = 1) =>
    std("#ffffff", set.roughnessMap ? 1 : roughness, {
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(normal, normal),
      roughnessMap: set.roughnessMap ?? null,
    });
  return {
    // Revoque pintado rosa palo, ladrillo tolete, zócalo rústico: render-fachada-parque-n1 / render-posterior.
    stucco: pbr(P.estuco, 0.9, 0.5),
    tile: std("#e7d3b4", 0.72),
    stone: std("#ffffff", 0.82, { map: tex.stone }),
    andenTile: pbr(P.anden, 0.9, 0.8),
    brick: pbr(P.ladrillo, 0.85, 1.1),
    brickRing: pbr(P.sardinel, 0.85, 1.1),
    zocalo: pbr(P.zocalo, 0.9, 1.3),
    paver: pbr(P.anden, 0.9, 0.8),
    // Adoquín de concreto gris del parque (foto real WhatsApp 1.40.56).
    adoquin: pbr(P.adoquin, 0.9, 1.0),
    asphalt: pbr(P.asfalto, 0.92, 0.8),
    concrete: pbr(P.concreto, 0.88, 0.7),
    roof: std("#e7e2da", 0.88),
    slabEdge: std("#d8d0c4", 0.85),
    wood: std("#ffffff", 0.62, { map: tex.wood }),
    woodDark: std("#4a2f1c", 0.55),
    // Carpintería bronce (parque) y negra (posterior), hierro de faroles: renders.
    frame: std("#543f36", 0.4, { metalness: 0.55 }),
    frameBlack: std("#2a2725", 0.5, { metalness: 0.4 }),
    metal: std("#2c2c2c", 0.4, { metalness: 0.65 }),
    shutter: std("#ffffff", 0.48, { map: tex.shutter, metalness: 0.35 }),
    sign: std("#2a2420", 0.6),
    glass: new THREE.MeshStandardMaterial({
      color: "#7b8887",
      roughness: 0.03,
      metalness: 0.55,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    leaf: std("#3e6844", 0.86),
    leaf2: std("#2f5238", 0.9),
    trunk: std("#6a5038", 0.9),
    soil: std("#5d4532", 0.95),
    grass: std("#ffffff", 0.95, { map: tex.grass }),
    lamp: std("#1d1b19", 0.45, { metalness: 0.6 }),
    matera: std("#b7a28c", 0.85),
    glow: std("#ffd7ae", 0.4, { emissive: "#ffb068", emissiveIntensity: 1.3 }),
    cloth: std("#f6f4ef", 0.8, { side: THREE.DoubleSide }),
    dark: std("#1c1e22", 0.9),
    pot: std("#8d4e34", 0.8),
    carBody: std("#e9ebee", 0.35, { metalness: 0.5 }),
    tyre: std("#16171a", 0.85),
  };
}

/** Non-indexed, flat normals, world-space box-projected UVs (tile metres per texture repeat). */
function sanitize(geo: THREE.BufferGeometry, tileSize: number | [number, number]) {
  const keepUV = Boolean(geo.userData.uvDone);
  const g = geo.getIndex() ? geo.toNonIndexed() : geo;
  const [tu, tv] = typeof tileSize === "number" ? [tileSize, tileSize] : tileSize;
  const tile = tu;
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  if (keepUV) {
    g.deleteAttribute("color");
    return g;
  }
  const uv = new Float32Array(pos.count * 2);
  if (tile > 0) {
    for (let i = 0; i < pos.count; i++) {
      const ax = Math.abs(nor.getX(i));
      const ay = Math.abs(nor.getY(i));
      const az = Math.abs(nor.getZ(i));
      let u: number;
      let v: number;
      if (ay >= ax && ay >= az) {
        u = pos.getX(i);
        v = pos.getZ(i);
      } else if (ax >= az) {
        u = pos.getZ(i);
        v = pos.getY(i);
      } else {
        u = pos.getX(i);
        v = pos.getY(i);
      }
      uv[i * 2] = u / tu;
      uv[i * 2 + 1] = v / tv;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.deleteAttribute("color");
  return g;
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const geo = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return geo;
}

function signedArea(ring: number[][]) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** Vertical prism. Ring is plan [x, y]; world Z = plan y. Faces wound outward. */
function prism(ring: number[][], y0: number, y1: number) {
  let pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
    ? ring.slice(0, -1)
    : ring.slice();
  // Plan +y maps to world +Z, which mirrors the handedness: clockwise plan rings face outward.
  if (signedArea(pts) > 0) pts = pts.reverse();
  const n = pts.length;
  const pos: number[] = [];
  const push = (x: number, y: number, z: number) => pos.push(x, y, z);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    push(a[0], y0, a[1]);
    push(b[0], y0, b[1]);
    push(b[0], y1, b[1]);
    push(a[0], y0, a[1]);
    push(b[0], y1, b[1]);
    push(a[0], y1, a[1]);
  }
  // Caps: triangulate properly (rings can be concave).
  const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const cw = !THREE.ShapeUtils.isClockWise(contour);
  for (const t of tris) {
    const [i0, i1, i2] = cw ? t : [t[0], t[2], t[1]];
    push(pts[i0][0], y1, pts[i0][1]);
    push(pts[i1][0], y1, pts[i1][1]);
    push(pts[i2][0], y1, pts[i2][1]);
    push(pts[i0][0], y0, pts[i0][1]);
    push(pts[i2][0], y0, pts[i2][1]);
    push(pts[i1][0], y0, pts[i1][1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

const rectRing = (r: { x0: number; y0: number; x1: number; y1: number }) => [
  [r.x0, r.y0],
  [r.x1, r.y0],
  [r.x1, r.y1],
  [r.x0, r.y1],
];

/** Shape in the XY plane (x, height) extruded along +Z from z0 to z1. */
function extrudeZ(shape: THREE.Shape, z0: number, z1: number, segments = 18) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: segments });
  geo.translate(0, 0, z0);
  return geo;
}

function archShape(x0: number, x1: number, y0: number, spring: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.lineTo(x1, y0);
  s.lineTo(x1, spring);
  s.absarc(cx, spring, r, 0, Math.PI, false);
  s.lineTo(x0, y0);
  return s;
}

/** Wall panel above an arched opening (between the arch and the slab). */
function spandrel(x0: number, x1: number, spring: number, top: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, spring);
  s.lineTo(x0, top);
  s.lineTo(x1, top);
  s.lineTo(x1, spring);
  s.absarc(cx, spring, r, 0, Math.PI, false);
  return s;
}

/** Brick surround: jambs and voussoir ring around an arched opening. */
function archSurround(x0: number, x1: number, spring: number, ring: number, base = 0.02) {
  const r = (x1 - x0) / 2;
  const R = r + ring;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - R, base);
  s.lineTo(cx - r, base);
  s.lineTo(cx - r, spring);
  s.absarc(cx, spring, r, Math.PI, 0, true);
  s.lineTo(cx + r, base);
  s.lineTo(cx + R, base);
  s.lineTo(cx + R, spring);
  s.absarc(cx, spring, R, 0, Math.PI, false);
  s.lineTo(cx - R, base);
  return s;
}

/**
 * Soldier-course UVs for an archSurround extrusion: one brick across the ring (u), courses
 * following the ring centreline (v), so the voussoirs read radial like the renders.
 */
function ringUV(geo: THREE.BufferGeometry, x0: number, x1: number, spring: number, ring: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const Rm = r + ring / 2;
  const [tu, tv] = TILE.brickRing as [number, number];
  const g = geo.getIndex() ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const dx = x - cx;
    const dy = y - spring;
    let t: number;
    let sArc: number;
    if (dy >= 0) {
      t = Math.hypot(dx, dy) - r;
      sArc = spring + Math.atan2(dy, dx) * Rm;
    } else {
      t = Math.abs(dx) - r;
      sArc = dx > 0 ? y : spring + Math.PI * Rm + (spring - y);
    }
    const cap = Math.abs(nor.getZ(i)) > 0.5;
    uv[i * 2] = cap ? Math.min(1, Math.max(0, t / ring)) : (pos.getZ(i) / tu) % 1;
    uv[i * 2 + 1] = sArc / tv;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.uvDone = true;
  return g;
}

/** Arched brick ring (soldier course) between depths z0 and z1. */
function brickRing(put: Put, x0: number, x1: number, spring: number, ring: number, z0: number, z1: number, base = 0.02) {
  put("brickRing", ringUV(extrudeZ(archSurround(x0, x1, spring, ring, base), z0, z1, 24), x0, x1, spring, ring));
}

function pointInRingLocal(x: number, y: number, ring: number[][]) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Discreet bronze plate with the shop number (the renders show no commercial signs). */
function numberPlate(text: string, x: number, y: number, z: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "#4a352d";
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#b08d6d";
  g.lineWidth = 5;
  g.strokeRect(10, 10, 236, 108);
  g.fillStyle = "#ecd9c3";
  g.font = '600 78px Georgia, "Times New Roman", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.18),
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.4 }),
  );
  mesh.rotation.y = Math.PI;
  mesh.scale.x = -1;
  mesh.position.set(x, y, z);
  mesh.name = "plate";
  return mesh;
}

function buildStructure(put: Put) {
  for (const ring of geom.walls) put("stucco", prism(ring, 0, SLAB));

  // Columns of the sheet, to the underside of the slab.
  for (const c of geom.columns) put("stucco", prism(rectRing({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] }), 0, SOFFIT));

  // Toilet partitions.
  for (const p of geom.partitions) put("stucco", prism(rectRing(p), 0, 2.2));

  // Interior shop fronts (vitrinas) facing the passages and the plazoleta.
  for (const f of geom.fronts) {
    if (f.edge) continue;
    vitrina(put, f);
  }

  // Door leaves drawn in the plan, hung half open.
  for (const l of geom.leaves) {
    const len = Math.max(l.x1 - l.x0, l.y1 - l.y0);
    const height = len > 0.9 ? 2.1 : len > 0.7 ? 2.0 : 1.1;
    put("woodDark", box(l.x0, 0.03, l.y0, l.x1, height, l.y1));
  }

  // Pedestrian doors, open inward.
  for (const d of geom.doors) {
    const y = (d.y0 + d.y1) / 2;
    const inward = d.id === "acceso-parque" ? 1 : -1;
    put("frame", box(d.x0, 0.0, d.y0, d.x0 + 0.08, 2.5, d.y1));
    put("frame", box(d.x1 - 0.08, 0.0, d.y0, d.x1, 2.5, d.y1));
    put("frame", box(d.x0, 2.42, d.y0, d.x1, 2.5, d.y1));
    put("stucco", box(d.x0, 2.5, d.y0, d.x1, SOFFIT, d.y1));
    const leaf = (d.x1 - d.x0 - 0.16) / 2;
    for (const side of [-1, 1]) {
      const hinge = side < 0 ? d.x0 + 0.08 : d.x1 - 0.08;
      const geo = box(0, 0.02, -0.025, leaf, 2.4, 0.025);
      if (side > 0) geo.translate(-leaf, 0, 0);
      geo.rotateY(side * inward * 1.2);
      geo.translate(hinge, 0, y);
      put("woodDark", geo);
    }
  }

  put("andenTile", prism(geom.slab, 0.0, 0.03));
  for (const room of geom.rooms) {
    put("tile", prism(room.polygon, 0.03, 0.06));
    put(
      "glow",
      box(room.label[0] - 0.35, 3.78, room.label[1] - 0.16, room.label[0] + 0.35, 3.82, room.label[1] + 0.16),
    );
    if (room.agro) {
      const ys = room.polygon.map((p) => p[1]);
      const xs = room.polygon.map((p) => p[0]);
      const yBack = Math.max(...ys);
      put("wood", box(Math.min(...xs) + 0.6, 0.06, yBack - 1.15, Math.max(...xs) - 0.6, 1.8, yBack - 0.55));
      for (const h of [0.6, 1.2]) put("woodDark", box(Math.min(...xs) + 0.6, h, yBack - 1.2, Math.max(...xs) - 0.6, h + 0.04, yBack - 0.5));
      put("wood", box(Math.min(...xs) + 1.6, 0.06, 4.2, Math.min(...xs) + 3.6, 0.95, 5.0));
    }
  }

  // Roof slab over the N1 outline (X-AREAS), open over the plazoleta.
  // Shape Y is negated so rotateX(-90) maps plan +y onto world +Z.
  const roof = new THREE.Shape(geom.slab.map((p) => new THREE.Vector2(p[0], -p[1])));
  const hole = new THREE.Path();
  const [hx0, hy0, hx1, hy1] = [9.95, 17.95, 21.64, 27.5];
  hole.moveTo(hx0, -hy0);
  hole.lineTo(hx0, -hy1);
  hole.lineTo(hx1, -hy1);
  hole.lineTo(hx1, -hy0);
  hole.closePath();
  roof.holes.push(hole);
  const roofGeo = new THREE.ExtrudeGeometry(roof, { depth: SLAB - SOFFIT, bevelEnabled: false });
  roofGeo.translate(0, 0, SOFFIT);
  roofGeo.rotateX(-Math.PI / 2);
  put("roof", roofGeo);
  // Low parapet around the plazoleta void so the cut reads as the N+4.20 slab.
  // In brick, like the slab band of the park front.
  put("brick", box(hx0, SLAB, hy0, hx1, SLAB + 0.35, hy0 + 0.12));
  put("brick", box(hx0, SLAB, hy1 - 0.12, hx1, SLAB + 0.35, hy1));
  put("brick", box(hx0, SLAB, hy0, hx0 + 0.12, SLAB + 0.35, hy1));
  put("brick", box(hx1 - 0.12, SLAB, hy0, hx1, SLAB + 0.35, hy1));

  // Plazoleta walls dressed like the park front: 0.9 m rustic clay plinth with a brick cap.
  const court = [hx0, hy0, hx1, hy1];
  const inside = (x: number, y: number, r: number[][]) => pointInRingLocal(x, y, r);
  for (const ring of geom.walls) {
    for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i];
      const [bx, by] = ring[(i + 1) % ring.length];
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len < 0.25 || (Math.abs(dx) > 1e-3 && Math.abs(dy) > 1e-3)) continue;
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const nx = Math.abs(dy) > 1e-3 ? 1 : 0;
      const ny = 1 - nx;
      for (const sg of [-1, 1]) {
        const px = mx + nx * sg * 0.15;
        const py = my + ny * sg * 0.15;
        if (px < court[0] || px > court[2] || py < court[1] || py > court[3]) continue;
        if (geom.walls.some((r) => inside(mx + nx * sg * 0.04, my + ny * sg * 0.04, r))) continue;
        const [x0, x1] = [Math.min(ax, bx), Math.max(ax, bx)];
        const [y0, y1] = [Math.min(ay, by), Math.max(ay, by)];
        const t = 0.03;
        const bx0 = nx ? (sg > 0 ? x0 : x0 - t) : x0;
        const bx1 = nx ? (sg > 0 ? x1 + t : x1) : x1;
        const by0 = ny ? (sg > 0 ? y0 : y0 - t) : y0;
        const by1 = ny ? (sg > 0 ? y1 + t : y1) : y1;
        put("zocalo", box(bx0, 0.03, by0, bx1, 0.9, by1));
        put("brick", box(bx0 - (nx ? 0.01 : 0), 0.9, by0 - (ny ? 0.01 : 0), bx1 + (nx ? 0.01 : 0), 0.975, by1 + (ny ? 0.01 : 0)));
      }
    }
  }

  // Lift doors on the south face of the two shafts.
  for (const cx of [17.065, 19.295]) {
    put("metal", box(cx - 0.45, 0.05, 27.5, cx + 0.45, 2.15, 27.58));
    put("frame", box(cx - 0.55, 2.15, 27.48, cx + 0.55, 2.3, 27.58));
  }

  // Stair inside the core box (seen from above in the plan view).
  for (let i = 0; i < 13; i++) {
    const x = 11.75 + i * 0.28;
    put("stone", box(x, 0.03, 27.75, x + 0.28, 0.03 + (i + 1) * 0.175, 28.85));
  }
  put("stone", box(15.39, 0.03, 27.75, 15.79, 2.3, 30.1));

  // Retaining wall the rear street cuts open, with the three rolling doors.
  const wallY0 = D - 0.05;
  const wallY1 = D + 0.22;
  const cuts = [...geom.gates].sort((a, b) => a.x0 - b.x0);
  let cursor = 0;
  // Street face of the basements: painted render like the building, brick coping under the
  // terrace railing (render-posterior), concrete lintels over the three garage doors.
  const wallPiece = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    put("stucco", box(x0, y0, wallY0, x1, Math.min(y1, -0.3), wallY1));
    if (y1 > -0.3) put("brick", box(x0, Math.max(y0, -0.3), wallY0 - 0.01, x1, y1, wallY1 + 0.03));
  };
  for (const g of cuts) {
    wallPiece(cursor, -9.45, g.x0, 0.08);
    wallPiece(g.x0 - 0.08, g.head, g.x1 + 0.08, 0.08);
    const shutterBottom = g.id === "S1" ? g.head - 0.7 : g.sill + 0.04;
    put("shutter", box(g.x0 + 0.08, shutterBottom, wallY0 + 0.04, g.x1 - 0.08, g.head, wallY0 + 0.12));
    put("concrete", box(g.x0 - 0.12, g.head, wallY0 - 0.02, g.x1 + 0.12, g.head + 0.16, wallY1 + 0.04));
    if (g.ramp) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [
            g.x0 + 0.2, g.sill, wallY0 - 0.2,
            g.x1 - 0.2, g.sill, wallY0 - 0.2,
            g.x1 - 0.2, g.sill - 1.4, wallY0 - 4.6,
            g.x0 + 0.2, g.sill - 1.4, wallY0 - 4.6,
          ],
          3,
        ),
      );
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      geo.computeVertexNormals();
      put("concrete", geo);
      put("dark", box(g.x0 + 0.15, g.sill - 1.5, wallY0 - 4.8, g.x1 - 0.15, g.head - 0.1, wallY0 - 4.6));
    }
    cursor = g.x1;
  }
  wallPiece(cursor, -9.45, W, 0.08);

  buildStair(put);
}

/** Glass shop front on a 0.15 m door-layer rectangle: base, mullions, transom, header. */
function vitrina(put: Put, f: { x0: number; y0: number; x1: number; y1: number; axis: string }) {
  const along = f.axis === "x";
  const a0 = along ? f.x0 : f.y0;
  const a1 = along ? f.x1 : f.y1;
  const b0 = along ? f.y0 : f.x0;
  const b1 = along ? f.y1 : f.x1;
  const mid = (b0 + b1) / 2;
  const B = (u0: number, h0: number, v0: number, u1: number, h1: number, v1: number) =>
    along ? box(u0, h0, v0, u1, h1, v1) : box(v0, h0, u0, v1, h1, u1);
  const head = 2.95;
  put("frame", B(a0, 0.03, b0, a1, 0.16, b1));
  put("glass", B(a0 + 0.02, 0.16, mid - 0.012, a1 - 0.02, head - 0.06, mid + 0.012));
  put("frame", B(a0, head - 0.06, b0, a1, head, b1));
  put("stucco", B(a0, head, b0, a1, SOFFIT, b1));
  const n = Math.max(1, Math.round((a1 - a0) / 1.4));
  for (let i = 0; i <= n; i++) {
    const u = a0 + ((a1 - a0) * i) / n;
    put("frame", B(Math.max(a0, u - 0.03), 0.16, b0 + 0.02, Math.min(a1, u + 0.03), head - 0.06, b1 - 0.02));
  }
  put("frame", B(a0, 2.2, b0 + 0.03, a1, 2.24, b1 - 0.03));
}

/** Park front (y = 0): arched windows, shop fronts with sign band, arched entry; brick dressing. */
function buildParkFront(put: Put) {
  const fronts = geom.fronts.filter((f) => f.edge === "park");
  const ops = geom.parkOpenings;
  const frontWalls = geom.walls.filter((w) => Math.min(...w.map((p) => p[1])) < 0.2 && Math.max(...w.map((p) => p[1])) < 1.0);
  const X0 = Math.min(...frontWalls.map((w) => Math.min(...w.map((p) => p[0]))));
  const X1 = Math.max(...frontWalls.map((w) => Math.max(...w.map((p) => p[0]))));
  const faceY = 0; // outer face of the front walls

  for (const op of ops) {
    const cx = (op.x0 + op.x1) / 2;
    if (op.kind === "store") {
      // Header above the shop front, sign band (faja de aviso) under it.
      put("stucco", box(op.x0, PARK.storeHead, 0, op.x1, SLAB, 0.15));
      for (const f of fronts.filter((q) => q.x0 >= op.x0 - 0.05 && q.x1 <= op.x1 + 0.05)) {
        storefront(put, f.x0, f.x1);
      }
    } else {
      const spring = op.kind === "entry" ? PARK.entrySpring : PARK.windowSpring;
      put("stucco", extrudeZ(spandrel(op.x0, op.x1, spring, SLAB), 0, 0.15));
      // Ring of one tolete length (24.5 cm + junta) set as a soldier course (render N1).
      brickRing(put, op.x0, op.x1, spring, 0.255, faceY - 0.06, faceY + 0.01);
      if (op.kind === "window") {
        archWindow(put, op.x0, op.x1, spring);
      } else {
        fanlight(put, op.x0, op.x1, spring);
        // Zaguán to the inner door (plan: rampa 0–1.75 m).
        put("stone", box(op.x0, 0.0, 0.0, op.x1, 0.04, 1.75));
        put("lamp", box(cx - 0.12, SOFFIT - 0.06, 0.8, cx + 0.12, SOFFIT, 1.0));
        put("glow", box(cx - 0.09, SOFFIT - 0.1, 0.83, cx + 0.09, SOFFIT - 0.06, 0.97));
      }
    }
  }

  // Zócalo of rustic clay veneer on the wall piers between openings (render N1). No pilasters:
  // the renders keep the corners in plain stucco.
  const piers: Array<[number, number]> = [];
  let cur = X0;
  for (const op of [...ops].sort((a, b) => a.x0 - b.x0)) {
    if (op.x0 - cur > 0.05) piers.push([cur, op.x0]);
    cur = op.x1;
  }
  if (X1 - cur > 0.05) piers.push([cur, X1]);
  for (const [a, b] of piers) {
    put("zocalo", box(a, 0, faceY - 0.04, b, PARK.plinth, faceY + 0.01));
    put("brick", box(a - 0.005, PARK.plinth, faceY - 0.055, b + 0.005, PARK.plinth + 0.075, faceY + 0.01));
  }
  // Brick band at the slab, the base of the balconies above (not modelled), as in the render.
  put("brick", box(X0 - 0.06, PARK.band0, faceY - 0.1, X1 + 0.06, SLAB, faceY + 0.02));
  put("slabEdge", box(X0 - 0.16, SLAB, faceY - 0.2, X1 + 0.16, SLAB + 0.1, faceY + 0.4));

  // Colonial wall lanterns on the piers between openings (elevation AR_06).
  for (const [a, b] of piers) {
    if (b - a > 1.0 || a <= X0 + 0.01 || b >= X1 - 0.01) continue;
    wallLantern(put, (a + b) / 2, 2.25, faceY);
  }

  // Brick planters in front of the shop fronts (render / fotomontaje).
  for (const op of ops.filter((o) => o.kind === "store")) {
    const a = op.x0 + 0.25;
    const b = op.x1 - 0.25;
    put("brick", box(a, 0.0, -0.95, b, 0.5, -0.3));
    put("soil", box(a + 0.08, 0.5, -0.87, b - 0.08, 0.54, -0.38));
    const n = Math.max(3, Math.round((b - a) / 0.55));
    for (let i = 0; i < n; i++) {
      const x = a + 0.3 + ((b - a - 0.6) * i) / Math.max(1, n - 1);
      const s = 0.26 + 0.08 * Math.abs(Math.sin(i * 2.7));
      const geo = new THREE.IcosahedronGeometry(s, 1);
      geo.scale(1, 0.85, 0.9);
      geo.translate(x, 0.62 + s * 0.6, -0.62);
      put(i % 2 ? "leaf" : "leaf2", geo);
    }
  }

  // Round sand-coloured planters with palms beside the entry arch (render N1).
  const entry = ops.find((o) => o.kind === "entry");
  if (entry) for (const x of [entry.x0 - 0.42, entry.x1 + 0.42]) pottedPalm(put, x, -0.5);

  // Shop-number plates on the narrow pier beside each shop front, under the lantern.
  const stores = ops.filter((o) => o.kind === "store").sort((a, b) => a.x0 - b.x0);
  ["101", "102"].forEach((id, i) => {
    if (stores[i]) pending.push(numberPlate(id, i ? stores[i].x1 + 0.25 : stores[i].x0 - 0.25, 1.55, faceY - 0.062));
  });

  // Andén (1.81 m to the VIAS line), sardinel, then the adoquín of the park street.
  const andenY = -1.81;
  put("andenTile", box(X0 - 0.3, -0.1, andenY, X1 + 2.2, 0.03, faceY));
  put("concrete", box(X0 - 0.3, -0.16, andenY - 0.16, X1 + 2.2, 0.04, andenY));
}

function pottedPalm(put: Put, x: number, z: number) {
  const pot = new THREE.CylinderGeometry(0.3, 0.24, 0.5, 20);
  pot.translate(x, 0.28, z);
  put("matera", pot);
  const rim = new THREE.TorusGeometry(0.29, 0.03, 6, 20);
  rim.rotateX(Math.PI / 2);
  rim.translate(x, 0.53, z);
  put("matera", rim);
  put("soil", new THREE.CylinderGeometry(0.27, 0.27, 0.02, 16).translate(x, 0.5, z));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const len = 0.55 + 0.15 * Math.sin(i * 2.3);
    const frond = new THREE.IcosahedronGeometry(0.5, 0);
    frond.scale(0.07, 0.03, len);
    frond.translate(0, 0, len * 0.9);
    frond.rotateX(-0.75 - 0.25 * Math.cos(i * 1.7));
    frond.rotateY(a);
    frond.translate(x, 0.75 + 0.08 * Math.sin(i), z);
    put(i % 2 ? "leaf" : "leaf2", frond);
  }
  put("trunk", new THREE.CylinderGeometry(0.03, 0.04, 0.3, 6).translate(x, 0.65, z));
}

function storefront(put: Put, x0: number, x1: number) {
  const y = 0.075;
  const H = PARK.storeHead;
  const T = PARK.transom;
  put("frame", box(x0, 0, y - 0.06, x1, 0.12, y + 0.06));
  put("glass", box(x0 + 0.04, 0.12, y - 0.012, x1 - 0.04, T - 0.04, y + 0.012));
  put("frame", box(x0, T - 0.05, y - 0.06, x1, T + 0.03, y + 0.06));
  put("frame", box(x0, 0, y - 0.06, x0 + 0.07, H, y + 0.06));
  put("frame", box(x1 - 0.07, 0, y - 0.06, x1, H, y + 0.06));
  put("frame", box(x0, H - 0.06, y - 0.06, x1, H, y + 0.06));
  const n = Math.max(1, Math.round((x1 - x0) / 2.1));
  for (let i = 1; i < n; i++) {
    const u = x0 + ((x1 - x0) * i) / n;
    put("frame", box(u - 0.035, 0.12, y - 0.05, u + 0.035, T, y + 0.05));
  }
  // Transom glazed to the head, as in the render (the sign goes on the glass, not in a box).
  put("glass", box(x0 + 0.04, T + 0.03, y - 0.012, x1 - 0.04, H - 0.06, y + 0.012));
  for (let i = 1; i < n; i++) {
    const u = x0 + ((x1 - x0) * i) / n;
    put("frame", box(u - 0.03, T, y - 0.04, u + 0.03, H - 0.06, y + 0.04));
  }
}

function archWindow(put: Put, x0: number, x1: number, spring: number) {
  const y0 = 0.05;
  const y1 = 0.1;
  put("glass", extrudeZ(archShape(x0 + 0.04, x1 - 0.04, 0.06, spring), y0 + 0.012, y1 - 0.012, 20));
  // Outer frame as a thin arch surround inside the opening.
  put("frame", extrudeZ(archSurround(x0 + 0.06, x1 - 0.06, spring, 0.06, 0.0), y0, y1, 20));
  const cx = (x0 + x1) / 2;
  const r = (x1 - x0) / 2 - 0.06;
  put("frame", box(cx - 0.02, 0.0, y0, cx + 0.02, spring + r, y1));
  for (let h = 0.6; h < spring; h += 0.6) put("frame", box(x0 + 0.06, h - 0.02, y0, x1 - 0.06, h + 0.02, y1));
  put("frame", box(x0 + 0.06, spring - 0.02, y0, x1 - 0.06, spring + 0.02, y1));
}

function fanlight(put: Put, x0: number, x1: number, spring: number) {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const fan = new THREE.Shape();
  fan.moveTo(x0, spring);
  fan.lineTo(x1, spring);
  fan.absarc(cx, spring, r, 0, Math.PI, false);
  put("glass", extrudeZ(fan, 0.065, 0.085, 22));
  put("frame", box(x0, spring - 0.06, 0.04, x1, spring + 0.02, 0.11));
  for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
    const geo = box(-0.02, 0, 0.04, 0.02, r, 0.11);
    geo.rotateZ(a - Math.PI / 2);
    geo.translate(cx, spring, 0);
    put("frame", geo);
  }
}

/** Colonial wall lantern; dir = -1 sticks out towards -z (park), +1 towards +z (rear). */
function wallLantern(put: Put, x: number, y: number, face: number, dir = -1) {
  const Z = (k: number) => face - dir * k;
  put("lamp", box(x - 0.05, y + 0.25, Z(-0.2), x + 0.05, y + 0.3, Z(0)));
  put("lamp", box(x - 0.13, y - 0.05, Z(-0.32), x + 0.13, y, Z(-0.08)));
  put("lamp", box(x - 0.1, y + 0.32, Z(-0.29), x + 0.1, y + 0.37, Z(-0.11)));
  const cone = new THREE.ConeGeometry(0.15, 0.14, 4);
  cone.rotateY(Math.PI / 4);
  cone.translate(x, y + 0.44, Z(-0.2));
  put("lamp", cone);
  put("glow", box(x - 0.08, y, Z(-0.27), x + 0.08, y + 0.32, Z(-0.13)));
  for (const [dx, dz] of [[-0.1, -0.29], [0.1, -0.29], [-0.1, -0.11], [0.1, -0.11]]) {
    put("lamp", box(x + dx - 0.012, y, Z(dz) - 0.012, x + dx + 0.012, y + 0.33, Z(dz) + 0.012));
  }
}

/**
 * Rear front of Nivel 1 after render-posterior: the whole face in tolete brick with the four
 * arched windows (black frames) and the straight door of the plan (AR_02 / AR_06), a soldier
 * ring on each arch, and the 1 m terrace over the retaining wall with a black iron railing
 * and a brick planter.
 */
function buildRearFront(put: Put) {
  const rearY = geom.rearBays[0]?.y ?? D - 1.15;
  const face = rearY + 0.15; // outer face of the rear piers
  const sill = 0.55;
  const xa = 1.23;
  const xb = 25.55;
  // Brick veneer with the openings cut out.
  const veneer = new THREE.Shape();
  veneer.moveTo(xa, 0);
  veneer.lineTo(xb, 0);
  veneer.lineTo(xb, SLAB);
  veneer.lineTo(xa, SLAB);
  veneer.lineTo(xa, 0);
  for (const bay of geom.rearBays) {
    const hole = new THREE.Path();
    if (bay.kind === "arch") {
      const r = (bay.x1 - bay.x0) / 2;
      const spring = 3.5 - r - 0.02;
      const cx = (bay.x0 + bay.x1) / 2;
      hole.moveTo(bay.x0, sill);
      hole.lineTo(bay.x1, sill);
      hole.lineTo(bay.x1, spring);
      hole.absarc(cx, spring, r, 0, Math.PI, false);
      hole.lineTo(bay.x0, sill);
    } else {
      hole.moveTo(bay.x0, 0.02);
      hole.lineTo(bay.x1, 0.02);
      hole.lineTo(bay.x1, 2.7);
      hole.lineTo(bay.x0, 2.7);
      hole.lineTo(bay.x0, 0.02);
    }
    veneer.holes.push(hole);
  }
  put("brick", extrudeZ(veneer, face, face + 0.07, 24));
  put("brick", box(xa - 0.02, SLAB - 0.3, face, xb + 0.02, SLAB + 0.06, face + 0.12));

  for (const bay of geom.rearBays) {
    const y = bay.y;
    if (bay.kind === "arch") {
      const r = (bay.x1 - bay.x0) / 2;
      const spring = 3.5 - r - 0.02;
      put("stucco", extrudeZ(spandrel(bay.x0, bay.x1, spring, 3.5), y, y + 0.15));
      brickRing(put, bay.x0, bay.x1, spring, 0.255, face, face + 0.1, sill);
      put("glass", extrudeZ(archShape(bay.x0 + 0.05, bay.x1 - 0.05, sill, spring), y + 0.08, y + 0.1, 24));
      // Black aluminium: perimeter, one transom at the spring, three mullions.
      put("frameBlack", extrudeZ(archSurround(bay.x0 + 0.05, bay.x1 - 0.05, spring, 0.05, sill), y + 0.06, y + 0.12, 24));
      put("frameBlack", box(bay.x0 + 0.04, sill, y + 0.06, bay.x1 - 0.04, sill + 0.06, y + 0.12));
      put("frameBlack", box(bay.x0 + 0.05, spring - 0.02, y + 0.06, bay.x1 - 0.05, spring + 0.02, y + 0.12));
      const cx = (bay.x0 + bay.x1) / 2;
      put("frameBlack", box(cx - 0.025, sill, y + 0.06, cx + 0.025, spring + r - 0.05, y + 0.12));
      for (const f of [0.25, 0.75]) {
        const x = bay.x0 + (bay.x1 - bay.x0) * f;
        put("frameBlack", box(x - 0.02, sill, y + 0.06, x + 0.02, spring, y + 0.12));
      }
      put("brick", box(bay.x0 - 0.02, sill - 0.08, face, bay.x1 + 0.02, sill, face + 0.14));
    } else {
      put("stucco", box(bay.x0, 2.7, y, bay.x1, 3.5, y + 0.15));
      put("frameBlack", box(bay.x0, 0.02, y + 0.04, bay.x0 + 0.06, 2.7, y + 0.14));
      put("frameBlack", box(bay.x1 - 0.06, 0.02, y + 0.04, bay.x1, 2.7, y + 0.14));
      put("frameBlack", box(bay.x0, 2.64, y + 0.04, bay.x1, 2.7, y + 0.14));
    }
  }
  for (const bay of geom.rearBays.filter((b) => b.kind === "arch")) {
    const x = bay.x1 + 0.22;
    if (x < xb - 0.3) wallLantern(put, x, 2.3, face + 0.07, 1);
  }

  // Terrace railing over the retaining wall, open in front of the door.
  const door = geom.rearBays.find((b) => b.kind === "door");
  const railY = D - 0.12;
  const runs: Array<[number, number]> = door ? [[xa, door.x0 - 0.4], [door.x1 + 0.4, xb]] : [[xa, xb]];
  for (const [a, b] of runs) {
    put("lamp", box(a, 0.98, railY - 0.025, b, 1.02, railY + 0.025));
    put("lamp", box(a, 0.12, railY - 0.015, b, 0.15, railY + 0.015));
    for (let x = a; x <= b + 1e-6; x += 0.12) put("lamp", box(x - 0.008, 0.12, railY - 0.008, x + 0.008, 0.98, railY + 0.008));
    for (let x = a; x <= b + 1e-6; x += Math.max(0.6, (b - a) / Math.ceil((b - a) / 1.5))) {
      put("lamp", box(x - 0.025, 0.0, railY - 0.025, x + 0.025, 1.04, railY + 0.025));
    }
    // Brick planter at the foot of the railing, with hanging plants (render).
    put("brick", box(a, 0.0, railY - 0.5, b, 0.42, railY - 0.06));
    put("soil", box(a + 0.06, 0.42, railY - 0.44, b - 0.06, 0.45, railY - 0.12));
    for (let x = a + 0.3; x < b - 0.2; x += 0.55) {
      const sz = 0.18 + 0.06 * Math.abs(Math.sin(x * 3.1));
      const geo = new THREE.IcosahedronGeometry(sz, 1);
      geo.scale(1.2, 0.8, 0.9);
      geo.translate(x, 0.5 + sz * 0.4, railY - 0.28);
      put(Math.sin(x * 7) > 0 ? "leaf" : "leaf2", geo);
    }
  }
}

function buildStair(put: Put) {
  const { x0, x1, landY0, landY1, stepY0, drop } = entrance;
  const under = Math.min(0, sampleGround((x0 + x1) / 2, landY0 + 0.3));
  put("stone", box(x0, under - 0.05, landY0, x1, 0.08, landY1));
  for (let i = 0; i < STAIR_STEPS; i++) {
    const yA = stepY0 + i * STAIR_TREAD;
    const yB = yA + STAIR_TREAD;
    const tread = -STAIR_RISER * (i + 1);
    put("stone", box(x0 + 0.08, Math.min(tread, sampleGround((x0 + x1) / 2, (yA + yB) / 2)) - 0.02, yA, x1 - 0.08, tread + 0.04, yB));
  }
  const run = STAIR_STEPS * STAIR_TREAD;
  for (const x of [x0 + 0.1, x1 - 0.1]) {
    const geo = new THREE.BoxGeometry(0.04, 0.04, Math.hypot(run + 1.1, drop));
    geo.translate(x, -drop / 2 + 1.02, (landY0 + stepY0 + run) / 2);
    geo.rotateX(Math.atan2(drop, run + 1.1));
    put("metal", geo);
  }
}


function buildDressing(put: Put) {
  // Ground under the whole plate (patio west of 101 and the strips outside the slab outline).
  put("stone", box(-0.02, -0.06, -0.02, W + 0.02, 0.0, D + 0.02));

  // Plazoleta: square fountain of the sheet (2.90 m basin, 1.76 m bowl).
  const [fx, fz] = geom.landmarks.fuente;
  put("stone", box(fx - 1.45, 0.03, fz - 1.45, fx + 1.45, 0.42, fz - 1.3));
  put("stone", box(fx - 1.45, 0.03, fz + 1.3, fx + 1.45, 0.42, fz + 1.45));
  put("stone", box(fx - 1.45, 0.03, fz - 1.3, fx - 1.3, 0.42, fz + 1.3));
  put("stone", box(fx + 1.3, 0.03, fz - 1.3, fx + 1.45, 0.42, fz + 1.3));
  put("stone", box(fx - 1.3, 0.03, fz - 1.3, fx + 1.3, 0.12, fz + 1.3));
  put("stone", box(fx - 0.88, 0.12, fz - 0.88, fx + 0.88, 0.7, fz + 0.88));
  put("stone", box(fx - 0.2, 0.7, fz - 0.2, fx + 0.2, 0.95, fz + 0.2));
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: "#6ea8b2",
    roughness: 0.08,
    transmission: 0.55,
    thickness: 0.2,
    transparent: true,
  });
  const water = new THREE.PlaneGeometry(2.6, 2.6, 16, 16);
  water.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(water, waterMat);
  waterMesh.name = "water";
  waterMesh.position.set(fx, 0.34, fz);
  pending.push(waterMesh);
  const bowl = new THREE.PlaneGeometry(1.6, 1.6);
  bowl.rotateX(-Math.PI / 2);
  const bowlMesh = new THREE.Mesh(bowl, waterMat);
  bowlMesh.position.set(fx, 0.71, fz);
  pending.push(bowlMesh);
  const jet = new THREE.CylinderGeometry(0.035, 0.06, 0.7, 8);
  jet.translate(0, 0.35, 0);
  const jetMesh = new THREE.Mesh(jet, new THREE.MeshPhysicalMaterial({ color: "#d5eef2", transparent: true, opacity: 0.55, roughness: 0.15 }));
  jetMesh.name = "jet";
  jetMesh.position.set(fx, 0.95, fz);
  pending.push(jetMesh);

  // Tables of the sheet, four chairs each.
  for (const [tx, tz] of [
    [13.03, 25.7],
    [16.78, 26.4],
    [19.17, 26.4],
    [13.03, 22.88],
    [19.27, 23.55],
    [17.84, 21.06],
    [13.89, 20.33],
  ] as Array<[number, number]>) {
    const top = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20);
    top.translate(tx, 0.76, tz);
    put("wood", top);
    put("metal", box(tx - 0.03, 0.06, tz - 0.03, tx + 0.03, 0.74, tz + 0.03));
    put("metal", box(tx - 0.25, 0.06, tz - 0.25, tx + 0.25, 0.08, tz + 0.25));
    chair(put, tx - 0.72, tz);
    chair(put, tx + 0.72, tz);
  }
  // Deck and planter strip on the west side of the plazoleta (rectangle of the sheet).
  put("wood", box(12.01, 0.03, 21.64, 13.71, 0.09, 26.63));
  put("pot", box(10.95, 0.03, 21.4, 11.45, 0.5, 26.9));
  put("soil", box(11.0, 0.5, 21.45, 11.4, 0.54, 26.85));
  for (let z = 21.7; z < 26.8; z += 0.55) {
    const g = new THREE.IcosahedronGeometry(0.3 + 0.06 * Math.sin(z * 3), 1);
    g.translate(11.2, 0.82, z);
    put(Math.round(z * 2) % 2 ? "leaf" : "leaf2", g);
  }
  planter(put, 15.7, 26.6, 0.35);
  planter(put, 20.6, 24.4, 0.35);
  planter(put, 11.3, 19.4, 0.4);
  planter(put, 20.8, 19.0, 0.4);

  // Park plaza: adoquín, the low street beyond, umbrellas as in the photo.
  put("adoquin", box(-8, -0.22, -18, W + 8, -0.12, -1.97));
  put("asphalt", box(-10, -0.25, -26, W + 10, -0.16, -17.8));
  put("concrete", box(-10, -0.2, -18.1, W + 10, -0.08, -17.8));
  put("paver", box(W + 0.3, -0.02, -1.8, W + 2.8, 0.03, D + 1));
  put("asphalt", box(W + 2.8, -0.05, -6, W + 10, 0.0, D + 3));
  put("paver", box(-2.6, -0.9, 8, -0.15, -0.84, D - 1));
  put("asphalt", box(-11, -0.92, 8, -2.6, -0.86, D));

  for (const [x, z] of [
    [6.5, -6.2],
    [11.2, -7.4],
    [18.5, -6.8],
    [23.6, -8.2],
  ] as Array<[number, number]>) {
    umbrella(put, x, z);
    const top = new THREE.CylinderGeometry(0.5, 0.5, 0.04, 20);
    top.translate(x, 0.62, z);
    put("wood", top);
    chair(put, x - 0.8, z, -0.12);
    chair(put, x + 0.8, z, -0.12);
  }
  tree(put, 1.5, -9, 0.18, 4.4);
  tree(put, W + 4, -10, 0.16, 4);
  tree(put, -4, 16, 0.16, 4.6);
  tree(put, W + 5, 18, 0.16, 4.4);
  tree(put, 6, D + 16, 0.18, 5);
  tree(put, 22, D + 15, 0.16, 4.6);

  const s1 = geom.gates.find((g) => g.id === "S1");
  if (s1) car(put, s1.mid + 1.5, D + 8, sampleGround(s1.mid, D + 8) + 0.15);
  car(put, 30.5, -10.5, 0.0);

  for (const x of [7, W - 1]) {
    put("lamp", box(x - 0.06, -0.12, -9.2, x + 0.06, 3.3, -9.08));
    put("lamp", box(x - 0.28, 3.15, -9.45, x + 0.28, 3.28, -8.9));
    put("glow", box(x - 0.2, 3.02, -9.38, x + 0.2, 3.15, -8.98));
  }
}

function chair(put: Put, x: number, z: number, y = 0.03) {
  put("woodDark", box(x - 0.2, y + 0.43, z - 0.2, x + 0.2, y + 0.47, z + 0.2));
  put("woodDark", box(x - 0.2, y + 0.47, z + 0.16, x + 0.2, y + 0.9, z + 0.2));
  for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
    put("metal", box(x + dx - 0.015, y, z + dz - 0.015, x + dx + 0.015, y + 0.43, z + dz + 0.015));
  }
}

function planter(put: Put, x: number, z: number, s: number) {
  put("pot", box(x - s, 0.05, z - s, x + s, 0.48, z + s));
  put("soil", box(x - s + 0.08, 0.48, z - s + 0.08, x + s - 0.08, 0.55, z + s - 0.08));
  const a = new THREE.IcosahedronGeometry(s * 0.85, 1);
  a.translate(x, 0.9, z);
  put("leaf", a);
}

function tree(put: Put, x: number, z: number, r: number, h: number) {
  const trunk = new THREE.CylinderGeometry(r * 0.45, r, h * 0.45, 6);
  trunk.translate(x, h * 0.22, z);
  put("trunk", trunk);
  const a = new THREE.IcosahedronGeometry(h * 0.28, 1);
  a.translate(x, h * 0.62, z);
  put("leaf", a);
  const b = new THREE.IcosahedronGeometry(h * 0.18, 1);
  b.translate(x + 0.25, h * 0.78, z);
  put("leaf2", b);
}

function umbrella(put: Put, x: number, z: number) {
  put("metal", box(x - 0.03, -0.12, z - 0.03, x + 0.03, 2.35, z + 0.03));
  put("metal", box(x - 0.25, -0.12, z - 0.25, x + 0.25, -0.08, z + 0.25));
  const cone = new THREE.ConeGeometry(1.55, 0.38, 12, 1, true);
  cone.translate(x, 2.45, z);
  put("cloth", cone);
}

function car(put: Put, x: number, z: number, y: number) {
  put("carBody", box(x - 0.88, y + 0.28, z - 2.1, x + 0.88, y + 0.85, z + 2.1));
  put("carBody", box(x - 0.8, y + 0.85, z - 1.1, x + 0.8, y + 1.0, z + 1.2));
  put("glass", box(x - 0.78, y + 1.0, z - 1.0, x + 0.78, y + 1.42, z + 1.1));
  put("carBody", box(x - 0.76, y + 1.42, z - 0.9, x + 0.76, y + 1.5, z + 1.0));
  for (const sx of [-0.82, 0.82]) {
    for (const sz of [-1.35, 1.35]) {
      const w = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16);
      w.rotateZ(Math.PI / 2);
      w.translate(x + sx, y + 0.33, z + sz);
      put("tyre", w);
    }
  }
  put("glow", box(x - 0.75, y + 0.6, z - 2.12, x - 0.45, y + 0.7, z - 2.08));
  put("glow", box(x + 0.45, y + 0.6, z - 2.12, x + 0.75, y + 0.7, z - 2.08));
}

function buildTerrain(put: Put) {
  const x0 = -28;
  const x1 = W + 26;
  const z0 = -30;
  const z1 = D + 28;
  const step = 1.35;
  const nx = Math.ceil((x1 - x0) / step);
  const nz = Math.ceil((z1 - z0) / step);
  const positions: number[] = [];
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      positions.push(x, sampleGround(x, z), z);
    }
  }
  const indices: number[] = [];
  const idx = (ix: number, iz: number) => iz * (nx + 1) + ix;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      if (x > -6 && x < W + 6 && z > -20 && z < D + 12) continue;
      const a = idx(ix, iz);
      const b = idx(ix + 1, iz);
      const c = idx(ix + 1, iz + 1);
      const d = idx(ix, iz + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  put("grass", geo);

  const strip = (inner: number, outer: number, yBias: number) => {
    const cols = 48;
    const pos: number[] = [];
    const ind: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const x = -1 + ((W + 2) * i) / cols;
      pos.push(x, sampleGround(x, D + inner) + yBias, D + inner);
      pos.push(x, sampleGround(x, D + outer) + yBias, D + outer);
    }
    for (let i = 0; i < cols; i++) {
      const a = i * 2;
      ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return g;
  };
  put("paver", strip(0.25, 2.4, 0.03));
  put("asphalt", strip(2.55, 9.4, 0.02));
}

function buildLabels() {
  const group = new THREE.Group();
  for (const room of geom.rooms) {
    const lines = [`LOCAL ${room.id}`, `${room.area.toFixed(2).replace(".", ",")} m²`];
    if (room.agro) lines.push("AGROPECUARIA");
    group.add(textPlate(lines.join("\n"), room.label[0], 0.08, room.label[1], 3.6));
  }
  const [px, pz] = geom.landmarks.plazoleta;
  group.add(textPlate("PLAZOLETA", px, 0.1, pz - 1.6, 3.2));
  // Plan view: poché the cut walls and columns dark, as on the sheet.
  const poche = new THREE.MeshBasicMaterial({ color: 0x2c2621 });
  const capRings = [
    ...geom.walls,
    ...geom.columns.map((c) => rectRing({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] })),
  ];
  const caps = mergeGeometries(
    capRings.map((ring) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map((q) => new THREE.Vector2(q[0], -q[1]))));
      g.rotateX(-Math.PI / 2);
      g.translate(0, SLAB + 0.03, 0);
      return g;
    }),
  );
  if (caps) group.add(new THREE.Mesh(caps, poche));
  return group;
}

function textPlate(text: string, x: number, y: number, z: number, width: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = "#3c342c";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lines = text.split("\n");
  const size = lines.length > 2 ? 52 : 64;
  g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  lines.forEach((line, i) => {
    g.fillText(line, 256, 128 + (i - (lines.length - 1) / 2) * (size + 8));
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.5), mat);
  mesh.position.set(x, y, z);
  // Lying on the floor, text top towards plan +y (the world group mirrors z, see createScene).
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.y = -1;
  mesh.renderOrder = 2;
  return mesh;
}

function buildGuides() {
  const group = new THREE.Group();
  const marks: Array<[number, string]> = [
    [0, "N+0.00"],
    [-3, "N−3.00"],
    [-6, "N−6.00"],
    [-9, "N−9.00"],
    [4.2, "N+4.20"],
  ];
  for (const [z, label] of marks) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-2, z, D + 12, W + 2, z, D + 12], 3));
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: z < 0 ? "#8c3b2a" : "#2c3a4a" })));
    group.add(spriteLabel(label, W + 2.6, z, D + 12));
  }
  for (const g of geom.gates) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([g.mid, g.sill, D + 0.4, g.mid, g.sill, D + 7], 3));
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#8c3b2a" })));
    group.add(spriteLabel(`${g.id}  ${g.sill.toFixed(2)}`, g.mid, g.sill + 0.35, D + 7.2));
  }
  return group;
}

function spriteLabel(text: string, x: number, y: number, z: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d");
  ctx.fillStyle = "rgba(255,252,247,0.9)";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#2c3a4a";
  ctx.strokeRect(1, 1, 254, 62);
  ctx.fillStyle = "#1d2430";
  ctx.font = "600 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 34);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  s.position.set(x, y, z);
  s.scale.set(2.6, 0.65, 1);
  s.renderOrder = 5;
  return s;
}

function skyMesh() {
  const geo = new THREE.SphereGeometry(220, 28, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color("#7eb0df") },
      horizon: { value: new THREE.Color("#e7eef6") },
      ground: { value: new THREE.Color("#c9b79a") },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 horizon; uniform vec3 ground;
      void main(){ float h = normalize(vP).y;
        vec3 c = mix(horizon, top, smoothstep(0.0, 0.62, max(h,0.0)));
        c = mix(c, ground, smoothstep(0.0, -0.25, h));
        gl_FragColor = vec4(c,1.0); }`,
  });
  return new THREE.Mesh(geo, mat);
}
