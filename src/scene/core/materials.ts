/**
 * Materiales de la escena (PBR generados + texturas de canvas), tamaño de baldosa por material
 * (UV en metros) y la lista de materiales que no proyectan sombra.
 */
import * as THREE from "three";
import { GARDEN_MATERIAL_NAMES, gardenMaterials } from "../garden.ts";
import { PARK_SHADOWLESS, PARK_TILE } from "../sotanos/parkingScene.ts";
import { type PBR, type PBRSet, type TexSet } from "../textures.ts";
import { canvasTex } from "./signs.ts";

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
  medianera: 2.4,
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
  woodFloor: [2.0, 0.22],
  bathTile: 1.2,
  quartz: 1.2,
  fabric: 0.7,
  aptPaint: 2.4,
  oakDoor: 1.0,
  shutter: 2.2,
  grass: 5,
  ...PARK_TILE,
};

const SHADOWLESS = new Set(["ceramic", "mirror", "wash", "halo", "aptHalo", "aptGlow", "rug", "curtain", "plaza", "borde", "grate", "glass", "glazing", "showerGlass", "foliage", "foliageFlower", "frond", "water", "leaf", "leaf2", "grass", "paver", "adoquin", "asphalt", "lineWhite", "andenTile", "glow", "sign", "ledGreen", "ledAmber", "sage", ...GARDEN_MATERIAL_NAMES, "stem", ...PARK_SHADOWLESS]);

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
    // Clay canal-tile roof (Luisa 4-dic-2026): procedural courses of barrel tiles, bump from the same canvas.
    roofTile: (() => {
      const t = roofTileTex();
      return std("#ffffff", 0.78, { map: t, bumpMap: t, bumpScale: 2.5 });
    })(),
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
    // (dic-2026) a little more sky reflection and body, so the glazing reads as glass and not
    // as an empty opening in bright light; the interior still shows through.
    glass: new THREE.MeshStandardMaterial({
      color: "#b9c4c7",
      roughness: 0.02,
      metalness: 0.25,
      envMapIntensity: 1.05,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    // French windows and tower glazing. Shop vitrines stay on `glass` (very clear, so the
    // shop reads through). This one has enough body and sky reflection to read as a pane
    // with a frame, from the room and from the balcony.
    glazing: new THREE.MeshStandardMaterial({
      color: "#d5e3e6",
      roughness: 0.045,
      metalness: 0.55,
      envMapIntensity: 2.1,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    // Mampara: se tiene que ver a través. El vidrio de fachada se queda en `glazing`.
    showerGlass: new THREE.MeshStandardMaterial({
      color: "#e7f2f4",
      roughness: 0.04,
      metalness: 0.05,
      envMapIntensity: 0.6,
      transparent: true,
      opacity: 0.16,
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
    mirror: std("#cdd3d7", 0.08, { metalness: 0.3, emissive: "#5b5f63", emissiveIntensity: 0.45 }),
    chrome: std("#c9ccce", 0.15, { metalness: 1.0 }),
    water2: std("#b9ccd0", 0.05),
    stainless: std("#b7b9ba", 0.32, { metalness: 0.9 }),
    // Plazuela furniture of the architect's references (Andrea 3-dic-2026).
    castConcrete: lift(concreteMap("#ffffff", 0.84), 1.3, 1.31, 1.27), // light grey cast concrete (photo 2)
    // Medianeras (blind party walls of the tower, architect 4-dic-2026): cement render, warm grey.
    medianera: lift(concreteMap("#ffffff", 0.95), 1.22, 1.17, 1.1),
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
    woodFloor: std("#ffffff", 0.48, { map: woodFloorTex() }),
    bathTile: std("#f7f4ee", 0.16, { map: bathTileTex(), metalness: 0.06 }),
    aptCeiling: std("#f7f6f3", 0.95, { envMapIntensity: 0.35 }),
    cushionInk: std("#3d4a5c", 0.9),
    cushionSage: std("#7d8a6a", 0.9),
    // Apartment interiors (Almendra-like): clean warm-white paint, not the pink façade stucco.
    aptPaint: std("#f3f1eb", 0.9, { map: aptPaintTex(), envMapIntensity: 0.4 }),
    fabric: std("#ffffff", 0.96, { map: fabricTex() }),
    sofaFabric: std("#8e8d8a", 0.96, { map: fabricTex() }),
    bedFabric: std("#c4c3c0", 0.95, { map: fabricTex() }),
    linen: std("#f7f5f1", 0.9, { map: fabricTex() }),
    duvet: std("#efeeeb", 0.93, { map: fabricTex() }),
    pillowBlue: std("#c3d4e2", 0.95, { map: fabricTex() }),
    throwBlue: std("#9fb3c4", 0.95, { map: fabricTex() }),
    rug: std("#d2cfc8", 1, { map: fabricTex() }),
    quartz: std("#ffffff", 0.2, { map: quartzTex(), metalness: 0.05 }),
    shade: std("#f4ecdd", 0.9, { emissive: "#ffe2b8", emissiveIntensity: 0.7, side: THREE.DoubleSide }),
    aptGlow: std("#f4f1e8", 0.4, { emissive: "#ece6d4", emissiveIntensity: 0.85 }),
    aptHalo: aptHaloCard(),
    blackMatte: std("#1e1f21", 0.42, { metalness: 0.55 }),
    tvGlass: std("#0c0d0f", 0.08, { metalness: 0.4 }),
    hpl: std("#e6dccb", 0.4), // HPL / phenolic panel, light oak tone
    ledRed: std("#7a3a34", 0.5, { emissive: "#3a0a08", emissiveIntensity: 0.25 }), // "ocupado" window, unlit while the cabin is free
    ledGreen: std("#3cff7a", 0.35, { emissive: "#22ff66", emissiveIntensity: 1.1 }),
    ledAmber: std("#ffb03a", 0.35, { emissive: "#ff9900", emissiveIntensity: 0.9 }),
    cableOrange: std("#e06a1a", 0.55),
    cableBlue: std("#2a5fa8", 0.55),
    cableYellow: std("#d7b53a", 0.55),
  };
}

/** 8 canal tiles across x 4 courses: rounded covers (light crown, dark flanks), course shadows. */
function roofTileTex() {
  const W = 256;
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "#6e2f1c";
  g.fillRect(0, 0, W, W);
  const cols = 8;
  const rows = 4;
  const cw = W / cols;
  const rh = W / rows;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cw + (r % 2 ? cw / 2 : 0);
      const tint = 0.85 + rnd() * 0.3;
      const col = (k: number) => {
        const R = Math.round(178 * tint * k), G2 = Math.round(88 * tint * k), B = Math.round(52 * tint * k);
        return `rgb(${Math.min(255, R)},${Math.min(255, G2)},${Math.min(255, B)})`;
      };
      for (const dx of [0, -W]) {
        const gr = g.createLinearGradient(x + dx, 0, x + dx + cw, 0);
        gr.addColorStop(0, col(0.45));
        gr.addColorStop(0.3, col(0.95));
        gr.addColorStop(0.5, col(1.12));
        gr.addColorStop(0.75, col(0.85));
        gr.addColorStop(1, col(0.4));
        g.fillStyle = gr;
        g.fillRect(x + dx + 1, r * rh, cw - 2, rh);
      }
    }
    // overlap shadow at the lower end of each course
    const sh = g.createLinearGradient(0, (r + 1) * rh - 10, 0, (r + 1) * rh);
    sh.addColorStop(0, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(30,10,5,0.55)");
    g.fillStyle = sh;
    g.fillRect(0, (r + 1) * rh - 10, W, 10);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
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


/** Apartment oak floor: long planks, slightly varied, after Almendra's wood floors. */
function woodFloorTex() {
  return canvasTex((g, W, H) => {
    let s = 19;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const plank = H / 6;
    for (let i = 0; i < 6; i++) {
      const y = i * plank;
      const c = 214 + rnd() * 18;
      g.fillStyle = `rgb(${c|0},${(c * 0.9)|0},${(c * 0.74)|0})`;
      g.fillRect(0, y, W, plank - 1);
      g.fillStyle = "rgba(120,96,70,0.18)";
      g.fillRect(0, y + plank - 1, W, 1);
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = `rgba(140,110,80,${0.04 + 0.06 * rnd()})`;
        g.lineWidth = 0.5;
        const yy = y + 2 + rnd() * (plank - 4);
        g.beginPath();
        g.moveTo(0, yy);
        g.bezierCurveTo(W * 0.3, yy + (rnd() - 0.5) * 3, W * 0.7, yy + (rnd() - 0.5) * 3, W, yy);
        g.stroke();
      }
    }
  }, 256, 256);
}

/** Large-format (~60 cm) bathroom tile, warm white with a slim grout — Edificio Almendra wtile. */
function bathTileTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#efede8";
    g.fillRect(0, 0, W, H);
    // junta fina de tono claro (Luisa 11-dic-2026: sin rayas cafés gruesas)
    g.strokeStyle = "#dcd6cc";
    g.lineWidth = 2;
    const n = 2;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * W;
      g.beginPath(); g.moveTo(t, 0); g.lineTo(t, H); g.stroke();
      g.beginPath(); g.moveTo(0, t); g.lineTo(W, t); g.stroke();
    }
    let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 0.97 + 0.04 * rnd();
      g.fillStyle = `rgba(255,253,250,${0.1 + 0.08 * rnd()})`;
      g.fillRect((i / n) * W + 4, (j / n) * H + 4, W / n - 8, H / n - 8);
      void v;
    }
  }, 512, 512);
}

function aptPaintTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#f3f1eb";
    g.fillRect(0, 0, W, H);
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 1200; i++) {
      const v = 235 + rnd() * 18;
      g.fillStyle = `rgba(${v|0},${(v - 1)|0},${(v - 4)|0},${0.04 + 0.05 * rnd()})`;
      g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 2 + rnd() * 3);
    }
  }, 256, 256);
}

function fabricTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#d8d5cf";
    g.fillRect(0, 0, W, H);
    let s = 21;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < H; y += 2) {
      g.fillStyle = `rgba(90,85,78,${0.04 + 0.05 * rnd()})`;
      g.fillRect(0, y, W, 1);
    }
    for (let x = 0; x < W; x += 2) {
      g.fillStyle = `rgba(255,252,247,${0.04 + 0.05 * rnd()})`;
      g.fillRect(x, 0, 1, H);
    }
  }, 256, 256);
}

function quartzTex() {
  return canvasTex((g, W, H) => {
    g.fillStyle = "#e8e6e1";
    g.fillRect(0, 0, W, H);
    let s = 13;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      const v = 210 + rnd() * 35;
      g.fillStyle = `rgba(${v|0},${(v - 2)|0},${(v - 6)|0},${0.05 + 0.08 * rnd()})`;
      g.fillRect(rnd() * W, rnd() * H, 3, 2);
    }
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = `rgba(160,156,148,${0.12 + 0.2 * rnd()})`;
      g.lineWidth = 0.6 + rnd();
      const y = rnd() * H;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 40, W * 0.7, y + (rnd() - 0.5) * 40, W, y + (rnd() - 0.5) * 20);
      g.stroke();
    }
  }, 512, 512);
}

function aptHaloCard() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  const img = g.createImageData(128, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
    const u = (i + 0.5) / 128 - 0.5;
    const v = (j + 0.5) / 128 - 0.5;
    const a = Math.pow(Math.max(0, 1 - Math.hypot(u, v) * 2), 2.4);
    const k = (j * 128 + i) * 4;
    img.data[k] = 248;
    img.data[k + 1] = 246;
    img.data[k + 2] = 236;
    img.data[k + 3] = Math.round(140 * a);
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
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

export { TILE, SHADOWLESS, materials };
