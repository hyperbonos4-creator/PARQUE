import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import geom from "./data/nivel1.geometry.json";
import { ARRIVAL, D, REAR_STREET_PTS, STAIR_RISER, STAIR_STEPS, STAIR_TREAD, W, sampleGround, sideStair, streetZ } from "./site";
import { APRON_Y0, APRON_Y1, REAR_GATES, apronWings, apronZ, gateFaceZ } from "./rear";
import { BENCHES, CHAIRS, CORE_STRIPS, COURT, DECK, FIELD, FOUNTAIN, INLAY, PASSAGE, PLANTERS, PORCELAIN, SQUARE_TABLE, STAIRS, TABLES, TABLE_STYLES, TECH_RACKS, TECH_ROOM, UMBRELLAS, VOID } from "./plaza";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import audit from "./data/nivel1.audit.json";
import { doorOnFront, SHOP_DOORS, SHOP_DOOR_HEAD, SHOP_DOOR_SILL, VITRINA_BOTTOM_RAIL, VITRINA_GLASS_BOTTOM, type ShopDoor } from "./shopDoors";
import { inDoorBlock, inToiletBlock, isChuteLeaf, wallPieces } from "./walls.ts";
import { BLOCK_LEAF, DOORS, LEAF_TO_DOOR, type DoorLeaf } from "./doors.ts";
import { ANDEN_X0, ANDEN_X1, ANDEN_Y, ENTRY, DOOR_SHIFT, FACADE_X1, FLOOR_MATERIAL, P0, P1, RAMP, RAMP_MATERIAL, RECESS_WALL_INTO, RECESS_WALL_Y1, SIDEWALK_PTS, STEP_RISER, STREET_DROP, STREET_Y, rampSlopeAt, rampVertices, rampVisualZ, rampZ, recessWallBottom, sidewalkZ } from "./front.ts";
import { GARDEN_MATERIAL_NAMES, benchStrip, gardenBed, gardenMaterials, jasmineHang, setSwayTime } from "./garden.ts";
import { makePBR, makeTextures, type PBR, type PBRSet, type TexSet } from "./textures";
import { LIFT_FRONT_Y0, RISER as STAIR_R, STAIR_CORES } from "./vertical.ts";
import { stairEye, stairRails, buildParking, PARK_GATES, PARK_HINGES, PARK_LEVEL_GROUPS, PARK_SHADOWLESS, PARK_TILE, parkingMaterials } from "./parkingScene.ts";
import { PARKING_LEAF_TO_DOOR } from "./parking.ts";

const SLAB = geom.levels.slab;
const SOFFIT = geom.levels.soffit;
/** Height of the toilet cubicle partitions (SketchUp piso 1: 3.00 m). */
const TOILET_WALL = 3.0;

/** Park front heights, read off the FACHADA FRONTAL vectors (sheet AR_06), see audit JSON. */
const EL = audit.elevationAR06;
const PARK = {
  storeHead: EL.vitrinaHead, // 3.503: head of the vitrinas = underside of the band
  glassTop: EL.vitrinaGlassTop,
  glassBottom: EL.vitrinaBottom,
  transom: EL.transom as [number, number],
  windowSpring: EL.windowSpring,
  entrySpring: EL.windowSpring, // the entry arch springs at the same line (2.302)
  wainscot: EL.pierWainscot, // 1.001 on every pier
  band0: EL.bandBottom,
  band1: EL.bandTop,
  lantern: EL.lanternBracket,
  sill: 0.45, // unused by the front since the audit (vitrinas reach the floor on AR_06)
};

export interface ParqueScene {
  scene: THREE.Scene;
  guides: THREE.Group;
  /** `doors`: swing amount 0..1 per door id (see doors.ts). */
  update: (t: number, doors?: Record<string, number>) => void;
  setShadows: (on: boolean) => void;
  /** Planar reflection overlay of the porcelain floor (main.ts toggles/resizes it). */
  reflector: Reflector;
  /** Basement groups (S1, S2, S3 and S1c = underside of the N1 plate), for cutaways. */
  levels: Record<string, THREE.Group>;
}

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Bucket = Map<string, THREE.BufferGeometry[]>;
const pending: THREE.Object3D[] = [];

/** Texture tile size in metres per material (world-space box UVs). */
const TILE: Record<string, number | [number, number]> = {
  // Real-world tile sizes of the generated textures (docs/materiales.json).
  stucco: 2.0,
  brick: [1.008, 0.576],
  brickRing: [0.252, 0.576],
  zocalo: [1.0, 0.5],
  // Commercial porcelain, 2.4 m repeat = 3 x 3 tiles of 80 cm (referencia Andrea, 3-dic-2026).
  plaza: 2.4,
  borde: 2.4,
  sage: 2.4,
  castConcrete: 2.4,
  creamConcrete: 2.4,
  walnut: 0.9,
  grate: 0.32,
  paver: 1.6,
  adoquin: 1.6,
  stone: 1.8,
  andenTile: 1.6,
  asphalt: 4,
  concrete: 2.4,
  vado: 2.4,
  wood: 1.2,
  shutter: 2.2,
  grass: 5,
  ...PARK_TILE,
};

const SHADOWLESS = new Set(["ceramic", "mirror", "wash", "halo", "plaza", "borde", "grate", "glass", "foliage", "foliageFlower", "frond", "water", "leaf", "leaf2", "grass", "paver", "adoquin", "asphalt", "lineWhite", "andenTile", "glow", "sign", "ledGreen", "ledAmber", "sage", ...GARDEN_MATERIAL_NAMES, "stem", ...PARK_SHADOWLESS]);

export function createScene(): ParqueScene {
  pending.length = 0;
  const tex = makeTextures();
  const pbrSet = makePBR();
  const mats = { ...materials(tex, pbrSet), ...parkingMaterials(pbrSet.concreto) };
  const bucket: Bucket = new Map();
  const put: Put = (name, geo) => {
    const list = bucket.get(name);
    if (list) list.push(geo);
    else bucket.set(name, [geo]);
  };

  const scene = new THREE.Scene();
  // Background + environment: generated warm late-afternoon sky (scripts/make-sky.py), set in main.ts.
  scene.background = new THREE.Color("#d9c6bd");
  scene.fog = new THREE.Fog("#e2cfc4", 90, 230);

  buildStructure(put);
  buildParkFront(put);
  buildRearFront(put);
  buildDressing(put);
  buildPlazuela(put);
  pending.push(...platesForRooms());
  buildTerrain(put);
  // Sótanos S1–S3 (src/parkingScene.ts): one group per level, see ParqueScene.levels.
  const parkPending: Array<[string, THREE.Object3D]> = [];
  buildParking(put, { box, fireLeaf, techLeaf, exitSign, techSign, textSign }, { x0: ENTRY.x0, x1: ENTRY.x1, y1: RAMP.y1, bottom: RAMP_FILL_BOTTOM }, parkPending);
  const levels: Record<string, THREE.Group> = {};
  for (const id of PARK_LEVEL_GROUPS) {
    const g = new THREE.Group();
    g.name = `level-${id}`;
    levels[id] = g;
  }
  for (const [id, obj] of parkPending) levels[id].add(obj);

  const roofs: THREE.Mesh[] = [];
  const leaves: THREE.Mesh[] = [];
  const gates: THREE.Mesh[] = [];
  const casters: THREE.Mesh[] = [];
  for (const [name, geos] of bucket) {
    const [part0, matName] = name.includes(":") ? name.split(":") : [name, name];
    const at = part0.indexOf("@");
    const level = at > 0 ? part0.slice(0, at) : null;
    const part = at > 0 ? part0.slice(at + 1) : part0;
    const cleaned = geos.map((g) => sanitize(g, TILE[matName] ?? 0));
    const merged = cleaned.length === 1 ? cleaned[0] : mergeGeometries(cleaned, false);
    const mesh = new THREE.Mesh(merged ?? cleaned[0], mats[matName]);
    mesh.name = name;
    const hinge = level ? PARK_HINGES[part] : DOOR_HINGES[part];
    if (hinge) {
      mesh.position.set(hinge[0], level ? (hinge[5] ?? 0) : 0, hinge[1]);
      mesh.userData.leafSign = hinge[2];
      mesh.userData.baseYaw = hinge[4] ?? 0;
      mesh.userData.doorId = level ? PARKING_LEAF_TO_DOOR[part] : LEAF_TO_DOOR[part];
      leaves.push(mesh);
    }
    const gate = level ? PARK_GATES[part] : undefined;
    if (gate) {
      // rolling gate: slides up into the slab; everything above the ceiling is clipped away
      // (world y is plan height: the mirrored world group only flips z)
      const m = (mats[matName] as THREE.MeshStandardMaterial).clone();
      m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), gate.top)];
      m.clipShadows = true;
      mesh.material = m;
      mesh.userData.doorId = PARKING_LEAF_TO_DOOR[part];
      mesh.userData.gateLift = gate.lift;
      gates.push(mesh);
    }
    mesh.castShadow = !SHADOWLESS.has(matName);
    mesh.receiveShadow = name !== "glow" && name !== "wash" && name !== "halo";
    if (mesh.castShadow) casters.push(mesh);
    if (name === "roof") {
      mesh.userData.roof = true;
      roofs.push(mesh);
    }
    const parent = level ? levels[level] : scene;
    parent.add(mesh);
    if (!merged) for (const extra of cleaned.slice(1)) parent.add(new THREE.Mesh(extra, mats[matName]));
  }
  for (const id of PARK_LEVEL_GROUPS) scene.add(levels[id]);
  scene.userData.roofs = roofs;
  for (const obj of pending) scene.add(obj);

  const labels = buildLabels();
  labels.name = "labels";
  scene.add(labels);
  const guides = buildGuides();
  guides.visible = false;
  scene.add(guides);

  // Lighting mood of the renders: low warm sun from the park side, soft lilac sky fill,
  // warm bounce from the ground; lanterns and downlights add the warm glows.
  scene.add(new THREE.HemisphereLight(0xc9d0e6, 0xb08f7c, 0.6));
  const sun = new THREE.DirectionalLight(0xffd0b4, 2.3);
  sun.position.set(W * 0.45 - 30, 17, D * 0.35 - 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 2, far: 130 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  sun.target.position.set(W * 0.45, 1.4, D * 0.35);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xf2d6c8, 0.45);
  fill.position.set(W + 30, 12, -25);
  scene.add(fill);

  // Plan coordinates are a math frame (x right, y up on the sheet). Everything above is
  // built with world z = plan y, which is a mirror image in three's right-handed frame,
  // so the whole site sits in one group with z mirrored: world z = -plan y.
  // three.js flips the face winding for negative-determinant objects automatically.
  const world = new THREE.Group();
  world.name = "world";
  world.scale.z = -1;
  for (const child of [...scene.children]) world.add(child);
  scene.add(world);
  const reflector = makeFloorReflector();
  scene.add(reflector);

  let shader: { uniforms: { uTime: { value: number } } } | null = null;
  return {
    scene,
    guides,
    reflector,
    levels,
    setShadows(on: boolean) {
      sun.castShadow = on;
      for (const m of casters) m.castShadow = on;
    },
    update(t: number, doors: Record<string, number> = {}) {
      setSwayTime(t);
      // Every door of the building (one system, doors.ts): each leaf swings up to 90°.
      for (const m of leaves) {
        const amt = doors[m.userData.doorId] ?? 0;
        m.rotation.y = (m.userData.baseYaw ?? 0) - m.userData.leafSign * amt * (Math.PI / 2);
      }
      for (const m of gates) {
        const amt = doors[m.userData.doorId] ?? 1;
        m.position.y = amt * m.userData.gateLift;
      }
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
  // `tint` warms the cool lilac sky fill so the cream reads warm in the shade too.
  const porcelain = (set: PBR, tint = "#ffeedb") =>
    new THREE.MeshPhysicalMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: set.roughnessMap ?? null,
      roughness: 1,
      metalness: 0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.7,
    });
  const concreteMap = (color: string, rough: number) =>
    std(color, rough, { map: P.concreto.map, normalMap: P.concreto.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) });
  // Light finishes: the concrete albedo is mid-grey, so the tint goes above 1 to lift it.
  const lift = (m: THREE.MeshStandardMaterial, r: number, g: number, b: number) => {
    m.color.setRGB(r, g, b);
    return m;
  };
  return {
    // Revoque pintado rosa palo, ladrillo tolete, zócalo rústico: render-fachada-parque-n1 / render-posterior.
    stucco: pbr(P.estuco, 0.9, 0.5),
    tile: std("#e7d3b4", 0.72),
    stone: std("#ffffff", 0.82, { map: tex.stone }),
    andenTile: pbr(P.anden, 0.9, 0.8),
    brick: pbr(P.ladrillo, 0.85, 1.1),
    brickRing: pbr(P.sardinel, 0.85, 1.1),
    // Individual voussoir / quoin bricks: same sardinel set, per-brick tint in vertex colours.
    voussoir: (() => {
      const m = pbr(P.sardinel, 0.85, 1.1);
      m.vertexColors = true;
      return m;
    })(),
    mortar: std("#d6cab6", 0.95),
    zocalo: pbr(P.zocalo, 0.9, 1.3),
    paver: pbr(P.anden, 0.9, 0.8),
    // Adoquín de concreto gris del parque (foto real WhatsApp 1.40.56).
    adoquin: pbr(P.adoquin, 0.9, 1.0),
    asphalt: pbr(P.asfalto, 0.92, 0.8),
    concrete: pbr(P.concreto, 0.88, 0.7),
    vado: pbr(P.concreto, 0.92, 0.9), // broom-finished driveway concrete (t52)
    roof: std("#e7e2da", 0.88),
    slabEdge: std("#efe9e3", 0.85),
    wood: std("#ffffff", 0.62, { map: tex.wood }),
    woodDark: std("#5a3826", 0.55),
    // Carpintería bronce (parque) y negra (posterior), hierro de faroles: renders.
    frame: std("#3d302b", 0.42, { metalness: 0.5 }),
    frameBlack: std("#2a2725", 0.5, { metalness: 0.4 }),
    metal: std("#2c2c2c", 0.4, { metalness: 0.65 }),
    // Painted graphite fire-door leaf (satin metallic) and brushed stainless (chutes).
    steelFire: std("#3a3e44", 0.34, { metalness: 0.82 }),
    steelBrush: std("#d8dce0", 0.3, { map: brushedSteelTex(), metalness: 0.72 }),
    railRed: std("#b3261e", 0.42, { metalness: 0.35 }),
    shutter: std("#ffffff", 0.48, { map: tex.shutter, metalness: 0.35 }),
    sign: std("#2a2420", 0.6),
    // Clear, reflective shop glass: the interior reads through, the sky reflects on top.
    glass: new THREE.MeshStandardMaterial({
      color: "#b8c2c4",
      roughness: 0.04,
      metalness: 0.2,
      envMapIntensity: 0.8,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    leaf: std("#3e6844", 0.86),
    // Alpha-card foliage (shrubs, flowering shrubs, areca fronds) like the renders' plants.
    foliage: std("#ffffff", 0.8, { map: foliageTex("shrub"), alphaTest: 0.5, side: THREE.DoubleSide }),
    foliageFlower: std("#ffffff", 0.8, { map: foliageTex("flower"), alphaTest: 0.5, side: THREE.DoubleSide }),
    frond: std("#ffffff", 0.75, { map: foliageTex("frond"), alphaTest: 0.5, side: THREE.DoubleSide }),
    leaf2: std("#2f5238", 0.9),
    trunk: std("#6a5038", 0.9),
    soil: std("#5d4532", 0.95),
    // The renders sit the building on a plain warm-grey ground, not lawn.
    grass: std("#b9a79b", 0.95),
    lamp: std("#1d1b19", 0.45, { metalness: 0.6 }),
    matera: std("#d9cfc2", 0.8),
    glow: std("#ffd7ae", 0.4, { emissive: "#ffb068", emissiveIntensity: 1.3 }),
    dark: std("#1c1e22", 0.9),
    lineWhite: std("#e9e6df", 0.7),
    // Commercial polished porcelain floor (referencia Andrea 3-dic-2026): cream field, darker
    // beige border strips, sage inlay. Low roughness map + clear coat; the planar reflection of
    // the Reflector overlay (see makeFloorReflector) sits on top of it.
    plaza: porcelain(P.porcelano),
    borde: porcelain(P.porcelanoBorde),
    sage: porcelain(P.porcelanoSalvia, "#fff3c6"),
    grate: std("#ffffff", 0.35, { map: grateTex(), metalness: 0.7 }),
    // Painted light: additive warm cards for downlight washes and lantern halos.
    wash: glowCard("wash"),
    halo: glowCard("halo"),
    pot: std("#8d4e34", 0.8),
    // Toilets: vitreous china, light ceramic floor/wainscot (finishes not specified: assumed).
    porcelain: std("#f4f2ee", 0.18, { metalness: 0.0 }),
    ceramic: std("#e4e0d8", 0.35),
    mirror: std("#d9dde0", 0.04, { metalness: 1.0 }),
    chrome: std("#c9ccce", 0.15, { metalness: 1.0 }),
    water2: std("#b9ccd0", 0.05),
    stainless: std("#b7b9ba", 0.32, { metalness: 0.9 }),
    // Plazuela furniture of the architect's references (Andrea 3-dic-2026).
    castConcrete: lift(concreteMap("#ffffff", 0.84), 1.3, 1.31, 1.27), // light grey cast concrete (photo 2)
    creamConcrete: lift(concreteMap("#ffffff", 0.7), 1.55, 1.45, 1.25), // cream cylindrical pedestal and top (photo 3)
    walnut: std("#ffffff", 0.5, { map: walnutTex() }), // walnut table top (photo 4)
    oak: std("#f6ead8", 0.52, { map: oakTex() }), // oiled oak slats (photo 2)
    rattan: std("#d9b27a", 0.62), // natural rattan / wicker (photos 3 and 4)
    cushion: std("#f1e9d8", 0.92),
    canopy: std("#f0e7d2", 0.88, { side: THREE.DoubleSide }), // cream canvas umbrella (photo 3)
    poleCream: std("#e9e1d1", 0.45, { metalness: 0.25 }),
    ...gardenMaterials(),
    // Cuarto técnico (client 3-dic-2026): epoxy floor, rack cabinets, indicator LEDs, cables.
    epoxy: std("#6f757c", 0.28, { metalness: 0.08 }),
    rackBlack: std("#1b1d21", 0.48, { metalness: 0.45 }),
    panelGray: std("#8b9198", 0.38, { metalness: 0.55 }),
    lacquer: std("#f0ebe0", 0.34), // warm-white lacquer jambs
    oakDoor: std("#fdf6ea", 0.42, { map: oakTex() }), // light oak veneer door leaf
    hpl: std("#e6dccb", 0.4), // HPL / phenolic panel, light oak tone
    ledRed: std("#7a3a34", 0.5, { emissive: "#3a0a08", emissiveIntensity: 0.25 }), // "ocupado" window, unlit while the cabin is free
    ledGreen: std("#3cff7a", 0.35, { emissive: "#22ff66", emissiveIntensity: 1.1 }),
    ledAmber: std("#ffb03a", 0.35, { emissive: "#ff9900", emissiveIntensity: 0.9 }),
    cableOrange: std("#e06a1a", 0.55),
    cableBlue: std("#2a5fa8", 0.55),
    cableYellow: std("#d7b53a", 0.55),
  };
}

function grateTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "#a9aaa8";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#1a1a19";
  for (let y = 4; y < 128; y += 16) for (let x = 4; x < 128; x += 16) g.fillRect(x, y, 9, 9);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function brushedSteelTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "#c8ccd0";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    g.strokeStyle = `rgba(40,44,48,${0.04 + (y % 7) * 0.01})`;
    g.beginPath();
    g.moveTo(0, y + 0.3);
    g.lineTo(256, y - 0.3);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.repeat.set(2, 2);
  return map;
}

