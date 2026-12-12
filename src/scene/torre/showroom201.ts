/**
 * Apto 201 · SHOWROOM (Luisa 11-dic-2026, presentación a inversionista): «Warm Contemporary
 * Luxury» — roble y nogal, Calacatta, travertino, negro mate y latón champaña, bouclé y lino,
 * LED cálido 2700 K indirecto, plantas, arte enmarcado. Solo en el Piso 2 (columna x01).
 *
 * Sin luces dinámicas nuevas (pool fijo de 8 de 0cab2f3): la riqueza sale de texturas de canvas
 * (mármol, travertino, bouclé, roble, arte, pantallas), contraste PBR y emisivos cálidos.
 * Todas las cotas salen de apto201.ts / DWG (caras interiores de muro). Las piezas que detienen al
 * caminante están en balcony201.ts (SHOWROOM_201_BLOCKERS) y en los muebles del DWG.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ceilingZ, floorZ, WINDOW_HEAD } from "../../torre.ts";
import { BALCONY_201, BALCONY_201_LEAF } from "../../balcony201.ts";
import { type Put, box } from "../core/geometry.ts";
import { canvasTex } from "../core/signs.ts";

// ---------------------------------------------------------------- materials
/** Lámina de hoja (u = ancho, v = largo): degradé desde el borde, nervadura central y venas laterales. */
function leafTex(dark: string, mid: string, vein: string, seed: number) {
  return canvasTex((g, w, h) => {
    const r = rng(seed);
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, dark);
    grd.addColorStop(0.38, mid);
    grd.addColorStop(0.5, mid);
    grd.addColorStop(0.62, mid);
    grd.addColorStop(1, dark);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    // manchas de tono (hoja natural, no plana)
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "20,40,15" : "140,190,100"},${0.04 + r() * 0.06})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 2 + r() * 9, 4 + r() * 16, r() * 3, 0, 7);
      g.fill();
    }
    // venas laterales arqueadas hacia la punta
    g.strokeStyle = vein;
    g.globalAlpha = 0.45;
    g.lineWidth = Math.max(1.2, w * 0.012);
    for (let y = h * 0.06; y < h * 0.97; y += h * 0.055) {
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(w / 2, y);
        g.quadraticCurveTo(w / 2 + sd * w * 0.22, y + h * 0.012, w / 2 + sd * w * 0.5, y + h * 0.07);
        g.stroke();
      }
    }
    // nervadura central
    g.globalAlpha = 0.85;
    g.lineWidth = Math.max(2, w * 0.035);
    g.beginPath();
    g.moveTo(w / 2, 0);
    g.lineTo(w / 2, h);
    g.stroke();
    g.globalAlpha = 1;
  }, 128, 512);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function marbleTex(base: string, vein: string, seed: number, gold = false) {
  return canvasTex((g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${200 + r() * 40},${195 + r() * 40},${190 + r() * 40},0.08)`;
      g.beginPath();
      g.arc(r() * w, r() * h, 6 + r() * 30, 0, 7);
      g.fill();
    }
    for (let v = 0; v < 9; v++) {
      let x = r() * w;
      let y = -20;
      const thick = v < 3 ? 3 + r() * 4 : 0.8 + r() * 1.6;
      g.strokeStyle = v % 4 === 0 && gold ? "rgba(176,140,82,0.55)" : vein;
      g.lineWidth = thick;
      g.beginPath();
      g.moveTo(x, y);
      while (y < h + 20) {
        x += (r() - 0.45) * 60;
        y += 20 + r() * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }, 1024, 1024);
}
function grainTex(base: string, dark: string, stripes: number, seed: number) {
  return canvasTex((g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < stripes; i++) {
      g.strokeStyle = dark;
      g.globalAlpha = 0.08 + r() * 0.18;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      let x = r() * w;
      g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) {
        x += (r() - 0.5) * 3;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, 512, 512);
}
function noiseTex(base: string, seed: number, loops = true) {
  return canvasTex((g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const l = r() < 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${l},${l},${l},${0.05 + r() * 0.07})`;
      g.beginPath();
      if (loops) g.arc(r() * w, r() * h, 1.5 + r() * 3.5, 0, 7);
      else g.rect(r() * w, r() * h, 2, 2);
      g.fill();
    }
  }, 512, 512);
}
function deckTex() {
  return canvasTex((g, w, h) => {
    const r = rng(7);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const c = 120 + r() * 30;
      g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.45})`;
      g.fillRect(0, (i * h) / n, w, h / n);
      g.fillStyle = "rgba(40,25,15,0.85)";
      g.fillRect(0, ((i + 1) * h) / n - 4, w, 4);
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(60,38,20,${0.1 + r() * 0.15})`;
        g.fillRect(r() * w, (i * h) / n + r() * (h / n - 6), 60 + r() * 200, 1.2);
      }
    }
  }, 512, 512);
}
function artTex(kind: number) {
  return canvasTex((g, w, h) => {
    const r = rng(31 + kind * 17);
    if (kind === 0) {
      // arcos y sol — terracota / arena
      g.fillStyle = "#e9dfcf";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#c46a43";
      g.beginPath();
      g.arc(w * 0.62, h * 0.36, w * 0.17, 0, 7);
      g.fill();
      g.fillStyle = "#8c6a4f";
      g.beginPath();
      g.ellipse(w * 0.35, h * 0.95, w * 0.45, h * 0.42, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = "#2f3b34";
      g.fillRect(w * 0.12, h * 0.62, w * 0.18, h * 0.38);
    } else if (kind === 1) {
      // trazos abstractos sobre lino
      g.fillStyle = "#efe9de";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = ["#1f1f1f", "#b38b59", "#6f7f6a", "#cfb48d"][i % 4];
        g.lineWidth = 8 + r() * 26;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(r() * w, r() * h);
        g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h);
        g.stroke();
      }
    } else {
      // paisaje de montaña antioqueña al atardecer
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#f3c58f");
      sky.addColorStop(0.55, "#e9a37a");
      sky.addColorStop(1, "#6d6a5d");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ["#9a8c80", "#6f6b62", "#4b524a", "#2d3a31"][k];
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.45 + k * 0.12) + Math.sin(x * 0.01 + k * 2) * 30 + r() * 10);
        g.lineTo(w, h);
        g.fill();
      }
    }
    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = w * 0.06;
    g.strokeRect(0, 0, w, h);
  }, 512, 640);
}
function screenTex(kind: "tv" | "monitor") {
  return canvasTex((g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1f3550");
    sky.addColorStop(0.5, "#e7a067");
    sky.addColorStop(1, "#2b2a2c");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    if (kind === "tv") {
      // torre al atardecer sobre las montañas (render del proyecto)
      g.fillStyle = "#3b4a46";
      g.beginPath();
      g.moveTo(0, h * 0.75);
      for (let x = 0; x <= w; x += 20) g.lineTo(x, h * 0.62 + Math.sin(x * 0.012) * 28);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
      g.fillStyle = "#e8d8c6";
      g.fillRect(w * 0.42, h * 0.22, w * 0.18, h * 0.62);
      g.fillStyle = "#ffcf8a";
      for (let fy = 0; fy < 8; fy++) for (let fx = 0; fx < 5; fx++) if ((fx + fy) % 3) g.fillRect(w * 0.435 + fx * w * 0.033, h * 0.25 + fy * h * 0.07, w * 0.02, h * 0.035);
    } else {
      g.fillStyle = "#16181c";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#232730";
      g.fillRect(0, 0, w * 0.18, h);
      g.fillStyle = "#e9e2d6";
      g.fillRect(w * 0.22, h * 0.1, w * 0.48, h * 0.8);
      g.strokeStyle = "#3a6ea5";
      g.lineWidth = 3;
      for (let i = 0; i < 9; i++) g.strokeRect(w * 0.25 + (i % 3) * w * 0.14, h * 0.15 + Math.floor(i / 3) * h * 0.24, w * 0.12, h * 0.2);
      g.fillStyle = "#c98f52";
      g.fillRect(w * 0.74, h * 0.1, w * 0.22, h * 0.35);
      g.fillStyle = "#5b8f6a";
      g.fillRect(w * 0.74, h * 0.5, w * 0.22, h * 0.4);
    }
  }, 1024, 512);
}

export const SHOWROOM_TILE: Record<string, number | [number, number]> = { srMarble: 1.4, srTravertine: 1.2, srBoucle: 0.45, srDeck: 1.2, srOak: 1.0, srWalnut: 0.9, srLinen: 0.6 };
export const SHOWROOM_SHADOWLESS = ["srLed", "srGlobe", "srTV", "srMonitor", "srArt0", "srArt1", "srArt2", "srHalo", "srSheer", "srGlass",
  // plantas botánicas (hojas de lámina doble cara, tallos, piedritas): cientos de miles de triángulos que
  // re-dibujaban el mapa de sombras del sol cada vez que una puerta giraba (Luisa 11-dic-2026, 3 fps)
  "srLeaf", "srLeaf2", "srLeaf3", "srStem", "srPebble"];

