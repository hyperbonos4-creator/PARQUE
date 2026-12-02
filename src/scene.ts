import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  EXT,
  LEVEL,
  X1,
  Y1,
  gates,
  rooms,
  walls,
  roofRects,
  type Opening,
  type Room,
  type Wall,
} from "./data/plan";
import { STAIR_RISER, STAIR_STEPS, STAIR_TREAD, entrance, sampleGround } from "./site";
import { makeTextures, type TexSet } from "./textures";

export interface ParqueScene {
  scene: THREE.Scene;
  guides: THREE.Group;
  update: (t: number) => void;
}

type Bucket = Map<string, THREE.BufferGeometry[]>;

export function createParque(): ParqueScene {
  const tex = makeTextures();
  const mats = materials(tex);
  const bucket: Bucket = new Map();
  const put = (name: string, geo: THREE.BufferGeometry) => {
    geo.computeVertexNormals();
    const list = bucket.get(name);
    if (list) list.push(geo);
    else bucket.set(name, [geo]);
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c5d7ea");
  scene.fog = new THREE.Fog("#d5e2ee", 55, 130);

  const sky = skyMesh();
  scene.add(sky);

  buildWalls(put);
  buildFloors(put);
  buildRoof(put);
  buildGlassAndDoors(put);
  buildGates(put);
  buildChambers(put);
  buildStair(put);
  buildCourt(put);
  buildPlazaDressing(put);
  buildTerrain(put);
  buildLamps(put);

  const roofs: THREE.Mesh[] = [];
  for (const [name, geos] of bucket) {
    const cleaned = geos.map(sanitize);
    const merged = cleaned.length === 1 ? cleaned[0] : mergeGeometries(cleaned, false);
    const mesh = new THREE.Mesh(merged ?? cleaned[0], mats[name]);
    mesh.castShadow = !["glass", "water", "leaf", "grass", "paver", "asphalt"].includes(name);
    mesh.receiveShadow = true;
    if (name === "roof") {
      mesh.userData.roof = true;
      roofs.push(mesh);
    }
    scene.add(mesh);
    if (!merged) {
      for (const extra of cleaned.slice(1)) scene.add(new THREE.Mesh(extra, mats[name]));
    }
  }
  scene.userData.roofs = roofs;

  const labels = buildLabels();
  labels.name = "labels";
  scene.add(labels);

  const guides = buildGuides();
  guides.visible = false;
  scene.add(guides);

  const hemi = new THREE.HemisphereLight(0xd7e6f5, 0x8d7356, 0.72);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.85);
  sun.position.set(-24, 36, -16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera;
  cam.left = -42;
  cam.right = 42;
  cam.top = 42;
  cam.bottom = -42;
  cam.near = 2;
  cam.far = 110;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(X1 * 0.45, 1.5, Y1 * 0.35);

  const fill = new THREE.DirectionalLight(0xd5e2f0, 0.38);
  fill.position.set(20, 14, 28);
  scene.add(fill);

  const courtLight = new THREE.PointLight(0xffe1c4, 1.4, 14, 1.6);
  courtLight.position.set(12.6, 3.3, 14.6);
  scene.add(courtLight);
  const passLight = new THREE.PointLight(0xffe6cc, 0.7, 9, 2);
  passLight.position.set((12.09 + 15.94) / 2, 3.1, 4);
  scene.add(passLight);

  let shader: { uniforms: { uTime: { value: number } } } | null = null;
  return {
    scene,
    guides,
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

function materials(tex: TexSet): Record<string, THREE.Material> {
  const std = (
    color: string,
    roughness: number,
    extra: Partial<THREE.MeshStandardMaterialParameters> = {},
  ) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0,
      side: THREE.DoubleSide,
      ...extra,
    });
  return {
    stucco: std("#f3eee6", 0.86, { map: tex.stucco }),
    plaster: std("#fbf7f1", 0.9, { map: tex.plaster }),
    brick: std("#ffffff", 0.78, { map: tex.brick }),
    stone: std("#ffffff", 0.82, { map: tex.stone }),
    paver: std("#ffffff", 0.84, { map: tex.paver }),
    asphalt: std("#ffffff", 0.92, { map: tex.asphalt, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    concrete: std("#ffffff", 0.86, { map: tex.concrete }),
    roof: std("#e7e2da", 0.88),
    tile: std("#e7d3b4", 0.72),
    wood: std("#ffffff", 0.62, { map: tex.wood }),
    woodDark: std("#4a2f1c", 0.55),
    metal: std("#2c2c2c", 0.4, { metalness: 0.65 }),
    shutter: std("#ffffff", 0.48, { map: tex.shutter, metalness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({
      color: "#d7e6ec",
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: "#6ea8b2",
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.55,
      thickness: 0.25,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }),
    leaf: std("#3e6844", 0.86),
    leaf2: std("#2f5238", 0.9),
    trunk: std("#6a5038", 0.9),
    soil: std("#8d6b49", 0.95),
    grass: std("#ffffff", 0.95, { map: tex.grass }),
    lamp: std("#1a1a1a", 0.45, { metalness: 0.4 }),
    glow: std("#ffd7ae", 0.4, { emissive: "#ffb068", emissiveIntensity: 1.4 }),
    cloth: std("#f6f4ef", 0.8),
    dark: std("#1c1e22", 0.9),
    pot: std("#8d4e34", 0.8),
  };
}

function sanitize(geo: THREE.BufferGeometry) {
  const g = geo.getIndex() ? geo.toNonIndexed() : geo;
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const count = g.getAttribute("position").count;
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  g.deleteAttribute("color");
  return g;
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const geo = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return geo;
}

function buildWalls(put: (n: string, g: THREE.BufferGeometry) => void) {
  for (const w of walls) {
    const geo = wallGeometry(w);
    const matName = w.role === "inner" ? "plaster" : "stucco";
    put(matName, geo);
    if (w.role === "park" || w.role === "posterior" || w.role === "end") {
      dressFacade(put, w);
    }
  }
}

function wallGeometry(w: Wall) {
  const dx = w.x1 - w.x0;
  const dy = w.y1 - w.y0;
  const length = Math.hypot(dx, dy) || 0.01;
  const shape = new THREE.Shape();
  shape.moveTo(0, w.z0);
  shape.lineTo(length, w.z0);
  shape.lineTo(length, w.z1);
  shape.lineTo(0, w.z1);
  shape.closePath();
  for (const op of w.openings) {
    if (op.at + op.width / 2 < 0 || op.at - op.width / 2 > length) continue;
    shape.holes.push(openingPath(op));
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w.thickness, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -w.thickness / 2);
  geo.rotateY(Math.atan2(-(w.y1 - w.y0), w.x1 - w.x0));
  geo.translate(w.x0, 0, w.y0);
  return geo;
}

/** Hole wound clockwise so ExtrudeGeometry subtracts it. */
function openingPath(op: Opening) {
  const path = new THREE.Path();
  const xL = op.at - op.width / 2;
  const xR = op.at + op.width / 2;
  if (op.kind === "arch") {
    const r = op.width / 2;
    const spring = op.z1 - r;
    path.moveTo(xR, op.z0);
    path.lineTo(xR, spring);
    path.absarc(op.at, spring, r, 0, Math.PI, false);
    path.lineTo(xL, op.z0);
    path.closePath();
  } else {
    path.moveTo(xR, op.z0);
    path.lineTo(xR, op.z1);
    path.lineTo(xL, op.z1);
    path.lineTo(xL, op.z0);
    path.closePath();
  }
  return path;
}

function dressFacade(put: (n: string, g: THREE.BufferGeometry) => void, w: Wall) {
  const alongX = Math.abs(w.x1 - w.x0) > Math.abs(w.y1 - w.y0);
  const outward = w.role === "park" ? -1 : w.role === "posterior" ? 1 : w.role === "end" && w.x0 < 1 ? -1 : 1;
  // Brick plinth and cornice, proud of the stucco.
  if (alongX) {
    const zFace = w.y0 + outward * (w.thickness / 2 + 0.02);
    const zOut = zFace + outward * 0.1;
    const za = Math.min(zFace, zOut);
    const zb = Math.max(zFace, zOut);
    put("brick", box(w.x0 - 0.05, 0, za, w.x1 + 0.05, 0.62, zb));
    put("brick", box(w.x0 - 0.12, 3.5, Math.min(zFace, zFace + outward * 0.16), w.x1 + 0.12, 4.22, Math.max(zFace, zFace + outward * 0.16)));
  } else {
    const xFace = w.x0 + outward * (w.thickness / 2 + 0.02);
    const xOut = xFace + outward * 0.08;
    put("brick", box(Math.min(xFace, xOut), 0, w.y0, Math.max(xFace, xOut), 0.55, w.y1));
    put("brick", box(Math.min(xFace, xFace + outward * 0.12), 3.55, w.y0 - 0.05, Math.max(xFace, xFace + outward * 0.12), 4.22, w.y1 + 0.05));
  }
  for (const op of w.openings) {
    if (op.kind !== "arch") continue;
    put("brick", archRing(w, op, outward));
  }
}

function archRing(w: Wall, op: Opening, outward: number) {
  const border = 0.16;
  const r = op.width / 2;
  const R = r + border;
  const spring = op.z1 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-R, op.z0 - 0.02);
  shape.lineTo(-R, spring);
  shape.absarc(0, spring, R, Math.PI, 0, true);
  shape.lineTo(R, op.z0 - 0.02);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(r, op.z0);
  hole.lineTo(r, spring);
  hole.absarc(0, spring, r, 0, Math.PI, false);
  hole.lineTo(-r, op.z0);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -0.05);
  geo.translate(op.at, 0, 0);
  geo.rotateY(Math.atan2(-(w.y1 - w.y0), w.x1 - w.x0));
  geo.translate(w.x0, 0, w.y0);
  const len = Math.hypot(w.x1 - w.x0, w.y1 - w.y0) || 1;
  const tx = (w.x1 - w.x0) / len;
  const tz = (w.y1 - w.y0) / len;
  // Outward normal in the XZ plane. outward +1 means the ring sits on +normal of (tx,tz) rotated.
  const nx = -tz * outward;
  const nz = tx * outward;
  // Park wall runs +X, outward -1 → normal should be -Z. (-tz)*(-1)=0, tx*(-1)=-1. nz=-1. Good.
  geo.translate(nx * (w.thickness / 2 + 0.04), 0, nz * (w.thickness / 2 + 0.04));
  return geo;
}

function buildFloors(put: (n: string, g: THREE.BufferGeometry) => void) {
  put("stone", box(-0.02, 0.005, -0.02, X1 + 0.02, 0.03, Y1 + 0.02));
  for (const r of rooms) {
    put("tile", box(r.x0, 0.03, r.y0, r.x1, 0.055, r.y1));
    if (r.agro) {
      put("wood", box(r.x0 + 0.7, 0.055, r.y1 - 1.15, r.x1 - 0.7, 0.98, r.y1 - 0.35));
      put("woodDark", box(r.x0 + 0.85, 0.98, r.y1 - 1.05, r.x1 - 0.85, 1.04, r.y1 - 0.45));
    }
    put("glow", box((r.x0 + r.x1) / 2 - 0.35, 3.78, (r.y0 + r.y1) / 2 - 0.18, (r.x0 + r.x1) / 2 + 0.35, 3.82, (r.y0 + r.y1) / 2 + 0.18));
  }
}

function buildRoof(put: (n: string, g: THREE.BufferGeometry) => void) {
  for (const r of roofRects()) {
    put("roof", box(r.x0 - 0.02, LEVEL.soffit, r.y0 - 0.02, r.x1 + 0.02, LEVEL.slab, r.y1 + 0.02));
  }
}

function buildGlassAndDoors(put: (n: string, g: THREE.BufferGeometry) => void) {
  for (const w of walls) {
    if (w.role === "inner") continue;
    for (const op of w.openings) {
      if (op.kind === "garage") continue;
      if (op.z1 < 0.4) continue;
      if (op.passable && op.kind === "arch" && w.role === "park") {
        putDoorLeaves(put, w, op);
        continue;
      }
      if (op.passable && w.role === "posterior") continue;
      putGlass(put, w, op);
    }
  }
}

function putGlass(put: (n: string, g: THREE.BufferGeometry) => void, w: Wall, op: Opening) {
  const shape = new THREE.Shape();
  if (op.kind === "arch") {
    const r = op.width / 2 - 0.06;
    const spring = op.z1 - op.width / 2;
    shape.moveTo(-r, op.z0 + 0.04);
    shape.lineTo(-r, spring);
    shape.absarc(0, spring, r, Math.PI, 0, true);
    shape.lineTo(r, op.z0 + 0.04);
    shape.closePath();
  } else {
    const m = 0.05;
    shape.moveTo(-op.width / 2 + m, op.z0 + m);
    shape.lineTo(op.width / 2 - m, op.z0 + m);
    shape.lineTo(op.width / 2 - m, op.z1 - m);
    shape.lineTo(-op.width / 2 + m, op.z1 - m);
    shape.closePath();
  }
  const geo = new THREE.ShapeGeometry(shape, 12);
  placeOpening(geo, w, op.at, 0.04);
  put("glass", geo);
  // Dark frame
  const frame = frameBoxes(op);
  for (const g of frame) {
    placeOpening(g, w, op.at, 0.07);
    put("metal", g);
  }
}

function frameBoxes(op: Opening) {
  const t = 0.045;
  const d = 0.04;
  const w = op.width;
  const h = op.kind === "arch" ? op.z1 - op.width / 2 - op.z0 : op.z1 - op.z0;
  const z0 = op.z0;
  const list = [
    box(-w / 2, z0, -d / 2, -w / 2 + t, z0 + h, d / 2),
    box(w / 2 - t, z0, -d / 2, w / 2, z0 + h, d / 2),
    box(-w / 2, z0, -d / 2, w / 2, z0 + t, d / 2),
  ];
  if (op.kind !== "arch") list.push(box(-w / 2, op.z1 - t, -d / 2, w / 2, op.z1, d / 2));
  return list;
}

function putDoorLeaves(put: (n: string, g: THREE.BufferGeometry) => void, w: Wall, op: Opening) {
  const leafW = op.width * 0.34;
  const h = 2.55;
  for (const side of [-1, 1]) {
    const geo = box(0, op.z0, -0.03, leafW, op.z0 + h, 0.04);
    geo.translate(side * 0.06, 0, 0);
    geo.rotateY(side * 0.5);
    geo.translate(side * (op.width * 0.16), 0, 0);
    placeOpening(geo, w, op.at, 0.02);
    put("woodDark", geo);
  }
}

function placeOpening(geo: THREE.BufferGeometry, w: Wall, at: number, push: number) {
  geo.translate(at, 0, 0);
  geo.rotateY(Math.atan2(-(w.y1 - w.y0), w.x1 - w.x0));
  geo.translate(w.x0, 0, w.y0);
  const len = Math.hypot(w.x1 - w.x0, w.y1 - w.y0) || 1;
  const tx = (w.x1 - w.x0) / len;
  const tz = (w.y1 - w.y0) / len;
  const outward = w.role === "park" || (w.role === "end" && w.x0 < 1) ? -1 : 1;
  const nx = -tz * outward;
  const nz = tx * outward;
  geo.translate(nx * (w.thickness / 2 + push), 0, nz * (w.thickness / 2 + push));
}

function buildGates(put: (n: string, g: THREE.BufferGeometry) => void) {
  const w = walls.find((item) => item.id === "fachada-posterior");
  if (!w) return;
  for (const key of ["S1", "S2", "S3"] as const) {
    const op = w.openings.find((o) => o.gate === key);
    if (!op) continue;
    const rolled = key === "S1";
    const top = rolled ? op.z1 : op.z1;
    const bottom = rolled ? op.z1 - 0.72 : op.z0 + 0.04;
    const geo = box(-op.width / 2 + 0.06, bottom, -0.03, op.width / 2 - 0.06, top, 0.03);
    placeOpening(geo, w, op.at, 0.02);
    put("shutter", geo);
    const jamb = box(-op.width / 2 - 0.08, op.z0, -0.05, op.width / 2 + 0.08, op.z0 + 0.08, 0.06);
    placeOpening(jamb, w, op.at, 0.05);
    put("concrete", jamb);
    const head = box(-op.width / 2 - 0.1, op.z1, -0.06, op.width / 2 + 0.1, op.z1 + 0.18, 0.08);
    placeOpening(head, w, op.at, 0.06);
    put("concrete", head);
  }
}

function buildChambers(put: (n: string, g: THREE.BufferGeometry) => void) {
  const specs = [
    { g: gates.S1, depth: 4.6, zBack: -4.65 },
    { g: gates.S2, depth: 3.2, zBack: gates.S2.sill },
    { g: gates.S3, depth: 3.4, zBack: gates.S3.sill },
  ];
  for (const s of specs) {
    const x0 = s.g.x - s.g.width / 2 - 0.08;
    const x1 = s.g.x + s.g.width / 2 + 0.08;
    const yDoor = Y1 - 0.08;
    const yBack = yDoor - s.depth;
    const ceil = s.g.head - 0.05;
    put("dark", box(x0, ceil, yBack, x1, ceil + 0.12, yDoor));
    put("concrete", box(x0 - 0.12, s.g.sill - 0.2, yBack, x0, ceil, yDoor));
    put("concrete", box(x1, s.g.sill - 0.2, yBack, x1 + 0.12, ceil, yDoor));
    put("dark", box(x0, s.g.sill - 0.3, yBack - 0.12, x1, ceil, yBack));
    if (s.g.ramp) {
      const geo = new THREE.BufferGeometry();
      const z0 = s.g.sill;
      const z1 = s.zBack;
      geo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [x0, z0, yDoor, x1, z0, yDoor, x1, z1, yBack, x0, z1, yBack],
          3,
        ),
      );
      geo.setIndex([0, 2, 1, 0, 3, 2]);
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      geo.computeVertexNormals();
      put("concrete", geo);
    } else {
      put("concrete", box(x0, s.g.sill - 0.12, yBack, x1, s.g.sill, yDoor));
    }
  }
}

function buildStair(put: (n: string, g: THREE.BufferGeometry) => void) {
  const { x0, x1, landY0, landY1, stepY0, drop } = entrance;
  // Landing and the solid under it, down to the street so it doesn't float.
  const under = sampleGround((x0 + x1) / 2, landY0 + 0.4);
  put("stone", box(x0, Math.min(under, -0.05), landY0, x1, 0.08, landY1));
  put("concrete", box(x0 - 0.08, under - 0.2, landY0, x0, 0.08, landY1));
  put("concrete", box(x1, under - 0.2, landY0, x1 + 0.08, 0.08, landY1));
  for (let i = 0; i < STAIR_STEPS; i++) {
    const yA = stepY0 + i * STAIR_TREAD;
    const yB = yA + STAIR_TREAD;
    const tread = -STAIR_RISER * (i + 1);
    const base = Math.min(sampleGround((x0 + x1) / 2, (yA + yB) / 2), tread);
    put("stone", box(x0 + 0.08, base, yA, x1 - 0.08, tread + 0.045, yB));
  }
  for (const x of [x0 + 0.12, x1 - 0.12]) {
    put("metal", box(x - 0.025, 0, landY0 + 0.15, x + 0.025, 1.05, landY0 + 0.2));
    put("metal", box(x - 0.025, -drop, stepY0 + (STAIR_STEPS - 1) * STAIR_TREAD, x + 0.025, -drop + 1.05, stepY0 + (STAIR_STEPS - 1) * STAIR_TREAD + 0.05));
  }
  const run = STAIR_STEPS * STAIR_TREAD;
  for (const x of [x0 + 0.12, x1 - 0.12]) {
    const geo = new THREE.BoxGeometry(0.04, 0.04, Math.hypot(run + 1.2, drop));
    const midY = (0 + -drop) / 2 + 1.02;
    const midZ = (landY0 + 0.2 + stepY0 + run) / 2;
    geo.translate(x, midY, midZ);
    geo.rotateX(Math.atan2(drop, run + 1.2));
    put("metal", geo);
  }
}

function buildCourt(put: (n: string, g: THREE.BufferGeometry) => void) {
  // Fountain
  const fx = 12.55;
  const fz = 14.35;
  put("stone", box(fx - 1.35, 0.06, fz - 1.35, fx + 1.35, 0.38, fz + 1.35));
  const rim = new THREE.TorusGeometry(1.15, 0.1, 10, 28);
  rim.rotateX(Math.PI / 2);
  rim.translate(fx, 0.46, fz);
  put("stone", rim);
  const water = new THREE.CircleGeometry(1.05, 28);
  water.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(water, new THREE.MeshPhysicalMaterial({
    color: "#6ea8b2",
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.55,
    thickness: 0.2,
    transparent: true,
    side: THREE.DoubleSide,
  }));
  waterMesh.name = "water";
  waterMesh.position.set(fx, 0.4, fz);
  pendingMeshes.push(waterMesh);
  const jet = new THREE.CylinderGeometry(0.045, 0.07, 0.85, 8);
  jet.translate(0, 0.42, 0);
  const jetMesh = new THREE.Mesh(
    jet,
    new THREE.MeshPhysicalMaterial({
      color: "#d5eef2",
      transparent: true,
      opacity: 0.55,
      roughness: 0.15,
      transmission: 0.4,
    }),
  );
  jetMesh.name = "jet";
  jetMesh.position.set(fx, 0.4, fz);
  pendingMeshes.push(jetMesh);

  // Tables
  const seats: Array<[number, number]> = [
    [fx - 3.1, fz - 0.4],
    [fx + 3.15, fz + 0.2],
    [fx - 0.4, fz + 3.05],
    [fx + 0.6, fz - 3.0],
  ];
  for (const [tx, tz] of seats) {
    put("wood", box(tx - 0.42, 0.74, tz - 0.42, tx + 0.42, 0.78, tz + 0.42));
    for (const [dx, dz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) {
      put("woodDark", box(tx + dx - 0.03, 0.06, tz + dz - 0.03, tx + dx + 0.03, 0.74, tz + dz + 0.03));
    }
    chair(put, tx - 0.85, tz);
    chair(put, tx + 0.85, tz);
  }

  // Planters in the court
  planter(put, 9.2, 13.2, 0.7);
  planter(put, 16.6, 12.4, 0.62);
  planter(put, 10.4, 16.6, 0.55);
  tree(put, 15.2, 16.4, 1.15, 3.4);

  // Core: elevator doors and an open stair
  put("metal", box(13.15, 0.05, 21.95, 14.15, 2.25, 22.08));
  put("metal", box(14.35, 0.05, 21.95, 15.35, 2.25, 22.08));
  put("glow", box(13.7, 1.15, 21.9, 13.78, 1.22, 22.12));
  put("glow", box(14.9, 1.15, 21.9, 14.98, 1.22, 22.12));
  // Stair flights inside the nucleo (west half)
  const nucleo = { x0: 8.7, x1: 12.15, y0: 17.53, y1: 22.23 };
  const flightLen = nucleo.y1 - nucleo.y0 - 1.05;
  const steps = 12;
  const riser = 2.1 / steps;
  const tread = flightLen / steps;
  for (let i = 0; i < steps; i++) {
    put("concrete", box(nucleo.x0 + 0.25, i * riser, nucleo.y0 + 0.15 + i * tread, nucleo.x0 + 1.55, (i + 1) * riser, nucleo.y0 + 0.15 + (i + 1) * tread));
    put("concrete", box(nucleo.x0 + 1.7, 2.1 + i * riser, nucleo.y1 - 0.15 - (i + 1) * tread, nucleo.x0 + 3.0, 2.1 + (i + 1) * riser, nucleo.y1 - 0.15 - i * tread));
  }
  put("concrete", box(nucleo.x0 + 0.2, 2.05, nucleo.y1 - 1.15, nucleo.x0 + 3.05, 2.18, nucleo.y1 - 0.12));
  put("metal", box(nucleo.x0 + 1.52, 0.1, nucleo.y0 + 0.2, nucleo.x0 + 1.58, 2.3, nucleo.y1 - 0.15));

  // East stair, a straight flight
  const es = { x0: 20.33, x1: 23.48, y0: 12.65, y1: 17.19 };
  const n = 14;
  const er = 2.45 / n;
  const et = (es.y1 - es.y0 - 0.3) / n;
  for (let i = 0; i < n; i++) {
    put("concrete", box(es.x0 + 0.35, i * er, es.y0 + 0.15 + i * et, es.x1 - 0.25, (i + 1) * er, es.y0 + 0.15 + (i + 1) * et));
  }
  put("metal", box(es.x0 + 0.22, 0.15, es.y0 + 0.2, es.x0 + 0.28, 1.3, es.y1 - 0.15));

  // Bathroom stalls
  put("plaster", box(21.65, 0.05, 17.5, 21.78, 2.15, 20.6));
  put("cloth", box(20.15, 0.42, 17.7, 20.55, 0.78, 18.15));
  put("cloth", box(20.15, 0.42, 19.55, 20.55, 0.78, 20.0));
}

const pendingMeshes: THREE.Object3D[] = [];

function chair(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number) {
  put("woodDark", box(x - 0.18, 0.46, z - 0.18, x + 0.18, 0.5, z + 0.18));
  put("woodDark", box(x - 0.18, 0.5, z - 0.18, x + 0.18, 0.92, z - 0.14));
  for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
    put("metal", box(x + dx - 0.015, 0.05, z + dz - 0.015, x + dx + 0.015, 0.46, z + dz + 0.015));
  }
}

function planter(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number, s: number) {
  put("pot", box(x - s, 0.05, z - s, x + s, 0.48, z + s));
  put("soil", box(x - s + 0.08, 0.48, z - s + 0.08, x + s - 0.08, 0.55, z + s - 0.08));
  shrub(put, x, 0.85, z, s * 0.85);
}

function shrub(put: (n: string, g: THREE.BufferGeometry) => void, x: number, y: number, z: number, r: number) {
  const a = new THREE.IcosahedronGeometry(r, 1);
  a.translate(x, y, z);
  put("leaf", a);
  const b = new THREE.IcosahedronGeometry(r * 0.72, 1);
  b.translate(x + r * 0.3, y + r * 0.25, z + r * 0.1);
  put("leaf2", b);
}

function tree(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number, trunkR: number, h: number) {
  const trunk = new THREE.CylinderGeometry(trunkR * 0.45, trunkR, h * 0.45, 6);
  trunk.translate(x, h * 0.22, z);
  put("trunk", trunk);
  shrub(put, x, h * 0.62, z, h * 0.28);
  shrub(put, x + 0.3, h * 0.78, z - 0.2, h * 0.2);
}

function buildPlazaDressing(put: (n: string, g: THREE.BufferGeometry) => void) {
  // Park anden and plaza paving
  put("paver", box(-6, -0.04, -16.5, X1 + 8, 0.02, -0.02));
  // A vehicular band beyond the plaza, still at N+0
  put("asphalt", box(-8, -0.06, -24, X1 + 10, -0.02, -16.4));
  // Posterior sidewalk (sloped visually by the terrain mesh; a thin curb marks the building edge)
  // East and west sidewalks
  put("paver", box(X1 + EXT, -0.02, -4, X1 + EXT + 2.4, 0.03, Y1 + 2));
  put("asphalt", box(X1 + EXT + 2.4, -0.05, -8, X1 + EXT + 9.5, 0.0, Y1 + 4));
  put("paver", box(-EXT - 2.4, -0.9, 6, -EXT, -0.84, Y1 - 1));
  put("asphalt", box(-12, -0.92, 6, -EXT - 2.4, -0.86, Y1 + 1));

  // Facade planters and lanterns along the park
  for (const x of [2.2, 6.4, 21.4, 25.6]) {
    planter(put, x, -1.15, 0.42);
  }
  // Central pots flanking the door
  planter(put, 11.15, -1.05, 0.38);
  planter(put, 16.85, -1.05, 0.38);

  // Cafe tables on the plaza, as in the photomontage — restrained
  for (const [x, z] of [
    [4.2, -5.4],
    [8.6, -6.6],
    [18.5, -5.8],
    [23.2, -7.2],
  ] as Array<[number, number]>) {
    umbrella(put, x, z);
    put("wood", box(x - 0.45, 0.72, z - 0.45, x + 0.45, 0.76, z + 0.45));
  }

  // A few street trees
  tree(put, -3.2, -8.5, 0.18, 4.2);
  tree(put, X1 + 3.4, -9.2, 0.16, 3.8);
  tree(put, -4.5, 12, 0.16, 4.6);
  tree(put, X1 + 5, 14, 0.16, 4.4);
  tree(put, 8, Y1 + 16, 0.18, 5);
  tree(put, 22, Y1 + 15.5, 0.16, 4.5);

  // One quiet car on the park street, one on the posterior road, for scale
  car(put, 20, -19.5, 0.15);
  car(put, gates.S1.x + 1.2, Y1 + 8.2, sampleGround(gates.S1.x, Y1 + 8.2) + 0.15);

  // Wall lanterns
  for (const x of [1.1, 10.4, 17.6, 26.8]) {
    lantern(put, x, 2.15, -EXT - 0.02);
  }
}

function umbrella(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number) {
  put("metal", box(x - 0.03, 0.05, z - 0.03, x + 0.03, 2.35, z + 0.03));
  const cone = new THREE.ConeGeometry(1.55, 0.38, 12, 1, true);
  cone.translate(x, 2.45, z);
  put("cloth", cone);
}

function lantern(put: (n: string, g: THREE.BufferGeometry) => void, x: number, y: number, z: number) {
  put("lamp", box(x - 0.04, y, z - 0.12, x + 0.04, y + 0.08, z + 0.02));
  put("lamp", box(x - 0.1, y - 0.28, z - 0.16, x + 0.1, y, z - 0.02));
  put("glow", box(x - 0.06, y - 0.22, z - 0.14, x + 0.06, y - 0.04, z - 0.04));
}

function car(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number, y: number) {
  put("metal", box(x - 0.85, y, z - 1.9, x + 0.85, y + 0.7, z + 1.9));
  put("glass", box(x - 0.75, y + 0.7, z - 0.7, x + 0.75, y + 1.25, z + 1.15));
  for (const dz of [-1.2, 1.15]) {
    put("dark", box(x - 0.9, y - 0.05, z + dz - 0.22, x - 0.72, y + 0.32, z + dz + 0.22));
    put("dark", box(x + 0.72, y - 0.05, z + dz - 0.22, x + 0.9, y + 0.32, z + dz + 0.22));
  }
}

function buildTerrain(put: (n: string, g: THREE.BufferGeometry) => void) {
  const x0 = -26;
  const x1 = X1 + 24;
  const z0 = -28;
  const z1 = Y1 + 26;
  const step = 1.2;
  const nx = Math.ceil((x1 - x0) / step);
  const nz = Math.ceil((z1 - z0) / step);
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const h = (ix: number, iz: number) => sampleGround(x0 + ix * step, z0 + iz * step);
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      const y = h(ix, iz);
      positions.push(x, y, z);
      // Hide the mesh inside the building by dropping it, covered by floors.
      const inside = x > -0.4 && x < X1 + 0.4 && z > -0.4 && z < Y1 + 0.4;
      const road = z > Y1 + 1.5 && z < Y1 + 11 && x > -2 && x < X1 + 4;
      const park = z < -1 && z > -17;
      let cr = 0.55, cg = 0.58, cb = 0.4;
      if (inside) {
        cr = cg = cb = 0.4;
      } else if (road) {
        cr = 0.28;
        cg = 0.29;
        cb = 0.3;
      } else if (park) {
        cr = 0.72;
        cg = 0.58;
        cb = 0.42;
      } else if (y < -0.4) {
        cr = 0.45;
        cg = 0.4;
        cb = 0.32;
      }
      colors.push(cr, cg, cb);
    }
  }
  const idx = (ix: number, iz: number) => iz * (nx + 1) + ix;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      const covered =
        x > -8 && x < X1 + 8 && z > -20 && z < Y1 + 11.2;
      if (covered) continue;
      const a = idx(ix, iz);
      const b = idx(ix + 1, iz);
      const c = idx(ix + 1, iz + 1);
      const d = idx(ix, iz + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  put("grass", geo);

  // Asphalt ribbon on the posterior road, following the slope as a strip mesh.
  const strip = roadStrip();
  put("asphalt", strip);
  const walk = roadStrip(0.15, 2.35, 0);
  put("paver", walk);
}