function glowCard(kind: "wash" | "halo") {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  const img = g.createImageData(128, 256);
  for (let j = 0; j < 256; j++) {
    for (let i = 0; i < 128; i++) {
      const u = (i + 0.5) / 128 - 0.5;
      const v = (j + 0.5) / 256; // 0 top
      let a: number;
      if (kind === "wash") {
        // scallop: bright just under the light, widening cone, fading down
        const half = 0.08 + 0.34 * Math.sqrt(v);
        const across = Math.max(0, 1 - Math.pow(Math.abs(u) / half, 2));
        a = across * Math.pow(1 - v, 1.6) * Math.min(1, v * 14);
      } else {
        const r = Math.hypot(u, (v - 0.5) / 2) * 2;
        a = Math.pow(Math.max(0, 1 - r), 2.2);
      }
      const k = (j * 128 + i) * 4;
      img.data[k] = 255;
      img.data[k + 1] = 200;
      img.data[k + 2] = 140;
      img.data[k + 3] = Math.round(255 * a);
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: kind === "wash" ? 0.55 : 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
}

/** Walnut table top: dark brown, long grain along u (photo 4, referencia Andrea 3-dic-2026). */
function walnutTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#86593a";
    g.fillRect(0, 0, W, H);
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < H; y += 1) {
      const v = 0.5 + 0.5 * Math.sin(y * 0.21 + Math.sin(y * 0.047) * 3.0);
      g.fillStyle = `rgba(${40 + 20 * v},${22 + 12 * v},${12 + 8 * v},${0.12 + 0.22 * rnd()})`;
      g.fillRect(0, y, W, 1);
    }
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(30,16,8,${0.1 + 0.25 * rnd()})`;
      g.lineWidth = 0.6 + rnd() * 1.4;
      const y = rnd() * H;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 8, W * 0.6, y + (rnd() - 0.5) * 8, W, y + (rnd() - 0.5) * 3);
      g.stroke();
    }
  }, 256, 256);
}

/** Oiled oak: honey colour, long grain along u (slat UVs are set by hand, see slat()). */
function oakTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#dcc08e";
    g.fillRect(0, 0, W, H);
    let s = 5;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < H; y++) {
      g.fillStyle = `rgba(${190 + 30 * rnd()},${150 + 30 * rnd()},${96 + 24 * rnd()},${0.1 + 0.2 * rnd()})`;
      g.fillRect(0, y, W, 1);
    }
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(138,96,52,${0.08 + 0.22 * rnd()})`;
      g.lineWidth = 0.5 + rnd();
      const y = rnd() * H;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 5, W * 0.7, y + (rnd() - 0.5) * 5, W, y + (rnd() - 0.5) * 2);
      g.stroke();
    }
  }, 256, 256);
}

/** Painted alpha cards for the plants (no image assets needed). */
function foliageTex(kind: "shrub" | "flower" | "frond") {
  const c = document.createElement("canvas");
  const frond = kind === "frond";
  c.width = frond ? 128 : 256;
  c.height = frond ? 512 : 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  let s = kind === "flower" ? 7 : 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const greens = ["#2c4a28", "#3a5a2f", "#4a6a36", "#243f22", "#56763f", "#33532c"];
  if (frond) {
    // areca frond: thin midrib, long narrow leaflets angled to the tip (tip at the top)
    g.strokeStyle = "#5c7a35";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(64, 512);
    g.lineTo(64, 6);
    g.stroke();
    for (let y = 500; y > 20; y -= 11) {
      const len = 58 * Math.sin(((512 - y) / 512) * Math.PI * 0.95 + 0.15);
      for (const side of [-1, 1]) {
        g.fillStyle = greens[Math.floor(rnd() * greens.length)];
        g.save();
        g.translate(64, y);
        g.rotate(side * (1.05 - 0.25 * rnd()));
        g.beginPath();
        g.ellipse(0, -len / 2, 3.2, len / 2, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
  } else {
    // shrub: a dome of small leaves, denser and darker inside, flowers on top
    for (let i = 0; i < 900; i++) {
      const a = rnd() * Math.PI;
      const rr = Math.sqrt(rnd());
      const x = 128 + Math.cos(a) * rr * 120 * (rnd() < 0.5 ? -1 : 1);
      const y = 250 - Math.sin(a) * rr * 235;
      const shade = 0.6 + 0.4 * (1 - y / 256);
      g.fillStyle = greens[Math.floor(rnd() * greens.length)];
      g.globalAlpha = 1;
      g.filter = `brightness(${(0.75 + shade * 0.45).toFixed(2)})`;
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * Math.PI * 2);
      g.beginPath();
      g.ellipse(0, 0, 3 + rnd() * 3, 8 + rnd() * 7, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.filter = "none";
    if (kind === "flower") {
      const cols = ["#f2a6b8", "#f7f1ec", "#e56b8a", "#f4c1cc"];
      for (let i = 0; i < 140; i++) {
        const a = rnd() * Math.PI;
        const rr = Math.sqrt(rnd()) * 0.95;
        const x = 128 + Math.cos(a) * rr * 112 * (rnd() < 0.5 ? -1 : 1);
        const y = 245 - Math.sin(a) * rr * 222;
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.beginPath();
        g.arc(x, y, 2.5 + rnd() * 2.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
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
    if (!geo.userData.keepColor) g.deleteAttribute("color");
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
/**
 * N1 floor plate with the entrance ramp cut out: the ramp climbs from the andén to N+0.00 through the
 * arch and the vestibule (to RAMP.y1), so there is no slab under it. The DWG ring is otherwise untouched.
 */
const SLAB_RING: number[][] = (() => {
  const out: number[][] = [];
  for (const p of geom.slab as number[][]) {
    out.push(p);
    if (p[0] === 25.85 && p[1] === 0.0) out.push([ENTRY.x1, 0.0], [ENTRY.x1, RAMP.y1], [ENTRY.x0, RAMP.y1], [ENTRY.x0, 0.0]);
  }
  // Rear side stair (video-t40): no slab over its 1.00 m cut, which is below N+0.00. The plate
  // stops at the top riser and at the back of the cut; the east end wall closes the corner.
  const i0 = out.findIndex((p) => p[0] === 19.473 && p[1] === 44.724);
  const i1 = out.findIndex((p) => p[0] === 26.202 && p[1] === 41.583);
  if (i0 >= 0 && i1 > i0) {
    const [ax, ay] = out[i0];
    const [bx, by] = out[i0 + 1];
    const yl = ay + ((by - ay) * (sideStair.xTop - ax)) / (bx - ax);
    out.splice(i0 + 1, i1 - i0 - 1, [sideStair.xTop, yl], [sideStair.xTop, sideStair.y0], [26.25, sideStair.y0]);
  }
  return out;
})();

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

/** Deterministic PRNG (mulberry32) so the brick pattern is the same on every load. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Width of the toothing of the jamb quoins past the ring (alternate courses). */
const QUOIN_TOOTH = 0.045;
const BRICK_COURSE = 0.065; // tolete on edge: 6.5 cm face
const JOINT = 0.009; // mortar joint at the intrados / between courses

/**
 * Real voussoir arch: every brick of the ring is its own prism laid radially (a sardinel),
 * the joints are radial lines through the arch centre (wedge joints, constant 9 mm at the
 * intrados, wider at the extrados), constant ring width, odd count with a key brick at the
 * crown. The jambs carry on as quoins: horizontal courses of the same brick, alternate
 * courses toothed 4.5 cm into the stucco. Bricks stand 1–2 cm proud of the wall face over a
 * recessed mortar bed, each with its own UV row of the sardinel texture (one whole brick, no
 * painted joint) and a subtle per-brick tint.
 *   zWall: depth of the wall face (bricks start here), zFace: brick face (proud of the wall).
 */
function brickRing(put: Put, x0: number, x1: number, spring: number, ring: number, zWall: number, zFace: number, base = 0.02) {
  const r = (x1 - x0) / 2;
  const R = r + ring;
  const cx = (x0 + x1) / 2;
  const out = Math.sign(zFace - zWall) || -1;
  const rand = rng(Math.round(cx * 1000) ^ Math.round(spring * 977));
  // mortar bed: the whole surround (incl. teeth), 6 mm behind the brick faces
  const zMortar = zFace - out * 0.006;
  put("mortar", extrudeZ(archSurround(x0, x1, spring, ring, base), Math.min(zWall, zMortar), Math.max(zWall, zMortar), 32));
  const pos: number[] = [];
  const uvs: number[] = [];
  const col: number[] = [];
  const zMid = (zWall + zFace) / 2;
  // one prism from a 2D quad (ccw or cw) between zWall and the brick face
  const brick = (q: Array<[number, number]>, uLen: number) => {
    const row = Math.floor(rand() * 8);
    const proud = (rand() - 0.5) * 0.004; // ±2 mm face irregularity
    const zf = zFace + out * proud;
    const k = 0.9 + rand() * 0.18;
    const warm = (rand() - 0.5) * 0.08;
    const c = [k * (1 + warm), k, k * (1 - warm)];
    // texture: row `row` of the 8 bricks of sardinel_albedo, inset past its painted joints
    const v0 = 1 - (row + 1) / 8 + 0.016;
    const v1 = 1 - row / 8 - 0.016;
    const u0 = 0.02;
    const u1 = Math.min(0.98, u0 + 0.96 * Math.min(1, uLen / 0.245));
    const ctr = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const tri = (a: number[], b: number[], cc: number[], ua: number[], ub: number[], uc: number[]) => {
      // wind outward: normal must point away from the brick centre
      const n = [
        (b[1] - a[1]) * (cc[2] - a[2]) - (b[2] - a[2]) * (cc[1] - a[1]),
        (b[2] - a[2]) * (cc[0] - a[0]) - (b[0] - a[0]) * (cc[2] - a[2]),
        (b[0] - a[0]) * (cc[1] - a[1]) - (b[1] - a[1]) * (cc[0] - a[0]),
      ];
      const m = [(a[0] + b[0] + cc[0]) / 3 - ctr[0], (a[1] + b[1] + cc[1]) / 3 - ctr[1], (a[2] + b[2] + cc[2]) / 3 - zMid];
      const flip = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0;
      const vs = flip ? [a, cc, b] : [a, b, cc];
      const us = flip ? [ua, uc, ub] : [ua, ub, uc];
      for (let i = 0; i < 3; i++) {
        pos.push(...vs[i]);
        uvs.push(...us[i]);
        col.push(...c);
      }
    };
    // q[0]→q[1] runs along the brick length (u), q[1]→q[2] across it (v)
    const F = q.map(([x, y]) => [x, y, zf]);
    const B = q.map(([x, y]) => [x, y, zWall]);
    const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    tri(F[0], F[1], F[2], U[0], U[1], U[2]);
    tri(F[0], F[2], F[3], U[0], U[2], U[3]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      // sides: a thin strip of the same brick (arrises read as brick, not stucco)
      const ua = [u0, v0], ub = [u1, v0], uc = [u1, v0 + 0.02], ud = [u0, v0 + 0.02];
      tri(F[i], F[j], B[j], ua, ub, uc);
      tri(F[i], B[j], B[i], ua, uc, ud);
    }
  };
  // ring: N voussoirs over the semicircle, N odd (key brick at the crown)
  let N = Math.round((Math.PI * r) / (BRICK_COURSE + JOINT));
  if (N % 2 === 0) N += 1;
  const dA = Math.PI / N;
  const gap = JOINT / r / 2; // half joint, as an angle at the intrados
  for (let i = 0; i < N; i++) {
    const a0 = i * dA + (i === 0 ? 0 : gap);
    const a1 = (i + 1) * dA - (i === N - 1 ? 0 : gap);
    const P = (rad: number, a: number): [number, number] => [cx + rad * Math.cos(a), spring + rad * Math.sin(a)];
    brick([P(r, a0), P(R, a0), P(R, a1), P(r, a1)], ring);
  }
  // jambs: quoin courses from the spring down to the base, alternate courses toothed
  const courses = Math.max(1, Math.round((spring - base) / (BRICK_COURSE + JOINT)));
  const h = (spring - base) / courses;
  for (const side of [-1, 1]) {
    for (let k = 0; k < courses; k++) {
      const yTop = spring - k * h - (k === 0 ? JOINT / 2 : JOINT / 2);
      const yBot = spring - (k + 1) * h + (k === courses - 1 ? 0 : JOINT / 2);
      const w = ring + (k % 2 === 1 ? QUOIN_TOOTH : 0);
      const xi = cx + side * r;
      const xo = cx + side * (r + w);
      brick([[xi, yBot], [xo, yBot], [xo, yTop], [xi, yTop]], w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.userData.uvDone = true;
  g.userData.keepColor = true;
  put("voussoir", g);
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

/** The two *U805 stair doors of N1 (core west of the lifts, east by the toilets). */
function isStairDoor(d: { block?: string; bbox: number[] }) {
  return d.block === "*U805";
}

const isChuteHatch = isChuteLeaf;

/** The cuarto-técnico double door next to the bathrooms (two *U829 blocks). */
function isTechDoor(d: { block?: string; bbox: number[] }) {
  return d.block === "*U829";
}

/** Brushed-steel lever handle: round rose, neck and a slim arm pointing back to the hinge. `d` = +1/-1 outward side of the face at z. */
function lever(put: Put, x: number, y: number, z: number, d: number, slim = false) {
  const r = slim ? 0.022 : 0.028;
  put("steelBrush", box(x - r, y - r * 1.6, z, x + r, y + r * 1.6, z + d * 0.012));
  put("steelBrush", box(x - 0.011, y - 0.011, z, x + 0.011, y + 0.011, z + d * 0.04));
  put("steelBrush", box(x - 0.13, y - (slim ? 0.009 : 0.014), z + d * 0.028, x + 0.012, y + (slim ? 0.009 : 0.014), z + d * 0.046));
}

/**
 * Painted graphite steel fire door leaf (local frame: hinge at x = 0, free edge at x = len, swing
 * side z = +sign): flat leaf, horizontal panic bar and closer on the stair (push) face, lever on
 * the public face. Closed by default; opens with E.
 */
function fireLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const s = leaf.sign;
  const T = 0.025;
  put("steelFire", box(0, 0.02, -T, L, h, T));
  const zf = -s * T; // push (stair) face, opposite to the swing
  put("steelBrush", box(0.12, 0.98, zf, L - 0.1, 1.08, zf - s * 0.04));
  put("steelBrush", box(0.1, 1.01, zf, 0.16, 1.05, zf - s * 0.056));
  put("steelBrush", box(L - 0.16, 1.01, zf, L - 0.1, 1.05, zf - s * 0.056));
  put("steelBrush", box(0.0, h - 0.06, zf, 0.1, h + 0.005, zf - s * 0.07)); // closer
  put("steelBrush", box(0.06, h - 0.045, zf - s * 0.07, L * 0.55, h - 0.03, zf - s * 0.062)); // closer arm
  lever(put, L - 0.1, 1.0, s * T, s); // pull lever on the public face
}

/** Cuarto técnico leaf: graphite steel with a brushed-steel lever on both faces. */
function techLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const T = 0.025;
  put("steelFire", box(0, 0.02, -T, L, h, T));
  lever(put, L - 0.1, 1.0, T, 1);
  lever(put, L - 0.1, 1.0, -T, -1);
  if (leaf.astragal) put("steelFire", box(L - 0.03, 0.02, leaf.sign * T, L + 0.035, h, leaf.sign * (T + 0.01))); // (t49) meeting strip
}

/** Rear access leaf: bronze frame with a clear glass panel and a vertical steel pull on both faces. */
function rearLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const T = 0.03;
  put("glass", box(0.06, 0.15, -0.006, L - 0.06, h - 0.08, 0.006));
  put("frame", box(0, 0.03, -T, 0.06, h, T));
  put("frame", box(L - 0.06, 0.03, -T, L, h, T));
  put("frame", box(0, 0.03, -T, L, 0.15, T));
  put("frame", box(0, h - 0.08, -T, L, h, T));
  for (const z of [-T, T]) put("steelBrush", box(L - 0.12, 0.9, z, L - 0.095, 1.3, z + Math.sign(z) * 0.035));
  // (t49) astragal: meeting strip on the swing face, 3.5 cm over the other leaf (no slit)
  if (leaf.astragal) put("frame", box(L - 0.03, 0.03, leaf.sign * T, L + 0.035, h, leaf.sign * (T + 0.012)));
}

/**
 * Bathroom door (commercial building): slim 40 mm leaf in light oak veneer with vertical grain,
 * brushed-steel kick plate, three steel hinges, slim lever on both faces and an occupied/free
 * indicator lock on the corridor face (green = libre). Swings into the cabin.
 */
function bathLeaf(put: Put, leaf: DoorLeaf, seed: number) {
  const L = leaf.len;
  const h = leaf.height;
  const s = leaf.sign;
  const T = 0.02;
  slat(put, "oakDoor", 0.0, 0.015, -T, L, h - 0.01, T, seed * 7);
  const zc = -s * T; // corridor face (opposite to the swing)
  const zi = s * T; // cabin face
  put("steelBrush", box(0.0, 0.015, zc, L, 0.135, zc - s * 0.002)); // kick plate (corridor face)
  put("steelBrush", box(0.0, 0.015, zi, L, 0.135, zi + s * 0.002));
  for (const y of [0.22, 1.05, 1.85]) put("steelBrush", new THREE.CylinderGeometry(0.0095, 0.0095, 0.1, 10).translate(-0.004, y, 0));
  lever(put, L - 0.07, 0.98, zc, -s, true);
  lever(put, L - 0.07, 0.98, zi, s, true);
  // occupied / free indicator lock above the lever (corridor face)
  const ix = L - 0.07;
  put("steelBrush", box(ix - 0.04, 1.1, zc, ix + 0.04, 1.14 + 0.012, zc - s * 0.008));
  put("ledGreen", box(ix - 0.03, 1.108, zc - s * 0.008, ix + 0.0, 1.142, zc - s * 0.0095));
  put("ledRed", box(ix + 0.004, 1.108, zc - s * 0.008, ix + 0.03, 1.142, zc - s * 0.0095));
  put("steelBrush", new THREE.CylinderGeometry(0.014, 0.014, 0.014, 14).rotateX(Math.PI / 2).translate(ix, 1.12, zi + s * 0.008)); // thumb-turn inside
}


function canvasTex(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  draw(g, w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

/** ISO-style green 'SALIDA DE EMERGENCIA' sign with a running-man pictogram. */
function exitSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.5, h = 0.22) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#00843d";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffffff";
    g.fillRect(10, 10, W - 20, H - 20);
    g.fillStyle = "#00843d";
    g.fillRect(16, 16, W * 0.34, H - 32);
    // running man (white on green)
    const ox = W * 0.17, oy = H * 0.5, s = H * 0.32;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(ox + s * 0.15, oy - s * 0.72, s * 0.22, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = s * 0.2;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#ffffff";
    g.beginPath();
    g.moveTo(ox - s * 0.45, oy - s * 0.15);
    g.lineTo(ox, oy - s * 0.35);
    g.lineTo(ox + s * 0.35, oy + s * 0.05);
    g.stroke();
    g.beginPath();
    g.moveTo(ox, oy - s * 0.35);
    g.lineTo(ox - s * 0.15, oy + s * 0.7);
    g.stroke();
    g.beginPath();
    g.moveTo(ox, oy - s * 0.05);
    g.lineTo(ox + s * 0.55, oy + s * 0.55);
    g.stroke();
    // door jamb
    g.fillRect(ox + s * 0.7, oy - s * 0.85, s * 0.12, s * 1.6);
    g.fillRect(ox + s * 0.7, oy - s * 0.85, s * 0.45, s * 0.12);
    g.font = "700 42px system-ui, Arial, sans-serif";
    g.fillStyle = "#00843d";
    g.textAlign = "left";
    g.textBaseline = "middle";
    const tx = W * 0.42;
    g.fillText("SALIDA DE", tx, H * 0.38);
    g.fillText("EMERGENCIA", tx, H * 0.66);
  }, 1024, 448);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0,
    emissive: "#ffffff",
    emissiveMap: map,
    emissiveIntensity: 0.4,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "exit-sign";
  return mesh;
}

/** Brushed-steel plate 'SHUT DE BASURAS' with a waste pictogram and a smaller caption. */
function chuteSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.36, h = 0.16) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#c5c9ce";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#9aa0a6";
    g.fillRect(0, 0, W, 8);
    g.fillRect(0, H - 8, W, 8);
    g.fillStyle = "#2a2d31";
    // bin pictogram
    const bx = W * 0.14, by = H * 0.55, s = H * 0.38;
    g.beginPath();
    g.moveTo(bx - s * 0.45, by - s * 0.35);
    g.lineTo(bx + s * 0.45, by - s * 0.35);
    g.lineTo(bx + s * 0.35, by + s * 0.7);
    g.lineTo(bx - s * 0.35, by + s * 0.7);
    g.closePath();
    g.fill();
    g.fillRect(bx - s * 0.55, by - s * 0.5, s * 1.1, s * 0.12);
    g.fillRect(bx - s * 0.12, by - s * 0.72, s * 0.24, s * 0.22);
    g.strokeStyle = "#c5c9ce";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(bx, by - s * 0.2);
    g.lineTo(bx, by + s * 0.45);
    g.stroke();
    g.font = "700 52px system-ui, Arial, sans-serif";
    g.fillStyle = "#1c1e22";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("SHUT DE BASURAS", W * 0.28, H * 0.4);
    g.font = "600 32px system-ui, Arial, sans-serif";
    g.fillStyle = "#4a4e54";
    g.fillText("Bolsas cerradas", W * 0.28, H * 0.7);
  }, 1024, 448);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.55 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "chute-sign";
  return mesh;
}


/** Slim white acrylic plate with a toilet pictogram and 'BAÑO' (steel standoffs are added by the caller). */
function bathSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.34, h = 0.16) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#f6f3ec";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#b9bcbf";
    g.lineWidth = 6;
    g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = "#2b2d31";
    // pictogram: standing figure and a seated WC bowl side by side
    const cx = W * 0.2;
    g.beginPath();
    g.arc(cx, H * 0.27, 17, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.roundRect(cx - 17, H * 0.4, 34, H * 0.34, 8);
    g.fill();
    g.fillRect(cx - 13, H * 0.7, 11, H * 0.22);
    g.fillRect(cx + 2, H * 0.7, 11, H * 0.22);
    g.fillRect(W * 0.34, 14, 3, H - 28);
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.font = "600 74px system-ui, Arial, sans-serif";
    g.fillText("BAÑO", W * 0.4, H * 0.52);
  }, 512, 240);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "bath-sign";
  return mesh;
}

/** Safety-blue plate 'CUARTO TÉCNICO' with a smaller authorised-personnel line. */
/** Plate with text lines ([text, px, weight]) on a coloured ground, slightly emissive. */
function textSign(lines: Array<[string, number, number?]>, bg: string, fg: string, x: number, y: number, z: number, nx: number, ny: number, w: number, h: number) {
  const PW = 1024;
  const PH = Math.round((PW * h) / w);
  const map = canvasTex((g, W, H) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = fg;
    g.lineWidth = 8;
    g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const total = lines.reduce((a, l) => a + l[1] * 1.15, 0);
    let yy = (H - total) / 2;
    for (const [t, px, wt] of lines) {
      g.font = `${wt ?? 700} ${px}px system-ui, Arial, sans-serif`;
      g.fillText(t, W / 2, yy + px * 0.6, W - 40);
      yy += px * 1.15;
    }
  }, PW, PH);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.05, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "text-sign";
  return mesh;
}

function techSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.52, h = 0.2) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#0057b8";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 10;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 72px system-ui, Arial, sans-serif";
    g.fillText("CUARTO TÉCNICO", W / 2, H * 0.42);
    g.font = "600 36px system-ui, Arial, sans-serif";
    g.fillText("Solo personal autorizado", W / 2, H * 0.72);
  }, 1024, 400);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.4,
    metalness: 0.05,
    emissive: "#ffffff",
    emissiveMap: map,
    emissiveIntensity: 0.18,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "tech-sign";
  return mesh;
}