export function showroomMaterials(): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const emit = (map: THREE.Texture, k: number) => std("#000000", 0.25, { map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: k });
  return {
    srMarble: std("#ffffff", 0.14, { map: marbleTex("#f3f0ea", "rgba(120,118,115,0.55)", 11, true) }),
    srTravertine: std("#ffffff", 0.55, { map: marbleTex("#d9c8ad", "rgba(160,135,100,0.35)", 23) }),
    srBoucle: std("#ffffff", 1, { map: noiseTex("#ece5d8", 5) }),
    srLinen: std("#ffffff", 0.95, { map: noiseTex("#d8cbb8", 9, false) }),
    srOak: std("#ffffff", 0.5, { map: grainTex("#b98c5e", "#5b3a1e", 160, 3) }),
    srWalnut: std("#ffffff", 0.42, { map: grainTex("#6a4630", "#2a170c", 180, 4) }),
    srDeck: std("#ffffff", 0.7, { map: deckTex() }),
    srBrass: std("#c9a25e", 0.28, { metalness: 1 }),
    srBronze: std("#2c2521", 0.38, { metalness: 0.85 }),
    srBlack: std("#151517", 0.5, { metalness: 0.3 }),
    srSteel: std("#9a9ea3", 0.3, { metalness: 0.9 }),
    srCream: std("#efe8dc", 0.6),
    srTerracotta: std("#b56f4b", 0.8),
    srSage: std("#8e9a84", 0.85),
    srInk: std("#2a3442", 0.8),
    // hojas botánicas: textura de lámina (nervadura central, venas laterales, brillo cutícula)
    srLeaf: std("#ffffff", 0.42, { map: leafTex("#1f4521", "#3f7a33", "#9cc27a", 31), side: THREE.DoubleSide }),
    srLeaf2: std("#ffffff", 0.48, { map: leafTex("#2c5a26", "#5a9441", "#c4dc98", 47), side: THREE.DoubleSide }),
    srLeaf3: std("#ffffff", 0.5, { map: leafTex("#173a24", "#2f6440", "#86b48c", 59), side: THREE.DoubleSide }),
    srStem: std("#4f6b33", 0.7),
    srBark: std("#6b5640", 0.85),
    srSoil: std("#2b2119", 1),
    srPebble: std("#d8d2c6", 0.75),
    srCeramic: std("#f4f1ec", 0.18),
    srLed: std("#ffd9a0", 0.4, { emissive: "#ffb963", emissiveIntensity: 2.4 }),
    srGlobe: std("#fff1d8", 0.25, { emissive: "#ffd79a", emissiveIntensity: 1.7 }),
    srHalo: std("#ffe3b8", 0.6, { emissive: "#ffc27a", emissiveIntensity: 1.1, transparent: true, opacity: 0.55, depthWrite: false }),
    srSheer: std("#f6f1e8", 0.9, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    srGlass: std("#cfe3e6", 0.03, { metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.6 }),
    srBlackGlass: std("#08090a", 0.06, { metalness: 0.5 }),
    // espejo de baño: plata clara (sin mapa de entorno un metal puro se veía negro)
    srMirror: std("#cdd3d7", 0.08, { metalness: 0.3, emissive: "#5b5f63", emissiveIntensity: 0.45 }),
    srArt0: std("#ffffff", 0.8, { map: artTex(0) }),
    srArt1: std("#ffffff", 0.8, { map: artTex(1) }),
    srArt2: std("#ffffff", 0.8, { map: artTex(2) }),
    srTV: emit(screenTex("tv"), 0.95),
    srMonitor: emit(screenTex("monitor"), 0.9),
  };
}

