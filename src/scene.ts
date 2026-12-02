import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import geom from "./data/nivel1.geometry.json";
import { D, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, W, entrance, sampleGround } from "./site";
import { makeTextures, type TexSet } from "./textures";

const SLAB = geom.levels.slab;
const SOFFIT = geom.levels.soffit;

export interface ParqueScene {
  scene: THREE.Scene;
  guides: THREE.Group;
  update: (t: number) => void;
}

type Bucket = Map<string, THREE.BufferGeometry[]>;
const pending: THREE.Object3D[] = [];

export function createScene(): ParqueScene {
  pending.length = 0;
  const tex = makeTextures();
  const mats = materials(tex);
  const bucket: Bucket = new Map();
  const put = (name: string, geo: THREE.BufferGeometry) => {
    const list = bucket.get(name);
    if (list) list.push(geo);
    else bucket.set(name, [geo]);
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c5d7ea");
  scene.fog = new THREE.Fog("#d5e2ee", 70, 160);
  scene.add(skyMesh());

  buildStructure(put);
  buildDressing(put);
  buildTerrain(put);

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
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 2, far: 130 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.04;
  sun.target.position.set(W * 0.45, 1.4, D * 0.35);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xd5e2f0, 0.35);
  fill.position.set(18, 16, D + 10);
  scene.add(fill);
  const court = new THREE.PointLight(0xffe1c4, 1.3, 16, 1.6);
  court.position.set(14.2, 3.2, 20.5);
  scene.add(court);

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
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, side: THREE.DoubleSide, ...extra });
  return {
    stucco: std("#f3eee6", 0.86, { map: tex.stucco }),
    tile: std("#e7d3b4", 0.72),
    stone: std("#ffffff", 0.82, { map: tex.stone }),
    brick: std("#ffffff", 0.78, { map: tex.brick }),
    paver: std("#ffffff", 0.84, { map: tex.paver }),
    asphalt: std("#ffffff", 0.92, { map: tex.asphalt, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    concrete: std("#ffffff", 0.86, { map: tex.concrete }),
    roof: std("#e7e2da", 0.88),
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
      thickness: 0.2,
      transparent: true,
      side: THREE.DoubleSide,
    }),
    leaf: std("#3e6844", 0.86),
    leaf2: std("#2f5238", 0.9),
    trunk: std("#6a5038", 0.9),
    soil: std("#8d6b49", 0.95),
    grass: std("#ffffff", 0.95, { map: tex.grass }),
    lamp: std("#1a1a1a", 0.45, { metalness: 0.4 }),
    glow: std("#ffd7ae", 0.4, { emissive: "#ffb068", emissiveIntensity: 1.3 }),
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

/** Vertical prism. Ring is plan [x, y]; world Z = plan y. */
function prism(ring: number[][], y0: number, y1: number) {
  const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
    ? ring.slice(0, -1)
    : ring;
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
  for (let i = 1; i < n - 1; i++) {
    push(pts[0][0], y1, pts[0][1]);
    push(pts[i][0], y1, pts[i][1]);
    push(pts[i + 1][0], y1, pts[i + 1][1]);
    push(pts[0][0], y0, pts[0][1]);
    push(pts[i + 1][0], y0, pts[i + 1][1]);
    push(pts[i][0], y0, pts[i][1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildStructure(put: (n: string, g: THREE.BufferGeometry) => void) {
  for (const ring of geom.walls) put("stucco", prism(ring, 0, SLAB));

  put("stone", box(-0.02, 0.0, -0.02, W + 0.02, 0.03, D + 0.02));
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
      put("wood", box(Math.min(...xs) + 0.5, 0.06, yBack - 1.15, Math.max(...xs) - 0.5, 0.95, yBack - 0.35));
    }
  }

  // Roof over the floor plate, open over the plazoleta.
  // Shape Y is negated so rotateX(-90) maps plan +y onto world +Z.
  const roof = new THREE.Shape();
  roof.moveTo(0, 0);
  roof.lineTo(0, -D);
  roof.lineTo(W, -D);
  roof.lineTo(W, 0);
  roof.closePath();
  const hole = new THREE.Path();
  hole.moveTo(9.6, -14.8);
  hole.lineTo(21.0, -14.8);
  hole.lineTo(21.0, -27.6);
  hole.lineTo(9.6, -27.6);
  hole.closePath();
  roof.holes.push(hole);
  const roofGeo = new THREE.ExtrudeGeometry(roof, { depth: SLAB - SOFFIT, bevelEnabled: false });
  roofGeo.translate(0, 0, SOFFIT);
  roofGeo.rotateX(-Math.PI / 2);
  put("roof", roofGeo);

  // Brick plinth and cornice on the park front and the rear arcade.
  put("brick", box(-0.08, 0, -0.18, W + 0.08, 0.62, 0.02));
  put("brick", box(-0.14, 3.48, -0.22, W + 0.14, SLAB + 0.04, 0.04));
  const rearY = geom.rearBays[0]?.y ?? D - 1.2;
  put("brick", box(-0.05, 0, rearY - 0.02, W + 0.05, 0.55, rearY + 0.2));
  put("brick", box(-0.1, 3.5, rearY - 0.04, W + 0.1, SLAB + 0.02, rearY + 0.22));

  for (const op of geom.parkOpenings) {
    const z1 = op.kind === "entry" ? 3.45 : 3.15;
    if (op.kind === "entry") {
      archRing(put, (op.x0 + op.x1) / 2, op.width, z1, -0.16, -1);
      doorLeaves(put, (op.x0 + op.x1) / 2, op.width, -0.08);
    } else {
      put("glass", box(op.x0 + 0.06, 0.08, -0.04, op.x1 - 0.06, z1, 0.02));
      put("metal", box(op.x0, 0.05, -0.07, op.x0 + 0.06, z1, 0.04));
      put("metal", box(op.x1 - 0.06, 0.05, -0.07, op.x1, z1, 0.04));
      put("metal", box(op.x0, z1 - 0.06, -0.07, op.x1, z1, 0.04));
    }
  }

  for (const bay of geom.rearBays) {
    const y = bay.y;
    const cx = (bay.x0 + bay.x1) / 2;
    const width = bay.x1 - bay.x0;
    if (bay.kind === "arch") {
      archRing(put, cx, width, 3.55, y + 0.16, 1);
      put("glass", box(bay.x0 + 0.08, 0.08, y + 0.02, bay.x1 - 0.08, 3.15, y + 0.08));
    } else {
      put("metal", box(bay.x0, 0.05, y - 0.02, bay.x0 + 0.06, 2.7, y + 0.08));
      put("metal", box(bay.x1 - 0.06, 0.05, y - 0.02, bay.x1, 2.7, y + 0.08));
      put("woodDark", box(bay.x0 + 0.08, 0.02, y + 0.02, bay.x1 - 0.08, 2.55, y + 0.1));
    }
  }

  // Retaining wall the rear street cuts open, with the three rolling doors.
  const wallY0 = D - 0.05;
  const wallY1 = D + 0.22;
  const cuts = [...geom.gates].sort((a, b) => a.x0 - b.x0);
  let cursor = 0;
  for (const g of cuts) {
    put("concrete", box(cursor, -9.45, wallY0, g.x0, 0.08, wallY1));
    put("concrete", box(g.x0 - 0.08, g.head, wallY0, g.x1 + 0.08, 0.08, wallY1));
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
      geo.setIndex([0, 2, 1, 0, 3, 2]);
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      geo.computeVertexNormals();
      put("concrete", geo);
      put("dark", box(g.x0 + 0.15, g.sill - 1.5, wallY0 - 4.8, g.x1 - 0.15, g.head - 0.1, wallY0 - 4.6));
    }
    cursor = g.x1;
  }
  put("concrete", box(cursor, -9.45, wallY0, W, 0.08, wallY1));

  buildStair(put);
}

function archRing(
  put: (n: string, g: THREE.BufferGeometry) => void,
  cx: number,
  width: number,
  crown: number,
  z: number,
  facing: number,
) {
  const r = width / 2;
  const R = r + 0.16;
  const spring = crown - r;
  const shape = new THREE.Shape();
  shape.moveTo(-R, 0.02);
  shape.lineTo(-R, spring);
  shape.absarc(0, spring, R, Math.PI, 0, true);
  shape.lineTo(R, 0.02);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(r, 0.02);
  hole.lineTo(r, spring);
  hole.absarc(0, spring, r, 0, Math.PI, false);
  hole.lineTo(-r, 0.02);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 14 });
  geo.translate(cx, 0, 0);
  geo.rotateY(facing > 0 ? 0 : Math.PI);
  geo.translate(0, 0, z);
  put("brick", geo);
}