function numberPlate(text: string, x: number, y: number, z: number, w = 0.36) {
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
    new THREE.PlaneGeometry(w, w / 2),
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.4 }),
  );
  mesh.rotation.y = Math.PI;
  mesh.scale.x = -1;
  mesh.position.set(x, y, z);
  mesh.name = "plate";
  return mesh;
}

function buildStructure(put: Put) {
  // Walls, columns, partitions, lift-shaft pieces and chute fills: only what the DWG draws
  // (src/walls.ts lists every piece with its source; verify checks the mapping).
  for (const w of wallPieces()) {
    // The two recess side walls (DWG, y 0.15–2.90) get a sloped bottom that follows the ramp;
    // every other piece is the usual vertical prism of the registry.
    if (isRecessSideWall(w.ring)) {
      const xs = w.ring.map((p) => p[0]);
      const ys = w.ring.map((p) => p[1]);
      // one piece from the facade plane (y = 0) to the DWG end, so the front corner has no seam
      slopedRecessWall(put, Math.min(...xs), Math.max(...xs), 0, Math.max(...ys));
    } else put("stucco", prism(w.ring, w.y0, w.y1));
  }

  // Door openings of the DWG door blocks: the closed-leaf rectangles and the 2.2 m "partition"
  // that the extraction kept across the cuarto-técnico double door are not walls.
  const inDoor = inDoorBlock;
  const inToilets = inToiletBlock;

  // Interior shop fronts (vitrinas) facing the passages and the plazoleta.
  for (const f of geom.fronts) {
    if (f.edge) continue;
    vitrina(put, f);
  }
  for (const d of SHOP_DOORS) if (d.edge !== "rear") shopLeaf(put, d);

  // Small leaves not in a door block: the 0.50 m hatches of the waste chutes, closed.
  for (const l of geom.leaves) {
    if (inDoor(l) || isChuteHatch(l)) continue;
    const len = Math.max(l.x1 - l.x0, l.y1 - l.y0);
    const height = len > 0.9 ? 2.1 : len > 0.7 ? 2.0 : 1.1;
    put("woodDark", box(l.x0, 0.03, l.y0, l.x1, height, l.y1));
  }

  // Every door block of the DWG except the park entry (entryVestibule): jambs as drawn, lintel
  // over the opening and a hinged leaf (doors.ts) that starts CLOSED and swings with E.
  for (const d of audit.doors) {
    if (d.bbox[3] < 3) continue; // park entry
    const rear = d.bbox[1] > 40;
    const bl = BLOCK_LEAF.get(d);
    if (!bl) continue;
    const { leaf, door } = bl;
    const h = leaf.height;
    const lput: Put = (n, g) => put(`${leaf.id}:${n}`, g);
    if (rear) {
      rearLeaf(lput, leaf);
      // double door: only the outer jambs; the two DWG blocks meet in the middle and their inner
      // jambs made a post in the clear opening when both leaves are open (t45)
      const lx0 = Math.min(...door.leaves.map((q) => q.rect.x0));
      const lx1 = Math.max(...door.leaves.map((q) => q.rect.x1));
      for (const j of d.jambs) {
        const jc = (j[0] + j[2]) / 2;
        if (door.leaves.length > 1 && jc > lx0 + 0.05 && jc < lx1 - 0.05) continue;
        put("frame", box(j[0], 0.0, j[1], j[2], h + 0.05, j[3]));
      }
    } else if (door.kind === "fire") {
      fireLeaf(lput, leaf);
      for (const j of d.jambs) put("steelFire", box(j[0], 0.0, j[1], j[2], h + 0.06, j[3]));
    } else if (door.kind === "tech") {
      techLeaf(lput, leaf);
      for (const j of d.jambs) put("steelFire", box(j[0], 0.0, j[1], j[2], h + 0.06, j[3]));
    } else {
      bathLeaf(lput, leaf, door.id === "bath-1" ? 1 : 2);
      for (const j of d.jambs) put("lacquer", box(j[0], 0.0, j[1], j[2], h + 0.05, j[3]));
      const jx0 = Math.min(...d.jambs.map((j) => j[0]));
      const jx1 = Math.max(...d.jambs.map((j) => j[2]));
      const jy0 = Math.min(...d.jambs.map((j) => j[1]));
      const jy1 = Math.max(...d.jambs.map((j) => j[3]));
      put("lacquer", box(jx0, h, jy0, jx1, h + 0.05, jy1)); // slim head
    }
    const js = d.jambs;
    const ox0 = Math.min(...js.map((j) => j[0]));
    const ox1 = Math.max(...js.map((j) => j[2]));
    const oy0 = Math.min(...js.map((j) => j[1]));
    const oy1 = Math.max(...js.map((j) => j[3]));
    const lintelTop = rear ? SOFFIT : inToilets({ x0: ox0, y0: oy0, x1: ox1, y1: oy1 + 0.0 }) || (oy0 > 26.0 && oy0 < 26.2 && ox0 > 21.8 && ox1 < 23.8) ? TOILET_WALL : SLAB;
    if (ox1 - ox0 > oy1 - oy0) put("stucco", box(ox0, h + 0.05, oy0, ox1, lintelTop, oy0 + (rear ? 0.15 : 0.1)));
    else put("stucco", box(ox0, h + 0.05, oy0, ox0 + 0.1, SLAB, oy1));
    if (isStairDoor(d)) {
      // Sign on the public (plazuela / corridor) side of the wall, above the opening: the core
      // stair is the escalera común (to the sótanos), the east one by the baños the emergency stair.
      const my = (oy0 + oy1) / 2;
      if (ox0 < 15) pending.push(textSign([["ESCALERA", 84, 800], ["Sótanos S1 · S2 · S3 ↓", 40, 600]], "#2b3440", "#ffffff", ox0 - 0.03, Math.max(h + 0.24, 2.36), my, -1, 0, 0.5, 0.2));
      else pending.push(exitSign(ox0 - 0.03, Math.max(h + 0.24, 2.36), my, -1, 0, 0.46, 0.2));
    }
    // One plate over the double *U829 opening, on the lavamanos-corridor (south) face.
    if (isTechDoor(d) && d.bbox[0] < 24.5) {
      const tech = audit.doors.filter(isTechDoor);
      const cx = (Math.min(...tech.map((q) => q.bbox[0])) + Math.max(...tech.map((q) => q.bbox[2]))) / 2;
      pending.push(techSign(cx, Math.max(h + 0.22, 2.34), 26.077 - 0.016, 0, -1, 0.54, 0.2));
    }
  }

  buildToilets(put);
  buildTechRoom(put);
  buildStairs(put);

  // N1 plate with the stair wells (down to the sótanos) and the lift shafts open
  put(FLOOR_MATERIAL, holedPlate(SLAB_RING, N1_FLOOR_HOLES, 0.0, 0.03));
  for (const room of geom.rooms) {
    put("tile", prism(room.polygon, 0.03, 0.06));
    put(
      "glow",
      box(room.label[0] - 0.35, 3.78, room.label[1] - 0.16, room.label[0] + 0.35, 3.82, room.label[1] + 0.16),
    );
    // Locales are empty (renders, user 3-dic): floor, walls and ceiling only, no furniture.
  }

  // Roof slab over the N1 outline (X-AREAS), open over the plazoleta.
  // Shape Y is negated so rotateX(-90) maps plan +y onto world +Z.
  const roof = new THREE.Shape(geom.slab.map((p) => new THREE.Vector2(p[0], -p[1])));
  const hole = new THREE.Path();
  const [hx0, hy0, hx1, hy1] = [VOID.x0, VOID.y0, VOID.x1, VOID.y1];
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
  // Edge of the void over the plazuela: plain render band on the slab edge (no brick, client 3-dic-2026),
  // running from just under the soffit to a low concrete upstand on the N+4.20 slab.
  put("stucco", box(hx0, SOFFIT - 0.12, hy0, hx1, SLAB + 0.3, hy0 + 0.1));
  put("stucco", box(hx0, SOFFIT - 0.12, hy0 + 0.1, hx0 + 0.1, SLAB + 0.3, hy1));
  put("stucco", box(hx1 - 0.1, SOFFIT - 0.12, hy0 + 0.1, hx1, SLAB + 0.3, hy1));
  put("concrete", box(hx0 - 0.02, SLAB + 0.3, hy0 - 0.02, hx1 + 0.02, SLAB + 0.34, hy0 + 0.14));
  put("concrete", box(hx0 - 0.02, SLAB + 0.3, hy0 + 0.14, hx0 + 0.14, SLAB + 0.34, hy1));
  put("concrete", box(hx1 - 0.14, SLAB + 0.3, hy0 + 0.14, hx1 + 0.02, SLAB + 0.34, hy1));

  // (No plinth or brick dressing on the plazuela walls: client 3-dic-2026 keeps only the project's
  // real DWG walls, finished in plain stucco. See src/walls.ts and docs/auditoria-planos.md §11.)

  // Lifts: the car blocks of the DWG (A$C67B314FF) open NORTH, onto the corridor that leads
  // to the rear access (car doors 2 x 0.46 m, centred on each car: x 17.216 and 19.296).
  // The north face of the shafts is open in the DWG: landing doors, frames and the wall
  // pieces either side are drawn here.
  for (const l of audit.lifts) {
    const cx = (l.bbox[0] + l.bbox[2]) / 2;
    const y1 = 30.279;
    // landing door leaves: animated with the car (main.ts / src/vertical.ts)
    put("frame", box(cx - 0.56, 0.0, y1 - 0.01, cx - 0.48, 2.2, y1 + 0.03));
    put("frame", box(cx + 0.48, 0.0, y1 - 0.01, cx + 0.56, 2.2, y1 + 0.03));
    put("frame", box(cx - 0.56, 2.1, y1 - 0.01, cx + 0.56, 2.2, y1 + 0.03));
    put("stone", box(cx - 0.5, 0.0, y1 - 0.02, cx + 0.5, 0.035, y1 + 0.1)); // sill
  }

  // Retaining wall the rear street cuts open, with the three rolling doors.
  const wallY0 = D - 0.05;
  const wallY1 = D + 0.22;
  const cuts = [...geom.gates].sort((a, b) => a.x0 - b.x0);
  let cursor = 0;
  // Street face of the basements: painted render like the building, brick coping under the
  // terrace railing (render-posterior); the three garage openings are plain rectangles (t46).
  const wallPiece = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    put("stucco", box(x0, y0, wallY0, x1, Math.min(y1, -0.3), wallY1));
    if (y1 > -0.3) put("brick", box(x0, Math.max(y0, -0.3), wallY0 - 0.01, x1, y1, wallY1 + 0.03));
  };
  for (const g of cuts) {
    wallPiece(cursor, -9.45, g.x0, 0.08);
    // (t46/t48) Andrea's plain rectangular openings: the head and sill pieces span exactly the
    // opening (they used to overlap the side pieces by 8 cm: coplanar faces that flickered),
    // no jamb strips, no protruding concrete lintel
    wallPiece(g.x0, g.head, g.x1, 0.08);
    // Andrea's SketchUp: open dark voids at the DWG positions and widths (parking interiors are
    // a later phase). Wall closed under the sill down to the footing.
    // video-t40 0:52–1:15: a short dark ramp in each opening from the street to the flat floor of
    // the level: up into S1 and S2 (street 1.15 / 1.00 m below), down into S3 (street 1.06 m above).
    // (t51) the ramp ends level at gateFaceZ across the opening: the sill piece stops under its slab
    wallPiece(g.x0, -9.45, g.x1, gateFaceZ(g.id as "S1" | "S2" | "S3") - 0.22);
    // The openings lead into the modelled basements (src/parkingScene.ts): ramp, rolling door
    // (open) and the level behind; the former dark void boxes are gone.
    cursor = g.x1;
  }
  wallPiece(cursor, -9.45, sideStair.xTop, 0.08);
  for (let i = 1; i <= STAIR_STEPS - 2; i++) {
    const xa = sideStair.xTop + (i - 1) * STAIR_TREAD;
    wallPiece(xa, -9.45, xa + STAIR_TREAD, Math.min(-0.31, streetZ(xa + STAIR_TREAD) - 0.3));
  }
  wallPiece(sideStair.footX0, -9.45, sideStair.xFoot, Math.min(-0.31, streetZ(sideStair.footX0) - 0.3));
  wallPiece(sideStair.xFoot, -9.45, W, 0.08);

  buildStair(put);
}

/**
 * Baños of AR_02 / DWG: two cubicles (doors 0.80, blocks *U828, opening inward 90°), a WC in
 * each exactly where the SANITARIO1 blocks are (tank against the back wall), and the
 * lavamanos counter in the niche by the waste chutes (E04 outline 1.173 x 0.60, two basins on
 * the E05 sanitary axes, faucets of X-MUEBLES). Finishes are not specified: light ceramic.
 */
function buildToilets(put: Put) {
  const fx = audit.fixtures;
  // floor and 1.20 m wainscot of the toilet block (cubicles + corridor + niche)
  put("ceramic", box(21.84, 0.031, 26.177, 22.813, 0.045, 27.624));
  put("ceramic", box(22.913, 0.031, 26.177, 23.885, 0.045, 27.624));
  put("ceramic", box(21.84, 0.031, 24.359, 25.547, 0.045, 26.077));
  for (const [x0, x1] of [[21.84, 22.813], [22.913, 23.885]]) {
    // HPL / phenolic lining, light oak tone, 12 mm, with a 10 cm gap at the floor and brushed-steel
    // standoff caps (commercial cabins): back wall and both side walls up to 2.10 m.
    put("hpl", box(x0, 0.1, 27.6, x1, 2.1, 27.624));
    put("hpl", box(x0, 0.1, 26.177, x0 + 0.012, 2.1, 27.6));
    put("hpl", box(x1 - 0.012, 0.1, 26.177, x1, 2.1, 27.6));
    put("steelBrush", box(x0, 0.06, 26.177, x1, 0.1, 27.624)); // steel base profile in the gap
    ceilingLight(put, (x0 + x1) / 2, 26.9);
  }
  ceilingLight(put, 22.4, 25.6);
  ceilingLight(put, 24.3, 25.6);
  // WCs: SANITARIO1, rotated 180° (tank on +y). The block overlaps the wall face by 6 cm:
  // the tank is set against the wall at y = 27.624.
  for (const w of fx.wc) {
    const [x0, y0, x1] = w.bbox;
    const cx = (x0 + x1) / 2;
    const back = Math.min(w.bbox[3], 27.624);
    put("porcelain", box(cx - 0.22, 0.4, back - 0.19, cx + 0.22, 0.8, back)); // tank
    put("porcelain", box(cx - 0.23, 0.8, back - 0.2, cx + 0.23, 0.83, back + 0.0)); // lid
    put("chrome", box(cx + 0.12, 0.84, back - 0.12, cx + 0.17, 0.85, back - 0.07)); // flush
    const front = y0;
    const by = (front + back - 0.19) / 2;
    const ry = (back - 0.19 - front) / 2;
    const bowl = new THREE.CylinderGeometry(0.19, 0.15, 0.38, 24);
    bowl.scale(1, 1, ry / 0.19);
    bowl.translate(cx, 0.22, by);
    put("porcelain", bowl);
    const seat = new THREE.TorusGeometry(0.16, 0.03, 8, 28);
    seat.rotateX(Math.PI / 2);
    seat.scale(1, 1, ry / 0.17);
    seat.translate(cx, 0.43, by);
    put("porcelain", seat);
    put("water2", new THREE.CylinderGeometry(0.1, 0.1, 0.005, 20).scale(1, 1, ry / 0.15).translate(cx, 0.3, by));
    put("porcelain", new THREE.CylinderGeometry(0.15, 0.1, 0.12, 20, 1, true).scale(1, 1, ry / 0.15).translate(cx, 0.36, by));
    // toilet-paper holder on the side wall
    put("chrome", box(x1 + 0.12, 0.7, by - 0.08, x1 + 0.2, 0.72, by + 0.08));
  }
  // Lavamanos: counter, two basins on the sanitary axes, faucets, mirror over it.
  for (const c of fx.counter) {
    const [x0, y0, x1, y1] = c;
    put("concrete", box(x0, 0.82, y0, x1, 0.86, y1));
    put("ceramic", box(x0, 0.045, y1 - 0.06, x1, 0.82, y1 - 0.04)); // apron
    put("mirror", box(x0 + 0.05, 1.1, y0 + 0.0, x1 - 0.05, 1.9, y0 + 0.012));
    put("ceramic", box(x0, 0.86, y0, x1, 1.06, y0 + 0.012)); // splash
    for (const ax of fx.axes) {
      // vessel basin on the counter (the plan draws it over the slab): porcelain shell,
      // lighter bowl face recessed 2 cm, chrome drain
      const cz = (y0 + y1) / 2 + 0.02;
      put("porcelain", new THREE.CylinderGeometry(0.2, 0.16, 0.12, 32).scale(1, 1, 0.7).translate(ax, 0.92, cz));
      put("ceramic", new THREE.CylinderGeometry(0.18, 0.12, 0.004, 32).scale(1, 1, 0.7).translate(ax, 0.962, cz));
      put("chrome", new THREE.CylinderGeometry(0.025, 0.025, 0.004, 12).translate(ax, 0.965, cz));
    }
  }
  for (const [fxp, fyp] of fx.faucets) {
    put("chrome", new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10).translate(fxp, 0.94, fyp));
  }
  for (const ax of fx.axes) put("chrome", box(ax - 0.015, 0.99, 24.423, ax + 0.015, 1.01, 24.56)); // spout
  // door signs
  for (const w of fx.wc) {
    const cx = (w.bbox[0] + w.bbox[2]) / 2;
    pending.push(bathSign(cx, 2.3, 26.077 - 0.02, 0, -1));
    for (const [dx, dy] of [[-0.13, -0.055], [0.13, -0.055], [-0.13, 0.055], [0.13, 0.055]]) {
      put("steelBrush", new THREE.CylinderGeometry(0.006, 0.006, 0.02, 10).rotateX(Math.PI / 2).translate(cx + dx, 2.3 + dy, 26.077 - 0.009));
    }
  }
}