// ---------------------------------------------------------------- builder
/** Kit compartido del showroom (201, 202): cajas, cilindros, arte, downlights, plantas botánicas, libros, mesitas y clósets. */
export function showroomKit(put0: Put) {
  const id = "P2";
  const Z = floorZ(id);
  const CEIL = ceilingZ(id) - Z;
  const put: Put = (n, g) => put0(`P2i@${n}`, g);
  /** Caja en planta: x0,y0,x1,y1 y alturas sobre el piso terminado. */
  const B = (m: string, x0: number, y0: number, x1: number, y1: number, h0: number, h1: number) => put(m, box(x0, Z + h0, y0, x1, Z + h1, y1));
  const RB = (m: string, x0: number, y0: number, x1: number, y1: number, h0: number, h1: number, r = 0.04) => {
    const sx = x1 - x0, sy = h1 - h0, sz = y1 - y0;
    const g = new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(r, sx / 2.01, sy / 2.01, sz / 2.01));
    g.translate((x0 + x1) / 2, Z + (h0 + h1) / 2, (y0 + y1) / 2);
    put(m, g);
  };
  const CY = (m: string, x: number, y: number, r0: number, r1: number, h0: number, h1: number, seg = 24) =>
    put(m, new THREE.CylinderGeometry(r1, r0, h1 - h0, seg).translate(x, Z + (h0 + h1) / 2, y));
  const SP = (m: string, x: number, y: number, h: number, r: number, sy = 1, detail = 2) => {
    const g = new THREE.IcosahedronGeometry(r, detail);
    g.scale(1, sy, 1);
    put(m, g.translate(x, Z + h, y));
  };
  /** Panel con UV propias (arte, pantallas): normal hacia +x/-x/+y/-y. */
  const PANEL = (m: string, cx: number, cy: number, face: "x+" | "x-" | "y+" | "y-", w: number, h0: number, h1: number, t = 0.012) => {
    const g = new THREE.BoxGeometry(face[0] === "x" ? t : w, h1 - h0, face[0] === "x" ? w : t);
    g.translate(cx, Z + (h0 + h1) / 2, cy);
    g.userData.uvDone = true;
    put(m, g);
  };
  const ART = (m: string, cx: number, cy: number, face: "x+" | "x-" | "y+" | "y-", w: number, h0: number, h1: number) => {
    const s = face[1] === "+" ? 1 : -1;
    const ax = face[0] === "x";
    const fx = (d: number) => (ax ? cx + s * d : cx);
    const fy = (d: number) => (ax ? cy : cy + s * d);
    // marco de nogal negro + paspartú + lienzo
    const W2 = w / 2 + 0.035;
    if (ax) B("srBlack", Math.min(cx, fx(0.03)), cy - W2, Math.max(cx, fx(0.03)), cy + W2, h0 - 0.035, h1 + 0.035);
    else B("srBlack", cx - W2, Math.min(cy, fy(0.03)), cx + W2, Math.max(cy, fy(0.03)), h0 - 0.035, h1 + 0.035);
    PANEL(m, fx(0.036), fy(0.036), face, w, h0, h1);
  };
  const DOWN = (x: number, y: number, halo = 1.1) => {
    CY("srBlack", x, y, 0.06, 0.06, CEIL - 0.012, CEIL - 0.002, 20);
    CY("srGlobe", x, y, 0.045, 0.045, CEIL - 0.016, CEIL - 0.011, 20);
    const pool = new THREE.CircleGeometry(halo / 2, 28);
    pool.rotateX(-Math.PI / 2);
    pool.translate(x, Z + 0.056, y);
    pool.userData.uvDone = true;
    put0("P2d@aptHalo", pool);
  };
  // ---- plantas botánicas (Luisa: «ese árbol hazlo bien, que sea una mata bien hecha»): matera
  // estriada de travertino con tierra y piedras, tallos curvos (tubos) y hojas esculpidas una a una
  // (lámina arqueada con punta, pliegue en la nervadura, tamaños y tonos variados).
  /** Hoja: base en el origen, largo L hacia +x, ancho W, `p` forma (≥1.3 obovada tipo ficus lyrata). */
  const leafGeo = (L: number, W: number, rise: number, droop: number, fold: number, p: number) => {
    const NL = 10;
    const us = [-1, -0.5, 0, 0.5, 1];
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= NL; i++) {
      const t = i / NL;
      const wt = W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, p)), 0.85) + (i === 0 ? 0.004 : 0);
      const hx = L * t;
      const hy = L * (rise * t - droop * t * t);
      for (const u of us) {
        pos.push(hx, hy - Math.abs(u) * fold * wt, u * wt);
        uv.push((u + 1) / 2, t);
      }
    }
    for (let i = 0; i < NL; i++)
      for (let j = 0; j < us.length - 1; j++) {
        const a = i * us.length + j;
        const b = a + us.length;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.userData.uvDone = true;
    return g;
  };
  /** Coloca una hoja: punto de inserción (plano x,y y altura h), rumbo en planta, inclinación y giro. */
  const LEAF = (m: string, ax: number, ay: number, h: number, yaw: number, pitch: number, roll: number, geo: THREE.BufferGeometry) => {
    geo.rotateX(roll);
    geo.rotateZ(pitch);
    geo.rotateY(-yaw);
    put(m, geo.translate(ax, Z + h, ay));
  };
  const STEM = (m: string, pts: Array<[number, number, number]>, r0: number) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([px, py, ph]) => new THREE.Vector3(px, Z + ph, py)));
    const g = new THREE.TubeGeometry(curve, Math.max(6, pts.length * 5), r0, 7, false);
    g.userData.uvDone = true;
    put(m, g);
  };
  const POT = (x: number, y: number, potR: number, potH: number, base: number) => {
    const g = new THREE.CylinderGeometry(potR, potR * 0.78, potH, 64, 6);
    const pa = g.getAttribute("position");
    for (let i = 0; i < pa.count; i++) {
      const px = pa.getX(i), pz = pa.getZ(i);
      const rr = Math.hypot(px, pz);
      if (rr < 1e-4) continue;
      const th = Math.atan2(pz, px);
      const k = 1 + 0.045 * Math.pow(Math.abs(Math.cos(th * 12)), 0.6);
      pa.setX(i, px * k);
      pa.setZ(i, pz * k);
    }
    g.computeVertexNormals();
    put("srTravertine", g.translate(x, Z + base + potH / 2, y));
    put("srBronze", new THREE.TorusGeometry(potR * 1.02, 0.008, 6, 48).rotateX(Math.PI / 2).translate(x, Z + base + potH, y));
    CY("srBlack", x, y, potR * 0.72, potR * 0.72, base, base + 0.015, 32);
    CY("srSoil", x, y, potR * 0.96, potR * 0.96, base + potH - 0.04, base + potH - 0.025, 32);
    const r = rng(Math.round(x * 997 + y * 131));
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * potR * 0.85;
      const pg = new THREE.SphereGeometry(0.006 + r() * 0.008, 8, 5).scale(1, 0.55, 1 + r() * 0.4);
      put("srPebble", pg.translate(x + Math.cos(a) * d, Z + base + potH - 0.024, y + Math.sin(a) * d));
    }
    return base + potH - 0.03;
  };
  type Bounds = { x0: number; y0: number; x1: number; y1: number };
  /** Rumbo hacia un punto al azar dentro del espacio libre (las hojas no entran en muros, TV ni cortinas). */
  const aim = (r: () => number, x: number, y: number, bd: Bounds) => {
    const tx = bd.x0 + r() * (bd.x1 - bd.x0), ty = bd.y0 + r() * (bd.y1 - bd.y0);
    return { yaw: Math.atan2(ty - y, tx - x), room: Math.hypot(tx - x, ty - y) };
  };
  const LEAVES = ["srLeaf", "srLeaf2", "srLeaf3"];
  /**
   * kind "ficus": ficus lyrata (3 troncos curvos, hojas obovadas grandes en espiral);
   * "strelitzia": ave del paraíso (pecíolos largos desde la tierra, láminas de remo);
   * "lirio": espatifilo / calathea de mesa (hojas lanceoladas arqueadas en roseta).
   */
  const PLANT = (kind: "ficus" | "strelitzia" | "lirio", x: number, y: number, potR: number, potH: number, height: number, bd: Bounds, base = 0) => {
    const top = POT(x, y, potR, potH, base);
    const r = rng(Math.round(x * 1000 + y * 77 + height * 13));
    if (kind === "ficus") {
      const trunks = 3;
      for (let k = 0; k < trunks; k++) {
        const a0 = (k / trunks) * 6.283 + r();
        const lean = aim(r, x, y, bd);
        const sx = x + Math.cos(a0) * potR * 0.25, sy = y + Math.sin(a0) * potR * 0.25;
        const hTop = top + height * (0.72 + 0.28 * (k === 0 ? 1 : r()));
        const reach = Math.min(0.22, lean.room * 0.55);
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 5; i++) {
          const t = i / 5;
          const off = reach * Math.sin(t * 1.4) + 0.025 * Math.sin(t * 9 + k);
          pts.push([sx + Math.cos(lean.yaw) * off, sy + Math.sin(lean.yaw) * off, top + (hTop - top) * t]);
        }
        STEM("srBark", pts, 0.016 - k * 0.002);
        // hojas desde el 45 % del tronco hasta la punta, filotaxis en espiral
        const n = 16 + Math.round(r() * 4);
        for (let i = 0; i < n; i++) {
          const t = 0.42 + (0.58 * i) / (n - 1);
          const seg = Math.min(4, Math.floor(t * 5));
          const f = t * 5 - seg;
          const P0 = pts[seg], P1 = pts[seg + 1];
          const ax = P0[0] + (P1[0] - P0[0]) * f, ay = P0[1] + (P1[1] - P0[1]) * f, ah = P0[2] + (P1[2] - P0[2]) * f;
          const d = aim(r, ax, ay, bd);
          const sz = 0.72 + 0.4 * (1 - Math.abs(t - 0.75) * 2) + r() * 0.15;
          const L = Math.min(0.3 * sz, Math.max(0.12, d.room + 0.04));
          const W = L * (0.56 + r() * 0.08);
          const pitch = t > 0.95 ? 1.0 + r() * 0.3 : 0.15 + r() * 0.5;
          // pecíolo corto
          STEM("srStem", [[ax, ay, ah], [ax + Math.cos(d.yaw) * 0.03, ay + Math.sin(d.yaw) * 0.03, ah + 0.02]], 0.0035);
          LEAF(LEAVES[(i + k) % 3], ax + Math.cos(d.yaw) * 0.028, ay + Math.sin(d.yaw) * 0.028, ah + 0.02, d.yaw, pitch, (r() - 0.5) * 0.7, leafGeo(L, W, 0.12, 0.42, 0.22, 1.45));
        }
      }
    } else if (kind === "strelitzia") {
      const n = 11;
      for (let i = 0; i < n; i++) {
        const d = aim(r, x, y, bd);
        const lean = Math.min(0.2, d.room * 0.6) * (0.4 + r() * 0.6);
        const hTop = top + height * (0.45 + r() * 0.35);
        const bx = x + (r() - 0.5) * potR * 0.5, by = y + (r() - 0.5) * potR * 0.5;
        const ex = bx + Math.cos(d.yaw) * lean, ey = by + Math.sin(d.yaw) * lean;
        STEM("srStem", [[bx, by, top], [bx + (ex - bx) * 0.35, by + (ey - by) * 0.35, top + (hTop - top) * 0.5], [ex, ey, hTop]], 0.007);
        const L = height * (0.34 + r() * 0.12);
        LEAF(LEAVES[i % 3], ex, ey, hTop - 0.01, d.yaw, 1.15 + r() * 0.3, (r() - 0.5) * 0.6, leafGeo(L, L * 0.34, 0.05, 0.5, 0.12, 1.0));
      }
    } else {
      const n = 15;
      for (let i = 0; i < n; i++) {
        const d = aim(r, x, y, bd);
        const pl = height * (0.25 + r() * 0.35);
        const out = Math.min(0.05, d.room * 0.3);
        const ex = x + Math.cos(d.yaw) * out, ey = y + Math.sin(d.yaw) * out;
        STEM("srStem", [[x + (r() - 0.5) * 0.02, y + (r() - 0.5) * 0.02, top], [ex, ey, top + pl]], 0.0025 + height * 0.004);
        const L = Math.min(height * (0.5 + r() * 0.25), Math.max(0.06, d.room * 0.9));
        LEAF(LEAVES[i % 3], ex, ey, top + pl, d.yaw, 0.7 + r() * 0.5, (r() - 0.5) * 0.6, leafGeo(L, L * 0.38, 0.1, 0.75, 0.16, 0.95));
      }
    }
  };
  const BOOKS = (x0: number, y: number, h: number, n: number, alongX = true, depth = 0.16) => {
    const cols = ["srInk", "srCream", "srTerracotta", "srSage", "srBlack"];
    let u = 0;
    for (let i = 0; i < n; i++) {
      const t = 0.025 + ((i * 7) % 4) * 0.008;
      const hh = 0.18 + ((i * 5) % 3) * 0.03;
      if (alongX) B(cols[i % 5], x0 + u, y - depth / 2, x0 + u + t, y + depth / 2, h, h + hh);
      else B(cols[i % 5], y - depth / 2, x0 + u, y + depth / 2, x0 + u + t, h, h + hh);
      u += t + 0.002;
    }
  };
  function nightstand(x0: number, y0: number, x1: number, y1: number, small = false) {
    B("srWalnut", x0, y0, x1, y1, 0.3, 0.55);
    B("srBrass", x0 + 0.05, (y0 + y1) / 2 - 0.004, x0 + 0.06, (y0 + y1) / 2 + 0.004, 0.36, 0.5);
    B("srLed", x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02, 0.29, 0.3);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    CY("srTravertine", cx, cy, 0.06, 0.05, 0.55, 0.72, 20);
    SP("srGlobe", cx, cy, 0.82, small ? 0.08 : 0.1, 1, 3);
    if (!small) B("srInk", x0 + 0.04, y0 + 0.04, x0 + 0.2, y0 + 0.26, 0.55, 0.58);
  }
  function closet(x0: number, y0: number, x1: number, y1: number, front: 1 | -1) {
    // front: -1 → frente en y0 (closet contra el muro de y1); +1 → frente en y1
    // Luisa 11-dic-2026 («cajón blanco»): carpintería de piso a techo en roble con todas las hojas en el
    // mismo plano (antes las hojas pares quedaban enterradas en el cuerpo crema y se veían blancas),
    // cuerpo y marco de nogal, buñas oscuras entre hojas, zócalo negro rehundido y tiradores verticales.
    const fy = front < 0 ? y0 : y1;
    const Y = (a: number, b: number): [number, number] => [Math.min(fy - front * a, fy - front * b), Math.max(fy - front * a, fy - front * b)];
    let [a, b] = Y(0.036, Math.min(0.5, y1 - y0));
    B("srWalnut", x0, a, x1, b, 0, CEIL - 0.004);
    [a, b] = Y(0.05, 0.09);
    B("srBlack", x0 + 0.03, a, x1 - 0.03, b, 0, 0.085);
    [a, b] = Y(0.0, 0.036);
    B("srWalnut", x0, a, x0 + 0.03, b, 0, CEIL - 0.004);
    B("srWalnut", x1 - 0.03, a, x1, b, 0, CEIL - 0.004);
    B("srWalnut", x0, a, x1, b, CEIL - 0.07, CEIL - 0.004);
    [a, b] = Y(0.03, 0.036);
    B("srBlack", x0 + 0.03, a, x1 - 0.03, b, 0.085, CEIL - 0.07);
    const n = Math.max(2, Math.round((x1 - x0 - 0.06) / 0.55));
    const w = (x1 - x0 - 0.06) / n;
    for (let i = 0; i < n; i++) {
      const da = x0 + 0.03 + i * w + 0.006, db = x0 + 0.03 + (i + 1) * w - 0.006;
      [a, b] = Y(0.008, 0.03);
      B("srOak", da, a, db, b, 0.095, CEIL - 0.076);
      const hx = i % 2 ? da + 0.05 : db - 0.062;
      [a, b] = Y(-0.018, 0.008);
      B("srBronze", hx, a, hx + 0.012, b, 0.75, 1.6);
    }
    [a, b] = Y(0.036, 0.4);
    B("srLed", x0 + 0.04, a, x1 - 0.04, b, CEIL - 0.016, CEIL - 0.006);
  }
  return { Z, CEIL, put, B, RB, CY, SP, PANEL, ART, DOWN, PLANT, BOOKS, nightstand, closet };
}
export type ShowroomKit = ReturnType<typeof showroomKit>;