function roadStrip(inner = 2.55, outer = 9.6, yBias = 0.02) {
  const positions: number[] = [];
  const indices: number[] = [];
  const cols = 46;
  for (let i = 0; i <= cols; i++) {
    const x = -1.2 + ((X1 + 2.4) * i) / cols;
    const z = sampleGround(x, Y1 + (inner + outer) / 2);
    positions.push(x, z + yBias, Y1 + inner);
    positions.push(x, sampleGround(x, Y1 + outer) + yBias, Y1 + outer);
  }
  for (let i = 0; i < cols; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildLamps(put: (n: string, g: THREE.BufferGeometry) => void) {
  // A pair of street lamps on the park plaza
  for (const x of [3.5, X1 - 3.2]) {
    put("lamp", box(x - 0.06, 0.02, -8.2, x + 0.06, 3.3, -8.08));
    put("lamp", box(x - 0.28, 3.15, -8.45, x + 0.28, 3.28, -7.9));
    put("glow", box(x - 0.2, 3.02, -8.38, x + 0.2, 3.15, -7.98));
  }
}

function buildLabels() {
  const group = new THREE.Group();
  for (const r of rooms) {
    group.add(roomLabel(r));
  }
  group.add(textPlate("PLAZOLETA", 12.4, 0.06, 15.6, 3.2));
  group.add(textPlate("FUENTE", 12.55, 0.5, 14.35, 1.4));
  return group;
}

function roomLabel(r: Room) {
  const lines = [`LOCAL ${r.id}`, `${r.area.toFixed(2).replace(".", ",")} m²`];
  if (r.agro) lines.push("AGROPECUARIA");
  const w = Math.min(3.4, (r.x1 - r.x0) * 0.72);
  return textPlate(lines.join("\n"), (r.x0 + r.x1) / 2, 0.07, (r.y0 + r.y1) / 2, w);
}

function textPlate(text: string, x: number, y: number, z: number, width: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.clearRect(0, 0, 512, 256);
  // The plan camera mirrors X; pre-flip the type so it reads correctly.
  g.translate(0, 256);
  g.scale(1, -1);
  g.fillStyle = "#3c342c";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lines = text.split("\n");
  const size = lines.length > 2 ? 54 : 64;
  g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  lines.forEach((line, i) => {
    g.fillText(line, 256, 128 + (i - (lines.length - 1) / 2) * (size + 8));
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.5), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.order = "YXZ";
  mesh.rotation.y = Math.PI;
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.PI;
  mat.side = THREE.DoubleSide;
  mesh.renderOrder = 2;
  return mesh;
}

function buildGuides() {
  const group = new THREE.Group();
  group.name = "guides";
  const marks: Array<[number, string]> = [
    [0, "N+0.00"],
    [-3, "N−3.00"],
    [-6, "N−6.00"],
    [-9, "N−9.00"],
    [4.2, "N+4.20"],
  ];
  for (const [z, label] of marks) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([-2, z, Y1 + 11, X1 + 2, z, Y1 + 11], 3),
    );
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: z < 0 ? "#8c3b2a" : "#2c3a4a" }),
    );
    group.add(line);
    group.add(spriteLabel(label, X1 + 2.4, z, Y1 + 11));
  }
  // Sill ticks at each gate
  for (const key of ["S1", "S2", "S3"] as const) {
    const g = gates[key];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([g.x, g.sill, Y1 + 0.6, g.x, g.sill, Y1 + 6], 3),
    );
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#8c3b2a" })));
    group.add(spriteLabel(`${key}  ${g.sill.toFixed(2)}`, g.x, g.sill + 0.35, Y1 + 6.4));
  }
  return group;
}