/**
 * Cuarto técnico (client 3-dic-2026): epoxy floor, two 42U network racks against the
 * north wall, a wall tablero, a telecom box, an overhead cable tray and a ceiling light.
 * Everything stays inside the DWG pocket, clear of the inward-open leaves.
 */
function buildTechRoom(put: Put) {
  const R = TECH_ROOM;
  put("epoxy", box(R.x0, 0.031, R.y0, R.x1, 0.048, R.y1));
  for (const r of TECH_RACKS) networkRack(put, r);
  // Tablero on the east wall, above the open leaf (leaf head is 2.10 m).
  electricalPanel(put, 25.54, 26.42, 26.82, 2.18, 2.68);
  // Telecom / fibre box on the west wall, also above the open leaf.
  telecomBox(put, 24.035, 26.44, 26.78, 2.22, 2.58);
  cableTray(put);
  ceilingLight(put, (R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2);
}

function rackFrontTex(): THREE.CanvasTexture {
  const W = 512;
  const H = 2048;
  return canvasTex((g) => {
    g.fillStyle = "#14161a";
    g.fillRect(0, 0, W, H);
    const uH = H / 42;
    const margin = 28;
    for (let u = 0; u < 42; u++) {
      const y = H - (u + 1) * uH;
      const kind =
        u >= 36 ? "patch" :
        u >= 34 ? "manager" :
        u >= 32 ? "switch" :
        u >= 28 ? "blank" :
        u >= 26 ? "manager" :
        u >= 24 ? "switch" :
        u >= 8 ? "blank" :
        u >= 5 ? "patch" :
        u >= 3 ? "manager" :
        "pdu";
      if (kind === "patch") {
        g.fillStyle = "#2a2d32";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#1a1c20";
        const cols = 24;
        const pw = (W - margin * 2 - 16) / cols;
        for (let i = 0; i < cols; i++) {
          const group = Math.floor(i / 6);
          g.fillStyle = ["#3a6ea8", "#c45a12", "#2d8a4e", "#8a6a1a"][group];
          const px = margin + 8 + i * pw;
          g.fillRect(px + 1, y + uH * 0.28, pw - 2, uH * 0.48);
          g.fillStyle = "#0d0e10";
          g.fillRect(px + 2, y + uH * 0.36, pw - 4, uH * 0.22);
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.textAlign = "left";
        g.fillText("PATCH 24", margin + 6, y + 14);
      } else if (kind === "switch") {
        g.fillStyle = "#0f1216";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#1c2228";
        for (let i = 0; i < 24; i++) {
          const px = margin + 10 + i * ((W - margin * 2 - 20) / 24);
          g.fillRect(px, y + uH * 0.45, 12, uH * 0.35);
        }
        for (let i = 0; i < 24; i++) {
          const px = margin + 12 + i * ((W - margin * 2 - 20) / 24);
          g.fillStyle = i % 7 === 3 ? "#e09a20" : "#2ad866";
          g.beginPath();
          g.arc(px + 4, y + uH * 0.32, 3.2, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.fillText("SWITCH 24G", margin + 6, y + 14);
      } else if (kind === "manager") {
        g.fillStyle = "#24282e";
        g.fillRect(margin, y + 3, W - margin * 2, uH - 6);
        g.fillStyle = "#3a3f46";
        for (let i = 0; i < 10; i++) {
          const px = margin + 16 + i * ((W - margin * 2 - 32) / 9);
          g.fillRect(px, y + uH * 0.2, 6, uH * 0.6);
        }
      } else if (kind === "pdu") {
        g.fillStyle = "#1e2228";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#3d434c";
        for (let i = 0; i < 6; i++) {
          const px = margin + 20 + i * 70;
          g.beginPath();
          g.arc(px + 18, y + uH * 0.55, 11, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.fillText("PDU 16A", margin + 6, y + 14);
      } else {
        g.fillStyle = "#1a1d22";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#2a2e34";
        for (let i = 0; i < 8; i++) g.fillRect(margin + 20 + i * 54, y + uH * 0.35, 36, uH * 0.3);
      }
      // rack-unit screws and a faint U tick
      g.fillStyle = "#6a6e74";
      g.beginPath();
      g.arc(14, y + uH * 0.5, 3, 0, Math.PI * 2);
      g.arc(W - 14, y + uH * 0.5, 3, 0, Math.PI * 2);
      g.fill();
      if (u % 2 === 0) {
        g.fillStyle = "#555a60";
        g.font = "10px system-ui, Arial, sans-serif";
        g.textAlign = "center";
        g.fillText(String(u + 1), 14, y + uH - 3);
      }
    }
    // front rails
    g.fillStyle = "#2e3238";
    g.fillRect(0, 0, 22, H);
    g.fillRect(W - 22, 0, 22, H);
  }, W, H);
}

function networkRack(put: Put, r: { x0: number; y0: number; x1: number; y1: number }) {
  const x0 = r.x0, x1 = r.x1, z0 = r.y0, z1 = r.y1;
  const top = 2.0;
  const base = 0.08;
  // cabinet shell
  put("rackBlack", box(x0, 0.048, z0, x1, base, z1));
  put("rackBlack", box(x0, top - 0.04, z0, x1, top, z1));
  put("rackBlack", box(x0, base, z0, x0 + 0.022, top - 0.04, z1));
  put("rackBlack", box(x1 - 0.022, base, z0, x1, top - 0.04, z1));
  put("rackBlack", box(x0 + 0.018, base, z1 - 0.02, x1 - 0.018, top - 0.04, z1)); // rear
  // front vertical rails, slightly proud
  put("metal", box(x0 + 0.02, base, z0 + 0.012, x0 + 0.04, top - 0.04, z0 + 0.028));
  put("metal", box(x1 - 0.04, base, z0 + 0.012, x1 - 0.02, top - 0.04, z0 + 0.028));
  // 19" equipment face (canvas) looking south, into the room
  const map = rackFrontTex();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.2 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.08, top - base - 0.04), mat);
  face.position.set((x0 + x1) / 2, (base + top - 0.04) / 2, z0 + 0.03);
  face.rotation.y = Math.PI; // face south (plan -y); world.z is flipped by the root
  face.scale.x = -1;
  face.name = "rack-front";
  pending.push(face);
  // Emissive LEDs on the two switch rows (U 25-26 and 33-34, 0-based 24-25 / 32-33).
  const uH = (top - base - 0.04) / 42;
  const y0 = base;
  for (const u0 of [24, 32]) {
    const ly = y0 + (u0 + 0.7) * uH;
    for (let i = 0; i < 12; i++) {
      const lx = x0 + 0.07 + i * ((x1 - x0 - 0.14) / 11);
      const led = i % 7 === 3 ? "ledAmber" : "ledGreen";
      put(led, box(lx - 0.006, ly - 0.006, z0 + 0.028, lx + 0.006, ly + 0.006, z0 + 0.038));
    }
  }
  // short cable tails up into the tray
  const cx = (x0 + x1) / 2;
  put("cableOrange", box(cx - 0.04, top - 0.02, z0 + 0.18, cx - 0.02, 2.72, z0 + 0.21));
  put("cableBlue", box(cx + 0.0, top - 0.02, z0 + 0.22, cx + 0.02, 2.72, z0 + 0.25));
  put("cableYellow", box(cx + 0.04, top - 0.02, z0 + 0.26, cx + 0.06, 2.72, z0 + 0.29));
}

function electricalPanel(put: Put, wallX: number, y0: number, y1: number, z0: number, z1: number) {
  // wallX is the interior east face; the box hangs into the room (−x).
  const t = 0.12;
  put("panelGray", box(wallX - t, z0, y0, wallX, z1, y1));
  put("steelFire", box(wallX - t - 0.008, z0 - 0.012, y0 - 0.012, wallX - t + 0.004, z1 + 0.012, y1 + 0.012)); // door
  put("steelBrush", box(wallX - t - 0.03, (z0 + z1) / 2 - 0.02, y0 + 0.04, wallX - t - 0.008, (z0 + z1) / 2 + 0.02, y0 + 0.1));
  // small warning plate
  put("ledAmber", box(wallX - t - 0.01, z1 - 0.08, (y0 + y1) / 2 - 0.04, wallX - t - 0.002, z1 - 0.04, (y0 + y1) / 2 + 0.04));
}

function telecomBox(put: Put, wallX: number, y0: number, y1: number, z0: number, z1: number) {
  const t = 0.1;
  put("panelGray", box(wallX, z0, y0, wallX + t, z1, y1));
  put("steelFire", box(wallX + t - 0.004, z0 - 0.01, y0 - 0.01, wallX + t + 0.006, z1 + 0.01, y1 + 0.01));
  put("steelBrush", box(wallX + t + 0.006, (z0 + z1) / 2 - 0.015, (y0 + y1) / 2 - 0.04, wallX + t + 0.024, (z0 + z1) / 2 + 0.015, (y0 + y1) / 2 + 0.04));
}

function cableTray(put: Put) {
  // Ladder tray over the racks (east–west) at 2.70 m, plus a short spur along the east wall.
  const z = 2.7;
  const rail = 0.03;
  const w = 0.28;
  const yMid = 27.35;
  const x0 = 24.12, x1 = 25.42;
  put("steelBrush", box(x0, z, yMid - w / 2, x1, z + rail, yMid - w / 2 + 0.016));
  put("steelBrush", box(x0, z, yMid + w / 2 - 0.016, x1, z + rail, yMid + w / 2));
  for (let x = x0 + 0.08; x < x1; x += 0.16) {
    put("steelBrush", box(x, z, yMid - w / 2, x + 0.016, z + 0.012, yMid + w / 2));
  }
  // cables in the tray
  put("cableOrange", box(x0, z + 0.012, yMid - 0.06, x1, z + 0.028, yMid - 0.04));
  put("cableBlue", box(x0, z + 0.012, yMid - 0.02, x1, z + 0.028, yMid + 0.0));
  put("cableYellow", box(x0, z + 0.012, yMid + 0.03, x1, z + 0.028, yMid + 0.05));
  // east-wall spur down to the tablero
  const sx = 25.4;
  put("steelBrush", box(sx - w / 2, z, 26.55, sx - w / 2 + 0.016, z + rail, yMid - w / 2));
  put("steelBrush", box(sx + w / 2 - 0.016, z, 26.55, sx + w / 2, z + rail, yMid - w / 2));
  for (let y = 26.6; y < yMid; y += 0.16) {
    put("steelBrush", box(sx - w / 2, z, y, sx + w / 2, z + 0.012, y + 0.016));
  }
  put("cableOrange", box(sx - 0.04, z + 0.012, 26.55, sx - 0.02, z + 0.028, yMid));
  put("cableBlue", box(sx + 0.0, z + 0.012, 26.55, sx + 0.02, z + 0.028, yMid));
  // drop toward the tablero
  put("cableOrange", box(sx - 0.04, 2.68, 26.58, sx - 0.02, 2.68 + 0.02, 26.7));
  put("cableOrange", box(sx - 0.04, 2.55, 26.58, sx - 0.02, 2.7, 26.6));
}

/**
 * The two U stairs of AR_02 at Nivel 1 (core stair by the lifts = escalera común, east stair by
 * the baños = escalera de emergencia): 16 risers of 3.00 / 16 = 0.1875, nosings at the drawn
 * lines (0.30 m), first flight on the door side, landing at the far wall, second flight back.
 * The plate is open past the floor landing (N1_FLOOR_HOLES): the same U continues down to S1,
 * S2 and S3 (src/parkingScene.ts). Flights are hanging slabs (0.25 m) so the flight below
 * keeps its headroom. The flight up to floor 2 (out of scope) is closed with a chain.
 */
function buildStairs(put: Put) {
  for (const s of STAIRS) {
    const core = STAIR_CORES.find((c) => c.id === s.id)!;
    const n = s.nosings;
    const h = STAIR_R;
    const lo0 = s.y0;
    const lo1 = s.divider - 0.05;
    const up0 = s.divider + 0.05;
    const up1 = s.y1;
    const T = 0.25;
    // (t47) flights 2 cm into the side walls (no slit along the wall)
    const lo0x = lo0 - 0.02;
    const up1x = up1 + 0.02;
    if (core.id === "core") {
      // stucco lining of the well through the N1 slab (S1 wall top −0.22 up to the N1 floor)
      put("stucco", box(core.n0, -0.218, core.y0 - 0.03, core.x1 + 0.03, 0.03, core.y0));
      put("stucco", box(core.n0, -0.218, core.y1, core.x1 + 0.03, 0.03, core.y1 + 0.03));
      put("stucco", box(core.x1, -0.218, core.y0, core.x1 + 0.03, 0.03, core.y1));
    }
    // concrete flights with a 4 cm stone tread on top (seen from the well below they read as
    // concrete, not as a tiled ceiling: t45)
    const step = (x0: number, top: number, y0: number, x1: number, y1: number) => {
      put("concrete", box(x0, top - T, y0, x1, top - 0.04, y1));
      put("stone", box(x0, top - 0.04, y0, x1, top, y1));
    };
    for (let i = 0; i < n.length - 1; i++) step(n[i], (i + 1) * h, lo0x, n[i + 1], lo1);
    step(n[n.length - 1], n.length * h, s.y0 - 0.02, s.x1 + 0.02, s.y1 + 0.02);
    for (let i = n.length - 1; i > 0; i--) {
      const k = n.length + (n.length - i);
      step(n[i - 1], k * h, up0, n[i], up1x);
    }
    step(s.x0, 16 * h, up0, n[0], up1x);
    // open well between the flights (t45: "hueco" as on the plans), balustrades on both edges
    stairEye(put, box, core, 0, core.kind === "emergency" ? "railRed" : "steelBrush");
    // chain across the flight up to floor 2 (floors 2–7 out of scope)
    const chain = core.kind === "emergency" ? "railRed" : "steelBrush";
    put("steelBrush", box(n[0] - 0.03, 0.03, s.y0 + 0.06, n[0] + 0.03, 0.95, s.y0 + 0.12));
    put("steelBrush", box(n[0] - 0.03, 0.03, s.divider - 0.12, n[0] + 0.03, 0.95, s.divider - 0.06));
    put(chain, box(n[0] - 0.012, 0.86, s.y0 + 0.12, n[0] + 0.012, 0.885, s.divider - 0.12));
    stairRails(put, box, core, 0, core.kind === "emergency" ? "railRed" : "steelBrush");
  }
}



/**
 * Proposed 0.90 m glass door leaf (propuesta, no está en el plano): dark aluminum frame
 * matching the vitrina mullions, a single glass pane and a pull handle. Built in local
 * coordinates along +x (or −x if leafDir is −1) so a yaw of 0 lies in an axis-x front;
 * axis-y fronts add a π/2 base yaw. Inward swing uses the same sign convention as the park door.
 */
function shopLeaf(put: Put, d: ShopDoor, frameMat = "frame") {
  const len = d.width;
  // Leaf is always built along local +x from the hinge; hinge, base yaw and swing sign come
  // from doors.ts (one system for every door).
  const T = 0.02; // half thickness
  const F = 0.045; // stile / rail width
  const P = (mat: string, a: number, y0: number, b: number, y1: number, dd = T) => {
    put(`${d.id}:${mat}`, box(a, y0, -dd, b, y1, dd));
  };
  const y0 = SHOP_DOOR_SILL;
  const y1 = SHOP_DOOR_HEAD;
  P(frameMat, 0, y0, F, y1); // hinge stile
  P(frameMat, len - F, y0, len, y1); // meeting stile
  P(frameMat, F, y0, len - F, y0 + F); // bottom rail
  P(frameMat, F, y1 - F, len - F, y1); // top rail
  P("glass", F, y0 + F, len - F, y1 - F, 0.008);
  // vertical pull on the meeting stile, proud of both faces
  const hxPull = len - F / 2;
  put(`${d.id}:lamp`, box(hxPull - 0.012, 0.95, -T - 0.03, hxPull + 0.012, 1.25, T + 0.03));
}

/** Glass shop front on a 0.15 m door-layer rectangle. Client 3-dic-2026: no masonry
 * sill; glass and a slim dark-aluminium bottom rail go down to N+0.00. Transom and
 * mullions stay; a proposed 0.90 m door cuts the glass, built by shopLeaf().
 */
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
  const F = VITRINA_BOTTOM_RAIL;
  const T = SHOP_DOOR_HEAD; // transom / proposed-door head, unchanged
  const door = doorOnFront(f);
  const d0 = door ? (along ? door.bbox[0] : door.bbox[1]) : 0;
  const d1 = door ? (along ? door.bbox[2] : door.bbox[3]) : 0;
  const runs: Array<[number, number]> = door ? [[a0, d0], [d1, a1]] : [[a0, a1]];

  put("frame", B(a0, VITRINA_GLASS_BOTTOM, mid - 0.03, a0 + F, head, mid + 0.03));
  put("frame", B(a1 - F, VITRINA_GLASS_BOTTOM, mid - 0.03, a1, head, mid + 0.03));
  put("frame", B(a0, head - F, mid - 0.03, a1, head, mid + 0.03));
  put("stucco", B(a0, head, b0, a1, SOFFIT, b1));
  put("frame", B(a0, T - 0.02, mid - 0.03, a1, T + 0.02, mid + 0.03));

  for (const [u0, u1] of runs) {
    if (u1 - u0 < 0.04) continue;
    put("frame", B(u0, VITRINA_GLASS_BOTTOM, mid - 0.03, u1, F, mid + 0.03));
    put("glass", B(u0 + (u0 === a0 ? F : 0), F, mid - 0.008, u1 - (u1 === a1 ? F : 0), T - 0.02, mid + 0.008));
    put("glass", B(u0 + (u0 === a0 ? F : 0), T + 0.02, mid - 0.008, u1 - (u1 === a1 ? F : 0), head - F, mid + 0.008));
  }
  if (door) {
    put("frame", B(d0 - F, VITRINA_GLASS_BOTTOM, mid - 0.03, d0, T, mid + 0.03));
    put("frame", B(d1, VITRINA_GLASS_BOTTOM, mid - 0.03, d1 + F, T, mid + 0.03));
  }
  if (a1 - a0 > 1.6) {
    const u = (a0 + a1) / 2;
    if (!door || u < d0 - 0.03 || u > d1 + 0.03) put("frame", B(u - 0.02, F, mid - 0.03, u + 0.02, T, mid + 0.03));
  }
}

/**
 * Park front (y = 0) after the N1 renders (WhatsApp 1.40.57 (2), (3), (6)): smooth cream
 * stucco, shop fronts as one tall glass with a single vertical mullion to the floor (client 3-dic-2026: no sill),
 * arched windows with a soldier brick ring and a thin dark grid, the open entry
 * arch with a recessed vestibule and a solid wood arched door, laja base on the piers,
 * black coach lanterns, the white soffit of the N2 slab with downlights, the brick band at
 * the N2 floor line and two balconies (massing hint), low brick planters and cream bowls.
 */
function buildParkFront(put: Put) {
  const ops = geom.parkOpenings;
  const frontWalls = geom.walls.filter((w) => Math.min(...w.map((p) => p[1])) < 0.2 && Math.max(...w.map((p) => p[1])) < 1.0);
  const X0 = Math.min(...frontWalls.map((w) => Math.min(...w.map((p) => p[0]))));
  const X1 = Math.max(...frontWalls.map((w) => Math.max(...w.map((p) => p[0]))));
  const faceY = 0; // outer face of the front walls
  const RING = 0.13; // arch rings: one tolete header (12 cm + junta) on edge, radial

  for (const op of ops) {
    if (op.kind === "store") {
      put("stucco", box(op.x0, PARK.storeHead, 0, op.x1, SLAB, 0.15));
      vitrina2(put, op.x0, op.x1);
    } else {
      const spring = op.kind === "entry" ? PARK.entrySpring : PARK.windowSpring;
      put("stucco", extrudeZ(spandrel(op.x0, op.x1, spring, SLAB), 0, 0.15));
      // Soldier ring around the arch and down both jambs to the floor (AR_06: both arched
      // openings reach N+0.00; the right one is a glazed door with a handle).
      const base = op.kind === "entry" ? -0.6 : 0.0; // the entry jambs go down to the sloped andén
      brickRing(put, op.x0, op.x1, spring, RING, faceY + 0.01, faceY - 0.016, base);
      if (op.kind === "window") {
        archWindow(put, op.x0, op.x1, spring, base, op.x0 > 18);
      } else {
        entryVestibule(put, op.x0, op.x1, spring);
      }
    }
  }

  // Piers between openings: laja base to 0.90 m (render, both sides of the arched windows).
  const piers: Array<[number, number]> = [];
  let cur = X0;
  for (const op of [...ops].sort((a, b) => a.x0 - b.x0)) {
    if (op.x0 - RING - cur > 0.05) piers.push([cur, op.x0 - (op.kind === "store" ? 0 : RING)]);
    cur = op.x1 + (op.kind === "store" ? 0 : RING);
  }
  if (X1 - cur > 0.05) piers.push([cur, X1]);
  // Brick wainscot on every pier to the 1.001 m line of AR_06, thin stone coping.
  piers.forEach(([a, b]) => {
    put("brick", box(a, 0, faceY - 0.03, b, PARK.wainscot - 0.03, faceY + 0.01));
    put("concrete", box(a, PARK.wainscot - 0.03, faceY - 0.05, b, PARK.wainscot, faceY + 0.01));
  });
  // Band between the 3.503 and 4.001 lines of AR_06 over the whole front (brick, renders).
  put("brick", box(X0, PARK.band0, faceY - 0.04, X1, PARK.band1, faceY + 0.01));

  // N+4.20 slab: white soffit cantilevering 0.75 m over the shop fronts with downlights
  // washing the wall, and the brick band on the slab edge (renders). Nothing above the slab:
  // the apartments (pisos 2–7) are a later phase.
  // N2 plan: balcony slab 1.00 m deep from x 10.63 to 25.05 (A-MUROS of N2), and the slab
  // edge line of AR_06 at 4.001 running 0.10 m past both ends of the front.
  const BAL = { x0: 10.63, x1: 25.05, depth: 1.0 };
  put("slabEdge", box(X0 - 0.1, PARK.band1, faceY - 0.1, X1 + 0.1, SLAB, faceY));
  put("slabEdge", box(BAL.x0, PARK.band1, faceY - BAL.depth, BAL.x1, SLAB - 0.06, faceY - 0.1));
  put("brick", box(BAL.x0 - 0.02, PARK.band1 + 0.02, faceY - BAL.depth - 0.02, BAL.x1 + 0.02, SLAB, faceY - BAL.depth + 0.04));
  // N2 balcony fronts (render frontal + AR_06): five bays between the AR_06 verticals at
  // −7.115 / −4.110 / −1.499 / +1.499 / +4.315 / +7.313 m from the door axis (pt 2006.4 of
  // AR_06 = entry axis; jambs ±1.001 symmetric). Bays 1, 3, 5 (with the N2 windows) carry a
  // solid brick parapet, bays 2 and 4 a black iron railing; top at 5.164 (AR_06). The middle
  // brick piece is centred exactly on the entry arch. End bays clipped to the N2 slab
  // (10.63 / 25.05: plan governs; AR_06 gives 10.595 / 25.023).
  const ent = ops.find((o) => o.kind === "entry");
  const doorAxis = ent ? (ent.x0 + ent.x1) / 2 : 17.71;
  const bayEdges = EL.n2BayOffsets.map((d: number) => doorAxis + d);
  bayEdges[0] = Math.max(bayEdges[0], BAL.x0);
  bayEdges[5] = Math.min(bayEdges[5], BAL.x1);
  const parTop = EL.n2RailTop;
  const pz0 = faceY - BAL.depth - 0.02;
  for (let i = 0; i < 5; i++) {
    const a = bayEdges[i] + (i === 0 ? 0 : 0.005);
    const b = bayEdges[i + 1] - (i === 4 ? 0 : 0.005);
    if (i % 2 === 0) {
      put("brick", box(a, SLAB, pz0, b, parTop - 0.04, pz0 + 0.12));
      put("concrete", box(a - 0.01, parTop - 0.04, pz0 - 0.01, b + 0.01, parTop, pz0 + 0.13));
    } else {
      put("frameBlack", box(a, parTop - 0.05, pz0 + 0.03, b, parTop, pz0 + 0.08)); // handrail
      put("frameBlack", box(a, SLAB + 0.08, pz0 + 0.04, b, SLAB + 0.12, pz0 + 0.07)); // bottom rail
      for (let x = a + 0.06; x < b - 0.03; x += 0.12) put("frameBlack", box(x - 0.008, SLAB + 0.08, pz0 + 0.047, x + 0.008, parTop - 0.05, pz0 + 0.063));
    }
  }

  const lights: Array<[number, number]> = [];
  for (const op of ops) {
    const cx = (op.x0 + op.x1) / 2;
    if (op.kind === "store") {
      lights.push([op.x0 + 0.6, faceY - 0.45], [op.x1 - 0.6, faceY - 0.45]);
    } else lights.push([cx, faceY - 0.45]);
  }
  for (const [x, z] of lights) if (x > BAL.x0 + 0.1 && x < BAL.x1 - 0.1) downlight(put, x, PARK.band1, z);

  // Coach lanterns: either side of the entry arch, outer side of each arched window, and on
  // the narrow pier at the right of the first shop (renders (2) and (3)).
  const entry = ops.find((o) => o.kind === "entry");
  const wins = ops.filter((o) => o.kind === "window").sort((a, b) => a.x0 - b.x0);
  // Pots with palms on the narrow piers flanking the door and the vitrinas, a black lantern
  // above each pot (render frontal).
  const stx = ops.filter((o) => o.kind === "store").sort((p, q) => p.x0 - q.x0);
  const potX: number[] = [];
  // centred on the pier that is left beside the ring and its quoin teeth, so the lantern
  // (±0.08 m, roof corners) never touches the brick (render frontal: lantern on the stucco)
  const RO = RING + QUOIN_TOOTH;
  if (wins[0] && stx[0]) potX.push((wins[0].x1 + RO + stx[0].x0) / 2);
  if (stx[0] && entry) potX.push((stx[0].x1 + entry.x0 - RO) / 2);
  if (entry && stx[1]) potX.push((entry.x1 + RO + stx[1].x0) / 2);
  if (stx.length > 1 && wins[1]) potX.push((stx[stx.length - 1].x1 + wins[1].x0 - RO) / 2);
  for (const x of potX) {
    wallLantern(put, x, PARK.lantern - 0.1, faceY, -1, 0.8);
    pottedPalm(lifted(put, sidewalkZ(x - 0.37)), x, -0.5);
  }

  // Shop-number plates beside each shop front.
  const stores = ops.filter((o) => o.kind === "store").sort((a, b) => a.x0 - b.x0);
  const plateX = [
    stores[0] && wins[0] ? (wins[0].x1 + RO + stores[0].x0) / 2 : null,
    stores[1] && wins[1] ? (stores[1].x1 + wins[1].x0 - RO) / 2 : null,
  ];
  ["101", "102"].forEach((id, i) => {
    const x = plateX[i];
    if (x !== null) pending.push(numberPlate(id, x, 1.8, faceY - 0.035, 0.28)); // fits the pier beside the quoins
  });

  // Andén along the park front (architect's SketchUp, 3-dic-2026): it follows the slope of the
  // park, from P-0 (N+0.00, right) down to P-1 (N-1.00, left), with a two-step edge toward the
  // street that follows the same slope, a stucco plinth under the facade, and the ramp (below).
  buildSidewalk(put);

  // Low brick planters at the sides of the shop fronts and under the left arched window;
  // cream bowls with palms flanking the entry and the arched door (renders).
  // On the sloped andén the planters step up module by module (flat top, base on the andén).
  if (wins[0]) steppedPlanter(put, X0 + 0.15, wins[0].x1 - 0.1, -0.95, faceY - 0.05, true);
  // Right shop: low brick planter with dense shrubs right in front of the glass (render frontal).
  if (stores[1]) steppedPlanter(put, stores[1].x0 + 0.1, stores[1].x1 - 0.1, -0.8, faceY - 0.04, true, true);
}

/**
 * Recessed downlight: white disc in the soffit and a painted warm wash on the wall below it.
 * The wash is an additive card, not a dynamic light: no per-light shader cost and no
 * driver-dependent lighting (see docs/PENDIENTES.md, pantalla negra en GPU reales).
 * wall: the wall plane the light washes (z of its face) and the side it faces (-1 park/-z).
 */
function downlight(put: Put, x: number, y: number, z: number, wall?: { z: number; dir: number; axis?: "x" | "z" }) {
  const disc = new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16);
  disc.translate(x, y - 0.005, z);
  put("glow", disc);
  const w = wall ?? { z: 0, dir: -1 };
  lightCard(put, "wash", x, y - 0.05 - 0.8, w.z + w.dir * 0.012, 1.3, 1.6, w.axis ?? "z");
}

/** Additive light card on a wall: axis "z" = wall normal along z, "x" = normal along x. */
function lightCard(put: Put, kind: "wash" | "halo", u: number, yc: number, plane: number, w: number, h: number, axis: "x" | "z") {
  const g = new THREE.PlaneGeometry(w, h);
  if (axis === "x") g.rotateY(Math.PI / 2);
  g.translate(axis === "z" ? u : plane, yc, axis === "z" ? plane : u);
  g.userData.uvDone = true;
  put(kind, g);
}

/**
 * Park shop front as drawn on AR_06: glass from 0.028 to the 3.474 frame, head 3.503, a
 * full-width transom bar 2.273–2.330 and one centred mullion below it. Thin bronze frame.
 */
function vitrina2(put: Put, x0: number, x1: number) {
  const y = 0.075;
  const H = PARK.storeHead;
  const F = VITRINA_BOTTOM_RAIL;
  const [t0, t1] = PARK.transom;
  put("glass", box(x0 + F, F, y - 0.008, x1 - F, PARK.glassTop, y + 0.008));
  put("frame", box(x0, VITRINA_GLASS_BOTTOM, y - 0.03, x0 + F, H, y + 0.03));
  put("frame", box(x1 - F, VITRINA_GLASS_BOTTOM, y - 0.03, x1, H, y + 0.03));
  put("frame", box(x0, VITRINA_GLASS_BOTTOM, y - 0.03, x1, F, y + 0.03));
  put("frame", box(x0, PARK.glassTop, y - 0.03, x1, H, y + 0.03));
  put("frame", box(x0, t0, y - 0.03, x1, t1, y + 0.03));
  const m = (x0 + x1) / 2;
  put("frame", box(m - 0.02, F, y - 0.03, m + 0.02, t0, y + 0.03));
}

/** Hinges of the two park-door leaves [plan x, plan y, sign, leaf length]; animated meshes. */
const DOOR_HINGES: Record<string, [number, number, number, number, number?]> = Object.fromEntries(
  DOORS.flatMap((d) => d.leaves.map((l) => [l.id, [l.pivot[0], l.pivot[1], l.sign, l.len, l.baseYaw] as [number, number, number, number, number]])),
);

/** Brick quoins on the two jamb reveals (alternating 26 / 13 cm blocks, 1.2 cm proud) and a soffit course. */
/** One quoin course on a jamb reveal; the bottom is clipped to the ramp so nothing floats above it. */
function quoinCourse(put: Put, xA: number, xB: number, h0: number, h1: number, y0: number, y1: number) {
  const xJ = Math.abs(xA - ENTRY.x0) < 0.05 || Math.abs(xB - ENTRY.x0) < 0.05 ? ENTRY.x0 : ENTRY.x1;
  const n = 6;
  const ys: number[] = [];
  const bs: number[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const b = Math.max(h0, rampVisualZ(xJ, y) + 0.002);
    if (b < h1 - 0.004) {
      ys.push(y);
      bs.push(b);
    }
  }
  if (ys.length < 2) return;
  const s = new THREE.Shape();
  s.moveTo(ys[0], bs[0]);
  for (let i = 1; i < ys.length; i++) s.lineTo(ys[i], bs[i]);
  s.lineTo(ys[ys.length - 1], h1);
  s.lineTo(ys[0], h1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.abs(xB - xA), bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(Math.max(xA, xB), 0, 0);
  put("brick", g);
}

/** Recess side wall of the DWG (or the 0–0.15 facade thickness): bottom follows the ramp. */
function slopedRecessWall(put: Put, xA: number, xB: number, yA: number, yB: number) {
  const xInner = Math.abs(xA - ENTRY.x0) < Math.abs(xB - ENTRY.x0) ? xA : (Math.abs(xA - ENTRY.x1) < Math.abs(xB - ENTRY.x1) ? xA : Math.min(xA, xB));
  const bottom = (y: number) => recessWallBottom(xInner, y) - RECESS_WALL_INTO;
  const ys = yA < RAMP.y1 && yB > RAMP.y1 ? [yA, RAMP.y1, yB] : [yA, yB];
  const s = new THREE.Shape();
  s.moveTo(ys[0], bottom(ys[0]));
  for (let i = 1; i < ys.length; i++) s.lineTo(ys[i], bottom(ys[i]));
  s.lineTo(ys[ys.length - 1], SLAB);
  s.lineTo(ys[0], SLAB);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.abs(xB - xA), bevelEnabled: false });
  // shape (plan y, height) extruded along +Z; rotate so X is the wall thickness.
  g.rotateY(-Math.PI / 2);
  g.translate(Math.max(xA, xB), 0, 0);
  put("stucco", g);
}

function isRecessSideWall(ring: number[][]) {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const left = Math.abs(x1 - ENTRY.x0) < 0.02 && Math.abs(x0 - (ENTRY.x0 - 0.15)) < 0.02;
  const right = Math.abs(x0 - ENTRY.x1) < 0.02 && Math.abs(x1 - (ENTRY.x1 + 0.15)) < 0.02;
  return (left || right) && Math.abs(y0 - 0.15) < 0.02 && Math.abs(y1 - RECESS_WALL_Y1) < 0.02;
}

function entryReturns(put: Put, x0: number, x1: number, spring: number) {
  const rand = rng(4417);
  const course = 0.075;
  const proud = 0.012;
  // Courses start at the ramp (not at N+0.00, which would float above it) and go up the reveal.
  const h0 = Math.min(rampVisualZ(x0, 0), rampVisualZ(x1, 0)) - course;
  for (let i = 0, h = h0; h + course <= spring - 0.02; i++, h += course) {
    const len = i % 2 === 0 ? 0.26 : 0.13;
    const j = 0.003 * (rand() - 0.5);
    quoinCourse(put, x0, x0 + proud, h, h + course, 0, len + j);
    quoinCourse(put, x1 - proud, x1, h, h + course, 0, len - j);
  }
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - r, spring);
  s.absarc(cx, spring, r, Math.PI, 0, true);
  s.lineTo(cx + r - proud, spring);
  s.absarc(cx, spring, r - proud, 0, Math.PI, false);
  s.lineTo(cx - r, spring);
  put("brick", extrudeZ(s, 0.0, 0.26, 32));
}