export function buildShowroom201(put0: Put) {
  const { Z, CEIL, put, B, RB, CY, SP, PANEL, ART, DOWN, PLANT, BOOKS, nightstand, closet } = showroomKit(put0);

  // ======================= HALL DE ACCESO (21.71–23.335 × 29.939–33.699)
  {
    // consola flotante de roble acanalado + tapa de mármol (muro occidental)
    const x0 = 21.71, x1 = 22.03, y0 = 32.1, y1 = 33.4;
    B("srOak", x0, y0, x1 - 0.01, y1, 0.3, 0.84);
    for (let y = y0 + 0.02; y < y1 - 0.02; y += 0.045) CY("srOak", x1 - 0.008, y + 0.02, 0.016, 0.016, 0.31, 0.83, 10);
    B("srMarble", x0, y0 - 0.02, x1 + 0.02, y1 + 0.02, 0.84, 0.87);
    B("srLed", x0 + 0.02, y0 + 0.03, x1 - 0.03, y1 - 0.03, 0.285, 0.295);
    // bandeja de latón, jarrón y esfera
    B("srBrass", 21.78, 32.3, 21.98, 32.62, 0.87, 0.885);
    CY("srCeramic", 21.88, 33.1, 0.05, 0.08, 0.87, 1.15, 24);
    CY("srBlack", 21.88, 33.1, 0.035, 0.05, 1.15, 1.2, 16);
    for (let i = 0; i < 3; i++) CY("trunk", 21.88 + (i - 1) * 0.02, 33.1, 0.003, 0.003, 1.2, 1.55 + i * 0.06, 5);
    SP("srTravertine", 21.88, 32.46, 0.93, 0.045);
    // espejo redondo con halo LED cálido
    const mir = new THREE.CylinderGeometry(0.36, 0.36, 0.012, 48);
    mir.rotateZ(Math.PI / 2);
    put("mirror", mir.translate(21.73, Z + 1.55, 32.75));
    const halo = new THREE.TorusGeometry(0.37, 0.012, 8, 64);
    halo.rotateY(Math.PI / 2);
    put("srLed", halo.translate(21.722, Z + 1.55, 32.75));
    // arte junto al acceso
    ART("srArt2", 21.71, 30.42, "x+", 0.6, 1.15, 1.9);
    // tapete de bienvenida
    B("srLinen", 21.85, 30.95, 22.55, 31.85, 0.0, 0.012);
    for (const y of [30.6, 31.7, 32.8]) DOWN(22.52, y);
    for (const y of [34.6, 36.2, 37.8, 39.2]) DOWN(22.26, y, 0.9);
    // arte del pasillo (muro occidental del pasillo)
    ART("srArt1", 21.71, 35.3, "x+", 0.7, 1.1, 1.95);
  }

  // ======================= ESTUDIO (21.71–23.335 × 27.629–29.819)
  {
    // escritorio ejecutivo de nogal con faldón de roble, contra el muro occidental
    B("srWalnut", 21.71, 27.7, 22.31, 29.5, 0.735, 0.77);
    B("srOak", 21.72, 27.7, 21.76, 29.5, 0.0, 0.735);
    B("srOak", 21.72, 27.7, 22.3, 27.74, 0.0, 0.735);
    B("srOak", 21.72, 29.46, 22.3, 29.5, 0.0, 0.735);
    B("srWalnut", 21.76, 28.7, 22.25, 29.45, 0.55, 0.735); // cajonera
    B("srBrass", 22.25, 28.95, 22.26, 29.2, 0.63, 0.645);
    // monitor ultrawide curvo (aprox.) + soporte
    PANEL("srBlackGlass", 21.83, 28.55, "x+", 0.9, 0.9, 1.3, 0.03);
    PANEL("srMonitor", 21.85, 28.55, "x+", 0.86, 0.92, 1.28, 0.006);
    B("srSteel", 21.79, 28.52, 21.82, 28.58, 0.77, 0.98);
    B("srSteel", 21.76, 28.45, 21.95, 28.65, 0.77, 0.78);
    // teclado, mouse, portátil
    B("srBlack", 22.0, 28.32, 22.14, 28.78, 0.77, 0.785);
    RB("srBlack", 22.02, 28.9, 22.1, 28.96, 0.77, 0.795, 0.015);
    B("srSteel", 21.9, 29.05, 22.18, 29.4, 0.77, 0.785);
    PANEL("srMonitor", 21.92, 29.22, "x+", 0.32, 0.785, 0.98, 0.008);
    // lámpara de escritorio de latón
    CY("srBrass", 21.82, 27.85, 0.06, 0.06, 0.77, 0.785);
    CY("srBrass", 21.82, 27.85, 0.008, 0.008, 0.785, 1.2, 8);
    CY("shade", 21.86, 27.85, 0.09, 0.05, 1.12, 1.24, 20);
    SP("srGlobe", 21.86, 27.85, 1.13, 0.03);
    // silla escultórica
    RB("srBoucle", 22.42, 28.38, 22.88, 28.84, 0.42, 0.52, 0.06);
    RB("srBoucle", 22.82, 28.36, 22.9, 28.86, 0.5, 0.95, 0.04);
    CY("srBlack", 22.65, 28.61, 0.025, 0.025, 0.08, 0.42, 10);
    for (let i = 0; i < 5; i++) B("srBlack", 22.65 + Math.cos(i * 1.256) * 0.0, 28.61, 22.65 + Math.cos(i * 1.256) * 0.27, 28.61 + Math.sin(i * 1.256) * 0.27 + 0.02, 0.05, 0.08);
    // repisas flotantes con libros y planta (muro norte)
    for (const h of [1.35, 1.72]) {
      B("srWalnut", 22.4, 27.629, 23.25, 27.85, h, h + 0.035);
    }
    BOOKS(22.45, 27.74, 1.385, 10);
    BOOKS(22.95, 27.74, 1.755, 6);
    PLANT("lirio", 22.8, 27.74, 0.06, 0.11, 0.2, { x0: 22.62, y0: 27.66, x1: 23.1, y1: 27.95 }, 1.385);
    ART("srArt0", 23.335, 28.55, "x-", 0.55, 1.15, 1.85);
    B("srLinen", 22.35, 27.85, 23.2, 29.0, 0.0, 0.01);
    DOWN(22.6, 28.7, 1.0);
  }

  // ======================= HABITACIÓN 1 (23.455–25.59 × 27.629–30.839), cama DWG 23.687–25.087 × 27.708–29.658
  {
    const x0 = 23.687, x1 = 25.087, y0 = 27.708, y1 = 29.658;
    bed(x0, y0, x1, y1, "y0");
    // mesita flotante oriente
    nightstand(25.12, 27.7, 25.52, 28.06);
    ART("srArt2", 25.59, 29.0, "x-", 0.55, 1.2, 1.9);
    DOWN(24.4, 29.9);
  }
  // ======================= HABITACIÓN 2 · PRINCIPAL (22.931–25.758 × 33.699–36.799)
  {
    bed(23.84, 34.5, 25.74, 35.9, "x1", true);
    nightstand(25.33, 34.08, 25.73, 34.46);
    nightstand(25.33, 35.94, 25.73, 36.27);
    // TV delgado + repisa flotante (muro norte, al oriente del vano del baño)
    B("srWalnut", 24.5, 33.699, 25.45, 33.9, 0.62, 0.66);
    PANEL("srBlackGlass", 24.97, 33.72, "y+", 0.95, 1.05, 1.6, 0.025);
    PANEL("srTV", 24.97, 33.734, "y+", 0.91, 1.07, 1.58, 0.004);
    PLANT("lirio", 24.6, 33.79, 0.05, 0.1, 0.2, { x0: 24.45, y0: 33.72, x1: 24.75, y1: 33.98 }, 0.66);
    // cortinas (ventana occidental y 34.199–35.399)
    curtains(22.95, 34.12, 35.48);
    // tapete bajo la cama
    B("srLinen", 23.55, 34.3, 25.3, 36.1, 0.0, 0.012);
    DOWN(23.4, 35.2);
    DOWN(24.7, 34.2, 0.8);
  }
  // ======================= HABITACIÓN 3 (22.931–25.917 × 36.919–39.619)
  {
    bed(23.93, 38.0, 25.83, 39.4, "x1");
    nightstand(25.45, 37.55, 25.84, 37.9, true);
    curtains(22.95, 38.04, 39.4);
    B("srLinen", 23.6, 37.85, 25.3, 39.5, 0.0, 0.012);
    // escritorio compacto / tocador flotante bajo la ventana? (no: muro sur, junto a la puerta del pasillo)
    DOWN(23.6, 38.7);
  }
  // closets de piso a techo con puertas corredizas de roble y tiradores verticales de latón
  closet(24.249, 30.341, 25.657, 30.839, -1);
  closet(23.829, 36.301, 25.829, 36.799, -1);
  closet(23.846, 36.919, 25.846, 37.417, 1);

  // ======================= BAÑOS
  bath(30.959, 32.259);
  bath(32.38, 33.579);

  // ======================= COCINA (21.71–25.919 × 39.739–41.539)
  {
    const yb = 39.739;
    // muebles bajos (nogal mate, cajones) a lo largo del muro norte, 23.49–25.91
    B("srBlack", 23.5, yb + 0.02, 25.9, yb + 0.5, 0, 0.1);
    for (let i = 0; i < 5; i++) {
      const u0 = 23.49 + i * 0.484, u1 = u0 + 0.48;
      B("srWalnut", u0 + 0.004, yb + 0.02, u1 - 0.004, yb + 0.56, 0.1, 0.86);
      for (const h of [0.48, 0.66]) B("srBlack", u0 + 0.004, yb + 0.56, u1 - 0.004, yb + 0.565, h, h + 0.006);
      B("srBrass", (u0 + u1) / 2 - 0.12, yb + 0.565, (u0 + u1) / 2 + 0.12, yb + 0.58, 0.8, 0.812);
    }
    // horno empotrado bajo la cubierta de inducción
    PANEL("srBlackGlass", 25.31, yb + 0.567, "y+", 0.56, 0.18, 0.74, 0.01);
    B("srSteel", 25.05, yb + 0.57, 25.57, yb + 0.59, 0.69, 0.705);
    // cubierta Calacatta + salpicadero de mármol hasta los altos
    B("srMarble", 23.49, yb, 25.911, yb + 0.62, 0.86, 0.9);
    B("srMarble", 23.49, yb, 25.911, yb + 0.015, 0.9, 1.5);
    // altos de roble con LED cálido inferior (excepto sobre la estufa)
    for (let i = 0; i < 5; i++) {
      const u0 = 23.49 + i * 0.484, u1 = u0 + 0.48;
      if (u1 > 24.97 && u0 < 25.65) continue;
      B("srOak", u0 + 0.004, yb + 0.015, u1 - 0.004, yb + 0.36, 1.5, 2.3);
      B("srBlack", (u0 + u1) / 2 - 0.004, yb + 0.36, (u0 + u1) / 2 + 0.004, yb + 0.375, 1.56, 1.76);
      B("srLed", u0 + 0.02, yb + 0.25, u1 - 0.02, yb + 0.3, 1.49, 1.5);
    }
    // campana slim de acero cepillado
    B("srSteel", 25.0, yb + 0.015, 25.62, yb + 0.48, 1.55, 1.62);
    B("srLed", 25.05, yb + 0.25, 25.57, yb + 0.4, 1.545, 1.55);
    B("srSteel", 25.19, yb + 0.015, 25.43, yb + 0.26, 1.62, CEIL);
    // cubierta de inducción de vidrio negro
    B("srBlackGlass", 25.03, 39.8, 25.6, 40.2, 0.9, 0.906);
    for (const [dx, dy, r] of [[-0.14, -0.09, 0.08], [0.14, -0.09, 0.07], [-0.14, 0.1, 0.07], [0.14, 0.1, 0.09]]) {
      const t = new THREE.TorusGeometry(r, 0.003, 4, 32);
      t.rotateX(Math.PI / 2);
      put("srSteel", t.translate(25.31 + dx, Z + 0.908, 40.0 + dy));
    }
    // lavaplatos bajo cubierta + grifería gooseneck negro mate
    B("stainless", 23.8, 39.82, 24.25, 40.16, 0.72, 0.89);
    B("water2", 23.82, 39.84, 24.23, 40.14, 0.74, 0.745);
    CY("srBlack", 24.02, 39.8, 0.018, 0.018, 0.9, 1.25, 12);
    const neck = new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI);
    neck.rotateY(-Math.PI / 2);
    put("srBlack", neck.translate(24.02, Z + 1.25, 39.9));
    CY("srBlack", 24.02, 40.0, 0.012, 0.012, 1.12, 1.25, 10);
    // tabla de cortar, cafetera espresso, canecas de cerámica
    RB("srOak", 24.35, 39.82, 24.72, 40.1, 0.9, 0.92, 0.01);
    RB("srSteel", 24.78, 39.78, 24.98, 40.05, 0.9, 1.22, 0.03);
    B("srBlack", 24.8, 40.04, 24.96, 40.07, 1.05, 1.15);
    CY("srBlack", 24.88, 40.1, 0.025, 0.025, 0.96, 1.0, 12);
    for (const [x, h] of [[23.58, 0.2], [23.68, 0.16], [23.76, 0.13]]) CY("srCeramic", x, 39.83, 0.045, 0.045, 0.9, 0.9 + h, 20);
    // nevera French-door de acero oscuro (DWG 22.811–23.461 × 39.759–40.414)
    RB("srSteel", 22.82, 39.76, 23.45, 40.4, 0.0, 1.85, 0.02);
    B("srBlack", 23.13, 40.395, 23.14, 40.41, 0.95, 1.84);
    B("srBlack", 22.82, 40.395, 23.45, 40.41, 0.9, 0.91);
    for (const x of [23.09, 23.18]) B("srBrass", x, 40.41, x + 0.015, 40.44, 1.05, 1.6);
    B("srBrass", 22.9, 40.41, 23.36, 40.44, 0.78, 0.795);
    // columna alta sobre la nevera con microondas
    B("srOak", 22.811, 39.74, 23.461, 40.36, 1.9, CEIL);
    PANEL("srBlackGlass", 23.136, 40.366, "y+", 0.5, 1.95, 2.25, 0.01);
    // barra / península (DWG 22.829–24.831 × 41.041–41.539) con voladizo hacia la sala
    B("srWalnut", 22.84, 41.05, 24.82, 41.45, 0.1, 0.9);
    for (let x = 22.86; x < 24.8; x += 0.05) B("srOak", x, 41.45, x + 0.03, 41.47, 0.12, 0.88);
    B("srLed", 22.86, 41.47, 24.8, 41.48, 0.1, 0.11);
    B("srMarble", 22.829, 41.02, 24.831, 41.68, 0.9, 0.94);
    B("srMarble", 24.79, 41.04, 24.831, 41.66, 0.0, 0.9);
    // frutero y flores en la barra
    CY("srTravertine", 23.0, 41.3, 0.12, 0.07, 0.94, 1.0, 24);
    for (let i = 0; i < 5; i++) SP(i % 2 ? "srTerracotta" : "srSage", 22.96 + (i % 3) * 0.04, 41.27 + (i % 2) * 0.05, 1.03, 0.035, 1, 1);
    // 3 taburetes de diseño (sillas del DWG, lado sala)
    for (const x of [23.2, 23.75, 24.3]) {
      RB("srBoucle", x - 0.19, 41.7, x + 0.19, 42.0, 0.64, 0.72, 0.05);
      RB("srBoucle", x - 0.18, 41.95, x + 0.18, 42.0, 0.72, 0.92, 0.02);
      for (const [dx, dy] of [[-0.15, 0], [0.15, 0]]) B("srBrass", x + dx - 0.01, 41.72 + dy, x + dx + 0.01, 41.74 + dy, 0, 0.64);
      for (const [dx, dy] of [[-0.15, 0.24], [0.15, 0.24]]) B("srBrass", x + dx - 0.01, 41.72 + dy - 0.02, x + dx + 0.01, 41.72 + dy, 0, 0.64);
      B("srBrass", x - 0.16, 41.72, x + 0.16, 41.74, 0.25, 0.262);
      for (const dx of [-0.15, 0.15]) B("srBrass", x + dx - 0.008, 41.72, x + dx + 0.008, 41.96, 0.25, 0.262);
    }
    // lámparas colgantes: esferas de vidrio cálido sobre la barra + lineal de latón (comedor de barra)
    for (const x of [23.25, 24.35]) {
      CY("srBrass", x, 41.29, 0.003, 0.003, 1.72, CEIL, 6);
      SP("srGlobe", x, 41.29, 1.62, 0.12, 1, 3);
      CY("srBrass", x, 41.29, 0.03, 0.03, 1.72, 1.75, 16);
    }
    B("srBrass", 23.45, 41.27, 24.15, 41.31, 1.68, 1.72);
    B("srGlobe", 23.47, 41.275, 24.13, 41.305, 1.665, 1.68);
    for (const x of [23.5, 24.1]) CY("srBrass", x, 41.29, 0.002, 0.002, 1.72, CEIL, 4);
    DOWN(22.26, 40.6, 0.9);
    DOWN(24.3, 40.7, 1.0);
  }

  // ======================= SALA · COMEDOR (21.71–24.833 × 41.539–44.239)
  {
    // sofá DWG 21.761–22.386 × 42.273–44.073 (mira a +x): bouclé, cojines, manta
    const sx0 = 21.761, sx1 = 22.386, sy0 = 42.273, sy1 = 44.073;
    B("srBlack", sx0 + 0.05, sy0 + 0.05, sx1 - 0.05, sy1 - 0.05, 0.0, 0.06);
    RB("srBoucle", sx0, sy0, sx1, sy1, 0.06, 0.4, 0.06);
    RB("srBoucle", sx0, sy0, sx1, sy0 + 0.16, 0.3, 0.62, 0.07);
    RB("srBoucle", sx0, sy1 - 0.16, sx1, sy1, 0.3, 0.62, 0.07);
    RB("srBoucle", sx0, sy0 + 0.1, sx0 + 0.2, sy1 - 0.1, 0.36, 0.84, 0.08);
    for (let i = 0; i < 3; i++) {
      const a = sy0 + 0.16 + (i * (sy1 - sy0 - 0.32)) / 3, b = a + (sy1 - sy0 - 0.32) / 3;
      RB("srBoucle", sx0 + 0.16, a + 0.008, sx1 - 0.01, b - 0.008, 0.38, 0.5, 0.06);
      RB("srBoucle", sx0 + 0.15, a + 0.02, sx0 + 0.3, b - 0.02, 0.48, 0.8, 0.07);
    }
    RB("srTerracotta", 21.97, 42.48, 22.09, 42.88, 0.5, 0.86, 0.06);
    RB("srSage", 21.98, 43.5, 22.1, 43.86, 0.5, 0.82, 0.06);
    RB("srLinen", 21.95, 43.15, 22.07, 43.45, 0.5, 0.78, 0.06);
    RB("srLinen", 22.0, 43.6, 22.39, 43.95, 0.5, 0.53, 0.01); // manta
    B("srLinen", 22.37, 43.6, 22.4, 43.95, 0.2, 0.53);
    // tapete tejido
    B("srLinen", 22.45, 42.25, 24.3, 44.0, 0.0, 0.014);
    // mesa de centro mármol + nogal, libros, bandeja, tazas, escultura
    CY("srWalnut", 23.0, 43.2, 0.3, 0.3, 0.0, 0.3, 48);
    CY("srMarble", 23.0, 43.2, 0.34, 0.34, 0.3, 0.34, 48);
    B("srInk", 22.82, 43.0, 23.1, 43.22, 0.34, 0.37);
    B("srCream", 22.84, 43.02, 23.08, 43.2, 0.37, 0.39);
    B("srBrass", 23.05, 43.25, 23.25, 43.45, 0.34, 0.35);
    for (const [x, y] of [[23.1, 43.3], [23.19, 43.38]]) CY("srCeramic", x, y, 0.03, 0.035, 0.35, 0.42, 16);
    SP("srTravertine", 22.95, 43.42, 0.42, 0.06, 1.3);
    // muro de TV (x 24.833): listones de roble de piso a techo, LED indirecto, credenza flotante
    for (let y = 41.95; y < 44.2; y += 0.06) B("srOak", 24.79, y, 24.833, y + 0.04, 0.0, CEIL);
    B("srWalnut", 24.785, 41.95, 24.8, 44.2, 0.0, CEIL); // fondo oscuro entre listones
    B("srLed", 24.77, 41.95, 24.78, 44.2, CEIL - 0.04, CEIL - 0.03);
    B("srWalnut", 24.45, 42.35, 24.78, 43.85, 0.2, 0.6);
    for (let i = 0; i < 3; i++) B("srOak", 24.445, 42.37 + i * 0.5, 24.45, 42.83 + i * 0.5, 0.22, 0.58);
    B("srLed", 24.5, 42.4, 24.74, 43.8, 0.19, 0.2);
    // TV 4K + barra de sonido + halo
    B("srHalo", 24.775, 42.3, 24.78, 43.9, 0.9, 1.85);
    PANEL("srBlackGlass", 24.76, 43.1, "x-", 1.3, 1.0, 1.74, 0.03);
    PANEL("srTV", 24.744, 43.1, "x-", 1.26, 1.02, 1.72, 0.004);
    B("srBlack", 24.68, 42.7, 24.76, 43.5, 0.62, 0.69);
    // decoración de la credenza
    CY("srCeramic", 24.6, 43.7, 0.05, 0.07, 0.6, 0.85, 20);
    BOOKS(42.45, 24.6, 0.6, 5, false, 0.2);
    // ficus lyrata en matera estriada de travertino, en la esquina entre la credenza y la corrediza
    PLANT("ficus", 24.61, 43.98, 0.13, 0.4, 1.5, { x0: 24.12, y0: 43.74, x1: 24.72, y1: 44.1 });
    // arte sobre el sofá
    ART("srArt0", 21.71, 43.18, "x+", 0.9, 1.15, 1.85);
    // cortinas de lino (blackout) + visillo flanqueando la corrediza
    for (const [a, b] of [[21.72, 22.12], [24.6, 24.78]]) {
      B("srLinen", a, 44.12, b, 44.18, 0.02, WINDOW_HEAD + 0.05);
      B("srSheer", a, 44.19, b + 0.05, 44.21, 0.02, WINDOW_HEAD + 0.05);
    }
    B("srBlack", 21.72, 44.15, 24.8, 44.17, WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
    // (lámpara de pie retirada: Luisa 11-dic-2026 «quita la lámpara, no la quiero»)
    DOWN(23.2, 42.4);
    DOWN(23.5, 43.6);
  }

  // ======================= ZONA DE ROPAS (24.953–25.949 × 41.359–43.258)
  {
    // torre lavadora-secadora de carga frontal
    for (const [h0, h1] of [[0.02, 0.86], [0.88, 1.72]]) {
      RB("srCeramic", 25.32, 42.6, 25.92, 43.22, h0, h1, 0.02);
      const door = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 40);
      door.rotateX(Math.PI / 2);
      put("srBlackGlass", door.translate(25.62, Z + (h0 + h1) / 2 - 0.04, 42.592));
      const rim = new THREE.TorusGeometry(0.205, 0.015, 8, 40);
      put("srSteel", rim.translate(25.62, Z + (h0 + h1) / 2 - 0.04, 42.585));
      B("srBlack", 25.35, 42.585, 25.89, 42.6, h1 - 0.12, h1 - 0.03);
      B("srLed", 25.78, 42.582, 25.86, 42.585, h1 - 0.09, h1 - 0.07);
    }
    // lavadero con grifería
    B("srWalnut", 25.42, 41.9, 25.93, 42.5, 0.0, 0.86);
    B("srMarble", 25.4, 41.88, 25.94, 42.52, 0.86, 0.9);
    B("srCeramic", 25.5, 41.98, 25.85, 42.42, 0.89, 0.905);
    CY("srBlack", 25.9, 42.2, 0.015, 0.015, 0.9, 1.15, 10);
    B("srBlack", 25.74, 42.19, 25.9, 42.21, 1.13, 1.15);
    // gabinete superior + persiana de ventilación
    B("srOak", 25.32, 41.88, 25.93, 43.22, 1.95, CEIL);
    for (let i = 0; i < 6; i++) B("srBlack", 25.0 + i * 0.12, 43.24, 25.08 + i * 0.12, 43.258, 2.3, 2.42);
    // canasto y botellas
    CY("srOak", 25.15, 43.05, 0.14, 0.16, 0.0, 0.42, 20);
    CY("srLinen", 25.15, 43.05, 0.13, 0.13, 0.42, 0.46, 20);
    for (const [x, c] of [[25.55, "srSage"], [25.66, "srCream"]] as Array<[number, string]>) CY(c, x, 42.42, 0.035, 0.035, 0.9, 1.12, 14);
    DOWN(25.45, 42.3, 0.8);
  }

  // ======================= BALCÓN (21.989–24.903 × 44.389–45.139)
  {
    for (let x = 21.99; x < 24.9; x += 0.14) B("srDeck", x, 44.395, Math.min(24.9, x + 0.13), 45.135, 0.0, 0.03);
    // vidrio templado + pasamanos negro sobre el antepecho (colisión: muro "railing" del DWG)
    B("srGlass", 21.99, 45.1, 24.9, 45.115, 0.1, 1.05);
    B("srBlack", 21.95, 45.09, 24.94, 45.14, 1.05, 1.09);
    // mesa bistró + 2 sillas
    CY("srBlack", 23.95, 44.78, 0.18, 0.18, 0.0, 0.02, 24);
    CY("srBlack", 23.95, 44.78, 0.02, 0.02, 0.02, 0.7, 10);
    CY("srTravertine", 23.95, 44.78, 0.22, 0.22, 0.7, 0.73, 32);
    CY("srCeramic", 23.92, 44.75, 0.03, 0.03, 0.73, 0.82, 12);
    for (const x of [23.6, 24.3]) {
      RB("srBoucle", x - 0.16, 44.6, x + 0.16, 44.95, 0.42, 0.5, 0.04);
      RB("srBlack", x - 0.16, 44.92, x + 0.16, 44.96, 0.5, 0.85, 0.015);
      for (const [dx, dy] of [[-0.13, 0], [0.13, 0], [-0.13, 0.31], [0.13, 0.31]]) B("srBlack", x + dx - 0.01, 44.62 + dy - 0.01, x + dx + 0.01, 44.62 + dy + 0.01, 0, 0.42);
    }
    PLANT("strelitzia", 24.69, 44.78, 0.16, 0.5, 1.45, { x0: 24.42, y0: 44.47, x1: 24.86, y1: 45.08 });
    PLANT("lirio", 22.15, 44.95, 0.13, 0.32, 0.5, { x0: 22.0, y0: 44.72, x1: 22.42, y1: 45.11 });
    // aplique exterior cálido
    B("srBlack", 24.7, 44.389, 24.8, 44.43, 1.85, 2.15);
    B("srGlobe", 24.715, 44.43, 24.785, 44.44, 1.88, 2.12);
  }

  // ======================= PUERTA CORREDIZA DEL BALCÓN (aluminio bronce + vidrio templado)
  {
    const S = BALCONY_201;
    const yw0 = 44.245, yw1 = 44.389, H = WINDOW_HEAD;
    // marco perimetral, riel inferior doble y riel superior
    B("srBronze", S.x0 - 0.03, yw0, S.x0 + 0.005, yw1, 0, H);
    B("srBronze", S.x1 - 0.005, yw0, S.x1 + 0.03, yw1, 0, H);
    B("srBronze", S.x0 - 0.03, yw0, S.x1 + 0.03, yw1, H - 0.06, H);
    B("srBronze", S.x0, yw0, S.x1, yw1, 0, 0.012);
    for (const y of [S.yIn, S.yOut]) B("srSteel", S.x0, y - 0.004, S.x1, y + 0.004, 0.012, 0.026);
    const panel = (pm: Put, a: number, b: number, y: number, pull: number) => {
      const P = (m: string, x0: number, x1: number, h0: number, h1: number, t = 0.025) => pm(m, box(x0, Z + h0, y - t, x1, Z + h1, y + t));
      P("srBronze", a, a + 0.06, 0.03, H - 0.07);
      P("srBronze", b - 0.06, b, 0.03, H - 0.07);
      P("srBronze", a, b, 0.03, 0.12);
      P("srBronze", a, b, H - 0.13, H - 0.07);
      P("srGlass", a + 0.06, b - 0.06, 0.12, H - 0.13, 0.005);
      if (pull) {
        const hx = pull > 0 ? a + 0.03 : b - 0.03;
        for (const s of [-1, 1]) pm("srBlack", box(hx - 0.012, Z + 0.85, y + s * 0.045 - 0.012, hx + 0.012, Z + 1.45, y + s * 0.045 + 0.012));
      }
    };
    // hoja fija (riel exterior, oriente)
    panel(put, S.split - 0.04, S.x1, S.yOut, 0);
    // hoja corrediza (riel interior, occidente): malla propia animada en +x (scene/index.ts)
    const leaf: Put = (m, g) => put0(`P2i@${BALCONY_201_LEAF}:${m}`, g);
    panel(leaf, S.x0, S.split + 0.03, S.yIn, 1);
  }

  // ---------------------------------------------------------------- piezas reutilizables
  function bed(x0: number, y0: number, x1: number, y1: number, head: "y0" | "x1", master = false) {
    // base flotante + colchón + duvet + almohadas + pie de cama, cabecero tapizado con listones y LED
    const alongX = head === "x1";
    B("srBlack", x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, 0.0, 0.12);
    B("srLed", x0 + 0.08, y0 + 0.08, x1 - 0.08, y1 - 0.08, 0.02, 0.03);
    RB("srWalnut", x0, y0, x1, y1, 0.12, 0.3, 0.02);
    if (alongX) {
      RB("bedFabric", x0 + 0.02, y0 + 0.02, x1 - 0.12, y1 - 0.02, 0.3, 0.52, 0.06);
      RB("duvet", x0 - 0.01, y0 - 0.01, x1 - 0.55, y1 + 0.01, 0.5, 0.58, 0.05);
      RB("srLinen", x0 + 0.05, y0 - 0.02, x0 + 0.5, y1 + 0.02, 0.57, 0.62, 0.02);
      const n = 2, w = (y1 - y0 - 0.12) / n;
      for (let i = 0; i < n; i++) {
        RB("srCream", x1 - 0.5, y0 + 0.06 + i * w, x1 - 0.16, y0 + 0.06 + (i + 1) * w - 0.03, 0.52, 0.72, 0.07);
        RB("srBoucle", x1 - 0.62, y0 + 0.12 + i * w, x1 - 0.48, y0 + 0.06 + (i + 1) * w - 0.1, 0.52, 0.8, 0.06);
      }
      RB(master ? "srTerracotta" : "srSage", x1 - 0.7, (y0 + y1) / 2 - 0.22, x1 - 0.6, (y0 + y1) / 2 + 0.22, 0.54, 0.78, 0.05);
      // cabecero ancho
      const hw = master ? 0.55 : 0.15;
      RB("srBoucle", x1 - 0.1, y0 - hw, x1 + 0.0, y1 + hw, 0.3, 1.2, 0.04);
      for (let y = y0 - hw - 0.25; y < y1 + hw + 0.25; y += 0.07) if (master) B("srOak", x1 - 0.0, y, x1 + 0.03, y + 0.045, 1.2, CEIL);
      B("srLed", x1 - 0.12, y0 - hw, x1 - 0.1, y1 + hw, 1.2, 1.21);
      ART(master ? "srArt1" : "srArt0", x1 + (master ? 0.03 : 0.02), (y0 + y1) / 2, "x-", 0.9, 1.4, 1.95);
      if (master) {
        // banca de pie de cama
        RB("srBoucle", x0 + 0.06, y0 + 0.25, x0 + 0.42, y1 - 0.25, 0.3, 0.46, 0.05);
      }
    } else {
      RB("bedFabric", x0 + 0.02, y0 + 0.12, x1 - 0.02, y1 - 0.02, 0.3, 0.52, 0.06);
      RB("duvet", x0 - 0.01, y0 + 0.55, x1 + 0.01, y1 + 0.01, 0.5, 0.58, 0.05);
      RB("srLinen", x0 - 0.02, y1 - 0.5, x1 + 0.02, y1 - 0.05, 0.57, 0.62, 0.02);
      const w = (x1 - x0 - 0.12) / 2;
      for (let i = 0; i < 2; i++) RB("srCream", x0 + 0.06 + i * w, y0 + 0.16, x0 + 0.06 + (i + 1) * w - 0.03, y0 + 0.5, 0.52, 0.72, 0.07);
      RB("srSage", (x0 + x1) / 2 - 0.2, y0 + 0.5, (x0 + x1) / 2 + 0.2, y0 + 0.6, 0.54, 0.76, 0.05);
      RB("srBoucle", x0 - 0.05, y0 - 0.06, x1 + 0.05, y0 + 0.04, 0.3, 1.15, 0.04);
      B("srLed", x0 - 0.05, y0 + 0.04, x1 + 0.05, y0 + 0.06, 1.15, 1.16);
      ART("srArt1", (x0 + x1) / 2, y0 - 0.075, "y+", 0.8, 1.35, 1.9);
    }
  }
  function curtains(x: number, ya: number, yb: number) {
    // Luisa 11-dic-2026: sin cortinas ni visillo sobre los vidrios interiores de alcoba (franjas beige + caja gris)
    if (x > -1e9) return;
    B("srBlack", x, ya - 0.05, x + 0.02, yb + 0.05, WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
    for (const [a, b] of [[ya - 0.05, ya + 0.15], [yb - 0.15, yb + 0.05]]) {
      B("srLinen", x + 0.01, a, x + 0.06, b, 0.02, WINDOW_HEAD + 0.06);
    }
    B("srSheer", x + 0.07, ya + 0.15, x + 0.08, yb - 0.15, 0.02, WINDOW_HEAD + 0.06);
  }
  function bath(yN: number, yS: number) {
    // muro de vanidad en mármol Calacatta y ducha en porcelanato de gran formato
    B("srMarble", 23.456, yN, 24.12, yN + 0.012, 0.0, 2.3);
    B("srTravertine", 24.8, yN, 25.66, yN + 0.012, 0.0, 2.3);
    // vanidad flotante de nogal + cubierta de piedra + lavamanos de sobreponer
    B("srWalnut", 23.47, yN + 0.012, 24.03, yN + 0.47, 0.42, 0.8);
    B("srBrass", 23.6, yN + 0.47, 23.9, yN + 0.48, 0.7, 0.712);
    B("srLed", 23.49, yN + 0.03, 24.01, yN + 0.45, 0.41, 0.42);
    B("srTravertine", 23.465, yN + 0.012, 24.04, yN + 0.48, 0.8, 0.83);
    CY("srCeramic", 23.75, yN + 0.27, 0.16, 0.12, 0.83, 0.95, 36);
    CY("water2", 23.75, yN + 0.27, 0.13, 0.13, 0.935, 0.94, 30);
    CY("srBlack", 23.75, yN + 0.07, 0.014, 0.014, 0.83, 1.18, 12);
    B("srBlack", 23.74, yN + 0.07, 23.76, yN + 0.2, 1.16, 1.18);
    CY("srCeramic", 23.95, yN + 0.12, 0.03, 0.03, 0.83, 0.98, 14);
    CY("srBlack", 23.95, yN + 0.12, 0.008, 0.008, 0.98, 1.02, 8);
    // espejo retroiluminado con halo cálido
    B("srLed", 23.5, yN + 0.012, 24.0, yN + 0.02, 1.06, 1.94);
    B("mirror", 23.52, yN + 0.02, 23.98, yN + 0.035, 1.08, 1.92);
    // sanitario de una pieza (DWG 24.148–24.675) con placa de doble descarga
    RB("srCeramic", 24.24, yN + 0.02, 24.58, yN + 0.2, 0.3, 0.8, 0.04);
    RB("srCeramic", 24.24, yN + 0.12, 24.58, yN + 0.72, 0.0, 0.4, 0.12);
    RB("srCeramic", 24.23, yN + 0.12, 24.59, yN + 0.74, 0.4, 0.43, 0.08);
    B("srBlack", 24.34, yN + 0.012, 24.48, yN + 0.02, 1.0, 1.1);
    B("srBrass", 24.36, yN + 0.02, 24.405, yN + 0.024, 1.02, 1.08);
    B("srBrass", 24.415, yN + 0.02, 24.46, yN + 0.024, 1.02, 1.08);
    // ducha: mampara de vidrio templado con perfil negro, regadera tipo lluvia, teléfono, nicho LED, rejilla lineal
    B("srGlass", 24.775, yN + 0.012, 24.787, yN + 0.72, 0.02, 2.0);
    B("srBlack", 24.77, yN + 0.012, 24.792, yN + 0.03, 0.02, 2.0);
    B("srBlack", 24.77, yN + 0.7, 24.792, yN + 0.72, 0.02, 2.0);
    B("srBlack", 24.77, yN + 0.012, 24.792, yN + 0.72, 1.98, 2.0);
    B("srBlack", 25.24, yN + 0.012, 25.26, yN + 0.35, 2.12, 2.14);
    B("srBlack", 25.1, yN + 0.22, 25.4, yN + 0.52, 2.1, 2.115);
    CY("srBlack", 25.45, yN + 0.03, 0.012, 0.012, 0.9, 1.5, 8);
    B("srBlack", 25.43, yN + 0.012, 25.47, yN + 0.05, 1.0, 1.04);
    B("srLed", 25.62, yN + 0.3, 25.65, yN + 0.7, 1.2, 1.5);
    B("srWalnut", 25.6, yN + 0.3, 25.65, yN + 0.7, 1.19, 1.2);
    for (const [y, c] of [[yN + 0.38, "srCream"], [yN + 0.5, "srBlack"], [yN + 0.6, "srSage"]] as Array<[number, string]>) CY(c, 25.61, y, 0.025, 0.025, 1.2, 1.38, 12);
    B("srBlack", 24.85, yN + 0.62, 25.6, yN + 0.66, 0.0, 0.004);
    B("srSteel", 24.86, yN + 0.625, 25.59, yN + 0.655, 0.004, 0.006);
    // toallero con toallas dobladas (muro sur, junto a la ducha)
    B("srBlack", 24.9, yS - 0.07, 25.5, yS - 0.05, 1.2, 1.22);
    RB("srCream", 24.95, yS - 0.09, 25.2, yS - 0.03, 0.8, 1.24, 0.02);
    RB("srSage", 25.23, yS - 0.09, 25.47, yS - 0.03, 0.85, 1.24, 0.02);
    // tapete de baño y planta pequeña
    RB("srLinen", 24.85, yS - 0.5, 25.45, yS - 0.12, 0.0, 0.015, 0.005);
    DOWN(24.0, (yN + yS) / 2, 0.8);
    DOWN(25.25, yN + 0.4, 0.6);
  }
}