function spriteLabel(text: string, x: number, y: number, z: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "rgba(255,252,247,0.88)";
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = "#2c3a4a";
  g.strokeRect(1, 1, 254, 62);
  g.fillStyle = "#1d2430";
  g.font = "600 28px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 34);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map, depthTest: false });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(2.4, 0.6, 1);
  s.renderOrder = 5;
  return s;
}

function skyMesh() {
  const geo = new THREE.SphereGeometry(200, 28, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color("#7eb0df") },
      horizon: { value: new THREE.Color("#e7eef6") },
      ground: { value: new THREE.Color("#c9b79a") },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `
      varying vec3 vP;
      uniform vec3 top; uniform vec3 horizon; uniform vec3 ground;
      void main(){
        float h = normalize(vP).y;
        vec3 c = mix(horizon, top, smoothstep(0.0, 0.62, max(h, 0.0)));
        c = mix(c, ground, smoothstep(0.0, -0.25, h));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/** Meshes that must stay individual (animated water). Called by createParque after buckets. */
export function takePending(): THREE.Object3D[] {
  const list = pendingMeshes.splice(0, pendingMeshes.length);
  return list;
}

// Attach pending meshes inside createParque — patch by wrapping.
const _create = createParque;
export function createScene(): ParqueScene {
  pendingMeshes.length = 0;
  const built = _create();
  for (const m of takePending()) built.scene.add(m);
  return built;
}