/**
 * Entry arch: recessed vestibule that holds the ramp (SketchUp 3-dic-2026: the ramp is inside the arch, from
 * the facade plane to the DWG door line y = 1.75) and at the
 * door line the double door of the DWG (blocks *U801/*U800) as the render draws it: two
 * wood leaves with glass that meet in the middle and fill the whole arch with their arched
 * heads. No centre post, no transom and no fanlight: with both leaves open the opening is
 * completely clear (user, 3-dic). The 0.115 m "centre post" of the blocks is read as the two
 * meeting stiles. Hinges at the drawn jambs (x 16.646 / 18.774), swing 90° inward. Low wood
 * panel 0.294–0.702 and glass 0.840–2.155 as on AR_06; plain wood arched head above the glass.
 * Closed by default; main.ts opens them as you approach.
 */
function entryVestibule(put: Put, x0: number, x1: number, spring: number) {
  const cx = (x0 + x1) / 2;
  const back = RAMP.y1; // frame face of the door: where the ramp ends at N+0.00
  const S = DOOR_SHIFT;
  const dl = audit.doors.filter((d) => d.bbox[1] < 3 && d.bbox[3] < 3).sort((p, q) => p.bbox[0] - q.bbox[0]);
  const [L, Rr] = dl;
  // Recess: the ramp (buildSidewalk) fills it from the facade plane to the door line. Under the
  // side walls the stucco goes down to the ramp; the DWG walls (y 0.15–2.90) are extended to the
  // door frame, in stucco like the rest of the front (client: close the recess with side walls).
  put("plaza", box(x0 + 0.05, 0.045, back - 0.02, x1 - 0.05, 0.046, back + 0.17)); // threshold, flush with the floor finish
  // Side walls: stucco from the facade plane to the end of the DWG walls, bottom following the
  // sloped ramp (no floating strip, no baseboard, no horizontal shelf at N+0.00).
  put("stucco", extrudeZ(spandrel(x0, x1, spring, SOFFIT), back, back + 0.15));
  // Brick returns of the arch (quoins) on the jamb reveals, sitting on the ramp, and a brick course on the soffit.
  entryReturns(put, x0, x1, spring);
  const r = (x1 - x0) / 2;
  // side jambs only (the middle element of the blocks is not built: no post)
  for (const d of dl) for (const j of d.jambs) if (Math.abs((j[0] + j[2]) / 2 - cx) > 0.2) put("woodDark", box(j[0], 0.0, j[1] + S, j[2], spring, j[3] + S));
  // arched wood casing round the opening on the vestibule face of the inner wall
  put("woodDark", extrudeZ(archSurround(x0, x1, spring, 0.06, 0.0), back - 0.02, back + 0.005, 32));
  // leaves (hinge at the jamb, closed along the door line, meeting at the axis)
  const legs: Array<[string, (typeof dl)[number], number]> = [["leafL", L, 1], ["leafR", Rr, -1]];
  const rr = r - 0.012; // 12 mm clearance under the arch
  for (const [name, d, k] of legs) {
    const o = d.leafOpen; // drawn open: thin rectangle along +y
    const hx = (o[0] + o[2]) / 2;
    const len = Math.abs(cx - hx) - 0.004;
    const T = (o[2] - o[0]) / 2;
    // height of the arch above the leaf at distance u from the hinge
    const head = (u: number) => spring + Math.sqrt(Math.max(0, rr * rr - (hx + k * u - cx) ** 2));
    const X = (a: number, b: number) => [Math.min(k * a, k * b), Math.max(k * a, k * b)] as const;
    const P = (mat: string, a: number, y0: number, b: number, y1: number, dd = T) => {
      const [u0, u1] = X(a, b);
      put(`${name}:${mat}`, box(u0, y0, -dd, u1, y1, dd));
    };
    // planar piece between y0 and the arch (or yTop), from u=a to u=b, thickness ±dd
    const arched = (mat: string, a: number, b: number, y0: number, inset: number, dd = T) => {
      const s = new THREE.Shape();
      s.moveTo(k * a, y0);
      s.lineTo(k * b, y0);
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const u = b + ((a - b) * i) / n;
        s.lineTo(k * u, head(u) - inset);
      }
      s.lineTo(k * a, y0);
      put(`${name}:${mat}`, extrudeZ(s, -dd, dd, 24));
    };
    const [p0, p1] = EL.doorPanelLow;
    const [g0, g1] = EL.doorGlass;
    const SW = 0.12; // stile width
    P("wood", 0, 0.02, SW, head(SW) - 0.001); // hinge stile up to the arch
    P("wood", len - SW, 0.02, len, head(len - SW) - 0.001); // meeting stile
    P("wood", SW, 0.02, len - SW, p0); // bottom rail
    P("woodDark", SW + 0.04, p0, len - SW - 0.04, p1, T * 0.6); // low panel
    P("wood", SW, p1, len - SW, g0); // lock rail
    P("glass", SW, g0, len - SW, g1, 0.008);
    P("wood", SW, g1, len - SW, g1 + 0.12); // rail over the glass
    // arched head: plain wood panel with a wood edge band following the arch
    arched("wood", SW, len - SW, g1 + 0.12, 0.0);
    arched("woodDark", SW + 0.05, len - SW - 0.05, g1 + 0.17, 0.07, T * 0.6);
    P("lamp", len - 0.17, 1.0, len - 0.14, 1.25, T + 0.03); // pull handle
  }
  put("lamp", box(cx - 0.12, SOFFIT - 0.05, back * 0.5 - 0.1, cx + 0.12, SOFFIT, back * 0.5 + 0.1));
  put("glow", box(cx - 0.09, SOFFIT - 0.09, back * 0.5 - 0.07, cx + 0.09, SOFFIT - 0.05, back * 0.5 + 0.07));
}

/** Put wrapper that lifts everything it receives by dy (objects modelled on a flat base). */
function lifted(put: Put, dy: number): Put {
  return (n, g) => {
    g.translate(0, dy, 0);
    put(n, g);
  };
}

/** x breakpoints of the andén profile inside [xa, xb]. */
function profileXs(xa: number, xb: number) {
  return [xa, ...SIDEWALK_PTS.map((p) => p[0]).filter((x) => x > xa + 1e-6 && x < xb - 1e-6), xb];
}

/**
 * Slab whose top follows the andén (minus `drop`, plus `lift`), `thick` thick, across plan y in
 * [y0, y1]. The profile is a polygon in (x, height) extruded along y.
 */