function doorLeaves(put: (n: string, g: THREE.BufferGeometry) => void, cx: number, width: number, z: number) {
  const leaf = width * 0.36;
  for (const side of [-1, 1]) {
    const geo = box(0, 0.02, -0.03, leaf, 2.55, 0.04);
    geo.rotateY(side * 0.45);
    geo.translate(cx + side * width * 0.16, 0, z);
    put("woodDark", geo);
  }
}

function buildStair(put: (n: string, g: THREE.BufferGeometry) => void) {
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

function buildDressing(put: (n: string, g: THREE.BufferGeometry) => void) {
  const fx = 14.2;
  const fz = 20.6;
  put("stone", box(fx - 1.35, 0.06, fz - 1.35, fx + 1.35, 0.38, fz + 1.35));
  const rim = new THREE.TorusGeometry(1.15, 0.1, 10, 28);
  rim.rotateX(Math.PI / 2);
  rim.translate(fx, 0.46, fz);
  put("stone", rim);
  const water = new THREE.CircleGeometry(1.05, 28);
  water.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(
    water,
    new THREE.MeshPhysicalMaterial({
      color: "#6ea8b2",
      roughness: 0.08,
      transmission: 0.55,
      thickness: 0.2,
      transparent: true,
      side: THREE.DoubleSide,
    }),
  );
  waterMesh.name = "water";
  waterMesh.position.set(fx, 0.4, fz);
  pending.push(waterMesh);
  const jet = new THREE.CylinderGeometry(0.045, 0.07, 0.85, 8);
  jet.translate(0, 0.42, 0);
  const jetMesh = new THREE.Mesh(
    jet,
    new THREE.MeshPhysicalMaterial({ color: "#d5eef2", transparent: true, opacity: 0.55, roughness: 0.15 }),
  );
  jetMesh.name = "jet";
  jetMesh.position.set(fx, 0.4, fz);
  pending.push(jetMesh);

  for (const [tx, tz] of [
    [fx - 3.2, fz - 0.2],
    [fx + 3.3, fz + 0.4],
    [fx + 0.2, fz + 3.1],
    [fx - 0.3, fz - 3.1],
  ] as Array<[number, number]>) {
    put("wood", box(tx - 0.42, 0.74, tz - 0.42, tx + 0.42, 0.78, tz + 0.42));
    chair(put, tx - 0.9, tz);
    chair(put, tx + 0.9, tz);
  }
  planter(put, 10.2, 18.4, 0.7);
  planter(put, 18.4, 17.6, 0.6);
  tree(put, 16.4, 23.6, 0.18, 3.6);

  // Elevator doors, south of the core label.
  put("metal", box(15.55, 0.05, 27.55, 16.45, 2.2, 27.68));
  put("metal", box(16.7, 0.05, 27.55, 17.6, 2.2, 27.68));

  // Park plaza
  put("paver", box(-8, -0.04, -18, W + 8, 0.02, -0.02));
  put("asphalt", box(-10, -0.07, -26, W + 10, -0.02, -17.8));
  put("paver", box(W + 0.3, -0.02, -2, W + 2.8, 0.03, D + 1));
  put("asphalt", box(W + 2.8, -0.05, -6, W + 10, 0.0, D + 3));
  put("paver", box(-2.6, -0.9, 8, -0.15, -0.84, D - 1));
  put("asphalt", box(-11, -0.92, 8, -2.6, -0.86, D));

  for (const x of [2.4, 7.2, 22.4, 26.2]) planter(put, x, -1.25, 0.42);
  planter(put, 15.4, -1.15, 0.38);
  planter(put, 19.6, -1.15, 0.38);
  for (const [x, z] of [
    [4.5, -6.2],
    [9.2, -7.4],
    [20.5, -6.5],
    [24.8, -8.0],
  ] as Array<[number, number]>) {
    umbrella(put, x, z);
    put("wood", box(x - 0.45, 0.72, z - 0.45, x + 0.45, 0.76, z + 0.45));
  }
  for (const x of [1.3, 15.2, 20.2, 26.6]) lantern(put, x, 2.15, -0.12);
  tree(put, -3.5, -9, 0.18, 4.4);
  tree(put, W + 4, -10, 0.16, 4);
  tree(put, -4, 16, 0.16, 4.6);
  tree(put, W + 5, 18, 0.16, 4.4);
  tree(put, 6, D + 16, 0.18, 5);
  tree(put, 22, D + 15, 0.16, 4.6);

  const s1 = geom.gates.find((g) => g.id === "S1");
  if (s1) car(put, s1.mid + 1.5, D + 8, sampleGround(s1.mid, D + 8) + 0.15);
  car(put, 18, -20, 0.15);

  for (const x of [4, W - 4]) {
    put("lamp", box(x - 0.06, 0.02, -9.2, x + 0.06, 3.3, -9.08));
    put("lamp", box(x - 0.28, 3.15, -9.45, x + 0.28, 3.28, -8.9));
    put("glow", box(x - 0.2, 3.02, -9.38, x + 0.2, 3.15, -8.98));
  }
}

function chair(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number) {
  put("woodDark", box(x - 0.18, 0.46, z - 0.18, x + 0.18, 0.5, z + 0.18));
  put("woodDark", box(x - 0.18, 0.5, z - 0.18, x + 0.18, 0.92, z - 0.14));
}

function planter(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number, s: number) {
  put("pot", box(x - s, 0.05, z - s, x + s, 0.48, z + s));
  put("soil", box(x - s + 0.08, 0.48, z - s + 0.08, x + s - 0.08, 0.55, z + s - 0.08));
  const a = new THREE.IcosahedronGeometry(s * 0.85, 1);
  a.translate(x, 0.9, z);
  put("leaf", a);
}

function tree(put: (n: string, g: THREE.BufferGeometry) => void, x: number, z: number, r: number, h: number) {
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
}

function buildTerrain(put: (n: string, g: THREE.BufferGeometry) => void) {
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
    group.add(textPlate(lines.join("\n"), room.label[0], 0.08, room.label[1], 2.8));
  }
  group.add(textPlate("PLAZOLETA", 14.3, 0.08, 18.2, 3.2));
  return group;
}

function textPlate(text: string, x: number, y: number, z: number, width: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.clearRect(0, 0, 512, 256);
  g.translate(0, 256);
  g.scale(1, -1);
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
  mesh.rotation.order = "YXZ";
  mesh.rotation.y = Math.PI;
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.PI;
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