function slopedSlab(put: Put, mat: string, xa: number, xb: number, y0: number, y1: number, drop: number, thick: number, lift = 0) {
  const xs = profileXs(xa, xb);
  const top = (x: number) => sidewalkZ(x) - drop + lift;
  const s = new THREE.Shape();
  s.moveTo(xs[0], top(xs[0]) - thick);
  s.lineTo(xs[xs.length - 1], top(xs[xs.length - 1]) - thick);
  for (let i = xs.length - 1; i >= 0; i--) s.lineTo(xs[i], top(xs[i]));
  put(mat, extrudeZ(s, y0, y1, 1));
}

/** Plinth between the andén and N+0.00: top at 0, bottom `into` below the andén. */
function plinth(put: Put, mat: string, xa: number, xb: number, y0: number, y1: number, into = 0.06) {
  const xs = profileXs(xa, xb);
  const s = new THREE.Shape();
  s.moveTo(xs[0], sidewalkZ(xs[0]) - into);
  s.lineTo(xs[xs.length - 1], sidewalkZ(xs[xs.length - 1]) - into);
  s.lineTo(xs[xs.length - 1], 0);
  s.lineTo(xs[0], 0);
  put(mat, extrudeZ(s, y0, y1, 1));
}

/**
 * Ramp top, inside the arch recess: warped ruled surface (z = andén * (1 - t)) from the facade plane
 * (flush with the andén) to the door line (floor finish level). Same material and UV mapping (world
 * x/z box projection) as the interior floor, so the porcelain joints continue; no reflection on it.
 */
function rampSurface(put: Put) {
  const pos: number[] = [];
  const inset = 0.012; // tuck under the stucco so the diagonal has no gap or ledge
  for (const v of rampVertices()) {
    const x = v[0] <= (RAMP.x0 + RAMP.x1) / 2 ? v[0] - inset : v[0] + inset;
    pos.push(x, v[1], v[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  put(RAMP_MATERIAL, g);
  // Solid fill under the whole ramp, down to RAMP_FILL_BOTTOM; under it the S1 ceiling has a
  // drop (parkingScene.ts) so the fill does not hang into the basement.
  put("concrete", box(RAMP.x0 - 0.02, RAMP_FILL_BOTTOM, RAMP.y0, RAMP.x1 + 0.02, rampZ(RAMP.x0, RAMP.y0) - 0.012, RAMP.y1));
}

/** Bottom of the solid fill under the entrance ramp (parking ceiling side). */
export const RAMP_FILL_BOTTOM = -0.62;

/** Andén, two steps, street, plinth, ramp and curbs of the park front. */
function buildSidewalk(put: Put) {
  // andén (paving) and the two risers (concrete) of the edge toward the street
  slopedSlab(put, "andenTile", ANDEN_X0, ANDEN_X1, ANDEN_Y, 0, 0, 0.35);
  slopedSlab(put, "andenTile", ANDEN_X0, ANDEN_X1, STREET_Y, ANDEN_Y, STEP_RISER, 0.35);
  slopedSlab(put, "concrete", ANDEN_X0, ANDEN_X1, ANDEN_Y - 0.03, ANDEN_Y, 0, STEP_RISER);
  slopedSlab(put, "concrete", ANDEN_X0, ANDEN_X1, STREET_Y - 0.03, STREET_Y, STEP_RISER, STEP_RISER);
  // street: asphalt following the slope with a brick gutter line and the white edge line
  slopedSlab(put, "asphalt", -10, W + 10, -26, STREET_Y - 0.45, STREET_DROP, 0.4);
  slopedSlab(put, "brick", -10, W + 10, STREET_Y - 0.45, STREET_Y - 0.03, STREET_DROP, 0.4, 0.004);
  slopedSlab(put, "lineWhite", -10, W + 10, -9.3, -9.18, STREET_DROP, 0.02, 0.008);
  // plinth (stucco) under the facade and as the retaining face west of it; open at the arch
  plinth(put, "stucco", 0, ENTRY.x0, -0.05, 0);
  plinth(put, "stucco", ENTRY.x1, FACADE_X1, -0.05, 0);
  // ramp to the entrance
  rampSurface(put);
}

function steppedPlanter(put: Put, x0: number, x1: number, z0: number, z1: number, flowers: boolean, dense = false) {
  const n = Math.max(1, Math.ceil((x1 - x0) / 1.3));
  for (let i = 0; i < n; i++) {
    const xa = x0 + ((x1 - x0) * i) / n;
    const xb = x0 + ((x1 - x0) * (i + 1)) / n;
    brickPlanter(lifted(put, sidewalkZ(xa)), xa, xb, z0, z1, flowers, dense);
  }
}

/** Low brick planter with a cream coping, filled with shrubs (flowering ones in front). */
function brickPlanter(put: Put, x0: number, x1: number, z0: number, z1: number, flowers: boolean, dense = false) {
  put("brick", box(x0, 0.0, z0, x1, 0.4, z1));
  put("concrete", box(x0 - 0.02, 0.4, z0 - 0.02, x1 + 0.02, 0.44, z1 + 0.02));
  put("soil", box(x0 + 0.08, 0.44, z0 + 0.08, x1 - 0.08, 0.45, z1 - 0.08));
  const n = Math.max(2, Math.round((x1 - x0) / (dense ? 0.3 : 0.42)));
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.2 + ((x1 - x0 - 0.4) * (i + 0.5)) / n;
    const z = (z0 + z1) / 2 + 0.08 * Math.sin(i * 2.1);
    shrub(put, x, z, 0.44, dense ? 0.3 : 0.27, (dense ? 0.42 : 0.5) + 0.12 * Math.abs(Math.sin(i * 1.7)), flowers && i % 2 === 0, i * 13 + Math.round(x * 10));
  }
}

/** Shrub of crossed alpha cards. */
function shrub(put: Put, x: number, z: number, y0: number, r: number, h: number, flowers: boolean, seed: number) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cards = 9;
  for (let i = 0; i < cards; i++) {
    const w = r * (1.5 + 0.6 * rnd());
    const hh = h * (0.75 + 0.35 * rnd());
    const g = new THREE.PlaneGeometry(w, hh);
    g.translate(0, hh / 2, 0);
    g.rotateX((rnd() - 0.5) * 0.5);
    g.rotateY((i / cards) * Math.PI + rnd() * 0.4);
    g.translate(x + (rnd() - 0.5) * r * 0.6, y0 - 0.03, z + (rnd() - 0.5) * r * 0.6);
    g.userData.uvDone = true;
    put(flowers && i % 3 === 0 ? "foliageFlower" : "foliage", g);
  }
}

/** Cream round bowl (render) with an areca palm of bent frond cards. */
function pottedPalm(put: Put, x: number, z: number) {
  const prof = [
    [0.0, 0.0], [0.2, 0.0], [0.28, 0.05], [0.34, 0.16], [0.36, 0.3], [0.37, 0.34], [0.33, 0.34],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const pot = new THREE.LatheGeometry(prof, 28);
  pot.translate(x, 0.04, z);
  put("matera", pot);
  put("soil", new THREE.CylinderGeometry(0.33, 0.33, 0.02, 20).translate(x, 0.35, z));
  shrub(put, x, z, 0.36, 0.25, 0.32, false, Math.round(x * 31));
  const fronds = 14;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.4 * Math.sin(i * 3.7);
    const L = 0.7 + 0.35 * Math.abs(Math.sin(i * 2.3));
    const e0 = 1.05 + 0.35 * Math.cos(i * 1.9);
    const g = new THREE.PlaneGeometry(0.3, L, 1, 8);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const lx = p.getX(k);
      const s = p.getY(k) + L / 2; // 0..L along the frond
      const th = e0 - 1.5 * (s / L) * (s / L);
      // integrate the bent spine
      let yy = 0;
      let zz = 0;
      const steps = 8;
      for (let q = 0; q < steps; q++) {
        const sq = (s * (q + 0.5)) / steps;
        const t = e0 - 1.5 * (sq / L) * (sq / L);
        yy += Math.sin(t) * (s / steps);
        zz += Math.cos(t) * (s / steps);
      }
      void th;
      p.setXYZ(k, lx * (1 - 0.4 * (s / L)), yy, zz);
    }
    g.rotateY(a);
    g.translate(x, 0.5, z);
    g.userData.uvDone = true;
    put("frond", g);
  }
  put("trunk", new THREE.CylinderGeometry(0.025, 0.035, 0.25, 6).translate(x, 0.45, z));
}

/** Arched window / door: thin dark frame, one vertical mullion, horizontal muntins. */
function archWindow(put: Put, x0: number, x1: number, spring: number, base = 0, isDoor = false) {
  const y0 = 0.05;
  const y1 = 0.09;
  const F = 0.045;
  const r = (x1 - x0) / 2 - F;
  const cx = (x0 + x1) / 2;
  put("glass", extrudeZ(archShape(x0 + 0.02, x1 - 0.02, base, spring), y0 + 0.012, y1 - 0.012, 22));
  put("frame", extrudeZ(archSurround(x0 + F, x1 - F, spring, F, base), y0, y1, 22));
  put("frame", box(x0, base, y0, x1, base + EL.windowBottom + 0.024, y1));
  put("frame", box(cx - 0.018, base, y0 + 0.005, cx + 0.018, spring + r, y1 - 0.005));
  // Rails between the four rows of AR_06 and the head bar at the spring.
  const rows = EL.windowRows as number[][];
  for (let i = 0; i < rows.length - 1; i++) put("frame", box(x0 + F, rows[i][1], y0 + 0.005, x1 - F, rows[i + 1][0], y1 - 0.005));
  put("frame", box(x0 + F, rows[rows.length - 1][1], y0 + 0.005, x1 - F, spring + 0.028, y1 - 0.005));
  if (isDoor) {
    // glazed door: lever handle at 0.90–1.13 on the meeting stile (AR_06)
    put("lamp", box(cx + 0.03, 0.9, y0 - 0.05, cx + 0.05, 1.13, y0 - 0.01));
    put("lamp", box(cx + 0.03, 1.0, y0 - 0.06, cx + 0.15, 1.025, y0 - 0.04));
  }
}

/**
 * Black coach lantern (renders): wall plate, scrolled arm, tapered four-pane body glowing
 * warm, pyramid roof with finial, drip bottom. dir = -1 sticks out towards -z (park).
 */
function wallLantern(put: Put, x: number, y: number, face: number, dir = -1, halo = 1.3) {
  const Z = (k: number) => face - dir * k; // k < 0: away from the wall
  put("lamp", box(x - 0.045, y - 0.12, Z(-0.02), x + 0.045, y + 0.16, Z(0)));
  put("lamp", box(x - 0.015, y + 0.1, Z(-0.2), x + 0.015, y + 0.13, Z(-0.02)));
  const scroll = new THREE.TorusGeometry(0.05, 0.008, 4, 12, Math.PI);
  scroll.rotateY(Math.PI / 2);
  scroll.translate(x, y + 0.06, Z(-0.08));
  put("lamp", scroll);
  const cx = Z(-0.2);
  // body: frustum (wider at the top) with corner posts, glass glowing
  const body = new THREE.CylinderGeometry(0.085, 0.065, 0.26, 4, 1, true);
  body.rotateY(Math.PI / 4);
  body.translate(x, y - 0.05, cx);
  put("glow", body);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = new THREE.CylinderGeometry(0.007, 0.007, 0.27, 4);
    post.rotateZ(dx * -0.075);
    post.rotateX(dz * 0.075);
    post.translate(x + dx * 0.054, y - 0.05, cx + dz * 0.054);
    put("lamp", post);
  }
  put("lamp", box(x - 0.07, y + 0.08, cx - 0.07, x + 0.07, y + 0.1, cx + 0.07));
  const roof = new THREE.ConeGeometry(0.11, 0.12, 4);
  roof.rotateY(Math.PI / 4);
  roof.translate(x, y + 0.16, cx);
  put("lamp", roof);
  put("lamp", new THREE.SphereGeometry(0.018, 8, 6).translate(x, y + 0.235, cx));
  const bottom = new THREE.ConeGeometry(0.06, 0.07, 4);
  bottom.rotateX(Math.PI);
  bottom.rotateY(Math.PI / 4);
  bottom.translate(x, y - 0.215, cx);
  put("lamp", bottom);
  // warm halo on the wall behind the lantern (additive card, no dynamic light)
  lightCard(put, "halo", x, y - 0.05, face + dir * 0.012, halo, 1.3, "z");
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
  const sill = 0.02; // client 3-dic-2026: glass of the rear arches goes to the floor, no brick sill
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
      const shop = SHOP_DOORS.find((d) => d.edge === "rear" && d.bbox[0] >= bay.x0 - 0.05 && d.bbox[2] <= bay.x1 + 0.05);
      put("stucco", extrudeZ(spandrel(bay.x0, bay.x1, spring, 3.5), y, y + 0.15));
      brickRing(put, bay.x0, bay.x1, spring, 0.255, face, face + 0.088, sill);
      const glass = archShape(bay.x0 + 0.05, bay.x1 - 0.05, sill, spring);
      if (shop) {
        const hole = new THREE.Path();
        hole.moveTo(shop.bbox[0], sill);
        hole.lineTo(shop.bbox[2], sill);
        hole.lineTo(shop.bbox[2], SHOP_DOOR_HEAD);
        hole.lineTo(shop.bbox[0], SHOP_DOOR_HEAD);
        hole.lineTo(shop.bbox[0], sill);
        glass.holes.push(hole);
      }
      put("glass", extrudeZ(glass, y + 0.08, y + 0.1, 24));
      // Black aluminium: perimeter, one transom at the spring, three mullions.
      put("frameBlack", extrudeZ(archSurround(bay.x0 + 0.05, bay.x1 - 0.05, spring, 0.05, sill), y + 0.06, y + 0.12, 24));
      put("frameBlack", box(bay.x0 + 0.05, spring - 0.02, y + 0.06, bay.x1 - 0.05, spring + 0.02, y + 0.12));
      const cx = (bay.x0 + bay.x1) / 2;
      const hitsDoor = (x: number) => shop && x > shop.bbox[0] - 0.03 && x < shop.bbox[2] + 0.03;
      if (!hitsDoor(cx)) put("frameBlack", box(cx - 0.025, sill, y + 0.06, cx + 0.025, spring + r - 0.05, y + 0.12));
      for (const f of [0.25, 0.75]) {
        const x = bay.x0 + (bay.x1 - bay.x0) * f;
        if (!hitsDoor(x)) put("frameBlack", box(x - 0.02, sill, y + 0.06, x + 0.02, spring, y + 0.12));
      }
      // Slim black bottom rail at the floor; no brick sill (client 3-dic-2026).
      put("frameBlack", box(bay.x0 + 0.04, 0.0, y + 0.06, bay.x1 - 0.04, VITRINA_BOTTOM_RAIL, y + 0.12));
      if (shop) {
        put("frameBlack", box(shop.bbox[0] - 0.04, 0.02, y + 0.06, shop.bbox[0], SHOP_DOOR_HEAD, y + 0.12));
        put("frameBlack", box(shop.bbox[2], 0.02, y + 0.06, shop.bbox[2] + 0.04, SHOP_DOOR_HEAD, y + 0.12));
        put("frameBlack", box(shop.bbox[0], SHOP_DOOR_HEAD - 0.04, y + 0.06, shop.bbox[2], SHOP_DOOR_HEAD, y + 0.12));
        shopLeaf(put, shop, "frameBlack");
      }
    } else {
      put("stucco", box(bay.x0, 2.7, y, bay.x1, 3.5, y + 0.15));
      put("frameBlack", box(bay.x0, 0.02, y + 0.04, bay.x0 + 0.06, 2.7, y + 0.14));
      put("frameBlack", box(bay.x1 - 0.06, 0.02, y + 0.04, bay.x1, 2.7, y + 0.14));
      put("frameBlack", box(bay.x0, 2.64, y + 0.04, bay.x1, 2.7, y + 0.14));
    }
  }
  for (const bay of geom.rearBays.filter((b) => b.kind === "arch")) {
    const x = bay.x1 + 0.255 + QUOIN_TOOTH + 0.17; // ring + teeth + lantern half width + clearance
    if (x < xb - 0.3) wallLantern(put, x, 2.3, face + 0.07, 1, 0.9);
  }

  // Terrace railing over the retaining wall, open at the arrival of the side stair (no planter there).
  const railY = D - 0.12;
  const cuts: Array<[number, number]> = [];
  cuts.push([ARRIVAL.x0, ARRIVAL.x1]); // empty gap at the stair arrival + the stair cut (t40)
  for (const d of SHOP_DOORS) if (d.edge === "rear") cuts.push([d.bbox[0] - 0.15, d.bbox[2] + 0.15]);
  cuts.sort((a, b) => a[0] - b[0]);
  const runs: Array<[number, number]> = [];
  let cursor = xa;
  for (const [c0, c1] of cuts) {
    if (c0 > cursor + 0.05) runs.push([cursor, c0]);
    cursor = Math.max(cursor, c1);
  }
  if (xb - cursor > 0.05) runs.push([cursor, xb]);
  for (const [a, b] of runs) {
    put("lamp", box(a, 0.98, railY - 0.025, b, 1.02, railY + 0.025));
    put("lamp", box(a, 0.12, railY - 0.015, b, 0.15, railY + 0.015));
    for (let x = a; x <= b + 1e-6; x += 0.12) put("lamp", box(x - 0.008, 0.12, railY - 0.008, x + 0.008, 0.98, railY + 0.008));
    for (let x = a; x <= b + 1e-6; x += Math.max(0.6, (b - a) / Math.ceil((b - a) / 1.5))) {
      put("lamp", box(x - 0.025, 0.0, railY - 0.025, x + 0.025, 1.04, railY + 0.025));
    }
    // Brick planter at the foot of the railing, with hanging plants (render).
    // slim (0.26 m) so the 1 m terrace stays walkable from the stair arrival (t40)
    put("brick", box(a, 0.0, railY - 0.32, b, 0.42, railY - 0.06));
    put("soil", box(a + 0.06, 0.42, railY - 0.27, b - 0.06, 0.45, railY - 0.11));
    for (let x = a + 0.3; x < b - 0.2; x += 0.5) {
      shrub(put, x, railY - 0.19, 0.44, 0.16, 0.38, false, Math.round(x * 17));
      // trailing plants spilling over the railing (render-posterior)
      if (Math.round(x * 2) % 3 === 0) {
        const g = new THREE.PlaneGeometry(0.26, 0.9);
        g.rotateX(Math.PI);
        g.translate(x, 0.0, railY + 0.03);
        g.userData.uvDone = true;
        put("frond", g);
      }
    }
  }
}

/**
 * Side stair of the rear (Andrea's SketchUp, video-t40 0:46–0:50): in a 1.00 m strip set back
 * behind the street face line, cut into the terrace. Foot landing at the east corner one riser
 * above the street (N−1.53), entered from the street; the flight climbs toward −x to the terrace
 * N+0.00. Solid concrete with stone treads; no metal railing, the street side is the stair's own
 * solid flank (Andrea). Plain render on the back of the cut under the storefront and at the end.
 */
function buildStair(put: Put) {
  const { xTop, xFoot, footX0, footZ, y0, yOut } = sideStair;
  for (let i = 1; i <= STAIR_STEPS - 2; i++) {
    const xa = xTop + (i - 1) * STAIR_TREAD;
    const xb = xa + STAIR_TREAD;
    const top = -STAIR_RISER * i;
    put("concrete", box(xa, streetZ(xb) - 0.3, y0, xb, top - 0.04, yOut));
    put("stone", box(xa - 0.02, top - 0.04, y0, xb, top, yOut + 0.02));
  }
  // foot landing at the corner, one riser above the street
  put("concrete", box(footX0, streetZ(footX0) - 0.3, y0, xFoot, footZ - 0.04, yOut));
  put("stone", box(footX0 - 0.02, footZ - 0.04, y0, xFoot, footZ, yOut + 0.02));
  // back of the cut (under the storefront of the last arch) and the east end wall
  put("stucco", box(xTop, footZ - 0.2, y0 - 0.06, xFoot + 0.2, 0.0, y0));
  put("stucco", box(xFoot, streetZ(xFoot) - 0.3, y0 - 0.06, xFoot + 0.22, 0.0, yOut));
  put("stone", box(xFoot, -0.04, y0 - 0.06, xFoot + 0.22, 0.0, yOut));
}

/** Put wrapper that rotates geometry about Y (plan frame) and moves it to (x, z). */
function placed(put: Put, x: number, z: number, angle: number): Put {
  return (n, g) => {
    g.rotateY(angle);
    g.translate(x, 0, z);
    put(n, g);
  };
}

/** Coach lantern on any vertical face; (nx, nz) is the outward normal in plan (z = plan y). */
function lanternAt(put: Put, x: number, y: number, z: number, nx: number, nz: number) {
  wallLantern(placed(put, x, z, Math.atan2(-nx, -nz)), 0, y, 0, -1);
}

/** Soffit downlight in a covered area: disc in the ceiling and a warm pool on the floor. */
function ceilingLight(put: Put, x: number, z: number) {
  const disc = new THREE.CylinderGeometry(0.075, 0.075, 0.015, 18);
  disc.translate(x, SOFFIT - 0.008, z);
  put("glow", disc);
  const ring = new THREE.TorusGeometry(0.085, 0.008, 4, 18);
  ring.rotateX(Math.PI / 2);
  ring.translate(x, SOFFIT - 0.012, z);
  put("frame", ring);
  const pool = new THREE.PlaneGeometry(1.9, 1.9);
  pool.rotateX(-Math.PI / 2);
  pool.translate(x, 0.052, z);
  pool.userData.uvDone = true;
  put("halo", pool);
}

/** Linear drainage channel with a slotted stainless grate, along x or y. */
function grate(put: Put, a: number, b: number, at: number, axis: "x" | "y", w = 0.16) {
  const g = axis === "x" ? box(a, 0.03, at - w / 2, b, 0.0505, at + w / 2) : box(at - w / 2, 0.03, a, at + w / 2, 0.0505, b);
  put("grate", g);
}

function floorBand(put: Put, x0: number, y0: number, x1: number, y1: number, mat = "borde") {
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
  put(mat, box(x0, 0.03, y0, x1, mat === "borde" ? 0.048 : 0.046, y1));
}

// ------------------------------------------------------------------ referencia Andrea (3-dic-2026)

const frac = (v: number) => v - Math.floor(v);

/** Wooden slat with the grain along its long axis (UVs by hand, random offset per slat). */
function slat(put: Put, mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, seed: number) {
  const g = box(x0, y0, z0, x1, y1, z1).toNonIndexed();
  const size = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
  const axis = size[0] >= size[1] && size[0] >= size[2] ? 0 : size[2] >= size[1] ? 2 : 1;
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  const off = frac(Math.sin(seed * 12.9898) * 43758.5453);
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const na = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2;
    const across = [0, 1, 2].find((k) => k !== axis && k !== na) ?? 0;
    uv[i * 2] = p[axis] / 1.1 + off;
    uv[i * 2 + 1] = p[across] / 0.28 + off * 3;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.uvDone = true;
  put(mat, g);
}

/** Oak slats laid side by side over a rectangle, along its long side. */
function slatTop(put: Put, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, seed: number) {
  const alongX = x1 - x0 >= z1 - z0;
  const cross = alongX ? z1 - z0 : x1 - x0;
  const n = Math.max(1, Math.round(cross / 0.072));
  const w = cross / n;
  for (let k = 0; k < n; k++) {
    const a = k * w + 0.004;
    const b = (k + 1) * w - 0.004;
    if (alongX) slat(put, "oak", x0, y0, z0 + a, x1, y1, z0 + b, seed + k);
    else slat(put, "oak", x0 + a, y0, z0, x0 + b, y1, z1, seed + k);
  }
}

/** Thin cylinder between two points. */
function rod(put: Put, mat: string, a: number[], b: number[], r: number) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L = dir.length();
  if (L < 1e-6) return;
  const g = new THREE.CylinderGeometry(r * 0.8, r, L, 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  put(mat, g);
}

/** Tube along a polyline (rattan bands and ribs). */
function tube(put: Put, mat: string, pts: number[][], r: number, segs = 14) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
  put(mat, new THREE.TubeGeometry(curve, segs, r, 5, false));
}

/** Casters under a rolling box or pot: plate, fork and a black wheel. */
function casters(put: Put, pts: number[][], top: number) {
  for (const [x, z] of pts) {
    put("lamp", box(x - 0.025, top - 0.012, z - 0.025, x + 0.025, top, z + 0.025));
    put("lamp", box(x - 0.006, top - 0.045, z - 0.03, x + 0.006, top - 0.012, z + 0.03));
    put("lamp", new THREE.CylinderGeometry(0.03, 0.03, 0.016, 12).rotateZ(Math.PI / 2).translate(x, top - 0.045, z));
  }
}

/** Wood-clad planter on casters (photos 1 and 2): concrete corner posts and rim, oak slat sides. */
function woodPlanter(put: Put, r: { x0: number; y0: number; x1: number; y1: number }, seed: number) {
  const B = 0.075; // caster height
  const TOP = 0.54;
  const P = 0.05; // corner post
  put("castConcrete", box(r.x0 + 0.02, B, r.y0 + 0.02, r.x1 - 0.02, TOP, r.y1 - 0.02));
  for (const [cx, cz] of [[r.x0, r.y0], [r.x1 - P, r.y0], [r.x0, r.y1 - P], [r.x1 - P, r.y1 - P]]) put("castConcrete", box(cx, B, cz, cx + P, TOP, cz + P));
  put("castConcrete", box(r.x0 - 0.012, TOP, r.y0 - 0.012, r.x1 + 0.012, TOP + 0.04, r.y1 + 0.012));
  const rows = 5;
  const sh = (TOP - B - 0.06) / rows;
  for (let k = 0; k < rows; k++) {
    const y0 = B + 0.03 + k * sh + 0.006;
    const y1 = B + 0.03 + (k + 1) * sh - 0.006;
    slat(put, "oak", r.x0 + P, y0, r.y0 - 0.01, r.x1 - P, y1, r.y0 + 0.02, seed + k);
    slat(put, "oak", r.x0 + P, y0, r.y1 - 0.02, r.x1 - P, y1, r.y1 + 0.01, seed + k + 9);
    slat(put, "oak", r.x0 - 0.01, y0, r.y0 + P, r.x0 + 0.02, y1, r.y1 - P, seed + k + 17);
    slat(put, "oak", r.x1 - 0.02, y0, r.y0 + P, r.x1 + 0.01, y1, r.y1 - P, seed + k + 23);
  }
  casters(put, [[r.x0 + 0.08, r.y0 + 0.08], [r.x1 - 0.08, r.y0 + 0.08], [r.x0 + 0.08, r.y1 - 0.08], [r.x1 - 0.08, r.y1 - 0.08]], B);
  put("soil", box(r.x0 + 0.07, TOP, r.y0 + 0.07, r.x1 - 0.07, TOP + 0.03, r.y1 - 0.07));
  gardenBed(put, { x0: r.x0 + 0.11, y0: r.y0 + 0.11, x1: r.x1 - 0.11, y1: r.y1 - 0.11 }, TOP + 0.03, seed);
  // jasmine spilling over the rim at both ends of the long side
  const aX = r.x1 - r.x0 >= r.y1 - r.y0;
  const mx = (r.x0 + r.x1) / 2;
  const mz = (r.y0 + r.y1) / 2;
  const span = aX ? r.x1 - r.x0 : r.y1 - r.y0;
  for (const t of [-0.3, 0.3]) {
    if (aX) {
      jasmineHang(put, mx + t * span, r.y1, 0, 1, 0.5, TOP + 0.04, 0.34);
      jasmineHang(put, mx + t * span * 0.5, r.y0, 0, -1, 0.5, TOP + 0.04, 0.3);
    } else {
      jasmineHang(put, r.x1, mz + t * span, 1, 0, 0.5, TOP + 0.04, 0.34);
      jasmineHang(put, r.x0, mz + t * span * 0.5, -1, 0, 0.5, TOP + 0.04, 0.3);
    }
  }
}

/** Planter-bench modules (photo 2): light cast-concrete boxes on casters, oak slats wrapping the edge. */
function plantBench(put: Put, b: { x0: number; y0: number; x1: number; y1: number }, seed: number) {
  const alongX = b.x1 - b.x0 >= b.y1 - b.y0;
  const len = alongX ? b.x1 - b.x0 : b.y1 - b.y0;
  const n = Math.max(1, Math.ceil(len / 1.55));
  const gap = 0.03;
  const mod = (len - gap * (n - 1)) / n;
  const B = 0.075;
  const TOP = 0.4;
  for (let m = 0; m < n; m++) {
    const a = m * (mod + gap);
    const r = alongX ? { x0: b.x0 + a, x1: b.x0 + a + mod, y0: b.y0, y1: b.y1 } : { x0: b.x0, x1: b.x1, y0: b.y0 + a, y1: b.y0 + a + mod };
    put("castConcrete", box(r.x0, B, r.y0, r.x1, TOP, r.y1));
    // slats run across the short side over the front part only; the rear strip (against the
    // fountain / planter) is a planting bed. Front face wraps down, the back is a concrete lip.
    const L = alongX ? r.x1 - r.x0 : r.y1 - r.y0;
    const k = Math.max(2, Math.round(L / 0.075));
    const w = L / k;
    const STRIP = 0.14; // planting strip width behind the seat
    const back = 0.03 + STRIP + 0.03;
    if (alongX) {
      for (let i = 0; i < k; i++) {
        const xa = r.x0 + i * w + 0.005;
        const xb = r.x0 + (i + 1) * w - 0.005;
        slat(put, "oak", xa, TOP, r.y0 + back, xb, TOP + 0.028, r.y1 + 0.02, seed + m * 40 + i);
        slat(put, "oak", xa, TOP - 0.09, r.y1 - 0.004, xb, TOP, r.y1 + 0.02, seed + m * 40 + i + 13);
      }
      put("castConcrete", box(r.x0, TOP, r.y0, r.x1, TOP + 0.04, r.y0 + 0.03));
      put("castConcrete", box(r.x0, TOP, r.y0 + 0.03 + STRIP, r.x1, TOP + 0.04, r.y0 + back));
      put("castConcrete", box(r.x0, TOP, r.y0, r.x0 + 0.03, TOP + 0.04, r.y0 + back));
      put("castConcrete", box(r.x1 - 0.03, TOP, r.y0, r.x1, TOP + 0.04, r.y0 + back));
      put("soil", box(r.x0 + 0.03, TOP, r.y0 + 0.03, r.x1 - 0.03, TOP + 0.03, r.y0 + 0.03 + STRIP));
      benchStrip(put, r.x0 + 0.1, r.x1 - 0.1, r.y0 + 0.03, r.y0 + 0.03 + STRIP, TOP + 0.03, seed + m);
    } else throw new Error("plantBench: only benches along x are drawn in the project");
    const inset = 0.09;
    casters(put, [[r.x0 + inset, r.y0 + inset], [r.x1 - inset, r.y0 + inset], [r.x0 + inset, r.y1 - inset], [r.x1 - inset, r.y1 - inset]], B);
  }
}

/** Rattan armchair, back facing +z at angle 0: open woven wrap-around back, black hairpin legs, cream cushion. */
function rattanChair(put: Put, x: number, z: number, angle: number) {
  const p = placed(put, x, z, angle);
  const seatY = 0.42;
  // seat frame (rattan) and open weave
  p("rattan", box(-0.225, seatY - 0.03, -0.205, 0.225, seatY, -0.175));
  p("rattan", box(-0.225, seatY - 0.03, 0.175, 0.225, seatY, 0.205));
  p("rattan", box(-0.225, seatY - 0.03, -0.175, -0.195, seatY, 0.175));
  p("rattan", box(0.195, seatY - 0.03, -0.175, 0.225, seatY, 0.175));
  for (const dx of [-0.1, 0, 0.1]) p("rattan", box(dx - 0.012, seatY - 0.022, -0.175, dx + 0.012, seatY - 0.004, 0.175));
  p("cushion", box(-0.2, seatY, -0.185, 0.2, seatY + 0.055, 0.185));
  // black hairpin legs with a lower ring
  const legs: number[][][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push([[sx * 0.2, seatY - 0.03, sz * 0.17], [sx * 0.255, 0.0, sz * 0.245]]);
  for (const [a, b] of legs) rod(p, "lamp", a, b, 0.0075);
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % 4];
    rod(p, "lamp", [a[0] * 0.228, 0.2, a[1] * 0.208], [b[0] * 0.228, 0.2, b[1] * 0.208], 0.005);
  }
  // wrap-around back: bands and ribs on a half-ellipse (front-left, back centre, front-right)
  const arc = (t: number): [number, number, number] => {
    const th = Math.PI * t;
    const hh = 0.62 + 0.24 * Math.pow(Math.sin(th), 1.4);
    return [-0.235 * Math.cos(th), hh, -0.09 + 0.29 * Math.sin(th)];
  };
  const base = seatY + 0.04;
  for (const f of [0, 0.34, 0.68, 1]) {
    const pts: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const [ax, ah, az] = arc(i / 12);
      pts.push([ax, base + f * (ah - base), az]);
    }
    tube(p, "rattan", pts, f === 1 ? 0.016 : 0.01);
  }
  for (let i = 0; i <= 8; i++) {
    const [ax, ah, az] = arc(i / 8);
    rod(p, "rattan", [ax, seatY, az], [ax, ah, az], 0.0075);
  }
  // arm rests
  for (const sg of [-1, 1]) {
    const pts: number[][] = [];
    for (const [yy, zz] of [[0.64, -0.09], [0.64, -0.01], [0.64, 0.07]]) pts.push([sg * 0.235, yy, zz]);
    tube(p, "rattan", pts, 0.017, 4);
    rod(p, "rattan", [sg * 0.235, seatY, -0.09], [sg * 0.235, 0.64, -0.09], 0.01);
  }
}

/** Bistro table: walnut square top on a black round pedestal (photo 4) or round cream pedestal (photo 3). */
function bistroTable(put: Put, t: { x: number; y: number; r: number }, style: "square" | "round", seed: number) {
  if (style === "square") {
    const h = SQUARE_TABLE / 2;
    const g = box(t.x - h, 0.72, t.y - h, t.x + h, 0.75, t.y + h).toNonIndexed();
    const pos = g.getAttribute("position");
    const uv = new Float32Array(pos.count * 2);
    const off = frac(Math.sin(seed * 78.233) * 43758.5453);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / 0.9 + off;
      uv[i * 2 + 1] = pos.getZ(i) / 0.9 + off * 2 + pos.getY(i) * 4;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.userData.uvDone = true;
    put("walnut", g);
    put("lamp", new THREE.CylinderGeometry(0.032, 0.032, 0.68, 12).translate(t.x, 0.38, t.y));
    put("lamp", new THREE.CylinderGeometry(0.2, 0.22, 0.025, 28).translate(t.x, 0.0425, t.y));
    put("lamp", new THREE.CylinderGeometry(0.075, 0.032, 0.02, 12).translate(t.x, 0.71, t.y));
  } else {
    // light oak top on a cream concrete pedestal, as in photo 3
    put("oak", new THREE.CylinderGeometry(t.r, t.r, 0.035, 40).translate(t.x, 0.7325, t.y));
    put("creamConcrete", new THREE.CylinderGeometry(0.155, 0.175, 0.68, 28).translate(t.x, 0.37, t.y));
    put("creamConcrete", new THREE.CylinderGeometry(0.26, 0.28, 0.03, 32).translate(t.x, 0.045, t.y));
  }
}

/** Large cream market umbrella with a scalloped valance and a ring of warm string lights (photo 3). */
function umbrella(put: Put, x: number, z: number, R: number, pole: boolean) {
  const TOP = 2.78;
  const RIM = 2.16;
  const K = 16;
  const pos: number[] = [];
  const v = (r: number, y: number, a: number) => [x + r * Math.cos(a), y, z + r * Math.sin(a)];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  const rings = 4;
  for (let k = 0; k < K; k++) {
    const a0 = (k / K) * Math.PI * 2;
    const a1 = ((k + 1) / K) * Math.PI * 2;
    for (let i = 0; i < rings; i++) {
      const f0 = i / rings;
      const f1 = (i + 1) / rings;
      const y0 = RIM + (TOP - RIM) * (1 - Math.pow(f0, 1.6));
      const y1 = RIM + (TOP - RIM) * (1 - Math.pow(f1, 1.6));
      if (i === 0) tri(v(0, TOP, a0), v(R * f1, y1, a1), v(R * f1, y1, a0));
      else {
        tri(v(R * f0, y0, a0), v(R * f1, y1, a0), v(R * f1, y1, a1));
        tri(v(R * f0, y0, a0), v(R * f1, y1, a1), v(R * f0, y0, a1));
      }
    }
    // scalloped valance
    const M = 8;
    for (let j = 0; j < M; j++) {
      const u0 = j / M;
      const u1 = (j + 1) / M;
      const d = (u: number) => 0.17 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1)));
      const aa = a0 + (a1 - a0) * u0;
      const ab = a0 + (a1 - a0) * u1;
      tri(v(R, RIM, aa), v(R + 0.012, RIM - d(u0), aa), v(R + 0.012, RIM - d(u1), ab));
      tri(v(R, RIM, aa), v(R + 0.012, RIM - d(u1), ab), v(R, RIM, ab));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  put("canopy", g);
  // ribs under the canopy, pole, finial
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    rod(put, "poleCream", [x, TOP - 0.1, z], [x + (R - 0.05) * Math.cos(a), RIM - 0.01, z + (R - 0.05) * Math.sin(a)], 0.007);
  }
  put("poleCream", new THREE.CylinderGeometry(0.024, 0.024, TOP - 0.05, 10).translate(x, (TOP - 0.05) / 2 + 0.03, z));
  put("poleCream", new THREE.SphereGeometry(0.04, 10, 8).translate(x, TOP + 0.03, z));
  if (pole) put("castConcrete", new THREE.CylinderGeometry(0.22, 0.24, 0.07, 24).translate(x, 0.065, z));
  // warm string lights under the rim
  const bulbs = Math.round(R * 14);
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * Math.PI * 2;
    put("glow", new THREE.SphereGeometry(0.02, 6, 4).translate(x + (R - 0.08) * Math.cos(a), RIM - 0.05, z + (R - 0.08) * Math.sin(a)));
  }
}


/**
 * Plazuela of Nivel 1 (AR_02 layout, render language): cream stone floor in running bond with
 * grey-brown borders, a drainage channel under the drip line of the void, the fountain on its
 * stone ring, the deck, L bench and fountain bench, brick planters with palms, ferns and
 * flowering shrubs, café tables, lanterns on the columns, downlights in the covered gallery and
 * the passage, shop-number plates over every vitrina.
 */
function buildPlazuela(put: Put) {
  const V = VOID;
  const C = COURT;
  // Field paving.
  for (const r of [C, PASSAGE, ...CORE_STRIPS]) put("plaza", box(r.x0, 0.03, r.y0, r.x1, 0.045, r.y1));
  // Borders along the gallery walls/vitrinas and the passage sides.
  const B = PORCELAIN.border;
  floorBand(put, C.x0, C.y0, C.x1, C.y0 + B);
  floorBand(put, C.x0, C.y1 - B, C.x1, C.y1);
  floorBand(put, C.x0, C.y0, C.x0 + B, C.y1);
  floorBand(put, C.x1 - B, C.y0, C.x1, C.y1);
  floorBand(put, PASSAGE.x0, PASSAGE.y0, PASSAGE.x0 + B, C.y0);
  floorBand(put, PASSAGE.x1 - B, PASSAGE.y0, PASSAGE.x1, C.y0);
  // Commercial porcelain: no cross bands (large format, thin joints). Muted sage inlay: a 45 deg
  // diamond ring around the fountain (referencia Andrea, 3-dic-2026), flush with the field.
  {
    const o = INLAY.outer;
    const n = INLAY.outer - INLAY.width * Math.SQRT2;
    const P = (d: number, k: number) => [[INLAY.cx + d, INLAY.cy], [INLAY.cx, INLAY.cy + d], [INLAY.cx - d, INLAY.cy], [INLAY.cx, INLAY.cy - d]][k % 4];
    for (let k = 0; k < 4; k++) put("sage", prism([P(o, k), P(o, k + 1), P(n, k + 1), P(n, k)], 0.03, 0.0475));
  }
  // Drip line of the void (N2 VACIO): linear grate on the slab-edge line (not drawn on the
  // sheet, constructive detail), and the outline of the paving field (X-PISOS) as a border.
  grate(put, V.x0, V.x1, V.y0, "x");
  grate(put, V.y0, V.y1, V.x0, "y");
  grate(put, V.y0, V.y1, V.x1, "y");
  const Fd = FIELD;
  const FL = PORCELAIN.fieldLine;
  floorBand(put, Fd.x0, Fd.y0, Fd.x1, Fd.y0 + FL);
  floorBand(put, Fd.x0, Fd.y1 - FL, Fd.x1, Fd.y1);
  floorBand(put, Fd.x0, Fd.y0, Fd.x0 + FL, Fd.y1);
  floorBand(put, Fd.x1 - FL, Fd.y0, Fd.x1, Fd.y1);

  // Fountain: the three nested squares of the sheet. Basin (outer square) with cast-concrete walls
  // and a porcelain coping (restyled from laja/brick, Andrea 3-dic-2026), water in the basin; raised bowl (middle square) with its water
  // (inner square), spout.
  const F = FOUNTAIN;
  const fo = F.outerRect;
  const fb = F.bowlRect;
  const fw = F.waterRect;
  const W2 = 0.2;
  for (const [x0, y0, x1, y1] of [
    [fo.x0, fo.y0, fo.x1, fo.y0 + W2],
    [fo.x0, fo.y1 - W2, fo.x1, fo.y1],
    [fo.x0, fo.y0 + W2, fo.x0 + W2, fo.y1 - W2],
    [fo.x1 - W2, fo.y0 + W2, fo.x1, fo.y1 - W2],
  ]) {
    put("creamConcrete", box(x0, 0.03, y0, x1, 0.42, y1));
    put("plaza", box(x0 - 0.02, 0.42, y0 - 0.02, x1 + 0.02, 0.48, y1 + 0.02));
  }
  put("dark", box(fo.x0 + W2, 0.03, fo.y0 + W2, fo.x1 - W2, 0.1, fo.y1 - W2));
  put("creamConcrete", box(fb.x0, 0.1, fb.y0, fb.x1, 0.74, fb.y1));
  put("plaza", box(fb.x0 - 0.03, 0.74, fb.y0 - 0.03, fb.x1 + 0.03, 0.8, fb.y1 + 0.03));
  put("creamConcrete", box(F.cx - 0.16, 0.8, F.cy - 0.16, F.cx + 0.16, 1.05, F.cy + 0.16));
  put("plaza", box(F.cx - 0.2, 1.05, F.cy - 0.2, F.cx + 0.2, 1.09, F.cy + 0.2));
  const waterMat = new THREE.MeshPhysicalMaterial({ color: "#5d8f97", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.82 });
  // basin water: a square ring between the basin walls and the bowl
  const ringShape = new THREE.Shape([
    new THREE.Vector2(fo.x0 + W2, -(fo.y0 + W2)),
    new THREE.Vector2(fo.x1 - W2, -(fo.y0 + W2)),
    new THREE.Vector2(fo.x1 - W2, -(fo.y1 - W2)),
    new THREE.Vector2(fo.x0 + W2, -(fo.y1 - W2)),
  ]);
  ringShape.holes.push(new THREE.Path([
    new THREE.Vector2(fb.x0, -fb.y0),
    new THREE.Vector2(fb.x0, -fb.y1),
    new THREE.Vector2(fb.x1, -fb.y1),
    new THREE.Vector2(fb.x1, -fb.y0),
  ]));
  const water = new THREE.ShapeGeometry(ringShape);
  water.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(water, waterMat);
  waterMesh.name = "water";
  waterMesh.position.set(0, 0.36, 0);
  pending.push(waterMesh);
  const bowl = new THREE.PlaneGeometry(fw.x1 - fw.x0, fw.y1 - fw.y0);
  bowl.rotateX(-Math.PI / 2);
  const bowlMesh = new THREE.Mesh(bowl, waterMat);
  bowlMesh.position.set((fw.x0 + fw.x1) / 2, 0.77, (fw.y0 + fw.y1) / 2);
  pending.push(bowlMesh);
  const jet = new THREE.CylinderGeometry(0.02, 0.05, 0.55, 10);
  jet.translate(0, 0.275, 0);
  const jetMesh = new THREE.Mesh(jet, new THREE.MeshPhysicalMaterial({ color: "#e4f4f6", transparent: true, opacity: 0.5, roughness: 0.1 }));
  jetMesh.name = "jet";
  jetMesh.position.set(F.cx, 1.09, F.cy);
  pending.push(jetMesh);
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const hx = (fb.x1 - fb.x0) / 2 + 0.05;
    const hy = (fb.y1 - fb.y0) / 2 + 0.05;
    put("glow", box(F.cx + dx * hx - 0.04, 0.12, F.cy + dz * hy - 0.04, F.cx + dx * hx + 0.04, 0.14, F.cy + dz * hy + 0.04));
  }

  // Deck: oiled oak slats on a cast-concrete kerb (restyled, Andrea 3-dic-2026).
  const Dk = DECK;
  put("castConcrete", box(Dk.x0, 0.03, Dk.y0, Dk.x1, 0.1, Dk.y1));
  slatTop(put, Dk.x0 + 0.02, 0.1, Dk.y0 + 0.02, Dk.x1 - 0.02, 0.13, Dk.y1 - 0.02, 3);

  // Planter-benches (photo 2): cast-concrete modules on casters, oak slat seat wrapping the edge.
  BENCHES.forEach((b, k) => plantBench(put, b, 40 + k * 11));

  // Planters (photos 1 and 2): oak-clad concrete boxes on casters with tropical planting.
  PLANTERS.forEach((p, k) => woodPlanter(put, p, k * 3 + 1));
  // The passage stays empty (client 3-dic-2026: no pots or plants in the pasaje corridor).

  // Bistro sets (photos 3 and 4): walnut squares on black pedestals and cream round tables, with
  // rattan armchairs exactly where the sheet draws the chairs (positions unchanged).
  TABLES.forEach((tb, k) => bistroTable(put, tb, TABLE_STYLES[k] ?? "square", k + 1));
  for (const [cx, cy] of CHAIRS) {
    let best = TABLES[0];
    for (const tb of TABLES) if (Math.hypot(tb.x - cx, tb.y - cy) < Math.hypot(best.x - cx, best.y - cy)) best = tb;
    rattanChair(put, cx, cy, Math.atan2(cx - best.x, cy - best.y));
  }
  for (const u of UMBRELLAS) umbrella(put, u.x, u.y, u.r, u.pole);

  // Lanterns on the columns that face the plazuela and flanking the lift doors.
  const faceOf = (cx: number, cy: number) => {
    const c = geom.columns.find((q) => Math.abs((q[0] + q[2]) / 2 - cx) < 0.1 && Math.abs((q[1] + q[3]) / 2 - cy) < 0.1);
    return c;
  };
  for (const [cx, cy, nx, ny] of [
    [15.79, 17.76, 0, 1],
    [21.64, 17.76, 0, 1],
    [10.21, 18.06, 0, 1],
    [21.63, 24.11, -1, 0],
    [9.94, 24.33, 1, 0],
  ] as Array<[number, number, number, number]>) {
    const c = faceOf(cx, cy);
    if (!c) continue;
    const x = nx > 0 ? c[2] : nx < 0 ? c[0] : (c[0] + c[2]) / 2;
    const y = ny > 0 ? c[3] : ny < 0 ? c[1] : (c[1] + c[3]) / 2;
    lanternAt(put, x, 2.45, y, nx, ny);
  }
  for (const x of [15.95, 18.18, 20.4]) lanternAt(put, x, 2.45, 27.5, 0, -1);

  // Downlights in the covered gallery and along the passage.
  for (let y = C.y0 + 1.2; y < C.y1 - 0.5; y += 2.4) ceilingLight(put, (C.x0 + V.x0) / 2, y);
  for (let y = C.y0 + 1.2; y < C.y1 - 0.5; y += 2.4) ceilingLight(put, (V.x1 + C.x1) / 2, y);
  for (let x = C.x0 + 2.6; x < C.x1 - 1.5; x += 2.4) ceilingLight(put, x, (C.y0 + V.y0) / 2);
  for (let y = PASSAGE.y0 + 1.4; y < C.y0 - 0.6; y += 2.5) ceilingLight(put, (PASSAGE.x0 + PASSAGE.x1) / 2, y);
  for (const s of CORE_STRIPS) ceilingLight(put, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2);

  wasteChutes(put);
}

/**
 * The two 0.70 m shafts next to the lavamanos (DWG, used as registration squares) are
 * waste chutes (client, 3-dic-2026). The north-face 0.50 m openings are filled with
 * stucco and a recessed stainless hopper door, a cleanout below and a labelled plate.
 */
function wasteChutes(put: Put) {
  const hatches = (geom.leaves as Array<{ x0: number; y0: number; x1: number; y1: number; axis: string }>).filter(isChuteHatch);
  for (const c of hatches) {
    const cx = (c.x0 + c.x1) / 2;
    const face = c.y1; // north, the lavamanos corridor
    const F = 0.03;
    const sill = 0.9;
    const head = 1.42;
    // Flush stainless frame and a recessed hopper (bottom-hinged, closed).
    put("steelBrush", box(c.x0, sill - F, face - 0.02, c.x1, head + F, face + 0.016));
    put("dark", box(c.x0 + F, sill, face - 0.09, c.x1 - F, head, face - 0.02));
    put("steelBrush", box(c.x0 + F + 0.008, sill + 0.012, face - 0.05, c.x1 - F - 0.008, head - 0.012, face - 0.008));
    // Bottom hinge
    put("steelBrush", box(c.x0 + F, sill - 0.012, face - 0.055, c.x1 - F, sill + 0.022, face + 0.01));
    // Horizontal pull
    const hy = (sill + head) / 2;
    put("steelBrush", box(cx - 0.07, hy - 0.012, face - 0.006, cx + 0.07, hy + 0.012, face + 0.032));
    // Cleanout / service panel below
    const p0 = 0.18, p1 = 0.48;
    put("steelBrush", box(cx - 0.15, p0 - 0.018, face - 0.008, cx + 0.15, p1 + 0.018, face + 0.014));
    put("steelBrush", box(cx - 0.12, p0 + 0.02, face + 0.012, cx + 0.12, p1 - 0.02, face + 0.018));
    put("steelBrush", box(cx - 0.035, (p0 + p1) / 2 - 0.008, face + 0.018, cx + 0.035, (p0 + p1) / 2 + 0.008, face + 0.03));
    pending.push(chuteSign(cx, 1.62, face + 0.016, 0, 1));
  }
}


/** Bronze number plate over a vitrina; (nx, ny) outward normal in plan. */
function platesForRooms() {
  const out: THREE.Object3D[] = [];
  for (const room of geom.rooms) {
    if (room.id === "101" || room.id === "102") continue;
    let best: { f: (typeof geom.fronts)[number]; nx: number; ny: number; len: number } | null = null;
    for (const f of geom.fronts) {
      if ((f as { edge?: string }).edge) continue;
      const along = f.axis === "x";
      const len = along ? f.x1 - f.x0 : f.y1 - f.y0;
      const mx = (f.x0 + f.x1) / 2;
      const my = (f.y0 + f.y1) / 2;
      for (const sg of [-1, 1]) {
        const nx = along ? 0 : sg;
        const ny = along ? sg : 0;
        const inRoom = pointInRingLocal(mx - nx * 0.3, my - ny * 0.3, room.polygon);
        const outside = !geom.rooms.some((r) => pointInRingLocal(mx + nx * 0.3, my + ny * 0.3, r.polygon));
        if (inRoom && outside && (!best || len > best.len)) best = { f, nx, ny, len };
      }
    }
    if (!best) continue;
    const { f, nx, ny } = best;
    const x = (f.x0 + f.x1) / 2 + nx * 0.09;
    const y = (f.y0 + f.y1) / 2 + ny * 0.09;
    const plate = numberPlate(room.id, nx ? (nx > 0 ? f.x1 : f.x0) + nx * 0.012 : x, 3.3, ny ? (ny > 0 ? f.y1 : f.y0) + ny * 0.012 : y);
    plate.rotation.y = Math.atan2(nx, ny);
    out.push(plate);
  }
  return out;
}

function buildDressing(put: Put) {
  // Ground under the whole plate (patio west of 101 and the strips outside the slab outline).
  // (open over the entrance ramp: the ramp runs below N+0.00 there)
  // (holed over the stair wells and the lift shafts: t45, the paving capped the wells seen from
  // below and showed through the open lift doors)
  const ground = (x0: number, y0: number, x1: number, y1: number) => {
    for (const r of rectMinusHoles([x0, y0, x1, y1], N1_FLOOR_HOLES)) put("stone", box(r[0], -0.06, r[1], r[2], 0.0, r[3]));
  };
  ground(-0.02, -0.02, ENTRY.x0, D + 0.02);
  ground(ENTRY.x1, -0.02, W + 0.02, sideStair.y0);
  ground(ENTRY.x1, sideStair.y0, sideStair.xTop, D + 0.02);
  ground(sideStair.xFoot + 0.22, sideStair.y0, W + 0.02, D + 0.02); // open over the rear stair cut
  ground(ENTRY.x0, RAMP.y1, ENTRY.x1, D + 0.02);

  // Park street as in the renders (dark asphalt, brick gutter line, white edge line, no furniture,
  // trees or cars) is built with the andén in buildSidewalk, sloped like the park.
  // (the street, its gutter line and the edge line follow the park slope: see buildSidewalk)
  put("paver", box(W + 0.3, -0.02, -1.8, W + 2.8, 0.03, D + 1));
  put("asphalt", box(W + 2.8, -0.05, -6, W + 10, 0.0, D + 3));
  put("paver", box(-2.6, -0.9, 8, -0.15, -0.84, D - 1));
  put("asphalt", box(-11, -0.92, 8, -2.6, -0.86, D));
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

  // (t51/t52) vados of the three garage entrances: the sidewalk and curb are cut out there
  const vados = REAR_GATES.map((g) => {
    const [w0, w1] = apronWings(g.id);
    return [g.x0 - w0, g.x1 + w1, g.x0, g.x1] as const;
  });
  const strip = (inner: number, outer: number, yBias: number, cut = false) => {
    const xs: number[] = [];
    for (let i = 0; i <= 48; i++) xs.push(-1 + ((W + 2) * i) / 48);
    for (const [bx] of REAR_STREET_PTS) xs.push(bx);
    if (cut) for (const v of vados) xs.push(v[0], v[1]);
    xs.sort((a, b) => a - b);
    const cols = xs.length - 1;
    const pos: number[] = [];
    const ind: number[] = [];
    // Rear street profile (site.ts streetZ), not sampleGround: the side stair stands on it.
    const zAt = (x: number) => streetZ(Math.min(W, Math.max(0, x)));
    for (const x of xs) {
      pos.push(x, zAt(x) + yBias, D + inner);
      pos.push(x, zAt(x) + yBias, D + outer);
    }
    for (let i = 0; i < cols; i++) {
      const a = i * 2;
      const xm = (xs[i] + xs[i + 1]) / 2;
      if (cut && vados.some((v) => xm > v[0] && xm < v[1])) continue;
      ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return g;
  };
  put("paver", strip(0.25, 2.4, 0.03, true));
  // flush concrete curb between the sidewalk and the asphalt (no gap: the three vehicle
  // entrances are driveways over the sidewalk, t44)
  put("concrete", strip(2.39, 2.56, 0.025, true));
  // Vado (t51/t52): broom-finished concrete over the whole sidewalk depth, level against the
  // street wall across the opening (the ramp end), meeting the asphalt at the curb line; the
  // triangular wings run into the sidewalk. The street cross-fall is resolved here, never in
  // the ramp (rear.ts apronZ).
  for (const [xa, xb, gx0, gx1] of vados) {
    const xs = [xa, gx0, gx1, xb];
    for (let x = xa; x < xb; x += 0.25) xs.push(x);
    for (const [px] of REAR_STREET_PTS) if (px > xa && px < xb) xs.push(px);
    const ux = [...new Set(xs.map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b);
    const ny = 14;
    const pos: number[] = [];
    const ind: number[] = [];
    for (let j = 0; j <= ny; j++) {
      const y = APRON_Y0 + ((APRON_Y1 - APRON_Y0) * j) / ny;
      for (const x of ux) pos.push(x, apronZ(Math.min(xb - 1e-6, Math.max(xa + 1e-6, x)), y) ?? 0, y);
    }
    const n = ux.length;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i + 1 < n; i++) {
        const a = j * n + i;
        ind.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    put("vado", g);
  }
  put("asphalt", strip(2.55, 9.4, 0.02));
}

/** Openings of the N1 plate: each stair well past its floor landing, and the two lift shafts. */
const N1_FLOOR_HOLES: number[][] = [
  // (t47) the core well opens 3 cm into its walls: the paving and slab edges hide behind the
  // stucco lining of the well (buildStairs); before, slab, stone and wall met in one plane
  // (z-fighting) with a grey slab band between the N1 wall and the S1 wall
  ...STAIR_CORES.map((c) => (c.id === "core" ? [c.n0, c.y0 - 0.03, c.x1 + 0.03, c.y1 + 0.03] : [c.n0, c.y0, c.x1, c.y1])),
  [15.951, 27.729, 20.261, LIFT_FRONT_Y0],
];
/** Rectangle minus rectangular holes, as a list of rectangles (grid cells merged along x). */
function rectMinusHoles(r: number[], holes: number[][]): number[][] {
  const hs = holes.filter((h) => h[0] < r[2] && h[2] > r[0] && h[1] < r[3] && h[3] > r[1]);
  if (!hs.length) return [r];
  const xs = [...new Set([r[0], r[2], ...hs.flatMap((h) => [h[0], h[2]]).filter((v) => v > r[0] && v < r[2])])].sort((a, b) => a - b);
  const ys = [...new Set([r[1], r[3], ...hs.flatMap((h) => [h[1], h[3]]).filter((v) => v > r[1] && v < r[3])])].sort((a, b) => a - b);
  const out: number[][] = [];
  for (let j = 0; j + 1 < ys.length; j++) {
    let run: number[] | null = null;
    for (let i = 0; i + 1 < xs.length; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cy = (ys[j] + ys[j + 1]) / 2;
      const holed = hs.some((h) => cx > h[0] && cx < h[2] && cy > h[1] && cy < h[3]);
      if (holed) {
        if (run) out.push(run);
        run = null;
      } else if (run) run[2] = xs[i + 1];
      else run = [xs[i], ys[j], xs[i + 1], ys[j + 1]];
    }
    if (run) out.push(run);
  }
  return out;
}

/** Horizontal plate over a plan ring with rectangular holes, y0..y1 (world up). */
function holedPlate(ring: number[][], holes: number[][], y0: number, y1: number) {
  const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
  for (const [x0, a0, x1, a1] of holes) {
    const h = new THREE.Path();
    h.moveTo(x0, -a0);
    h.lineTo(x0, -a1);
    h.lineTo(x1, -a1);
    h.lineTo(x1, -a0);
    h.closePath();
    shape.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.translate(0, 0, y0);
  g.rotateX(-Math.PI / 2);
  return g;
}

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
  addFrontDims(group);
  return group;
}

/** Dimension overlay of the park-front terrain (shown with the level guides): P-0, P-1, jambs, ramp, steps. */
function addFrontDims(group: THREE.Group) {
  const mat = new THREE.LineBasicMaterial({ color: "#b3261e", depthTest: false });
  const line = (pts: number[]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.Line(geo, mat);
    l.renderOrder = 10;
    group.add(l);
  };
  const lab = (t: string, x: number, y: number, z: number) => {
    const sp = spriteLabel(t, x, y, z);
    sp.material.depthTest = false;
    sp.renderOrder = 11;
    group.add(sp);
  };
  const yy = -0.06;
  // P-0 (high end) and P-1 (low end) with their heights
  line([P0.x, 0, yy, P0.x, 1.1, yy]);
  lab("P-0  N+0.00", P0.x, 1.3, yy);
  line([P1.x, -1, yy, P1.x, 1.1, yy]);
  lab("P-1  N−1.00", P1.x, 1.3, yy);
  line([P1.x, 0, yy, P0.x, 0, yy]); // N+0.00 reference along the facade
  line([P1.x, -1, yy - 0.8, P0.x, 0, yy - 0.8]); // sloped andén: 6.2 %
  lab(`andén ${((1 / 16.22) * 100).toFixed(1)} %`, 14.2, -0.1, yy - 0.8);
  // jambs of the arch: gap andén → floor
  for (const [x, h] of [
    [ENTRY.x0, ENTRY.gapLeft],
    [ENTRY.x1, ENTRY.gapRight],
  ] as const) {
    line([x, -h, yy - 0.05, x, 0, yy - 0.05]);
    lab(`${h.toFixed(2)}`, x + (x < 17 ? -0.35 : 0.35), -h / 2, yy - 0.05);
  }
  // ramp slope
  line([RAMP.x0, rampZ(RAMP.x0, RAMP.y0) + 0.01, RAMP.y0, RAMP.x0, 0, RAMP.y1]);
  line([RAMP.x1, rampZ(RAMP.x1, RAMP.y0) + 0.01, RAMP.y0, RAMP.x1, 0, RAMP.y1]);
  lab(`rampa ${(rampSlopeAt(RAMP.x0) * 100).toFixed(1)} %`, (RAMP.x0 + RAMP.x1) / 2, 0.5, (RAMP.y0 + RAMP.y1) / 2);
  lab("2 escalones", 22.5, -0.5, STREET_Y + 0.15);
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

